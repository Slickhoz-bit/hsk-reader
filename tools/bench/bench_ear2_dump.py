"""Dump final-restricted ear posteriors per syllable: {clipId:[[p1,p2,p3,p4,p0]|null,...]}"""
import json,base64,numpy as np,onnxruntime as ort,sys
D='/home/claude/bench';ex=json.load(open(sys.argv[1]));sylmap=json.load(open(f'{D}/sylmap.json'))
sess=ort.InferenceSession(f"{D}/tone/model.onnx",providers=["CPUExecutionProvider"]);vocab=json.load(open(f"{D}/tone/vocab.json"));inv={v:int(k) for k,v in vocab.items()}
CONS=set("f h k kʰ l m n p pʰ s t ts tsʰ tɕ tɕʰ tʰ x ɕ ʂ ʈʂ ʈʂʰ ʐ ɻ".split())
def post(pcm):
    x=(pcm-pcm.mean())/(pcm.std()+1e-7);lg=sess.run(None,{sess.get_inputs()[0].name:x[None,:].astype(np.float32)})[0][0];p=np.exp(lg-lg.max(-1,keepdims=True));return p/p.sum(-1,keepdims=True)
out={}
for c in ex['clips']:
    if not c.get('syls'):continue
    sid=c['id'].split('-')[-1];sm=sylmap.get(sid)
    if not sm:continue
    pcm=np.frombuffer(base64.b64decode(c['wav']),dtype='<i2').astype(np.float32)/32768;p=post(pcm);T=p.shape[0];phones=c['align'].get('phones',[])
    res=[]
    for k,s in enumerate(c['syls']):
        fin=sm[k]['fin'] if sm[k] else None
        if not fin:res.append(None);continue
        a,b=s['a'],min(T,s['b'])
        for ph in phones:
            pa,pb=int(round(ph['a']*100)),int(round(ph['b']*100))
            if pa<=a+1 and pb>a and ph['t'] in CONS and pb<b:a=pb;break
        ids=[inv.get(f"{fin}{t}") for t in range(1,6)]
        if b-a<3 or any(i is None for i in ids):res.append(None);continue
        q=p[a:b][:,ids].mean(0);q=q/(q.sum()+1e-9);res.append([round(float(x),3) for x in q])
    out[c['id']]=res
json.dump(out,open(sys.argv[2],'w'));print('ear2 for',len(out),'clips')
