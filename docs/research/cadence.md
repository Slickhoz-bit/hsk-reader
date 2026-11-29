# Mandarin cadence and prosody: what "native" sounds like, how to measure it from learner audio, and how to coach it

Research report for the HSK Reader app (single-file HTML/JS in an Android WebView, offline-first, TTS with speed control, raw-audio capture via WebAudio, transcript from the platform recognizer). Compiled 2026-11-28.

Scope rules applied throughout (per the project owner's clarification):

- Everything here is about Putonghua (Standard Mandarin) prosody. English prosody appears only as the contrast that explains what English speakers carry over.
- Each finding has a URL and a confidence rating: **high** = the source was opened and states the figure directly, from Mandarin data; **medium** = opened but indirect, small-sample, secondhand, or abstract-only; **low** = recalled, derived by my own arithmetic, or the source could not be opened.
- Findings that come only from non-Mandarin work are flagged **[non-Mandarin]**; training studies state explicitly whether the participants were Mandarin learners.
- Direct quotes are under 15 words and at most one per source.

Abbreviations: syl/s = syllables per second; st = semitones; AR = articulation rate (syllables per second of phonation, pauses excluded); SR = speech rate (syllables per second of total time, pauses included); MLR = mean length of run (syllables between pauses); PSC = 普通话水平测试 (Putonghua Proficiency Test); B1–B4 = C-ToBI break indices (prosodic word, minor/prosodic phrase, major/intonation phrase, utterance).

---

## 1. What makes Mandarin cadence sound native

### 1.1 Speech rate norms (native Putonghua)

| Condition | Measure | Value | Source | Confidence |
|---|---|---|---|---|
| Read-plain narrative, 8 Beijing-area speakers | AR | 5.97 syl/s | Burchfield & Bradlow 2014 | high |
| Spontaneous retelling, same speakers | AR | 5.49 syl/s | Burchfield & Bradlow 2014 | high |
| Read-clear (deliberately careful) | AR | 5.20 syl/s | Burchfield & Bradlow 2014 | high |
| Read discourse, 10 Beijing speakers, ASCCD corpus | rate | 5.16 syl/s | Wang, Xu & Zhang 2023 | high |
| Read text, cross-language corpus | syllabic rate | 5.18 syl/s | Pellegrino et al. 2011 (as reported on Language Log) | medium |
| Read sentences, Beijing Mandarin | mean syllable duration | 190 ms (≈5.3 syl/s) | Mok & Dellwo 2008 | high |
| Semi-spontaneous, Beijing Mandarin | mean syllable duration | 172 ms (≈5.8 syl/s) | Mok & Dellwo 2008 | high |
| Spontaneous monologue (IELTS-style task), Chinese students in L1 Mandarin, automatic Praat syllable-nuclei measurement | AR / SR / MLR / mean pause | 3.56 syl/s / 2.83 syl/s / 8.65 syl / 549 ms | Handley, Andringa & Wang 2024 | medium (automatic nuclei detection undercounts syllables; still the only L1-Mandarin monologue baseline with MLR and pause duration I found) |
| Broadcast news (Cantonese anchors, for comparison only) | rate | 5.2–6.2 syl/s vs 4.5–5.0 for students reading the same scripts | Mok, Fung & Li 2014 **[Cantonese, not Mandarin]** | medium |

Key points:

- Native articulation rate in read and conversational Putonghua is in the 5–6 syl/s band, with spontaneous speech slightly slower than plain reading and "clear speech" slowest. ([Burchfield & Bradlow 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4032433)) — high
- Mandarin's articulation rate was "slightly higher in Mandarin than in English" in the same study, so the common belief that Mandarin is spoken slowly is about syllables-per-word, not syllables-per-second. ([Burchfield & Bradlow 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4032433)) — high
- Native Mandarin reduces (drops or merges) 28–29% of syllables in plain read and spontaneous speech, versus 23% in clear speech; this is why learner speech that articulates every syllable sounds "clear-speech" rather than conversational. ([Burchfield & Bradlow 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4032433)) — high
- Characters-per-minute (cpm) norms: I could not find a peer-reviewed cpm norm for Putonghua. Derived from the syl/s figures above: 5.2–6.0 syl/s of phonation ≈ 310–360 cpm articulation rate; with a typical native phonation-time ratio of ~0.7–0.8 in connected reading this gives roughly 220–290 cpm overall. The PSC 朗读短文 is 400 syllables scored, with a 4-minute limit (≥100 cpm floor); training materials only say the pace should be 从容稳当 and warn against reading too fast so that 字与字都粘在一起. ([MPU PSC 大纲](https://www.mpu.edu.mo/cntfiles/upload/docs/activity/%E6%99%AE%E9%80%9A%E8%A9%B1%E6%B0%B4%E5%B9%B3%E6%B8%AC%E8%A9%A6%E5%A4%A7%E7%B6%B1.pdf); [SHNU PSC notes](https://jwc.shnu.edu.cn/_upload/article/files/4e/31/b4a0420c4f22ba781ab7b03270a7/66d822c6-3e8d-4aca-8086-44a4fe1c4799.pdf)) — low (derived)
- Learner norms by level: no published syl/s-by-HSK/ILR table for L2 Mandarin was found. The closest are (a) a Korean-L1 L2 Mandarin corpus study showing articulation rate is the strongest acoustic predictor of perceived fluency (no values given) ([GWU abstract 19037](https://eall.columbian.gwu.edu/sites/g/files/zaxdzs6041/files/2026-04/19037.pdf)) — medium; and (b) the L2 English literature where L2 AR sits ~0.5 syl/s below natives **[non-Mandarin]** ([Handley et al. 2024](https://eprints.whiterose.ac.uk/212893/1/6654766781f09.pdf)) — medium.

### 1.2 Rhythm class and syllable-duration variability

| Metric (syllable-based) | Beijing Mandarin read / semi-spontaneous | English (BonnTempo) | Source |
|---|---|---|---|
| nPVI_S | 45.0 / 46.0 | 69.7 | Mok & Dellwo 2008 |
| rPVI_S | 86.1 / 79.4 | 115.5 | Mok & Dellwo 2008 |
| VarcoS | 38.2 / 39.3 | 51.9 | Mok & Dellwo 2008 |
| ΔS (ms) | 75.8 / 68.3 | 88.7 | Mok & Dellwo 2008 |

- Beijing Mandarin patterns as syllable-timed on syllable-duration metrics (nPVI_S ≈ 45 vs ≈ 70 for English), but shows more syllable-duration variation than Cantonese because of its frequent neutral-tone syllables. ([Mok & Dellwo 2008](https://www.cuhk.edu.hk/lin/people/peggy/Mok&Dellwo_SP2008.pdf)) — high
- Mandarin-accented English had ΔS = 124.5 vs 88.7 for native English, i.e., L1 rhythm transfers measurably; the reverse (English-accented Mandarin nPVI) was not measured in any source I could open. ([UCL rhythm poster, Mok & Dellwo](https://www.cuhk.edu.hk/lin/people/peggy/UCL_Rhythm_poster.pdf)) — medium
- A large corpus study argues that Mandarin timing is driven mainly by function (boundaries, focus, word position) rather than a rhythm mechanism; it found only "a small tendency toward both equal syllable duration and equal phrase duration", and Mandarin segments compress inside syllables (onset slope 0.75, nucleus 0.81) whereas English segments are nearly incompressible (0.92–0.97). Practical reading: Mandarin syllables are more equal in length than English ones, but not metronomic. ([Wang, Xu & Zhang 2023](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9895962/)) — high
- Word-position effect: word-initial syllables are ~9% shorter and word-final syllables ~21% shorter than monosyllabic words; Mandarin has no word-final lengthening (English word-final syllables are as long as monosyllables). ([Wang, Xu & Zhang 2023](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9895962/)) — high
- Grabe & Low (2002) vocalic nPVI values for Mandarin could not be verified (PDF blocked: https://scispace.com/pdf/durational-variability-in-speech-and-the-rhythm-class-4gywqh1cug.pdf). — low

### 1.3 The disyllabic foot / prosodic word (两个两个地说)

- Feng Shengli's prosodic grammar: the natural foot in Chinese is two syllables, speakers group syllables in twos from left to right (evidence: reading "55555" as 55|55|5), and a prosodic word implies at least one foot; three-syllable groups are "mixed feet" shaped by semantics or focus. ([Feng, 韻律語法近年來的幾個重要發展](https://linguistics.fah.um.edu.mo/wp-content/uploads/2023/06/unnamed-file-1.pdf)) — high for the claims, medium for pedagogical use
- Wang Hongjun's summary of Feng 1998: a natural foot is 小不低于二，大不过于三 (at least two, at most three syllables). ([Feng lecture notes, CUHK 2020](https://www.cuhk.edu.hk/ics/clrc/institute/2020/notes/1_feng.pdf)) — medium (secondhand)
- Feng's core-stress analysis predicts a verb may not be followed by two heavy elements: 打牢基础 is fine, *打牢固基础 is not. (Same source) — medium. The classic 种大蒜 / 种植大蒜 / *种植蒜 pair is from Feng's earlier work and could not be opened. — low
- Corpus evidence for the 2+2 default: in 1,003 four-syllable prosodic words from read speech, 2+2 was 85.5%, 1+3 8.5%, 3+1 6.0%; the break level mainly affects the fourth syllable's duration and the syntactic structure mainly the second syllable's. ([Deng, Shi & Lü 2007, 当代语言学](https://fh.pku.edu.cn/docs/2019-03/20190309230417672209.pdf)) — high
- In 2+1 three-syllable compounds the middle syllable is "light-read" (中轻重): second/first-syllable duration ratio 0.79 in 2+1 vs 1.03 in 2+2 controls; light-read syllables are 70–95% of the preceding syllable, less reduced than true neutral tones. ([Li Xiao 2025, EX ORIENTE](https://ir.library.osaka-u.ac.jp/repo/ouka/all/101027/eo_29_099.pdf)) — high
- Tone sandhi obeys the foot: T3 sandhi applies inside a foot (小雨伞) but is blocked across a boundary (很小|雨伞). ([Feng, 韻律語法近年來的幾個重要發展](https://linguistics.fah.um.edu.mo/wp-content/uploads/2023/06/unnamed-file-1.pdf)) — medium

### 1.4 Prosodic phrasing: where natives pause, and how long

Native read-speech boundary cues (ASCCD corpus, 10 Beijing speakers):

| Break index | Pre-boundary syllable duration | "Temporal distance" (syllable + silence) | Implied silence (my subtraction) |
|---|---|---|---|
| B1 prosodic word | 0.197 s | 0.201 s | ≈ 0 ms |
| B2 prosodic phrase | 0.253 s | 0.309 s | ≈ 55 ms |
| B3 intonation phrase | 0.261 s | 0.686 s | ≈ 425 ms |
| B4 utterance | 0.251 s | 0.912 s | ≈ 660 ms |

- Pre-boundary lengthening plateaus after B2; above that, silence does the work. ([Wang, Xu & Zhang 2023](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9895962/)) — high for the two measured columns, low for the subtraction column
- Intonation-phrase boundary in lab sentences: mean pause 0.27 s (SD 0.11); pre-boundary syllable 0.26 s vs 0.22 s without lengthening (≈ +40 ms); pitch reset 4.55 st. Pause alone yields 81% boundary detection (84% with all cues); final lengthening alone or pitch reset alone only 57–58%. Production pauses in an earlier study exceeded 300 ms. ([Yang, Shen, Li & Yang 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4096911)) — high
- Taiwan Mandarin read/spontaneous corpus (4 speakers, 35k pauses): the authors bin pauses as <150 ms short, 150–250 ms medium, >250 ms long; long pauses had median ≈ 370–380 ms, mean 426 ms after outlier cleaning. ([Wan, Lai & Yu, ROCLING 2025](https://aclanthology.org/anthology-files/pdf/rocling/2025.rocling-main.14.pdf)) — high
- Pitch baseline resets only after intonational-phrase boundaries and declines slightly after prosodic-phrase boundaries; silence duration is "an essential acoustic cue at the prosodic boundaries"; B1 vs B2 is the hardest distinction. ([Chen 2020, UW thesis](https://digital.lib.washington.edu/researchworks/items/366f726a-0020-471c-8f52-869a8b9c94f3)) — medium (abstract)
- Where natives put major (B3) boundaries, by syntax (C-ToBI, 67 native speakers, 103 sentences): natives over-mark subject–verb (SBV, standardized residual +4.68) and under-mark verb–object (VOB, −3.27) at B3; at B1 the pattern reverses (SBV −3.60, VOB +2.11). Rule of thumb: a real pause after the subject/topic is native; a pause between verb and object is not. ([Shi, Yang, Lu & Zhang 2026, arXiv](https://arxiv.org/pdf/2602.23071)) — high
- Reading-pedagogy rules (Hong Kong EDB Putonghua teacher material, 语音节律与语法的关系): slight pause between subject and predicate (水∥涨起来了); between coordinated subjects 中间可以稍稍停顿; between layers of stacked modifiers 在层与层之间适当停顿; in a complex 偏正 structure 「的」后面宜稍作停顿 (and the head noun carries the stress); pause on both sides of vocatives and parentheticals. ([EDB jisi2_19](https://edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/resources/primary/pth/jisi2_19.PDF)) — high for the rules as taught; medium as acoustic fact
- Broadcasting pedagogy distinguishes 落停 (sentence-final, long, pitch falls) from 扬停 (sentence-internal, short, pitch held or raised), and 直连 (no breath, no audible join) from 曲连 (声断意连). ([Tsinghua UP 广播 textbook excerpt](https://www.tup.tsinghua.edu.cn/upload/books/yz/106963-01.pdf)) — medium
- Syntax-driven phrasing holds in L1 and in L2 Mandarin; the most consistent durational cue to phrasing is phrase-final lengthening; natives also show phrase-initial lengthening. ([Yang 2011, OSU dissertation abstract](https://linguistlist.org/issues/22/1038)) — medium

### 1.5 Neutral tone and reduction

| Measure | Value | Source | Confidence |
|---|---|---|---|
| Neutral-tone rhyme / preceding full-tone rhyme | 122.6 ms / 239.2 ms = 0.513 | Yang Shunan, 应用声学 (CASS) | high |
| Neutral-tone syllable / preceding syllable (literature cited there) | ≈ 60:100 | same | medium |
| Neutral-tone syllable as % of normal syllable | ≈60% (Cao Jianfen 1986), ≈45% (Lin & Yan 1980); most studies 45–70% | cited in Li Xiao 2025 | medium |
| Amplitude drop on neutral tone after T1/T2/T4 | −8.2 / −4.7 / −7.9 dB; after T3 +0.8 dB | cited in Yang Shunan | medium |
| Neutral-tone pitch after T1/T2/T3/T4 | falling / falling / level-then-falling / falling (traditional 2-3-4-1 targets on a 5-point scale) | Yang Shunan | high |

- Source: [杨顺安, 普通话轻声音节的规则合成](https://www.sciengine.com/doi/pdfView/2178D61CB3F240378A5BC96599FB1A7B); [Li Xiao 2025](https://ir.library.osaka-u.ac.jp/repo/ouka/all/101027/eo_29_099.pdf).
- Rule for the app: a neutral-tone syllable should be about half the duration of the syllable before it, lower in energy (except after T3), and pitched by the preceding tone, not by the learner's citation tone.
- A sentence-final neutral tone (e.g., 吗, 了, 的) causes a sharp F0 drop and keeps falling even in questions. ([Xu 2006, JASA abstract](https://www.homepages.ucl.ac.uk/~uclyyix/Xu_ASA2006.html); [Wang, Kügler & Genzel 2022](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.884102/full)) — high
- Neutral-tone frequency in running speech: a 2026 corpus paper treats the neutral tone as a lexical tone with its own target but reports no proportions in the abstract; no verified figure for "% of syllables that are neutral" was found. ([Lu, Li & Baayen 2026](https://arxiv.org/abs/2606.26360)) — low

### 1.6 Stress inside disyllabic words and in the sentence

- Perceptual cue ranking for prosodic-word stress in Putonghua: 时长、音高、频谱倾斜和平均能量 — duration first, then pitch, then spectral tilt, then mean energy. Listeners' knowledge of expected stress patterns also biases perception. ([Zhong, Wang, Yang & Lü 2001, 心理学报](https://journal.psych.ac.cn/xlxb/CN/Y2001/V33/I6/2)) — high
- Which syllable is "heavy": the field disagrees. Xu Shirong (1982) ≈70% back-heavy; Lin Maocan et al. (1984) isolated disyllables mostly back-heavy; Wang Yunjia et al. (2003) back-heavy before a pause but mostly front-heavy elsewhere. ([summarised in Li Xiao 2025](https://ir.library.osaka-u.ac.jp/repo/ouka/all/101027/eo_29_099.pdf)) — medium
- Practical reading for an app: in a disyllabic full-tone word the two syllables are close to equal (second/first ≈ 1.03 in 2+2 strings); a clearly shorter second syllable means neutral tone or 2+1 light-reading; a clearly longer second syllable means the word is phrase-final (pre-boundary lengthening) or focused. Do not teach "stress the first/second syllable" as a rule.
- Grammar-based sentence stress rules (as taught): predicate verb/adjective heavy in 主谓句; noun object heavy and verb light, pronoun object light and verb heavy; 得-complement heavy; descriptive modifier heavy; the modifier closest to the head is heaviest; numeral-classifier modifiers throw stress onto the head noun; 逻辑重音 overrides all of this when a numeral or pronoun is contrastive. ([EDB jisi2_19](https://edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/resources/primary/pth/jisi2_19.PDF)) — high as pedagogy, medium as acoustics
- Broadcasting pedagogy: 重音不等于重读; stress is realised by lengthening, raising pitch, or raising volume, and should be sparse. ([Tsinghua UP excerpt](https://www.tup.tsinghua.edu.cn/upload/books/yz/106963-01.pdf)) — medium

### 1.7 Focus and emphasis

- Focus = on-focus pitch-range expansion (peaks raised more than valleys lowered) plus post-focus compression (everything after the focus is lowered and narrowed); pre-focus material is unchanged; final-position focus is weak. ([Xu, Xu & Sun 2004](https://www.isca-archive.org/speechprosody_2004/xu04_speechprosody.pdf)) — high
- Size of the effect: focus raised the focused syllable's F0 maximum by ≈2.8 st and lengthened it by ≈66 ms; the whole intonation-effect space in those sentences was ≈2.5 st. ([Wang, Kügler & Genzel 2022](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.884102/full)) — high
- Listeners identify focus at 89–97% from post-focus compression alone (focused word masked), so lowering what follows the focus matters as much as raising the focus. ([Xu, Xu & Sun 2004](https://www.isca-archive.org/speechprosody_2004/xu04_speechprosody.pdf)) — high
- A low tone causes downstep of following H tones for ~2–5 syllables; creaky voice occurs on 75–84% of L tones (more before boundaries). ([Wang, Kügler & Genzel 2022](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.884102/full)) — high

### 1.8 Pitch declination

- Broadcast Mandarin: 90.7% of phrases have a negative F0 slope (English 71.5%); slopes in st/s by utterance length: 2.0 s −3.90, 2.5 s −3.06, 3.0 s −2.45, 3.5 s −2.10, 4.0 s −1.88 (middle-part slopes about 0.5–0.9 st/s shallower). Shorter utterances decline faster; the initial peak rises 0.69 st per extra second of utterance; the final low does not change with length. Mandarin also has a wider pitch range and more F0 peaks and valleys per second than English. ([Yuan & Liberman, Speech Communication](https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/speechcommunication2015-declination.pdf)) — high
- Lab sentences: declination is "a very small pitch drop between two H tones" (≈0.25 st over three syllables) and is cancelled by boundaries or focus; downstep after L is the bigger local effect. ([Wang, Kügler & Genzel 2022](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.884102/full)) — high
- An L2-Mandarin AI-assessment study found sentential declination among the three measures most related to perceived fluency (with articulation rate and non-comma pause count). ([GWU abstract 19037](https://eall.columbian.gwu.edu/sites/g/files/zaxdzs6041/files/2026-04/19037.pdf)) — medium

### 1.9 Intonation overlaid on tones (Mandarin-specific)

- Statement vs question: the statement–question F0 difference "increases nonlinearly toward the end of the sentence"; the final syllable's F0 is the dominant cue; with initial focus questions are higher overall, with medial focus the raise starts at the focus. Classification from final F0 alone reached 80–85%; humans 89%. ([Liu, Surendran & Xu 2006](https://www.isca-archive.org/speechprosody_2006/liu06_speechprosody.pdf)) — high
- Questions are marked by "a greater range of speech fundamental frequency at the end" rather than a global lift; models fit to ≈1 st RMS. ([Yuan, Shih & Kochanski 2002](https://ora.ox.ac.uk/objects/uuid:23282776-364f-4916-8908-399c930dfd8f)) — medium (abstract)
- 吗-questions vs intonation-only questions: the extra final rise appears on a full-tone final syllable but not on a neutral-tone particle; sentence-final neutral tones show "falling F0 even in questions". Post-focus compression is weaker in questions than statements. ([Liu & Xu 2004](https://www.homepages.ucl.ac.uk/~uclyyix/Liu_Xu_ASA2004.html); [Xu 2006](https://www.homepages.ucl.ac.uk/~uclyyix/Xu_ASA2006.html)) — high
- Pedagogical consequence: an English-style terminal rise on 吗 is wrong; the question is carried by raised range on the syllables before the particle, and 吗 itself falls.
- Intonation and tone are acquired independently: advanced Korean-L1 learners were near-native on sentence-level intonation of focus sentences but poor on tones; Vietnamese-L1 learners the reverse. ([王萍等 2026, 华文教学与研究](https://jnhw.cbpt.cnki.net/portal/journal/portal/client/paper/284fb4735474d6b506eb6b5b9465369f)) — medium

### 1.10 Tone sandhi and tone-3 realisation in running speech

- Rules: T3+T3 → T2+T3 (mark unchanged); 一 → T4 before T1/T2/T3, T2 before T4; 不 → T2 before T4, otherwise T4. ([PolyU phonetics, Tone sandhi](https://www.polyu.edu.hk/bepth/introduction-to-phonetics/tones/tone-sandhi/)) — high
- 一 before a measure word: covered by the rule above (一个 yí ge because 个 is T4; 一本 yì běn). The PolyU page does not single out classifiers; the ordinal/isolated 一 stays T1. — medium
- Half-third in connected speech: natives realised T3 as a falling-only (no rise) contour in 54% of non-phrase-final and 21% of phrase-final tokens; L2 English-L1 speakers only 30% and 15%. Native T1 shortened from 320 ms in isolation to 160 ms in multisyllabic items; L2 speakers only from 380 to 246 ms. L2 monosyllabic T3 averaged 427 ms. ([Chang & Yao 2016, Heritage Language Journal](https://open.bu.edu/server/api/core/bitstreams/67024aa3-5f78-4098-80f9-30ddd282ed47/content)) — high
- Sandhi domain is the foot (Section 1.3). T3-sandhi mastery correlates with better comprehensibility and lower accentedness ratings in L2/L3/heritage learners. ([Deng 2022, UVic](https://dspace.library.uvic.ca/items/bbb73568-e539-455c-a800-d979982671aa)) — medium (abstract)

---

## 2. What English speakers typically get wrong prosodically in Mandarin

Evidence from acoustic studies of L2 Mandarin (L1 English unless marked), rater rubrics, and the PSC error taxonomy.

| Error | Evidence | Source | Confidence |
|---|---|---|---|
| Over-lengthening / failure to compress in connected speech | L2 T1 shortens only 380→246 ms vs native 320→160 ms; L2 T3 427 ms in isolation; natives shorten most, L2 least | Chang & Yao 2016 | high |
| Not reducing T3 to half-third | 30% vs 54% falling-only non-finally | Chang & Yao 2016 | high |
| English weak–strong alternating stress transferred into Mandarin | "Learners transferred English weak-versus-strong alternating stress patterns" | Yang 2011 | medium |
| English phrase-final high accent (rising end of phrases/statements) | learners transfer a high phrase accent at the end of a prosodic phrase; Viger (2007) found a final-syllable rise at utterance ends | Yang 2011; Yang 2009 proposal citing Viger | medium |
| Wrong tone targets under sentence intonation (low and rising tones most common errors regardless of underlying tone) | "errors result from L1 English utterance-level prosody being superimposed on tone production" | Yang 2011 | medium |
| Missing phrase-initial lengthening / wrong phrasing cues | intermediates show phrase-initial shortening; advanced show none; natives lengthen | Yang 2011 | medium |
| Too many boundaries, in the wrong places | low-proficiency learners produced 52% more B1 and 77% more B3 boundaries than natives; both learner groups under-mark after the subject and over-mark between verb and object at B3 (reversing native pattern) | Shi et al. 2026 **[Vietnamese L1]** | high for the data, medium for transfer to English L1 |
| Pitch range too narrow | predicted by Yang (2015) but Chang & Yao 2016 found no group effect on pitch range; not verified | Chang & Yao 2016 | low |
| Filled pauses | natives use 那个 (4.5/1000 words), 这个 (2.2), uh (2.6), mm (1.5), total 10.7/1000 words (less than English um+uh ≈ 14/1000); uh/mm are clause-initial 78–86% of the time; 那个/这个 appear before NP complements. uh/um-type fillers and self-corrections are what native raters hear as dysfluent in non-native Mandarin | Zhao & Jurafsky 2005; Benjamins CSL article | high / medium |
| "Reading" prosody in speaking tasks | PSC 命题说话 deducts for 有背稿表现 (sounds recited) and 语言不连贯，语调生硬 | PSC 大纲 | high |

Which errors hurt most (evidence):

- In a study of 20 L2 Mandarin learners (10 intermediate, 10 advanced; read passage 212 sentences + spontaneous retelling 125 sentences) rated by native listeners: comprehensibility was predicted by proficiency, task type, tone errors, prosody errors, lexical and grammatical errors and speech rate, but not by consonant/vowel errors; among linguistic features tone errors and speech rate were the strongest; for accentedness tone errors had a medium effect and phonetic (sub-phonemic) errors negligible. ([GWU conference abstract 19098](https://eall.columbian.gwu.edu/sites/g/files/zaxdzs6041/files/2026-04/19098.pdf); authors not shown on the PDF) — medium
- For L2 Mandarin AI fluency scoring (Korean L1 learners), articulation rate was the strongest predictor of perceived fluency, followed by the number of pauses not at commas and sentence declination. ([GWU abstract 19037](https://eall.columbian.gwu.edu/sites/g/files/zaxdzs6041/files/2026-04/19037.pdf)) — medium
- T3-sandhi accuracy and L1 foot structure improve comprehensibility and reduce accentedness ratings. ([Deng 2022](https://dspace.library.uvic.ca/items/bbb73568-e539-455c-a800-d979982671aa)) — medium
- **[non-Mandarin, Chinese EFL]** Pauses *inside* clauses correlated r = −0.80 with speech-contest scores while pauses at clause boundaries did not correlate at all (r = −0.17); overall speech rate r = 0.69. This is the clearest evidence that pause *placement* matters more than pause *count*; it is an English-speaking study by Chinese speakers and is included only as a methodological pointer. ([章刚 2022, 南京工程学院学报](https://xbskbnew.njit.edu.cn/njgcxyxbskb/article/pdf/20220107)) — medium
- Rater rubrics (not Mandarin-specific): ILR Level 1 "Pronunciation, stress, and intonation are generally poor"; Level 3 "Stress, intonation and pitch control may be faulty" yet the speaker "fills pauses suitably"; Level 4 "would seldom be perceived as a native". ACTFL: Intermediate-Mid shows "frequent long pauses"; Advanced uses "pause fillers, stalling devices"; Superior uses "pitch, stress, intonation" to separate main from supporting ideas. ([ILR speaking](https://govtilr.org/Skills/ILRscale2.htm); [ACTFL speaking guidelines via UCLA](https://nhlrc.ucla.edu/cwl/article/30907); [ACTFL OPI Familiarization Guide 2024](https://www.actfl.org/uploads/files/general/OPI_Familiarization_Guide_2024_FINAL.pdf)) — high for the text; **[general, not Mandarin-specific]**
- PSC rubric (the only official Mandarin rubric with prosodic error categories): 朗读短文 (30 pts, 400 syllables, 4 min) deducts 0.1 per wrong/omitted/added syllable; 语调偏误 0.5/1/2; 停连不当 0.5/1/2; 朗读不流畅（包括回读） 0.5/1/2; 超时 1. 命题说话 自然流畅程度 (5 pts): 一档 语言自然流畅 0; 二档 基本流畅，口语化较差，有背稿表现 −0.5/−1; 三档 语言不连贯，语调生硬 −2/−3. ([MPU 普通话水平测试大纲](https://www.mpu.edu.mo/cntfiles/upload/docs/activity/%E6%99%AE%E9%80%9A%E8%A9%B1%E6%B0%B4%E5%B9%B3%E6%B8%AC%E8%A9%A6%E5%A4%A7%E7%B6%B1.pdf)) — high. An older edition penalised 1 point per improper pause and 1–3 points for dialect intonation ([Tsinghua UP PSC book excerpt](https://www.tup.tsinghua.edu.cn/upload/books/yz/087064-01.doc)) — medium.

Interpretation for the app: tone accuracy in context and overall pace (articulation rate) are the two prosodic things raters react to most; pause *placement* (inside a prosodic word or between verb and object) is the third; final-rise on statements and un-reduced neutral tones/half-thirds are the clearest "foreign" markers that are cheap to detect.

---

## 3. Evidence on coaching methods

Mandarin-learner studies first; non-Mandarin studies flagged.

| Method | Study | Mandarin learners? | Design | Result | Confidence |
|---|---|---|---|---|---|
| Shadowing (authentic video vs textbook audio) | [Lu 2024, JSLP 10:1](https://benjamins.com/catalog/jslp.22033.lu) | Yes, 14 beginners | 4 weeks | both groups improved multisyllabic tone accuracy in spontaneous speech (no effect sizes); authentic material more interesting | medium |
| Learner-created pitch curves vs native curves | [Chun et al., JSLP 1:1](https://benjamins.com/catalog/jslp.1.1.04chu) | Yes, 35 learners | 9 weeks × 20–25 min | native ratings improved; some tones improved acoustically; ~2/3 found curves helpful | medium |
| Repetition with/without visual pitch feedback | [Cheng 2017, BU](https://open.bu.edu/items/abd739eb-7dd7-420d-bb61-48d7e7e8e003) | Yes, 16 L1-English | lab, single-word repetition | no improvement in either group; author blames repetition-only design | medium |
| Visual feedback, CID distance metric | [Zhou & Olson 2023, Languages](https://www.mdpi.com/2226-471X/8/3/209) | Yes, 5 L1-English | 7 weeks, 1 session per tone | mixed; only T2 improved on CID; no statistics | low |
| Shadowing for fluency | [Sakaue 2022, Purdue](https://docs.lib.purdue.edu/dissertations/AAI30506257) | **No (L2 Japanese)**, 30 intermediates | one semester | silent-pause ratio within AS-units improved in storytelling; speed/repair fluency did not | medium |
| Thought-group chunking with pitch/pause visualisation (Audacity), re-record | [Acta Psychologica 2026](https://pubmed.ncbi.nlm.nih.gov/41547276/) | **No (L2 English, pre-service teachers)**, 64 | 11 weeks | significant gains in intelligibility, comprehensibility, fluency, accentedness; largest in fluency/comprehensibility; no effect sizes in abstract | medium |
| Beat gestures / humming while imitating | [Tseng, Liu & Fan 2025](https://link.springer.com/article/10.1007/s42321-025-00208-0) | **No (L2 English by Mandarin speakers)**, 93 | 6 days | rhythm d ≈ 0.83–0.84, intonation d ≈ 1.0 vs speech-only d = 0.45 | medium |
| Repeated reading (3 readings, 3 days) | [Barnwal & Tiwary, arXiv 2006.14320](https://arxiv.org/pdf/2006.14320) | **No (L2 English, India)** | classifier study | not an outcome study of fluency gains | low |
| 4/3/2 technique, backchaining, "read with model overlaid" | — | — | no Mandarin study found | — | unverified |

Take-aways:

- The only Mandarin-specific positive evidence is for (a) shadowing of connected speech, which improved tone accuracy *in spontaneous speech* after 4 weeks, and (b) learner-driven comparison of their own pitch curve with a native one over 9 weeks. Single-word repetition with or without a pitch display did not help. Connected speech and self-comparison appear to be the active ingredients. — medium
- Chunk-level (thought-group) training with pitch-and-pause visualisation plus re-recording is the method with the best fluency/comprehensibility outcome, but the evidence is from L2 English. Its mechanism (plan a chunk, say it as one run, inspect, redo) transfers naturally to prosodic-word/phrase chunking in Mandarin. — medium **[non-Mandarin]**
- Rhythmic entrainment (tapping/gestures/humming) produced large rhythm and intonation gains in six days, again in L2 English; a Mandarin analogue would be tapping once per foot (two syllables) while shadowing. — medium **[non-Mandarin]**
- Dose: effective Mandarin studies used 4–9 weeks of weekly 20–25 minute sessions; nobody reports repetitions per item. — medium
- Fillers: teach 那个/这个/嗯 as replacements for "um" since uh/um-type fillers are what native raters flag; 那个 belongs before a noun phrase, 嗯 at clause start. ([Zhao & Jurafsky 2005](https://www-nlp.stanford.edu/pubs/zhao2005pauses.pdf); [CSL article](https://benjamins.com/catalog/csl.52.1.01yan)) — medium
- Self-study feasibility: shadowing with TTS, chunked reading with visual grouping, and A/B self-comparison against the TTS pitch/duration track are all doable offline; gesture/tap-along is feasible as a metronome-per-foot mode.

---

## 4. Measuring cadence automatically from learner audio

### 4.1 Definitions (CAF-style utterance-fluency measures)

- Articulation rate AR = N_syl / T_phonation; speech rate SR = N_syl / T_total; phonation-time ratio PTR = T_phonation / T_total; pause count per 100 syllables; mean pause duration; mean length of run MLR = N_syl / (N_pauses + 1). Silent-pause threshold in L2 fluency studies has ranged 100–1000 ms; de Jong & Bosker's threshold study (L2 Dutch) is the standard citation for 250 ms. ([de Jong & Bosker 2013](https://hrbosker.github.io/publication/dejong-bosker-2013)) — medium **[non-Mandarin]**
- Mandarin-specific thresholds: Taiwan Mandarin corpus analysis used 150/250 ms bins with >250 ms as "long" (median ≈ 375 ms); lab intonation-phrase pauses average ≈ 270 ms and exceed 300 ms in production; prosodic-phrase (B2) silences in read discourse are ≈ 50 ms and prosodic-word (B1) ≈ 0. So a 250 ms threshold cleanly separates B3/B4 breaks from B1/B2 in Mandarin reading. ([ROCLING 2025](https://aclanthology.org/anthology-files/pdf/rocling/2025.rocling-main.14.pdf); [Yang et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4096911); [Wang, Xu & Zhang 2023](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9895962/)) — high
- Rhythm: nPVI_S = 100 × mean(|d_k − d_{k+1}| / ((d_k + d_{k+1})/2)) over successive syllable durations; native read Mandarin ≈ 45 (English ≈ 70). ([Mok & Dellwo 2008](https://www.cuhk.edu.hk/lin/people/peggy/Mok&Dellwo_SP2008.pdf)) — high
- Pitch: convert F0 to semitones (12·log2(F0/ref)); pitch span = 95th − 5th percentile of voiced frames; declination = least-squares slope of F0(st) over time for the utterance (native broadcast −3.9 st/s at 2 s to −1.9 st/s at 4 s); pitch reset at a B3 boundary ≈ 4.5 st. ([Yuan & Liberman](https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/speechcommunication2015-declination.pdf); [Yang et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4096911)) — high
- Stress/prominence: weight duration > pitch > spectral tilt > RMS energy, in that order, when deciding whether a syllable is "heavy". ([Zhong et al. 2001](https://journal.psych.ac.cn/xlxb/CN/Y2001/V33/I6/2)) — high

### 4.2 Commercial scorers (what they expose for Mandarin)

| Service | Mandarin support | Prosody/fluency outputs | Timing | Notes | Source | Confidence |
|---|---|---|---|---|---|---|
| Azure Pronunciation Assessment | zh-CN pronunciation assessment yes; **prosody score documented as en-US only** in the pages I could open | FluencyScore = match to native "silent breaks between words"; ProsodyScore = "stress, intonation, speaking speed, and rhythm"; error types UnexpectedBreak / MissingBreak (confidence threshold suggested 0.75) and Monotone | word/syllable/phoneme Offset + Duration in 100-ns units | score "only represents the similarity distance to the native speakers" in training data; no published agreement figures | [how-to](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment); [transparency note](https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/pronunciation-assessment/transparency-note-pronunciation-assessment); [Ignite 2023 post](https://techcommunity.microsoft.com/t5/ai-azure-ai-services-blog/speech-service-ignite-update-new-enhancement-features-for/ba-p/3978093) | high for definitions; low for current zh-CN prosody status (language-support table not retrievable) |
| iFLYTEK ISE (cn) | yes: read_syllable / read_word / read_sentence / read_chapter | phone_score, tone_score, fluency_score, integrity_score, total_score (+ accuracy_score, emotion_score in general mode) | beg_pos / end_pos / time_len on sentence, word, syllable, phone nodes | dp_message flags omission, insertion, read-back (回读), replacement; mono_tone per phone; no scale documented | [ISE API](https://global.xfyun.cn/doc/voiceservice/ise/API.html) | high |
| Tencent SOE (口语评测, zh) | yes | PronAccuracy 0–100, PronFluency 0–1 (linking, pauses, intonation, rhythm), PronCompletion 0–1, SuggestedScore = accuracy × completion × (2 − completion) | per-word MemBeginTime/MemEndTime (ms), per-phone times | per-word Tone object (RefTone / HypothesisTone) but no tone score | [Tencent docs](https://cloud.tencent.com/document/product/1774/107384) | high |
| SpeechSuper | Chinese listed; scripted API reports pronunciation, fluency, completeness, rhythm/speed | Mandarin-specific core names and tone output not shown on the public samples page | — | — | [GitHub samples](https://github.com/speechsuper/SpeechSuper-API-Samples) | low |
| Speechace | not verified for Mandarin | — | — | — | — | unverified |

None of these are usable offline; they are listed as reference designs for score composition (accuracy × completeness, fluency from pause pattern, separate tone score).

### 4.3 What is feasible in JavaScript/WebAudio inside the WebView

| Measure | Method | Feasibility | Reliability | Notes |
|---|---|---|---|---|
| Phonation time, pause count/durations, PTR, MLR | Energy VAD (RMS over 10–20 ms frames, adaptive noise floor) or Silero VAD in the browser (`@ricky0123/vad-web`, ONNX Runtime Web, 16 kHz, onSpeechStart/End); threshold pauses ≥250 ms | high | good in quiet rooms; energy VAD breaks on breath noise and on voiceless fricatives; Silero is robust but needs ~2 MB of assets bundled locally for offline use | [vad repo](https://github.com/ricky0123/vad) — medium |
| Syllable count in read mode | known from target text (count Hanzi, drop punctuation) | high | exact | — |
| Syllable count in free speech | count Hanzi in recognizer transcript | high | good (CER of on-device zh-CN ASR is the limit) | Android 16 ships an on-device zh-CN model; earlier versions fall back to cloud ([xckevin blog](https://xckevin.github.io/en/blog/android-on-device-speech-recognition/)) — medium |
| Word timestamps from the recognizer | Android 13+: `RecognizerIntent.EXTRA_REQUEST_WORD_TIMING` → `SpeechRecognizer.RECOGNITION_PARTS` → `RecognitionPart.getTimestampMillis()` (start offsets per word) and confidence; ML Kit GenAI Speech Recognition (alpha) gives `wordTimings` with `timestampMs` for streaming, supports cmn-Hans-CN | medium | depends on the installed recognizer honouring the extra; only start times, no end times | [AOSP commit](https://gitlab.e.foundation/e/os/android_frameworks_base/-/commit/9a2c49955f85997b17feef70607d347f26ec7a73); [API 34 diff](https://developer.android.com/sdk/api_diff/34/changes/android.speech.RecognizerIntent); [ML Kit GenAI ASR](https://developers.google.com/ml-kit/genai/speech-recognition/android) — high for existence, low for availability on a given device |
| Syllable segmentation in read mode | energy-envelope peak picking (syllable nuclei) constrained to the known syllable count; align to TTS syllable durations with DTW | medium | moderate; fails on neutral-tone merges and creaky T3; use for duration bars and nPVI only, not for grading individual syllables | — |
| F0 track | `pitchy` (McLeod Pitch Method; `findPitch` → Hz + clarity 0–1) on 2048-sample frames at 44.1/48 kHz, ~10–20 ms hop; drop frames with clarity < ~0.9 (threshold not recommended by the library; tune) | high | MPM is reliable on modal voice; creaky T3 (75–84% of L tones) and low male F0 produce octave errors; median-filter and limit to 60–500 Hz | [pitchy](https://github.com/ianprime0509/pitchy) — medium |
| Pitch span, declination slope, pitch reset after a pause | from the F0 track in semitones | high | good at utterance level | — |
| Per-syllable tone contour vs TTS | DTW on time-normalised st contours per syllable after segmentation | medium | moderate; TTS contours are themselves idealised | — |
| Energy-based stress | RMS per syllable | high | weak as a Mandarin stress cue (ranked 4th); combine with duration | — |
| Neutral-tone ratio | duration(neutral syllable)/duration(preceding), needs segmentation; target ≈ 0.5–0.6 | medium | moderate | — |
| Rhythm (nPVI_S) | successive syllable durations | medium | needs ≥ 8 syllables; compare with the TTS rendering of the same sentence rather than with the literature value | — |

Reliability caveat: no published validation of any of these measures against human ratings of L2 *Mandarin* fluency exists in my sources except the Korean-learner corpus study (articulation rate, non-comma pauses, declination). Treat thresholds as provisional and tune on your own users.

---

## 5. Feedback design

- Show pauses on the text, not only on a waveform. The PSC categories give learner-facing language that native raters actually use: 停连不当 (pause in the wrong place / failed to pause), 语调偏误 (intonation deviation), 回读 (going back and re-reading), 语速 (pace). ([MPU PSC 大纲](https://www.mpu.edu.mo/cntfiles/upload/docs/activity/%E6%99%AE%E9%80%9A%E8%A9%B1%E6%B0%B4%E5%B9%B3%E6%B8%AC%E8%A9%A6%E5%A4%A7%E7%B6%B1.pdf)) — high
- Visual pitch curves help when the learner compares their own curve with a native one on connected speech, and about two-thirds of learners like them; a pitch display bolted onto single-word repetition did nothing. So pair any pitch display with a model track and with a re-record button. ([Chun et al.](https://benjamins.com/catalog/jslp.1.1.04chu); [Cheng 2017](https://open.bu.edu/items/abd739eb-7dd7-420d-bb61-48d7e7e8e003)) — medium
- Chunk-level feedback (pitch + pause view of each thought group, then re-record) improved fluency and comprehensibility most and raised metacognitive awareness; learners under-estimated their own accentedness, which argues for showing the model side-by-side rather than a bare score. ([Acta Psychologica 2026](https://pubmed.ncbi.nlm.nih.gov/41547276/)) — medium **[non-Mandarin]**
- Azure's prosody feedback is a good template for wording: three error types only (unexpected break, missing break at punctuation, monotone), each shown on the word, with a confidence threshold so that only confident errors are flagged. ([Azure how-to](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment)) — high
- Priority order supported by the evidence: (1) tone accuracy in context and pace (articulation rate) are the strongest predictors of comprehensibility/fluency ratings; (2) pause placement (inside prosodic words, between verb and object) is the next; (3) final rise on statements and un-reduced neutral tones are highly diagnostic of foreignness but less costly for comprehension. Coach chunking/pausing before pushing pace: pushing pace first increases wrong-place pauses and read-back. ([GWU 19098](https://eall.columbian.gwu.edu/sites/g/files/zaxdzs6041/files/2026-04/19098.pdf); [GWU 19037](https://eall.columbian.gwu.edu/sites/g/files/zaxdzs6041/files/2026-04/19037.pdf); [Shi et al. 2026](https://arxiv.org/pdf/2602.23071)) — medium
- Wording that works (examples, modelled on PSC categories and the 2+2 foot):
  - "You paused 6 times in this 9-character sentence. A native reader pauses once, after 以后. Try it as 吃完饭以后 ‖ 我们去散步."
  - "Pause after the subject (我妈妈 ‖ 每天…), not between the verb and its object (去 | 散步)."
  - "了 at the end is half as long as 走; yours was the same length."
  - "Statements end low. Your last syllable rose by 4 semitones."
  - "Pace 2.8 syllables/second. The model is 4.6. Target this week: 3.2."
- Scoring without discouraging: report one headline number per session (e.g., pace as % of model), show at most two flagged items per sentence, never flag an item that the model TTS itself does not do, and pick thresholds per ILR level (next section) so that a 1+ learner is compared with 1+ expectations, not with the TTS.

---

## 6. Recommendations for HSK Reader

### 6a. Metrics per sentence (formulas, and provisional thresholds by ILR level)

Inputs: target text (Hanzi, pinyin, tones), TTS rendering of the same sentence (durations and F0 by syllable; obtainable by running the same VAD/pitch code on the TTS output once and caching), learner audio (WebAudio, 16 kHz mono is enough), recognizer transcript, optional word timestamps.

Compute:

1. Pause set P = silences ≥ 250 ms (energy or Silero VAD); also record silences 80–250 ms as "micro-breaks".
2. T_total (first speech onset to last offset), T_phon = T_total − Σ pauses.
3. N_syl = Hanzi count of target (read mode) or of transcript (free mode).
4. AR = N_syl / T_phon; SR = N_syl / T_total; PTR = T_phon / T_total; MLR = N_syl / (|P| + 1).
5. Pace ratio = AR_learner / AR_TTS (TTS at 1.0× speed).
6. Pause placement: for each pause, locate the text position (word timestamps if available; otherwise by cumulative-duration alignment of VAD runs to TTS syllable durations with DTW). Classify: allowed (sentence-internal B3 site predicted by the chunker in 6b, or punctuation), tolerated (B2 site), wrong (inside a prosodic word, or between verb and object). Wrong-pause share = wrong / |P|.
7. Read-back detection: transcript contains a repeated run of ≥2 characters that appears once in the target.
8. F0 track in st (pitchy, clarity-gated, median-filtered). Pitch span = p95 − p5. Declination slope = linear fit over the utterance (expect negative; compare with TTS slope). Final-syllable movement = mean F0 of last 100 ms minus mean of preceding 200 ms (statement should be ≤ 0 st unless the final tone is T2 or the sentence is a question without 吗).
9. Neutral-tone ratio for each marked neutral-tone syllable (from the target pinyin): duration / preceding syllable duration (target 0.45–0.65).
10. Rhythm: nPVI_S of learner vs TTS; duration-DTW distance between learner and TTS syllable-duration vectors (normalised by sentence length).

Provisional thresholds (proposed by me from the native norms above and the L2 data; **not validated** — calibrate on real users):

| ILR speaking | AR (syl/s) | Pace ratio vs TTS 1.0× | Pauses ≥250 ms per 10 syllables (read) | Wrong-pause share | MLR (syl) | Final-rise on statements |
|---|---|---|---|---|---|---|
| 0+ / 1 | ≥ 2.0 | ≥ 0.40 | ≤ 4 | — (don't score yet) | ≥ 3 | flag only |
| 1+ | ≥ 2.5 | ≥ 0.50 | ≤ 3 | ≤ 50% | ≥ 4 | flag |
| 2 | ≥ 3.0 | ≥ 0.60 | ≤ 2 | ≤ 35% | ≥ 6 | penalise |
| 2+ | ≥ 3.5 | ≥ 0.70 | ≤ 1.5 | ≤ 25% | ≥ 8 | penalise |
| 3 | ≥ 4.0 | ≥ 0.80 | ≤ 1 | ≤ 15% | ≥ 10 | penalise |
| native reference | 5.0–6.0 | 1.0 | ≈ 0.5–1 (only B3/B4) | ≈ 0 | 10–15 | none |

Rationale anchors: native AR 5.2–6.0 syl/s read, 5.5 spontaneous (Section 1.1); native read B3 silences ≈ 400 ms and B2 ≈ 50 ms (Section 1.4); low-proficiency learners produce ~50–80% more boundaries than natives (Section 2); ILR 2+ "high degree of fluency", 3 "fills pauses suitably" (Section 2). — low (proposal)

Pitch targets are relative, not absolute: pitch span ≥ 70% of the TTS span (Mandarin has a wider range than English, so narrowing is the expected L1 effect); declination sign negative in ≥ 80% of statements (natives 90.7%); no positive final movement on statements. — low (proposal built on high-confidence native data)

### 6b. "Chunked reading" and "shadowing" modes

Automatic prosodic grouping from a tokenised sentence (rules usable in JS; order matters):

1. Hard boundaries (B4/B3): sentence punctuation 。！？；and commas 、，(comma = B3 site; 、= B2).
2. B3 candidates inside a clause: after a sentence-initial topic/subject NP (natives over-mark SBV at B3); after a clause-level connective or adverbial (然后、但是、因为…、如果…的话、以后/的时候 at the end of a fronted time clause); after a long 的-modifier before its head (「的」后面宜稍作停顿); around vocatives and parentheticals.
3. Never place a boundary between a verb and its object (natives under-mark VOB at B3), between a preposition and its object, inside a numeral–classifier–noun group (一个/三本书), between 不/没 and the verb, or before a sentence-final particle (了/吗/呢/吧 attach to the preceding foot).
4. Within each phrase, build feet left-to-right in twos; absorb a leftover monosyllable into the preceding foot (2+1 super-foot) unless it is a sentence-final particle or a monosyllabic verb that should take the next syllables (1+2). Keep neutral-tone syllables attached to the preceding full syllable. Prefer 2+2 over 1+3 and 3+1 (85% of four-syllable groups are 2+2).
5. Mark T3 sandhi inside feet (T3+T3 → T2+T3) and 一/不 changes from the tone of the following syllable; mark non-final T3 as half-third.

Chunked-reading mode: show the sentence with foot brackets and phrase separators (｜ for B2, ‖ for B3), underline the stressed word per grammar rules (predicate verb/adjective; noun object; 得-complement; descriptive modifier closest to the head), grey-out neutral tones. Play the TTS one phrase at a time at 0.8×, then the whole sentence at 1.0×. Learner records each phrase as one run; the app counts pauses ≥ 250 ms inside the phrase (should be 0) and the phrase's AR vs TTS. Then the whole sentence; score wrong-pause share and pace ratio.

Shadowing mode: play TTS with a 300–500 ms lag track; learner speaks over it; record only the learner (echo cancellation on the mic track, or headphones required). Progress ladder: 0.7× → 0.85× → 1.0× TTS speed, each step unlocked when pace ratio ≥ 0.85 of that speed and wrong-pause share ≤ threshold for two consecutive attempts. After each attempt show the learner's and the TTS's syllable-duration bars and the two F0 curves (st, aligned by DTW) with pauses marked on the text. Evidence: 4-week shadowing of connected material improved tones in spontaneous speech; self-curve vs native-curve comparison over 9 weeks improved tones; single-word repetition did not (Section 3).

### 6c. Five exercises, in priority order

1. **Chunk-and-pause reading** (Section 6b): the learner marks or confirms the ‖ boundaries, then reads each chunk as one run. Metric: wrong-pause share and pauses-per-10-syllables. Reason: pause placement is the most diagnostic cheap measure and beginners over-segment by 50–80%.
2. **Two-by-two tapping (两个两个地说)**: metronome at one beat per foot (start 100–120 beats/min ≈ 3.3–4 syl/s, rise to 150 ≈ 5 syl/s); learner reads a sentence tapping once per foot, 2+1 groups squeezed into one beat. Metric: nPVI_S vs TTS and pace ratio. Reason: trains syllable-timing and compression; gesture/tap entrainment produced the largest rhythm gains in the (non-Mandarin) literature.
3. **Neutral tone and half-third squeeze**: minimal sets (东西 dōngxi vs 东西 dōngxī; 我想你/你好/老虎 with half-third before T1/T2/T4), target neutral ratio 0.5 and no dip-rise on non-final T3. Metric: neutral-tone duration ratio; T3 contour shape (falling-only vs dipping). Reason: un-reduced neutral tones and full dipping T3 are the clearest acoustic markers of L1-English Mandarin (30% vs 54% half-third).
4. **Statement ending and 吗 question**: pairs 他来了。/ 他来了吗？/ 他来？(rise without 吗). Metric: final-syllable movement ≤ 0 st on statements and on 吗; raised range on the syllable(s) before 吗; rise only on the particle-less question. Reason: English phrase-final high accent transfer.
5. **Shadow-then-speak (OPI drill)**: shadow a 2–3 sentence answer to an OPI-style prompt at 0.85×, then answer freely without the model; compare AR, MLR and filler type (那个/嗯 vs "um", detected from the transcript or a short custom keyword spotter). Reason: ILR 3 "fills pauses suitably"; PSC penalises 背稿 recitation, so the free version is scored on pace and pause placement, not on matching the model.

### 6d. What to show in the OPI summary

- Pace: AR in syl/s and as % of the TTS model, with the ILR band it falls in (table 6a).
- Pausing: pauses per 10 syllables, mean pause duration, MLR, and the share of pauses at non-boundary positions (the single most interpretable number); list the three worst sentences with the pause drawn on the text.
- Fillers: count of 那个/这个/嗯 vs English-type "um/uh" per minute (natives ≈ 10 fillers per 1,000 words, mostly 那个/这个 before noun phrases).
- Read-backs (回读) count in read tasks.
- Pitch: span relative to the model, share of statements with falling final movement, declination present (yes/no per utterance).
- Tone-in-context: neutral-tone ratio and half-third rate, as percentages of opportunities.
- One sentence of PSC-style wording: e.g., 停连基本得当，语速偏慢，句末语调偏升 ("pausing mostly right, pace slow, ends of statements rise").

### 6e. What could not be verified

- Any peer-reviewed characters-per-minute norm for conversational or read Putonghua (the cpm figures above are derived).
- Grabe & Low (2002) vocalic nPVI values for Mandarin (PDF blocked).
- Wikipedia "Speech tempo" page (blocked; not needed).
- Whether Azure's prosody score now supports zh-CN (language-support table could not be retrieved; the how-to page says en-US only).
- Speechace Mandarin support; SpeechSuper's Mandarin tone/fluency fields.
- A published speech-rate-by-level table for L2 Mandarin (ILR or HSK); the ILR thresholds in 6a are proposals.
- Any Mandarin study of 4/3/2 repeated speaking, backchaining, or metronome pacing; the chunk-training and gesture evidence is from L2 English.
- Neutral-tone frequency (% of syllables) in conversational Putonghua.
- Yang (2016) book chapters on temporal cues in L1/L2 Mandarin discourse (paywalled; only the dissertation abstract and the book description were accessible).
- The authors of the two GWU conference abstracts (19098, 19037) are not printed on the PDFs.
- Whether the installed Android recognizer on target devices honours EXTRA_REQUEST_WORD_TIMING for zh-CN.

---

## Sources

Mandarin phonetics and prosody
- Burchfield & Bradlow 2014, Syllabic reduction in Mandarin and English speech, JASA EL — https://pmc.ncbi.nlm.nih.gov/articles/PMC4032433
- Wang, Xu & Zhang 2023, Functional timing or rhythmical timing, or both?, Frontiers in Psychology — https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9895962/ (also https://www.frontiersin.org/articles/10.3389/fpsyg.2022.869049)
- Mok & Dellwo 2008, Comparing native and non-native speech rhythm, Speech Prosody — https://www.cuhk.edu.hk/lin/people/peggy/Mok&Dellwo_SP2008.pdf ; poster https://www.cuhk.edu.hk/lin/people/peggy/UCL_Rhythm_poster.pdf
- Mok, Fung & Li 2014, Prosody of broadcast news in Hong Kong Cantonese, Speech Prosody — https://www.cuhk.edu.hk/lin/people/peggy/MokFungLi_SP2014.pdf
- Language Log on Coupé et al. 2019 / Pellegrino et al. 2011 — https://languagelog.ldc.upenn.edu/nll/?p=44386
- 邓丹、石锋、吕士楠 2007, 普通话四音节韵律词的时长分析, 当代语言学 — https://fh.pku.edu.cn/docs/2019-03/20190309230417672209.pdf
- 李筱 2025, 2+1式三音节组合中字轻读现象实验研究, EX ORIENTE 29 — https://ir.library.osaka-u.ac.jp/repo/ouka/all/101027/eo_29_099.pdf
- 杨顺安, 普通话轻声音节的规则合成, 应用声学 — https://www.sciengine.com/doi/pdfView/2178D61CB3F240378A5BC96599FB1A7B
- 仲晓波、王蓓、杨玉芳、吕士楠 2001, 普通话韵律词重音知觉, 心理学报 — https://journal.psych.ac.cn/xlxb/CN/Y2001/V33/I6/2
- Yang, Shen, Li & Yang 2014, How listeners weight acoustic cues to intonational phrase boundaries, PLoS ONE — https://pmc.ncbi.nlm.nih.gov/articles/PMC4096911
- Chen 2020, The acoustic cues at prosodic boundaries in Mandarin, UW thesis — https://digital.lib.washington.edu/researchworks/items/366f726a-0020-471c-8f52-869a8b9c94f3
- Wan, Lai & Yu 2025, Quantitative analysis of pause duration in Taiwan Mandarin, ROCLING — https://aclanthology.org/anthology-files/pdf/rocling/2025.rocling-main.14.pdf
- 冯胜利, 韻律語法近年來的幾個重要發展 — https://linguistics.fah.um.edu.mo/wp-content/uploads/2023/06/unnamed-file-1.pdf ; lecture notes 2020 — https://www.cuhk.edu.hk/ics/clrc/institute/2020/notes/1_feng.pdf
- Xu, Xu & Sun 2004, On the temporal domain of focus, Speech Prosody — https://www.isca-archive.org/speechprosody_2004/xu04_speechprosody.pdf
- Wang, Kügler & Genzel 2022, Focus, phrasing, downstep and post-low-bouncing in Mandarin, Frontiers in Psychology — https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.884102/full
- Yuan & Liberman, F0 declination in English and Mandarin broadcast news speech, Speech Communication — https://www.ldc.upenn.edu/sites/www.ldc.upenn.edu/files/speechcommunication2015-declination.pdf
- Liu, Surendran & Xu 2006, Classification of statement and question intonations in Mandarin, Speech Prosody — https://www.isca-archive.org/speechprosody_2006/liu06_speechprosody.pdf
- Liu & Xu 2004, Asking questions with focus, JASA abstract — https://www.homepages.ucl.ac.uk/~uclyyix/Liu_Xu_ASA2004.html
- Xu 2006, Realizing question intonation in Mandarin with neutral tone, JASA abstract — https://www.homepages.ucl.ac.uk/~uclyyix/Xu_ASA2006.html
- Yuan, Shih & Kochanski 2002, Comparison of declarative and interrogative intonation in Chinese — https://ora.ox.ac.uk/objects/uuid:23282776-364f-4916-8908-399c930dfd8f
- PolyU Introduction to Phonetics, Tone sandhi — https://www.polyu.edu.hk/bepth/introduction-to-phonetics/tones/tone-sandhi/
- Lu, Li & Baayen 2026, Neutral tone as a lexical tone (arXiv) — https://arxiv.org/abs/2606.26360
- Zhao & Jurafsky 2005, A preliminary study of Mandarin filled pauses — https://www-nlp.stanford.edu/pubs/zhao2005pauses.pdf

Pedagogy and rubrics (Chinese)
- 澳門理工 普通話水平測試大綱 (scoring rules) — https://www.mpu.edu.mo/cntfiles/upload/docs/activity/%E6%99%AE%E9%80%9A%E8%A9%B1%E6%B0%B4%E5%B9%B3%E6%B8%AC%E8%A9%A6%E5%A4%A7%E7%B6%B1.pdf
- 教育部令第51号 普通话水平测试管理规定 — https://www.gov.cn/gongbao/content/2022/content_5678079.htm
- 上海师范大学 PSC 机测注意事项 — https://jwc.shnu.edu.cn/_upload/article/files/4e/31/b4a0420c4f22ba781ab7b03270a7/66d822c6-3e8d-4aca-8086-44a4fe1c4799.pdf
- 清华大学出版社 PSC 教材节选 (older deduction scheme) — https://www.tup.tsinghua.edu.cn/upload/books/yz/087064-01.doc
- 清华大学出版社 广播 停连/重音/节奏 教材节选 — https://www.tup.tsinghua.edu.cn/upload/books/yz/106963-01.pdf
- 香港教育局 語音節律與語法的關係 (停頓/重音 rules) — https://edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/resources/primary/pth/jisi2_19.PDF
- 香港理工大學 PPTPS 考試簡介 — https://www.polyu.edu.hk/clc/docdrive/PPTPS/ES_PRI_20251031.pdf
- 香港教育大學 教師語文能力評核（普通話）練習 — https://www.eduhk.hk/cle2/pthtraining/pdf/textbook.pdf
- 中国教育在线 普通话 栏目 — https://www.eol.cn/kaoshi/gwy/pth/

L2 Mandarin prosody and fluency
- Yang 2011, The acquisition of Mandarin prosody by American learners of CFL, OSU dissertation (abstract) — https://linguistlist.org/issues/22/1038 ; 2009 proposal — https://clta-us.org/wp-content/uploads/2010/01/2009jiede_yangchunsheng.pdf
- Yang 2016, The Acquisition of L2 Mandarin Prosody, Benjamins — https://www.degruyterbrill.com/document/doi/10.1075/bpa.1/html ; announcement https://linguistlist.org/issues/27/1194/ ; ch. 7 https://lwc1.benjamins.com/catalog/bpa.1.c7
- Chang & Yao 2016, Toward an understanding of heritage prosody, Heritage Language Journal — https://open.bu.edu/server/api/core/bitstreams/67024aa3-5f78-4098-80f9-30ddd282ed47/content
- Shi, Yang, Lu & Zhang 2026, Quantity convergence, quality divergence (L2 Mandarin prosody, arXiv) — https://arxiv.org/pdf/2602.23071
- 王萍等 2026, 汉语强调焦点句语句重音的韵律习得研究, 华文教学与研究 — https://jnhw.cbpt.cnki.net/portal/journal/portal/client/paper/284fb4735474d6b506eb6b5b9465369f
- Deng 2022, L2, L3 and heritage acquisition of Chinese T3 sandhi, UVic — https://dspace.library.uvic.ca/items/bbb73568-e539-455c-a800-d979982671aa
- GWU conference abstract, comprehensibility/accentedness predictors in L2 Mandarin — https://eall.columbian.gwu.edu/sites/g/files/zaxdzs6041/files/2026-04/19098.pdf
- GWU conference abstract, prosodic fluency measures for AI assessment of L2 Mandarin — https://eall.columbian.gwu.edu/sites/g/files/zaxdzs6041/files/2026-04/19037.pdf
- Prosodic features, self-monitoring, and dysfluency in native and non-native Mandarin speech, Benjamins — https://benjamins.com/catalog/csl.52.1.01yan
- 高雨茹 2024, 中文二语学习者与母语者的线上与线下口语表现差异, EdUHK thesis — https://www.lib.eduhk.hk/pure-data/pub/202404012.pdf

Training studies
- Lu 2024, Shadowing textbook and authentic materials, JSLP — https://benjamins.com/catalog/jslp.22033.lu
- Chun et al., Acquisition of L2 Mandarin tones with learner-created tone visualizations, JSLP — https://benjamins.com/catalog/jslp.1.1.04chu
- Cheng 2017, Can visual feedback improve English speakers' Mandarin tone production?, BU — https://open.bu.edu/items/abd739eb-7dd7-420d-bb61-48d7e7e8e003
- Zhou & Olson 2023, Quantitative methods for analyzing L2 lexical tone production, Languages — https://www.mdpi.com/2226-471X/8/3/209
- Sakaue 2022, Autonomous shadowing and oral fluency (L2 Japanese), Purdue — https://docs.lib.purdue.edu/dissertations/AAI30506257
- Acta Psychologica 2026, Technology-assisted consciousness-raising for L2 prosody (thought-group chunking; L2 English) — https://pubmed.ncbi.nlm.nih.gov/41547276/
- Tseng, Liu & Fan 2025, Gesture to learn, hum to speak (L2 English) — https://link.springer.com/article/10.1007/s42321-025-00208-0
- Barnwal & Tiwary, Repeated reading and oral fluency for CALL (L2 English, arXiv) — https://arxiv.org/pdf/2006.14320
- 章刚 2022, 停顿和时间性指标与英语演讲成绩相关性对比研究 (EFL) — https://xbskbnew.njit.edu.cn/njgcxyxbskb/article/pdf/20220107
- Handley, Andringa & Wang 2024, L2 oral fluency and L1 transfer (L1 Mandarin baseline), JESLA — https://eprints.whiterose.ac.uk/212893/1/6654766781f09.pdf
- de Jong & Bosker 2013, Choosing a threshold for silent pauses — https://hrbosker.github.io/publication/dejong-bosker-2013

Rater guidance
- ILR Skill Level Descriptions, Speaking — https://govtilr.org/Skills/ILRscale2.htm
- ACTFL speaking guidelines (via UCLA NHLRC) — https://nhlrc.ucla.edu/cwl/article/30907
- ACTFL OPI Familiarization Guide 2024 — https://www.actfl.org/uploads/files/general/OPI_Familiarization_Guide_2024_FINAL.pdf

Tools and platforms
- Azure Pronunciation Assessment how-to — https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment
- Azure Pronunciation Assessment transparency note — https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/pronunciation-assessment/transparency-note-pronunciation-assessment
- Azure Ignite 2023 prosody update — https://techcommunity.microsoft.com/t5/ai-azure-ai-services-blog/speech-service-ignite-update-new-enhancement-features-for/ba-p/3978093
- iFLYTEK ISE API — https://global.xfyun.cn/doc/voiceservice/ise/API.html
- Tencent 口语评测 — https://cloud.tencent.com/document/product/1774/107384
- SpeechSuper API samples — https://github.com/speechsuper/SpeechSuper-API-Samples
- pitchy (McLeod Pitch Method in JS) — https://github.com/ianprime0509/pitchy
- ricky0123/vad (Silero VAD in the browser) — https://github.com/ricky0123/vad
- Android RecognitionPart / EXTRA_REQUEST_WORD_TIMING (AOSP commit) — https://gitlab.e.foundation/e/os/android_frameworks_base/-/commit/9a2c49955f85997b17feef70607d347f26ec7a73 ; API 34 diff — https://developer.android.com/sdk/api_diff/34/changes/android.speech.RecognizerIntent
- ML Kit GenAI Speech Recognition (on-device, word timings, cmn-Hans-CN) — https://developers.google.com/ml-kit/genai/speech-recognition/android
- Android on-device ASR overview (Android 16 zh-CN model) — https://xckevin.github.io/en/blog/android-on-device-speech-recognition/

Blocked or not retrievable
- https://scispace.com/pdf/durational-variability-in-speech-and-the-rhythm-class-4gywqh1cug.pdf (Grabe & Low 2002)
- https://en.wikipedia.org/wiki/Speech_tempo
- https://pmc.ncbi.nlm.nih.gov/articles/PMC12468771 (captcha)
- https://jac.ac.cn/... (声学学报 pages; captcha)
- https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support (pronunciation-assessment tab not in fetched text)
