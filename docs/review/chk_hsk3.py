import json,csv,re,collections
C=json.load(open('/home/claude/review/content.json'))
RAW,SRAW,W3,WORDS=C['RAW'],C['SRAW'],C['W3'],C['WORDS']
LV={'一级':1,'二级':2,'三级':3,'四级':4,'五级':5,'六级':6,'高等':7}
syl={}
for row in csv.DictReader(open('/tmp/hsk30/cihui.csv',encoding='utf-8')):
    w=re.sub(r'[0-9０-９]+$','',row['词语']).strip();w=re.sub(r'（.*?）','',w)
    lv=LV.get(row['级别'].strip(),7)
    syl[w]=min(syl.get(w,99),lv)
# hanzi levels for fallback
hz={}
for row in csv.DictReader(open('/tmp/hsk30/hanzi.csv',encoding='utf-8')):
    k=[c for c in row.keys()]
    w=row[k[2]].strip() if len(k)>2 else ''
    lv=LV.get(row[k[1]].strip(),7) if len(k)>1 else 7
    if w: hz[w]=min(hz.get(w,99),lv)
print('syllabus words',len(syl),'hanzi',len(hz))
# W3 vs syllabus
mis=collections.Counter();ex=[]
notin=0;insyl=0
for w,l in W3.items():
    if w in syl:
        insyl+=1
        if syl[w]!=l: mis[(syl[w],l)]+=1; ex.append((w,syl[w],l))
    else: notin+=1
print('W3 words in syllabus:',insyl,'not in syllabus:',notin,'mismatches:',sum(mis.values()))
print('mismatch pattern (syllabus->W3):',mis.most_common(12))
print('examples:',ex[:40])
# how are off-syllabus words graded? distribution
d=collections.Counter(l for w,l in W3.items() if w not in syl);print('levels assigned to off-syllabus words:',sorted(d.items()))
# off-syllabus words with level 0 or 1?
print('off-syllabus examples L1-2:',[w for w,l in W3.items() if w not in syl and l<=2][:40])
# sentence l3 rule: max word level with one outlier per 8 words
def toks(s):
    out=[]
    for x in s.split('|'):
        p=x.split('/')
        if len(p)>2: out.append(p[0])
    return out
bad=0;ex2=[]
for i,r in enumerate(RAW):
    ws=toks(r[1]);l3=r[3] if len(r)>3 else r[0]
    lv=[W3.get(w,0) for w in ws]
    lv2=[x for x in lv if x>0]
    if not lv2: continue
    srt=sorted(lv2,reverse=True)
    allow=len(ws)//8
    rule=srt[allow] if allow<len(srt) else srt[-1]
    # alternative: outlier allowed only if n>=8
    if rule!=l3: bad+=1; ex2.append((i,l3,rule,srt[:4],len(ws)))
print('sentences where l3 != rule(max with one outlier per 8 words):',bad,'of',len(RAW));print(ex2[:30])
# alternate rule: no outliers
bad2=sum(1 for i,r in enumerate(RAW) if max([W3.get(w,0) for w in toks(r[1])]+[0])!=(r[3] if len(r)>3 else r[0]))
print('sentences where l3 != plain max:',bad2)
# Stories l3
for i,s in enumerate(SRAW):
    ws=[w for sen,en in s[3] for w in toks(sen)];lv=sorted([W3.get(w,0) for w in ws if W3.get(w,0)>0],reverse=True)
    l3=s[5] if len(s)>5 else s[0];allow=len(ws)//8;rule=lv[allow] if allow<len(lv) else lv[-1]
    if rule!=l3: print('story',i,'l3',l3,'rule',rule,'top',lv[:6],'n',len(ws))
