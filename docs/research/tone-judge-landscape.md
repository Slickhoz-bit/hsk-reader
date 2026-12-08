# How other apps and programs grade Mandarin tones, and where HSK Reader's judge stands

Research note compiled 2026-12-08 from web sources opened directly, as a follow-up to `diagnosis.md` (2026-11-28, which covers the GOP/GOT literature, charsiu and commercial assessment APIs in depth) and to the calibration loop in `tools/calibrate/README.md`. Every bullet carries a URL and a confidence rating (high = stated in a primary source I opened; medium = secondary source or partially verified; low = my inference / unverified). It does not repeat `diagnosis.md`; it answers one question: **how do comparable products and projects grade tones, how is their grading implemented, and what does that say about the hand-tuned `TONE_P` judge and its calibration on the owner's clips?**

Status: COMPLETE (2026-12-08).

## 0. Executive summary

- **Nobody in the field trains the tone grader on learner recordings.** The newest Mandarin mispronunciation-detection model (wav2vec2 with phonological attributes incl. tone, 2026) is trained on native Common Voice Mandarin only; learner corpora (LATIC) are used for evaluation. The 2023 review calls L2 data scarcity "a major challenge" and the accepted answer is augmentation (TTS, mixup), not collection. HSK Reader's design — native-trained charsiu "ear" as the strong truth, phone TTS with swapped-tone characters as synthetic negatives, owner's flagged clips weighted low — matches the standard recipe. (§3) — **high**
- **Even state-of-the-art tone error detection is rough**: on learner speech the 2026 model reports tone false-rejection ≈ 49 % and diagnosis-error ≈ 34 %, and the T2/T4, T3/T4 confusions have 45–53 % false-rejection rates. An explicit "unclear" abstention band, which the page has and research systems do not, is a sound response. (§3) — **high**
- **Commercial apps return scores, not contours, and most do not score tone separately.** Azure's pronunciation assessment has no tone dimension and no syllable grouping for zh-CN; SpeechSuper is the one API with a per-character initial/final/tone split; TonePerfect and Cantone are the only apps found that show the learner's own pitch contour. (§1) — **high**
- **The closest open-source analogue** (`sequoia-hope/mandarin-practice`) has the same pipeline as the page — pYIN F0 → syllable boundaries → per-syllable tone verdict with sandhi rules and an F0 plot — but its tone classifier is a small MLP over MMS-1B encoder features, and a syllable passes if *any* of classifier / ASR-derived tone / ASR-recognised character agrees. That OR is the same low-false-alarm bias as the page's "ear accepts ⇒ pass" rule. (§2) — **high**
- **What the page lacks that everyone else has** is a tone decision fitted to many native speakers. The pitch judge is 18 hand thresholds swept over 50 phone-TTS clips. The cheapest fix is already in the repo: `calibrate.js --corpus` over THCHS-30 (or MSU's Tone Perfect, 9,860 clean isolated syllables) on the bench PC. A learned replacement, if ever wanted, should be a tiny model on the 10-point contour + duration features the page already computes, trained on native syllables with TTS-swapped negatives, emitting pitch-target (onset/mid/offset) values rather than four hard classes so it slots into the abstention band. (§4) — **medium**

## 1. Commercial products

### 1.1 Microsoft Azure Speech — pronunciation assessment
- Scripted mode force-aligns audio to a reference text; returns `AccuracyScore` at phoneme, word and full-text level, plus `FluencyScore`, `CompletenessScore`, `ProsodyScore` and a weighted `PronScore`; word-level `ErrorType` ∈ {None, Omission, Insertion, Mispronunciation, UnexpectedBreak, MissingBreak, Monotone}; a word is "Mispronunciation" when its accuracy < 60. https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment — **high**
- Syllable-level accuracy and prosody assessment are **en-US only**; zh-CN gets phoneme, word and full-text scores. The document never mentions tones, tone marks in phoneme output, or any pitch/F0 return value. A tone error can only surface as a low phoneme score on the final. — **high**
- `PronScore` weighting (from the extracted part of the page, not verbatim): components sorted low→high, reading with prosody `0.4·s0 + 0.2·s1 + 0.2·s2 + 0.2·s3`, without prosody `0.6·s0 + 0.2·s1 + 0.2·s2`. — **medium**
- Implication: apps built on Azure (the usual back end for "AI pronunciation" features) cannot give tone-specific feedback for Mandarin. — **medium**

### 1.2 SpeechSuper (Chinese-market assessment API)
- The Mandarin sentence demo returns overall, pronunciation, fluency, completeness, rhythm, **tone accuracy** and speed, plus a character-level table with separate pronunciation and tone results and a sentence-final intonation flag (rise/fall). The meta description promises separate scores for initials, finals and tone. Method described only as "deep learning-based"; no contour, no scale, no algorithm. https://www.speechsuper.com/demo/mandarin-chinese/sentence-evaluation.html — **high**
- This is the only commercial API found that models tone as its own per-character dimension — the same initial/final/tone decomposition the page uses. — **high**

### 1.3 TonePerfect (web app; developer's own technical blog)
- Pitch extracted "many times per second" into a per-syllable contour; each syllable scored on tone, initial and final, overall a weighted blend (weights unstated). Tone contour compared to "the shape a native speaker produces for that tone **in that position**": 3→3 sandhi expected to rise, a tone before T1 stays low, neutral tone "short and low relative to the previous syllable". Comparison is "about shape and relative height, not absolute pitch". https://toneperfect.app/blog/mandarin-voice-analysis-technology — **high**
- Initials/finals scored by "an acoustic model trained on standard Putonghua"; explicitly **no ASR for grading** because a recogniser "rewards the mistake" by guessing the intended word; audio is aligned to the expected text (forced alignment, not named as such). No pitch tracker, model, dataset or accuracy figure is published; rhythm/stress unscored; processing location unstated. — **high**
- The developer's own comparison page says no listed app (theirs included) publishes an independent accuracy benchmark, and only **Cantone** (free; Cantonese + Mandarin) and TonePerfect plot the learner's own contour against canonical shapes. HelloChinese: speech recognition "corrects your pronunciation" in lessons, detail unstated. SuperChinese: a colour-coded per-character pronunciation score, tone not stated as separate. Speechling: human coach. https://toneperfect.app/blog/apps-that-show-your-mandarin-tone-contour — **medium** (self-interested source; competitor claims are from store listings)

### 1.4 Takeaways from products
- Position-aware tone templates (sandhi, neutral-relative-to-previous) are the norm for anyone who scores tone at all; the page's lexical-tone sandhi handling and neutral-tone rule are in line. — **medium**
- Scoring against the *known* text with forced alignment, not free recognition, is the consensus for read-aloud grading; the page's aligner-driven syllable boundaries do this. — **high**

## 2. Open-source projects

### 2.1 sequoia-hope/mandarin-practice ("Mandarin Tone Coach")
- Pipeline: pYIN F0 (`src/features/f0_extract.py`) → syllable boundary detection (`src/coach/aligner.py`, method unstated) → tone classifier = custom MLP over `facebook/mms-1b-all` encoder features, classes T1–T5 → per-syllable ✓/✗, percentage score, reference-vs-user F0 plot. Sandhi rules applied for 3+3, 不, 一. https://github.com/sequoia-hope/mandarin-practice — **high**
- A syllable is correct if **any** of: classifier tone matches, ASR-derived tone matches, or ASR (MMS or Whisper, both hinted with the expected phrase) recognised the right character. Practice advances at ≥ 80 %. Python/GTK, runs locally, MMS-1B wants a GPU. Training data and accuracy not stated in the README. — **high**
- Comparison with the page: same stage structure (F0 → boundaries → per-syllable verdict with sandhi → contour plot). Its OR-fusion is a hard-coded "trust any accepting signal", whereas the page's fusion is asymmetric and data-derived (ear accepts ⇒ pass 197:5; ear's neutral label unreliable ⇒ pitch decides; ear-rejects-pitch-accepts ⇒ unclear, `earSure` gate). The page's version is more conservative on misses. — **medium**

