# Diagnosing a learner's Mandarin pronunciation errors from audio, and leading them to correction

Research report for HSK Reader (single-file HTML/JS in an Android WebView, small Java bridge, offline-first, APK; an opt-in 40–100 MB model download is acceptable). Compiled 2026-11-28 from web sources opened directly; every bullet carries a URL and a confidence rating (high = stated in a primary source I opened; medium = stated in a secondary source or only partially verifiable; low = my inference or unverified).

Scope reminder: the learner reads a KNOWN target (pinyin + tones known in advance) or speaks freely. Today the app only diffs a Google speech-recognizer transcript against the target, which cannot say *which* tone or sound was wrong. The goal is per-syllable diagnosis of (a) tone, (b) initial/final substitution, (c) omission/insertion, followed by a correction loop (hear model → see contour → re-record → compare).

---

## 0. Executive summary

- Tone diagnosis from pitch is feasible fully in JS/WASM for the *known-target* case, but the literature shows pitch-only tone recognition of **learner** speech is far noisier than for native speech (per-tone accuracies of roughly 37–65% for an F0-variation baseline vs 73–87% with acoustic-model-based "Goodness of Tone" on the same iCALL learner data). Rule-based contour checks against the expected tone (after applying sandhi) should therefore be reported as *graded deviation* with confidence, not as hard "you said tone 2" verdicts. (Sources: Tong et al. 2015; Chen et al. 2015; see §1.)
- The one open, on-device-sized model that gives per-10 ms **tonal-phone posteriors for Mandarin** is `charsiu/zh_w2v2_tiny_fc_10ms` (≈40 MB INT8 ONNX, 210 tonal phones, already ported to onnxruntime-web as `charsiu-js`). It enables forced alignment on the known text, GOP-style scores per initial/final, tone diagnosis via competing tonal finals (= GOT), and restricted-competitor substitution diagnosis (= ERN). Its alignment quality on non-standard speech is weaker than Kaldi/MFA, so it should be used with tolerant thresholds. (§2, §6-T2.)
- Commercial Chinese assessment APIs (iFLYTEK ISE, Tencent SOE, Alibaba SSECP) do return per-syllable tone/initial/final error labels with confidence; Azure zh-CN returns phoneme accuracy and omission/insertion but its prosody and "spoken phoneme" diagnosis are en-US only. None of the ones I checked documents an offline SDK. (§3.)
- Feedback-loop evidence: perceptual training transfers to production (Wang et al. 2003); pitch-contour visuals are at least as good as number/colour cues (Godfroid et al. 2017); learner-created pitch curves compared with native curves improved production in a 9-week study (Chun et al. 2015) but visual feedback in a short lab repetition paradigm did not (Cheng 2017); medium (not strong) exaggeration of the model is most effective (PTeacher); and corrective feedback that is only ~66% accurate produced the same gains as 100%-accurate feedback while 33% produced none (Silpachai et al. 2024). (§4.)
- Validation without a lab: inject synthetic errors (TTS with wrong tones/pinyin, pitch-shifted contours), record a small native set, compute per-tone confusion matrices and FAR/FRR/diagnostic-accuracy, and compare with ≥2 human raters (expect only moderate inter-rater agreement; Fleiss κ ≈ 0.5 for tone goodness in Peabody & Seneff 2009). (§5.)
- Recommended plan: T1 (JS pitch + energy, known target, rules + templates, confidence-gated feedback) → T2 (charsiu tiny via native/ORT-web bridge: alignment, GOP, GOT, ERN-style substitution, omission) → T3 (optional iFLYTEK/Tencent/Alibaba/Azure online cross-check). (§6.)

---

## 1. Tone diagnosis from pitch

### 1.1 Pitch trackers: accuracy, cost, and what runs in a WebView

| Tracker | Type | Accuracy evidence | CPU cost | JS/WASM availability | On-device verdict |
|---|---|---|---|---|---|
| Praat autocorrelation (Boersma) | DSP | Clean harmonic-mean score 90.1 (SwiftF0 benchmark); best voicing F1 clean (93.6); drops to 76.1 at 10 dB SNR | ~7 ms / 5 s clip (fastest in benchmark) | No maintained JS port found | Algorithm easy to re-implement; best speed/accuracy trade-off for clean speech |
| RAPT / REAPER | DSP | Clean 82.5, noisy 74.7 (SwiftF0 benchmark); REAPER had the lowest MAE (8.75 Hz) in the LibriSpeech study and did not need post-processing | ~13.6 ms / 5 s | No JS port found | Good but no ready JS |
| pYIN | Probabilistic YIN | Clean 85.3, noisy 80.0 (best DSP method in noise) | ~1.4 s / 5 s clip | No JS port found; C++ in sevagh/pitch-detection | Heavy; threshold reported as not robust |
| YIN | DSP | Original YIN not benchmarked in SwiftF0; pitchfinder author rates it best speed/accuracy balance but "occasionally returns wildly incorrect values" | Low | `pitchfinder` (JS, YIN/AMDF/McLeod/Dynamic Wavelet) | Feasible; needs post-processing |
| McLeod Pitch Method (MPM) | DSP (NSDF) | Returns pitch + clarity 0–1; "fast and accurate enough" for tuners (library claim) | Low | `pitchy` (pure ES module, 0BSD); `pitchlite` (C++→WASM, AudioWorklet) | Feasible; clarity gives a voicing cue |
| SWIPE | DSP | Clean 81.3, noisy 71.4 | n/a | None found | Not recommended |
| CREPE (full) | CNN, 22M params | Outperforms pYIN/SWIPE per authors; but in SwiftF0 benchmark RPA 70.9 clean; TFLite fp16 is 44.5 MB; 75–81 ms/frame on Pixel 8a GPU | High | TF.js browser demo uses a model with <3% of full parameters and makes more octave errors | Too heavy for per-frame use in a WebView |
| SwiftF0 | CNN, 95,842 params | Clean 94.1, noisy 91.8 harmonic mean (best in its benchmark; evaluated on music + a synthetic Mandarin TTS set) | ~133 ms / 5 s clip on CPU (42× faster than CREPE) | ONNX; browser demo runs client-side in WASM | Best accuracy/size candidate for a tiny model; needs independent check on real learner speech |

Findings:

- Praat's maintainers now recommend *filtered* autocorrelation (since 2023) with a 50–800 Hz range that "may not have to be adapted to the speaker's gender"; octave cost 0.055/octave and silence threshold 0.09 are the standard values; filtering cut big octave drops from 0.54 to 0.15 of voiced frames on their test set. https://www.fon.hum.uva.nl/praat/manual/how_to_choose_a_pitch_analysis_method.html — **high**
- SwiftF0 (95,842 params) reports harmonic-mean accuracy 94.07 clean / 91.80 at 10 dB SNR versus pYIN 85.27/79.99, Praat 90.13/76.10, CREPE 80.70/78.97, with ~132.6 ms per 5 s clip on CPU; the speech portion of its evaluation is a *synthetic Mandarin TTS* set, not real learner speech. https://arxiv.org/html/2508.18440v1 and https://github.com/lars76/swift-f0 — **high** for the numbers, **medium** for transfer to real learner audio
- In a LibriSpeech study, REAPER had the lowest raw MAE (8.75 Hz), CREPE and pYIN had very large raw MAE (138 Hz and 115 Hz) that fell to 10.5 Hz and 54 Hz after confidence thresholding + median + Kalman smoothing; pYIN's threshold was flagged as not robust. https://aclanthology.org/2024.icnlsp-1.43.pdf — **high**
- Praat's raw-autocorrelation path can miss creaky pitch jumps; setting the jump cost to zero and screening tokens by an F0 ratio (halving < 0.6, doubling > 1.7) exposes genuine octave jumps from creak. https://www.fon.hum.uva.nl/paul/papers/2024-intsp-WatkinsBoersmaHamann.pdf — **high**
- JS libraries: `pitchy` implements MPM and returns pitch plus a 0–1 clarity value (0BSD, pure ES module). https://github.com/ianprime0509/pitchy — **high**. `pitchfinder` offers YIN, McLeod, AMDF, Dynamic Wavelet and a whole-buffer `frequencies()` helper. https://github.com/peterkhayes/pitchfinder — **high**. `pitchlite` is MPM compiled to WASM with an AudioWorklet example (MIT). https://awesome.ecosyste.ms/projects/github.com%2Fsevagh%2Fpitchlite — **medium** (page is a mirror of the repo). sevagh/pitch-detection (C++) has MPM, YIN-FFT, pYIN; SWIPE was removed in 2023. https://github.com/sevagh/pitch-detection — **high**
- CREPE: full model TFLite fp16 is 44.5 MB; 75–81 ms per 1024-sample frame on a Pixel 8a GPU, 8.8 ms on a Galaxy S26 GPU; input 16 kHz, 1024-sample window, 360-bin output. https://huggingface.co/litert-community/CREPE-pitch-LiteRT — **high**. The CREPE browser demo uses a model with "less than 3 percent" of the full parameters and may make more octave errors. https://marl.github.io/crepe — **high**
- In-browser DNN inference on mobile is about 15.8× slower than native on CPU and 7.8× on GPU (20 Android phones, Chrome); WASM SIMD cuts latency ~50% and threads another 11–31% (measured on PC). https://arxiv.org/html/2402.05981v2 — **high** for the numbers; implication for a WebView: run tiny models (SwiftF0, charsiu-tiny) *after* recording, not per-frame in real time, or run them through the Java bridge with ONNX Runtime Android.

