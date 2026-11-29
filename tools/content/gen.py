# -*- coding: utf-8 -*-
"""Gloss Chinese sentences/stories into the app's token format using jieba + CC-CEDICT + pypinyin.
Output: gen_out.js with RAW2 / SRAW2 lines ready to splice into hsk-reader.html, plus review.txt."""
import re, json, sys
sys.path.insert(0, '/home/claude/content')
import jieba
from pypinyin import lazy_pinyin, Style
from pycccedict.cccedict import CcCedict
from l12 import L1, L2
from l34 import L3, L4
from l56 import L5, L6
from stories import STORIES
from overrides import OV, NAMES, SPLIT, FIX

jieba.setLogLevel(60)
for n in NAMES: jieba.add_word(n, freq=20000)
for w in OV:
    if len(w) > 1: jieba.add_word(w, freq=20000)
for w in SPLIT: jieba.del_word(w)
for w in ["一点儿","一下","有点儿","一会儿","不客气","没关系","怎么样","多少钱","几号","星期几","为什么","没什么","了不起","对不起"]:
    jieba.add_word(w, freq=20000)

ced = CcCedict()
MULTI = {}
for i, e in enumerate(ced.entries):
    MULTI.setdefault(e['simplified'], []).append(e)

PUNCT = set('，。？！：；、“”‘’（）《》—…—·,.?!:;"\'()')

# ---------- pinyin helpers ----------
VOW = 'aeiouvü'
MARKS = {'a':'āáǎàa','e':'ēéěèe','i':'īíǐìi','o':'ōóǒòo','u':'ūúǔùu','v':'ǖǘǚǜü','ü':'ǖǘǚǜü'}
def mark(syl):
    """'xue2' -> 'xué'; 'sheng5' -> 'sheng'; 'lu:4'/'lv4' -> 'lǜ'"""
    syl = syl.replace('u:', 'v')
    m = re.match(r'^([a-zü]+)([1-5])?$', syl)
    if not m: return syl
    s, t = m.group(1), m.group(2)
    t = int(t) if t else 5
    if t == 5: return s.replace('v', 'ü')
    if 'a' in s: i = s.index('a')
    elif 'e' in s: i = s.index('e')
    elif 'ou' in s: i = s.index('o')
    else:
        i = max(s.rfind(c) for c in 'iouvü')
    out = s[:i] + MARKS[s[i]][t-1] + s[i+1:]
    return out.replace('v', 'ü')

def num_tone(syl):
    m = re.search(r'([1-5])$', syl); return int(m.group(1)) if m else 5

def norm(p):  # for comparing cedict vs pypinyin
    p = p.lower().replace('u:', 'v').replace(' ', '')
    p = re.sub(r'5', '', p)
    return p

def py_tokens(token):
    return lazy_pinyin(token, style=Style.TONE3, neutral_tone_with_five=True)

def sandhi(syls, chars):
    """Apply 不/一 tone sandhi on numeric syllables for display."""
    out = list(syls)
    for i, ch in enumerate(chars):
        nxt = num_tone(out[i+1]) if i+1 < len(out) else None
        if ch == '不' and nxt == 4: out[i] = 'bu2'
        if ch == '一' and i+1 < len(chars):
            nch = chars[i+1]
            if nch in '一二三四五六七八九十零百千万月号年': continue
            if nxt == 4: out[i] = 'yi2'
            elif nxt in (1,2,3): out[i] = 'yi4'
    return out

# ---------- gloss helpers ----------
BAD = ('variant of', 'old variant', 'see ', 'abbr. for', 'surname ', 'CL:', 'also written', 'erhua variant', 'Japanese variant', 'used in ')
def clean_def(d):
    d = d.strip()
    d = re.sub(r'\[[^\]]*\]', '', d)          # remove [pin1 yin1]
    d = re.sub(r'\|[^\s,;)]*', '', d)         # remove |simplified alternates
    d = re.sub(r'\s+', ' ', d).strip()
    d = re.sub(r'^\((lit\.|fig\.|coll\.|literary|bound form|dialect|onom\.|interj\.|Tw|old|archaic|neologism|slang|euphemism|courteous|polite|loanword|idiom)\)\s*', '', d)
    return d.strip(' ;,')

def pick_def(defs):
    for d in defs:
        if any(b in d for b in BAD): continue
        c = clean_def(d)
        if not c or len(c) < 2: continue
        if '/' in c or '|' in c: c = c.replace('/', ' or ').replace('|', ' ')
        if len(c) > 48:
            c = c[:46].rsplit(' ', 1)[0] + '…'
        return c
    return None

