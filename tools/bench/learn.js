#!/usr/bin/env node
/* Learned pitch judges vs the page's template judge, leave-one-voice-out on bench / Speech-lab exports.
 *
 *   node tools/bench/learn.js [--page index.html] [--out model.json] [--dump feats.json] exports...
 *
 * Features are exactly what the page computes per syllable (anFrames → anVoice → aligner boundaries → anRelAll):
 * the 10-point detrended contour in semitones (syl.rel), log duration ratio (syl.dlog), voicing coverage, plus context —
 * the previous and next syllables' contours and durations, position in the utterance — and, for the "pt" variants, the
 * pitch-target descriptor (onset / mid / offset means, slopes) the MDD literature prefers over 4-way categories.
 * Models (all dependency-free, trained here): class templates as the page has them (refit per fold), multinomial logistic
 * regression, and a one-hidden-layer MLP, each with and without context. Verdict = posterior of the expected surface tone
 * against the best competing tone with ok / unclear / wrong bands, swept per model on the training folds for the same
 * cost calibrate.js uses (false alarm 1, miss 1.5, abstain-on-good 0.25, abstain-on-wrong 0.5).
 */
const fs=require('fs'),path=require('path'),vm=require('vm');
const args=process.argv.slice(2);const opt={page:null,out:null,dump:null,files:[],seed:3,epochs:400,only:null,hidden:16,writePage:false,pick:null,fused:false,fusedOnly:false};
for(let i=0;i<args.length;i++){const a=args[i];if(a==='--page')opt.page=args[++i];else if(a==='--out')opt.out=args[++i];else if(a==='--dump')opt.dump=args[++i];else if(a==='--epochs')opt.epochs=+args[++i];else if(a==='--only')opt.only=args[++i].split(',');else if(a==='--hidden')opt.hidden=+args[++i];else if(a==='--write-page')opt.writePage=true;else if(a==='--fused')opt.fused=true;else if(a==='--fused-only'){opt.fused=true;opt.fusedOnly=true}else if(a==='--pick')opt.pick=args[++i];else opt.files.push(a)}
const here=path.resolve(__dirname,'..','..');opt.page=opt.page||process.env.HSK_PAGE||path.join(here,'app','src','main','assets','index.html');
const html=fs.readFileSync(opt.page,'utf8');const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
const src=cut('const AN={','/* ---------- Cadence:').replace(/^const AU=/m,'var AU=').replace(/^let auResult/m,'var auResult');
const E={S:{sp:{}},navigator:{},window:{},document:{documentElement:{dataset:{}}},console,Math,Float32Array,Uint8Array,Array,Object,String,Number,JSON};vm.createContext(E);
vm.runInContext(src+'\nthis.anFrames=anFrames;this.anVoice=anVoice;this.anSpeaker=anSpeaker;this.anRelAll=anRelAll;this.anTone=anTone;this.anSurface=anSurface;this.TONE_P=TONE_P;this.TONE_R=TONE_R;this.markShort=markShort;this.anToneRel=anToneRel;this.anToneFeat=anToneFeat;this.anToneModel=anToneModel;this.setToneM=function(m){TONE_M=m};',E);
function fnSource(name){const i=html.indexOf('function '+name+'(');if(i<0)return'';let j=i,depth=0,started=false;for(;j<html.length;j++){const ch=html[j];if(ch==='{'){depth++;started=true}else if(ch==='}'){depth--;if(started&&depth===0){j++;break}}}return html.slice(i,j)}
vm.runInContext(fnSource('earVerdict')+'\n'+fnSource('acousticFuse')+'\nfunction csSyl(){return null}function csToPy(){return ""}\nthis.earVerdict=earVerdict;this.acousticFuse=acousticFuse;',E);
const PAGE_R=JSON.parse(JSON.stringify(E.TONE_R));const SR=16000;const norm=e=>String(e).replace('h','').replace(/^0.$/,'0');
const CLASSES=['1','2','3','3h','4','0a','0b'];const CI={};CLASSES.forEach((k,i)=>CI[k]=i);

