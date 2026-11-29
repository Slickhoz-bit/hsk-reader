/* ---------- Stage 3 (page side): on-device recognizer status, forced alignment → per-syllable tone verdicts and cadence on read-aloud results ---------- */
let heardX=null,heardPcm=null,pendingAlign=null;
function pcmFromB64(b64){try{const bin=atob(b64),n=bin.length>>1,out=new Float32Array(n);for(let i=0;i<n;i++){let v=bin.charCodeAt(2*i)|(bin.charCodeAt(2*i+1)<<8);if(v>=32768)v-=65536;out[i]=v/32768}return out}catch(e){return null}}
function asrStatus(){try{return NATIVE&&NATIVE.asrStatus?JSON.parse(NATIVE.asrStatus()):null}catch(e){return null}}
/* after a graded read-aloud result on the on-device engine: ask for the alignment, then score tones and pace */
function coachRequest(ctx,r){
  if(!NATIVE||!NATIVE.align||!heardX||!heardPcm||!ctx||!ctx.card||!ctx.card.toks)return;
  const text=ctx.card.toks.map(t=>t.h).join("");if(!(text.match(CJK)||[]).length)return;
  pendingAlign={ctx,r,text,pcm:heardPcm,x:heardX,t:Date.now()};r.coach={pending:true};
  try{NATIVE.align(text)}catch(e){pendingAlign=null;r.coach=null}
}
function onAlign(json){
  const p=pendingAlign;pendingAlign=null;if(!p)return;const r=p.r;let al=null;try{al=json?JSON.parse(json):null}catch(e){}
  if(!al||!al.words||!al.words.length){r.coach=coachFromPcm(p);if(p.ctx.render)p.ctx.render();return}
  r.coach=coachFromAlign(p,al);if(p.ctx.render)p.ctx.render();
}
/* syllables from the aligner's character intervals; pauses from its silences; tones and cadence as in the Cadence module */
function coachFromAlign(p,al){
  const fr=anFrames(p.pcm,AN.SR),vc=anVoice(fr);const ck=chunkSentence(p.ctx.card.toks);
  const chars=al.words.filter(w=>w.t&&/[一-鿿]/.test(w.t));
  if(chars.length!==ck.N)return coachFromPcm(p);
  const syls=chars.map(w=>{const a=Math.max(0,Math.round(w.a*100)),b=Math.min(fr.n,Math.round(w.b*100));const f0=[];for(let i=a;i<b;i++)if(vc.f0[i])f0.push(vc.f0[i]);return{a,b,ms:(b-a)*10,f0,cov:b>a?f0.length/(b-a):0}});
  const spClip=anSpeaker(vc.f0),sp=anSpeakerMerge(spClip)||spClip;if(spClip)S.sp.f0=anSpeakerMerge(spClip);
  const surf=anSurface(ck.syl.map(s=>s.tone)).map(x=>x.s);
  const tones=syls.map((s,k)=>{const v=anTone(s,surf[k],sp);s.ok=v.ok;s.contour=v.contour;return{k,ch:ck.syl[k].ch,exp:surf[k],ok:v.ok,closest:v.closest,word:ck.syl[k].ti!=null?p.ctx.card.toks[ck.syl[k].ti].h:"",ki:ck.syl[k].k}});
  // pauses: silences between characters ≥ 250 ms
  const pauses=[];al.words.forEach((w,i)=>{if(w.t&&/[一-鿿]/.test(w.t))return;const ms=Math.round((w.b-w.a)*1000);if(ms<250||i===0||i===al.words.length-1)return;const before=al.words.slice(0,i).filter(x=>x.t&&/[一-鿿]/.test(x.t)).length-1;if(before>=0&&before<ck.N-1)pauses.push({gap:before,ms,kind:ck.gaps.forbid.has(before)?"wrong":ck.gaps.allow.has(before)?"ok":"tol"})});
  const phon=syls.reduce((a,s)=>a+s.ms,0)/1000,ar=phon>0?ck.N/phon:0,pace=ar/modelAR();
  const half3=tones.filter(t=>t.exp==="3h"&&syls[t.k].contour&&(syls[t.k].contour[9]-Math.min(...syls[t.k].contour))>=0.9).map(t=>t.ch);
  return{src:"align",syls,surf,sp,ck,tones,pauses,ar,pace,half3,wrong:pauses.filter(x=>x.kind==="wrong").length};
}
function coachFromPcm(p){
  const fr=anFrames(p.pcm,AN.SR),vc=anVoice(fr);if(vc.first<0)return null;const ck=chunkSentence(p.ctx.card.toks);const syls=anSyllables(fr,vc,ck.N);if(syls.length<ck.N)return null;
  const spClip=anSpeaker(vc.f0),sp=anSpeakerMerge(spClip)||spClip;if(spClip)S.sp.f0=anSpeakerMerge(spClip);
  const surf=anSurface(ck.syl.map(s=>s.tone)).map(x=>x.s);
  const tones=syls.map((s,k)=>{const v=anTone(s,surf[k],sp);s.ok=v.ok;s.contour=v.contour;return{k,ch:ck.syl[k].ch,exp:surf[k],ok:v.ok,closest:v.closest,word:ck.syl[k].ti!=null?p.ctx.card.toks[ck.syl[k].ti].h:"",ki:ck.syl[k].k}});
  const m=cadenceMetrics(fr,vc,syls,ck,{sp,statement:true});
  return{src:"pcm",syls,surf,sp,ck,tones,pauses:m.pauses,ar:m.ar,pace:m.pace,half3:m.half3.filter(h=>h.dip).map(h=>ck.syl[h.k].ch),wrong:m.wrong};
}
function coachHTML(r){
  if(!r||!r.coach)return"";const c=r.coach;if(c.pending)return`<div class="hint" style="margin-top:8px">Checking tones and pace…</div>`;
  if(!c.tones)return"";
  const bad=c.tones.filter(t=>t.ok===false),soft=c.tones.filter(t=>t.ok===null);
  const lv=tgt().speak,T=CAD_T[lv]||CAD_T["1+"];
  const lines=[];
  if(bad.length)lines.push(bad.slice(0,3).map(t=>`${t.ch}${t.closest?" sounds closer to tone "+t.closest:" tone unclear"}`).join(" · ")+(bad.length>3?" · +"+(bad.length-3):""));
  else lines.push(`Tones match on ${c.tones.length-soft.length} of ${c.tones.length} syllables${soft.length?" ("+soft.length+" too short to judge)":""} ✓`);
  if(c.half3.length)lines.push(`${c.half3[0]} dipped and rose — inside a word keep tone 3 low (half-third)`);
  if(c.ar)lines.push(`Pace ${c.ar.toFixed(1)} syllables/s — ${Math.round(100*c.pace)}% of the model${c.ar>=T.ar?" ✓":""}${c.wrong?` · ${c.wrong} pause${c.wrong>1?"s":""} inside a group`:c.pauses.length?` · ${c.pauses.length} pause${c.pauses.length>1?"s":""}`:""}`);
  const chips=bad.filter(t=>t.word&&WORDS[t.word]&&t.closest).slice(0,3).map(t=>{const exp=WORDS[t.word].p.trim().split(/\s+/)[t.ki]||"";const type=fxType(exp,+t.closest,{half:t.exp==="3h"});return type?`<button class="chip sm fxchip" data-fxword="${esc(t.word)}" data-fxk="${t.ki}" data-fxexp="${esc(exp)}" data-fxgot="tone ${t.closest}">Fix ${esc(t.ch)}</button>`:""}).join("");
  return`<div class="coach"><div class="cmph">Tones &amp; pace${c.src==="align"?"":" (approximate)"}</div><ul class="tips cadl">${lines.map(l=>`<li>${esc(l)}</li>`).join("")}</ul><canvas class="strip coachStrip"></canvas>${chips?`<div class="gchips">${chips}</div>`:""}</div>`;
}
function coachDraw(root){const el=(root||document).querySelector(".coachStrip");if(!el)return;const r=el.closest("#stage")?result:(typeof dRes!=="undefined"&&dRes?dRes.g:null);const c=r&&r.coach;if(!c||!c.tones)return;anDrawStrip(el,c.syls.slice(0,c.ck.N),c.surf,c.sp,c.ck.syl.map(s=>s.ch))}
/* Progress: on-device engine row */
function renderAsrRow(){
  const row=$("asrRow");if(!row)return;const st=asrStatus();if(!st){row.hidden=true;return}row.hidden=false;
  const info=$("asrInfo"),tools=$("asrTools");const inst=st.models&&st.models["asr-zh-14M"],fa=st.models&&st.models["fa-zh"];
  let txt=!st.lib?"This phone can't run the on-device engine (unsupported processor).":st.installing?"Installing…":inst?(st.ready?"On-device recognizer ready"+(st.fa?" with syllable alignment":" (aligner not loaded)"):"Installed; loading…"):"Not installed. Recognition without Google, with per-character timing and confidence; the aligner places each syllable so tones and pace are checked after you read aloud. About 60 MB, once.";
  if(st.bytes)txt+=" · "+Math.round(st.bytes/1048576)+" MB on this phone";
  if(asrProgress)txt=asrProgress;
  info.textContent=txt;
  const pref=S.set.engine||"auto";
  tools.innerHTML=!st.lib?"":inst?`<button class="btn" id="asrRemove">Remove</button><button class="btn${pref==="google"?" on":""}" id="asrToggle">${pref==="google"?"Using Google":"Using on-device"}</button>`:`<button class="btn main" id="asrInstall" ${st.installing?"disabled":""}>Install (≈60 MB)</button>`;
}
let asrProgress="";