**Verdict for T1:** MPM (pitchy) or YIN (pitchfinder) at 16 kHz, 40 ms window / 10 ms hop, range 60–500 Hz, clarity/aperiodicity gate, median filter, octave-jump repair, is fully feasible in-page. Expect occasional octave errors and loss of F0 in creaky low Tone 3 (see §1.4). SwiftF0 via onnxruntime-web is a drop-in upgrade later.

### 1.2 Speaker normalisation and the 5-level (Chao) scale

- Chao tone letters for the four tones: T1 = 55, T2 = 35, T3 = 214, T4 = 51; in connected speech T3 before T1/T2/T4 is usually realised as a half-third 21 (low). https://www.polyu.edu.hk/bepth/introduction-to-phonetics/tones/basic-tones/ — **high**
- Neutral tone is short and low after T1/T2/T4 and higher after T3. https://www.polyu.edu.hk/bepth/introduction-to-phonetics/tones/neutral-tone/ — **high**. A 2026 corpus study finds the neutral tone converges to a mid-to-low final target with tone-pattern-specific shapes (e.g., Beijing T2-T5 has a late rise). https://arxiv.org/pdf/2606.26360 — **high**
- T-value (Shi & Wang 2006): `T = 5 · (log10 f − log10 fmin) / (log10 fmax − log10 fmin)`, mapped 0–0.99→1, 1–1.99→2, … 4–5→5; it is the most used normalisation in Chinese tone literature; a comparison of 16 methods found all gave >89% tone classification and preferred semitones relative to the speaker's mean F0 (ST-AvgF0). https://preview.aclanthology.org/moar-dois/Y18-1095.pdf — **high**
- Semitone conversion `12·log2(f / mean_f)` and log z-scores are recommended over raw Hz because pitch perception is logarithmic; z-scores should be computed over all of a speaker's tokens, not per token. https://ojs.uni-passau.de/index.php/calcip/article/download/347/316/673 — **high**
- Peabody & Seneff normalised learner F0 by removing utterance declination with a linear model, scaling the utterance mean to a global mean, then mapping log-F0 onto Chao's 5-point scale so native and learner contours are directly comparable; six native annotators rating 14,845 learner syllables agreed 91.1% raw but only Fleiss κ = 0.515. https://sls.csail.mit.edu/archives/root/publications/2009/Interspeech09_Peabody.pdf — **high**
- Per-utterance zero-mean/unit-variance normalisation of F0 (and MFCCs) was used in the best-performing DNN tone recogniser on broadcast news; restricting normalisation to voiced frames made no difference. https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/speechprosody2014-accurate-mandarin-tone-classification.pdf — **high**

**Practical rule (low confidence, my synthesis):** keep a per-learner running estimate of F0 median and 5th/95th percentiles across sessions (so a one-word T1 recording is not mapped to "level 3"), convert to semitones relative to the median, and map to 5 levels using the running range; fall back to utterance range only when the running estimate has < ~30 s of voiced speech.

### 1.3 Syllable segmentation within a sentence

- All tone-recognition papers with good numbers use forced alignment to get syllable (final) boundaries: Peabody & Seneff assign each tone to the syllable's *final* and interpolate gaps. https://sls.csail.mit.edu/archives/root/publications/2006/peabody_ISCSLP06.pdf — **high**. Chen et al. 2021 use forced alignment for syllable boundaries and "tri-tone" segments that include half of each neighbour. https://arxiv.org/abs/2104.05657 — **high**
- Energy-based alternative: de Jong & Wempe's Praat script detects syllable nuclei as intensity peaks preceded by a dip and voiced; it is the standard automatic syllable counter in phonetics. https://sites.google.com/view/uhm-o-meter/scripts/syllablenuclei_v3 (script page) and https://dx.doi.org/10.3758/BRM.41.2.385 — **medium** (I did not open the paper text; the method is widely reused)
- Cheng (2012) compared each speaker's energy and pitch contours with ideal contours after syllable-level normalisation and reached human–machine correlation 0.77 (response level) / 0.85 (participant level), above human–human 0.66. https://www.isca-archive.org/interspeech_2012/cheng12_interspeech.html — **high**
- Tone.me (MIT student project) segmented syllables with Whisper + stable-ts before tone classification; its demo is offline and no accuracy is reported. https://www.github.com/tone-me/tone-me — **high**

**For T1 (no model):** with the target known you know N syllables and the initial class of each (voiceless obstruent initials leave an unvoiced gap; sonorant initials m/n/l/r and zero-initials do not), so: find voiced runs (clarity > threshold and RMS > floor), split at energy valleys, then run a dynamic-programming assignment of voiced runs to N finals using expected-duration priors (neutral-tone syllables short). This is my design (low confidence); it fails on run-together syllables and on omitted syllables, which is why T2's forced alignment matters.

### 1.4 Classifying the produced tone from the contour

Reported accuracies (native vs learner, pitch-only vs acoustic-model):

| Study | Data | Features/model | Result |
|---|---|---|---|
| Ryant et al. 2014 | Native broadcast news (HUB4-NE) | Frame DNN on MFCC + pitch-change (SACD), context of ±2 segments | Tone error 15.6% (MFCC+SACD); pitch-only features alone 24.9–28.7% error; knowing phone identity alone (oracle) still 52% error, so segmental context matters. https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/speechprosody2014-accurate-mandarin-tone-classification.pdf — **high** |
| Lugosch & Tomar 2018 | Native AISHELL-1 | Cepstrogram CNN + BiGRU + CTC (no alignment needed) | Tone error rate 11.7%; neutral tone only 73.6% correct; T3 82.9% (confused with T2 via sandhi). https://arxiv.org/pdf/1807.02465 — **high** |
| Chen et al. 2021 | Native AISHELL-3 | ResNet on mel-spectrogram + syllable features + context ±3 | 92.6% accuracy; gains plateau beyond ±3 syllables; native only. https://arxiv.org/abs/2104.05657 — **high** |
| Fine-tuned wav2vec2-large | Native AISHELL-1 | Framewise tone classification | 95.95% tone accuracy. https://arxiv.org/pdf/2503.04814v1 — **high** |
| ToneCL 2025 | Tone Perfect isolated syllables (6 speakers) | 0.5M-param CNN, contrastive pretraining, 10-shot | 91.6% (six speakers), 98.3% (one speaker). https://arxiv.org/pdf/2609.24903 — **high** |
| Tong et al. 2015 (GOT) | iCALL learners (EN/FR/RU L1), 10,118 test syllables | Token-FFV (F0-variation n-gram) baseline vs tonal-phone posteriors | Baseline per-tone 64.8/46.1/36.8/43.7%; GOT general 73.2/70.7/56.4/79.3%; L1-specific 77.7/78.2/60.3/87.0%. https://www.isca-archive.org/interspeech_2015/tong15_interspeech.pdf — **high** |
| Peabody & Seneff 2006 | US learners (LT, DLI) | Legendre coefficients + 16-mixture GMM per tone trained on native | Native-trained classifier recognised the intended tone in only 41.3% (LT) and 29.0% (DLI) of learner syllables; 92.2%/81.3% after resynthesising corrected contours. https://sls.csail.mit.edu/archives/root/publications/2006/peabody_ISCSLP06.pdf — **high** |
| Siamese ResNet-18 (2025) | Tibetan-L1 learners, 79k syllables | WORLD F0 → 5-level T-value → 1D/2D image, contrastive loss | Objective RMSE 0.435 vs labels; expert-agreement RMSE 1.5 on a 0–5 deviation scale. https://pmc.ncbi.nlm.nih.gov/articles/PMC12238616/ — **high** |
| TAM-BLSTM (SPIE 2022) | Biaobei (native TTS corpus) | Target-approximation parameters + attention BLSTM | +2.3% over basic F0 statistics; absolute numbers not in abstract. https://ebooks.spiedigitallibrary.org/conference-proceedings-of-spie/12258/1225816/Tone-error-detection-of-continuous-Mandarin-speech-for-L2-learners/10.1117/12.2639121.full — **medium** |