/* ---- load ---- */
const clips=[];for(const f of opt.files){let j;try{j=JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){continue}if(j.kind!=='hsk-reader-speech-lab')continue;j.clips.forEach(c=>{if(c.wav&&c.surf&&c.syls&&(c.reason==='tts-right'||c.reason==='tts-wrong'))clips.push(Object.assign({file:path.basename(f)},c))})}
const pcmOf=c=>{const b=Buffer.from(c.wav,'base64'),n=b.length>>1,o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=b.readInt16LE(2*i)/32768;return o};
const talkerOf=c=>c.talker?(c.talker.model?c.talker.model+'-'+c.talker.spk:String(c.talker.v)+'-'+c.talker.p+'-'+c.talker.r):c.file;
/* what the TTS actually said at the swapped syllable, as a surface class */
function truthClass(c,k){const exp=c.surf[k];if(!(c.reason==='tts-wrong'&&k===c.wrongAt))return exp;const t=String(c.wrongTone);
  if(t==='0')return exp.startsWith('0')?exp:(norm(c.surf[k-1]||'')==='3'?'0b':'0a');if(t==='3')return k===c.surf.length-1?'3':'3h';return t}

/* ---- per-syllable features through the page's own analysis ---- */
const rows=[];const CLIP={};
for(const c of clips){const pcm=pcmOf(c),fr=E.anFrames(pcm,SR),vc=E.anVoice(fr);if(vc.first<0)continue;const N=c.surf.length;if(c.syls.length<N)continue;
  const syls=c.syls.slice(0,N).map(s=>{const a=Math.max(0,Math.round(s.a)),b=Math.min(fr.n,Math.round(s.b));const f0=[];for(let i=a;i<b;i++)if(vc.f0[i])f0.push(vc.f0[i]);return{a,b,ms:(b-a)*10,f0,cov:b>a?f0.length/(b-a):0}});
  const sp=E.anSpeaker(vc.f0);if(!sp)continue;E.markShort(syls);E.anRelAll(fr,vc,syls);
  const lex=c.surf.map(e=>{const n=norm(e);return n==='0'?0:+n});CLIP[c.id]={syls,sp,surf:c.surf,lex,ear:c.align&&Array.isArray(c.align.ear)?c.align.ear:null,talker:talkerOf(c),truth:c.surf.map((_,k)=>!(c.reason==='tts-wrong'&&k===c.wrongAt))};
  syls.forEach((s,k)=>{if(!s.rel||s.cov<E.TONE_P.minCov||s.ms<E.TONE_P.minMs)return;
    const prev=syls[k-1]&&syls[k-1].rel?syls[k-1]:null,next=syls[k+1]&&syls[k+1].rel?syls[k+1]:null;
    rows.push({id:c.id,k,talker:talkerOf(c),exp:c.surf[k],truth:truthClass(c,k),isWrong:c.reason==='tts-wrong'&&k===c.wrongAt,
      rel:s.rel,dlog:s.dlog,cov:s.cov,ms:s.ms,short:!!s.short,pos:k===0?0:k===N-1?2:1,
      prev:prev?{rel:prev.rel,dlog:prev.dlog}:null,next:next?{rel:next.rel,dlog:next.dlog}:null,prevExp:c.surf[k-1]||null,nextExp:c.surf[k+1]||null,syl:s})})}
const talkers=[...new Set(rows.map(r=>r.talker))];
console.log(`clips ${clips.length} · syllables ${rows.length} (${rows.filter(r=>r.isWrong).length} swapped) · voices ${talkers.length}: ${talkers.join(' ')}`);
if(opt.dump)fs.writeFileSync(opt.dump,JSON.stringify(rows.map(r=>Object.assign({},r,{syl:undefined}))));

/* ---- feature sets: the page's own anToneFeat, so training and the page cannot drift ---- */
const FEAT={base:r=>E.anToneFeat(r.syl,'base'),pt:r=>E.anToneFeat(r.syl,'pt'),ctx:r=>E.anToneFeat(r.syl,'ctx'),ptctx:r=>E.anToneFeat(r.syl,'ptctx')};

