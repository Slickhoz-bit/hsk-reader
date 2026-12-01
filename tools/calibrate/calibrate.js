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
 * Ground truth from the lab reasons:
 *   right   "My tone was right"            → every false verdict on this clip is a false alarm
 *   missed  "A wrong tone wasn't flagged"  → the clip must get at least one false verdict, else a miss
 *   auto    sampled, unflagged             → the verdicts the phone gave are presumed right (weight 0.5)
 *   split / pace / other                   → not about tone; counted for the segmentation report only
 * Cost = false alarms + 1.5 × misses + 0.25 × abstentions on syllables that should pass.
 */
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const args=process.argv.slice(2);const opt={page:null,report:null,json:null,sweep:false,apply:false,bump:false,files:[]};
for(let i=0;i<args.length;i++){const a=args[i];if(a==='--page')opt.page=args[++i];else if(a==='--report')opt.report=args[++i];else if(a==='--json')opt.json=args[++i];else if(a==='--sweep')opt.sweep=true;else if(a==='--apply')opt.apply=true;else if(a==='--bump')opt.bump=true;else opt.files.push(a)}
const here=path.resolve(__dirname,'..','..');
opt.page=opt.page||process.env.HSK_PAGE||path.join(here,'app','src','main','assets','index.html');
if(!opt.files.length){console.error('usage: calibrate.js [--sweep] [--apply] [--report out.md] lab/*.json');process.exit(2)}
const html=fs.readFileSync(opt.page,'utf8');
const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
const src=cut('const AN={','/* ---------- Cadence:').replace(/^const AU=/m,'var AU=').replace(/^let auResult/m,'var auResult');
const EXPOSE='\nthis.anFrames=anFrames;this.anVoice=anVoice;this.anSyllables=anSyllables;this.anSpeaker=anSpeaker;this.anTone=anTone;this.anSurface=anSurface;this.anContour=anContour;this.TONE_T=TONE_T;this.TONE_P=TONE_P;this.markShort=typeof markShort==="function"?markShort:null;';
function engine(){const ctx={S:{sp:{}},navigator:{},window:{},document:{documentElement:{dataset:{}}},console,Math,Float32Array,Uint8Array,Array,Object,String,Number};vm.createContext(ctx);vm.runInContext(src+EXPOSE,ctx);return ctx}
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
function pcmOf(c){const b=Buffer.from(c.wav,'base64'),n=b.length>>1,out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=b.readInt16LE(2*i)/32768;return out}

/* ---- replay one clip: syllables from the stored boundaries (aligner) when present, else from the energy segmentation ---- */
function prepare(c){
  const pcm=pcmOf(c);const fr=E.anFrames(pcm,SR),vc=E.anVoice(fr);if(vc.first<0)return null;
  const N=c.surf.length;let syls=null,how='energy';
  if(Array.isArray(c.syls)&&c.syls.length>=N&&c.syls.every(s=>s&&s.a!=null&&s.b!=null)){how='aligner';syls=c.syls.slice(0,N).map(s=>{const a=Math.max(0,Math.round(s.a)),b=Math.min(fr.n,Math.round(s.b));const f0=[];for(let i=a;i<b;i++)if(vc.f0[i])f0.push(vc.f0[i]);return{a,b,ms:(b-a)*10,f0,cov:b>a?f0.length/(b-a):0}})}
  else{syls=E.anSyllables(fr,vc,N);if(syls.length<N)return{seg:'short',N,got:syls.length}}
  const spClip=E.anSpeaker(vc.f0);const sp=c.sp&&c.sp.med!=null?c.sp:(spClip||c.exportSpeaker||c.speaker||null);if(!sp)return null;
  return{syls,sp,how,N};
}
function judge(p,surf){E.markShort(p.syls);return p.syls.map((s,k)=>E.anTone(s,surf[k],p.sp))}

const prepared=uniq.map(c=>({c,p:prepare(c)}));
const usable=prepared.filter(x=>x.p&&x.p.syls);
const truthOf=c=>{const r=c.reason||'auto';if(r==='right')return'right';if(r==='missed')return'missed';if(r==='auto')return'auto';return null};

/* ---- score a TONE_P candidate ---- */
function score(P){
  Object.assign(E.TONE_P,P);
  let fa=0,miss=0,abst=0,n=0,weightN=0;const perTone={};const rows=[];
  for(const {c,p} of usable){const t=truthOf(c);if(!t)continue;const v=judge(p,c.surf);const w=t==='auto'?0.5:1;weightN+=w;n++;
    const falses=v.filter(x=>x.ok===false).length,nulls=v.filter(x=>x.ok===null).length;
    let cfa=0,cmiss=0,cab=0;
    if(t==='right'){cfa=falses;cab=nulls}
    else if(t==='missed'){cmiss=falses?0:1}
    else{const stored=(c.tones||c.syls||[]).map(x=>x&&x.ok);v.forEach((x,k)=>{const st=stored[k];if(st===true&&x.ok===false)cfa++;else if(st===false&&x.ok===true)cmiss++;else if(st===true&&x.ok===null)cab++})}
    fa+=w*cfa;miss+=w*cmiss;abst+=w*cab;rows.push({id:c.id,text:c.text,reason:c.reason,fa:cfa,miss:cmiss,abst:cab,verdicts:v.map(x=>x.ok),surf:c.surf});
    v.forEach((x,k)=>{const e=c.surf[k];perTone[e]=perTone[e]||{n:0,ok:0,no:0,unclear:0};perTone[e].n++;perTone[e][x.ok===true?'ok':x.ok===false?'no':'unclear']++})}
  return{cost:fa+1.5*miss+0.25*abst,fa,miss,abst,n,weightN,perTone,rows};
}
function fmtP(P){return JSON.stringify(P)}

