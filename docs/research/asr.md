# Mandarin speech recognition options for HSK Reader (Android WebView app)

Research report compiled 2026-11-28 from web sources opened directly. Every bullet carries a URL and a confidence rating (high = stated in a primary source I opened; medium = secondary source or partially verified; low = my inference / unverified). Scope: the RECOGNITION layer (accurate, fast, offline transcript with timestamps) for read-aloud checking and free speech. Pronunciation-error diagnosis (GOP, charsiu, pitch, commercial assessment APIs) is covered by the sibling report `diagnosis.md` and is not repeated here.

Status: COMPLETE (2026-11-28).

## 0. Executive summary

- **Recommended engine: sherpa-onnx (Apache-2.0) with a streaming zipformer-zh transducer, run natively through the existing Java bridge, not as WASM in the WebView.** It is actively maintained (release v1.13.7, prebuilt AAR), gives per-character timestamps and per-token log-probs, has configurable end-pointing (fixes "stops on short pauses"), works fully offline, and the Chinese models fit the budget: 14M model ≈ 25 MB int8, multi-zh-hans (14k h) ≈ 69 MB int8, WenetSpeech 76M ≈ 82 MB int8 (published CER 8.0 / 9.0 / 15.1 on WenetSpeech dev / test_net / test_meeting). (§1.1, §5b)
- **WASM in the WebView is not worth it**: the official sherpa-onnx WASM build is 10–11 MB of `.wasm` plus a ~200 MB `.data` file with the model baked in, in-browser inference on phones is ~16x slower than native on CPU, and a `file://` page is an opaque origin that cannot use `fetch()`/storage reliably without deprecated flags. Keep WASM only as a desktop-browser fallback. (§2)
- **Alternatives ranked**: Vosk small-cn (42 MB, trivial Maven integration, but CER 23–38% on realistic sets and a stale Kaldi model); whisper.cpp tiny/base (Mandarin CER 40–52%, unusable; `small` is 466 MB); Moonshine tiny-zh (new, CER 29–36%, no Android runtime); Picovoice (no Mandarin); SenseVoice-small and Paraformer-large are good but 217–228 MB; Paraformer-small (79 MB) has no timestamps. (§1.8)
- **Google's recognizer**: the platform API offers `EXTRA_PREFER_OFFLINE` (23), `createOnDeviceSpeechRecognizer` (31), `checkRecognitionSupport`/`triggerModelDownload` (33), `EXTRA_SEGMENTED_SESSION`/`EXTRA_BIASING_STRINGS`/`EXTRA_ENABLE_FORMATTING` (33) and `RecognitionPart` word timing + 5-level confidence (34), but every one of them is documented as "may have no effect depending on the recognizer"; community evidence says the silence extras are ignored and confidence is populated only for the top alternative. Nothing turns off the language-model prior that hides mispronunciations. The new ML Kit GenAI Speech Recognition API (alpha, minSdk 26, Basic mode on API 31+) lists `cmn-Hans-CN` and documents word timing and model-download status, but is Google/AICore-dependent and alpha. (§3, §1.7)
- **Anti-auto-correct levers that exist today**: greedy decoding without hotwords (transducer predictor is a 2-character context, i.e. a very weak LM), per-token `ysProbs` as confidence, pinyin+tone comparison in the page (turns homophones into passes and isolates the wrong syllable), and a 5 MB keyword spotter whose keywords are tone-marked partial pinyin and can be set per utterance to confirm expected words were said. Hotword biasing should be used only in free-speech mode, because biasing toward the target makes read-aloud grading more forgiving. No deployable pinyin-output ASR model was found; the research result (pinyin+tone CTC unit error 4.3% vs 7.2% CER without LM on AISHELL-1) supports comparing at the pinyin level. (§4)
- **Plan**: (a) this week: N-best + raw-text + pinyin-level grading + on-device/offline preference on the Google path; (b) next: sherpa-onnx AAR (arm64 only, ≈ 7–20 MB APK growth) + opt-in 25/69/82 MB model download from GitHub releases into app-private storage + 5 MB KWS, behind an engine-agnostic `HskAsr` bridge with `partial/final/endpoint/kws/error` events carrying tokens, timestamps and probabilities; (c) read-aloud = greedy, no hotwords, short endpoint; free speech = beam search + lesson hotwords + long endpoint + auto-reset. Biggest unknowns: phone CPU RTF/battery and non-native-speech CER, both to be measured on your devices. (§5)

## 1. On-device open-source Mandarin ASR engines for Android

### 1.1 sherpa-onnx (k2-fsa) — the broadest option

- Project scope: streaming and non-streaming ASR, keyword spotting, VAD, forced alignment, punctuation, TTS, speaker ID; platforms include Android, WebAssembly, iOS, HarmonyOS; APIs in C/C++/Java/Kotlin/JavaScript (node + WASM) and more; Apache-2.0. https://github.com/k2-fsa/sherpa-onnx — **high**
- Android packaging: each GitHub release ships a prebuilt `sherpa-onnx-<ver>.aar` (46.8 MB for v1.13.7, which includes JNI libs for all ABIs; a smaller `-rknn.aar` at 24.9 MB also exists) plus prebuilt demo APKs; latest release seen was v1.13.7. https://github.com/k2-fsa/sherpa-onnx/releases — **high** for the asset names/sizes; **medium** for exact date (page showed "01 Sep"). The AAR contains all four ABIs; an arm64-only build (or APK splits) will be much smaller — I could not verify the per-ABI size (low).
- The Flutter/pub.dev listing (sherpa_onnx 2.0.3) confirms the feature matrix (ASR, KWS, VAD, forced alignment, punctuation all "supported") and lists Chinese models: streaming bilingual zh-en zipformer (2023-02-20), a 14M streaming Chinese zipformer, an offline zipformer-CTC Chinese model (2025-07-03), SenseVoice, Paraformer zh-en (2024-03-09), TeleSpeech-CTC (2024-06-04), Dolphin-base. https://pub.dev/documentation/sherpa_onnx/latest/ — **high**

Chinese models relevant to a 40–100 MB budget (sizes from the official model pages):