/* ---- models: softmax regression and a 1-hidden-layer MLP, Adam, L2; standardised inputs ---- */
let seed=opt.seed;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
function standardiser(X){const D=X[0].length,mu=new Array(D).fill(0),sd=new Array(D).fill(0);X.forEach(x=>x.forEach((v,i)=>mu[i]+=v));mu.forEach((v,i)=>mu[i]=v/X.length);X.forEach(x=>x.forEach((v,i)=>sd[i]+=(v-mu[i])**2));sd.forEach((v,i)=>sd[i]=Math.sqrt(v/X.length)||1);return{mu,sd}}
const zs=(x,st)=>x.map((v,i)=>(v-st.mu[i])/st.sd[i]);
function softmax(z){const m=Math.max(...z);const e=z.map(v=>Math.exp(v-m));const s=e.reduce((a,b)=>a+b,0);return e.map(v=>v/s)}
function train(X,Y,W,hidden,epochs,l2){const D=X[0].length,K=CLASSES.length,H=hidden;const st=standardiser(X);const Xs=X.map(x=>zs(x,st));
  const init=(n,m)=>{const a=[];for(let i=0;i<n;i++){const r=[];for(let j=0;j<m;j++)r.push((rnd()*2-1)*Math.sqrt(6/(n+m)));a.push(r)}return a};
  const P=H?{W1:init(D,H),b1:new Array(H).fill(0),W2:init(H,K),b2:new Array(K).fill(0)}:{W2:init(D,K),b2:new Array(K).fill(0)};
  const flat=[];const reg=(arr,name)=>{if(Array.isArray(arr[0]))arr.forEach((r,i)=>r.forEach((_,j)=>flat.push({get:()=>P[name][i][j],set:v=>P[name][i][j]=v,g:0,m:0,v:0,w:true})));else arr.forEach((_,i)=>flat.push({get:()=>P[name][i],set:v=>P[name][i]=v,g:0,m:0,v:0,w:false}))};
  if(H){reg(P.W1,'W1');reg(P.b1,'b1')}reg(P.W2,'W2');reg(P.b2,'b2');
  const fwd=x=>{let h=x;if(H){h=P.b1.map((b,j)=>{let s=b;for(let i=0;i<D;i++)s+=x[i]*P.W1[i][j];return Math.tanh(s)})}const z=P.b2.map((b,k)=>{let s=b;for(let i=0;i<h.length;i++)s+=h[i]*P.W2[i][k];return s});return{h,p:softmax(z)}};
  const lr=0.02,b1=0.9,b2=0.999;let t=0;const n=X.length;
  for(let ep=0;ep<epochs;ep++){const gW2=P.W2.map(r=>r.map(()=>0)),gb2=P.b2.map(()=>0);const gW1=H?P.W1.map(r=>r.map(()=>0)):null,gb1=H?P.b1.map(()=>0):null;
    for(let s=0;s<n;s++){const x=Xs[s],{h,p}=fwd(x);const w=W[s];const dz=p.map((v,k)=>(v-(k===Y[s]?1:0))*w/n);
      for(let i=0;i<h.length;i++)for(let k=0;k<K;k++)gW2[i][k]+=h[i]*dz[k];dz.forEach((v,k)=>gb2[k]+=v);
      if(H){const dh=h.map((hv,j)=>{let s2=0;for(let k=0;k<K;k++)s2+=dz[k]*P.W2[j][k];return s2*(1-hv*hv)});for(let i=0;i<D;i++)for(let j=0;j<H;j++)gW1[i][j]+=x[i]*dh[j];dh.forEach((v,j)=>gb1[j]+=v)}}
    let gi=0;const step=(arr,g,isW)=>{if(Array.isArray(arr[0]))arr.forEach((r,i)=>r.forEach((_,j)=>{const f=flat[gi++];f.g=g[i][j]+(isW?l2*f.get():0)}));else arr.forEach((_,i)=>{const f=flat[gi++];f.g=g[i]})};
    if(H){step(P.W1,gW1,true);step(P.b1,gb1,false)}step(P.W2,gW2,true);step(P.b2,gb2,false);t++;
    flat.forEach(f=>{f.m=b1*f.m+(1-b1)*f.g;f.v=b2*f.v+(1-b2)*f.g*f.g;const mh=f.m/(1-Math.pow(b1,t)),vh=f.v/(1-Math.pow(b2,t));f.set(f.get()-lr*mh/(Math.sqrt(vh)+1e-8))})}
  return{P,st,H,D,predict:x=>fwd(zs(x,st)).p}}