def cedict(word, pyn):
    """Return (pinyin numeric, gloss) choosing the entry that matches pypinyin reading."""
    es = MULTI.get(word)
    if not es: return None
    good = [e for e in es if not all(any(b in d for b in BAD) for d in e['definitions'])]
    if not good: good = es
    target = norm(' '.join(pyn))
    match = [e for e in good if norm(e['pinyin']) == target]
    cand = match or good
    # prefer lowercase (non proper noun) entries
    cand = sorted(cand, key=lambda e: (e['pinyin'][:1].isupper(), -len(e['definitions'])))
    for e in cand:
        g = pick_def(e['definitions'])
        if g: return e['pinyin'], g
    return None

REVIEW = []
UNK = []

def leaf(tok, sent):
    """Try OV / CEDICT for one token; None if nothing usable."""
    if tok == '只':
        i = sent.find(tok)
        prev = sent[i-1] if i > 0 else ''
        return (tok, 'zhī', '(measure word for animals)') if prev in '一二两三四五六七八九十几每这那' else (tok, 'zhǐ', 'only')
    if tok in OV:
        p, g = OV[tok]
        return (tok, p, g)
    pyn = py_tokens(tok)
    r = cedict(tok, pyn)
    if r:
        ced_py, g = r
        if tok in FIX: g = FIX[tok]
        syls = ced_py.lower().split()
        syls = sandhi(syls, tok)
        disp = ''.join(mark(s) for s in syls)
        if len(tok) == 1 or len(MULTI.get(tok, [])) > 1: REVIEW.append((tok, disp, g))
        return (tok, disp, g)
    return None

def gloss_token(tok, sent):
    """-> list of (hanzi, pinyin_display, gloss) or (punct,) """
    if all(ch in PUNCT or ch.isspace() for ch in tok):
        return [(tok,)]
    if re.fullmatch(r'[0-9A-Za-z%]+', tok):
        return [(tok,)]
    r = leaf(tok, sent)
    if r: return [r]
    # not glossable as a whole: greedy split into longest known sub-words
    out = []; i = 0
    while i < len(tok):
        done = False
        for j in range(len(tok), i, -1):
            sub = tok[i:j]
            if j - i == len(tok): continue
            r = leaf(sub, sent)
            if r: out.append(r); i = j; done = True; break
        if not done:
            ch = tok[i]
            UNK.append((ch, sent)); out.append((ch, ''.join(mark(s) for s in py_tokens(ch)), '?')); i += 1
    return out

def esc(s): return s.replace('|', '').replace(' / ', ', ').replace('/', ', ')

def encode(sent):
    toks = []
    for t in jieba.lcut(sent):
        for piece in gloss_token(t, sent):
            if len(piece) == 1: toks.append(esc(piece[0]))
            else: toks.append('%s/%s/%s' % (esc(piece[0]), esc(piece[1]), esc(piece[2])))
    return '|'.join(toks)

def js(s): return json.dumps(s, ensure_ascii=False)

if __name__ == '__main__':
    # existing sentences in the page, to avoid duplicates
    page = open('/home/claude/hsk-reader.html', encoding='utf-8').read()
    existing = set()
    for m in re.finditer(r'\[(\d),"([^"]+)","', page):
        existing.add(re.sub(r'/[^|]*', '', m.group(2)).replace('|', ''))
    lines = []
    n = 0
    for lv, L in ((1, L1), (2, L2), (3, L3), (4, L4), (5, L5), (6, L6)):
        seen = set()
        for zh, en in L:
            if zh in existing or zh in seen: continue
            seen.add(zh)
            lines.append('[%d,%s,%s]' % (lv, js(encode(zh)), js(en))); n += 1
    slines = []
    for lv, zt, et, sens, qs in STORIES:
        body = ',\n '.join('[%s,%s]' % (js(encode(zh)), js(en)) for zh, en in sens)
        qq = ',\n  '.join('[%s,%s,%d]' % (js(q), js(opts), a) for q, opts, a in qs)
        slines.append('[%d,%s,%s,[\n %s],\n [%s]]' % (lv, js(zt), js(et), body, qq))
    open('/home/claude/content/gen_out.js', 'w', encoding='utf-8').write(
        'RAW2=[\n' + ',\n'.join(lines) + '\n];\nSRAW2=[\n' + ',\n'.join(slines) + '\n];\n')
    seen = {}
    for h, p, g in REVIEW: seen.setdefault(h, (p, g))
    with open('/home/claude/content/review.txt', 'w', encoding='utf-8') as f:
        for h, (p, g) in sorted(seen.items()):
            f.write('%s\t%s\t%s\n' % (h, p, g))
    print('sentences', n, 'stories', len(slines), 'review', len(seen), 'unknown', len(UNK))
    for u in UNK[:40]: print('UNK', u)
