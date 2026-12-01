"""Generate a Speech-lab-style export from TTS voices: sentences (right + tone-swapped) × speakers × models,
each clip with the same aligner boundaries and tone-model marginals the phone produces.
usage: python3 bench_gen.py --pairs 40 --speakers 0,7,21,50 --out bench-export.json [--models aishell3,zhll]"""
import sherpa_onnx, numpy as np, json, sys, os, time, base64, argparse, onnxruntime as ort
D=os.path.dirname(os.path.abspath(__file__))
ap=argparse.ArgumentParser();ap.add_argument('--pairs',type=int,default=40);ap.add_argument('--speakers',default='0,7,21,50');ap.add_argument('--zhll',default='0,1,2,3,4');ap.add_argument('--out',default=f'{D}/bench-export.json');ap.add_argument('--models',default='aishell3,zhll');ap.add_argument('--offset',type=int,default=0)
A=ap.parse_args()
def tts_for(name):
    if name=='aishell3':
        m=f"{D}/vits-zh-aishell3";v=sherpa_onnx.OfflineTtsVitsModelConfig(model=f"{m}/vits-aishell3.onnx",lexicon=f"{m}/lexicon.txt",tokens=f"{m}/tokens.txt")
        return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=v,num_threads=4),rule_fsts=f"{m}/phone.fst,{m}/date.fst,{m}/number.fst",max_num_sentences=1))
    m=f"{D}/sherpa-onnx-vits-zh-ll";v=sherpa_onnx.OfflineTtsVitsModelConfig(model=f"{m}/model.onnx",lexicon=f"{m}/lexicon.txt",tokens=f"{m}/tokens.txt",dict_dir=f"{m}/dict")
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=v,num_threads=4),rule_fsts=f"{m}/phone.fst,{m}/date.fst,{m}/number.fst,{m}/new_heteronym.fst",max_num_sentences=1))
fc=sherpa_onnx.ForcedAlignerConfig();fc.model_dir=f"{D}/fa";fc.lexicon=f"{D}/fa/lexicon.txt";fa=sherpa_onnx.ForcedAligner(fc)
sess=ort.InferenceSession(f"{D}/tone/model.onnx",providers=["CPUExecutionProvider"]);vocab=json.load(open(f"{D}/tone/vocab.json"));inv={v:int(k) for k,v in vocab.items()}
def resample(x,sr,to=16000):
    if sr==to:return x.astype(np.float32)
    n=int(len(x)*to/sr);i=np.arange(n)*sr/to;a=np.floor(i).astype(int);b=np.minimum(a+1,len(x)-1);t=i-a;return (x[a]*(1-t)+x[b]*t).astype(np.float32)
def tone_marginals(pcm):
    x=(pcm-pcm.mean())/(pcm.std()+1e-7);logits=sess.run(None,{sess.get_inputs()[0].name:x[None,:].astype(np.float32)})[0][0]
    p=np.exp(logits-logits.max(-1,keepdims=True));p/=p.sum(-1,keepdims=True);tone=np.zeros((p.shape[0],5),np.float32)
    for name,idx in inv.items():
        if name[-1] in "12345" and name[0]!='[': tone[:,int(name[-1])-1]+=p[:,idx]
    return tone
sent=json.load(open(f"{D}/sentences.json"))
rights=[s for s in sent if s['wrongAt']<0];byid={s['id']:s for s in sent}
pairs=[];i=A.offset
while len(pairs)<A.pairs and i<len(rights):
    r=rights[i];wid='w'+r['id'][1:]
    if wid in byid:pairs.append((r,byid[wid]))
    i+=1
clips=[];t0=time.time();n=0
for mname in A.models.split(','):
    tts=tts_for(mname);spks=[int(x) for x in (A.speakers if mname=='aishell3' else A.zhll).split(',')]
    for spk in spks:
        for r,wr in pairs:
            for it in (r,wr):
                try:
                    a=tts.generate(it['spoken'],sid=spk,speed=1.0);pcm=resample(np.array(a.samples,dtype=np.float32),a.sample_rate)
                    if len(pcm)<1600:continue
                    st=fa.create_stream();st.accept_waveform(16000,pcm);res=fa.compute(st,it['text'])
                    tiers={tier.name:[{"t":iv.text,"a":round(iv.start,3),"b":round(iv.end,3)} for iv in tier.intervals] for tier in res.tiers}
                    words=[x for x in tiers.get('words',[]) if x['t'] and x['t']!='<eps>']
                    tm=tone_marginals(pcm)
                    al={"duration":res.duration,"words":tiers.get('words',[]),"phones":tiers.get('phones',[]),"tone":{"ms":10,"n":int(tm.shape[0]),"tone":[int(v) for v in np.round(tm*100).astype(int).flatten()]}}
                    chars=[x for x in words if any('一'<=c<='鿿' for c in x['t'])]
                    syls=[{"a":int(round(x['a']*100)),"b":int(round(x['b']*100))} for x in chars] if len(chars)==it['N'] else None
                    i16=np.clip(np.round(pcm*32767),-32768,32767).astype('<i2').tobytes()
                    clips.append({"id":f"{mname}-s{spk}-{it['id']}","t":"","src":"bench","reason":"tts-wrong" if it['wrongAt']>=0 else "tts-right","wrongAt":it['wrongAt'],"wrongTone":it.get('wrongTone'),"swap":it.get('swap'),"spoken":it['spoken'],"text":it['text'],"chars":it['chars'],"surf":it['surf'],"N":it['N'],"syls":syls,"align":al,"talker":{"model":mname,"spk":spk},"sr":16000,"dur":round(len(pcm)/16000,2),"wav":base64.b64encode(i16).decode()})
                    n+=1
                    if n%50==0:print(f"{n} clips, {time.time()-t0:.0f} s",flush=True)
                except Exception as e:print("skip",mname,spk,it['id'],e,flush=True)
json.dump({"kind":"hsk-reader-speech-lab","exported":"bench","page":0,"dev":"bench","tone_p":None,"speaker":None,"clips":clips},open(A.out,'w'))
print("wrote",len(clips),"clips to",A.out,f"in {time.time()-t0:.0f} s")
