# Review brief: HSK Reader

## What the user asked for (their own words, in order)

1. "I have an app on this phone called CN... based on the Chinese HSK system. I would like to make a spaced repetition READING app that is based on this system as well."
2. "I would like the user to be able to read the sentence aloud and have the app grade the users vocabulary as well as accuracy in speech."
3. "Let's create a LISTEN section. The user will be graded on understanding via multiple choice questions or have the choice to type out the full sentence in pinyin."
4. "Build it out as an all inclusive android app."
5. "I would like to incorporate a reading section like the one on hskreading.com to allow the user to read at different levels, check words and characters that are unfamiliar in real time. However, I would like the app to keep record of what words they needed help with and add that to the spaced repetition review. Well, all the reading should affect the review."
6. "Can we improve the speech recognition feedback?" / "Allow the user to hear the difference in what is SAID and what the word actually is. For example, if the word is 'xue' and the user said 'shui' then they should be able to tap the two and hear the difference." / "Maybe put some written advice on pronunciation and tone?" / "Let's allow the user to practice the character/sound/word that they are missing."
7. "I would like the app to rate the individual and move on. I don't necessarily disagree with the user being able to rate the difficulty level or their confidence level but I'd rather not stop progress so they can hum and ha about their confidence with every single question."
8. "In the STORY section... I would like the user to be able to read the story aloud while the app listens for accuracy in speech and in vocabulary. The app should remember proficiency in each word and set up spaced repetition for reading, speaking and then listening (if the user chooses to listen to the story instead of reading it)."
9. "We need a 'Dark Mode' for the app."
10. "The idea is to differentiate between the ability to recognize a word when seen and heard, written/typed and spoken. These are all skills that need to be mastered and we should provide the best methods of mastery with spaced repetition."
11. "Please take into consideration sizing and layout in order to limit scrolling by the user."
12. "The Listening section should have stories or articles (fluency level appropriate) with associated COMPREHENSION testing."
13. "Make a new github branch so that the user can update their app without having to download a new apk each time." / "Make sure you test the product before pushing it please."
14. "Lets get that all updated" (all proposed improvements: content ×5, Today screen, automatic backup, on-device verification, smarter scheduling/leeches/goal/streak, placement test, tone drills, voice picker/speed, HSK 3.0 option, onboarding). "The app should allow the user to choose OPI or DLPT target proficiency."
15. "Are you following the latest HSK version?" → app now grades against the 2025 《HSK 考试大纲》 word list (HSK 3.0) as well as HSK 2.0.
16. "Lets do an adversarial review of the app."

## The work

- `/home/claude/hsk-reader.html` — the entire app UI, content and logic (≈490 KB, single file). Runs in a browser and inside the Android WebView via a `window.Android` bridge (`NATIVE`).
- `/home/claude/hsk-android/` — Android shell: `app/src/main/java/com/hskreader/app/MainActivity.java` (WebView host, speech recognizer routing, TTS, dark mode, OTA page updates, backup/restore), `app/build.gradle`, `AndroidManifest.xml`, `.github/workflows/build.yml` (CI build, signing, release, update channel), `README.md`.
- Live repo: public GitHub `Slickhoz-bit/hsk-reader`; update channel = branch `release` (`version.json`, `index.html`); APK at release `latest`.
- Current versions: page 5, app 2.0 (versionCode 11).

## Tooling available for verification

- Node 22 with jsdom at `/tmp/node_modules` (run with `NODE_PATH=/tmp/node_modules` or from `/tmp`). Existing simulated-UI tests: `/tmp/smoke*.js` (smoke, smoke3–smoke12). They drive the page in jsdom with a fake `window.Android` bridge. Read them to see how to drive the page; write new ones for edge cases.
- `javac` with Android stubs: `javac -cp /home/claude/sdk/s34/speech34b.jar:/home/claude/sdk/android-30.jar -d /tmp/jout <MainActivity.java>`.
- Python 3 with pypinyin, jieba, pycccedict. HSK 2025 syllabus word list: `/tmp/hsk30/cihui.csv` (No.,级别,词语,拼音,词性), characters `/tmp/hsk30/hanzi.csv`; derived grades `/tmp/hsk30/grades.json`.
- No emulator from here (the emulator bench runs on the user's laptop); no network to the phone.

## Review focus (adversarial)

Assume there is at least one serious flaw. Look especially for:
- Data loss: progress persistence (localStorage + native `persist`/`loadPersisted`), backup/restore, reset, restore of a malformed file, upgrade across page versions, state shape changes (`fresh()` merge), leech relearn.
- Update path: OTA page download/validation (`looksLikePage`, `pageVersionOf`), rollback safety net, what happens when a downloaded page is broken, version.json trust, APK download prompt. Security of loading remote HTML into a WebView with a JS bridge (`addJavascriptInterface`): what can a compromised update channel do? HTTPS only? Mixed content?
- Speech plumbing: recognizer route fallback, generation guards, infinite restart loops (OPI free-speech mode restarts listening after each final), timers left running across tab switches (DLPT `dlTick`, OPI `opTick`, auto-rate timers), `listening` state stuck true.
- Grading: LCS alignment (`grade()`), homophone normalization (CANON), tone/sound slip classification, `advice()`; sentence-level vocabulary score; story credit logic (words get credit for being read without lookup); HSK 3.0 grading (sentence level = max word level with one outlier per 8 words); OPI band heuristic; placement staircase; leech threshold; SM-2 `next()`.
- Scheduling correctness: `next(st,g)` intervals, `today()` across timezones/DST, `S.hist`/streak, per-day new-card counters (`nd`, `lnd`, `wwnd`, `lwnd`), "5 more" negative counters.
- Content: pinyin/gloss errors in `RAW`/`SRAW` (sample at random; check against CC-CEDICT and the syllabus), duplicate sentences, question answer indices, options with giveaways, stories whose questions aren't answerable from the text.
- Accessibility and layout: aria, keyboard, text sizes, dark mode contrast (`[data-theme]` palettes), the user's requirement to limit scrolling.
- XSS: anything from the recognizer, the user's typed input, backup files or the update channel inserted into `innerHTML` without `esc()`.
- Android: permissions, `allowBackup`, cleartext, exported components, file provider for APK download, `onActivityResult` handling, orientation/config changes, back button, memory leaks (recognizer not destroyed).
- CI/workflow: signing key handling (`HSK_KEYSTORE_B64` secret; keystore password is public in the workflow), release overwrite race, what a fork or PR could do.

Report per the work-review format: verdict, requirements table, findings table sorted by severity with evidence (file:line, short quote, or a reproduction), specific fixes, and what you actually verified by running versus read.
