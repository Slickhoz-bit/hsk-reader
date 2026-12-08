#!/usr/bin/env node
/* Calibrate the page's tone judge against the owner's Speech lab exports.
 *
 *   node tools/calibrate/calibrate.js [--page app/src/main/assets/index.html] [--report out.md] [--json out.json]
 *                                     [--sweep] [--apply] [--bump] lab/*.json
 *
 * Replays every clip (16 kHz PCM) through the page's own pitch analysis (anFrames → anVoice → syllables → anTone) with the
 * page's thresholds (TONE_P), scores the verdicts against what the owner said about the recording, and — with --sweep —
 * searches TONE_P by coordinate descent for the setting that contradicts the owner least while keeping the synthetic
 * harness gates. --apply writes the chosen TONE_P into the page; --bump also raises the page version.
 *
 * Ground truth, strongest first:
 *   ear         the phone's acoustic model (charsiu, native-trained) stored with the clip: where it is confident
 *               (conf ≥ 0.6, margin ≥ 0.25) its tone is what was actually said — no human opinion involved
 *   tts-right   the phone's own native voice reading a sentence         → every syllable must pass
 *   tts-wrong   the same with one character swapped for another tone  → that syllable must be rejected, the rest pass
 *   corpus      --corpus: native recordings with pinyin (THCHS-30 layout) → as tts-right, plus one shifted syllable each
 *               --mono: isolated native syllables, one per 16 kHz wav named <pinyin><tone>[_<speaker>…].wav (MSU Tone Perfect
 *               layout once its mp3s are converted: ba1_FV1_MP3.mp3 → ba1_FV1.wav); the speaker's range is pooled over
 *               that speaker's files, and every file also gets one shifted tone that must be rejected
 *   right       owner: "My tone was right"            → every false verdict is a false alarm
 *   missed      owner: "A wrong tone wasn't flagged"  → the clip must get at least one false verdict
 *   auto        sampled, unflagged                    → the phone's verdicts presumed right (weight 0.5)
 *   split / pace / other                              → not about tone; segmentation report only
 * Cost = false alarms + 1.5 × misses + 0.25 × abstentions on syllables that should pass (weights per source).
 */
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const args=process.argv.slice(2);const opt={page:null,report:null,json:null,dump:null,sweep:false,apply:false,bump:false,corpus:[],mono:[],max:400,files:[]};
for(let i=0;i<args.length;i++){const a=args[i];if(a==='--page')opt.page=args[++i];else if(a==='--report')opt.report=args[++i];else if(a==='--json')opt.json=args[++i];else if(a==='--dump')opt.dump=args[++i];else if(a==='--sweep')opt.sweep=true;else if(a==='--apply')opt.apply=true;else if(a==='--bump')opt.bump=true;else if(a==='--corpus')opt.corpus.push(args[++i]);else if(a==='--mono')opt.mono.push(args[++i]);else if(a==='--max')opt.max=+args[++i];else opt.files.push(a)}
const here=path.resolve(__dirname,'..','..');
opt.page=opt.page||process.env.HSK_PAGE||path.join(here,'app','src','main','assets','index.html');
if(!opt.files.length&&!opt.corpus.length&&!opt.mono.length){console.error('usage: calibrate.js [--sweep] [--apply] [--report out.md] [--corpus dir] [--mono dir] lab/*.json');process.exit(2)}
const html=fs.readFileSync(opt.page,'utf8');
const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
const src=cut('const AN={','/* ---------- Cadence:').replace(/^const AU=/m,'var AU=').replace(/^let auResult/m,'var auResult');
const EXPOSE='\nthis.anFrames=anFrames;this.anVoice=anVoice;this.anSyllables=anSyllables;this.anSpeaker=anSpeaker;this.anTone=anTone;this.anSurface=anSurface;this.anContour=anContour;this.anResample=typeof anResample==="function"?anResample:null;this.TONE_T=TONE_T;this.TONE_P=TONE_P;this.markShort=typeof markShort==="function"?markShort:null;this.anRelAll=typeof anRelAll==="function"?anRelAll:null;';
/* the ear fusion lives outside the analysis block: pull earVerdict + acousticFuse in by name */
function fnSource(name){const i=html.indexOf('function '+name+'(');if(i<0)return'';let j=i,depth=0,started=false;for(;j<html.length;j++){const ch=html[j];if(ch==='{'){depth++;started=true}else if(ch==='}'){depth--;if(started&&depth===0){j++;break}}}return html.slice(i,j)}
const FUSE=fnSource('earVerdict')+'\n'+fnSource('acousticFuse')+'\nfunction csSyl(){return null}function csToPy(){return ""}\nthis.earVerdict=typeof earVerdict==="function"?earVerdict:null;this.acousticFuse=typeof acousticFuse==="function"?acousticFuse:null;';
function engine(){const ctx={S:{sp:{}},navigator:{},window:{},document:{documentElement:{dataset:{}}},console,Math,Float32Array,Uint8Array,Array,Object,String,Number,JSON};vm.createContext(ctx);vm.runInContext(src+EXPOSE+FUSE,ctx);return ctx}
const E=engine();const SR=16000;
if(!E.markShort){const m=html.match(/function markShort\([\s\S]*?\n/);vm.runInContext(m[0].replace('function markShort','this.markShort=function markShort'),E)}
const PAGE_P=JSON.parse(JSON.stringify(E.TONE_P));

/* ---- load clips ---- */
const clips=[];const files=[];
for(const f of opt.files){let j;try{j=JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){console.error('skip',f,e.message);continue}
  if(j.kind!=='hsk-reader-speech-lab'||!Array.isArray(j.clips)){console.error('skip',f,'not a lab export');continue}
  files.push({file:path.basename(f),exported:j.exported,page:j.page,dev:j.dev,n:j.clips.length,tone_p:j.tone_p||null,speaker:j.speaker||null});
  j.clips.forEach(c=>{if(!c.wav||!c.surf||!c.chars)return;clips.push(Object.assign({file:path.basename(f),exportSpeaker:j.speaker||null},c))})}
const seen=new Set();const uniq=clips.filter(c=>{const k=c.id+'|'+c.wav.length+'|'+c.text;if(seen.has(k))return false;seen.add(k);return true});
function pcmOf(c){if(c.pcmF32)return c.pcmF32;const b=Buffer.from(c.wav,'base64'),n=b.length>>1,out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=b.readInt16LE(2*i)/32768;return out}

/* ---- native corpus (THCHS-30 layout: X.wav + X.wav.trn whose 2nd line is numbered pinyin; or X.wav + X.txt the same way) ---- */
function readWav(file){const b=fs.readFileSync(file);if(b.length<44||b.toString('ascii',0,4)!=='RIFF')return null;let pos=12,ch=1,sr=16000,bits=16,dataAt=-1,len=0;
  while(pos+8<=b.length){const tag=b.toString('ascii',pos,pos+4),l=b.readUInt32LE(pos+4);if(tag==='fmt '){ch=b.readUInt16LE(pos+10);sr=b.readUInt32LE(pos+12);bits=b.readUInt16LE(pos+22)}else if(tag==='data'){dataAt=pos+8;len=Math.min(l,b.length-dataAt);break}pos+=8+l+(l&1)}
  if(dataAt<0||bits!==16)return null;const n=Math.floor(len/(2*ch)),out=new Float32Array(n);for(let i=0;i<n;i++){let a=0;for(let c=0;c<ch;c++)a+=b.readInt16LE(dataAt+2*(i*ch+c));out[i]=a/ch/32768}
  if(sr!==SR){if(E.anResample)return E.anResample(out,sr,SR);const r=sr/SR,m=Math.floor(n/r),y=new Float32Array(m);for(let i=0;i<m;i++){const x=i*r,a=Math.floor(x),bb=Math.min(n-1,a+1),t=x-a;y[i]=out[a]*(1-t)+out[bb]*t}return y}return out}
const corpusUtts=[];
for(const dir of opt.corpus){let names=[];try{names=fs.readdirSync(dir).filter(f=>/\.wav$/i.test(f)).sort()}catch(e){console.error('corpus: cannot read',dir);continue}
  for(const f of names){if(corpusUtts.length>=opt.max)break;const base=path.join(dir,f);let trn=null;for(const cand of [base+'.trn',base.replace(/\.wav$/i,'.txt'),base.replace(/\.wav$/i,'.trn')]){if(fs.existsSync(cand)){trn=fs.readFileSync(cand,'utf8');break}}
    if(!trn)continue;const lines=trn.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(lines.length<2)continue;
    const chars=lines[0].replace(/\s+/g,'');const py=lines[1].split(/\s+/);if(!py.length||py.some(x=>!/^[a-zü]+[1-5]$/i.test(x)))continue;
    const tones=py.map(x=>{const t=+x.slice(-1);return t===5?0:t});if([...chars].length!==tones.length)continue;
    const pcm=readWav(base);if(!pcm)continue;const surf=E.anSurface(tones).map(x=>x.s);
    corpusUtts.push({id:'corpus:'+f,file:dir,text:chars,chars:[...chars],surf,pcmF32:pcm,reason:'corpus',wav:'',dur:+(pcm.length/SR).toFixed(2)})}}
/* isolated syllables (Tone Perfect layout): <pinyin><tone>[_<speaker>[_…]].wav; tone 5 = neutral */
for(const dir of opt.mono){let names=[];try{names=fs.readdirSync(dir).filter(f=>/\.wav$/i.test(f)).sort()}catch(e){console.error('mono: cannot read',dir);continue}
  const bySpk={};let n=0;
  for(const f of names){if(n>=opt.max)break;const m=f.match(/^([a-zü]+)([1-5])(?:[_-]([^_.\-]+))?/i);if(!m)continue;const pcm=readWav(path.join(dir,f));if(!pcm)continue;const t=+m[2]===5?0:+m[2];const spk=m[3]||'one';
    const u={id:'mono:'+f,file:dir,text:m[1]+m[2],chars:['?'],surf:[String(t)],pcmF32:pcm,reason:'corpus',wav:'',dur:+(pcm.length/SR).toFixed(2),mono:true,spk};(bySpk[spk]=bySpk[spk]||[]).push(u);corpusUtts.push(u);n++}
  // one isolated syllable is too little to place a voice: pool the speaker's range over all their files (as the app does over recordings)
  for(const spk of Object.keys(bySpk)){const f0=[];bySpk[spk].forEach(u=>{const fr=E.anFrames(u.pcmF32,SR),vc=E.anVoice(fr);for(let i=0;i<fr.n;i++)if(vc.f0[i])f0.push(vc.f0[i])});const sp=E.anSpeaker(f0);if(sp)bySpk[spk].forEach(u=>u.sp=sp)}}
corpusUtts.forEach(u=>uniq.push(u));

/* the phone's acoustic model, where confident: the syllable's actual tone (1–4, 0 neutral) as the label */
function earLabels(c,syls){
  if(c.align&&Array.isArray(c.align.ear)&&c.reason!=='tts-right'&&c.reason!=='tts-wrong'&&c.reason!=='corpus'){return c.align.ear.map(q=>{if(!q)return null;let b=0;for(let i=1;i<5;i++)if(q[i]>q[b])b=i;const second=Math.max(...q.filter((_,i)=>i!==b));return q[b]>=0.9&&q[b]-second>=0.6?{t:b===4?0:b+1,conf:q[b],margin:q[b]-second}:null})}
  if(c.reason==='tts-right'||c.reason==='tts-wrong'||c.reason==='corpus')return null;   // truth by construction beats the ear
  const tn=c.align&&c.align.tone;if(!tn||!tn.tone||!tn.n||!syls)return null;const ms=tn.ms||10,sc=10/ms,T=tn.n;
  return syls.map(s=>{const a=Math.max(0,Math.round(s.a/sc)),b=Math.min(T,Math.round(s.b/sc));if(b-a<3)return null;const from=a+Math.round((b-a)*0.3);const acc=[0,0,0,0,0];let n=0;for(let f=from;f<b;f++){for(let t=0;t<5;t++)acc[t]+=tn.tone[5*f+t]||0;n++}
    if(!n)return null;let best=0;for(let t=1;t<5;t++)if(acc[t]>acc[best])best=t;const conf=acc[best]/n/100;const second=acc.map((v,i)=>i===best?-1:v).reduce((m,v)=>Math.max(m,v),-1);const margin=(acc[best]-second)/n/100;
    return conf>=0.6&&margin>=0.25?{t:best+1===5?0:best+1,conf,margin}:null})}
const normT=e=>String(e).replace('h','').replace(/^0.$/,'0');
/* per-syllable truth: true = must pass, false = must be rejected, null = no opinion; plus a clip-level "at least one false" flag */
function truthOf(c,syls){
  const r=c.reason||'auto',N=c.surf.length;let truth=new Array(N).fill(null),w=1,src=r,atLeastOne=false;
  if(r==='tts-right'||r==='corpus')truth=truth.map(()=>true);
  else if(r==='tts-wrong'){truth=truth.map((_,k)=>k===c.wrongAt?false:true)}
  else if(r==='right')truth=truth.map(()=>true);
  else if(r==='missed')atLeastOne=true;
  else if(r==='auto'){w=0.5;const stored=(c.tones||c.syls||[]).map(x=>x&&x.ok);truth=truth.map((_,k)=>stored[k]===true?true:stored[k]===false?false:null)}
  else return null;
  const ear=earLabels(c,syls);
  if(ear&&ear.some(Boolean)){src=src+'+ear';w=1;ear.forEach((e,k)=>{if(!e)return;const exp=normT(c.surf[k]);const nextExp=c.surf[k+1]?normT(c.surf[k+1]):null;const ok=String(e.t)===exp||(exp==='2'&&e.t===3&&nextExp==='3')||(exp==='3'&&e.t===2);truth[k]=ok;if(!ok)atLeastOne=false})}
  return{truth,w,src,atLeastOne};
}

/* lexical tones: from the clip's pinyin (tone marks) when the export carries it, else from the surface tones (a sandhi 2 then looks like a lexical 2) */
const TONE_MARKS={'\u0101':1,'\u00e1':2,'\u01ce':3,'\u00e0':4,'\u0113':1,'\u00e9':2,'\u011b':3,'\u00e8':4,'\u012b':1,'\u00ed':2,'\u01d0':3,'\u00ec':4,'\u014d':1,'\u00f3':2,'\u01d2':3,'\u00f2':4,'\u016b':1,'\u00fa':2,'\u01d4':3,'\u00f9':4,'\u01d6':1,'\u01d8':2,'\u01da':3,'\u01dc':4};
function lexOf(c){const fromSurf=(c.surf||[]).map(e=>{const n=e.replace('h','').replace(/^0.$/,'0');return n==='0'?0:+n});
  if(!Array.isArray(c.pys)||c.pys.length<fromSurf.length)return fromSurf;
  return fromSurf.map((t,k)=>{const py=String(c.pys[k]||'');for(const ch of py.normalize('NFC'))if(TONE_MARKS[ch])return TONE_MARKS[ch];const m=py.match(/[1-5]$/);if(m)return +m[0]%5;return py?0:t})}
/* ---- replay one clip: syllables from the stored boundaries (aligner) when present, else from the energy segmentation ---- */
function prepare(c){
  const pcm=pcmOf(c);const fr=E.anFrames(pcm,SR),vc=E.anVoice(fr);if(vc.first<0)return null;
  const N=c.surf.length;let syls=null,how='energy';
  if(Array.isArray(c.syls)&&c.syls.length>=N&&c.syls.every(s=>s&&s.a!=null&&s.b!=null)){how='aligner';syls=c.syls.slice(0,N).map(s=>{const a=Math.max(0,Math.round(s.a)),b=Math.min(fr.n,Math.round(s.b));const f0=[];for(let i=a;i<b;i++)if(vc.f0[i])f0.push(vc.f0[i]);return{a,b,ms:(b-a)*10,f0,cov:b>a?f0.length/(b-a):0}})}
  else{syls=E.anSyllables(fr,vc,N);if(syls.length<N)return{seg:'short',N,got:syls.length}}
  const spClip=E.anSpeaker(vc.f0);const sp=c.sp&&c.sp.med!=null?c.sp:(spClip||c.exportSpeaker||c.speaker||null);if(!sp)return null;
  E.markShort(syls);if(E.anRelAll)E.anRelAll(fr,vc,syls);
  return{syls,sp,how,N,ear:c.align&&Array.isArray(c.align.ear)?c.align.ear:null,lex:lexOf(c)};
}
/* the verdicts a reading gets: the pitch judge, then — when the clip carries the ear's own-final posteriors — the fusion */
let judge=function(p,surf,noEar){const v=p.syls.map((s,k)=>E.anTone(s,surf[k],p.sp));
  if(!noEar&&p.ear&&E.acousticFuse){const tones=v.map((r,k)=>({k,exp:surf[k],ok:r.ok,closest:r.closest,margin:r.margin,mlo:r.mlo}));try{E.acousticFuse(null,{syl:p.lex.map(t=>({tone:t,py:''}))},tones,p.ear);return tones.map((t,k)=>({ok:t.ok,closest:t.closest,margin:v[k].margin,note:t.note}))}catch(e){}}
  return v}


const prepared=uniq.map(c=>({c,p:prepare(c)}));
const usable=prepared.filter(x=>x.p&&x.p.syls);

/* ---- score a TONE_P candidate ---- */
function score(P){
  Object.assign(E.TONE_P,P);
  let fa=0,miss=0,abst=0,abstBad=0,n=0,weightN=0;const perTone={},bySrc={};const rows=[];
  for(const {c,p} of usable){const t=truthOf(c,p.syls);if(!t)continue;const v=judge(p,c.surf);n++;weightN+=t.w;
    let cfa=0,cmiss=0,cab=0,cabBad=0;
    v.forEach((x,k)=>{const tr=t.truth[k];if(tr===true){if(x.ok===false)cfa++;else if(x.ok===null)cab++}else if(tr===false){if(x.ok===true)cmiss++;else if(x.ok===null)cabBad++}});
    if(t.atLeastOne&&!v.some(x=>x.ok===false))cmiss++;
    fa+=t.w*cfa;miss+=t.w*cmiss;abst+=t.w*cab;abstBad+=t.w*cabBad;
    const bs=bySrc[t.src]=bySrc[t.src]||{n:0,fa:0,miss:0,abst:0,abstBad:0};bs.n++;bs.fa+=cfa;bs.miss+=cmiss;bs.abst+=cab;bs.abstBad+=cabBad;
    rows.push({id:c.id,text:c.text,reason:c.reason,src:t.src,fa:cfa,miss:cmiss,abst:cab,verdicts:v.map(x=>x.ok),surf:c.surf,truth:t.truth});
    v.forEach((x,k)=>{if(t.truth[k]!==true)return;const e=c.surf[k];perTone[e]=perTone[e]||{n:0,ok:0,no:0,unclear:0};perTone[e].n++;perTone[e][x.ok===true?'ok':x.ok===false?'no':'unclear']++})}
  // corpus utterances also get one shifted syllable each: the judge must reject it (false accept otherwise)
  let shiftN=0,shiftCaught=0;for(const {c,p} of usable){if(c.reason!=='corpus')continue;const k=shiftN%c.surf.length;const e=normT(c.surf[k]);if(e==='0'){shiftN++;continue}const alt=String((+e%4)+1);const surf=c.surf.slice();surf[k]=alt;const v=judge(p,surf);shiftN++;if(v[k].ok===false)shiftCaught++;else if(v[k].ok===true){miss+=1;const bs=bySrc['corpus-shift']=bySrc['corpus-shift']||{n:0,fa:0,miss:0,abst:0};bs.n++;bs.miss++}}
  return{cost:fa+1.5*miss+0.25*abst+0.5*abstBad,fa,miss,abst,abstBad,n,weightN,perTone,rows,bySrc,shiftN,shiftCaught};
}
function fmtP(P){return JSON.stringify(P)}

/* ---- coordinate descent over a grid, two passes; a candidate must keep the synthetic gates ---- */
const GRID={okMargin:[0.25,0.3,0.35,0.4,0.45,0.5],falseMargin:[0.6,0.7,0.8,0.9,1.0,1.2],minCov:[0.35,0.45,0.55],minMs:[50,60,80],shortRatio:[0.6,0.7,0.8],t1Span:[0.6,0.8,1.0,1.2],t1Mean:[2.8,3.0,3.2,3.4],t1Margin:[0.2,0.3,0.35],relOk:[0.3,0.4,0.5,0.6],relFalse:[0.8,1.0,1.2,1.5],relStrong:[1.0,1.3,1.6,2.0],relDur:[0.25,0.5,1.0],mOk:[0,0.3,0.6,1,1.5,2],mNo:[-0.5,-1,-1.5,-2,-3,-4],earOk:[0.3,0.35,0.4,0.5],earTie:[0.15,0.25,0.35],earNo:[0.5,0.6,0.7],earLow:[0.2,0.3,0.4],earSure:[0.85,0.9,0.95,0.99]};
function gates(P){const r=cp.spawnSync(process.execPath,[path.join(here,'tests','tone_harness.js')],{env:Object.assign({},process.env,{HSK_PAGE:opt.page,TONE_P:JSON.stringify(P)}),encoding:'utf8',timeout:600000});const last=(r.stdout||'').trim().split('\n').pop()||'';return{ok:r.status===0,line:last}}

const base=score(PAGE_P);
if(opt.dump){ /* per-syllable records for rule design: the pitch judge alone, the ear's posteriors, the lexical tone and the truth */
  const recs=[];for(const {c,p} of usable){const t=truthOf(c,p.syls);if(!t)continue;const v=judge(p,c.surf,true);
    v.forEach((x,k)=>recs.push({id:c.id,k,text:c.text,ch:(c.chars||[])[k],exp:c.surf[k],next:c.surf[k+1]||'',lex:p.lex[k],truth:t.truth[k],src:t.src,reason:c.reason,talker:c.talker||null,pitch:{ok:x.ok,closest:x.closest,margin:x.margin},q:p.ear?p.ear[k]||null:null}))}
  fs.writeFileSync(opt.dump,JSON.stringify(recs));console.error('dumped',recs.length,'syllables to',opt.dump)}
let basePitch=null;if(usable.some(x=>x.p.ear)){const j=judge;judge=(p,s)=>j(p,s,true);basePitch=score(PAGE_P);judge=j}
let best={P:JSON.parse(JSON.stringify(PAGE_P)),s:base};const trail=[];
if(opt.sweep&&usable.length){
  for(let pass=0;pass<2;pass++){for(const k of Object.keys(GRID)){let localBest=best;for(const v of GRID[k]){if(v===localBest.P[k])continue;const P=Object.assign({},localBest.P,{[k]:v});const s=score(P);if(s.cost<localBest.s.cost-1e-9)localBest={P,s}}
    if(localBest!==best){trail.push({param:k,from:best.P[k],to:localBest.P[k],cost:+localBest.s.cost.toFixed(2)});best=localBest}}}
}
const changed=JSON.stringify(best.P)!==JSON.stringify(PAGE_P);
let gate=null;if(changed){gate=gates(best.P);if(!gate.ok){trail.push({note:'best candidate failed the synthetic gates; falling back to the page values'});best={P:JSON.parse(JSON.stringify(PAGE_P)),s:base}}}
Object.assign(E.TONE_P,PAGE_P);

/* ---- report ---- */
const byReason={};uniq.forEach(c=>{const r=c.reason||'auto';byReason[r]=(byReason[r]||0)+1});
const scoredN=base.rows.length;
const segFail=prepared.filter(x=>x.p&&x.p.seg).length,unusable=prepared.filter(x=>!x.p).length;
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'–';
const L=[];
L.push('# Tone-judge calibration','',`Page: \`${path.relative(here,opt.page)}\` · ${files.length} export${files.length===1?'':'s'} · ${uniq.length} clips (${clips.length-uniq.length} duplicates dropped) · ${usable.length} replayable · ${segFail} not segmentable · ${unusable} without voicing`,'',
 '## Exports','','| file | exported | page | device | clips | speaker range |','|---|---|---|---|---|---|',...files.map(f=>`| ${f.file} | ${f.exported||''} | ${f.page||''} | ${f.dev||''} | ${f.n} | ${f.speaker?`${f.speaker.lo.toFixed(1)}–${f.speaker.hi.toFixed(1)} st (n ${f.speaker.n})`:''} |`),'',
 '## Clips by the owner\'s note','',Object.entries(byReason).map(([k,v])=>`- **${k}**: ${v}`).join('\n'),'',
 '## Current thresholds','','```json',fmtP(PAGE_P),'```','',
 `False alarms **${base.fa.toFixed(1)}**, misses **${base.miss.toFixed(1)}**, abstentions on good syllables **${base.abst.toFixed(1)}**, on wrong syllables **${base.abstBad.toFixed(1)}** over ${base.n} clips (weighted ${base.weightN}) → cost **${base.cost.toFixed(2)}**`+(basePitch?` (ear + pitch fused; pitch alone: false alarms ${basePitch.fa.toFixed(1)}, misses ${basePitch.miss.toFixed(1)}, abstentions ${basePitch.abst.toFixed(1)}/${basePitch.abstBad.toFixed(1)}, cost ${basePitch.cost.toFixed(2)})`:''),'',
 '| expected tone | syllables (should pass) | ok | wrong | unclear |','|---|---|---|---|---|',...Object.entries(base.perTone).sort().map(([t,x])=>`| ${t} | ${x.n} | ${pct(x.ok,x.n)} | ${pct(x.no,x.n)} | ${pct(x.unclear,x.n)} |`),'',
 '| truth source | clips | false alarms | misses | abstentions (good / wrong) |','|---|---|---|---|---|',...Object.entries(base.bySrc).sort().map(([k,x])=>`| ${k} | ${x.n} | ${x.fa} | ${x.miss} | ${x.abst} / ${x.abstBad||0} |`),'',
 base.shiftN?`Corpus: ${corpusUtts.length} native utterances (${corpusUtts.filter(u=>u.mono).length} isolated syllables); one syllable per utterance told the wrong tone → ${base.shiftCaught} of ${base.shiftN} caught (${pct(base.shiftCaught,base.shiftN)}).`:'','');
if(opt.sweep){L.push('## Sweep','',usable.length?(trail.length?trail.map(t=>t.note?`- ${t.note}`:`- ${t.param}: ${t.from} → ${t.to} (cost ${t.cost})`).join('\n'):'- no change lowers the cost'):'- nothing replayable','',
  '### Recommended thresholds','','```json',fmtP(best.P),'```','',changed?`False alarms **${best.s.fa.toFixed(1)}**, misses **${best.s.miss.toFixed(1)}**, abstentions **${best.s.abst.toFixed(1)}** / **${best.s.abstBad.toFixed(1)}** → cost **${best.s.cost.toFixed(2)}** (was ${base.cost.toFixed(2)})`:'Same as the page.','',gate?`Synthetic gates: ${gate.ok?'pass':'FAIL'} — ${gate.line}`:'','')}
L.push('## Clips','','| id | text | note | truth | verdicts (expected) | fa | miss | unclear |','|---|---|---|---|---|---|---|---|',...base.rows.filter(r=>r.reason!=='corpus').map(r=>`| ${r.id} | ${r.text} | ${r.reason} | ${r.src} | ${r.verdicts.map((v,k)=>(v===true?'✓':v===false?'✗':'?')+r.surf[k]+(r.truth[k]===false?'!':'')).join(' ')} | ${r.fa} | ${r.miss} | ${r.abst} |`),'');
const report=L.join('\n');
if(opt.report)fs.writeFileSync(opt.report,report);else console.log(report);
if(opt.json)fs.writeFileSync(opt.json,JSON.stringify({files,clips:uniq.length,usable:usable.length,scored:scoredN,corpus:corpusUtts.length,bySrc:base.bySrc,base:{P:PAGE_P,cost:base.cost,fa:base.fa,miss:base.miss,abst:base.abst,abstBad:base.abstBad},best:{P:best.P,cost:best.s.cost,fa:best.s.fa,miss:best.s.miss,abst:best.s.abst,abstBad:best.s.abstBad},changed,gate,trail},null,1));

/* ---- apply ---- */
if(opt.apply&&changed){
  let out=html.replace(/const TONE_P=\{[^}]*\};/,'const TONE_P='+JSON.stringify(best.P).replace(/"([a-zA-Z0-9]+)":/g,'$1:')+';');
  if(opt.bump){out=out.replace(/<meta name="hsk-page-version" content="(\d+)">/,(m,v)=>`<meta name="hsk-page-version" content="${+v+1}">`)}
  fs.writeFileSync(opt.page,out);console.error('applied',fmtP(best.P),'to',opt.page,opt.bump?'(page version bumped)':'');
}else if(opt.apply)console.error('nothing to apply');
process.exitCode=0;
