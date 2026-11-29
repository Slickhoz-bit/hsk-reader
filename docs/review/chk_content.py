import json,csv,random,re,unicodedata,sys
from pycccedict.cccedict import CcCedict
cc=CcCedict()
C=json.load(open('/home/claude/review/content.json'))
RAW,SRAW,W3,WORDS=C['RAW'],C['SRAW'],C['W3'],C['WORDS']
# syllabus
syl={}  # word -> (level, [pinyin])
LV={'一级':1,'二级':2,'三级':3,'四级':4,'五级':5,'六级':6,'高等':7}
for row in csv.DictReader(open('/tmp/hsk30/cihui.csv',encoding='utf-8')):
    w=re.sub(r'[0-9０-９]+$','',row['词语']).strip()
    w=re.sub(r'（.*?）','',w)
    lv=LV.get(row['级别'].strip(),None)
    if lv is None: lv=7
    e=syl.setdefault(w,[99,[]]);e[0]=min(e[0],lv);e[1].append(row['拼音'].strip())
def strip_tone(p): return ''.join(c for c in unicodedata.normalize('NFD',p) if not unicodedata.combining(c)).lower().replace(' ','')
def num2mark(p):
    # cedict numbered -> tone marks
    out=[]
    for s in p.lower().split():
        m=re.match(r'([a-zü:]+)([1-5])$',s)
        if not m: out.append(s);continue
        base,t=m.group(1).replace('u:','ü'),int(m.group(2))
        if t==5: out.append(base);continue
        marks={1:'̄',2:'́',3:'̌',4:'̀'}
        # placement: a,e,o(u) priority; else last vowel
        for v in ['a','e']:
            if v in base: i=base.index(v);out.append(unicodedata.normalize('NFC',base[:i+1]+marks[t]+base[i+1:]));break
        else:
            if 'ou' in base: i=base.index('o');out.append(unicodedata.normalize('NFC',base[:i+1]+marks[t]+base[i+1:]))
            else:
                vs=[i for i,c in enumerate(base) if c in 'aeiouü']
                i=vs[-1];out.append(unicodedata.normalize('NFC',base[:i+1]+marks[t]+base[i+1:]))
    return ''.join(out)
def norm(p): return unicodedata.normalize('NFC',p.replace(' ','').replace("'",'').lower())
def cedict_readings(w):
    try:
        es=cc.get_entries(w) if hasattr(cc,'get_entries') else None
    except Exception: es=None
    if es is None:
        e=cc.get_entry(w); es=[e] if e else []
    outs=[]
    for e in es:
        if not e: continue
        outs.append((num2mark(e.get('pinyin','')),e.get('definitions',[])))
    return outs
def check_tok(h,p,m):
    issues=[]
    if not p: return issues
    r=cedict_readings(h)
    sylp=syl.get(h,[None,[]])[1]
    cands=set(norm(x[0]) for x in r)|set(norm(x) for x in sylp)
    # allow tone sandhi for 一/不 and neutral tone variants
    pn=norm(p)
    ok = pn in cands or strip_tone(pn) in set(strip_tone(c) for c in cands)
    if not ok and (h in ('一','不') or h.startswith('一') or h.startswith('不')): ok = strip_tone(pn) in set(strip_tone(c) for c in cands)
    if not ok and not cands: issues.append(f'{h}/{p}: not in CEDICT or syllabus (gloss "{m}")')
    elif not ok: issues.append(f'{h}/{p}: pinyin mismatch; CEDICT/syllabus has {sorted(cands)[:4]} (gloss "{m}")')
    elif pn not in cands and strip_tone(pn) in set(strip_tone(c) for c in cands) and h not in ('一','不'):
        issues.append(f'{h}/{p}: TONE differs from {sorted(cands)[:4]} (gloss "{m}")')
    return issues
def toks(s):
    out=[]
    for x in s.split('|'):
        p=x.split('/')
        if len(p)>2: out.append((p[0],p[1],'/'.join(p[2:])))
        else: out.append((p[0],'',''))
    return out
random.seed(20261128)
idx=random.sample(range(len(RAW)),25)
print('== 25 random sentences ==')
tot=0
for i in idx:
    r=RAW[i];ts=toks(r[1]);zh=''.join(t[0] for t in ts)
    iss=[]
    for h,p,m in ts: iss+=check_tok(h,p,m)
    tot+=len(iss)
    print(f's{i} L{r[0]}/L3={r[3] if len(r)>3 else "-"} {zh} — {r[2]}' + (('\n    '+'\n    '.join(iss)) if iss else '  OK'))
print('issues in sample:',tot)
sidx=random.sample(range(len(SRAW)),2)
print('\n== 2 random stories ==')
for i in sidx:
    s=SRAW[i];print(f't{i} L{s[0]} {s[1]} — {s[2]}  sentences={len(s[3])} qs={len(s[4])}')
    for si,(sen,en) in enumerate(s[3]):
        ts=toks(sen);zh=''.join(t[0] for t in ts);iss=[]
        for h,p,m in ts: iss+=check_tok(h,p,m)
        print(f'   [{si}] {zh}\n        {en}'+(('\n        '+'\n        '.join(iss)) if iss else ''))
    for q in s[4]: print('   Q:',q[0],'| opts:',q[1],'| ans idx',q[2],'=>',q[1][q[2]])
# all question answer indices valid?
print('\n== all stories: answer index sanity ==')
for i,s in enumerate(SRAW):
    for qi,q in enumerate(s[4]):
        if not (0<=q[2]<len(q[1])): print('BAD index',i,qi,q)
        if len(set(q[1]))<len(q[1]): print('dup options',i,qi,q[1])
    # answer position distribution
dist={}
for s in SRAW:
    for q in s[4]: dist[q[2]]=dist.get(q[2],0)+1
print('answer position distribution:',dist)
# longest-option giveaway: is the correct option the longest more often than chance?
lon=0;n=0
for s in SRAW:
    for q in s[4]:
        n+=1;L=[len(o) for o in q[1]]
        if L[q[2]]==max(L) and L.count(max(L))==1: lon+=1
print(f'correct option is uniquely the longest in {lon}/{n} questions')
