// Validation harness for the in-page tone verifier: synthetic speakers × tone sequences × perturbations → confusion matrices.
const fs=require('fs'),vm=require('vm');const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
const src=cut('const AN={','/* ---------- Cadence:').replace(/^const AU=/m,'var AU=').replace(/^let auResult/m,'var auResult');
const ctx={S:{sp:{}},navigator:{},window:{},document:{documentElement:{dataset:{}}},console,Math,Float32Array,Uint8Array,Array,Object,String,Number};
vm.createContext(ctx);vm.runInContext(src+'\nthis.anFrames=anFrames;this.anVoice=anVoice;this.anSyllables=anSyllables;this.anSpeaker=anSpeaker;this.anTone=anTone;this.anSurface=anSurface;this.TONE_T=TONE_T;this.TONE_P=TONE_P;',ctx);
// a calibration candidate can be tried against the synthetic gates: TONE_P='{"okMargin":0.4}' node tone_harness.js
if(process.env.TONE_P){Object.assign(ctx.TONE_P,JSON.parse(process.env.TONE_P));console.log('TONE_P override:',JSON.stringify(ctx.TONE_P))}
const {anFrames,anVoice,anSyllables,anSpeaker,anTone,anSurface,TONE_T}=ctx;const SR=16000;
let seed=11;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
function speaker(med,range){const lo=med*Math.pow(2,-range/12),hi=med*Math.pow(2,range/12);return L=>lo*Math.pow(hi/lo,(L-1)/4)}
function syl(hz,levels,ms,gain,creak){const n=Math.round(ms/1000*SR),out=new Float32Array(n);let ph=0;for(let i=0;i<n;i++){const p=i/(n-1)*(levels.length-1),a=Math.floor(p),b=Math.min(levels.length-1,a+1),L=levels[a]+(levels[b]-levels[a])*(p-a)+(rnd()-0.5)*0.25;let f=hz(L);if(creak&&L<1.6)f*=0.5+rnd()*0.2;ph+=2*Math.PI*f/SR;const env=Math.sin(Math.PI*i/n)**0.6;out[i]=gain*env*(Math.sin(ph)+0.5*Math.sin(2*ph)+0.3*Math.sin(3*ph)+0.15*Math.sin(4*ph))}return out}
const sil=ms=>new Float32Array(Math.round(ms/1000*SR));
function cat(parts){let n=0;parts.forEach(p=>n+=p.length);const o=new Float32Array(n);let k=0;parts.forEach(p=>{o.set(p,k);k+=p.length});return o}
function noise(x,amp){for(let i=0;i<x.length;i++)x[i]+=(rnd()-0.5)*amp;return x}
const SPK=[[110,6],[130,8],[180,7],[220,6],[250,9]];   // male/female medians (Hz) and half-ranges (st)
const conf={};const add=(exp,prod,verdict,closest)=>{const k=exp+'>'+prod;conf[k]=conf[k]||{ok:0,no:0,unclear:0,closestRight:0,n:0};conf[k].n++;conf[k][verdict===true?'ok':verdict===false?'no':'unclear']++;if(verdict===false&&String(closest)===String(prod).replace('h',''))conf[k].closestRight++};
let totalN=0;
for(const [med,range] of SPK){const hz=speaker(med,range);
  // isolated syllables: expected e, produced p (full forms)
  for(const e of ["1","2","3","4"])for(const p of ["1","2","3","4"])for(let rep=0;rep<6;rep++){
    const ms=180+rnd()*160,gain=0.2+rnd()*0.2;const pcm=noise(cat([sil(200),syl(hz,TONE_T[p],ms,gain,p==="3"&&rnd()<0.5),sil(300)]),0.003+rnd()*0.006);
    const fr=anFrames(pcm,SR),vc=anVoice(fr),sp=anSpeaker(vc.f0)||{med:12*Math.log2(med/100),lo:12*Math.log2(med/100)-range,hi:12*Math.log2(med/100)+range,n:50};
    // single short clips have a poor range estimate: use the speaker prior (as the app does after a few recordings)
    const prior={med:12*Math.log2(med/100),lo:12*Math.log2(med/100)-range,hi:12*Math.log2(med/100)+range,n:200};
    const syls=anSyllables(fr,vc,1);const r=anTone(syls[0],e,prior);add(e,p,r.ok,r.closest);totalN++;}
  // disyllables with sandhi contexts: expected surface sequence vs produced
  const seqs=[[3,3],[3,1],[3,4],[2,3],[1,4],[4,1],[2,2],[1,0],[3,0],[4,4]];
  for(const tones of seqs)for(let rep=0;rep<5;rep++){const surf=anSurface(tones).map(x=>x.s);
    // produce correctly, or with the first syllable replaced by a wrong tone
    const wrong=rep%2===1;const prodFirst=wrong?["1","2","3","4"].filter(t=>t!==surf[0]&&!(surf[0]==="3h"&&t==="3"))[Math.floor(rnd()*3)]:surf[0];
    const pcm=noise(cat([sil(200),syl(hz,TONE_T[prodFirst],200+rnd()*80,0.3,false),sil(30+rnd()*40),syl(hz,TONE_T[surf[1]],surf[1].startsWith("0")?100:200+rnd()*80,surf[1].startsWith("0")?0.18:0.3,false),sil(300)]),0.005);
    const fr=anFrames(pcm,SR),vc=anVoice(fr),prior={med:12*Math.log2(med/100),lo:12*Math.log2(med/100)-range,hi:12*Math.log2(med/100)+range,n:200};
    const syls=anSyllables(fr,vc,2);if(syls.length<2){add('seg','fail',null,null);continue}
    const r0=anTone(syls[0],surf[0],prior),r1=anTone(syls[1],surf[1],prior);
    add('W'+surf[0],prodFirst,r0.ok,r0.closest);add('W'+surf[1],surf[1],r1.ok,r1.closest);}
}
// the bias seen on a real phone (page 21): long, level tone-1 syllables sitting mid-range late in a sentence were called "neutral";
// three-syllable runs with the middle syllable level at 3.3–3.6 of the range, as long as its neighbours, expected tone 1 → must pass
let lvOk=0,lvN=0;
for(const [med,range] of SPK){const hz=speaker(med,range);const prior={med:12*Math.log2(med/100),lo:12*Math.log2(med/100)-range,hi:12*Math.log2(med/100)+range,n:200};
  for(let rep=0;rep<10;rep++){const L=3.3+rnd()*0.3;const lvl=[L,L,L,L,L,L,L,L,L,L];
    const pcm=noise(cat([sil(200),syl(hz,TONE_T["4"],220,0.3,false),sil(40),syl(hz,lvl,220+rnd()*60,0.3,false),sil(40),syl(hz,TONE_T["4"],220,0.3,false),sil(300)]),0.004);
    const fr=anFrames(pcm,SR),vc=anVoice(fr);const syls=anSyllables(fr,vc,3);if(syls.length<3)continue;
    // as the app does: short = under 70% of the median length
    const ms=syls.map(x=>x.ms).sort((a,b)=>a-b),medMs=ms[1];syls.forEach(x=>x.short=x.ms<0.7*medMs);
    const r=anTone(syls[1],"1",prior);lvN++;if(r.ok===true)lvOk++;else add("W1mid","1",r.ok,r.closest)}}