/* ---- the page's template judge, refit on the fold (fit.js logic) so the comparison is fair ---- */
function fitTemplates(train){const M={};CLASSES.forEach(k=>{const rs=train.filter(r=>r.truth===k);if(rs.length<8)return;const mu=new Array(11).fill(0),sd=new Array(11).fill(0);rs.forEach(r=>{r.rel.concat([r.dlog]).forEach((x,i)=>mu[i]+=x)});mu.forEach((x,i)=>mu[i]=x/rs.length);rs.forEach(r=>{r.rel.concat([r.dlog]).forEach((x,i)=>sd[i]+=(x-mu[i])**2)});sd.forEach((x,i)=>sd[i]=Math.max(0.6,Math.sqrt(x/rs.length)));M[k]={mu,sd,n:rs.length}});return M}
function templateVerdict(M,r,P){Object.assign(E.TONE_R,M);const saved=Object.assign({},E.TONE_P);Object.assign(E.TONE_P,P);const v=E.anToneRel(r.syl,r.exp);Object.assign(E.TONE_P,saved);Object.assign(E.TONE_R,PAGE_R);return v}

/* ---- verdict from a posterior: expected class (3/3h, 0a/0b merged as the page does) vs best competitor ---- */
function post2verdict(p,r,B){const same=k=>k===r.exp||(r.exp==='3h'&&k==='3')||(r.exp==='3'&&k==='3h')||(r.exp.startsWith('0')&&k.startsWith('0'));
  const neutralOK=r.exp.startsWith('0')||r.short||(r.dlog!=null&&r.dlog<-0.35);
  let pe=0,pb=0,best=null;CLASSES.forEach((k,i)=>{if(same(k))pe+=p[i];else{if(k.startsWith('0')&&!neutralOK)return;if(p[i]>pb){pb=p[i];best=k}}});
  const lo=Math.log((pe+1e-6)/(pb+1e-6));return{ok:lo>=B.ok?true:lo<=B.no?false:null,closest:best,lo,pe,pb}}
function cost(vs){let fa=0,miss=0,ab=0,abBad=0,nR=0,nW=0,caught=0,okR=0;vs.forEach(({v,r})=>{if(!r.isWrong){nR++;if(v.ok===false)fa++;else if(v.ok===null)ab++;else okR++}else{nW++;if(v.ok===true)miss++;else if(v.ok===null)abBad++;else caught++}});return{cost:fa+1.5*miss+0.25*ab+0.5*abBad,fa,miss,ab,abBad,nR,nW,caught,okR}}
const BANDS=[];for(const ok of [0,0.3,0.6,1,1.5,2,3])for(const no of [-0.5,-1,-1.5,-2,-3,-4])BANDS.push({ok,no});
function sweepBands(score){let best=null;for(const B of BANDS){const s=score(B);if(!best||s.cost<best.s.cost)best={B,s}}return best}

/* bands (and template thresholds) are chosen on voices the model did not train on: an inner split of the training fold */
function innerSplit(tr){const ts=[...new Set(tr.map(r=>r.talker))];if(ts.length<3)return{fit:tr,val:tr};const val=new Set(ts.filter((_,i)=>i%3===1));return{fit:tr.filter(r=>!val.has(r.talker)),val:tr.filter(r=>val.has(r.talker))}}
/* ---- leave-one-voice-out ---- */
const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'–';
function lovo(name,build){const agg={fa:0,miss:0,ab:0,abBad:0,nR:0,nW:0,caught:0,okR:0,cls:0,ncls:0,cost:0};const perTone={};
  for(const t of talkers){const tr=rows.filter(r=>r.talker!==t),te=rows.filter(r=>r.talker===t);const m=build(tr);
    te.forEach(r=>{const v=m.verdict(r);if(!r.isWrong){const k=norm(r.exp);const a=perTone[k]=perTone[k]||{n:0,ok:0,no:0,un:0};a.n++;a[v.ok===true?'ok':v.ok===false?'no':'un']++}
      if(m.classify){agg.ncls++;if(norm(m.classify(r))===norm(r.truth))agg.cls++}});
    const s=cost(te.map(r=>({v:m.verdict(r),r})));['fa','miss','ab','abBad','nR','nW','caught','okR','cost'].forEach(k=>agg[k]+=s[k])}
  console.log(`${name.padEnd(22)} correct → ok ${pct(agg.okR,agg.nR)} wrong ${pct(agg.fa,agg.nR)} unclear ${pct(agg.ab,agg.nR)} | swapped → caught ${pct(agg.caught,agg.nW)} let through ${pct(agg.miss,agg.nW)} unclear ${pct(agg.abBad,agg.nW)} | cost/100 syl ${(100*agg.cost/(agg.nR+agg.nW)).toFixed(1)}`+(agg.ncls?` | 5-way ${pct(agg.cls,agg.ncls)}`:'')+'\n'+' '.repeat(23)+'per tone ok/wrong/unclear: '+Object.keys(perTone).sort().map(k=>`${k}:${Math.round(100*perTone[k].ok/perTone[k].n)}/${Math.round(100*perTone[k].no/perTone[k].n)}/${Math.round(100*perTone[k].un/perTone[k].n)}`).join(' '));
  return agg}

