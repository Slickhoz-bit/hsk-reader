"""Encode batch sentences, grade on HSK 3.0, write batchA_sent_out.js with RAWB rows [lv, enc, en, l3]."""
import json, re, collections
import gen
from gen import encode, js, UNK, REVIEW
from grade3 import grade_sentence, level, words_of
from batchA_sent import L2S, L6S, L7S
page = open('/home/claude/hsk-reader.html', encoding='utf-8').read()
existing = set()
for m in re.finditer(r'\[(\d),"([^"]+)","', page):
    existing.add(re.sub(r'/[^|]*', '', m.group(2)).replace('|', ''))
rows = []; words = {}; dist = collections.Counter()
for lv, L in ((2, L2S), (6, L6S), (6, L7S)):
    for zh, en in L:
        if zh in existing: print('DUP', zh); continue
        e = encode(zh); l3 = grade_sentence(e)
        for h, g in words_of(e): words.setdefault(h, level(h, g))
        rows.append('[%d,%s,%s,%d]' % (lv, js(e), js(en), l3)); dist[(lv, l3)] += 1
open('batchA_sent_out.js', 'w', encoding='utf-8').write('RAWB=[\n' + ',\n'.join(rows) + '\n];\n')
json.dump(words, open('batchA_sent_words.json', 'w', encoding='utf-8'), ensure_ascii=False)
print('sentences', len(rows), sorted(dist.items()), 'unknown', len(UNK))
seen = {}
for h, p, g in REVIEW: seen.setdefault(h, (p, g))
print('review:', '; '.join('%s %s %s' % (h, p, g) for h, (p, g) in sorted(seen.items())))
for u in UNK: print('UNK', u)