Specific phenomena to handle:

- **Tone 3 sandhi:** in spontaneous Taiwan Mandarin, T3-T3 words become indistinguishable from T2-T3 once word identity is controlled; speaker is the strongest predictor of contour shape. https://arxiv.org/html/2408.15747v2 — **high**. Learners over-apply the sandhi rule where it does not apply, and T3 (low) and T2 (rising) are the most frequent *substituted-in* tones. https://www.degruyterbrill.com/document/doi/10.1515/caslar-2016-0003/html — **high**
- **Neutral tone:** Yuan & Liberman found neutral-tone GOP correlated best with proficiency only when modelled as *ditones* (r = 0.364 vs 0.238 for monotone), i.e., it must be judged relative to the preceding tone. https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/interspeech2016-phoneme-phone-boundary-tone.pdf — **high**
- **Creaky voice:** creak is most likely in T3 and the neutral tone, then T2 and T4, more at larger prosodic boundaries, and in a band around 110 Hz (men) / 170 Hz (women); men creak more. https://www.isca-archive.org/interspeech_2017/kuang17_interspeech.html — **high**. Fry co-occurs with low tones and listeners integrate it as a "low" cue, so a tracker's "unvoiced" in the middle of T3 should be treated as evidence of low pitch, not as missing data. https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/icassp2016-%20vocal-fry-pitch-perception.pdf — **high** for the fry/low-tone co-occurrence, **low** for my handling rule
- **Coarticulation / context:** tone accuracy improves with ±1–3 syllables of context (Chen 2021; Ryant 2014) and acoustic-only models cannot resolve sandhi-neutralised sequences without a language model (Lugosch). Because the target is known, the app can apply the sandhi rules to the expected sequence instead of guessing. — **high**
- **Learner error geography:** in iCALL, 32% of syllables had tone errors; T3 was correct only 58.8% and most often heard as T2 (19.3%); T1→T4 11.7%; T2→T1 13.3%; (T3,T3) pairs were correct only 9.6%; Romance/Slavic L1 speakers overproduce T1. https://www.isca-archive.org/interspeech_2015/chen15f_interspeech.pdf — **high**. Bad learner tones differ from native in both register and shape, while good learner T4s have an even sharper fall than natives. https://sls.csail.mit.edu/archives/root/publications/2009/Interspeech09_Peabody.pdf — **high**. After perceptual training, learners' pitch *contour* shape improved more than pitch *height*. https://core.ac.uk/download/213404728.pdf — **high**

**Limits of a pure JS/WASM approach (my assessment, medium confidence):** with the target known, rule/template checks on a normalised contour can reliably flag *gross* deviations (level vs rising vs falling vs low; wrong register), which is where most learner errors lie (T1↔T4, T2↔T1, T3↔T2). They cannot reliably separate T2 from sandhi-T3, judge neutral tones without the preceding syllable, or score syllables where F0 drops out (creak, voiceless initials eating the onset), and they are blind to segmental errors. The learner-speech numbers above (37–65% per tone for an F0-variation baseline) are a warning that unconstrained *recognition* of the produced tone is unreliable; *verification* against the known tone with a confidence margin is the right framing.

---

## 2. Segmental diagnosis (initials/finals): MDD methods, datasets, on-device models

### 2.1 Methods and reported numbers