/* ---- the page's fusion (ear + pitch) replayed per clip with a given model, scored like calibrate.js ---- */
function fusedVerdicts(ci,model,bands){E.setToneM(model||null);Object.assign(E.TONE_R,model&&model.templates?model.templates:PAGE_R);const saved={mOk:E.TONE_P.mOk,mNo:E.TONE_P.mNo};if(bands){E.TONE_P.mOk=bands.ok;E.TONE_P.mNo=bands.no}
  const v=ci.syls.map((s,k)=>E.anTone(s,ci.surf[k],ci.sp));let out=v.map(x=>x.ok);
  if(ci.ear){const tones=v.map((r,k)=>({k,exp:ci.surf[k],ok:r.ok,closest:r.closest,margin:r.margin,mlo:r.mlo}));try{E.acousticFuse(null,{syl:ci.lex.map(t=>({tone:t,py:''}))},tones,ci.ear);out=tones.map(t=>t.ok)}catch(e){}}
  Object.assign(E.TONE_P,saved);E.setToneM(null);Object.assign(E.TONE_R,PAGE_R);return out}
function fusedCost(ids,model,bands){let fa=0,miss=0,ab=0,abBad=0,nR=0,nW=0,caught=0,okR=0;ids.forEach(id=>{const ci=CLIP[id];const v=fusedVerdicts(ci,model,bands);v.forEach((ok,k)=>{if(ci.truth[k]){nR++;if(ok===false)fa++;else if(ok===null)ab++;else okR++}else{nW++;if(ok===true)miss++;else if(ok===null)abBad++;else caught++}})});return{cost:fa+1.5*miss+0.25*ab+0.5*abBad,fa,miss,ab,abBad,nR,nW,caught,okR}}
function fusedLovo(name,buildModel){const agg={fa:0,miss:0,ab:0,abBad:0,nR:0,nW:0,caught:0,okR:0,cost:0};
  for(const t of talkers){const trIds=Object.keys(CLIP).filter(id=>CLIP[id].talker!==t),teIds=Object.keys(CLIP).filter(id=>CLIP[id].talker===t);const m=buildModel(rows.filter(r=>r.talker!==t),trIds);const s=fusedCost(teIds,m.model,m.bands);Object.keys(agg).forEach(k=>agg[k]+=s[k])}
  console.log(`FUSED ${name.padEnd(16)} correct → ok ${pct(agg.okR,agg.nR)} wrong ${pct(agg.fa,agg.nR)} unclear ${pct(agg.ab,agg.nR)} | swapped → caught ${pct(agg.caught,agg.nW)} let through ${pct(agg.miss,agg.nW)} unclear ${pct(agg.abBad,agg.nW)} | cost/100 syl ${(100*agg.cost/(agg.nR+agg.nW)).toFixed(1)}`);return agg}