### 2.2 alicex2020/Mandarin-Tone-Classification
- Keras CNN on MFCC / mel-spectrogram / pitch-contour inputs; trained on MSU's **Tone Perfect** dataset (9,860 isolated monosyllables, tone.lib.msu.edu); best test accuracy 99.8 %; no segmentation needed because the data is monosyllabic; classifier only, no learner UI. https://github.com/alicex2020/Mandarin-Tone-Classification — **high**
- Relevance: Tone Perfect is a small, clean, pre-segmented native dataset — an easier first `--corpus` than THCHS-30 for the sweep if a loader for its layout is added (one syllable per file, tone in the filename). Isolated syllables will not exercise sandhi or neutral tone, so it complements rather than replaces a sentence corpus. — **low** (layout not verified here)

### 2.3 Other classifiers (not opened; listed from search results for the record)
- ToneNet (CNN tone classification, 2019) https://www.researchgate.net/publication/335829403_ToneNet_A_CNN_Model_of_Tone_Classification_of_Mandarin_Chinese ; ToneCL (contrastive few-shot syllable tone classification) https://arxiv.org/pdf/2609.24903 ; ToneMamba (contextualised tonal contours with boundary-reset SSM) https://arxiv.org/pdf/2611.31267 — **low**

## 3. Research: how tone mispronunciation detection is built and measured

