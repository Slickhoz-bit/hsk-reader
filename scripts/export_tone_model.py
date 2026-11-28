#!/usr/bin/env python3
"""Export charsiu's Mandarin frame-level phone classifier (charsiu/zh_w2v2_tiny_fc_10ms, MIT) to an int8 ONNX file
the app can run with onnxruntime, plus its phone vocabulary, and sanity-check it on a known recording.

Usage: export_tone_model.py OUT_DIR [TEST_WAV]
Writes OUT_DIR/model.onnx, OUT_DIR/vocab.json, OUT_DIR/meta.json and prints a report (sizes, decoded phones).
"""
import json, os, sys, time
import numpy as np
import torch
from transformers import Wav2Vec2ForCTC, Wav2Vec2CTCTokenizer

MODEL = "charsiu/zh_w2v2_tiny_fc_10ms"
TOKENIZER = "charsiu/tokenizer_zh_pinyin"
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
test_wav = sys.argv[2] if len(sys.argv) > 2 else None

tok = Wav2Vec2CTCTokenizer.from_pretrained(TOKENIZER)
vocab = tok.get_vocab()                      # token -> id
id2tok = {int(i): t for t, i in vocab.items()}
model = Wav2Vec2ForCTC.from_pretrained(MODEL)   # the frame-classification head is the same lm_head; only the loss differs
model.eval()
cfg = model.config
stride = int(np.prod(cfg.conv_stride))
print("vocab size", len(vocab), "| conv_stride", list(cfg.conv_stride), "-> samples per frame", stride, "| hidden", cfg.hidden_size, "| layers", cfg.num_hidden_layers)
nparams = sum(p.numel() for p in model.parameters()); print("parameters: %.1f M" % (nparams / 1e6))

class Wrap(torch.nn.Module):
    def __init__(self, m): super().__init__(); self.m = m
    def forward(self, x): return self.m(x).logits

x = torch.randn(1, 16000 * 2)
fp32 = os.path.join(out, "model.fp32.onnx")
kw = dict(input_names=["input_values"], output_names=["logits"], dynamic_axes={"input_values": {1: "samples"}, "logits": {1: "frames"}}, opset_version=14, do_constant_folding=True)
try: torch.onnx.export(Wrap(model), x, fp32, dynamo=False, **kw)      # the TorchScript exporter (torch >= 2.9 defaults to dynamo, which needs onnxscript)
except TypeError: torch.onnx.export(Wrap(model), x, fp32, **kw)
print("fp32 onnx: %.1f MB" % (os.path.getsize(fp32) / 1e6))
from onnxruntime.quantization import quantize_dynamic, QuantType
q = os.path.join(out, "model.onnx")
quantize_dynamic(fp32, q, weight_type=QuantType.QInt8)
print("int8 onnx: %.1f MB" % (os.path.getsize(q) / 1e6))
os.remove(fp32)

json.dump({str(i): t for i, t in sorted(id2tok.items())}, open(os.path.join(out, "vocab.json"), "w"), ensure_ascii=False)
json.dump({"id": "tone-zh", "model": MODEL, "tokenizer": TOKENIZER, "license": "MIT (lingjzhu/charsiu)", "sr": 16000, "samples_per_frame": stride,
           "frame_ms": stride / 16, "normalize": "zero mean, unit variance over the utterance", "input": "input_values [1, samples] float32",
           "output": "logits [1, frames, vocab] (frame classification; softmax per frame)", "sil": "[SIL]"},
          open(os.path.join(out, "meta.json"), "w"), indent=1)

# ---- sanity run with onnxruntime on the test recording
import onnxruntime as ort
sess = ort.InferenceSession(q, providers=["CPUExecutionProvider"])
if test_wav and os.path.exists(test_wav):
    import soundfile as sf
    a, sr = sf.read(test_wav, dtype="float32")
    if a.ndim > 1: a = a[:, 0]
    if sr != 16000:   # linear resampling is enough for a sanity run
        n = int(round(len(a) * 16000 / sr)); a = np.interp(np.arange(n) * sr / 16000, np.arange(len(a)), a).astype(np.float32); sr = 16000
else:
    a = np.random.randn(16000 * 3).astype(np.float32) * 0.01; sr = 16000
a = (a - a.mean()) / (a.std() + 1e-7)
t0 = time.time(); logits = sess.run(None, {"input_values": a[None, :].astype(np.float32)})[0][0]; dt = time.time() - t0
print("frames", logits.shape[0], "for %.2f s audio (%.1f ms/frame) in %.2f s" % (len(a) / sr, 1000 * len(a) / sr / logits.shape[0], dt))
p = np.exp(logits - logits.max(-1, keepdims=True)); p /= p.sum(-1, keepdims=True)
best = p.argmax(-1); runs = []
for i, b in enumerate(best):
    if runs and runs[-1][0] == b: runs[-1][2] = i + 1
    else: runs.append([int(b), i, i + 1])
print("decoded:", " ".join("%s(%d)" % (id2tok[b], e - s) for b, s, e in runs if id2tok[b] != "[SIL]" and e - s >= 2))
print("mean max-prob %.2f" % float(p.max(-1).mean()))
