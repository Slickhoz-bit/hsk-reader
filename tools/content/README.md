# Content pipeline

These scripts produced the content and the feature modules that were spliced into `app/src/main/assets/index.html`.
They ran in a scratch environment with the data under `/tmp/hsk30/`; that data is now in `data/` here, so adjust the
paths at the top of each script before running.

- `grade3.py` — grades tokenised sentences/stories against the 2025 HSK 3.0 syllabus (`data/hsk25.json`: word → level,
  char → level; `data/zhuanyou.csv`: proper nouns ignored). Unknown multi-character words are split by DP into syllabus
  words minimising the max level; sentence level = max word level allowing one outlier per 8 words.
- `gen.py`, `gen_sent.py`, `gen_batch.py`, `stories.py`, `l12.py`, `l34.py`, `l56.py` — gloss Chinese text into the page's
  token format with jieba + CC-CEDICT (`pycccedict`) + pypinyin; `overrides.py` holds the hand corrections (names, splits,
  learner-friendly senses). Output `gen_out.js` / `batchA_out.js` are `RAW`/`SRAW` lines ready to splice.
- `batchA.py`, `batchA_sent.py`, `batchA_qs.py` — content batch A (stories, sentences, rewritten quiz options).
- `gram.py` → `gram_out.js` — grammar module data from `data/语法.csv` (593 points), with example-token glosses and
  sentence tags.
- `batchB.js` + `batchB_data.js` — handwriting module and compact stroke medians (makemeahanzi).
- `batchC.js` grammar UI · `batchD.js` OPI role-plays · `batchE_an.js` audio analysis engine · `batchE_ui.js` cadence UI ·
  `batchF.js` tone verification, Fix-it, tone-pair ladder, error registry · `batchG.js` on-device alignment coaching ·
  `batchH.js` Speech lab · `batchI.js` voice variety + weekly focus · `batchJ.js` acoustic fusion.
- `data/` — syllabus lists: `hsk25.json` (derived from the 2025 《HSK 考试大纲》 vocabulary via
  drkameleon/complete-hsk-vocabulary and elkmovie/hsk30), `语法.csv`, `手写汉字.csv`, `话题.csv`, `任务.csv`, `hanzi.csv`,
  `grades.json`, `zhuanyou.csv`.

Each module was spliced just before the `/* ---------- tone drills: minimal pairs ---------- */` comment in the page;
the page is the source of truth for the current code, these files are the history.

## Easy retellings (page 51)

- `stories-easy.json` — an easy retelling (zh/en sentence pairs) of every story at HSK 3 and above (34 stories: t2–t5, t14–t29, t38–t51), written for a reader one or two levels below the original.
- `stories-easy-gloss.json` — pinyin, gloss and HSK level for words the page's dictionary lacks (names, topic words, numbers, compounds), plus `_ctx` rules that pick the right reading of a word in one passage (只 zhǐ/zhī, 过 guò/guo, 得 dé/de, 还 huán/hái …).
- `node tools/content/build-easy.js [index.html]` tokenises the retellings against the page's own dictionary, applies the gloss file and the context rules, writes `stories-easy-built.json` and prints the level mix; it fails if any character has no gloss or a context rule matches nothing. Paste the output into the page's `SEASY` constant.