### 3.1 Lineage (from the 2023 review)
- GOP from HMM-GMM posteriors → DNN frame-level tone posteriors fed to a tone verifier → "Goodness of Tone" (GOT; GOP over tonal-phone posteriors; Tong 2015) → direct classifiers (ToneNet CNN, BiLSTM; Li 2019) → CTC / wav2vec2 / Conformer end-to-end MDD. Features are cepstral **plus explicit pitch/tonal features** throughout. Context-aware GOP adds transition and duration factors; plain GOP "lacks context-aware information". https://arxiv.org/pdf/2310.13974 — **high**
- L2 data scarcity and class imbalance are named as the two major challenges; most work uses private data; augmentation (mixup, GOP pooling, TTS / speech-to-speech synthesis, SpeechBlender) is the response. Learner corpora named: iCALL (305 speakers, 142 h), SingaKids-Mandarin, LATIC (4 h, 4 speakers). — **high**

### 3.2 Phonological-level wav2vec2 for Mandarin MDD (Chen, Shahin, Ahmed, 2026)
- Text → IPA with numeric tones (Dragonmapper) → each phone mapped to binary phonological attributes including **tone**; wav2vec2 XLSR-53 CTC fine-tuned multi-label to predict attribute sequences; attributes → phonemes; Levenshtein alignment against canonical and learner-realised transcriptions; each phone labelled TA/FR/TR/FA, TR split into correct diagnosis / diagnosis error. No GOP. https://arxiv.org/html/2606.22022v1 — **high**
- Tone encoded two ways: **Tone-Cat** (High/Rising/Dipping/Falling) or **Tone-PT** (pitch-target onset/mid/offset on a 1–5 scale). Tone-PT cut tone FRR ≈ 16 % and tone DER ≈ 12 % relative, with slightly higher FAR. — **high**
- Training data: Common Voice 13 Mandarin (67.2 h, 288 native crowd-sourced speakers) only; AISHELL-1 for cross-corpus eval; LATIC (learner) for MDD eval only, excluded from training. No native-vs-learner training comparison is made. — **high**
- Metrics on LATIC (phoneme level): baseline wav2vec2 FAR 9.97 / FRR 24.85 / DER 34.03 %; best attribute model FAR 8.15 / FRR 26.34 / DER 27.86 %. Tone row: FRR ≈ 49 %, DER ≈ 34 %. Tone confusion pairs (FAR/FRR): T2/T4 25/53, T4/T1 28/45, T3/T4 32/49, T2/T1 25/44, on ≈ 53 tokens per pair. — **high**
- Only T1–T4 are modelled; neutral tone and third-tone sandhi are not mentioned; no explicit neighbouring-syllable features — context comes only from the utterance-level encoder. — **high**

### 3.3 Li et al. 2019 (soft-target tone labels + BLSTM deep tone models, IEEE/ACM TASLP 27(12))
- The most directly relevant paper on *learner* tone MDD. The IEEE page returned no text in this run, so the soft-target mechanism and its training data are **not reported here**; only the title is confirmed. https://ieeexplore.ieee.org/document/8809229/ — **low** (title only). `diagnosis.md` §1 covers the related GOT results on iCALL.

