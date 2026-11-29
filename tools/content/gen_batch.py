"""Encode a batch of stories (module given on the command line) with gen.py's pipeline, grade them on both scales,
and write <module>_out.js containing SRAWn rows [lv, zh, en, sens, qs, l3]."""
import sys, json, importlib
sys.argv += ['batchA'] if len(sys.argv) < 2 else []
mod = importlib.import_module(sys.argv[1])
import gen
from gen import encode, js, UNK, REVIEW
from grade3 import grade_story, level, words_of
rows = []; words = {}
QS = getattr(importlib.import_module(sys.argv[1] + '_qs'), 'QS', {}) if __import__('os').path.exists(sys.argv[1] + '_qs.py') else {}
for lv, zt, et, sens, qs in mod.STORIES:
    qs = QS.get(zt, qs)
    enc = [(encode(zh), en) for zh, en in sens]
    for e, _ in enc:
        for h, g in words_of(e): words.setdefault(h, level(h, g))
    l3 = grade_story([e for e, _ in enc])
    body = ',\n '.join('[%s,%s]' % (js(e), js(en)) for e, en in enc)
    qq = ',\n  '.join('[%s,%s,%d]' % (js(q), js(opts), a) for q, opts, a in qs)
    rows.append('[%d,%s,%s,[\n %s],\n [%s],%d]' % (lv, js(zt), js(et), body, qq, l3))
    print('%-14s hint %d -> HSK3.0 %d  (%d sentences, %d q)' % (zt, lv, l3, len(sens), len(qs)))
open(sys.argv[1] + '_out.js', 'w', encoding='utf-8').write('SRAWB=[\n' + ',\n'.join(rows) + '\n];\n')
json.dump(words, open(sys.argv[1] + '_words.json', 'w', encoding='utf-8'), ensure_ascii=False)
seen = {}
for h, p, g in REVIEW: seen.setdefault(h, (p, g))
with open(sys.argv[1] + '_review.txt', 'w', encoding='utf-8') as f:
    for h, (p, g) in sorted(seen.items()): f.write('%s\t%s\t%s\n' % (h, p, g))
print('stories', len(rows), 'words', len(words), 'review', len(seen), 'unknown', len(UNK))
for u in UNK[:60]: print('UNK', u)
