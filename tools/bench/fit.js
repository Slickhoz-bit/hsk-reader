// Fit data-driven tone templates (class means/SDs over detrended-semitone contours + duration) on TTS clips and evaluate
// the accept/reject judge on held-out voices. node fit.js bench-export.json [more exports...]
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync('/home/claude/hsk-reader.html','utf8');const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
const src=cut('const AN={','/* ---------- Cadence:').replace(/^const AU=/m,'var AU=').replace(/^let auResult/m,'var auResult');
const E={S:{sp:{}},console,Math,Float32Array,Uint8Array,Array,Object,String,Number};vm.createContext(E);vm.runInContext(src+'\nthis.anFrames=anFrames;this.anVoice=anVoice;this.anSpeaker=anSpeaker;this.anMedian=anMedian;',E);
const files=process.argv.slice(2);const clips=[];files.forEach(f=>JSON.parse(fs.readFileSync(f,'utf8')).clips.forEach(c=>clips.push(c)));
const pcmOf=c=>{const b=Buffer.from(c.wav,'base64'),n=b.length>>1,o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=b.readInt16LE(2*i)/32768;return o};
const norm=e=>e.replace('h','').replace(/^0.$/,'0');
/* ---- feature extraction: per utterance a linear pitch trend; per syllable a 10-point detrended-semitone contour + log duration ratio ---- */
function feats(c){const pcm=pcmOf(c),fr=E.anFrames(pcm,16000),vc=E.anVoice(fr);if(vc.first<0||!c.syls)return null;
  const pts=[];for(let i=0;i<fr.n;i++)if(vc.f0[i])pts.push([i,12*Math.log2(vc.f0[i]/100)]);if(pts.length<20)return null;
  const n=pts.length,mx=pts.reduce((a,p)=>a+p[0],0)/n,my=pts.reduce((a,p)=>a+p[1],0)/n;let sxy=0,sxx=0;pts.forEach(p=>{sxy+=(p[0]-mx)*(p[1]-my);sxx+=(p[0]-mx)**2});const slope=sxx?sxy/sxx:0;const trend=i=>my+slope*(i-mx);
  const ms=c.syls.map(s=>(s.b-s.a)*10).filter(x=>x>0).sort((a,b)=>a-b);const med=ms[Math.floor(ms.length/2)]||200;
  return c.syls.map((s,k)=>{let v=[];for(let i=s.a;i<s.b;i++)if(vc.f0[i])v.push(12*Math.log2(vc.f0[i]/100)-trend(i));const cov=s.b>s.a?v.length/(s.b-s.a):0;
    if(v.length<3||cov<0.35||(s.b-s.a)*10<50)return null;if(v.length>=8){const t=Math.max(1,Math.round(v.length*0.1));v=v.slice(t,v.length-t)}if(v.length>=5)v=v.map((x,i)=>i===0||i===v.length-1?x:[v[i-1],x,v[i+1]].sort((a,b)=>a-b)[1]);
    const out=[];for(let i=0;i<10;i++){const p=i*(v.length-1)/9,a=Math.floor(p),b=Math.min(v.length-1,a+1);out.push(v[a]+(v[b]-v[a])*(p-a))}
    return{c:out,dur:Math.log((s.b-s.a)*10/med),pos:k===0?0:k===c.syls.length-1?2:1}})}
/* ---- dataset ---- */
const rows=[];clips.forEach(c=>{const F=feats(c);if(!F)return;F.forEach((f,k)=>{if(!f)return;const isWrong=c.reason==='tts-wrong'&&k===c.wrongAt;const exp=c.surf[k];const truth=isWrong?(c.wrongTone==='0'?'0a':c.wrongTone==='3'?(k===c.syls.length-1?'3':'3h'):c.wrongTone):exp;
  rows.push({f,exp,truth,isWrong,next:c.surf[k+1]||'',talker:c.talker.model+'-'+c.talker.spk,id:c.id,k})})});
