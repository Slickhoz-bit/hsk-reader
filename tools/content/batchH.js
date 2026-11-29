/* ---------- Speech lab: flag a verdict as wrong, keep the recording, export for calibration ---------- */
const LAB_KEY="hsk-lab-v1",LAB_MAX=30,LAB_BYTES=5e6;
const LAB_REASONS=[["right","My tone was right"],["missed","A wrong tone wasn't flagged"],["split","Syllables split or timed wrong"],["pace","Pace or pauses wrong"],["other","Something else"]];
let LAB=null,labOpen=null,labMsg={};
function labLoad(){if(LAB)return LAB;try{LAB=JSON.parse(localStorage.getItem(LAB_KEY))||null}catch(e){LAB=null}if(!LAB||!Array.isArray(LAB.clips))LAB={v:1,clips:[]};return LAB}
function labBytes(){return labLoad().clips.reduce((a,c)=>a+(c.wav?c.wav.length:0)+400,0)}
function labStore(){const L=labLoad();while(L.clips.length>LAB_MAX||(labBytes()>LAB_BYTES&&L.clips.length>1))L.clips.shift();try{localStorage.setItem(LAB_KEY,JSON.stringify(L));return true}catch(e){if(L.clips.length>1){L.clips.shift();return labStore()}return false}}
function pcmToB64(f32){if(!f32||!f32.length)return"";const u=new Uint8Array(f32.length*2);for(let i=0;i<f32.length;i++){let v=Math.round(Math.max(-1,Math.min(1,f32[i]))*32767);if(v<0)v+=65536;u[2*i]=v&255;u[2*i+1]=v>>8}let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)}
const labSyl=s=>({a:s.a,b:s.b,ms:s.ms,cov:s.cov!=null?+s.cov.toFixed(2):null,ok:s.ok===undefined?null:s.ok,closest:s.closest||null,contour:s.contour?s.contour.map(x=>+x.toFixed(2)):null});
/* gather the recording and verdict behind a chip: src = sent | drill | story | cad | fx | tp | td */
function labCollect(src){
  const coachOf=r=>{const c=r&&r.coach;if(!c||!c.tones)return null;return{pcm:c.pcm,text:c.ck.syl.map(s=>s.ch).join(""),chars:c.ck.syl.map(s=>s.ch),surf:c.surf,syls:c.syls.slice(0,c.ck.N).map(labSyl),tones:c.tones.map(t=>({ch:t.ch,exp:t.exp,ok:t.ok,closest:t.closest})),pace:+c.pace.toFixed(2),ar:+c.ar.toFixed(2),pauses:c.pauses,src2:c.src,align:c.align||null,heard:r.heard||"",sp:c.sp}};
  if(src==="sent")return coachOf(result);
  if(src==="drill")return coachOf(dRes&&dRes.g);
  if(src==="story")return coachOf(sRes[sIdx]);
  const a=auResult;if(!a||!a.pcm)return null;
  if(src==="cad"&&CD&&CD.res){const r=CD.res;return{pcm:a.pcm,text:CD.ck.syl.map(s=>s.ch).join(""),chars:CD.ck.syl.map(s=>s.ch),surf:r.surf||anSurface(CD.ck.syl.map(s=>s.tone)).map(x=>x.s),syls:(r.syls||[]).slice(0,CD.ck.N).map(labSyl),lines:r.fb?r.fb.lines:[],pace:r.m?+r.m.pace.toFixed(2):null,pauses:r.m?r.m.pauses:[],sp:r.sp||S.sp.f0,ex:CD.ex}}
  if(src==="fx"&&FX){const r=FX.step===4?FX.phraseRes:FX.res;if(!r||!r.syls)return null;return{pcm:a.pcm,text:r.ck?r.ck.syl.map(s=>s.ch).join(""):FX.it.h,chars:r.ck?r.ck.syl.map(s=>s.ch):[...FX.it.h],surf:r.surf,syls:r.syls.slice(0,r.ck?r.ck.N:99).map(labSyl),target:{k:FX.it.k,type:FX.it.type,exp:FX.it.exp,got:FX.it.got},clean:!!r.clean,verdict:r.verdict||null,sp:r.sp||S.sp.f0,step:FX.step}}
  if(src==="tp"){const it=tpCur();if(!it||!it.res||!it.res.syls)return null;const r=it.res;return{pcm:a.pcm,text:it.h,chars:[...it.h],surf:r.surf,syls:r.syls.slice(0,2).map(labSyl),tones:r.v.map((x,k)=>({ch:[...it.h][k],exp:r.surf[k],ok:x.ok,closest:x.closest})),ok:r.ok,unclear:r.unclear,sp:r.sp,pair:it.pr}}
  if(src==="td"&&TD&&TD.res&&TD.res.syls){const r=TD.res;return{pcm:a.pcm,text:r.heard,chars:[r.heard],surf:[String(r.te)],syls:r.syls.slice(0,1).map(labSyl),tones:[{ch:r.heard,exp:String(r.te),ok:r.ok?true:r.unclear?null:false,closest:String(r.th)}],ok:r.ok,unclear:r.unclear,sp:r.sp}}
  return null;
}
function labSave(src,reason){
  const d=labCollect(src);if(!d||!d.pcm){labMsg[src]="Nothing to save for this one.";return false}
  let app="";try{app=NATIVE&&NATIVE.versionInfo?NATIVE.versionInfo():""}catch(e){}
  const clip={id:Date.now().toString(36),t:new Date().toISOString(),src,reason,page:PAGE_VERSION,app,sr:AN.SR,dur:+(d.pcm.length/AN.SR).toFixed(2),speaker:S.sp.f0||null,level:tgt().speak};
  Object.keys(d).forEach(k=>{if(k!=="pcm")clip[k]=d[k]});clip.wav=pcmToB64(d.pcm);
  labLoad().clips.push(clip);const ok=labStore();labMsg[src]=ok?`Saved to the Speech lab (${LAB.clips.length}). Export it from Progress when you have a few.`:"Couldn't save — the lab is full; export and clear it from Progress.";labOpen=null;renderLabRow();return ok;
}
function labChipHTML(src){
  if(labMsg[src])return`<div class="hint labq">${esc(labMsg[src])}</div>`;
  if(labOpen===src)return`<div class="labq"><span class="hint">What was wrong?</span><div class="gchips">${LAB_REASONS.map(([k,n])=>`<button class="chip sm" data-labr="${k}" data-labsrc="${src}">${n}</button>`).join("")}<button class="chip sm" data-labx="1">Cancel</button></div></div>`;
  return`<div class="gchips labq"><button class="chip sm ghost" data-lab="${src}">Judged wrong?</button></div>`;
}
function labExportJSON(){let app="";try{app=NATIVE&&NATIVE.versionInfo?JSON.parse(NATIVE.versionInfo()):""}catch(e){}return JSON.stringify({kind:"hsk-reader-speech-lab",exported:new Date().toISOString(),page:PAGE_VERSION,app,speaker:S.sp.f0||null,settings:{engine:S.set.engine||"auto",target:S.set.target,lv:S.set.lv,rate:baseRate()},clips:labLoad().clips})}
function labExport(){
  const L=labLoad();if(!L.clips.length)return;const json=labExportJSON(),name="HSK-Reader-speech-lab-"+new Date().toISOString().slice(0,10)+".json";
  if(NATIVE&&NATIVE.exportFile){NATIVE.exportFile(name,"application/json",json);return}
  if(NATIVE&&NATIVE.exportBackup){NATIVE.exportBackup(json);const m=$("labMsg");if(m){m.hidden=false;m.textContent="The file chooser names it like a backup — rename it to speech-lab if you like; the content is the lab export."}return}
  try{const b=new Blob([json],{type:"application/json"}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},2000)}catch(e){const m=$("labMsg");if(m){m.hidden=false;m.textContent="Couldn't start the download here."}}
}
function labClear(){LAB={v:1,clips:[]};try{localStorage.removeItem(LAB_KEY)}catch(e){}labMsg={};renderLabRow()}
function renderLabRow(){
  const row=$("labRow");if(!row)return;const L=labLoad(),n=L.clips.length,info=$("labInfo"),tools=$("labTools");
  info.textContent=n?`${n} flagged recording${n>1?"s":""} (${(labBytes()/1048576).toFixed(1)} MB). Export the file and send it to the developer; it's what tunes the tone judge to your voice.`:"Nothing flagged yet. Under any tone or pace verdict, tap “Judged wrong?” to keep that recording here with your note.";
  tools.innerHTML=n?`<button class="btn main" id="labExport">Export</button><button class="btn" id="labClear">Clear</button>`:"";
}
