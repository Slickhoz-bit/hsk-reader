# HSK Reader for Android

A spaced-repetition Chinese learning app built around the HSK levels. Each word is tracked across four skills, each with its own schedule: **read** (see it and know it), **hear** (hear it and know it), **say** (pronounce it, graded by the phone's speech recognizer) and **write** (type the pinyin with tones).

- **Read:** graded sentences with tap-to-look-up words and read-aloud grading; stories to read or read aloud sentence by sentence.
- **Listen:** sentences (pick the meaning or type the pinyin) and stories with comprehension questions, then marking the words you didn't catch.
- **Words:** one deck per skill plus a mastery view of every word you've met.
- **Progress:** stats, speech check, theme, auto-rating, backup and restore, updates.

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
