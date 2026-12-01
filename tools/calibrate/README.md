# Calibrating the tone judge to the owner's voice

The page's tone judge (`anTone` in the page, thresholds in `TONE_P`) was tuned on synthetic voices (`tests/tone_harness.js`).
This folder turns the owner's own recordings into a retune.

## The loop

1. **On the phone** the Speech lab keeps a sample of ordinary readings (reason `auto`) and every recording the owner flags
   with *Judged wrong?* (reasons `right`, `missed`, `split`, `pace`, `other`). Progress › Speech lab › **Send to Claude**
   puts the unsent clips into the `lab-data` branch of this repository (`lab/<date>-<device>-<id>.json`) through the GitHub
   contents API, with a fine-grained token the owner pastes once (Contents: read and write on this repository only; it stays
   in the phone's local storage).
2. **A scheduled run** (Claude, in the cloud) reads the files on `lab-data` that `lab/processed.json` does not list, runs
   this script with `--sweep`, reads the report, and when the recommended thresholds differ opens a pull request on `main`
   with the page change, the before/after numbers and the clip table; it then records the files in `lab/processed.json`.
3. **The owner** reads the PR (the numbers are in it) and merges; CI builds and the page updates in the app.

## The script

```
node tools/calibrate/calibrate.js --sweep --report report.md --json result.json lab/*.json
node tools/calibrate/calibrate.js --sweep --apply --bump lab/*.json        # writes TONE_P into the page and bumps its version
```

- Replays every clip through the page's own analysis (`anFrames → anVoice → syllables → anTone`), using the aligner's
  syllable boundaries stored with the clip when there are any, else the energy segmentation.
- Ground truth from the owner's note: `right` → any false verdict is a false alarm; `missed` → the clip must get at least
  one false verdict; `auto` → the phone's verdicts are presumed right (weight 0.5). `split`/`pace`/`other` are listed, not scored.
- Cost = false alarms + 1.5 × misses + 0.25 × abstentions on syllables that should pass. `--sweep` is a coordinate
  descent over a grid for each `TONE_P` field, two passes; a candidate must also keep the synthetic gates
  (`TONE_P='{"okMargin":0.4}' node tests/tone_harness.js`), else the page values stand.
- Needs `tests/node_modules` (jsdom) only for `make-fixture.js`; `calibrate.js` itself needs nothing beyond Node.

`make-fixture.js` writes a synthetic export (several readings with notes) for trying the script without real data:
`node tools/calibrate/make-fixture.js /tmp/lab-fixture.json`.

## Reading the report

The *Clips* table shows every clip's verdicts against the expected surface tones (`✓4 ✗3h ?1`). A `right` clip with `✗`
is a false alarm the owner saw; a `missed` clip with no `✗` is a miss. If the sweep moves `okMargin` or `falseMargin` by
more than one grid step on fewer than ~30 scored clips, treat it as a hint, not a result: the owner should record more.
What the replay cannot reproduce is the acoustic second opinion (the charsiu "ear" on the phone), so a clip's stored
verdict may differ from the pitch-only replay; the report scores the pitch judge, which is what `TONE_P` controls.
