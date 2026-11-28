# HSK Reader for Android

A spaced-repetition Chinese learning app built around the HSK levels. Each word is tracked across four skills, each with its own schedule: **read** (see it and know it), **hear** (hear it and know it), **say** (pronounce it, graded by the phone's speech recognizer) and **write** (type the pinyin with tones).

- **Today:** one Start button runs every due deck in order, with a daily goal and streak; target setting (HSK levels, DLPT listening/reading or OPI speaking on the ILR scale); placement test.
- **Read:** graded sentences with tap-to-look-up words and read-aloud grading; stories to read or read aloud sentence by sentence; a DLPT drill (timed passage, no lookups, questions, readiness per ILR level).
- **Write by hand:** the HSK 3.0 handwriting list (1,200 characters by level) drawn stroke by stroke on a canvas with stroke-order and direction checking (stroke data from makemeahanzi); new characters are traced, reviews are written from the pinyin and meaning, with its own spaced-repetition schedule.
- **Grammar:** all 593 points of the 2025 syllabus 语法 list, by level and category, with the syllabus examples (tap any word), fill-the-blank drills on each point with their own review schedule, and tags on the app's own sentences showing which patterns they use.
- **Role-plays:** under Say › OPI, twelve scripted situations by ILR level (café, directions, doctor, hotel problem, changing plans, returns, lease negotiation, job interview, a lost delivery…) where the partner speaks each line with the phone's voice, you answer by voice (or by typing), one turn brings a complication, keywords in your reply can change the partner's next line, and the summary scores the turns handled, the complication and the usual OPI band estimate.
- **Speech coach (app 2.2+):** read-aloud grading now matches at the pinyin-and-tone level (homophones pass) and uses the recognizer's alternative guesses to flag near misses instead of failing them. Say › **Tones** checks the pitch contour of what you say against the tone's shape (speaker-normalised, no recognizer involved) and shows your curve over the model's; a **tone-pair ladder** drills the 20 two-syllable tone combinations from your own vocabulary in the order English speakers find them hard, interleaving hear-and-pick with say-and-check. Say › **Fix it** runs a six-step correction loop for one diagnosed error (model → minimal-pair discrimination → say with contour feedback → in a sentence → scheduled 1-3-7-14-30 days), with the articulatory cue shown in full the first time and a one-line reminder after. Say › **Cadence** measures pace against the model voice, pauses against natural breath groups (two-syllable feet, pauses after the topic, never between verb and object), neutral-tone length, half-third shape and statement endings, with chunked reading, two-by-two beat, squeeze, endings and shadow exercises. Progress gains an on-device Chinese speech-pack check for Android 13+.
- **Voice variety and the weekly focus (app 2.4, page 15):** hear-and-pick items in Say › Tones and the tone-pair ladder are spoken by a different talker each time — another installed Chinese voice, a higher or lower pitch, a quicker or slower rate — and the same talker on replays of that item (high-variability perception training; a Progress toggle turns it off; needs app 2.4 on Android for pitch and per-utterance voices). The Today tab gets a *This week's focus* card: the last seven days' tone slips (said and heard), Fix-it types, initial/final mix-ups and cadence results, ranked, each with a chip into the exercise that works on it, plus the share of syllables whose tones matched when reading aloud.
- **Speech lab (page 14):** under every tone or pace verdict — sentence and story readings, the word drill, Say › Tones, tone pairs, Fix it and Cadence — a *Judged wrong?* chip keeps that recording (16 kHz PCM), the syllable boundaries, the verdicts and your reason in a small store on the phone (30 clips / 5 MB, separate from your progress backup). Progress › *Speech lab* exports the lot as one JSON file to send to the developer; it is the material the tone judge gets tuned on.
- **On-device recognition and tone check (app 2.3+, page 12):** Progress › *On-device recognition & tone check* installs a 60 MB pack once (a streaming zipformer Mandarin recognizer and a forced aligner, both run by [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) inside the app). With it installed, read-aloud grading works without Google or a network, each character comes with timing and confidence, and after every graded reading the aligner places each syllable in the recording so the app can check its tone contour against the expected surface tone (sandhi applied) and measure pace and pauses — the result appears under the score as *Tones & pace* with the contour strip, the syllables that slipped and a *Fix it* chip for each. If the aligner can't place the text, an approximate check from the audio alone is shown instead. A toggle keeps the phone's Google recognizer for anyone who prefers it. The engine libraries ship inside the APK for 64-bit ARM phones and the x86_64 emulator (the APK grew to about 25 MB and no longer installs on 32-bit-only phones).
- **Listen:** sentences (pick the meaning or type the pinyin), stories with comprehension questions and marking the words you didn't catch, and a DLPT drill (one hearing, timed questions).
- **Words:** one deck per skill plus a mastery view; under Say, pronunciation drills, tone minimal-pair drills and OPI-style speaking prompts with a transcript and band estimate.
- **Progress:** stats, parked leeches, speech check, voice and speed, theme, auto-rating, backup and restore, updates.

Content: about 735 sentences and 52 stories, written for the app (the HSK 3.0 level-2 and band 7–9 stories follow the task and topic lists of the 2025 syllabus). Every sentence, story and word carries two grades: the HSK 2.0 level it was written for, and its HSK 3.0 level computed against the 2025 《HSK 考试大纲》 vocabulary syllabus (the nine-level test in force from July 2026); a Level-scale switch chooses which one the app uses, and both map to ILR levels; stories are written as ILR-style tasks (notices and schedules at 0+, announcements at 1+, reports at 2, analysis at 2+) with DLPT-style questions.

Everything runs on the phone. Progress stays on the phone (use Back up before switching phones).

## How updates work

Every push to `main` makes GitHub build the APK (`.github/workflows/build.yml`), publish it as the `latest` release, and promote the page plus a `version.json` to the `release` branch. The installed app checks that branch a few times a day:

- **Page updates** (content, grading, layout, anything in `index.html`) download into the app and apply on the next launch, no reinstall.
- **Native updates** (changes to `MainActivity.java` or the manifest) are offered as an APK download from the `latest` release.

To ship a change: edit, bump `hsk-page-version` in `index.html` (and `versionCode`/`versionName` in `app/build.gradle` if the native shell changed), push to `main`.

Builds are signed with a fixed key kept in the `HSK_KEYSTORE_B64` repository secret, so each new build installs over the previous one.

## Building locally

Open this folder in Android Studio and press Run, or use the `BUILD-HSK-APK.bat` script that sets up a self-contained toolchain in `Downloads\hsk-build` on Windows.

## Layout

- `app/src/main/assets/index.html`: the whole app UI, content and logic (also runs in a browser).
- `app/src/main/java/com/hskreader/app/MainActivity.java`: the WebView host and the bridge to Android's speech recognizer, text-to-speech engine, theme and update checks.

## Data sources

- Word glosses and readings: [CC-CEDICT](https://cc-cedict.org/) (CC BY-SA 4.0), hand-corrected for the sentences here.
- HSK 3.0 levels: the 2025 《HSK 考试大纲》 vocabulary, handwriting and grammar lists (the 2021 standard's word levels and the 2025 bands are the same for the words used here).
- On-device speech engines: [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache-2.0) with the `sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23` recognizer (Apache-2.0, trained on WenetSpeech) and the `zh-aishell3-pinyin` GMM forced-alignment model from [lars76/forced-alignment-chinese](https://github.com/lars76/forced-alignment-chinese) (MIT), repackaged as zips on this repository's `models` release by `.github/workflows/models.yml`.
- Stroke data for handwriting: [makemeahanzi](https://github.com/skishore/makemeahanzi) stroke medians, derived from the Arphic PL fonts (Arphic Public License), simplified and quantised into the page.