| Model (sherpa-onnx name) | Type | Training data | int8 size | fp32 size | Timestamps | RTF (desktop, per docs) | Source |
|---|---|---|---|---|---|---|---|
| `sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23` | streaming transducer, zh only | WenetSpeech | enc 21M + dec 1.8M + joiner 1.7M ≈ 25 MB | 39+7.2+6.8 ≈ 53 MB | per-token | 0.028 (int8) | https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html — **high** |
| `sherpa-onnx-streaming-zipformer-small-bilingual-zh-en-2023-02-16` | streaming transducer, zh+en | "tens of thousands hours" internal data | 41+3.4+3.1 ≈ 48 MB | 85+14+13 ≈ 112 MB | per-token | 0.069 (int8) | same — **high** |
| `sherpa-onnx-streaming-zipformer-multi-zh-hans-2023-12-12` | streaming transducer, zh only | multi-zh-hans ≈ 14k h | 67+1.0+1.2 ≈ 69 MB | 249+3.9+4.9 ≈ 258 MB | per-token | n/a | same — **high** |
| `pkufool/icefall-asr-zipformer-streaming-wenetspeech-20230615` | streaming transducer, zh | WenetSpeech | 68+2.7+11 ≈ 82 MB | 250+11+12 ≈ 273 MB | per-token | n/a | same — **high** |
| `sherpa-onnx-streaming-zipformer-zh-int8-2025-06-30` | streaming transducer, zh (icefall "multi-zh-hans large") | multi-Chinese datasets | enc 154M + 1.0 + 4.9 ≈ 160 MB | fp16 variant linked | per-token | n/a | same — **high** (over budget) |
| `sherpa-onnx-paraformer-zh-small-2024-03-09` | offline (non-streaming) Paraformer, zh+en+dialects | ModelScope/FunASR | 79 MB | n/a | **no** | 0.076 (2 threads) | https://k2-fsa.github.io/sherpa/onnx/pretrained_models/offline-paraformer/paraformer-models.html — **high** |
| `sherpa-onnx-paraformer-zh-2024-03-09` | offline Paraformer-large, zh+en+dialects | ModelScope/FunASR | 217 MB | 785 MB | no | n/a | same — **high** (over budget) |
| `sherpa-onnx-streaming-paraformer-bilingual-zh-en` | streaming Paraformer | ModelScope (DAMO) | enc 158 + dec 68 ≈ 226 MB | 825 MB | **no** | 0.15 | https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-paraformer/paraformer-models.html — **high** (over budget) |
| `sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17` | offline SenseVoice-small (CTC), zh/yue/en/ja/ko | FunAudioLLM | 228 MB | 894 MB | per-token | 0.10 (Mac 1 thread); RTF 0.44 on Cortex-A55 1 thread, 0.099 on Cortex-A76 | https://k2-fsa.github.io/sherpa/onnx/sense-voice/pretrained.html — **high** (over budget) |
| `sherpa-onnx-kws-zipformer-wenetspeech-3.3M-2024-01-01` | keyword spotter (transducer), zh | WenetSpeech L (10k h) | enc 4.6M + 177K + 64K ≈ 5 MB | 12M+660K+248K ≈ 13 MB | n/a (hit events) | tiny | https://k2-fsa.github.io/sherpa/onnx/kws/pretrained_models/index.html — **high** |

Accuracy evidence:

- icefall's WenetSpeech streaming zipformer (~76M params, the basis of the `pkufool/...-20230615` export) reports CER 8.0 / 9.0 / 15.1 (dev / test_net / test_meeting) with chunk 32 greedy search, and 8.45 / 9.89 / 16.46 with chunk 16. https://github.com/k2-fsa/icefall/blob/master/egs/wenetspeech/ASR/RESULTS.md — **high**
- The sherpa-onnx model pages themselves publish no CER for the exported models (only sample decodes and RTF). The 14M zh model has no published CER that I could find; expect it to be clearly worse than the 76M model (low; inference).
- Streaming Paraformer and offline Paraformer exports "do not support timestamps" in sherpa-onnx; streaming/offline zipformer transducers and SenseVoice do emit per-token timestamps. https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-paraformer/paraformer-models.html and https://k2-fsa.github.io/sherpa/onnx/sense-voice/pretrained.html — **high**
- Keyword spotting: keywords are supplied as partial-pinyin tokens (initial + tonal final, e.g. `n ǐ h ǎo @你好`) generated by `sherpa-onnx-cli text2token --tokens-type ppinyin`; defaults `keywords_score=1`, `keywords_threshold=0.25`; keywords are read from a file (replace the file / recreate the spotter to change them). https://k2-fsa.github.io/sherpa/onnx/kws/pretrained_models/index.html — **high**. Note the KWS model's token set is pinyin-with-tone, which makes it the one sherpa component whose output is inherently pinyin-aware (see §4).

### 1.2 Vosk (alphacep) — Kaldi-based, easiest Android drop-in

