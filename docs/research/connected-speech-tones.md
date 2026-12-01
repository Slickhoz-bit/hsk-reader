# Why the tone judge failed on real sentences, and what replaced it (2026-12-01)

**Trigger.** The owner ran *Check the judge with this phone's voices* (app 2.10): the phone's own Chinese TTS read
sentences at HSK 1–2; the pitch judge accepted 33–52% of correct syllables, never accepted tone 2 (heard as 3 or 1), lost
tone 4 late in sentences (heard as 1), and let 25% of swapped tones through. The synthetic harness had given 100%.

**Bench.** `tools/bench`: 300 clips (30 sentence pairs × 5 voices from two sherpa-onnx TTS models), aligned with the
app's forced aligner, scored with the app's tone model. Same picture: the old judge wrongly flagged **30%** of correct
syllables (tone 2: 21% accepted) and let **57%** of swapped tones through.

**Why.** The judge compared each syllable's pitch, mapped to five absolute "levels" of the speaker's range, with
citation-form templates (tone 2 rising 2.6→4.8 levels, tone 4 falling 4.8→1.2). In running speech tones are compressed
and ride on the sentence's declination: measured on the bench, tone 2 mid-sentence averages 2.5→2.1→2.3 levels (a
shallow dip-rise), tone 4 mid-sentence 4.0→3.0 (a one-level fall), tone 1 at the end of a sentence sits at 2.8. The
class means differ by 1–2 semitones while the spread within a class is 1.6–1.8 st, so a single syllable's contour alone
classifies the five tones only **41–47%** of the time (leave-one-voice-out). No threshold fixes that.

**What ships (page 29 / app 2.11).**
1. *Connected-speech templates* (`TONE_R`): per tone, the mean and spread of the 10-point contour in semitones relative
   to the utterance's own linear pitch trend, plus log duration relative to the median syllable, fitted on the bench;
   spread-weighted distance; thresholds `relOk/relFalse/relStrong`. Used for 4+ syllables. Big textbook-shaped
   excursions (span ≥ 3.5 st — careful slow reading) are still judged against the citation shapes, which fit them.
2. *The ear reads each syllable's own tone.* The tone model's per-frame posterior is restricted to the five tone
   variants of the syllable's own final (学 → ve1…ve5) over its rime (the aligner's phone tier drops the initial
   consonant). On the bench this agrees with the intended tone 82% (88% when ≥ 0.9 sure) against 77% for the old
   all-finals marginal, and flags 83% of swapped syllables. The page passes the finals to `align(text, finals)`; the
   shell returns `ear: [[t1,t2,t3,t4,neutral]…]`.
3. *Fusion.* The ear decides; a syllable is marked wrong only when the ear says so and the pitch judge does not say ok;
   an expected neutral tone is never flagged by the ear alone; when the ear is unsure the pitch judge decides but flags
   "wrong" only with a clear margin. Thresholds `earOk/earTie/earNo/earLow`, swept on the bench.

**Result on the bench, replayed through the page's actual code** (`tools/calibrate`): correct syllables → **4% wrongly
flagged** (was 30%), 10% left unclear; swapped tones → **70% caught** (was 43%), 30% let through. Pitch alone with the
new templates: 1% false alarms, 36% caught, many abstentions. Synthetic harness gates still pass (96% true accept, 0%
false accept).

**What this does not prove.** TTS voices are clean and consistent; the aishell3 model is 8 kHz. The owner's recordings
(Speech lab → calibration run) and a native corpus (`calibrate.js --corpus`, THCHS-30 layout) are the next checks. The
neutral tone remains the weakest class for both ear and pitch (the ear agrees 55%; the judge mostly abstains on it).