console.log('level tone 1 at mid-range, long syllable: ok',lvOk,'of',lvN);
// report
let ta=0,taN=0,fa=0,faN=0,abst=0,cr=0,crN=0;
Object.entries(conf).sort().forEach(([k,c])=>{const [e,p]=k.split('>');const same=e.replace(/^W/,'')===p||(e==='W3h'&&p==='3h');
  if(same){ta+=c.ok;taN+=c.n}else if(e!=='seg'){fa+=c.ok;faN+=c.n;cr+=c.closestRight;crN+=c.no}abst+=c.unclear;
  console.log(k.padEnd(8),'n',String(c.n).padStart(3),'ok',String(c.ok).padStart(3),'no',String(c.no).padStart(3),'unclear',String(c.unclear).padStart(3),c.no?'closest right '+Math.round(100*c.closestRight/c.no)+'%':'')});
console.log('\nTRUE ACCEPT (same tone judged ok):',(100*ta/taN).toFixed(1)+'%  FALSE ACCEPT (wrong tone judged ok):',(100*fa/faN).toFixed(1)+'%  abstained overall:',(100*abst/(taN+faN)).toFixed(1)+'%  diagnosis correct when rejected:',(100*cr/Math.max(1,crN)).toFixed(1)+'%');
if(ta/taN<0.85||fa/faN>0.12||lvOk/Math.max(1,lvN)<0.9)process.exitCode=1;