/* ---- coordinate descent over a grid, two passes; a candidate must keep the synthetic gates ---- */
const GRID={okMargin:[0.25,0.3,0.35,0.4,0.45,0.5],falseMargin:[0.6,0.7,0.8,0.9,1.0,1.2],minCov:[0.35,0.45,0.55],minMs:[50,60,80],shortRatio:[0.6,0.7,0.8],t1Span:[0.6,0.8,1.0,1.2],t1Mean:[2.8,3.0,3.2,3.4],t1Margin:[0.2,0.3,0.35]};
function gates(P){const r=cp.spawnSync(process.execPath,[path.join(here,'tests','tone_harness.js')],{env:Object.assign({},process.env,{HSK_PAGE:opt.page,TONE_P:JSON.stringify(P)}),encoding:'utf8',timeout:600000});const last=(r.stdout||'').trim().split('\n').pop()||'';return{ok:r.status===0,line:last}}

const base=score(PAGE_P);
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
const segFail=prepared.filter(x=>x.p&&x.p.seg).length,unusable=prepared.filter(x=>!x.p).length;
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'–';
const L=[];
L.push('# Tone-judge calibration','',`Page: \`${path.relative(here,opt.page)}\` · ${files.length} export${files.length===1?'':'s'} · ${uniq.length} clips (${clips.length-uniq.length} duplicates dropped) · ${usable.length} replayable · ${segFail} not segmentable · ${unusable} without voicing`,'',
 '## Exports','','| file | exported | page | device | clips | speaker range |','|---|---|---|---|---|---|',...files.map(f=>`| ${f.file} | ${f.exported||''} | ${f.page||''} | ${f.dev||''} | ${f.n} | ${f.speaker?`${f.speaker.lo.toFixed(1)}–${f.speaker.hi.toFixed(1)} st (n ${f.speaker.n})`:''} |`),'',
 '## Clips by the owner\'s note','',Object.entries(byReason).map(([k,v])=>`- **${k}**: ${v}`).join('\n'),'',
 '## Current thresholds','','```json',fmtP(PAGE_P),'```','',
 `False alarms **${base.fa.toFixed(1)}**, misses **${base.miss.toFixed(1)}**, abstentions on good syllables **${base.abst.toFixed(1)}** over ${base.n} clips (weighted ${base.weightN}) → cost **${base.cost.toFixed(2)}**`,'',
 '| expected tone | syllables | ok | wrong | unclear |','|---|---|---|---|---|',...Object.entries(base.perTone).sort().map(([t,x])=>`| ${t} | ${x.n} | ${pct(x.ok,x.n)} | ${pct(x.no,x.n)} | ${pct(x.unclear,x.n)} |`),'');
if(opt.sweep){L.push('## Sweep','',usable.length?(trail.length?trail.map(t=>t.note?`- ${t.note}`:`- ${t.param}: ${t.from} → ${t.to} (cost ${t.cost})`).join('\n'):'- no change lowers the cost'):'- nothing replayable','',
  '### Recommended thresholds','','```json',fmtP(best.P),'```','',changed?`False alarms **${best.s.fa.toFixed(1)}**, misses **${best.s.miss.toFixed(1)}**, abstentions **${best.s.abst.toFixed(1)}** → cost **${best.s.cost.toFixed(2)}** (was ${base.cost.toFixed(2)})`:'Same as the page.','',gate?`Synthetic gates: ${gate.ok?'pass':'FAIL'} — ${gate.line}`:'','')}
L.push('## Clips','','| id | text | note | verdicts (expected) | fa | miss | unclear |','|---|---|---|---|---|---|---|',...base.rows.map(r=>`| ${r.id} | ${r.text} | ${r.reason} | ${r.verdicts.map((v,k)=>(v===true?'✓':v===false?'✗':'?')+r.surf[k]).join(' ')} | ${r.fa} | ${r.miss} | ${r.abst} |`),'');
const report=L.join('\n');
if(opt.report)fs.writeFileSync(opt.report,report);else console.log(report);
if(opt.json)fs.writeFileSync(opt.json,JSON.stringify({files,clips:uniq.length,usable:usable.length,base:{P:PAGE_P,cost:base.cost,fa:base.fa,miss:base.miss,abst:base.abst},best:{P:best.P,cost:best.s.cost,fa:best.s.fa,miss:best.s.miss,abst:best.s.abst},changed,gate,trail},null,1));

/* ---- apply ---- */
if(opt.apply&&changed){
  let out=html.replace(/const TONE_P=\{[^}]*\};/,'const TONE_P='+JSON.stringify(best.P).replace(/"([a-zA-Z0-9]+)":/g,'$1:')+';');
  if(opt.bump){out=out.replace(/<meta name="hsk-page-version" content="(\d+)">/,(m,v)=>`<meta name="hsk-page-version" content="${+v+1}">`)}
  fs.writeFileSync(opt.page,out);console.error('applied',fmtP(best.P),'to',opt.page,opt.bump?'(page version bumped)':'');
}else if(opt.apply)console.error('nothing to apply');
process.exitCode=0;