const results={};
/* 0. the page as shipped (its TONE_R, its TONE_P) — no refit, so this is the true current behaviour on held-out = all voices */
if(!opt.fusedOnly&&(!opt.only||opt.only.includes('page'))){const M=JSON.parse(JSON.stringify(E.TONE_R)),P=Object.assign({},E.TONE_P);results['page-as-is']=lovo('page as shipped',()=>({verdict:r=>templateVerdict(M,r,P)}))}
/* 1. templates refit per fold, bands swept on the fold */
if(!opt.fusedOnly&&(!opt.only||opt.only.includes('templates')))results['templates']=lovo('templates (refit)',tr0=>{const {fit:tr,val}=innerSplit(tr0);const M=fitTemplates(tr);const sw=(()=>{let best=null;for(const relOk of [0.2,0.3,0.4,0.5,0.6])for(const relFalse of [0.8,1,1.2,1.5,2]){const P=Object.assign({},E.TONE_P,{relOk,relFalse});const s=cost(val.map(r=>({v:templateVerdict(M,r,P),r})));if(!best||s.cost<best.s.cost)best={P,s}}return best})();
  return{verdict:r=>templateVerdict(M,r,sw.P),classify:r=>{const saved=Object.assign({},E.TONE_R);Object.assign(E.TONE_R,M);let b=null,bd=1e9;CLASSES.forEach(k=>{const d=(()=>{const m=M[k];if(!m)return 99;let s=0;for(let i=0;i<10;i++)s+=Math.abs(r.rel[i]-m.mu[i])/m.sd[i];return s/10})();if(d<bd){bd=d;b=k}});Object.assign(E.TONE_R,saved);return b}}});
/* 2..: learned */
function learned(featName,hidden,l2){return tr0=>{const {fit:tr,val}=innerSplit(tr0);let F=FEAT[featName];if(featName==='stack'){const M=fitTemplates(tr);F=r=>{Object.assign(E.TONE_R,M);const f=E.anToneFeat(r.syl,'stack');Object.assign(E.TONE_R,PAGE_R);return f}}const X=tr.map(F),Y=tr.map(r=>CI[r.truth]);
  // class balance: weight each class to equal total mass; swapped syllables count as their realised tone
  const cnt={};Y.forEach(y=>cnt[y]=(cnt[y]||0)+1);const W=Y.map(y=>Y.length/(CLASSES.length*cnt[y]));
  const m=train(X,Y,W,hidden,opt.epochs,l2);const posts=val.map(r=>m.predict(F(r)));
  const sw=sweepBands(B=>cost(val.map((r,i)=>({v:post2verdict(posts[i],r,B),r}))));
  return{verdict:r=>post2verdict(m.predict(F(r)),r,sw.B),classify:r=>{const p=m.predict(F(r));let b=0;p.forEach((v,i)=>{if(v>p[b])b=i});return CLASSES[b]},model:m,bands:sw.B,feat:featName}}}
const RUNS={'lr-base':['LR 11 feats','base',0],'lr-pt':['LR pitch-targets','pt',0],'lr-ctx':['LR + context','ctx',0],'lr-ptctx':['LR pitch-targets+ctx','ptctx',0],'mlp-ctx':['MLP + context','ctx',opt.hidden],'mlp-ptctx':['MLP pt+ctx','ptctx',opt.hidden],'mlp-stack':['MLP ctx+template dists','stack',opt.hidden]};
for(const [key,[name,feat,hidden]] of Object.entries(RUNS)){if(opt.fusedOnly||(opt.only&&!opt.only.includes(key)))continue;results[key]=lovo(name+(hidden?' h'+hidden:''),learned(feat,hidden,1e-3))}

if(opt.fused){const hasEar=Object.values(CLIP).some(c=>c.ear);console.log('\nfused (ear '+(hasEar?'present':'absent')+'), leave-one-voice-out:');
  results['fused-page']=fusedLovo('page as shipped',()=>({model:null,bands:null}));
  const FB=[];for(const ok of [0.5,1,1.5,2,99])for(const no of [-1,-1.5,-2,-3,-4,-99])FB.push({ok,no});
  for(const [key,[name,feat,hidden]] of Object.entries(RUNS)){if(opt.only&&!opt.only.includes(key))continue;
    results['fused-'+key]=fusedLovo(name,(tr0)=>{const {fit:tr,val}=innerSplit(tr0);let F=FEAT[feat];let T=null;if(feat==='stack'){T=fitTemplates(tr);F=r=>{Object.assign(E.TONE_R,T);const f=E.anToneFeat(r.syl,'stack');Object.assign(E.TONE_R,PAGE_R);return f}}
      const X=tr.map(F),Y=tr.map(r=>CI[r.truth]);const cnt={};Y.forEach(y=>cnt[y]=(cnt[y]||0)+1);const W=Y.map(y=>Y.length/(CLASSES.length*cnt[y]));const m=train(X,Y,W,hidden,opt.epochs,1e-3);
      const model={feat,hidden,mu:m.st.mu,sd:m.st.sd,W1:m.P.W1||null,b1:m.P.b1||null,W2:m.P.W2,b2:m.P.b2,templates:T};
      const valIds=[...new Set(val.map(r=>r.id))];let best=null;for(const B of FB){const s=fusedCost(valIds,model,B);if(!best||s.cost<best.s.cost)best={B,s}}return{model,bands:best.B}})}}
