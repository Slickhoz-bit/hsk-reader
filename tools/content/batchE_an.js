/* ---------- Audio capture and analysis: pitch (YIN), voicing, pauses, syllables, speaker-normalised tone levels ---------- */
const AN={SR:16000,HOP:160,WIN:512,TMIN:32,TMAX:267};   // 10 ms hop, 32 ms window, 60–500 Hz
const AU={ctx:null,stream:null,proc:null,src:null,gain:null,chunks:[],n:0,on:false,level:0,max:40,onLevel:null,err:""};
function auSupported(){try{return !!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&(window.AudioContext||window.webkitAudioContext))}catch(e){return false}}
async function auStart(onLevel){
  if(AU.on)return true;AU.err="";
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    const AC=window.AudioContext||window.webkitAudioContext;const ctx=new AC();try{await ctx.resume()}catch(e){}
    const src=ctx.createMediaStreamSource(stream),proc=ctx.createScriptProcessor(2048,1,1),gain=ctx.createGain();gain.gain.value=0;
    AU.ctx=ctx;AU.stream=stream;AU.proc=proc;AU.src=src;AU.gain=gain;AU.chunks=[];AU.n=0;AU.on=true;AU.onLevel=onLevel||null;
    proc.onaudioprocess=e=>{if(!AU.on)return;const d=e.inputBuffer.getChannelData(0);AU.chunks.push(new Float32Array(d));AU.n+=d.length;let s=0;for(let i=0;i<d.length;i++)s+=d[i]*d[i];AU.level=Math.sqrt(s/d.length);if(AU.onLevel)AU.onLevel(AU.level);if(AU.n>AU.max*ctx.sampleRate)auStop()};
    src.connect(proc);proc.connect(gain);gain.connect(ctx.destination);
    return true;
  }catch(e){AU.err=(e&&(e.name==="NotAllowedError"||e.name==="SecurityError"))?"not_granted":(e&&e.name==="NotFoundError")?"no_mic":"error";AU.on=false;return false}
}
let auResult=null;
function auStop(){
  if(!AU.on)return auResult;AU.on=false;
  const sr=AU.ctx?AU.ctx.sampleRate:AN.SR;const n=AU.n;const pcm=new Float32Array(n);let o=0;AU.chunks.forEach(c=>{pcm.set(c,o);o+=c.length});
  try{AU.proc.disconnect();AU.src.disconnect();AU.gain.disconnect()}catch(e){}try{AU.stream.getTracks().forEach(t=>t.stop())}catch(e){}try{AU.ctx.close()}catch(e){}
  AU.chunks=[];AU.ctx=null;AU.stream=null;AU.proc=null;AU.src=null;AU.gain=null;
  auResult={pcm:sr===AN.SR?pcm:anResample(pcm,sr,AN.SR),sr:AN.SR};auResult.dur=auResult.pcm.length/AN.SR;return auResult;
}
function anResample(x,from,to){const r=from/to,n=Math.floor(x.length/r),y=new Float32Array(n),k=Math.max(1,Math.round(r));for(let i=0;i<n;i++){const c=i*r;let s=0,m=0;for(let j=0;j<k;j++){const q=Math.floor(c)+j;if(q<x.length){s+=x[q];m++}}y[i]=m?s/m:0}return y}
/* per-frame RMS (dB) and YIN pitch */
function anFrames(pcm,sr){
  sr=sr||AN.SR;const hop=AN.HOP,W=AN.WIN,tmax=AN.TMAX,tmin=AN.TMIN,need=W+tmax;const n=Math.max(0,Math.floor((pcm.length-need)/hop)+1);
  const db=new Float32Array(n),f0=new Float32Array(n),cl=new Float32Array(n),d=new Float32Array(tmax+1);
  for(let i=0;i<n;i++){const o=i*hop;let s=0;for(let j=0;j<W;j++)s+=pcm[o+j]*pcm[o+j];const rms=Math.sqrt(s/W);db[i]=20*Math.log10(rms+1e-6);
    if(db[i]<-60){f0[i]=0;cl[i]=0;continue}
    // YIN difference function + cumulative mean normalisation
    let run=0;d[0]=1;for(let t=1;t<=tmax;t++){let acc=0;for(let j=0;j<W;j++){const v=pcm[o+j]-pcm[o+j+t];acc+=v*v}run+=acc;d[t]=acc*t/(run||1e-9)}
    let best=-1,bv=1;for(let t=tmin;t<=tmax;t++){if(d[t]<0.3){let m=t;while(m+1<=tmax&&d[m+1]<d[m])m++;best=m;bv=d[m];break}}
    if(best<0){for(let t=tmin;t<=tmax;t++)if(d[t]<bv){bv=d[t];best=t}}
    if(best>0){let t=best;if(t>tmin&&t<tmax){const a=d[t-1],b=d[t],c=d[t+1],den=a-2*b+c;if(Math.abs(den)>1e-9)t=t-(c-a)/(2*den)}f0[i]=sr/t;cl[i]=1-bv}else{f0[i]=0;cl[i]=0}}
  return{n,hop,sr,db,f0,cl};
}
const anMedian=a=>{if(!a.length)return 0;const b=[...a].sort((x,y)=>x-y);return b[b.length>>1]};
const anPct=(a,p)=>{if(!a.length)return 0;const b=[...a].sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.max(0,Math.round(p*(b.length-1))))]};
/* voicing (clarity + energy), median smoothing, octave-jump repair; speech mask and pauses */
function anVoice(fr){
  const n=fr.n,floor=anPct(Array.from(fr.db),0.1),peak=anPct(Array.from(fr.db),0.97);
  const thr=Math.max(floor+8,peak-32),vthr=Math.max(floor+10,peak-30);
  const speech=new Uint8Array(n),voiced=new Uint8Array(n),f0=new Float32Array(n);
  for(let i=0;i<n;i++){speech[i]=fr.db[i]>thr?1:0;voiced[i]=(fr.cl[i]>=0.55&&fr.db[i]>vthr&&fr.f0[i]>0)?1:0;f0[i]=voiced[i]?fr.f0[i]:0}
  // drop voiced islands shorter than 3 frames, fill 1–2 frame holes
  for(let i=0;i<n;){if(!voiced[i]){i++;continue}let j=i;while(j<n&&voiced[j])j++;if(j-i<3)for(let k=i;k<j;k++){voiced[k]=0;f0[k]=0}i=j}
  for(let i=1;i<n-2;i++){if(!voiced[i]&&voiced[i-1]&&(voiced[i+1]||voiced[i+2])){voiced[i]=1;f0[i]=f0[i-1]}}
  // median filter (5) within voiced runs + octave repair
  const out=new Float32Array(n);for(let i=0;i<n;i++){if(!voiced[i]){out[i]=0;continue}const w=[];for(let k=-2;k<=2;k++){const q=i+k;if(q>=0&&q<n&&voiced[q])w.push(f0[q])}out[i]=anMedian(w)}
  for(let i=1;i<n;i++){if(out[i]&&out[i-1]){const r=out[i]/out[i-1];if(r>1.8&&r<2.2)out[i]/=2;else if(r>0.45&&r<0.55)out[i]*=2}}
  // speech mask: close gaps < 80 ms, drop islands < 60 ms
  for(let i=0;i<n;){if(speech[i]){i++;continue}let j=i;while(j<n&&!speech[j])j++;if(i>0&&j<n&&j-i<8)for(let k=i;k<j;k++)speech[k]=1;i=j}
  for(let i=0;i<n;){if(!speech[i]){i++;continue}let j=i;while(j<n&&speech[j])j++;if(j-i<6)for(let k=i;k<j;k++)speech[k]=0;i=j}
  let first=-1,last=-1;for(let i=0;i<n;i++)if(speech[i]){if(first<0)first=i;last=i}
  const pauses=[],micro=[];if(first>=0){for(let i=first;i<=last;){if(speech[i]){i++;continue}let j=i;while(j<=last&&!speech[j])j++;const ms=(j-i)*10;if(ms>=250)pauses.push({a:i,b:j,ms});else if(ms>=80)micro.push({a:i,b:j,ms});i=j}}
  return{speech,voiced,f0:out,first,last,pauses,micro,floor,peak};
}
/* speaker normalisation: semitones re the speaker's median; 5-level T value from the speaker's 5th–95th percentile range */
function anSpeaker(f0s){const v=Array.from(f0s).filter(x=>x>0);if(v.length<20)return null;const st=v.map(x=>12*Math.log2(x/100));return{med:anMedian(st),lo:anPct(st,0.05),hi:anPct(st,0.95),n:v.length}}
function anSpeakerMerge(sp){const P=S.sp.f0||null;if(!sp)return P;if(!P||P.n<60)return{med:sp.med,lo:sp.lo,hi:sp.hi,n:Math.min(400,(P?P.n:0)+sp.n)};const w=Math.min(0.5,sp.n/200);return{med:P.med+(sp.med-P.med)*w,lo:Math.min(P.lo+(sp.lo-P.lo)*w,P.med-2),hi:Math.max(P.hi+(sp.hi-P.hi)*w,P.med+2),n:Math.min(400,P.n+sp.n)}}
function anLevel(f0,sp){if(!f0||!sp)return 0;const st=12*Math.log2(f0/100);const r=Math.max(4,sp.hi-sp.lo);return 1+4*Math.min(1.25,Math.max(-0.25,(st-sp.lo)/r))}
/* syllable boundaries: energy valleys and voicing onsets, chosen to give N segments between first and last speech frame */
function anSyllables(fr,vc,N){
  const {first,last,speech,voiced}=vc;if(first<0||N<1)return[];
  const env=new Float32Array(fr.n);for(let i=0;i<fr.n;i++){let s=0,m=0;for(let k=-2;k<=2;k++){const q=i+k;if(q>=0&&q<fr.n){s+=fr.db[q];m++}}env[i]=s/m}
  const cands=[];
  for(let i=first+3;i<last-3;i++){
    if(!speech[i]){if(speech[i-1])cands.push({i,w:6});continue}   // pause start: a sure boundary
    if(voiced[i]&&!voiced[i-1]&&i-first>4)cands.push({i,w:3});     // voicing onset after an unvoiced initial
    if(env[i]<env[i-1]&&env[i]<=env[i+1]){let l=env[i],r=env[i];for(let k=1;k<=8;k++){if(i-k>=first)l=Math.max(l,env[i-k]);if(i+k<=last)r=Math.max(r,env[i+k])}const prom=Math.min(l,r)-env[i];if(prom>=2.5)cands.push({i,w:Math.min(5,prom/2)})}
  }
  // prefer N-1 boundaries with the best weight, at least 60 ms apart, filling from the longest gaps if too few
  cands.sort((a,b)=>b.w-a.w);const picked=[];
  for(const c of cands){if(picked.length>=N-1)break;if(picked.every(p=>Math.abs(p-c.i)>=6))picked.push(c.i)}
  picked.sort((a,b)=>a-b);
  while(picked.length<N-1){const pts=[first,...picked,last+1];let gi=0,gl=0;for(let k=0;k<pts.length-1;k++){const L=pts[k+1]-pts[k];if(L>gl){gl=L;gi=k}}if(gl<12)break;picked.push(Math.round((pts[gi]+pts[gi+1])/2));picked.sort((a,b)=>a-b)}
  const pts=[first,...picked,last+1],out=[];
  for(let k=0;k<pts.length-1;k++){let a=pts[k],b=pts[k+1];while(a<b&&!speech[a])a++;let e=b;while(e>a&&!speech[e-1])e--;const f0=[];for(let i=a;i<e;i++)if(vc.f0[i])f0.push(vc.f0[i]);out.push({a,b:e,ms:(e-a)*10,f0,cov:e>a?f0.length/(e-a):0})}
  return out;
}
/* tone templates on the 5-level scale (10 points, time-normalised) */
const TONE_T={1:[4.5,4.5,4.5,4.5,4.5,4.5,4.5,4.5,4.5,4.5],2:[2.6,2.6,2.7,2.9,3.2,3.5,3.9,4.3,4.6,4.8],3:[2.0,1.6,1.3,1.1,1.0,1.1,1.5,2.2,3.0,3.6],
  "3h":[2.0,1.7,1.5,1.3,1.2,1.1,1.0,1.0,1.0,1.0],4:[4.8,4.6,4.3,3.9,3.4,2.9,2.4,1.9,1.5,1.2],"0a":[2.6,2.4,2.2,2.0,1.8,1.6,1.5,1.4,1.3,1.2],"0b":[3.4,3.3,3.2,3.1,3.0,3.0,2.9,2.9,2.8,2.8]};
