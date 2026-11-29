"""Grade tokenised sentences/stories against the 2025 HSK 3.0 syllabus (hsk25.json: w word->level, c char->level).
Rule (same as the page's existing l3 values): proper nouns / names / numbers -> 0 (ignored); unknown multi-char words are
split by DP into syllabus words minimising the max level; unknown chars -> 7; sentence level = max word level allowing one
outlier per 8 words (stories: one per 10 words)."""
import json, re, csv
H = json.load(open('/tmp/hsk30/hsk25.json'))
W, C = H['w'], H['c']
PROPER = set()
for row in csv.DictReader(open('/tmp/hsk30/zhuanyou.csv', encoding='utf-8')):
    cell = re.sub(r'[0-9０-９]+$', '', row['词语'].strip())
    if cell: PROPER.add(cell)
try:
    from overrides import NAMES
    PROPER |= set(NAMES)
except Exception: pass
PROPER |= {'中国', '北京', '上海', '长城', '春节', '云南', '国家统计局', '黔东南', '侗族', '贵州'}
NUM = set('一二三四五六七八九十百千万亿零两')
LANG = {'英语': 1, '法语': 1, '面条': 1, '女孩': 2, '一块': 3}

def level(word, gloss=''):
    if word in LANG: return LANG[word]
    if word in PROPER or '(a name)' in gloss or 'a name' in gloss or 'surname' in gloss: return 0
    if all(ch in NUM for ch in word): return 0
    if word in W: return W[word]
    n = len(word); best = [None] * (n + 1); best[0] = (0, 0)
    for i in range(1, n + 1):
        for j in range(i):
            if best[j] is None: continue
            s = word[j:i]
            if s in W: lv = W[s]
            elif len(s) == 1: lv = 0 if s in NUM else min(C.get(s, 7), 7)
            else: continue
            cand = (max(best[j][0], lv), best[j][1] + 1)
            if best[i] is None or cand < best[i]: best[i] = cand
    return best[n][0] if best[n] else 7

def words_of(encoded):
    out = []
    for x in encoded.split('|'):
        p = x.split('/')
        if len(p) > 2: out.append((p[0], p[2]))
    return out

def grade_words(ws, per):
    lv = sorted([l for l in ws if l > 0], reverse=True)
    if not lv: return 1
    allow = len(ws) // per
    return lv[allow] if allow < len(lv) else lv[-1]

def grade_sentence(encoded):
    ws = [level(h, g) for h, g in words_of(encoded)]
    return grade_words(ws, 8)

def grade_story(sens):
    ws = [level(h, g) for s in sens for h, g in words_of(s)]
    return grade_words(ws, 10)

if __name__ == '__main__':
    Cj = json.load(open('/home/claude/review/content.json'))
    RAW, SRAW, W3 = Cj['RAW'], Cj['SRAW'], Cj['W3']
    bad = [(i, r[3], grade_sentence(r[1])) for i, r in enumerate(RAW) if len(r) > 3 and grade_sentence(r[1]) != r[3]]
    print('sentence mismatches', len(bad), 'of', len(RAW), bad[:15])
    badw = [(w, l, level(w)) for w, l in W3.items() if level(w) != l]
    print('word mismatches', len(badw), badw[:30])
    bads = [(i, s[5], grade_story(s[3][0] if False else [x[0] for x in s[3]])) for i, s in enumerate(SRAW) if grade_story([x[0] for x in s[3]]) != s[5]]
    print('story mismatches', len(bads), bads)