### 3.4 Takeaways from research
- Training on native data and evaluating on learner data is the norm; the page's truth hierarchy (ear > TTS gates > corpus > owner notes) is consistent with it. — **high**
- Tone error detection on real learners is far from solved; T2/T4 and T3/T4 are the hard pairs. The page's abstention ("unclear") plus hint is a defensible UX for exactly those cases, and the sweep's cost function (false alarms + 1.5 × misses + fractional abstentions) is a reasonable proxy for FAR/FRR. — **medium**
- Pitch-target descriptors (onset/mid/offset) outperform categorical tone labels for detection; the page's 10-point normalised contour already carries that information. — **medium**

## 4. Where HSK Reader's judge stands, and what to do

| | HSK Reader page | Commercial (Azure / SpeechSuper / TonePerfect) | Research / open source |
|---|---|---|---|
| Pitch judge | Template distance over 10-pt normalised contour + duration (`anRelDist`), 18 hand thresholds (`TONE_P`) | Not exposed (Azure: none; TonePerfect: shape vs position-aware native template) | MLP / CNN / BiLSTM on contour + cepstra; wav2vec2 attributes |
| Acoustic model | charsiu tonal-phone posteriors ("ear"), on device | Server ASR / GOP | wav2vec2, MMS — native-trained |
| Fusion | Ear decides when confident; pitch decides on neutral; dispute ⇒ unclear with hint; `earSure` gate | Single score | OR of signals (hobby) or single model |
| Context | Lexical tone for sandhi; neutral relative to neighbours | Position-aware templates (TonePerfect) | Utterance-level encoder, no explicit sandhi |
| Learner data | Owner's flagged clips, weight ≤ 1 (auto 0.5) | None | Evaluation only |
| Abstention | Yes | No | No |
| Runs offline | Yes | No | Mostly no |

- The architecture is on par with the hobby projects and TonePerfect and more careful than any of them about fusion and abstention. — **medium**
- The gap is the **pitch judge's fit**: thresholds swept over 50 phone-TTS clips vs. classifiers fitted to hundreds of native speakers everywhere else. Two steps, cheapest first:
  1. **Run the corpus sweep once on the bench PC** — `node tools/calibrate/calibrate.js --sweep --corpus /path/to/thchs30/data --max 600 --report report.md lab/*.json` — and either commit the resulting `TONE_P` or add the corpus-derived export to `lab-data` so the scheduled run folds it in. Consider a loader for MSU Tone Perfect (isolated syllables; clean) as a complement. — **medium**
  2. **Only if (1) plateaus**: replace `anRelDist` + thresholds with a tiny learned model (logistic regression or a 2-layer MLP, a few KB of weights inlined in the page) over the existing `rel[0..9]` + `dlog` features, trained on native syllables with TTS-swapped negatives, outputting pitch-target (onset/mid/offset) estimates that map onto the current ok / unclear / fail bands. Keep the synthetic gates in `tests/tone_harness.js` as the regression test and re-derive the ear fusion rules afterwards (`--dump` + cell table). — **low**
- What no corpus gives is **learner errors**: native data teaches what a right tone looks like, not what a learner's wrong one looks like. The owner's `missed` / `right` notes stay the only source of that, which is why they remain in the mix despite low weight. — **high**

## 4b. What was tried (2026-12-08, same day, in the cloud session)

Native corpora were unreachable from the cloud, so the comparison ran on the offline bench regenerated at 1,200 clips
(40 sentence pairs × 10 aishell3 voices + 5 zh-ll voices) plus the 50-clip phone export: 1,250 clips, 9,015 syllables, 550
swapped, 18 voices, leave-one-voice-out throughout (`tools/bench/learn.js`). All numbers are held-out voices.

