# Coaching adult English-speaking learners on Mandarin tones, diction and pronunciation: from diagnosed error to correction

Research report for HSK Reader (single-file HTML app in an Android WebView; existing features: read-aloud grading from recognizer transcript, per-word pronunciation ledger, tone minimal-pair drills (hear-and-pick / say-and-check), OPI-style free speaking, TTS with speed control). Compiled 2026-11-28.

Scope: this report covers the PEDAGOGY (what to teach, in what order, which exercises, what feedback wording) once an error has been identified. It deliberately does not repeat the sibling reports:

- `/home/claude/research/diagnosis.md` covers HOW to detect which tone/sound was wrong (pitch tracking, on-device phone models, APIs) and includes a short "signal → correction" table (§4.2) and a feedback-form evidence list (§4.1: Wang 2003 perception→production transfer; Godfroid 2017 contour vs number vs colour; Chun 2015 learner-made pitch curves; Cheng 2017 null result for repetition-only; PTeacher medium exaggeration; Silpachai 2024 "66%-accurate feedback is good enough"). Those findings are referenced here by name, not re-derived.
- `/home/claude/research/cadence.md` covers rhythm, pace, pausing, neutral-tone reduction in running speech, shadowing/chunking evidence (§3) and sentence-level prosody coaching (§5–6).

Confidence ratings: **high** = stated in a primary source I opened; **medium** = secondary source, abstract only, or partially verifiable; **low** = my inference or standard pedagogy that I could not source to a study.

Status: complete first pass (all sections written); see "What I could not verify" near the end.

## 1. What works for adult L1-English tone acquisition (evidence)

### 1.1 Perceptual training (HVPT): dose and outcomes