function anContour(f0s,sp,k){k=k||10;const v=f0s.filter(x=>x>0);if(v.length<3)return null;const lv=v.map(f=>anLevel(f,sp));const out=[];for(let i=0;i<k;i++){const p=i*(lv.length-1)/(k-1),a=Math.floor(p),b=Math.min(lv.length-1,a+1);out.push(lv[a]+(lv[b]-lv[a])*(p-a))}return out}
const anDist=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);const slope=(a[9]-a[0])-(b[9]-b[0]);return s/a.length+0.15*Math.abs(slope)};
/* expected surface tones with sandhi for a list of base tones (0 = neutral) */
function anSurface(tones){const out=tones.map(t=>({t,s:String(t)}));for(let i=0;i<out.length;i++){if(out[i].t===3){const nx=out[i+1];if(nx&&nx.t===3)out[i].s="2";else if(nx&&nx.t!==undefined)out[i].s="3h";else out[i].s="3"}if(out[i].t===0){const pv=out[i-1];out[i].s=pv&&pv.t===3?"0b":"0a"}}return out}
/* verify one syllable's contour against its expected surface tone; abstains when the evidence is thin */
function anTone(syl,exp,sp){
  const c=syl&&syl.f0.length>=3&&syl.cov>=0.45&&syl.ms>=60?anContour(syl.f0,sp):null;
  if(!c)return{ok:null,why:"unclear"};
  const keys=["1","2","3","3h","4"],d={};keys.forEach(k=>d[k]=anDist(c,TONE_T[k]));d["0a"]=anDist(c,TONE_T["0a"]);d["0b"]=anDist(c,TONE_T["0b"]);
  const e=d[exp]!=null?d[exp]:99;let best=null;Object.keys(d).forEach(k=>{if(k===exp||(exp==="3h"&&k==="3")||(exp==="3"&&k==="3h")||(exp.startsWith("0")&&k.startsWith("0")))return;if(!best||d[k]<d[best])best=k});
  const margin=e-(best?d[best]:99);
  return{ok:margin<=0.35?true:margin>0.8?false:null,closest:best?best.replace("h","").replace(/^0.$/,"0"):null,e,c:best?d[best]:null,margin,contour:c};
}
/* draw a contour strip: learner levels per syllable (teal), expected template (grey), labels */
function anDrawStrip(canvas,syls,exps,sp,labels){
  if(!canvas||!canvas.getContext)return;const W=canvas.clientWidth||300,H=90,dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=W*dpr;canvas.height=H*dpr;const g=canvas.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  const th=document.documentElement.dataset.theme,dark=th==="dark"||(!th&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches);
  const n=Math.max(1,syls.length),cw=W/n,y=v=>H-8-(v-1)/4*(H-24);
  g.lineCap="round";g.lineJoin="round";
  syls.forEach((s,k)=>{const x0=k*cw+4,x1=(k+1)*cw-4;const tpl=TONE_T[exps[k]];
    if(tpl){g.strokeStyle=dark?"#4a4e57":"#cfcfcf";g.lineWidth=5;g.beginPath();tpl.forEach((v,i)=>{const x=x0+(x1-x0)*i/9;i?g.lineTo(x,y(v)):g.moveTo(x,y(v))});g.stroke()}
    const c=s.contour||(s.f0&&s.f0.length>=3?anContour(s.f0,sp):null);
    if(c){g.strokeStyle=s.ok===false?(dark?"#ff6b6b":"#c62828"):(dark?"#4fc3b5":"#1d8f82");g.lineWidth=3.5;g.beginPath();c.forEach((v,i)=>{const x=x0+(x1-x0)*i/9;i?g.lineTo(x,y(v)):g.moveTo(x,y(v))});g.stroke()}
    g.fillStyle=dark?"#aaa":"#666";g.font="12px system-ui";g.textAlign="center";g.fillText(labels[k]||"",(x0+x1)/2,H-2);
    if(k)g.strokeStyle=dark?"#2a2d33":"#e6e6e6";g.lineWidth=1;g.beginPath();g.moveTo(k*cw,4);g.lineTo(k*cw,H-14);g.stroke();
  });
}