| Method | Where tested | Numbers | On-device suitability |
|---|---|---|---|
| GOP (posterior/likelihood ratio from a native acoustic model + forced alignment) | NTNU MAS corpus (Mandarin L2) | Recall 0.518 / precision 0.635 / F1 0.570; GOP+MFC F1 0.652. https://arxiv.org/pdf/2005.08440 — **high** | Needs only a native phone model with timestamps; works with the known text |
| CTC-attention E2E with text prompt (Mandarin) | Same MAS corpus (15.8 h L2 train, 7.5 h L2 test, 14k errors) | F1 0.692 (SR); 0.702 with phone-stream prompt. https://arxiv.org/pdf/2005.08440 — **high** | Needs L2 training data; model not released |
| Logit-based GOP variants | MPC (simulated errors) & speechocean762 (English) | GOP_Margin accuracy 0.851 (MPC); GOP_DNN MCC 0.367 (speechocean); "fast, non-trainable"; forced-alignment errors on non-native speech cause low precision. https://arxiv.org/abs/2506.12067 — **high** | Same inputs as GOP; cheap to add |
| Speech-attribute decision trees (Mandarin initials, iCALL) | 21 initials, 30 learners, 1,662 utterances | FAR 17.7%, FRR 7.8%, diagnostic accuracy 96.8%; feedback traced from tree path (voicing, aspiration, manner, place). https://www.isca-archive.org/interspeech_2016/li16j_interspeech.pdf — **high** | Attribute scoring needs attribute DNNs (not released) but the *diagnosis vocabulary* (aspiration/place) is reusable |
| ERN with auto-derived phonological rules | CU-CHLOE (Cantonese→English) | Manual 51 rules: FAR 51%, FRR 15%, DA 30.8%; auto rules F1 0.42 vs 0.22 manual. https://www1.se.cuhk.edu.hk/~hccl/publications/pub/Lo_INTERSPEECH2010_20100710.pdf — **high** | Rule sets restrict competitors; cheap at inference |
| Unsupervised ERN + DTW rescoring (Mandarin, English-L1, iCALL) | 61 train / 56 test speakers | FRR −14% relative at 50% FAR; free pinyin recognition had FRR > 25%, "unsuitable for CAPT". https://sls.csail.mit.edu/archives/root/publications/2016/AnnLee_ICASSP-16.pdf — **high** | Confirms: do not diagnose from a free transcript |
| Phonological-attribute wav2vec2 CTC (English, Mandarin L1 among 6) | L2-ARCTIC | Phoneme-level FRR 7.3%, FAR 39.5%, DER 15.8%; attribute level 88% detection, 97% diagnosis (authors' summary); models 95M–317M params. https://par.nsf.gov/servlets/purl/10477829 — **high** | Too large for the budget |
| Phonological-level wav2vec2 for *Mandarin* MDD incl. tones (2026) | not given in abstract | FAR −10.1% rel., DER −23.6% rel. vs phoneme-only baseline. https://arxiv.org/abs/2606.22022 — **medium** (abstract only) | Unknown size; not released as far as I could verify |
| L1-aware multilingual E2E MDD (EN/AR/ZH) | L2-ARCTIC, LATIC, AraVoiceL2, EpaDB, speechocean762 | PER and FRR gains; no sizes. https://arxiv.org/abs/2309.07719 — **medium** | Not on-device |
| Pinyin-with-tone CTC recogniser (native) | AISHELL-1 | Pinyin+tone unit error rate 4.3% without LM; tones are needed as units. https://ar5iv.labs.arxiv.org/html/2108.01129 — **high** | wav2vec2-large; too big, but shows pinyin+tone units are learnable |

Review-level context: GOP lacks context information and cannot by itself identify deletion/insertion/substitution; ERNs depend on expert or data-derived error patterns; typical MDD F1 across corpora ranges roughly 0.60–0.81; the review states no "acceptable accuracy" threshold. https://arxiv.org/pdf/2310.13974 — **high**

### 2.2 Datasets for Mandarin learner speech

| Corpus | Size / speakers | L1s | Annotation | Availability |
|---|---|---|---|---|
| iCALL (I2R Singapore, 2015) | 142 h, 90,841 utterances, 305 speakers | 24 native countries, European learners; EN/FR/RU subsets used | Manual pinyin transcription incl. tones; fluency ratings; error tables (initials: 6 of top-10 aspiration errors; s→sh 2.2%, z→zh 2.8%, q→ch 3.6%) | On request. https://www.isca-archive.org/interspeech_2015/chen15f_interspeech.pdf ; review table https://arxiv.org/pdf/2310.13974 — **high** |
| NTNU MAS (Mandarin Annotated Spoken) | L2 train 15.8 h/63 spk, test 7.5 h/44 spk, 14,247 test errors | not named | Phone-level mispronunciation by ≤4 assessors (majority vote) | Not public as far as I could find. https://arxiv.org/pdf/2005.08440 — **high** |
| OMPAL (Interspeech 2025) | 2.9 h, 1,768 utterances, 46 French learners | French | Word-level consonant/vowel/*tone* correctness; sentence accuracy/fluency/prosody; 3 experts per utterance | Open for commercial and non-commercial use. https://www.isca-archive.org/interspeech_2025/hsieh25b_interspeech.pdf — **high** |
| LATIC | ~4 h, 2,579 utterances, 4 speakers | RU/KO/FR/AR | sentence scores | Public. https://arxiv.org/pdf/2310.13974 — **medium** |
| SingaKids-Mandarin | ~75 h speech, 255 children | English-L1 Singaporean | phone level | On request. https://arxiv.org/pdf/2310.13974 — **medium** |
| PSC (Putonghua Shuiping Ceshi) readings | 604 speakers, 42 articles, BNU 2011 | native dialect speakers | examiner proficiency scores only | Not public. https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/interspeech2016-phoneme-phone-boundary-tone.pdf — **high** |
| Tone Perfect (MSU) | Isolated monosyllables, 6 speakers | native | tone labels | Repository access was limited when I tried (https://tone.lib.msu.edu/related). Used by ToneCL and toneapp. — **medium** |
| speechocean762 | 5,000 utterances, 250 speakers | Mandarin L1 → **English** L2 | phoneme/word/sentence scores | OpenSLR, free. https://www.arxiv.org/pdf/2104.01378 — **high** (not Mandarin L2) |
| AISHELL-1/3, THCHS-30, MagicData | native | — | text | public; used to train native acoustic/tone models (e.g., AISHELL-3 85 h/218 spk). https://arxiv.org/abs/2104.05657 — **high** |

"CMLR" is a lip-reading corpus, not a learner corpus (not verified further). I did not find a public "MDD Mandarin challenge" dataset; OMPAL is the only open Mandarin L2 set with tone labels I could confirm.

### 2.3 Pretrained open models that could run on-device

| Model | Output | Size | Runtime | Fit for the task |
|---|---|---|---|---|
| `charsiu/zh_w2v2_tiny_fc_10ms` (MIT) | Frame classification: logits over **210 tonal phones** every 10 ms; forced alignment with text; textless alignment also supported | 93.6 MB fp32 PyTorch; **≈40 MB INT8 ONNX** (`charsiu-js-models`) | onnxruntime-web (browser) via `charsiu-js` 0.2.0, or ONNX Runtime Android via the bridge; includes a g2pM port (CEDICT + BiLSTM) for polyphone resolution | **Primary T2 candidate**: gives alignment + per-phone posteriors + tone-variant posteriors for GOP/GOT/ERN. https://github.com/lingjzhu/charsiu , https://huggingface.co/charsiu/zh_w2v2_tiny_fc_10ms/tree/main , https://huggingface.co/mnaoizyyy/charsiu-js-models , https://www.pkgstats.com/pkg:charsiu-js — **high** for sizes/outputs; training data and phone-set details could not be verified (no model card; raw config blocked) — **low** |
| `charsiu/zh_xlsr_fc_10ms` | same, XLSR backbone | ≈357 MB INT8 | same | Over budget; "more robust on real recordings" per the port's notes — **medium** |
| Charsiu-Mandarin-FC alignment quality | — | — | — | On Chengdu-dialect speech: 56.0% of phone boundaries within 50 ms vs 81.4% for Mandarin-MFA; mean error 77.9 ms vs 32.7 ms. Expect similar degradation on accented learner speech. https://arxiv.org/pdf/2607.21332 — **high** |
| MFA `mandarin_mfa` v3.3 (CC-BY-4.0) | Kaldi GMM-HMM aligner, IPA-style phones, ~738 h training | n/a | Kaldi/Python only | Not on-device; useful as an *offline reference aligner* for building the validation set. https://huggingface.co/MontrealCorpusTools/mandarin_mfa — **high** |
| Label-prior CTC aligner (TorchAudio recipe) | phone boundaries | ~5M params TDNN | PyTorch; English only released | Shows small CTC aligners can match MFA after fine-tuning (PBE 30 ms on Buckeye); a Mandarin version would have to be trained. https://arxiv.org/html/2406.02560v2 — **high** |
| sherpa-onnx Paraformer-zh small (Apache-2.0) | Characters (8,359-token vocab), non-autoregressive | 82 MB INT8 | sherpa-onnx (Android, WASM) | Character output + LM bias hides phone errors; only useful for omission/extra-syllable and gross substitutions (same limitation as the current Google transcript). https://huggingface.co/OpenVoiceOS/paraformer-zh-small-onnx — **high** |
| sherpa-onnx Zipformer CTC zh (small / regular / xlarge, 2025) | Characters; CTC | not stated on the page | sherpa-onnx | Could be used for CTC segmentation on the known text, but CTC is "peaky" (predicted phone duration 21 ms vs 82 ms truth), which hurts phone-level scoring. https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-ctc/index.html , https://arxiv.org/html/2406.02560v2 — **medium** |
| sherpa-onnx platform | ASR, VAD, speaker ID, TTS, KWS, *forced alignment*, WebAssembly, Android | — | — | Runs fully offline; no pronunciation-assessment or phoneme-posterior feature found on the index page. https://k2-fsa.github.io/sherpa/onnx/ — **medium** (page truncated; the pretrained-models index was blocked) |
| wav2vec2 pinyin+tone CTC (research) | pinyin with tones | wav2vec2-large | — | Not released at usable size. https://ar5iv.labs.arxiv.org/html/2108.01129 — **medium** |

---

## 3. What products do and return

| Product | Granularity / fields for Chinese | Tone handling | Error types | Offline | Cost |
|---|---|---|---|---|---|
| **iFLYTEK ISE (Pronunciation Assessment, streaming WebSocket)** | `read_syllable` / `read_word` / `read_sentence` / `read_chapter`; result XML per syllable and per phone: `content`, `symbol` (pinyin; tone 5 = neutral), `beg_pos`/`end_pos`, `time_len`, `phone_score`, `tone_score`, `total_score`, plus accuracy/fluency/integrity for sentences | `mono_tone` per phone; `perr_msg` = 1 vocalisation (initial/vowel) error, 2 tone ("modulation") error, 3 both; `perr_level_msg` confidence 1–3 | `dp_message` 0 normal, 16 missed, 32 added, 64 readback, 128 replace | Not stated on the API page; demos are online only | Not on the page. https://global.xfyun.cn/doc/voiceservice/ise/API.html — **high** for fields, **low** for pricing/offline |
| **Tencent SOE / SOE-N** | `Words[]` with `PronAccuracy`, `MemBeginTime/EndTime`, `MatchTag`; `PhoneInfos[]` with `Phone`, `ReferencePhone`, `PronAccuracy`, `MatchTag`; Chinese phones look like `j`, `i4`, `ao` (tone digit on the nucleus) | SOE-N pinyin mode (`eval_mode=8`, up to 30 pinyin, 60 s) returns per word a `Tone` object `{Valid, RefTone, HypothesisTone}`; in the sample `Valid=false` | `MatchTag` values undefined in the doc | Android SDK "requires network" | Not shown. https://cloud.tencent.com/document/product/884/32605 , https://cloud.tencent.com/document/product/1774/107402 , https://cloud.tencent.com/document/product/1774/107356 — **high** for fields; tone validity in practice unverified — **low** |
| **Alibaba Cloud SSECP speech evaluation** | Chinese pinyin / words / sentences / paragraphs / poems; per character: `chn_char`, `char` (pinyin), `overall`, `pron`, `phn` (score without tone), `tone` (0–4), `tonescore`, `confidence` (5 probabilities neutral→T4), `start/end/dur`; `phone[]` with initial/final `score` and times (`outputPhones=2` gives actual initial/final) | explicit per-character tone decision + 5-way confidence | `dp_type` 0 normal, 1 missed, 2 repeated, 3 unscored | Not stated (Android/iOS SDKs listed, online) | Billing on a separate page. https://help.aliyun.com/en/document_detail/2996317.html , https://help.aliyun.com/en/document_detail/2996297.html — **high** for fields |
| **Azure Pronunciation Assessment (zh-CN)** | Accuracy (phoneme/syllable/word/text), Fluency, Completeness, Prosody, PronScore; phoneme names for zh-CN in **SAPI** format only; `Mispronunciation` = word accuracy < 60; `Omission`/`Insertion` need `EnableMiscue` | No tone field documented; **Prosody**, syllable groups and **NBest spoken phonemes are en-US only**, so no "what you said instead" for Chinese | None, Omission, Insertion, Mispronunciation, UnexpectedBreak, MissingBreak, Monotone | Not documented (SDK streams to the service) | Billed like speech-to-text; scripted vs unscripted priced differently. https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment — **high**. Transparency note: trained on 100k+ h native speech; "score only represents the similarity distance" to natives; recommends per-scenario thresholds and human-in-the-loop for exams. https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/pronunciation-assessment/transparency-note-pronunciation-assessment — **high** |
| **Ponddy (patent US11081102)** | Forced aligner (MFCC) → GOP + rank-ratio per phoneme (0–100); separate CNN on MFCC "image" for tone → binary correct/incorrect per character; word tone correct only if all characters correct; tone only considered when phonetic score is Good | yes (binary) | Good/OK/Keep-up levels; pauses/s | — | — https://patents.google.com/patent/US11081102 — **high** (design), **low** (deployment) |
| **Speechling** | Human coach listens to the recording and replies within ~24 h (stated); Chinese is excluded from the free coaching tier; Unlimited from US$19.99/month | human | human | n/a | https://discoverdiscomfort.com/speechling-review-language-learning-free/ — **medium** (third-party review) |
| **ELSA** | English-focused; I found no Mandarin assessment product — **low** (not verified) |
| **HelloChinese / SuperChinese** | Engine not disclosed; I could not verify which vendor or what they return. A HelloTalk article notes scores differ by app, there is no common standard, and AI scoring is best for repeatable failure patterns (flat T2, incomplete T4). https://www.hellotalk.com/ja/blog/chinese-tone-ai-scoring-vs-native-feedback — **low** |

Open-source "tone trainer" projects: Tone.me (fine-tuned wav2vec2 on AISHELL-3, Whisper/stable-ts syllable splitting, Flask backend, no accuracy reported, hosting discontinued) https://www.github.com/tone-me/tone-me — **high**; toneapp (fastai spectrogram classifier on Tone Perfect, no neutral tone, no accuracy) https://github.com/cglangs/toneapp — **high**; autotone is CREPE-in-TF.js for singing, not Mandarin, but demonstrates CREPE + WASM in a browser https://github.com/alexcrist/autotone — **high**. None of these is a usable, validated component; the charsiu-js port is the only maintained-looking browser building block.

---

## 4. Feedback and correction loop: evidence and design

### 4.1 What the evidence says about feedback forms

- **Perception training transfers to production**: after ~2 weeks of tone identification training, native-judged production accuracy rose 57%→75% (trained words) and 55%→68% (new words); T3 rose only 25%→46% and remained hardest to *produce*; contour shape improved more than pitch height. https://core.ac.uk/download/213404728.pdf — **high**
- **Talker variability**: single-talker training produced stronger learning than four-talker training with no generalisation advantage for high variability (n = 60; word-repetition tone accuracy 0.71→0.79 regardless). Do not assume multi-voice models help. https://pmc.ncbi.nlm.nih.gov/articles/PMC6690337 — **high**
- **Visual cue type**: in a 303-learner web study, pitch contours and tone numbers had a small practical advantage over colour, and combining two visual cues did not add benefit. https://hub.hku.hk/handle/10722/244254 — **high**. Learners fixated most on Chao tone letters and least on numbers in an eye-tracking study. https://preview.aclanthology.org/moar-dois/2024.paclic-1.121.pdf — **high**
- **Learner-created pitch curves vs native curves** over 9 weeks (n = 35): auditory ratings improved pre→post, some tones improved acoustically, two-thirds found the curves helpful. https://escholarship.org/uc/item/2724q6fv — **high** (abstract-level numbers only)
- **Visual feedback in a short lab repetition paradigm** (n = 16) produced no improvement with or without the contour overlay; the author blames the repetition paradigm. https://open.bu.edu/items/abd739eb-7dd7-420d-bb61-48d7e7e8e003 — **high**. Interpretation: contour overlays need instruction and comparison, not just repetition.
- **Moving-arrow contour primes** improved T2/T4 identification by 12 points for Mandarin-naive listeners but only 4.4 points for beginners (ηp² .27), and self-rated helpfulness declined with experience; most useful early. https://pubs.asha.org/doi/10.1044/2022_JSLHR-21-00691 — **high**
- **Exaggerated models**: medium exaggeration of the target phoneme's pitch/duration/energy maximised understandability (strong exaggeration distorts); personalised exaggeration gave +14% (high-proficiency) / +28% (low) in one hour, within 2.5 points of a human teacher; audio exaggeration praised by >85% of learners. https://arxiv.org/pdf/2105.05182 — **high** (English segments; transfer to tones is my inference — **low**)
- **Resynthesising the learner's own voice with a corrected tone** (Peabody & Seneff 2006) raised classifier-judged correctness from 41%→92%, but was never validated with human listeners. https://sls.csail.mit.edu/archives/root/publications/2006/peabody_ISCSLP06.pdf — **high** for the result, **low** as evidence of learning benefit
- **Tone-specific difficulty**: meta-analysis of 18 perception studies: T1 and T4 easiest, T2 hardest; T2 and T3 remain difficult until advanced levels; recommend explicit early instruction on contour distinctions, especially T2 vs T3. https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2025.1670858/full — **high**
- **Feedback accuracy needed**: with human-generated feedback deliberately degraded, 66%-accurate feedback produced the same improvement as 100%, 33% produced none (n = 30, single session, English contrasts). https://psi.engr.tamu.edu/wp-content/uploads/2024/07/llt-2024-good-enough.pdf — **high**

### 4.2 Error-type playbook (signal → correction)

Confidence for the "signal" column is **medium** (derived from the acoustics in §1 and §2); for "correction" it is **medium** where tied to §4.1 evidence and **low** where it is standard pedagogy.

| Error type | Diagnostic signal (known target) | Recommended correction step |
|---|---|---|
| Tone contour wrong (e.g., T4 produced level; T2 flat) | Slope sign/magnitude of the normalised final contour differs from the template; direction class mismatch | Show Chao-letter template over the learner's contour; play model, then a *medium-exaggerated* model (bigger fall/rise, slightly longer); re-record; show overlay again. Evidence: contour visuals ≥ numbers (Godfroid); medium exaggeration (PTeacher); contour improves faster than height (Wang 2003) |
| Tone register wrong (T1 too low; T3 not low enough; T4 not starting high) | Mean level in semitones relative to the learner's running median off by > ~2 semitones while slope is fine | Separate "height" drill from "shape" drill (Wang 2003 found they are not mastered in parallel); use the learner's own earlier good T1 as the high anchor |
| 3rd-tone sandhi (T3 T3 → T2 T3; half-third 21 before T1/2/4) | Compare against the *sandhi-applied* expected sequence; flag a full 214 dip before another syllable as over-application; flag a rise on the second of two T3s | Teach the rule explicitly with minimal pairs (nǐ hǎo vs ní hǎo); only mark sandhi contexts once the rule has been introduced. Evidence: learners over-apply sandhi (Yang 2016); T3-T3 ≈ T2-T3 acoustically (Lu et al.) |
| Neutral tone | Expected short, low after T1/T2/T4 and mid after T3; signal = duration ratio to neighbours and offset level relative to previous syllable | Judge only relative to the preceding syllable (ditone modelling, Yuan & Liberman); feedback "shorter and lighter" with a model that exaggerates the duration contrast |
| Retroflex vs alveolar (s/sh, z/zh, c/ch) | Competing-phone posterior from the T2 model (ERN competitor set); T1 cannot see this | Articulatory cue (tongue tip curled back; spectral energy lower) plus minimal pairs; iCALL top errors include s→sh and z→zh backing, and English learners confuse retroflex with palatal (zh→j 37%, ch→q 35%, sh→x 22%) so include zh/j and ch/q pairs too (Wang & Chen 2020) |
| Alveolo-palatal vs retroflex (q vs ch, x vs sh, j vs zh) | Same mechanism | Pair with a high front vowel context (ji/zhi) to anchor the place contrast |
| Aspiration (b/p, d/t, g/k, z/c, zh/ch, j/q) | T2 competitor pair posterior; VOT-like cue = voiceless gap length before the final in T1 (only usable in isolated-word mode) | Six of iCALL's ten most frequent initial errors are aspiration errors (c→z 6.5%, p→b 6.3%, t→d 5.5%); cue: strong puff/longer gap; minimal pairs |
| ü vs u, -n vs -ng | T2 competitor pair posterior (finals `ü`/`u`, `-n`/`-ng` variants); not visible in T1 | Standard pedagogy (lip rounding + /i/ tongue; nasal place). I did not find corpus frequencies for these in the opened sources — **low** |
| Vowel quality after sibilants (zi/ci/si "buzzing i", zhi/chi/shi) | T2 competitor set `i` vs apical finals | Minimal pairs; Yuan & Liberman found the apical-vowel unit /iii/ the most proficiency-sensitive phoneme (r = 0.42) |
| Omitted / extra syllable | Alignment gives near-zero duration or forced path with very low posterior; free-decode path has an extra syllable | Show which syllable; replay model slowed; count syllables with the learner |

### 4.3 Communicating uncertainty

- Report tones as a *deviation gauge* plus the closest template ("sounds closer to tone 2") rather than a hard label; iFLYTEK exposes a 1–3 error-confidence level and Alibaba a 5-way tone probability vector for exactly this reason. — **medium** (product design evidence)
- Gate messages by margin: show "possibly …" when the best competing template is within a small margin of the expected one, and say nothing when voicing coverage of the final is < ~50% (creak/voiceless). — **low** (my design)
- Require two consistent readings before escalating from "possibly" to a correction drill; this follows from the 66%-accuracy finding (one noisy reading is tolerable, repeated wrong readings erode trust) and Azure's advice to map similarity scores to per-scenario thresholds. https://psi.engr.tamu.edu/wp-content/uploads/2024/07/llt-2024-good-enough.pdf , https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/pronunciation-assessment/transparency-note-pronunciation-assessment — **medium**
- Prefer false *acceptance* over false *rejection* in free-speech mode: free-phone decoding had FRR > 25% and was judged unsuitable for CAPT (Lee et al. 2016). https://sls.csail.mit.edu/archives/root/publications/2016/AnnLee_ICASSP-16.pdf — **high**

---

## 5. Validation without a lab

- **Metrics**: use the hierarchical FAR / FRR / diagnostic-accuracy scheme standard in MDD (Lo et al. 2010; Qian et al. 2010 via the review), plus per-tone confusion matrices and precision/recall at the syllable level. https://www1.se.cuhk.edu.hk/~hccl/publications/pub/Lo_INTERSPEECH2010_20100710.pdf , https://arxiv.org/pdf/2310.13974 — **high**
- **Synthetic error injection**: (a) alter the expected phone sequence and re-synthesise — the logit-GOP study did this on MPC because it has no error labels. https://arxiv.org/abs/2506.12067 — **high**; (b) TTS with mispronounced phoneme input (L2-GEN, Amazon Polly) gave +3.9–5.0% relative F1 for MDD training; the TTS audio itself was not evaluated for naturalness. https://www.isca-archive.org/interspeech_2022/zhang22_interspeech.pdf — **high**; (c) signal-level blending of correct/incorrect segments (SpeechBlender) improved phoneme-level PCC by 2%. https://arxiv.org/abs/2211.00923 — **medium**; (d) SwiftF0 built its Mandarin evaluation set from TTS, so TTS-with-wrong-tones is a recognised way to get labelled tone contours. https://arxiv.org/html/2508.18440v1 — **high**. For tones specifically, pinyin-driven TTS (e.g., the Matcha/VITS zh voices in sherpa-onnx accept pinyin+tone input) lets you render the same sentence with each syllable's tone swapped; pitch-shifting a native recording's final with a WORLD-style vocoder (as PTeacher does) gives register/contour variants. — **medium** (pinyin-input claim not verified on the sherpa page)
- **Native reference set**: 2–4 native speakers reading the app's HSK sentences gives (i) templates per syllable, (ii) a negative control for FRR; record on phones at ~20 cm as speechocean762 did. https://www.arxiv.org/pdf/2104.01378 — **high**
- **Human agreement ceiling**: six native annotators on learner tones reached Fleiss κ = 0.515 (91% raw because most syllables are good); human–human correlation on tone assessment was 0.66 vs machine–human 0.77 (Cheng 2012). Expect your human raters to disagree on ~10% of syllables; use ≥2 raters and majority vote (the MAS corpus used up to four). https://sls.csail.mit.edu/archives/root/publications/2009/Interspeech09_Peabody.pdf , https://www.isca-archive.org/interspeech_2012/cheng12_interspeech.html , https://arxiv.org/pdf/2005.08440 — **high**
- **Reference aligner for ground truth**: run MFA `mandarin_mfa` offline on your validation recordings to get phone boundaries and to measure the on-device aligner's boundary error (report % within 25/50 ms as the Chengdu study does). https://huggingface.co/MontrealCorpusTools/mandarin_mfa , https://arxiv.org/pdf/2607.21332 — **high**
- **"Good enough"**: ≥ ~66% feedback accuracy was as effective as 100% in one study; 33% was useless. Published Mandarin MDD F1 is ~0.57 (GOP) to ~0.70 (E2E) and tone recognition on learners ~56–87% per tone; so a T1/T2 detector that only speaks when confident can plausibly sit above the useful floor, but this must be measured per error type. https://psi.engr.tamu.edu/wp-content/uploads/2024/07/llt-2024-good-enough.pdf — **high** for the study, **medium** for the extrapolation

---

## 6. Recommendations: a three-tier plan for HSK Reader

### Tier 1 — In-page JS pitch/energy tone check against the known target (no download)

**Algorithm (confidence: medium; components are each sourced above, the composition is mine)**
1. Capture 16 kHz mono (getUserMedia → AudioWorklet or MediaRecorder → decode). Analyse after the recording ends (not real-time) to avoid WebView CPU limits.
2. F0 track: MPM via `pitchy` (or YIN via `pitchfinder`) with 40 ms window, 10 ms hop, 60–500 Hz, clarity ≥ 0.9 as voiced; RMS energy per hop; median filter (5 frames); repair octave jumps (ratio ≈ 2 or 0.5 within a voiced run); mark creak-like dropouts inside a final as "low" rather than missing.
3. Normalise: semitones relative to the learner's running median F0 (persisted); map to 5 levels using the running 5th–95th percentile range (T-value formula). Remove utterance declination with a linear fit as Peabody & Seneff did.
4. Segment: from the known pinyin, derive N finals and whether each initial is voiceless (gap expected) or sonorant/zero (no gap); detect voiced runs and energy valleys; DP-assign runs to finals with duration priors (neutral-tone syllables shorter). Mark any final with < 50% voiced coverage as "unscorable".
5. Expected tones: apply sandhi to the target (T3T3→T2T3; T3 before non-T3 → half-third 21; 不/一 rules; neutral tone = short, low after T1/2/4, mid after T3).
6. Score each final: resample contour to 10 points; features = onset level, offset level, min position, first-half slope, second-half slope, range; compute DTW distance to the five Chao templates (55, 35, 21/214, 51, neutral-by-context) and, when available, to a native recording of the same sentence. Decision = expected-template distance vs best-competitor distance with a margin.
7. Output per syllable: {expected tone, deviation gauge 0–3, closest alternative, confidence}, shown only when margin and voicing coverage pass.

**Expected accuracy**: high for gross errors on clearly voiced finals (direction/level classes); poor for T2-vs-sandhi-T3, neutral tone, creaky T3, and run-together syllables. Published pitch-only learner-tone recognition (37–65% per tone) is a lower bound for unconstrained recognition; verification against a known target with abstention should do better, but there is no published number for exactly this setup — measure it (§5).

**Can / cannot diagnose**: tone contour and register, 3rd-tone sandhi over-application, neutral-tone length; cannot diagnose any initial/final substitution, and omission only crudely (syllable count from energy peaks). **Effort**: ~1–2 weeks. **UI enabled**: contour overlay (learner vs template vs native), Chao tone letters, re-record and A/B compare, medium-exaggerated model (via Android TTS pitch/rate parameters if available, or pre-rendered clips).

### Tier 2 — On-device tonal-phone model through the native bridge (≈40 MB download)

**Model**: `charsiu/zh_w2v2_tiny_fc_10ms` as INT8 ONNX (~40 MB) with the charsiu-js pipeline (g2pM port, 210 tonal phones, 10 ms logits). Run with ONNX Runtime Android in the Java bridge (fastest), or onnxruntime-web WASM in the page as a fallback (expect ~10–16× slower than native on phones; still fine for a 3 s clip processed after recording).

**Pipeline**
1. Text → pinyin+tone → expected tonal-phone sequence (apply sandhi before mapping, since the model's tonal finals presumably encode surface tones — verify on native recordings first; this point is unverified).
2. Forced alignment on the log-posterior matrix (Viterbi/DTW as charsiu does) → initial/final intervals per syllable (also fixes T1's segmentation).
3. **GOP per phone**: mean log-posterior of the expected phone over its frames minus the best competing phone (DNN-GOP), plus logit-margin variants (Parikh et al.) — report both.
4. **Tone (GOT)**: for each final, compare posteriors of the *same final with the other four tones*; produce a 5-way tone distribution (this is Tong et al.'s GOT, 73–87% per tone on learners with full-size models). Fuse with the T1 contour score (late fusion; T1 wins when voicing is clean, GOT wins when F0 is missing).
5. **Substitution diagnosis (ERN-style)**: restrict competitors to a hand-written Mandarin/English rule set (s↔sh, z↔zh, c↔ch, q↔ch, x↔sh, j↔zh, aspirated↔unaspirated pairs, ü↔u, in↔ing, en↔eng, an↔ang, apical i ↔ i) and only name a substitution when the competitor's posterior beats the expected phone by a margin on ≥ 2 readings. Expand the rule set from your own logs later (Lo et al.'s data-derived rules beat hand-written ones).
6. **Omission/insertion**: compare the forced path with the unconstrained argmax path; a final whose aligned span < 40 ms or whose posterior stays below the blank/competing mass → "possibly omitted"; extra voiced syllables in the free path → "extra syllable".

**Expected accuracy**: no published numbers for this exact model on learner speech. Proxies: GOP on Mandarin L2 F1 ≈ 0.57 (precision 0.64, recall 0.52); attribute-based diagnosis of 21 initials FAR 17.7% / FRR 7.8%; charsiu's alignment on non-standard speech only 56% within 50 ms. Plan for tolerant windows (±30 ms) and per-phone thresholds calibrated on your native set.

**Can / cannot diagnose**: all of T1 plus initial/final substitutions in the rule set, omission/insertion, tone in creaky or short finals (via posteriors). Cannot judge prosody/fluency beyond durations; still trained on native speech only, so expect bias against heavily accented but intelligible speech. **Effort**: 3–6 weeks including model export, bridge, calibration set. **UI enabled**: per-syllable chips (initial / final / tone) coloured by confidence, "sounds like" alternative with a minimal-pair drill, articulatory hint, model playback of the contrasting pair.

### Tier 3 — Optional online assessment API (opt-in, for disagreement resolution and calibration)

- **iFLYTEK ISE** is the richest for Chinese (per-phone initial/tone error flags with confidence, syllable omission/insertion/replacement codes, tone_score). **Alibaba SSECP** gives an explicit per-character tone decision with a 5-way probability vector and initial/final scores. **Tencent SOE-N** has a pinyin mode with RefTone/HypothesisTone (validity unverified). **Azure zh-CN** gives phoneme accuracy and omission/insertion but no tone or spoken-phoneme diagnosis for Chinese. None documents an offline SDK; pricing was not on the pages I could open (Azure: priced like speech-to-text).
- Use it (a) to calibrate T1/T2 thresholds on anonymised opt-in clips, (b) as a tie-breaker when T1 and T2 disagree, (c) for free-speech mode where the target is unknown (iFLYTEK/Alibaba require reference text; Azure has unscripted mode). **Effort**: ~1 week per vendor. Privacy: audio leaves the device; Alibaba stores audio ~20 days by default.

### Priority order

1. T1 contour verification + correction UI (immediate value; also the visual layer T2 needs).
2. Validation harness (§5) with a native set and TTS-injected tone/initial errors — build this *before* tuning T1 thresholds.
3. T2 charsiu-tiny via the bridge; fuse with T1; add ERN rule set and omission logic.
4. T3 as an opt-in calibration/tie-break channel.

---

## 7. What I could not verify

- The training corpus, phone inventory and surface-vs-underlying tone encoding of `charsiu/zh_w2v2_tiny_fc_10ms` (no model card; the raw `config.json` and the npm `charsiu-js` page were blocked by the fetch permission system; https://huggingface.co/charsiu/zh_w2v2_tiny_fc_10ms/raw/main/config.json , https://www.npmjs.com/package/charsiu-js). The "210 tonal phones / ~40 MB" figures come from the ONNX port's pages.
- sherpa-onnx's pretrained-model index (https://k2-fsa.github.io/sherpa/onnx/pretrained_models/index.html) and Zipformer-CTC zh model sizes.
- Azure's per-locale pronunciation-assessment feature table (the zh row was visible with two check marks but the column headers were cut off).
- iFLYTEK/Tencent/Alibaba pricing and offline SDK availability; whether Tencent's `Tone.Valid` is ever true in production.
- Tone Perfect dataset details (repository access limited: https://tone.lib.msu.edu/related ; https://d.lib.msu.edu/tone).
- Two PSLLT visualisation papers (bot-protected: https://iastatedigitalpress.com/psllt/article/15204/galley/13715/view , https://iastatedigitalpress.com/psllt/article/15715/galley/15270/view) and one PMC article (https://pmc.ncbi.nlm.nih.gov/articles/PMC12293670).
- Wikipedia's Standard Chinese phonology page (blocked); tone values and sandhi were taken from the PolyU phonetics pages instead; the 不/一 sandhi rules are standard textbook content not re-verified here.
- Any published accuracy for pitch-only tone *verification* against a known target on learner speech in a browser; and any benchmark of SwiftF0 or MPM/YIN on real (non-TTS) Mandarin learner recordings.
- HelloChinese/SuperChinese scoring engines; ELSA Mandarin support.

---

## Sources

Pitch tracking and normalisation
- Praat manual, how to choose a pitch analysis method — https://www.fon.hum.uva.nl/praat/manual/how_to_choose_a_pitch_analysis_method.html
- Watkins, Boersma & Hamann, Revisiting pitch jumps (Interspeech 2024) — https://www.fon.hum.uva.nl/paul/papers/2024-intsp-WatkinsBoersmaHamann.pdf
- SwiftF0 (arXiv 2508.18440) — https://arxiv.org/html/2508.18440v1 ; repo — https://github.com/lars76/swift-f0
- Lucas, Debnath & Hines, Improving long-term F0 representation (ICNLSP 2024) — https://aclanthology.org/2024.icnlsp-1.43.pdf
- CREPE repo — https://github.com/marl/crepe ; browser demo — https://marl.github.io/crepe ; CREPE LiteRT benchmarks — https://huggingface.co/litert-community/CREPE-pitch-LiteRT
- pitchy — https://github.com/ianprime0509/pitchy ; pitchfinder — https://github.com/peterkhayes/pitchfinder ; pitchlite — https://awesome.ecosyste.ms/projects/github.com%2Fsevagh%2Fpitchlite ; sevagh/pitch-detection — https://github.com/sevagh/pitch-detection
- Anatomizing deep learning inference in web browsers — https://arxiv.org/html/2402.05981v2
- Zhang, A comparison of tone normalization methods (PACLIC 2018) — https://preview.aclanthology.org/moar-dois/Y18-1095.pdf
- van Dam, Preparing acoustic pitch data (CALCiP 2024) — https://ojs.uni-passau.de/index.php/calcip/article/download/347/316/673
- PolyU, Basic tones — https://www.polyu.edu.hk/bepth/introduction-to-phonetics/tones/basic-tones/ ; Neutral tone — https://www.polyu.edu.hk/bepth/introduction-to-phonetics/tones/neutral-tone/
- Neutral tone as a lexical tone (arXiv 2606.26360) — https://arxiv.org/pdf/2606.26360
- Kuang, Creaky voice as a function of tonal categories (Interspeech 2017) — https://www.isca-archive.org/interspeech_2017/kuang17_interspeech.html
- Kuang & Liberman, The effect of vocal fry on pitch perception (ICASSP 2016) — https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/icassp2016-%20vocal-fry-pitch-perception.pdf
- de Jong & Wempe, syllable nuclei script — https://sites.google.com/view/uhm-o-meter/scripts/syllablenuclei_v3 ; paper DOI — https://dx.doi.org/10.3758/BRM.41.2.385

Tone recognition / assessment
- Ryant et al., Accurate Mandarin tone classification (Speech Prosody 2014) — https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/speechprosody2014-accurate-mandarin-tone-classification.pdf
- Lugosch & Tomar, Tone recognition using lifters and CTC — https://arxiv.org/pdf/1807.02465
- Chen et al., End-to-end Mandarin tone classification with short-term context — https://arxiv.org/abs/2104.05657
- Normalization through fine-tuning (wav2vec2 tone/final probing) — https://arxiv.org/pdf/2503.04814v1
- ToneCL — https://arxiv.org/pdf/2609.24903
- Tong et al., Goodness of Tone (Interspeech 2015) — https://www.isca-archive.org/interspeech_2015/tong15_interspeech.pdf
- Peabody & Seneff, Towards automatic tone correction (ISCSLP 2006) — https://sls.csail.mit.edu/archives/root/publications/2006/peabody_ISCSLP06.pdf
- Peabody & Seneff, Annotation and features of non-native Mandarin tone quality (Interspeech 2009) — https://sls.csail.mit.edu/archives/root/publications/2009/Interspeech09_Peabody.pdf
- Cheng, Automatic tone assessment of non-native Mandarin speakers (Interspeech 2012) — https://www.isca-archive.org/interspeech_2012/cheng12_interspeech.html
- Yuan & Liberman, Phoneme, phone boundary, and tone in automatic scoring of Mandarin proficiency (Interspeech 2016) — https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/interspeech2016-phoneme-phone-boundary-tone.pdf
- Siamese ResNet tone deviation for Tibetan-L1 learners (2025) — https://pmc.ncbi.nlm.nih.gov/articles/PMC12238616/
- TAM-BLSTM tone error detection (SPIE 2022) — https://ebooks.spiedigitallibrary.org/conference-proceedings-of-spie/12258/1225816/Tone-error-detection-of-continuous-Mandarin-speech-for-L2-learners/10.1117/12.2639121.full
- Lu, Chuang & Baayen, T2-T3 and T3-T3 sandhi in Taiwan Mandarin — https://arxiv.org/html/2408.15747v2
- Yang, Tone errors in scripted conversations of L2 Mandarin (CASLAR 2016) — https://www.degruyterbrill.com/document/doi/10.1515/caslar-2016-0003/html
- Cui & Zhao, Meta-analytic review of Mandarin tone perception (2026) — https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2025.1670858/full

Segmental MDD, datasets, models
- Lo, Weng, Chang & Chen, Effective end-to-end modeling for mispronunciation detection (Mandarin MAS corpus) — https://arxiv.org/pdf/2005.08440
- Parikh et al., Evaluating logit-based GOP scores — https://arxiv.org/abs/2506.12067
- Li et al., Knowledge-guided and data-driven decision trees (Interspeech 2016) — https://www.isca-archive.org/interspeech_2016/li16j_interspeech.pdf
- Lo, Zhang & Meng, Automatic derivation of phonological rules (Interspeech 2010) — https://www1.se.cuhk.edu.hk/~hccl/publications/pub/Lo_INTERSPEECH2010_20100710.pdf
- Lee, Chen & Glass, Personalized MDD via unsupervised error pattern discovery (ICASSP 2016) — https://sls.csail.mit.edu/archives/root/publications/2016/AnnLee_ICASSP-16.pdf
- Speech-attribute wav2vec2 MDD (NSF PAR) — https://par.nsf.gov/servlets/purl/10477829
- Phonological-level wav2vec2 for Mandarin MDD (arXiv 2606.22022) — https://arxiv.org/abs/2606.22022
- L1-MultiMDD — https://arxiv.org/abs/2309.07719
- Decoupling recognition and transcription in Mandarin ASR (pinyin+tone CTC) — https://ar5iv.labs.arxiv.org/html/2108.01129
- Automatic pronunciation assessment, a review — https://arxiv.org/pdf/2310.13974
- Chen et al., iCALL corpus (Interspeech 2015) — https://www.isca-archive.org/interspeech_2015/chen15f_interspeech.pdf ; abstract page — https://www.isca-archive.org/interspeech_2015/chen15f_interspeech.html
- OMPAL corpus (Interspeech 2025) — https://www.isca-archive.org/interspeech_2025/hsieh25b_interspeech.pdf
- speechocean762 — https://www.arxiv.org/pdf/2104.01378
- Wang & Chen, Acquisition of Mandarin consonants by English learners (Languages 2020) — https://mdpi.com/2226-471X/5/2/20
- charsiu repo — https://github.com/lingjzhu/charsiu ; tiny zh model files — https://huggingface.co/charsiu/zh_w2v2_tiny_fc_10ms/tree/main ; charsiu-js ONNX models — https://huggingface.co/mnaoizyyy/charsiu-js-models ; charsiu-js package summary — https://www.pkgstats.com/pkg:charsiu-js ; charsiu paper — https://arxiv.org/pdf/2110.03876
- Chengdu Mandarin forced-alignment evaluation (charsiu vs MFA) — https://arxiv.org/pdf/2607.21332
- Less peaky CTC forced alignment by label priors — https://arxiv.org/html/2406.02560v2
- FA-Bench — https://arxiv.org/pdf/2609.32396
- MFA mandarin_mfa model card — https://huggingface.co/MontrealCorpusTools/mandarin_mfa
- sherpa-onnx docs — https://k2-fsa.github.io/sherpa/onnx/ ; online CTC zh models — https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-ctc/index.html ; Paraformer-zh small ONNX — https://huggingface.co/OpenVoiceOS/paraformer-zh-small-onnx

Products
- iFLYTEK ISE streaming API — https://global.xfyun.cn/doc/voiceservice/ise/API.html
- Tencent SOE API — https://cloud.tencent.com/document/product/884/32605 ; SOE-N pinyin mode — https://cloud.tencent.com/document/product/1774/107402 ; SOE-N Android SDK — https://cloud.tencent.com/document/product/1774/107356
- Alibaba Cloud SSECP speech evaluation: single character — https://help.aliyun.com/en/document_detail/2996317.html ; overview — https://help.aliyun.com/en/document_detail/2996297.html
- Azure pronunciation assessment how-to — https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment ; transparency note — https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/pronunciation-assessment/transparency-note-pronunciation-assessment ; language support — https://learn.microsoft.com/azure/ai-services/speech-service/language-support?tabs=pronunciation-assessment
- Ponddy patent US11081102 — https://patents.google.com/patent/US11081102
- Speechling review — https://discoverdiscomfort.com/speechling-review-language-learning-free/
- HelloTalk article on AI tone scoring — https://www.hellotalk.com/ja/blog/chinese-tone-ai-scoring-vs-native-feedback
- Tone.me — https://www.github.com/tone-me/tone-me ; toneapp — https://github.com/cglangs/toneapp ; autotone — https://github.com/alexcrist/autotone

Feedback, training and validation
- Wang, Jongman & Sereno 2003 (JASA) — https://core.ac.uk/download/213404728.pdf
- Dong et al. 2019, talker variability (PeerJ) — https://pmc.ncbi.nlm.nih.gov/articles/PMC6690337
- Godfroid, Lin & Ryu 2017, Hearing and seeing tone through color — https://hub.hku.hk/handle/10722/244254
- Shu et al., Mandarin speakers prefer explicit visual cues (PACLIC 2024) — https://preview.aclanthology.org/moar-dois/2024.paclic-1.121.pdf
- Shu et al., Visual feedback and individual differences (Speech Prosody 2026) — https://ira.lib.polyu.edu.hk/bitstream/10397/118784/1/shu26_speechprosody.pdf
- Chun, Jiang, Meyr & Yang 2015, learner-created tone visualizations — https://escholarship.org/uc/item/2724q6fv
- Cheng 2017, Can visual feedback improve English speakers' Mandarin tone production? — https://open.bu.edu/items/abd739eb-7dd7-420d-bb61-48d7e7e8e003
- Visual–auditory integration and high-variability speech (JSLHR 2022) — https://pubs.asha.org/doi/10.1044/2022_JSLHR-21-00691
- PTeacher, exaggerated audio-visual corrective feedback — https://arxiv.org/pdf/2105.05182
- Silpachai et al. 2024, Feedback that is "good enough" (LLT) — https://psi.engr.tamu.edu/wp-content/uploads/2024/07/llt-2024-good-enough.pdf
- Strik et al. 2007, Comparing classifiers for pronunciation error detection — https://www.isca-archive.org/interspeech_2007/strik07_interspeech.pdf
- L2-GEN (Interspeech 2022) — https://www.isca-archive.org/interspeech_2022/zhang22_interspeech.pdf
- SpeechBlender — https://arxiv.org/abs/2211.00923