- **The reference HVPT study** (Wang, Spence, Jongman & Sereno 1999): 8 sessions × ~40 min over two weeks, 180 training words (45/tone) from 4 talkers, 2AFC/4AFC identification with immediate feedback (a voice names the correct tone and the talker repeats it). Trainees rose 69% → 90% identification (+21 points; controls 67% → 70%), generalised to a new talker and new words (94%), and kept 87% six months later. Per-tone gains: T1 +15, T2 +22, T3 +18, T4 +25. T2/T3 stayed the most confusable pair after training; T1/T4 improved least. https://core.ac.uk/download/213404727.pdf — **high**
- **Perception training transfers to production** (Wang, Jongman & Sereno 2003, same paradigm): native-judged production 57% → 75% on trained words, 55% → 68% on new words; T3 production remained worst. Already summarised in diagnosis.md §4.1. https://core.ac.uk/download/213404728.pdf — **high**
- **Dose in an app context**: a 2-hour adaptive perception-only program (6 pair modules ordered T1-T2 → T1-T4 → T2-T4 → T1-T3 → T3-T4 → T2-T3; 7 levels each; 90% quiz gate; exaggerated infant-directed-speech models faded to natural speech; 4 talkers added progressively) gave +19 points identification and +36 points discrimination vs +11/+18 for 2 hours of self-selected textbook/video study; T3 was hardest to identify and T2 hardest to discriminate. n = 10, so treat as a design template, not as evidence. https://arxiv.org/pdf/2309.13513 — **low** (n = 10; the author notes text/table inconsistencies)
- **Talker variability is not a free win**: single-talker training was as good as or better than four-talker training in a 60-person study (summarised in diagnosis.md §4.1, https://pmc.ncbi.nlm.nih.gov/articles/PMC6690337). Perrachione et al. (2011) found high variability helps high-aptitude learners and hurts low-aptitude ones. Practical reading: start with one clear voice; add voices only once the learner is above ~80% on that contrast. — **medium** (second source not re-opened)

### 1.2 Perception vs production practice: skill specificity, not strict ordering

- Li & DeKeyser (2017): 38 English speakers, one day of declarative instruction then 3 practice sessions of either perception or production practice; performance was far worse when tested on the *reverse* skill (error rates and RTs), which the authors read as strong support for skill specificity. Musical tonal ability correlated with both. https://www.cambridge.org/core/product/identifier/S0272263116000358/type/journal_article — **high** (abstract-level)
- Combined with Wang 2003 (perception training does transfer to production, but only partially: +18 on trained words, T3 still 46%), the defensible position for the app is: **perception first for a new contrast (cheap, fast, builds the category), but production practice must follow within the same session** because the production skill is not acquired for free. — **medium** (inference from the two studies)
- Disyllabic training beats monosyllabic training for disyllabic targets: in Yingjie Li's 2016 HVPT dissertation (L2 learners, 3 sessions), the disyllable-trained group gained +8 overall and +10 on disyllabic test items (p = .048) while the monosyllable-trained group gained +4 and +2 (n.s.); first-syllable accuracy was only 53% vs 70% for the second syllable; T3 in first position was identified only 24% of the time and was mostly heard as T4 (51–60% confusion), which the author ties to the half-third sandhi form. https://kuscholarworks.ku.edu/server/api/core/bitstreams/549a93fe-9be2-4851-8176-be57f3b78071/content — **high**

### 1.3 Explicit instruction, corrective feedback type

- Bryfonski & Ma (2020): 41 beginner adults, 14-week one-on-one online course; the *more implicit* (recast) feedback group improved tone **production** more than the more explicit group (d = .75); no group difference in perception; both learners and the instructor preferred recasts for tone feedback. https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/abs/effects-of-implicit-versus-explicit-corrective-feedback-on-mandarin-tone-acquisition-in-a-scmc-learning-environment/87E592FC88FC7018E220E0CB6C50434F — **high** (abstract-level; effect size stated)
- Implication for an app: the default correction move should be a **recast** (play the correct model of the learner's own word/phrase immediately after their attempt, with the problem syllable highlighted), with the metalinguistic explanation ("that was a rising tone; it should fall") one tap away rather than forced. — **medium**
- Zhang Ling (2019, EdUHK) teacher-training paper: teach citation tones first then sandhi variants "from easy to difficult"; hand gestures tracing the contour while saying the syllable; for phonetic sandhi (T3 → 21) demonstrate and drill a few examples; for phonemic sandhi (T3 T3 → T2 T3) state the rule outright; learners who follow a rigid musical-scale model sound "too melodious", so add natural declination. https://ijcle.eduhk.hk/uploads/issues/376/IJCLE_No.5_Jun19_03.pdf — **medium** (no experiment)
- Hang Zhang (2013 UNC dissertation; English, Japanese, Korean learners): English speakers over-produce a high falling tone; T2 is kept better word-initially and T4 word-finally; learners produce more T1-T1 than T4-T4 than T2-T2 (identical-tone sequences are dispreferred, so expect dissimilation errors in T2-T2 and T4-T4 words); she recommends teaching the **low T3 [21] as the default form** rather than full 214 first, to simplify sandhi and cut T2/T3 interference. https://core.ac.uk/download/210597284.pdf — **high** for the findings, **medium** for the recommendation (argued, not tested)

### 1.4 Spacing

- Saito & Chen (2026, SSLA): six 10-minute perception-training sessions; both spaced groups (equal 3-day gaps or expanding 0-1-2-4-8 days) beat massed training at immediate test and held their gains at 7 days while the massed group declined; effect sizes in the spaced groups were roughly double; equal vs expanding did not differ. **Non-Mandarin** (English vowels for Mandarin L1). https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/optimizing-l2-phonetic-learning/1DF617B31C08FE04252E293B83481493 — **high** for the result, **medium** for transfer to tones
- The HVPT studies above used 3–8 sessions on separate days; the only Mandarin study that trained tones in a single sitting with visual feedback (Cheng 2017, see diagnosis.md §4.1) found no gain. Practical rule: never try to "fix" a tone in one sitting; schedule 5–8 short (≤10 min) sessions across 2 weeks. — **medium** (synthesis)

## 2. Correction playbook, error by error

### 2.0 The common loop (apply to every entry below)

Derived from §1: perception training transfers but is skill-specific, disyllabic training beats monosyllabic, recasts beat explicit correction for tone production, visuals need comparison not repetition, spacing doubles retention.

| Step | What the app does | Why |
|---|---|---|
| 1 Hear | Play the model word, then the **recast** of the learner's own target (same word, correct) with the error syllable highlighted; one tap shows the explanation/cue text | Bryfonski & Ma 2020: implicit recast > explicit for production; learners prefer it |
| 2 Discriminate | 6–10 hear-and-pick items on the *specific* confusion (A vs B), one voice first, then a second voice once ≥80% | Wang 1999; single-talker first (PMC6690337) |
| 3 Imitate slowed | Model at 0.7× with exaggerated target dimension (range for T2/T3, onset height for T4, aspiration gap, etc.), learner repeats with the gesture/mouth cue on screen | Medium exaggeration (PTeacher); gestures (Baills 2019) |
| 4 Produce | 3 attempts at natural speed, say-and-check, contour overlay or cue-specific verdict after each; stop after a pass or after 3 tries (no "fail" state) | Avoid the one-session grind that Cheng 2017 showed is useless; ELSA annoyance data |
| 5 Produce in a phrase | Same syllable inside a 2-syllable word, then inside a 4–7 syllable sentence from the reader | Li 2016: disyllabic context is where tones break; cadence.md §6b for the chunk method |
| 6 Schedule | Put the item into the ledger with a next-due date (1 d → 3 d → 7 d → 14 d); mastery needs passes on two different days | Saito & Chen 2026 spacing; Wang 1999 six-month retention after 8 spaced sessions |

**Generic mastery criterion**: perception ≥ 90% on 20 items across two sessions; production 8/10 isolated-word passes **and** 3 of 4 in-phrase passes, achieved on two different days ≥ 1 day apart. Until then the item stays "learning"; after it, it is "review" and comes back at 14 d, 30 d.

**Confidence**: the error descriptions and cues below are standard 对外汉语/teacher practice (medium unless a study is cited); the pair lists are my selections of real HSK 1–4 words (high that the pairs are minimal; low that these specific words are optimal); feedback wording is mine.

### 2.1 Tone errors

**T2 ↔ T3 (the persistent pair; Wang 1999, Li 2016, Frontiers 2025 meta-analysis)**
- (a) Learner's T2 starts too low and sags before rising (sounds like T3), or their T3 rises too early/too far (sounds like T2). In first position of a word, their T3 is the full dip, which listeners hear as T4 or T2 (Li 2016: T3 in σ1 only 24% correct).
- (b) Teach **low T3 as the default** (Zhang 2013): "third tone = drop into the bottom of your voice and stay there, creaky is fine; the rise only exists when you stop after it." T2: "start in the middle, not the bottom, and climb like a short 'huh?'". Gesture: T3 hand flat at the hip; T2 hand from chest to face.
- (c) 买 mǎi / 埋 mái; 马 mǎ / 麻 má; 五 wǔ / 无 wú; 眼 yǎn / 言 yán; disyllabic: 每天 měitiān / 明天 míngtiān, 美事 měishì / 没事 méishì.
- (d) Loop §2.0; in step 2 mix isolated and first-syllable positions; in step 3 exaggerate T3 by lowering and *shortening*, T2 by starting lower and rising further; step 5 sentences: 我每天/明天去。
- (e) "Your 每 climbed like a question — in 每天 keep it low and flat, right at the bottom of your voice."
- (f) Generic criterion, plus: no detectable rise on T3 in non-final position in 8/10 productions.

**T1 → T4 (level tone falls)**
- (a) English stressed words end with a pitch fall; the learner starts T1 high and lets it drop, especially sentence-finally (Broselow 1987 via Zhang 2013; Li 2016 found T1→T4 confusions of 23–28% in disyllables).
- (b) "Hold a sung note — a doctor's 'aaah' — same pitch start to finish, and keep holding at the end of the sentence." Gesture: hand flat at face level, slides sideways.
- (c) 妈 mā / 骂 mà; 汤 tāng / 烫 tàng; 书 shū / 树 shù; 东 dōng / 动 dòng; 吃 chī / 赤 chì.
- (d) Loop; step 3 model lengthens T1 slightly; step 5 put T1 word in sentence-final position (我喝汤。我看书。).
- (e) "Nice high start on 书 — now hold it level to the very end instead of letting it drop."
- (f) Generic; end-of-final pitch within ~2 semitones of start on 8/10.

**T2 → T1 (rise flattened)**
- (a) Learner starts high and stays high; the rise is missing or tiny. Common in 2-2 words (dissimilation; Zhang 2013 found 2-2 is the least-preserved identical sequence).
- (b) "Start lower than feels natural — middle of your voice — and slide up. The climb *is* the tone." Gesture from chest to face.
- (c) 麻 má / 妈 mā; 甜 tián / 天 tiān; 糖 táng / 汤 tāng; 回 huí / 灰 huī; 鞋 xié / 些 xiē; 2-2 words: 学习, 银行, 国人, 从来.
- (d) Loop; step 3 exaggerate range (start lower); step 5: 我学习, 去银行.
- (e) "Your 糖 stayed high — begin lower and let it rise, like asking 'huh?'"
- (f) Generic; rise ≥ ~3 semitones across the final on 8/10.

**T4 too weak (short, mid-start, or no fall)**
- (a) Learner starts mid and drifts down a little; or in 4-4 words the second T4 collapses; or sentence-final T4 becomes level.
- (b) "Start at the very top of your voice and drop fast, like a firm 'No!'; short and decisive." Gesture: hand chops from face to hip.
- (c) 要 yào / 腰 yāo / 摇 yáo; 去 qù / 区 qū; 卖 mài / 买 mǎi; 大 dà / 搭 dā; 看 kàn / 刊 kān; 4-4 words: 再见, 电话, 现在, 作业.
- (d) Loop; step 3 exaggerate onset height, not length; step 5: 我要去。再见！
- (e) "Your 看 started halfway down — begin at the top and drop sharply."
- (f) Generic; fall ≥ ~5 semitones and onset in the learner's top third on 8/10.

**Full third tone where half-third belongs (over-dipping)**
- (a) Before another syllable the learner says 214 with a slow dip-and-rise; the word becomes sing-song and slow, and the rise makes it sound like T2.
- (b) "Before any other syllable, third tone is just LOW: drop and move on. Save the dip-and-rise for when 老 is the last thing you say." (Zhang Ling 2019: demonstrate and drill the 21 variant; do not explain as a 'rule'.)
- (c) 3-1 老师, 北京, 很高; 3-2 美国, 很忙; 3-4 可是, 考试, 请坐; 3-0 我们, 椅子; contrast each with the syllable alone (老。/老师).
- (d) Loop; step 2 is hear-and-pick "half or full?" on the first syllable; step 3 model at 0.7× shows the short low; step 5: 老师很忙。
- (e) "In 老师, keep 老 low and short — the rise only happens when 老 ends the phrase."
- (f) Generic; first-syllable T3 duration ≤ 1.1 × second syllable and no rise on 8/10.

**Missed T3 sandhi (3-3 → 2-3)**
- (a) Learner says two low tones (你̀好̀) or two full dips; or over-applies it to 3-2 words.
- (b) State the rule outright (phonemic sandhi, Zhang Ling 2019): "two third tones in a row: the first becomes a rising second tone — 你好 is ní hǎo." For three in a row, teach the common grouping (我很好 → wó hén hǎo or wǒ hén hǎo; 展览馆 → zhán lán guǎn).
- (c) 你好, 很好, 可以, 老虎, 水果, 手表, 洗澡, 所以; contrast with 3-2: 美国, 很忙 (no change).
- (d) Loop; step 2 hear-and-pick "did the first syllable rise?"; step 5: 你可以洗澡。
- (e) "In 可以, the first syllable should rise — kě + yǐ becomes ké yǐ."
- (f) Generic; rise on first syllable of 3-3 words in 8/10 and *no* rise on 3-2 controls in 8/10.

**不 / 一 sandhi**
- (a) Learner says bù before T4 (不是 → bù shì) or yī everywhere (一个 → yī gè).
- (b) "不 and 一 dodge a following falling tone by rising instead: bú shì, yí ge. 一 before tones 1/2/3 falls: yì tiān, yì nián, yì qǐ; alone or in numbers it stays yī."
- (c) 不是 bú shì / 不好 bù hǎo; 不要 bú yào / 不能 bù néng; 一样 yí yàng / 一天 yì tiān; 一个 yí ge / 一年 yì nián; 一定 yí dìng / 一起 yì qǐ.
- (d) Loop; step 2 hear-and-pick "rising or falling 不?"; step 5: 我不是老师。一个人一天。
- (e) "Before 是, 不 flips to rising: bú shì."
- (f) 9/10 correct on a mixed 不/一 list in two sessions.

**Neutral tone not reduced**
- (a) Learner gives full length and a full tone to 子/们/的/吗/了/second syllables of 妈妈, 东西; speech sounds staccato.
- (b) "Half the length, no effort, no tune of its own — let it fall off the previous syllable (low after tones 1/2/4, a little higher after 3). Tap it, don't say it." (Pitch targets: diagnosis.md §1.2; duration measures: cadence.md §1.5.)
- (c) Meaning contrasts: 东西 dōngxi 'thing' / dōngxī 'east-west'; 地方 dìfang 'place' / dìfāng 'local'; 大意 dàyi 'careless' / dàyì 'gist'; 兄弟 xiōngdi 'younger brother' / xiōngdì 'brothers'; 买卖 mǎimai 'business' / mǎimài 'buy and sell'.
- (d) Loop; step 2 hear-and-pick "which meaning?"; step 3 model exaggerates the length contrast; step 5: 我的东西在桌子上。
- (e) "The 子 in 桌子 should be half as long and light — let it drop off 桌."
- (f) Neutral syllable duration ≤ 0.6 × preceding syllable on 8/10.

**Tones flattened in sentences**
- (a) Citation tones are fine but inside a sentence everything becomes mid-level English intonation, or every syllable is equally stressed.
- (b) "Every syllable keeps its tone; the sentence only shrinks or stretches the range. Choose the 2–3 content words and make their tones biggest; let grammar words shrink." Build backwards: 北京 → 去北京 → 明天去北京 → 我明天去北京 (backward build-up keeps the already-correct ending stable).
- (c) Use the reader's own sentences; pick ones where the same word appears alone and embedded.
- (d) Shadow the TTS at 0.8× in 2-syllable chunks (cadence.md §6b), then whole sentence; overlay contour on content words only.
- (e) "Your tones were clear in 明天 alone — keep that same shape when it sits inside 我明天去北京."
- (f) Content-word contours match template on 3 of 4 sentences on two days.

### 2.2 Segmental errors

**z/c/s vs zh/ch/sh vs j/q/x (three series collapsed into English j/ch/sh)**
- (a) English learners put all three where English 'sh/ch/j' sits (between retroflex and palatal), so 四/是/细 merge (diagnosis.md §4.2: zh→j 37%, ch→q 35%, sh→x 22% confusions).
- (b) s/z/c: tongue tip behind the lower teeth, flat, a thin hiss. zh/ch/sh/r: tip curled up and back (UCSD guide: "curved up and back slightly"), lips slightly pushed out, a dark 'sh'. j/q/x: tip DOWN behind the lower teeth, tongue body pressed to the hard palate, big smile, a bright thin 'sh'. **Spelling cue**: j/q/x occur only before i/ü; zh/ch/sh/z/c/s never do — the vowel tells you the series. https://pages.ucsd.edu/~dkjordan/chin/pinyin2.html
- (c) 四 sì / 是 shì / 细 xì; 子 zǐ / 纸 zhǐ / 几 jǐ; 三 sān / 山 shān; 从 cóng / 虫 chóng; 诗 shī / 西 xī; 吃 chī / 七 qī.
- (d) Loop; step 2 three-way hear-and-pick; step 3 slowed model with a side-view tongue diagram (tip up vs tip down); step 5: 我是西安人。
- (e) "Your 是 sounded like 四 — curl the tongue tip up and back and make it darker."
- (f) 9/10 three-way discrimination; 8/10 production across the three series.

**r**
- (a) Learner uses English r (lips rounded, tongue bunched), or an 'l' or 'zh'.
- (b) "Start from the buzz in English 'measure' (the 'zh' sound), curl the tongue tip back, keep the lips relaxed." (UCSD guide: like a French j then a Midwestern r.)
- (c) 热 rè / 乐 lè / 这 zhè; 入 rù / 路 lù; 让 ràng / 样 yàng; 然 rán / 言 yán; 肉 ròu / 漏 lòu.
- (d) Loop; step 5: 今天很热。我喜欢吃肉。
- (e) "For 热, start from the buzz in 'measure' with the tongue tip curled back — no lip rounding."
- (f) Generic.

**ü vs u (incl. after j/q/x/y and in lü/nü)**
- (a) Learner says 'oo' or 'yoo'; forgets that u after j/q/x/y is always ü; or rounds too little (Deng 2017: American learners' [y] is unstable, [u] insufficiently rounded and too front).
- (b) "Say 'ee', freeze the tongue, then round the lips tightly as if whistling — nothing else moves." "After j, q, x, y the u is *always* ü. lü/nü keep the dots because lu/nu are different words." https://fh.pku.edu.cn/docs/2019-03/20190309230405980914.pdf
- (c) 绿 lǜ / 路 lù; 女 nǚ / 努 nǔ; 鱼 yú / 无 wú; 去 qù / 处 chù; 句 jù / 住 zhù; 雨 yǔ / 五 wǔ.
- (d) Loop; step 3 front-view mouth cue (lips rounded, smile-shaped tongue); step 5: 女儿去学习。
- (e) "Your 女 had a plain 'oo' — say 'ee' first, then round your lips without moving your tongue."
- (f) Generic.

**Aspirated vs unaspirated (b/p, d/t, g/k, z/c, zh/ch, j/q)**
- (a) Learner voices b/d/g (English habit) and under-aspirates p/t/k/c/ch/q, so 怕 sounds like 爸 (six of iCALL's ten most frequent initial errors are aspiration errors; diagnosis.md §4.2). The UCSD guide calls relying on voicing instead of aspiration the mark of a European accent.
- (b) "Hold your palm (or a tissue) in front of your mouth: p/t/k/c/ch/q must move it, b/d/g/z/zh/j must not. Chinese b is the p in 'spin', not the b in 'bin'."
- (c) 爸 bà / 怕 pà; 肚 dù / 兔 tù; 哥 gē / 科 kē; 在 zài / 菜 cài; 住 zhù / 处 chù; 鸡 jī / 七 qī.
- (d) Loop; step 3 model at 0.7× makes the puff audible; step 5: 爸爸怕兔子。
- (e) "Your 怕 needed more air — push a puff you could feel on your hand."
- (f) Generic.

**Final -n vs -ng**
- (a) Learner merges an/ang, en/eng, in/ing; usually the problem is the vowel before the nasal rather than the nasal itself.
- (b) "-n: tongue tip touches the ridge behind the top teeth, mouth fairly closed, the a moves toward 'e'. -ng: tongue stays back, tip never touches, mouth open 'ah', sound rings in the nose like 'song'."
- (c) 反 fǎn / 访 fǎng; 班 bān / 帮 bāng; 分 fēn / 风 fēng; 心 xīn / 星 xīng; 人 rén / 仍 réng; 前 qián / 墙 qiáng.
- (d) Loop; step 5: 今天风很大。
- (e) "At the end of 帮, keep the tongue back and let it ring in the nose — don't let the tip touch."
- (f) Generic.

**The "-i" after zh/ch/sh/r and z/c/s**
- (a) Learner opens to 'ee', so 四 sounds like 细 and 知 like 鸡; or the 'buzz' is replaced by English 'er' with lip rounding.
- (b) "There is no 'ee' here. Keep the tongue exactly where the consonant was and just voice it: zi/ci/si = a buzzing 'zzz'; zhi/chi/shi/ri = an r-coloured hum, lips relaxed." (UCSD: 'as though English had a word spelt tsz'; diagnosis.md: the apical vowel is the most proficiency-sensitive phoneme.)
- (c) 四 sì / 细 xì; 字 zì / 记 jì; 词 cí / 七 qí; 是 shì / 戏 xì; 吃 chī / 七 qī; 知 zhī / 鸡 jī.
- (d) Loop; step 5: 四十四只狮子。
- (e) "In 四, don't open to 'ee' — hold the 's' position and buzz."
- (f) Generic.

**e and o**
- (a) Learner's e (哥/喝/车) is English 'eh' or a lax 'uh' too far forward; o after b/p/m/f loses its hidden 'w' (Deng 2017: [ɤ] and [o] both articulated too far forward; [u] under-rounded).
- (b) "e: say 'uh' as in 'the', then pull the tongue back and up with lips spread — a polite 'ugh'." "bo/po/mo/fo have a hidden w: 'bwo'." (UCSD: between the u of 'lump' and the u of 'lurch'.)
- (c) 喝 hē / 呼 hū; 乐 lè / 路 lù; 哥 gē / 姑 gū; 波 bō / 不 bù; 默 mò / 木 mù.
- (d) Loop; step 5: 哥哥喝可乐。
- (e) "Your 喝 sounded like 'huh' — pull the tongue back and keep the lips unrounded."
- (f) Generic.

**er / 儿化**
- (a) Learner starts curled ('rr') or says 'air'; in 儿化 (这儿/那儿/一点儿) they add a full syllable.
- (b) "A relaxed 'uh' that curls into an American r late — 'her' without the h. In 这儿, the 儿 is not a syllable: just curl the tongue at the end of 这."
- (c) 二 èr / 饿 è; 儿 ér / 鹅 é; 耳 ěr / 恶 ě; 这儿 zhèr / 这 zhè; 一点儿 / 一点.
- (d) Loop; step 5: 我们在这儿等一会儿。
- (e) "For 二, start with 'uh' and curl the tongue only at the end."
- (f) Generic.

**ian vs iang**
- (a) Learner says 'yan' for ian (should be 'yen') and under-opens iang.
- (b) "ian rhymes with 'yen', mouth half closed; iang opens wide to 'ah' and ends in the nose." (UCSD: the a of ian sounds like the e of 'get'.)
- (c) 前 qián / 墙 qiáng; 年 nián / 娘 niáng; 先 xiān / 香 xiāng; 连 lián / 凉 liáng; 剪 jiǎn / 讲 jiǎng.
- (d) Loop; step 5: 前面很香。
- (e) "In 年, aim for 'nyen', not 'nyan'."
- (f) Generic.

**ou vs uo**
- (a) Learner merges 多 and 都: both become 'doh'.
- (b) "ou: start 'oh' and close toward 'oo'. uo: start rounded 'oo' and open to 'aw' — the lips move the opposite way." (UCSD: ou = English 'owe'; a u before another vowel sounds like w.)
- (c) 都 dōu / 多 duō; 走 zǒu / 左 zuǒ; 够 gòu / 过 guò; 楼 lóu / 罗 luó; 头 tóu / 脱 tuō.
- (d) Loop; step 5: 我们都走了。
- (e) "多 starts rounded and opens out — 'dwaw', not 'doh'."
- (f) Generic.

**ui / iu / un reductions**
- (a) Learner reads the spelling: 'wee' for ui, 'ew' for iu, 'oon' for un; the hidden vowel is missing (ui = uei, iu = iou, un = uen; the hidden vowel is loudest in T3/T4).
- (b) "The hidden vowel comes back: ui is 'way', iu is 'yo' (as in 'yo-yo'), un is 'wun'." (UCSD: ui like 'way', iu like 'yo'.)
- (c) 水 shuǐ / 书 shū; 回 huí / 胡 hú; 六 liù / 路 lù; 牛 niú / 奴 nú; 对 duì / 度 dù.
- (d) Loop; step 5: 六十六岁。
- (e) "六 is 'lyoh', not 'lew' — the hidden 'o' comes back."
- (f) Generic.

## 3. How products and teachers sequence pronunciation teaching

What I could verify by opening product pages, reviews and papers (product UIs change; treat specifics as a snapshot):

- **Tone-pair charts (Sinosplice, Yoyo Chinese, Sensible Chinese, StudyCLI)**: all four organise practice as the 4 × 5 grid of the 20 disyllabic combinations (4 first tones × 5 second tones incl. neutral), one common word per cell (e.g., 美国 for 3-2), with "listen → repeat → move through the grid in rows/columns → refresh for new words"; Sinosplice orders words within each tone group by increasing difficulty; none of them states which pairs are hardest or how to handle half-third. Yoyo's companion video lessons add record-and-compare. https://www.sinosplice.com/learn-chinese/tone-pair-drills , https://yoyochinese.com/chinese-learning-tools/tone-pairs , https://sensiblechinese.com/tone-pair-drills-the-single-best-method-for-learning-chinese-tones/ — **high** for what the pages say; the "single best method" claim is unsourced (**low**)
- **Transcript-based scoring (what HSK Reader does today) is a blunt instrument**: Hacking Chinese tested Google and Apple recognisers against a teacher's ratings: on single syllables the recognisers "matched" the teacher on only 7–50% of items, on sentences they were far too lenient (66–85% when the teacher gave much lower marks); the author's advice is to score two-syllable words as a binary right/wrong, never grade isolated syllables, and never infer good pronunciation from a correct sentence transcript. https://www.hackingchinese.com/?p=10275 — **high**
- **HelloChinese**: pronunciation unit first (interactive initial/final chart with English comparisons and mouth tips), then pinyin listening-discrimination, then a tones lesson of the same hear-and-pick type; per-syllable record-and-check with replay of your own recording; reviewer notes recognition "works better for full sentences", the unit is "a bit boring", and a tone-training game was planned but not shipped at review time; role-play gives only a happy/sad voice, dialogue repetition gives a numeric accuracy score. https://www.alllanguageresources.com/hellochinese-review/ — **medium** (review, date unknown)
- **Mandarin Blueprint Pronunciation Mastery**: 11 units ordered overview of pinyin and tones → simple vowels → "problem" sounds and nasals → remaining sounds plus extra practice on hard ones → consolidation → tongue-twister/phrase toolkit; tone pairs are a stated outcome but not a dedicated unit. https://intercom.help/mandarin-blueprint/en/articles/9036676-pronunciation-mastery — **high** for the outline
- **ELSA Speak (English analogue)**: per-phoneme traffic-light colouring (red wrong / yellow "almost" / green right), immediate audio model, phonetic tip text; in a small qualitative study the annoyance came from discovering that words learners "knew" were marked wrong, from one wrong letter turning the whole word red, from noise sensitivity and from the free-tier lives limit; satisfaction came from specificity ("lets me know where my mistakes are") and instant correction. https://publikasi.polije.ac.id/jlct/article/download/6140/3042/35886 — **medium** (n = 3)
- **Adaptive perception trainer (McGill thesis)**: contrast order T1-T2 → T1-T4 → T2-T4 → T1-T3 → T3-T4 → T2-T3, 7 levels per contrast, 90% quiz gate, exaggerated models faded to natural, talkers added as difficulty rises, a prompt to switch tone after 30 repeats of the same one. https://arxiv.org/pdf/2309.13513 — **low** as evidence, **medium** as a design pattern
- **Teacher practice (对外汉语)**: isolated citation tones first with the fixed 1-2-3-4 sequence as a mnemonic (compare a new word to a memorised phrase like 新年晚会 = 1-2-3-4), hand gestures while saying the syllable, phonetic sandhi (half-third) taught by demonstration and a few examples, phonemic sandhi (3-3 → 2-3) stated as a rule, minimal-pair sets that cover all four tones with common words (媽麻馬罵), and a warning that rigid musical-scale models make learners sound "too melodious". https://ijcle.eduhk.hk/uploads/issues/376/IJCLE_No.5_Jun19_03.pdf — **medium**
- **Teacher practice, segmentals**: the common classroom sequence is initials and finals first (picture cards, teacher models, immediate individual correction), then syllables, sound changes and rhythm through connected-speech practice, with pronunciation work kept alive inside later vocabulary/text lessons instead of being quarantined in week 1. https://cice.ccnu.edu.cn/__local/0/70/DE/0568F446987C324A78A1828EA8D_7156230D_4EA09.pdf — **medium**
- **Pitch gestures (Baills et al. 2019, SSLA, 106 Catalan-speaking adults, ~20 min of video training)**: observing hand gestures that trace pitch (four spatial zones: face = high, shoulder = mid-high, chest = mid-low, hip = low, hand moving left to right) improved tone identification (OR 1.93) and word learning (OR 1.98–2.83); producing the gesture while repeating beat repeating alone. Pronunciation was not measured. https://www.cambridge.org/core/product/6BF1D83445A4C9E136CE01F7C53CE193 — **high** (non-English L1; perception/vocabulary outcomes only)
- Not verified in time: Pimsleur (no tone-specific feedback; relies on anticipation/backward build-up), Speechling (human coach feedback on recordings within ~24 h; A/B self-comparison), SuperChinese (per-syllable colour score), Chinese Zero to Hero, Pleco/Hanping tone colouring. Treat any statement about these as **low**.

## 4. Visual feedback specifics

Evidence already in diagnosis.md §4.1 (not repeated): Godfroid et al. 2017 (contour ≈ number > colour; two cues no better than one); Chun et al. 2015 (learner-made Praat curves vs native, 9 weeks, improved ratings); Cheng 2017 (single-session repetition with overlay: no gain); PTeacher (medium exaggeration best); eye-tracking shows learners fixate Chao letters most and digits least.

Additional findings and design rules:

- **Chao-letter style is the display vocabulary learners actually use.** In a 4-day Cantonese-tone HVPT (576 trials, trial-by-trial right/wrong colour plus a 3-s card showing the character, tone number and Chao letters), all tones but one improved and gains generalised to new talkers and held at delayed test; the display was a *schematic* contour, not a raw pitch track. https://ira.lib.polyu.edu.hk/bitstream/10397/118784/1/shu26_speechprosody.pdf — **medium** (perception only; Mandarin L1 learning Cantonese)
- **Time-normalise and speaker-normalise before overlaying**: the only overlay condition with positive outcomes (Chun 2015) had learners compare their curve with a native curve over weeks with guidance; the null result (Cheng 2017) used raw Praat-style tracks in one session. Peabody & Seneff's normalisation (remove declination, scale to global mean, map log-F0 to Chao's 5 points; diagnosis.md §1.2) is the published recipe for making native and learner contours directly comparable. — **medium** (synthesis)
- **Rule**: draw the learner's contour as a 5-level, time-normalised curve for the *final* only, overlaid on the expected template (half-third 21 where sandhi applies, not 214), with the deviation summarised in one line ("started too low", "didn't fall"). Show raw Hz nowhere. — **low** (my design, consistent with the above)
- **Gesture/space mapping is a cheap visual cue with evidence**: a four-zone vertical scale (face/shoulder/chest/hip) worked in Baills et al. 2019 and matches the Chao 5-level grid; an animated hand or dot moving through the zones while the model plays is the app equivalent. — **medium**
- **When a number or colour is enough**: Godfroid 2017 found numbers ≈ contours for *learning the tone of new words*; so in vocabulary/reading contexts (the ledger, flashcards) tone number or diacritic + colour suffices. Reserve the contour overlay for the correction loop after an error, where the question is *how* the production deviated. — **medium**
- **Colour-coding**: no study I opened shows a learning benefit of tone colours beyond numbers; use colour as a consistent secondary label (and keep one scheme across the app; the common dictionary convention is T1 red, T2 green/yellow, T3 blue/green, T4 purple/blue — unverified), never as the sole cue, and avoid red/green as the correct/incorrect signal if tones are also coloured. — **low**
- **Exaggerated models**: fade from exaggerated to natural across levels (McGill trainer; PTeacher's "medium exaggeration" finding). For T2 and T3 the exaggeration should be in *range* (start lower) and for T4 in *onset height*, because these are the dimensions English speakers compress (Zhang 2013: over-use of a high falling tone; Wang 2003: height lags behind shape). — **medium**

## 5. Drill design and scheduling

### 5.1 The 20 tone pairs: which are hard, and an introduction order

Evidence base: Li 2016 position-by-tone confusions (first syllable: T4 76% > T1 62% > T2 47% > T3 24%; second syllable: T4 80% > T3 72% > T1 69% > T2 58%; same-tone sequences 55% vs different 37%; https://kuscholarworks.ku.edu/server/api/core/bitstreams/549a93fe-9be2-4851-8176-be57f3b78071/content — **high**); Zhang 2013 (T2 better word-initially, T4 better word-finally; identical sequences 1-1 > 4-4 > 2-2 preserved — **high**); the McGill trainer's contrast order (T1-T2, T1-T4, T2-T4, T1-T3, T3-T4, T2-T3 — **low**). The resulting order is my synthesis (**medium**):

| Tier | Pairs (first-second) | Why here | Anchor words |
|---|---|---|---|
| 1 | 1-1, 1-4, 4-1, 4-4 | T1 and T4 are the most accurately identified and produced; 4-4 included early to fight dissimilation | 今天, 工作, 大家, 再见 |
| 2 | 1-2, 2-1, 2-4, 4-2 | adds T2 in both positions; T2 is kept best word-initially | 中国, 明天, 学校, 问题 |
| 3 | 1-3, 4-3, 3-1, 3-4 | T3 in second position (full form; 72% accurate) before T3 in first position (half-third; 24%) | 开始, 电影, 北京, 可是 |
| 4 | 2-2, 2-3, 3-2 | the persistent T2/T3 confusions in both orders and the dispreferred 2-2 | 学习, 没有, 美国 |
| 5 | 3-3 (sandhi), 1-0, 2-0, 3-0, 4-0 | sandhi after T3 is solid; neutral-tone pairs last because they depend on the preceding tone | 你好, 妈妈, 朋友, 我们, 爸爸 |


### 5.2 Drill formats and quantities

- **Perception blocks**: HVPT used 2AFC/4AFC with immediate feedback, ~180 trials per 40 min session (Wang 1999); the 4-day Cantonese study used 144 trials per 20–25 min day. For a phone, split into 5-minute blocks of 20–30 trials; make the first block of a new contrast single-voice, add a second voice at ≥ 80%. — **medium**
- **Discrimination before identification** when a contrast is brand-new: "same or different?" (AX) then "which one?" (hear-and-pick). The app already has hear-and-pick; add AX for tier-4 pairs only. — **low**
- **Production per session**: 3–5 target items, 3 attempts each, interleaved with perception trials (the McGill trainer prompts a switch after 30 repeats of one tone; Cheng 2017's repetition-only block produced nothing). — **medium**
- **Self-recording with A/B**: play model → own recording → model, with a one-tap "which was better, take 1 or take 2?" self-rating before the app's verdict; Chun 2015's active ingredient was learner-driven comparison. — **medium**
- **Sentence-level tone drills**: take a sentence from the reader, extract the 2-syllable words whose pair is in the learner's weak tiers, drill them alone, then backward build-up into the sentence (cadence.md §6b). — **medium**
- **Minimal pairs for segmentals**: use pairs where both words are known HSK vocabulary (so meaning can be the response: "did they say 'four' or 'is'?"), 6–10 per contrast; three-way sets for the sibilant series. — **medium**
- **Transcript grading** stays as the coarse gate for sentences but must not grade isolated syllables (Hacking Chinese: 7–50% agreement). — **high**

### 5.3 Spacing and mastery

- Review schedule for a pronunciation item: 1 d → 3 d → 7 d → 14 d → 30 d, with a pass defined as the §2.0 criterion; equal and expanding spacing performed the same (Saito & Chen 2026), so a simple fixed ladder is fine. — **medium**
- Minimum dose before judging whether a correction "took": 3 separate days (Li & DeKeyser 2017 and Li 2016 both used 3 sessions and saw measurable change; Wang 1999 used 8). — **medium**
- Mastery is judged in two skills (hear-and-pick ≥ 90%; say-and-check 8/10 plus 3/4 in-phrase) because skill is specific (Li & DeKeyser 2017). — **high** for the principle, **low** for the thresholds
- **Anti-fossilisation**: (1) never let the ledger mark an item "known" from transcript hits alone; (2) sample 1–2 "known" items per session for a surprise say-and-check (retrieval practice); (3) in OPI/free speaking, log but do not interrupt; present the 2–3 most frequent error types at the end as a short drill; (4) re-open a mastered contrast whenever three free-speech sentences in a week trip on it. Derwing & Munro's longitudinal work argues against a fixed curriculum and for targeting each learner's own persistent errors. https://www.degruyterbrill.com/document/doi/10.1515/iral-2015-0002/html — **medium** (abstract-level)

## 6. Motivation and feedback tone

- **Recasts work for tone production and are preferred** (Bryfonski & Ma 2020, d = .75 for implicit over explicit; learners and the instructor preferred recasts). — **high**
- **But recasts without phonetic knowledge are not repaired**: in Saito's /ɹ/ study, learners repeated 81% of recasts but only 10% were genuine repairs because they lacked the articulatory knowledge; FFI alone still improved perception (d = 0.87) and production (F3 d = 1.08). https://core.ac.uk/download/42134404.pdf — **high** (non-Mandarin). Rule for the app: give the articulatory/pitch cue **once, explicitly, the first time** an error type is diagnosed; afterwards default to the recast plus a one-line reminder, with the full cue one tap away.
- **Feedback does not have to be perfect to work**: 66%-accurate feedback produced the same gains as 100% (Silpachai 2024, diagnosis.md §4.1). Combined with the ELSA finding that a single red letter on a word the learner "knew" is what annoys, the app should (a) show uncertainty as "sounds closer to…" rather than a verdict, (b) never colour a whole word red for one syllable, (c) use at most one correction per attempt. — **medium**
- **Withhold correction** during meaning-focused speaking (OPI mode); Saito's communicative FFI shows the receptive, meaning-focused route alone moves perception and production for beginners, and interrupting fluency tasks is what classroom guidance warns against. Correct in the dedicated loop afterwards. — **medium**
- **Specific beats global**: ELSA users valued "lets me know where my mistakes are"; HelloChinese's happy/sad voice in role-play is the counter-example reviewers found uninformative. — **medium**
- **Phrasing pattern** (synthesis of the above; **low**): one sentence, three parts — *what was right* ("Nice high start on 书"), *the one thing to change in body terms* ("hold it level to the end"), *optionally the reason in listener terms* ("otherwise it sounds like 树 'tree'"). No numeric score on single syllables; a percent only for whole sentences. Use "closer to" / "sounded like" rather than "wrong"; "again?" instead of "try again" after a failed attempt; stop after three attempts with "good enough for today — it's scheduled for tomorrow".
- **Progress framing**: show the contrast's trajectory (e.g., "T2/T3 hear-and-pick: 60% → 85% this week") because Wang 1999's gains are large and visible within a week, and the Frontiers 2025 meta-analysis warns T2/T3 stays hard until advanced levels, so expectation-setting ("this pair takes everyone the longest") prevents self-blame (the ELSA participant who was annoyed blamed herself). — **medium**

## 7. Recommendations for the app (prioritised)

1. **Correction loop as a single screen** (P0): after any diagnosed error, open "Fix it" with the §2.0 six steps: model → recast of the learner's word with the bad syllable highlighted → 6–10 hear-and-pick on that exact confusion → slowed exaggerated model with the gesture/mouth cue → 3 say-and-check attempts → the same word inside a reader sentence → schedule. No fail state; three attempts then "Good enough for today — it's scheduled for tomorrow."
2. **Error-type registry with first-time explicit cue** (P0): the first time an error type (e.g., T2→T1, ü→u) is diagnosed, show the full (b) cue text and diagram from §2; afterwards show only the one-line recast reminder with "Why?" one tap away (Saito: recasts need prior phonetic knowledge; Bryfonski & Ma: then recasts win).
3. **Tone-pair ladder** (P0): replace flat minimal-pair drills with the 5-tier order in §5.1; unlock the next tier at 90% hear-and-pick + 8/10 say-and-check on two days. Seed every tier with the reader's own HSK vocabulary.
4. **Low-T3-first teaching** (P1): in all tone displays and TTS-slowed models, present T3 as low (21) by default and the full dip only in phrase-final position; mark half-third contexts in pinyin (e.g., a small "˩" or dimmed contour) so the learner never drills 214 inside words (Zhang 2013; Li 2016's 51–60% T3→T4 confusion in first position).
5. **Contour overlay only in the loop, never in reading** (P1): time-normalised, speaker-normalised 5-level contour of the learner's final over the expected template (sandhi-applied), plus one deviation sentence ("started too low"). In the reader and ledger, tone number + colour is enough (Godfroid 2017).
6. **Gesture animation** (P1): a dot/hand moving through four vertical zones (face/shoulder/chest/hip) synchronised with the model; ask the learner to move their hand while repeating (Baills 2019: producing the gesture beat repeating alone).
7. **Exaggeration fade** (P1): use TTS pitch-range/duration scaling to make the first model of a contrast "medium exaggerated" (T2/T3: wider range; T4: higher onset; aspiration: 0.7× speed) and fade to natural over the ladder (McGill trainer; PTeacher).
8. **Perception + production in the same micro-session** (P1): every 5-minute block = 20 hear-and-pick trials interleaved with 3–5 say-and-check items; never a production-only block (Li & DeKeyser 2017 skill specificity; Cheng 2017 null).
9. **Spaced ledger** (P1): pronunciation items get their own 1-3-7-14-30-day ladder; mastery = two days of passes in both skills; surprise retrieval of 1–2 "known" items per session; transcript hits never promote an item (Hacking Chinese; Saito & Chen 2026).
10. **A/B self-comparison** (P2): "model → you → model" playback with "which take was closer?" before the verdict; this is the active ingredient in Chun 2015.
11. **OPI mode: log, don't interrupt** (P2): collect error types during free speaking; at the end show the top 2–3 as "Fix it" cards; never correct mid-task.
12. **Feedback wording rules** (P2): one sentence, praise-the-right-part + one body-level change (+ optional listener-meaning reason); "sounds closer to T2" not "wrong"; never a whole word in red for one syllable; no score on isolated syllables; sentence score only as a percent plus the one syllable to fix. Example set (from §2): "Your 每 climbed like a question — in 每天 keep it low and flat." / "Your 怕 needed more air — push a puff you could feel on your hand." / "六 is 'lyoh', not 'lew' — the hidden 'o' comes back."
13. **Sandhi mini-lessons as rules, half-third as demonstration** (P2): 3-3 and 不/一 get a one-screen rule card with 5 pairs each; half-third gets no rule, just contrast playback (老。/老师) (Zhang Ling 2019).
14. **Meaning-based minimal pairs** (P2): wherever possible the hear-and-pick response is the *meaning* (four vs is; thing vs east-west), which doubles as vocabulary review and makes the stakes of the contrast obvious.
15. **Expectation banner per contrast** (P3): "T2 vs T3 takes everyone longest — most learners need 2–3 weeks" (Wang 1999; Frontiers 2025), with the learner's own trajectory under it.

## What I could not verify in the time available

- Product specifics for Pimsleur, Speechling, SuperChinese, Chinese Zero to Hero, Pleco/Hanping tone tools (pages not opened); the dictionary tone-colour conventions.
- Full text of Bryfonski & Ma 2020 (feedback scripts are on IRIS), Saito & Lyster 2012, Perrachione 2011, Baills 2019 Experiment 2 statistics, Derwing & Munro longitudinal details.
- Any Mandarin-specific study of spaced vs massed tone practice, of feedback *wording*, or of per-syllable colour scoring in apps.
- A published, data-driven ordering of all 20 tone pairs for English L1 learners; §5.1 is reconstructed from per-position confusion data.

## Sources

- Wang, Spence, Jongman & Sereno 1999, Training American listeners to perceive Mandarin tones — https://core.ac.uk/download/213404727.pdf
- Wang, Jongman & Sereno 2003, Acoustic and perceptual evaluation of Mandarin tone productions before and after perceptual training — https://core.ac.uk/download/213404728.pdf
- Li, Yingjie 2016 (KU dissertation), Effects of HVPT on monosyllabic and disyllabic Mandarin tones — https://kuscholarworks.ku.edu/server/api/core/bitstreams/549a93fe-9be2-4851-8176-be57f3b78071/content
- Zhang, Hang 2013 (UNC dissertation), The SLA of Mandarin tones by English, Japanese and Korean speakers — https://core.ac.uk/download/210597284.pdf
- Li & DeKeyser 2017, Perception practice, production practice, and musical ability in L2 Mandarin tone-word learning — https://www.cambridge.org/core/product/identifier/S0272263116000358/type/journal_article
- Bryfonski & Ma 2020, Effects of implicit versus explicit corrective feedback on Mandarin tone acquisition — https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/abs/effects-of-implicit-versus-explicit-corrective-feedback-on-mandarin-tone-acquisition-in-a-scmc-learning-environment/87E592FC88FC7018E220E0CB6C50434F
- Saito & Chen 2026, Optimizing L2 phonetic learning: spaced vs massed training schedule — https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/optimizing-l2-phonetic-learning/1DF617B31C08FE04252E293B83481493
- Saito (Applied Psycholinguistics), Communicative focus on L2 phonetic form: /ɹ/ without explicit instruction — https://core.ac.uk/download/42134404.pdf
- Baills, Suárez-González, González-Fuente & Prieto 2019, Observing and producing pitch gestures facilitates the learning of Mandarin tones and words — https://www.cambridge.org/core/product/6BF1D83445A4C9E136CE01F7C53CE193
- Wang Yuke 2023 (McGill thesis), Adaptive computer-based perceptual tone training — https://arxiv.org/pdf/2309.13513
- Shu, Lu, Zhang, Tao & Peng 2026, Enhancing Cantonese tone learning in Mandarin speakers: visual feedback and individual differences — https://ira.lib.polyu.edu.hk/bitstream/10397/118784/1/shu26_speechprosody.pdf
- Zhang Ling 2019, Tone features of Chinese and teaching methods for second language learners (IJCLE 5) — https://ijcle.eduhk.hk/uploads/issues/376/IJCLE_No.5_Jun19_03.pdf
- 邓丹 2017, 跨语言相似度与美国学习者汉语元音习得研究, 汉语学习 — https://fh.pku.edu.cn/docs/2019-03/20190309230405980914.pdf
- Pekgenc, 外国留学生语音偏误分析 (Zhengzhou U.) — https://www.sinoss.net/upload/resources/file/2023/09/20/34536.pdf
- 张琪 2014, 初中级来华留学生汉语课堂教学及班级管理初探 — https://cice.ccnu.edu.cn/__local/0/70/DE/0568F446987C324A78A1828EA8D_7156230D_4EA09.pdf
- Jordan (UCSD), Guide to pronouncing Mandarin — https://pages.ucsd.edu/~dkjordan/chin/pinyin2.html
- Hacking Chinese, speech-recognition engines as pronunciation checkers — https://www.hackingchinese.com/?p=10275
- Sinosplice tone pair drills — https://www.sinosplice.com/learn-chinese/tone-pair-drills
- Yoyo Chinese tone pairs tool — https://yoyochinese.com/chinese-learning-tools/tone-pairs
- Sensible Chinese, tone pair drills — https://sensiblechinese.com/tone-pair-drills-the-single-best-method-for-learning-chinese-tones/
- All Language Resources, HelloChinese review — https://www.alllanguageresources.com/hellochinese-review/
- Mandarin Blueprint, Pronunciation Mastery outline — https://intercom.help/mandarin-blueprint/en/articles/9036676-pronunciation-mastery
- "I am annoyed": the digital feedback feature on ELSA Speak — https://publikasi.polije.ac.id/jlct/article/download/6140/3042/35886
- Derwing & Munro, Setting segmental priorities for English learners (IRAL 2015) — https://www.degruyterbrill.com/document/doi/10.1515/iral-2015-0002/html
- Cross-referenced from sibling reports (not re-opened): Godfroid et al. 2017; Chun et al. 2015; Cheng 2017; PTeacher 2021; Silpachai et al. 2024; Frontiers in Psychology 2025 tone-perception meta-analysis; PMC6690337 talker-variability study; Peabody & Seneff 2009 normalisation — see /home/claude/research/diagnosis.md §1.2 and §4.1.