| pitch judge alone | correct → ok / wrong / unclear | swapped → caught / let through / unclear | 5-way |
|---|---|---|---|
| page templates as shipped | 81 / 2 / 17 | 6 / 41 / 53 | – |
| templates refit per fold | 86 / 0.2 / 14 | 0.4 / 51 / 49 | 39 % |
| LR, 11 features | 60 / 1 / 39 | 3 / 19 / 78 | 49 % |
| LR, pitch-target descriptor (onset/mid/offset) | 59 / 1 / 40 | 5 / 21 / 75 | 49 % |
| LR + neighbours + position | 59 / 2 / 39 | 6 / 14 / 80 | 53 % |
| MLP-32 + neighbours + position | 65 / 2 / 33 | 24 / 14 / 62 | 59 % |
| MLP-32 + neighbours + template distances | 65 / 2 / 33 | 24 / 14 / 62 | 59 % |

- **Context is the gain, pitch-targets are not.** Neighbour contours and position lift five-way tone identification from
  39 % to 59 %; the pitch-target descriptor on its own is no better than the raw contour (it is a lossy summary of it). This
  matches the research reading: what helps is seeing the utterance, not the output encoding. — **high**
- **A discriminative reader is a worse acceptor.** Trained to tell tones apart, it accepts only 65 % of correct syllables
  where the templates accept 86 %, because in connected TTS speech the classes overlap (contrasts ≈ 1–2 st) and the
  posteriors stay flat. — **high**

| through the page's real fusion (ear + pitch) | correct → ok / wrong / unclear | swapped → caught / let through / unclear | cost / 100 syl |
|---|---|---|---|
| page as shipped | 91.8 / 1.8 / 6.4 | 28.8 / 41.8 / 29.3 | 7.8 |
| MLP as the pitch verdict | 91.2 / 3.2 / 5.6 | 42.5 / 40.4 / 17.2 | 8.4 |
| MLP as tiebreaker on ear rejections only (shipped) | 91.8 / 1.8 / 6.3 | 32.7 / 41.8 / 25.4 | 7.7 |

- As the primary pitch verdict the reader catches 17 points more swapped tones but doubles false alarms (1.8 → 3.2 %),
  and under the calibration cost (false alarm 1, miss 1.5) that is a loss. Confined to syllables the ear already rejects
  (confirm the rejection when its log-odds ≤ `mNo`, vouch when ≥ `mOk`), it adds 4 points of catches at equal false
  alarms: a small, consistent gain, so that is what ships, with bands the daily calibration can move or switch off. — **high**
- **The ceiling is the ear, not the pitch.** On the bench the ear outright accepts 36 % of swapped syllables, and the fusion
  passes whatever the ear accepts (197:5 right on the phone). No pitch judge changes those under the current rule; the
  remaining 54 % that the ear rejects are split against the 11 % of correct syllables it also rejects, which is the dispute
  the tiebreaker works on. Raising the catch rate further means either a better ear (the phone's tone model) or evidence
  from real recordings that a confident pitch reader may overrule an ear acceptance. — **medium**
- Also landed: `calibrate.js --mono DIR` (isolated-syllable corpora such as Tone Perfect, converted to wav) and `mOk`/`mNo`
  in the sweep grid; the bench regenerated at 1,200 clips is the new baseline for `TONE_P`.

## 5. What I could not verify
- Li et al. 2019 soft-target mechanism and training data (page empty).
- `sequoia-hope/mandarin-practice` training corpus, aligner method and accuracy (docs folder not opened).
- Tone Perfect dataset file layout (notebook not opened).
- MSU Sandhill tone project (site unreachable).
- Whether SpeechSuper's tone score uses a contour model or a tonal-phone acoustic model (docs not opened).

## Sources
- https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment
- https://www.speechsuper.com/demo/mandarin-chinese/sentence-evaluation.html
- https://toneperfect.app/blog/mandarin-voice-analysis-technology
- https://toneperfect.app/blog/apps-that-show-your-mandarin-tone-contour
- https://github.com/sequoia-hope/mandarin-practice
- https://github.com/alicex2020/Mandarin-Tone-Classification
- https://arxiv.org/html/2606.22022v1
- https://arxiv.org/pdf/2310.13974
- https://ieeexplore.ieee.org/document/8809229/
- https://www.researchgate.net/publication/335829403_ToneNet_A_CNN_Model_of_Tone_Classification_of_Mandarin_Chinese
- https://arxiv.org/pdf/2609.24903
- https://arxiv.org/pdf/2611.31267
