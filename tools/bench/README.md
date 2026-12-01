# Offline tone-judge bench

Native-quality speech with known tones, without a human: two sherpa-onnx Chinese TTS models (`vits-zh-aishell3`, 174
speakers, 8 kHz; `sherpa-onnx-vits-zh-ll`, 5 speakers, 16 kHz) read sentences from the app's content, and the same
forced aligner (`fa-zh`) and tone model (`tone-zh`) the phone runs produce syllable boundaries and the ear's posteriors.
Every clip is "truth by construction": a correct reading, or the same sentence with one character swapped for a
same-sound other-tone character (睡→水), which must be caught at that syllable.

## Setup (Linux, Python 3.10+, Node 18+)

```
pip install sherpa-onnx onnxruntime numpy soundfile
curl -L -o aishell3.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-zh-aishell3.tar.bz2 && tar xjf aishell3.tar.bz2
curl -L -o zhll.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-vits-zh-ll.tar.bz2 && tar xjf zhll.tar.bz2
# the app's own models (release "models" of this repository)
curl -L -o fa-zh.zip https://github.com/Slickhoz-bit/hsk-reader/releases/download/models/fa-zh.zip && mkdir -p fa && unzip -o fa-zh.zip -d fa
curl -L -o tone-zh.zip https://github.com/Slickhoz-bit/hsk-reader/releases/download/models/tone-zh.zip && mkdir -p tone && unzip -o tone-zh.zip -d tone
```

Run from this folder (paths inside the scripts are relative to it; `HSK_PAGE` points at the page):

```
HSK_PAGE=../../app/src/main/assets/index.html node sentences.js          # sentences.json: text, surface tones, pinyin, one swap each
python3 bench_gen.py --pairs 30 --speakers 0,33,88 --zhll 0,2 --out bench-export.json   # ≈7 min for 300 clips
python3 bench_ear2_dump.py bench-export.json bench-ear2.json             # the ear restricted to each syllable's own final
node -e "…merge bench-ear2.json into each clip's align.ear…"               # see calibrate's README; or regenerate with the app's align
node ../calibrate/calibrate.js --sweep --report report.md bench-export.json   # the page's own judge, replayed; sweeps TONE_P
node fit.js bench-export.json                                              # refit TONE_R (connected-speech templates), leave-one-voice-out
node fuse.js bench-export.json                                             # ear / pitch / fused verdict rules, held-out voices
python3 bench_ear2.py bench-export.json                                    # ear accuracy, old marginal vs own-final
node analyze.js bench-export.json                                          # mean contours per tone under each normalisation
```

`templates-<date>.json` is the TONE_R fit that shipped. Findings in `docs/research/connected-speech-tones.md`.