- Models: `vosk-model-small-cn-0.22` is 42 MB, Apache-2.0, "lightweight model for Android and RPi", with error rates 23.54 (SpeechIO-02), 38.29 (SpeechIO-06), 17.15 (THCHS); the full `vosk-model-cn-0.22` is 1.3 GB with 13.98 / 27.30 / 7.43 on the same sets (figures are listed in the "Word error rate" column, but for Chinese they are effectively character-level). https://alphacephei.com/vosk/models — **high** for numbers; **medium** on WER-vs-CER labelling
- Android integration: Maven Central `com.alphacephei:vosk-android:0.3.75@aar` plus `net.java.dev.jna:jna:5.18.1@aar`; the demo uses minSdk 21 and bundles the model as a local `models` module. https://raw.githubusercontent.com/alphacep/vosk-android-demo/master/app/build.gradle — **high**
- vosk-api is Apache-2.0, streaming with "zero-latency response", reconfigurable vocabulary, models of roughly 50 MB; repo activity is modest (537 commits total; releases section not shown). https://github.com/alphacep/vosk-api — **high** for features/licence; **medium** for maintenance (the Kaldi lineage is mature but slow-moving; the Chinese model dates from 2022)
- Word timestamps (`SetWords`) and N-best (`SetMaxAlternatives`) exist in the Vosk API; for the small Chinese model the "words" are characters/words from the lexicon — I did not verify timestamp granularity for zh on this run (low).
- Verdict: cheapest path to an offline, streaming, grammar-restrictable recognizer (Vosk supports a runtime word-list "grammar" which can be the target sentence's words), but its 23–38% error rate on realistic test sets is far behind the zipformer models above, and it is a legacy Kaldi nnet3 architecture with no active Chinese model refresh. — **medium**

### 1.3 whisper.cpp — multilingual but weak on Mandarin at phone sizes

- Model sizes (ggml): tiny 75 MiB / ~273 MB RAM, base 142 MiB / ~388 MB, small 466 MiB / ~852 MB; MIT licence; Android example `whisper.android`; browser examples `whisper.wasm`, `stream.wasm`; integer quantisation (q5_0 etc.) reduces disk/RAM; word timestamps are experimental via `--max-len 1`. https://github.com/ggml-org/whisper.cpp — **high**
- Mandarin accuracy by size from the Whisper paper (Common Voice 9, Chinese column, effectively CER because the normaliser splits characters): tiny 52.4, base 44.9, small 29.4, medium 23.2, large-v2 26.8. FLEURS Chinese: tiny 40.5, base 34.1, small 20.8, medium 12.1, large-v2 14.7. https://arxiv.org/pdf/2212.04356 — **high**
- Whisper "turbo" is 809M parameters (~6 GB VRAM class) and large-v3-derived; it is not a phone-class model, and the official README lists no distilled Chinese variant. https://github.com/openai/whisper — **high**
- Verdict: only `tiny`/`base` fit the download budget (after q5 quantisation ~30–60 MB), and their Mandarin CER (40–52%) is unusable for grading; `small` (466 MiB fp16, ~200 MB at q5) is at the edge of acceptable accuracy (CER 21–29%) but far above the download budget and non-streaming (30 s windows, high latency on CPU). Whisper is also a strong-LM decoder that "auto-corrects" aggressively, which is the opposite of what a learner app needs (see §4). — **high** on sizes/CER, **medium** on the auto-correct characterisation

### 1.4 Picovoice (Leopard / Cheetah)

- Leopard supports English, French, German, Italian, Japanese, Korean, Portuguese and Spanish; Mandarin is not included; an AccessKey (internet validation) is required even though recognition is offline; Android artifact `ai.picovoice:leopard-android`. https://github.com/Picovoice/leopard — **high**
- Cheetah (streaming) supports English, French, German, Italian, Portuguese and Spanish with a 34 MB model. https://picovoice.ai/blog/speech-to-text-languages — **high**
- Verdict: not an option for zh. — **high**

### 1.5 WeNet / FunASR runtimes

- WeNet U2++ Conformer on AISHELL-1 test: CER 4.63 (full-context, attention rescoring) and 5.05 (streaming chunk 16, attention rescoring); CTC greedy 5.19 / 5.81. https://github.com/wenet-e2e/wenet/blob/main/examples/aishell/s0/README.md — **high**. These are read-speech numbers (AISHELL-1 is clean, native, read Mandarin), which is close to the read-aloud use case.
- WeNet publishes Chinese runtime models (aishell, aishell2, wenetspeech, multi_cn U2++ Conformer) as quantised libtorch `.zip`/`.tar.gz` for its x86 and Android runtimes; sizes and CER are not listed on that page. https://wenet-e2e.github.io/wenet/pretrained_models.html — **high** (that the page lacks sizes); the Android runtime embeds libtorch (~tens of MB) and the project's Android example has seen little recent activity (low; not verified this run).
- FunASR's own mobile offering is Alibaba Cloud's *online* Paraformer/Fun-ASR real-time Android SDK (cloud, API-key); the open-source FunASR repo targets servers (funasr-onnx, websocket runtime); the practical way to run Paraformer/SenseVoice on Android offline is through sherpa-onnx's ONNX exports (§1.1). https://help.aliyun.com/en/model-studio/android-sdk-for-paraformer-real-time-service and https://github.com/modelscope/FunASR — **medium**
- Verdict: both are upstream *training* toolkits whose best models already ship through sherpa-onnx; integrating them directly buys nothing for this app. — **medium**

### 1.6 Moonshine (Useful Sensors) — new small Chinese model

- `moonshine-tiny-zh` (27.1M params; released Sept 2025) reports CER 36.1 on Common Voice 17 and 29.44 on FLEURS, versus Whisper tiny 65.92 / 71.1 and Whisper medium 28.06 / 52.75 in the same paper's evaluation; licence is listed as "other" on the model card (the paper says "permissive open-source"). https://huggingface.co/moonshine-ai/moonshine-tiny-zh and https://arxiv.org/html/2509.02523v1 — **high** for numbers; **medium** on licence (verify before shipping)
- Only the tiny zh model exists; formats shown are safetensors + quantised variants; Android/JS runtimes are not documented on the card (sherpa-onnx supports Moonshine *English* models only). — **medium**
- Verdict: interesting as a ~30–60 MB non-streaming encoder-decoder, but accuracy is still worse than the zipformer/WenetSpeech family and it is an autoregressive decoder (auto-correct behaviour); watch, do not adopt. — **medium**

### 1.7 Google's on-device stack (platform recognizer, ML Kit GenAI Speech Recognition)

- `SpeechRecognizer.createOnDeviceSpeechRecognizer` (API 31) + `checkRecognitionSupport` / `triggerModelDownload` (API 33) are the official way to force Google's offline recognizer and to prompt the zh-CN pack download (see §3). https://developer.android.com/reference/android/speech/SpeechRecognizer — **high**
- **ML Kit GenAI Speech Recognition API** (alpha, `com.google.mlkit:genai-speech-recognition:1.0.0-alpha2`, minSdk 26): two modes. *Basic* = the traditional on-device recogniser via AICore, Android API 31+, with `cmn-Hans-CN` listed (beta). *Advanced* = on-device Gemini model, only Pixel 10/11 and certain Gemini-Nano chipsets, `cmn-Hans-CN` listed (not beta). Streaming and batch; `enableWordTiming = true` gives per-word millisecond offsets (streaming sources only); download status/progress exposed. No SLA, API may break. https://developers.google.com/ml-kit/genai/speech-recognition/android — **high**
- Google's blog (10 Nov 2026) claims ML Kit ASR runs ~10x real time (~300 ms per 3 s of speech) and reaches 8–9% WER on FLEURS (aggregate, language unspecified), with 0 MB added to the APK because the model lives in the OS/AICore. https://developers.googleblog.com/on-device-speech-recognition-and-text-to-speech-in-google-ai-edge-gallery/ — **high** for the claim; **low** that the FLEURS figure applies to Mandarin
- Verdict: ML Kit GenAI SR is the lowest-effort upgrade path for *free speech* on newer devices (word timing, documented download management, no Google-app dependency on the surface), but it still depends on Google's AICore/Play ecosystem, is alpha, and still returns LM-corrected text; it does not solve the auto-correct problem for read-aloud grading. — **medium**

### 1.8 Comparison table (engines that can actually ship zh in this app)

| Engine | Best zh model in budget | Download | Licence | Android integration | Streaming | Timestamps | zh accuracy evidence | Phone RTF (evidence) | Maintenance |
|---|---|---|---|---|---|---|---|---|---|
| sherpa-onnx + zipformer streaming | `streaming-zipformer-zh-14M` (≈25 MB int8) or `multi-zh-hans-2023-12-12` (≈69 MB int8) or WenetSpeech 76M (≈82 MB int8) | 25–82 MB + ~10–15 MB arm64 JNI | Apache-2.0 | prebuilt AAR per release; Kotlin/Java API | yes (chunked, partials, endpointing) | per-token (character) | WenetSpeech 76M: CER 8.0/9.0/15.1 dev/net/meeting (icefall) | RTF 0.03–0.07 desktop; phone untested here | very active (release v1.13.7; 2,160 commits) |
| sherpa-onnx + Paraformer-small (offline) | `paraformer-zh-small-2024-03-09` (79 MB int8) | 79 MB | Apache-2.0 (model: ModelScope licence—check) | same AAR | no (use VAD + offline decode) | **no** | none published for the export | RTF 0.076 desktop | active |
| sherpa-onnx + SenseVoice-small | 228 MB int8 | over budget | Apache-2.0 / model licence | same AAR | no (VAD) | per-token | strong per FunAudioLLM; not measured here | RTF 0.44 Cortex-A55 1T, 0.10 A76 | active |
| sherpa-onnx KWS | `kws-zipformer-wenetspeech-3.3M` (≈5 MB int8) | 5 MB | Apache-2.0 | same AAR | yes | hit events | n/a | tiny | active |
| Vosk | `vosk-model-small-cn-0.22` (42 MB) | 42 MB + JNA/JNI | Apache-2.0 | Maven `com.alphacephei:vosk-android:0.3.75` | yes | word-level | CER 23.5/38.3/17.2 (SpeechIO-02/06, THCHS) | fast (Kaldi nnet3) | low |
| whisper.cpp | tiny/base (q5 ≈ 30–60 MB) | 30–60 MB | MIT | JNI example app | no (30 s windows) | experimental token | CER 52/45 (CV9), 40/34 (FLEURS) | slow on CPU | very active |
| Moonshine tiny zh | 27M params | ~30–60 MB | "other"/permissive (verify) | none official | no | n/a | CER 36.1 CV17 / 29.4 FLEURS | n/a | new |
| Google on-device (platform / ML Kit GenAI) | OS-provided zh-CN pack | 0 MB in APK (OS download) | proprietary | platform API / `genai-speech-recognition` alpha | yes | word timing (API 34 / ML Kit) | not published | fast | Google |
| Picovoice | — | — | — | — | — | — | no Mandarin | — | — |

## 2. Running the recogniser in the WebView via WebAssembly

### 2.1 What exists

- **sherpa-onnx WASM**: an official `build-wasm-simd-asr.sh` builds a SIMD WASM for streaming ASR; the model is baked into an emscripten `.data` file at build time (the documented sample with the bilingual zh-en zipformer gives `.data` 199 MB + `.wasm` 10 MB); the matching Hugging Face Space (`k2-fsa/web-assembly-asr-sherpa-onnx-zh-en`) ships 199 MB `.data` + 11.1 MB `.wasm`. There is also a WASM VAD+ASR space for the WenetSpeech zipformer. https://k2-fsa.github.io/sherpa/onnx/wasm/build.html and https://huggingface.co/spaces/k2-fsa/web-assembly-asr-sherpa-onnx-zh-en/tree/main — **high**. Because the model is preloaded into `.data` rather than fetched at runtime, you would need to patch the loader to read the model from the Cache API/OPFS, or rebuild per model (medium).
- **vosk-browser** (ccoreilly): Vosk compiled to WASM, runs in a Web Worker, loads a model `tar.gz` from a URL; no mobile/performance notes, no stated caching; small project (81 commits). https://github.com/ccoreilly/vosk-browser — **high** for description; **low** for mobile viability (unverified)
- **whisper.cpp WASM** (`whisper.wasm`, `stream.wasm`) exists; tiny needs "a few hundred megabytes" of RAM; a June 2026 practitioner article estimates RTF ≈ 1.2 for Whisper *base* on WASM CPU on a mid-range laptop (too slow for live use) vs 0.25 on WebGPU, and stresses that without COOP/COEP headers WASM threads are silently disabled. https://www.forasoft.com/learn/ai-for-video-engineering/articles-ai/client-side-asr-faster-whisper-wasm-browser — **medium** (numbers are the author's illustrative estimates, not measurements)
- **transformers.js / onnxruntime-web**: Whisper tiny/base/small ONNX run in-browser; no Mandarin-capable small model in the hub beats the sherpa models, and the generic finding is that in-browser DNN inference on phones is ~15.8× slower than native on CPU and ~7.8× on GPU (20 Snapdragon/Kirin phones, Chrome). https://arxiv.org/html/2402.05981v2 — **high**

### 2.2 WebView plumbing

- Microphone: `getUserMedia` in a WebView raises `WebChromeClient.onPermissionRequest(PermissionRequest)`; the app must call `request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE})` on the UI thread (and hold `RECORD_AUDIO` itself); `getOrigin()` tells you which origin asked. API 21+. https://developer.android.com/reference/android/webkit/PermissionRequest — **high**
- Origin: Android now recommends `WebViewAssetLoader` serving the page from `https://appassets.androidplatform.net/...`, because `file://` and `data:` pages are *opaque origins* that "can't take advantage of powerful web APIs such as fetch()"; `setAllowFileAccessFromFileURLs`/`setAllowUniversalAccessFromFileURLs` are deprecated (API 30) and discouraged. https://developer.android.com/guide/webapps/load-local-content and https://chromium.googlesource.com/chromium/src/+/HEAD/android_webview/docs/cors-and-webview-api.md — **high**. Consequence for HSK Reader: a `file://`-loaded page has an opaque origin, so Cache API / OPFS / IndexedDB storage of a 50–200 MB model is unreliable or unavailable, and cross-origin `fetch()` of GitHub release assets needs the deprecated flags. A custom-scheme or `WebViewAssetLoader` origin fixes the origin problem but you still pay WASM speed and memory (medium; the storage-quota behaviour for opaque origins is my inference from the docs, not something I measured — low).
- WASM threads need `SharedArrayBuffer`, which requires cross-origin isolation (COOP/COEP headers) — achievable with `shouldInterceptRequest` adding headers, but one more moving part. https://www.forasoft.com/learn/ai-for-video-engineering/articles-ai/client-side-asr-faster-whisper-wasm-browser — **medium**

### 2.3 Verdict: native bridge, not WASM

- The sherpa-onnx engine code is the same either way; the WASM route costs ~10 MB of `.wasm` per load, a 16-bit/float-only CPU path that is several times slower than native ORT with int8 kernels, a ~200 MB `.data` convention that fights with over-the-air page updates, and origin/storage/thread plumbing in the WebView. The native AAR route costs one JNI dependency and a small Java bridge, keeps the model in app-private storage (no browser quota), runs int8 on all cores, and leaves the page free to stay a single file. — **high** (synthesis of §2.1–2.2)
- Keep WASM only as a *desktop-browser fallback* (the same page served from GitHub Pages could load sherpa-onnx WASM when `window.Android` is absent). — **medium**

## 3. Squeezing more out of Google's `SpeechRecognizer` for zh-CN

### 3.1 What the platform API offers (official reference)

| Extra / API | API level | What the docs say | Honoured by the Google provider for zh-CN? |
|---|---|---|---|
| `EXTRA_PREFER_OFFLINE` | 23 | Limits recognition to an offline engine; "depending on the recognizer implementation, this value may have no effect" | Works with the Google app when the zh-CN offline pack is installed; otherwise you get `ERROR_LANGUAGE_UNAVAILABLE`/`ERROR_NO_MATCH` (see 3.2) |
| `createOnDeviceSpeechRecognizer` / `isOnDeviceRecognitionAvailable` | 31 | Factory for an on-device-only recognizer; throws if unavailable | Available on Pixel/most Android 12+ devices with Google's on-device service; zh-CN pack must be downloaded |
| `checkRecognitionSupport` / `triggerModelDownload` | 33 (listener overload 34) | Query installed/supported/online/pending languages; trigger a download that "may trigger user approval" | Yes with Google's service; the download UI is Google's |
| `EXTRA_MAX_RESULTS` + `EXTRA_CONFIDENCE_SCORES` | 3 / 14 | Up to N alternatives; confidence "0.0 to 1.0 … or -1 if unavailable; optional, might not be provided" | Google returns N-best (typically ≤5) and confidence only for the top hypothesis in practice (medium) |
| `EXTRA_BIASING_STRINGS` | 33 | "Optional list of strings the recognizer should bias results toward" | Not documented as supported by Google for zh-CN; could not verify (low) |
| `EXTRA_SEGMENTED_SESSION` | 33 | Enables segmented session; results via `onSegmentResults`, ends via `onEndOfSegmentedSession`; "may have no effect" | Works with Google's on-device recognizer on Android 13+ (medium) |
| `EXTRA_REQUEST_WORD_TIMING` / `EXTRA_REQUEST_WORD_CONFIDENCE` → `RECOGNITION_PARTS` | 34 | One `RecognitionPart` per word "or character" with `getTimestampMillis()` (offset from session start) and 5-level confidence | Only on Android 14+ and only if the provider fills it; not verified for zh-CN (low) |
| `EXTRA_ENABLE_LANGUAGE_SWITCH` | 34 | Auto-switch to spoken language; models must be downloaded or an error is returned | Google on-device only (medium) |
| `EXTRA_SPEECH_INPUT_*_SILENCE_LENGTH_MILLIS` | 8 | "Rarely needed"; "may have no effect" | Historically ignored by the Google provider (medium; see 3.2) |
| `EXTRA_ENABLE_FORMATTING` / `EXTRA_HIDE_PARTIAL_TRAILING_PUNCTUATION` | 33 | Formatting (punctuation/capitalisation); results contain formatted text first, then raw text | Google on-device (medium) |
| `EXTRA_MASK_OFFENSIVE_WORDS` | 33 | Default `true` | — |

Findings:

- `EXTRA_PREFER_OFFLINE` (API 23), `EXTRA_BIASING_STRINGS` / `EXTRA_SEGMENTED_SESSION` / `EXTRA_ENABLE_FORMATTING` / `EXTRA_ENABLE_BIASING_DEVICE_CONTEXT` (API 33), `EXTRA_REQUEST_WORD_TIMING` / `EXTRA_REQUEST_WORD_CONFIDENCE` / `EXTRA_ENABLE_LANGUAGE_SWITCH` (API 34) all carry the caveat that the recognizer implementation may ignore them; the three `SPEECH_INPUT_*_LENGTH_MILLIS` extras additionally say they are rarely needed and can cause undesired results. https://developer.android.com/reference/android/speech/RecognizerIntent — **high**
- `EXTRA_CONFIDENCE_SCORES` is a float array parallel to the results list, 0.0–1.0 or -1 when unavailable, and is explicitly optional. https://developer.android.com/reference/android/speech/SpeechRecognizer — **high**
- `RecognitionPart` (API 34): `getRawText()`, `getFormattedText()` (null unless formatting enabled), `getTimestampMillis()` = offset of the part from the start of the session, `getConfidenceLevel()` 1–5 (0 = not requested); one part per word or character plus adjacent punctuation. Obtained from `SpeechRecognizer.RECOGNITION_PARTS` in `onResults`/`onSegmentResults`. https://developer.android.com/reference/android/speech/RecognitionPart — **high**
- `createOnDeviceSpeechRecognizer` (API 31) throws `UnsupportedOperationException` if `isOnDeviceRecognitionAvailable` is false; `checkRecognitionSupport` (33) and `triggerModelDownload` (33; progress listener 34) manage language packs; error codes 12 (`ERROR_LANGUAGE_NOT_SUPPORTED`) and 13 (`ERROR_LANGUAGE_UNAVAILABLE`, "supported but not currently available, e.g. not downloaded") were added in 31. Apps targeting API 30+ must declare `<queries>` for `android.speech.RecognitionService`. https://developer.android.com/reference/android/speech/SpeechRecognizer — **high**
- Implication for minSdk 26: everything above API 26 must be feature-gated at runtime; on Android 8–11 devices the only levers are `EXTRA_MAX_RESULTS`, `EXTRA_PARTIAL_RESULTS`, `EXTRA_PREFER_OFFLINE` and the (usually ignored) silence extras. — **high** (follows from the API levels)

### 3.2 What the Google provider actually does (community evidence; mostly medium/low confidence)

- Silence extras: a long-standing Stack Overflow thread (2016, still the canonical reference) reports that `EXTRA_SPEECH_INPUT_*_SILENCE_LENGTH_MILLIS` are not honoured by Google's recognizer, that `stopListening()` does not reliably stop, and that the practical workarounds are (a) a timer after the last partial result, (b) `EXTRA_PREFER_OFFLINE=true` with the language pack installed (one answer reports the silence extras *are* respected in offline mode). https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/a/38150919 — **medium** (old, but matches the "stops on short pauses" symptom you see)
- Confidence: Google returns multiple alternatives but a meaningful confidence only for the first; the others come back as 0.0 (reported 2013; still the usual behaviour). https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/questions/18765419/android-speechrecognizer-confidence-values-are-confusing — **medium**. So "N-best with confidence" is really "N-best strings + one top confidence".
- `EXTRA_BIASING_STRINGS`, `EXTRA_SEGMENTED_SESSION`, `EXTRA_REQUEST_WORD_TIMING` for zh-CN: I found no documentation or issue that confirms the Google provider honours these for Chinese; a 2023 question about Android 13 speech changes has no resolution. https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/questions/76975870/speech-recognition-on-android-13 — **low** (could not verify; must be tested on device with `RECOGNITION_PARTS` null-checks)
- Auto-correction / formatting: the Google stack is LM-driven and returns formatted text (Arabic numerals, punctuation when `EXTRA_ENABLE_FORMATTING` is on). The API's own design (`EXTRA_ENABLE_FORMATTING` returning "formatted text first, then raw text") confirms a formatting layer exists on Android 13+; requesting formatting and reading the *raw* alternative gives you unformatted output. https://developer.android.com/reference/android/speech/RecognizerIntent — **medium**. Nothing in the API lets you turn off the language-model prior itself, which is the root of the "mispronounced word comes back correct" problem.
- The newer ML Kit GenAI Speech Recognition API (alpha) is the only Google surface that documents per-word timing for streaming input and explicit model download status for `cmn-Hans-CN`; Basic mode works on API 31+. https://developers.google.com/ml-kit/genai/speech-recognition/android — **high** for what is documented; **low** for Mandarin accuracy (not published)

### 3.3 Quick-win settings for the current Google path

1. Request `EXTRA_MAX_RESULTS = 5`, `EXTRA_PARTIAL_RESULTS = true`, and (API 33+) `EXTRA_ENABLE_FORMATTING = FORMATTING_OPTIMIZE_QUALITY` so each result list carries formatted + raw text; grade against the *raw* strings and treat any of the N alternatives matching the target as a near-miss signal, not a pass (see §4). — **medium**
2. Prefer `createOnDeviceSpeechRecognizer` (API 31+) and `EXTRA_PREFER_OFFLINE=true` (API 23+), after `checkRecognitionSupport` says zh-CN is installed; call `triggerModelDownload` (33+) with a one-time explainer otherwise. This removes network latency variance and (per community reports) makes the silence extras effective. — **medium**
3. For long free speech on API 33+, try `EXTRA_SEGMENTED_SESSION = EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS` with a 2000–3000 ms value and consume `onSegmentResults`; fall back to auto-restart on `onResults` when the extra is ignored. — **low** (unverified for zh-CN)
4. On API 34+, set `EXTRA_REQUEST_WORD_TIMING` and `EXTRA_REQUEST_WORD_CONFIDENCE` and read `RECOGNITION_PARTS`; if the list is null/empty for zh-CN, hide the timing-dependent UI. — **low**
5. Keep the WebView's own silence/pause logic: the recognizer's end-pointing cannot be tuned reliably, so for read-aloud of a known sentence, stop grading when the partial transcript covers the target length (character count) rather than waiting for `onResults`. — **medium** (design inference)

## 4. Reducing the "auto-correct hides errors" problem at the recognition layer

Why it happens: every production recogniser decodes with a language-model prior (explicit n-gram/neural LM, or the implicit prior of an autoregressive decoder such as Whisper, Paraformer's predictor, or Google's models). The prior pulls an acoustically ambiguous or wrong syllable toward the most plausible word. For grading, you want the *acoustically faithful* hypothesis plus a measure of how sure the model was per character.

| Technique | What you get | What you give up | Available in | Confidence |
|---|---|---|---|---|
| N-best + confidence from Google | up to 5 strings; usable confidence only for the top one | no per-character scores; alternatives are LM-plausible rewrites, not acoustic variants | Google provider (any API level) | medium |
| Per-token log-probs (`ysProbs`) from sherpa-onnx transducer | one hypothesis with `tokens[]`, `timestamps[]`, `ysProbs[]` (per-character log-probability) | no n-best exposed in the Kotlin API; probabilities are not calibrated | sherpa-onnx `OnlineRecognizerResult` | high (field exists) / medium (usefulness) |
| Character-level CTC without external LM (zipformer-CTC / zipformer2-CTC streaming, greedy) | output follows the acoustics; a wrong syllable tends to surface as a wrong/homophone character rather than being "fixed" | more homophone errors in free-speech transcripts; still has an implicit context prior from the encoder | sherpa-onnx `zipformer2Ctc` (streaming types 15–20) and offline `zipformerCtc` (2025-07-03 zh) | medium |
| Transducer greedy search (`decodingMethod = greedy_search`) | fastest; predictor network is a very weak LM (2-char context) | slightly higher CER than beam search | sherpa-onnx default | high |
| Hotwords / contextual biasing (`createStream(hotwords)` per utterance; `cjkchar` units; `modified_beam_search` required; score default 1.5) | bias toward lesson vocabulary at runtime | biasing toward the *target* sentence makes the recogniser more forgiving, i.e. hides errors; transducer-only | sherpa-onnx online/offline transducers | high (mechanism) |
| Pinyin-unit recognition | acoustically faithful syllable+tone output; the decoupling paper reports unit error 4.3% (pinyin+tone, no LM) vs 7.2% CER for characters on AISHELL-1, and better end-to-end CER (3.9% vs 5.3%) once a pinyin→Hanzi transformer is added | no released on-device checkpoint found; toneless pinyin is explicitly worse end-to-end | research only (plus charsiu tonal-phone model in `diagnosis.md`) | high (paper) / low (deployability) |
| Keyword spotting of the expected words (sherpa-onnx KWS, 3.3M zipformer, keywords as tone-marked partial pinyin, per-stream `createStream(keywords)`, threshold 0.25) | binary "expected word detected (with timestamp)" that is independent of the LM and cheap enough to run alongside ASR | no transcript; threshold trades false accepts vs misses; cannot say *what* was said instead | sherpa-onnx `KeywordSpotter` | high (API) / medium (fit) |
| Post-hoc pinyin comparison (convert recognised characters to pinyin with a lexicon and diff at syllable/tone level) | turns homophone "errors" into passes and shows which syllable differs | needs a char→pinyin table in the page (the sherpa `lexicon.txt` or a pypinyin-style JSON); polyphones need context | any engine | medium |

Findings:

- sherpa-onnx `OnlineRecognizerResult` has `text`, `tokens`, `timestamps`, `ysProbs`; `OnlineRecognizerConfig` has `decodingMethod` (default `greedy_search`), `maxActivePaths = 4`, `hotwordsFile`/`hotwordsScore = 1.5`, `blankPenalty = 0`, `enableEndpoint = true` with rule1 2.4 s trailing silence (no speech required), rule2 1.4 s (after speech), rule3 20 s max utterance; `createStream(hotwords)` accepts a per-stream hotword string. https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/master/sherpa-onnx/kotlin-api/OnlineRecognizer.kt — **high**
- Hotwords need transducer models and `modified_beam_search`; file format is one phrase per line with optional ` :score`; Chinese uses `cjkchar` modelling units. https://csukuangfj.github.io/sherpa/onnx/hotwords/index.html — **high**
- The offline result adds `lang`, `emotion`, `event`, `durations` (TDT) and the offline model config supports `transducer`, `paraformer`, `whisper`, `senseVoice`, `fireRedAsr`, `moonshine`, `dolphin`, `zipformerCtc`, `teleSpeech`, `nemo`, `canary`, `qwen3Asr`, `wenetCtc`, `funasrNano` and more. https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/master/sherpa-onnx/kotlin-api/OfflineRecognizer.kt — **high**
- KWS: `KeywordSpotterConfig(keywordsFile = "keywords.txt", keywordsScore = 1.5, keywordsThreshold = 0.25, numTrailingBlanks = 2)`; `KeywordSpotterResult(keyword, tokens, timestamps)`; `createStream(keywords)` takes runtime keywords. https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/master/sherpa-onnx/kotlin-api/KeywordSpotter.kt — **high**. Keyword tokens are tone-marked partial pinyin (`n ǐ h ǎo`), so a learner producing a clearly different tone yields a different token path; whether the spotter is tone-*selective* enough to use as a tone check is unverified (low).
- sherpa-onnx's homophone replacer ships a general `lexicon.txt` (character → tone-numbered pinyin) and applies pinyin-keyed FST rules after recognition; the pinyin itself is not returned in results (debug log only). https://k2-fsa.github.io/sherpa/onnx/homophone-replacer/index.html — **high**. The lexicon is reusable in the page for pinyin diffing.
- The decoupling paper's numbers (AISHELL-1, wav2vec2-CTC): pinyin+tone unit error 4.3% without LM vs 7.2% character CER; tone-marked pinyin maps to ~7.7 characters on average, toneless to ~23.8. https://ar5iv.labs.arxiv.org/html/2108.01129 — **high**. Practical reading: a character-level CTC/transducer without LM already behaves close to a pinyin recogniser for grading purposes once you compare at the pinyin level.

Design rule that falls out of this (my synthesis, medium): in **read-aloud mode** run the engine *without* hotwords, greedy, and compare pinyin-with-tone of the recognised characters against the target syllable by syllable, using `ysProbs` and KWS hits to separate "clearly said" from "borderline"; in **free-speech mode** enable `modified_beam_search` + lesson-vocabulary hotwords, because there you want the most plausible transcript, not a faithful one.

## 5. Recommendation matrix for HSK Reader

### 5.0 Phone performance data points (for sizing)

- Qualcomm AI Hub's Zipformer (k2-fsa bilingual zh-en checkpoint, ~70M params, float) runs the encoder for a 0.71 s chunk in 7–16 ms on Snapdragon 8 Gen 1–Elite NPUs; this is NPU-only and float, but shows the architecture is far inside real-time on modern SoCs. https://huggingface.co/qualcomm/Zipformer — **high** (numbers) / **medium** (relevance to CPU int8)
- SenseVoice-small int8 on an RK3588: RTF 0.44 on Cortex-A55 (1 thread) / 0.175 (4 threads), 0.099 on Cortex-A76 (1 thread). https://k2-fsa.github.io/sherpa/onnx/sense-voice/pretrained.html — **high**. A 228 MB model at RTF < 0.5 on a little core means the 25–82 MB streaming zipformers should be comfortably < 0.2 RTF on any arm64 phone from the last ~6 years (inference from these numbers; **low** until measured on your devices).
- I could not find a published CPU RTF for the sherpa-onnx streaming zipformer-zh models on a named Android phone; the sherpa-onnx docs only give desktop RTFs (0.028–0.069 int8). — **stated gap**

### (a) Quick wins on the Google recognizer (days, no new dependency)

| Change | Why | Confidence |
|---|---|---|
| `EXTRA_MAX_RESULTS=5`, grade with alternatives; treat "target appears only in alternative 2–5" as *near miss* (prompt to repeat) rather than pass | Google gives N-best strings; only the top confidence is meaningful | medium |
| API 33+: `EXTRA_ENABLE_FORMATTING=FORMATTING_OPTIMIZE_QUALITY` and grade on the raw string (second half of the results list) | avoids digit/punctuation formatting mismatches | medium |
| API 31+: `createOnDeviceSpeechRecognizer`; API 33+: `checkRecognitionSupport` → `triggerModelDownload` with your own explainer | consistent latency, offline guarantee, the only documented way to get the zh-CN pack installed | high |
| API 34+: `EXTRA_REQUEST_WORD_TIMING/CONFIDENCE`, read `RECOGNITION_PARTS` defensively | optional per-word timing | low |
| Pinyin-level comparison in the page (char → pinyin table, compare syllable + tone, accept homophones) | removes the "correct word returned as homophone" false failures today | high |
| Stop grading from partials when the transcript covers the target length; restart the recognizer on `ERROR_SPEECH_TIMEOUT`/`ERROR_NO_MATCH` | the silence extras are not reliably honoured | medium |

What this does **not** fix: the LM prior hiding mispronunciations, the Google-app dependency, and devices without the pack.

### (b) Medium-effort on-device engine (recommended): sherpa-onnx streaming zipformer via the native bridge

- **Engine**: sherpa-onnx, Apache-2.0, prebuilt `sherpa-onnx-<ver>.aar` from GitHub releases; or build arm64-v8a only (`libonnxruntime.so` ≈ 15 MB + `libsherpa-onnx-jni.so` ≈ 3.7 MB uncompressed, ~7 MB packed per the docs). https://github.com/k2-fsa/sherpa-onnx/releases and https://k2-fsa.github.io/sherpa/onnx/android/build-sherpa-onnx.html — **high**
- **Model (primary)**: `sherpa-onnx-streaming-zipformer-multi-zh-hans-2023-12-12` int8 (≈69 MB: encoder 67M + decoder 1.2M + joiner 1.0M + tokens.txt), zh-only, trained on ~14k h, per-token timestamps. Fallback for low-end phones / first install: `streaming-zipformer-zh-14M-2023-02-23` int8 (≈25 MB). Optional upgrade if the budget allows: WenetSpeech 76M (`...-20230615`, ≈82 MB int8, CER 8.0/9.0/15.1 published). — **high** on sizes; **medium** on which one is "best" for learner speech (no learner-speech CER exists for any of them)
- **Add-on**: `sherpa-onnx-kws-zipformer-wenetspeech-3.3M` int8 (≈5 MB) for the read-aloud "expected word present" check (§4). — **high**
- **Shipping**: APK contains only the JNI libs (+ optionally the 25 MB 14M model so first use works offline); the 69/82 MB model is an opt-in download from a GitHub release asset (tar.bz2 → extract into `getFilesDir()/models/<name>/`; verify SHA-256; keep a `models.json` manifest in the OTA-updated page so the page can ask the bridge to fetch a newer model later). Loading from app-private files avoids every browser storage-quota problem. — **medium** (design)
- **Page ↔ bridge API sketch (JS calls `window.HskAsr.*`; bridge calls `window.onAsrEvent(json)`)**:

```text
HskAsr.status()            -> {engine:"sherpa"|"google"|"none", models:[{id,installed,bytes}], ready:bool}
HskAsr.install(modelId, url, sha256)   // downloads+extracts in a foreground service; progress events
HskAsr.load(modelId, {threads:2})      // creates OnlineRecognizer once; keeps it warm
HskAsr.start({mode:"read"|"free", target:"...", hotwords:"...", endpoint:{rule1:2.4, rule2:1.0, rule3:20}})
      // opens AudioRecord 16 kHz mono, feeds 100 ms chunks: stream.acceptWaveform -> decode while isReady
HskAsr.stop()              // inputFinished + final decode; emits final
HskAsr.cancel()
Events (JSON):
  {type:"partial", text, tokens:[...], timestamps:[s...], probs:[logp...], tStart}
  {type:"final",   text, tokens, timestamps, probs, durationMs, rtf}
  {type:"endpoint"}            // engine detected utterance end (rule1/2/3)
  {type:"kws", keyword, timestamp}     // read mode only
  {type:"level", rms}          // for the mic meter
  {type:"error", code:"mic"|"model_missing"|"busy"|"io", message}
  {type:"install", modelId, progress:0..1} / {type:"installed", modelId}
```
  Keep the existing Google path behind the same events (`engine:"google"`) so the page is engine-agnostic. The bridge should run inference on a dedicated thread, use `numThreads=2`, and call `recognizer.reset(stream)` on each endpoint so free-speech sessions continue indefinitely (segments arrive as successive finals). — **medium** (design; API names are from the Kotlin source cited in §4)

### (c) How each mode should use the engines

| Mode | Engine/config | Grading inputs |
|---|---|---|
| Read-aloud (known target) | sherpa streaming zipformer, `greedy_search`, **no hotwords**, endpoint rule2 ≈ 0.8–1.0 s; KWS stream in parallel with the target's content words as keywords | per-token text + `ysProbs` + timestamps; pinyin+tone diff vs target; KWS hits with timestamps; hand token boundaries to the diagnosis layer (`diagnosis.md`) for per-syllable scoring |
| Free speech (OPI, role-play) | sherpa streaming zipformer, `modified_beam_search`, `maxActivePaths=4–8`, hotwords = lesson/role-play vocabulary (score 1.5–2.5), endpoint rule1 2.4 s / rule2 1.4 s (defaults), `reset` on endpoint | plain transcript + timestamps for the dialogue partner / LLM; show low-`ysProbs` spans as "unsure" |
| Fallback (no model installed) | Google on-device recognizer with §5(a) settings | N-best strings |

### (d) Sizes, battery/latency, risks

- **APK growth**: ≈ 7–20 MB for JNI libs (arm64 only vs all ABIs; the full-ORT build is larger than a "mobile" ORT build). **Download**: 25 MB (14M) / 69 MB (multi-zh-hans) / 82 MB (WenetSpeech 76M) + 5 MB KWS, all int8. — **high** on model sizes
- **Latency**: streaming zipformer emits partials per ~320 ms chunk; desktop int8 RTF 0.03–0.07; NPU encoder 7–16 ms per 0.71 s chunk on Snapdragon 8-series; CPU phone RTF unmeasured here but expected ≪ 1 (see data points above). Endpoint detection is configurable (rule1/rule2/rule3), which directly addresses "stops on short pauses". — **medium**
- **Battery**: continuous int8 inference on 2 threads is comparable to a voice-call CPU load; gate with the engine's own endpointing and stop the stream when the page is not in a speaking exercise. — **low** (not measured)
- **Risks**: (1) no learner-speech CER exists for any of these models — expect higher error on non-native speech and validate with your own recordings; (2) model licences: sherpa-onnx code is Apache-2.0 but Paraformer/SenseVoice weights come from ModelScope (check their model licences before redistribution; the icefall/WenetSpeech zipformers are Apache-2.0 via k2-fsa); (3) the AAR is ~47 MB with all ABIs — use `abiFilters arm64-v8a` or APK splits; (4) GitHub release downloads need a resumable downloader and SHA check; (5) 16 kHz mono `AudioRecord` must be owned by the bridge (not the WebView's `getUserMedia`) to avoid two mic clients; (6) sherpa-onnx moves fast — pin the AAR version and model names.

## 6. What I could not verify

- Whether Google's provider honours `EXTRA_BIASING_STRINGS`, `EXTRA_SEGMENTED_SESSION`, `EXTRA_REQUEST_WORD_TIMING` for zh-CN (no documentation or issue found either way).
- CPU real-time factor and battery draw of the sherpa-onnx streaming zipformer-zh models on a named Android phone (only desktop, RK3588 and Snapdragon-NPU numbers exist).
- CER of the sherpa-onnx *exports* (14M, multi-zh-hans, Paraformer-small) on AISHELL-1/WenetSpeech; only the icefall WenetSpeech 76M training recipe publishes CER.
- Vosk zh timestamp granularity and whether `vosk-browser` runs acceptably on phones.
- The exact per-ABI size of the prebuilt sherpa-onnx AAR, and the minSdk it declares (the build docs do not state it; minSdk 21 is used by comparable projects such as vosk-android-demo).
- Moonshine tiny-zh licence text ("other" on the model card).
- One page (sherpa-onnx offline zipformer-CTC zh model page) could not be fetched; the Chinese zipformer-CTC model is confirmed to exist via the pub.dev feature list and the Kotlin `OfflineModelConfig.zipformerCtc` field, but its size is not recorded here.

## 7. Sources (all opened directly on 2026-11-28)

Official docs / APIs
- Android `RecognizerIntent` reference — https://developer.android.com/reference/android/speech/RecognizerIntent
- Android `SpeechRecognizer` reference — https://developer.android.com/reference/android/speech/SpeechRecognizer
- Android `RecognitionPart` reference — https://developer.android.com/reference/android/speech/RecognitionPart
- Android `PermissionRequest` (WebView mic) — https://developer.android.com/reference/android/webkit/PermissionRequest
- Android "Load in-app content" (WebViewAssetLoader, opaque origins) — https://developer.android.com/guide/webapps/load-local-content
- Chromium: CORS and WebView API — https://chromium.googlesource.com/chromium/src/+/HEAD/android_webview/docs/cors-and-webview-api.md
- ML Kit GenAI Speech Recognition API — https://developers.google.com/ml-kit/genai/speech-recognition/android
- Google Developers blog, on-device ASR/TTS in AI Edge Gallery (10 Nov 2026) — https://developers.googleblog.com/on-device-speech-recognition-and-text-to-speech-in-google-ai-edge-gallery/

sherpa-onnx / icefall
- Repo (features, platforms, licence) — https://github.com/k2-fsa/sherpa-onnx
- Releases (AAR assets) — https://github.com/k2-fsa/sherpa-onnx/releases
- Streaming zipformer models (zh) — https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html
- Streaming Paraformer models — https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-paraformer/paraformer-models.html
- Offline Paraformer models — https://k2-fsa.github.io/sherpa/onnx/pretrained_models/offline-paraformer/paraformer-models.html
- SenseVoice models — https://k2-fsa.github.io/sherpa/onnx/sense-voice/pretrained.html
- Keyword-spotting models — https://k2-fsa.github.io/sherpa/onnx/kws/pretrained_models/index.html
- Hotwords (contextual biasing) — https://csukuangfj.github.io/sherpa/onnx/hotwords/index.html
- Homophone replacer — https://k2-fsa.github.io/sherpa/onnx/homophone-replacer/index.html
- Android build guide (lib sizes, assets) — https://k2-fsa.github.io/sherpa/onnx/android/build-sherpa-onnx.html
- WASM build guide — https://k2-fsa.github.io/sherpa/onnx/wasm/build.html
- WASM zh-en Space (file sizes) — https://huggingface.co/spaces/k2-fsa/web-assembly-asr-sherpa-onnx-zh-en/tree/main
- Kotlin API sources — https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/master/sherpa-onnx/kotlin-api/OnlineRecognizer.kt , .../OfflineRecognizer.kt , .../KeywordSpotter.kt
- pub.dev sherpa_onnx feature/model list — https://pub.dev/documentation/sherpa_onnx/latest/
- icefall WenetSpeech results — https://github.com/k2-fsa/icefall/blob/master/egs/wenetspeech/ASR/RESULTS.md
- Qualcomm AI Hub Zipformer (NPU latency) — https://huggingface.co/qualcomm/Zipformer

Other engines
- Vosk models — https://alphacephei.com/vosk/models
- vosk-api repo — https://github.com/alphacep/vosk-api
- vosk-android-demo build.gradle — https://raw.githubusercontent.com/alphacep/vosk-android-demo/master/app/build.gradle
- vosk-browser — https://github.com/ccoreilly/vosk-browser
- whisper.cpp — https://github.com/ggml-org/whisper.cpp
- OpenAI Whisper README (model table) — https://github.com/openai/whisper
- Whisper paper (per-language tables) — https://arxiv.org/pdf/2212.04356
- Moonshine tiny-zh model card — https://huggingface.co/moonshine-ai/moonshine-tiny-zh
- Flavors of Moonshine paper — https://arxiv.org/html/2509.02523v1
- Picovoice Leopard repo — https://github.com/Picovoice/leopard
- Picovoice languages blog — https://picovoice.ai/blog/speech-to-text-languages
- WeNet AISHELL-1 recipe results — https://github.com/wenet-e2e/wenet/blob/main/examples/aishell/s0/README.md
- WeNet pretrained models — https://wenet-e2e.github.io/wenet/pretrained_models.html
- FunASR repo — https://github.com/modelscope/FunASR ; Alibaba Paraformer Android SDK (cloud) — https://help.aliyun.com/en/model-studio/android-sdk-for-paraformer-real-time-service

Papers / community
- Decoupling recognition and transcription in Mandarin ASR (pinyin units) — https://ar5iv.labs.arxiv.org/html/2108.01129
- In-browser vs native DNN inference on phones — https://arxiv.org/html/2402.05981v2
- Client-side ASR in the browser (June 2026 practitioner article) — https://www.forasoft.com/learn/ai-for-video-engineering/articles-ai/client-side-asr-faster-whisper-wasm-browser
- Stack Overflow: silence extras ignored by Google (2016) — https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/a/38150919
- Stack Overflow: confidence only for first result (2013) — https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/questions/18765419/android-speechrecognizer-confidence-values-are-confusing
- Stack Overflow: Android 13 speech changes (unanswered) — https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/questions/76975870/speech-recognition-on-android-13
