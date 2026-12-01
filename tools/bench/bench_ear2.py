"""Ear v2: restrict the tone model's posterior to the syllable's own final (x-ue → ve1..ve5) over its rime frames.
Compares with the plain 5-tone marginal used today. Reads bench-export.json + sylmap.json."""
import json,base64,numpy as np,onnxruntime as ort,sys,re
D='/home/claude/bench'
ex=json.load(open(sys.argv[1] if len(sys.argv)>1 else f'{D}/bench-export.json'));sylmap=json.load(open(f'{D}/sylmap.json'))
sess=ort.InferenceSession(f"{D}/tone/model.onnx",providers=["CPUExecutionProvider"]);vocab=json.load(open(f"{D}/tone/vocab.json"));inv={v:int(k) for k,v in vocab.items()}
CONS=set("f h k kʰ l m n p pʰ s t ts tsʰ tɕ tɕʰ tʰ x ɕ ʂ ʈʂ ʈʂʰ ʐ ɻ".split())
def post(pcm):
    x=(pcm-pcm.mean())/(pcm.std()+1e-7);lg=sess.run(None,{sess.get_inputs()[0].name:x[None,:].astype(np.float32)})[0][0];p=np.exp(lg-lg.max(-1,keepdims=True));return p/p.sum(-1,keepdims=True)
norm=lambda e:e.replace('h','').replace('0a','0').replace('0b','0')
stats={};sw={'n':0,'conf':0,'caught':0,'pass':0};old={'n':0,'agree':0,'conf':0,'confAgree':0};new={'n':0,'agree':0,'conf':0,'confAgree':0};byconf=[]
for c in ex.clips if hasattr(ex,'clips') else ex['clips']:
    if not c.get('syls'):continue
    sid=c['id'].split('-')[-1];sm=sylmap.get(sid)
    if not sm:continue
    pcm=np.frombuffer(base64.b64decode(c['wav']),dtype='<i2').astype(np.float32)/32768;p=post(pcm);T=p.shape[0]
    phones=c['align'].get('phones',[])
    for k,s in enumerate(c['syls']):
        fin=sm[k]['fin'] if sm[k] else None
        if not fin:continue
        # rime frames: drop the initial consonant's phone if the phones tier has it
        a,b=s['a'],min(T,s['b'])
        for ph in phones:
            pa,pb=int(round(ph['a']*100)),int(round(ph['b']*100))
            if pa<=a+1 and pb>a and ph['t'] in CONS and pb<b: a=pb;break
        if b-a<3:continue
        seg=p[a:b]
        ids=[inv.get(f"{fin}{t}") for t in range(1,6)]
        if any(i is None for i in ids):continue
        q=seg[:,ids].mean(0);q=q/(q.sum()+1e-9)
        best=int(np.argmax(q));t2=best+1 if best<4 else 0;conf=float(q[best]);margin=float(q[best]-np.sort(q)[-2])
        # old-style: 5-tone marginal over all finals, 30%..end of the syllable
        a0,b0=s['a'],min(T,s['b']);seg0=p[a0+int((b0-a0)*0.3):b0];m5=np.zeros(5)
        for name,idx in inv.items():
            if name[-1] in '12345' and name[0]!='[':m5[int(name[-1])-1]+=seg0[:,idx].mean() if len(seg0) else 0
        m5/=m5.sum()+1e-9;ob=int(np.argmax(m5));ot=ob+1 if ob<4 else 0;oconf=float(m5[ob]);omargin=float(m5[ob]-np.sort(m5)[-2])
        exp=norm(c['surf'][k]);is_wrong=c['reason']=='tts-wrong' and k==c['wrongAt'];truth=c['wrongTone'] if is_wrong else exp
        nxt=norm(c['surf'][k+1]) if k+1<len(c['surf']) else ''
        okn=str(t2)==str(truth) or (exp=='2' and not is_wrong and t2==3 and nxt=='3');oko=str(ot)==str(truth) or (exp=='2' and not is_wrong and ot==3 and nxt=='3')
        st=stats.setdefault(('sw→' if is_wrong else '')+str(truth),{'n':0,'new':0,'old':0,'newc':0,'newca':0});st['n']+=1;st['new']+=okn;st['old']+=oko
        if conf>=0.6 and margin>=0.25:st['newc']+=1;st['newca']+=okn
        new['n']+=1;new['agree']+=okn;old['n']+=1;old['agree']+=oko
        if conf>=0.6 and margin>=0.25:new['conf']+=1;new['confAgree']+=okn
        if oconf>=0.6 and omargin>=0.25:old['conf']+=1;old['confAgree']+=oko
        byconf.append((conf,okn))
        if is_wrong:
            sw['n']+=1
            if conf>=0.5:sw['conf']+=1;sw['caught']+=(str(t2)!=exp);sw['pass']+=(str(t2)==exp)
pct=lambda a,b:f"{round(100*a/b)}%" if b else '-'
print('truth      n   old-agree  new-agree  new-confident  agree|confident')
for k in sorted(stats):s=stats[k];print(f"{k:10}{s['n']:5}{pct(s['old'],s['n']):>10}{pct(s['new'],s['n']):>10}{pct(s['newc'],s['n']):>14}{pct(s['newca'],s['newc']):>16}")
print(f"\nOLD (5-tone marginal): agree {pct(old['agree'],old['n'])}, confident {pct(old['conf'],old['n'])}, agree|confident {pct(old['confAgree'],old['conf'])}")
print(f"NEW (own final, rime): agree {pct(new['agree'],new['n'])}, confident {pct(new['conf'],new['n'])}, agree|confident {pct(new['confAgree'],new['conf'])}")
print(f"swapped: {sw['n']} syllables, ear ≥0.5 conf on {pct(sw['conf'],sw['n'])}; of those caught {pct(sw['caught'],sw['conf'])}, let through {pct(sw['pass'],sw['conf'])}")
byconf.sort();import math
for lo,hi in [(0,0.4),(0.4,0.5),(0.5,0.6),(0.6,0.7),(0.7,0.8),(0.8,0.9),(0.9,1.01)]:
    xs=[ok for cf,ok in byconf if lo<=cf<hi];print(f"conf {lo:.1f}-{hi:.1f}: n {len(xs):5} agree {pct(sum(xs),len(xs))}")