const talkers=[...new Set(rows.map(r=>r.talker))];console.log('syllables',rows.length,'talkers',talkers.join(' '));
/* ---- fit: class means and sds of the 11-dim feature (10 contour + dur) ---- */
const CLASSES=['1','2','3','3h','4','0a','0b'];
function fit(train){const M={};CLASSES.forEach(k=>{const rs=train.filter(r=>!r.isWrong&&r.truth===k);if(rs.length<8)return;const D=11;const mu=new Array(D).fill(0),sd=new Array(D).fill(0);rs.forEach(r=>{const v=r.f.c.concat([r.f.dur]);v.forEach((x,i)=>mu[i]+=x)});mu.forEach((x,i)=>mu[i]=x/rs.length);rs.forEach(r=>{const v=r.f.c.concat([r.f.dur]);v.forEach((x,i)=>sd[i]+=(x-mu[i])**2)});sd.forEach((x,i)=>sd[i]=Math.max(0.6,Math.sqrt(x/rs.length)));M[k]={mu,sd,n:rs.length}});return M}
function dist(M,k,f,wDur){const m=M[k];if(!m)return 99;let s=0;for(let i=0;i<10;i++)s+=Math.abs(f.c[i]-m.mu[i])/m.sd[i];const slope=(f.c[9]-f.c[0])-(m.mu[9]-m.mu[0]);return s/10+0.15*Math.abs(slope)/((m.sd[9]+m.sd[0])/2)+wDur*Math.abs(f.dur-m.mu[10])/m.sd[10]}
function judge(M,f,exp,P){const d={};CLASSES.forEach(k=>d[k]=dist(M,k,f,P.wDur));const e=d[exp]!=null?d[exp]:99;let best=null;const neutralOK=exp.startsWith('0')||f.dur<P.shortLog;
  CLASSES.forEach(k=>{if(k===exp||(exp==='3h'&&k==='3')||(exp==='3'&&k==='3h')||(exp.startsWith('0')&&k.startsWith('0')))return;if(k.startsWith('0')&&!neutralOK)return;if(!best||d[k]<d[best])best=k});
  const margin=e-(best?d[best]:99);return{ok:margin<=P.okM?true:margin>P.falseM?false:null,best,margin,e}}
function evaluate(M,test,P){const per={};let okR=0,nR=0,abR=0,caught=0,nW=0,passW=0,abW=0,cls=0,ncls=0;
  test.forEach(r=>{const v=judge(M,r.f,r.exp,P);if(!r.isWrong){nR++;const t=norm(r.exp);per[t]=per[t]||{n:0,ok:0,no:0,un:0};per[t].n++;if(v.ok===true){okR++;per[t].ok++}else if(v.ok===false)per[t].no++;else{abR++;per[t].un++}}
    else{nW++;if(v.ok===false)caught++;else if(v.ok===true)passW++;else abW++}
    // pure classification accuracy among the 5 base tones (0 merged)
    const d={};CLASSES.forEach(k=>d[k]=dist(M,k,r.f,P.wDur));let b=null;CLASSES.forEach(k=>{if(!b||d[k]<d[b])b=k});ncls++;if(norm(b)===norm(r.truth))cls++});
  return{acc:okR/nR,abst:abR/nR,caught:caught/nW,passW:passW/nW,abW:abW/nW,cls:cls/ncls,per,nR,nW}}
const pct=x=>Math.round(100*x)+'%';
function report(name,r){console.log(`${name}: correct accepted ${pct(r.acc)} (abstain ${pct(r.abst)}) of ${r.nR} · swapped caught ${pct(r.caught)} / let through ${pct(r.passW)} / abstain ${pct(r.abW)} of ${r.nW} · 5-way classification ${pct(r.cls)}`);
  console.log('   per tone: '+Object.keys(r.per).sort().map(t=>`${t}:${pct(r.per[t].ok/r.per[t].n)}/${pct(r.per[t].no/r.per[t].n)}/${pct(r.per[t].un/r.per[t].n)}`).join('  ')+'  (ok/wrong/unclear)')}
/* ---- leave-one-talker-out ---- */
const P={okM:0.3,falseM:0.8,wDur:0.5,shortLog:-0.35};
for(const P2 of [P,{...P,okM:0.4,falseM:1.0},{...P,okM:0.5,falseM:1.2},{...P,okM:0.6,falseM:1.4},{...P,okM:0.4,falseM:1.0,wDur:1.0}]){
  console.log('\nTONE_P',JSON.stringify(P2));let agg={acc:0,abst:0,caught:0,passW:0,abW:0,cls:0,n:0};
  for(const t of talkers){const train=rows.filter(r=>r.talker!==t),test=rows.filter(r=>r.talker===t);const M=fit(train);const r=evaluate(M,test,P2);report(' held-out '+t,r);['acc','abst','caught','passW','abW','cls'].forEach(k=>agg[k]+=r[k]);agg.n++}
  console.log(' MEAN: accepted',pct(agg.acc/agg.n),'abstain',pct(agg.abst/agg.n),'caught',pct(agg.caught/agg.n),'let through',pct(agg.passW/agg.n),'classification',pct(agg.cls/agg.n));}
// final templates on everything
const M=fit(rows);fs.writeFileSync('/home/claude/bench/templates.json',JSON.stringify(M,null,1));console.log('\ntemplates:');CLASSES.forEach(k=>M[k]&&console.log(k.padEnd(3),'n',M[k].n,'mu',M[k].mu.map(x=>x.toFixed(1)).join(' '),'| sd',M[k].sd.map(x=>x.toFixed(1)).join(' ')));
