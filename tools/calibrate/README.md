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
node tools/calibrate/calibrate.js --sweep --corpus /data/thchs30/data --max 600 --report report.md lab/*.json
```

- Replays every clip through the page's own analysis (`anFrames → anVoice → syllables → anTone`), using the aligner's
  syllable boundaries stored with the clip when there are any, else the energy segmentation.
- Ground truth, strongest first:
  - **ear** — the phone's acoustic model (charsiu, trained on native speech) stored with the clip (`align.tone`): where it
    is confident (conf ≥ 0.6, margin ≥ 0.25) its tone is what was actually said; it overrides the owner's note for that
    syllable. No human opinion involved.
  - **tts-right / tts-wrong** — Progress › *Check the judge with this phone's voices*: the phone's own Chinese voices
    read sentences at the owner's level (must pass) and the same sentences with one character swapped for a same-sound
    other-tone character, e.g. 睡→水 (that syllable must be rejected). Several voices × pitch × rate. No human opinion.
  - **corpus** — `--corpus DIR`: native recordings with numbered pinyin in the THCHS-30 layout (`X.wav` + `X.wav.trn`,
    2nd line `ni3 hao3 …`; or `X.txt` the same way); every syllable must pass, and one syllable per utterance is told the
    wrong tone and must be rejected. `--max N` caps the utterances (default 400). THCHS-30 and AISHELL are free to
    download on the bench PC; the script needs only Node, so run it there.
    `--mono DIR`: isolated native syllables, one per 16 kHz wav named `<pinyin><tone>[_<speaker>…].wav` (MSU's Tone
    Perfect set once its mp3s are converted: `ba1_FV1_MP3.mp3` → `ba1_FV1.wav`, e.g. `ffmpeg -i in.mp3 -ar 16000 -ac 1 out.wav`);
    the speaker's range is pooled over that speaker's files; scored like `--corpus` (citation shapes, since a lone syllable
    has no sentence to detrend against). Neither corpus is reachable from the scheduled cloud run — run these on the PC.
  - **right / missed / auto** — the owner's notes and the sampled readings (weakest; `auto` weight 0.5).
  - `split` / `pace` / `other` are listed, not scored.
- `mOk` / `mNo` are the learned tone reader's bands (`TONE_M`, see `tools/bench/README.md`): the fusion lets it confirm an ear
  rejection (log-odds ≤ `mNo`) or vouch for a syllable the pitch judge was unsure about (≥ `mOk`); the sweep covers them.
- Cost = false alarms + 1.5 × misses + 0.25 × abstentions on syllables that should pass + 0.5 × abstentions on syllables that should fail. `--sweep` is a coordinate
  descent over a grid for each `TONE_P` field, two passes; a candidate must also keep the synthetic gates
  (`TONE_P='{"okMargin":0.4}' node tests/tone_harness.js`), else the page values stand.
- Needs `tests/node_modules` (jsdom) only for `make-fixture.js`; `calibrate.js` itself needs nothing beyond Node.

`--dump FILE` writes one record per replayed syllable (expected and lexical tone, truth, the pitch judge alone, the ear's
own-final posteriors) for designing fusion rules outside the script; the lexical tone comes from the clip's pinyin when the
export carries it (page 31+ exports do), else from the surface tone.

## What the first phone export taught (2026-12-01, 50 judge-check clips, Fold6 voices)

Cross-tabulating the ear's verdict against the pitch judge's on every syllable (`--dump` + a cell table) showed that when the
ear accepts a syllable it is right 197:5 whatever the pitch judge says, so the ear decides; that the ear's label on a
neutral tone is unreliable (a quarter of correct neutral syllables were left "unclear"), so the pitch judge decides there; and
that a sandhi third tone (3→2) is often still read as a third tone, so the ear's verdict takes the lexical tone. Where the
two genuinely dispute a syllable (ear rejects, pitch accepts) the ear is usually right on the phone's voices (1:3) and
usually wrong on the offline bench's (90:25), so that stays "unclear" with the ear's tone shown as a hint; `earSure` gates
the ear-only rejections when the pitch judge is unsure. Result on the phone export: false alarms 5.3% → 2.6%, neutral tone
accepted 71% → 97%; on the 300-clip bench false alarms 4.2% → 2.4%. The catch rate on swapped tones is bounded by those
disputes until human recordings say which judge to trust.

`make-fixture.js` writes a synthetic export (several readings with notes) for trying the script without real data:
`node tools/calibrate/make-fixture.js /tmp/lab-fixture.json`.

## Reading the report

The *Clips* table shows every clip's verdicts against the expected surface tones (`✓4 ✗3h ?1`). A `right` clip with `✗`
is a false alarm the owner saw; a `missed` clip with no `✗` is a miss. If the sweep moves `okMargin` or `falseMargin` by
more than one grid step on fewer than ~30 scored clips, treat it as a hint, not a result: the owner should record more.
What the replay cannot reproduce is the acoustic second opinion (the charsiu "ear" on the phone), so a clip's stored
verdict may differ from the pitch-only replay; the report scores the pitch judge, which is what `TONE_P` controls.