/* ---- the winner on everything, exported for the page (--out model.json; --write-page puts it into TONE_M and, for stack, TONE_R) ---- */
if(opt.out||opt.writePage){const order=Object.entries(results).filter(([k])=>/^(fused-)?(lr|mlp)/.test(k)).sort((a,b)=>a[1].cost-b[1].cost);const winner=(opt.pick||order[0][0]).replace(/^fused-/,'');const featName=winner.split('-')[1],hidden=winner.startsWith('mlp')?opt.hidden:0;
  const m=learned(featName,hidden,1e-3)(rows);const T=featName==='stack'?fitTemplates(rows):null;if(T)Object.assign(E.TONE_R,T);
  const r4=x=>Array.isArray(x)?x.map(r4):+x.toFixed(4);
  const out={feat:featName,hidden,mu:r4(m.model.st.mu),sd:r4(m.model.st.sd),W1:m.model.P.W1?r4(m.model.P.W1):null,b1:m.model.P.b1?r4(m.model.P.b1):null,W2:r4(m.model.P.W2),b2:r4(m.model.P.b2),bands:m.bands,trained:{syllables:rows.length,voices:talkers.length,clips:clips.length,date:new Date().toISOString().slice(0,10)}};
  if(opt.fused){ /* the bands that matter are the fusion's: sweep mOk/mNo by the fused cost on voices the final model did not train on (inner split of everything) */
    const {val}=innerSplit(rows);const valIds=[...new Set(val.map(r=>r.id))];const FB=[];for(const ok of [0.5,1,1.5,2,99])for(const no of [-1,-1.5,-2,-3,-4,-99])FB.push({ok,no});
    const mdl=Object.assign({},out,{templates:T});let best=null;for(const B of FB){const s=fusedCost(valIds,mdl,B);if(!best||s.cost<best.s.cost)best={B,s}}const base=fusedCost(valIds,null,null);
    out.bands=best.B;m.bands=best.B;console.log('fused bands on held-in voices',JSON.stringify(best.B),'cost',best.s.cost.toFixed(1),'(page',base.cost.toFixed(1)+')')}
  // the page's forward pass must reproduce the trainer's
  let maxd=0;rows.slice(0,200).forEach(r=>{const a=m.model.predict((featName==='stack'?(x=>E.anToneFeat(x.syl,'stack')):FEAT[featName])(r)),b=E.anToneModel(r.syl,out);a.forEach((v,i)=>maxd=Math.max(maxd,Math.abs(v-b[i])))});
  console.log('\nwinner',winner,'bands',JSON.stringify(m.bands),'page forward pass max |Δp|',maxd.toExponential(1),'(rounded weights)');
  if(opt.out)fs.writeFileSync(opt.out,JSON.stringify(out));
  if(opt.writePage){let page=html.replace(/let TONE_M=(null|\{[^\n]*\});/,'let TONE_M='+JSON.stringify(out)+';');if(!/let TONE_M=\{/.test(page))throw new Error('TONE_M not found in page');
    if(T){const TR={};CLASSES.forEach(k=>{if(T[k])TR[k]={mu:r4(T[k].mu).map(x=>+x.toFixed(1)),sd:r4(T[k].sd).map(x=>+x.toFixed(1))}});page=page.replace(/const TONE_R=\{[^\n]*\};/,'const TONE_R='+JSON.stringify(TR)+';')}
    page=page.replace(/(mOk:)[-\d.]+(,mNo:)[-\d.]+/,`$1${m.bands.ok}$2${m.bands.no}`);
    fs.writeFileSync(opt.page,page);console.log('wrote TONE_M'+(T?' and TONE_R':'')+' and mOk/mNo into',opt.page)}}
