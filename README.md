# lab-data

Speech-lab exports from the HSK Reader app (the owner's own recordings, with the judge's verdicts and the owner's
"judged wrong" notes). The app's **Send to Claude** button puts each export in `lab/` on this branch through the GitHub
contents API; the scheduled calibration run reads new files, replays them through the page's tone judge
(`tools/calibrate` on `main`), and opens a pull request on `main` with retuned thresholds and before/after numbers.

- `lab/<date>-<device>-<id>.json` — one export each (`kind: hsk-reader-speech-lab`, clips with 16 kHz PCM as base64)
- `lab/processed.json` — the files already folded into a calibration run, with the run's summary

This branch holds data only; no code, no builds. Personal voice recordings: keep the repository private.
