/* ---------- Voice variety (high-variability perception training) and the weekly focus card ---------- */
/* Tone perception generalises when the same tone is heard from several talkers: different voices, pitch ranges and speeds.
   Each hear item gets a talker (voice × pitch × rate) that stays fixed for its replays and changes on the next item. */
const VAR_PITCH=[0.85,1,1.18],VAR_RATE=[0.85,1,1.1];
let varLast=null;
const varOn=()=>S.set.hvpt!==false;
function varVoices(){
  try{
    if(NATIVE){if(typeof NATIVE.voices!=="function")return[];return JSON.parse(NATIVE.voices()).filter(v=>!v.network).map(v=>v.name)}
    if("speechSynthesis" in window)return speechSynthesis.getVoices().filter(v=>/^zh/i.test(v.lang)).map(v=>v.voiceURI);
  }catch(e){}
  return[];
}
const varAvailable=()=>canSpeak()&&(!NATIVE||typeof NATIVE.speakAs==="function");
/* a talker for one item; avoids repeating the previous talker when more than one is possible */
function varTalker(){
  const vs=varVoices();if(!vs.length)vs.push("");
  let best=null;for(let i=0;i<6;i++){const t={voice:vs[Math.floor(Math.random()*vs.length)],pitch:VAR_PITCH[Math.floor(Math.random()*3)],rate:VAR_RATE[Math.floor(Math.random()*3)]};const k=t.voice+"|"+t.pitch+"|"+t.rate;if(k!==varLast||i===5){best=t;varLast=k;break}}
  return best;
}
function speakVar(text,slow,item){
  if(!varOn()||!varAvailable()||!item){speak(text,slow);return}
  if(!item.tk)item.tk=varTalker();const tk=item.tk;const rate=Math.max(.5,Math.min(1.5,baseRate()*tk.rate*(slow?.78:1)));
  try{
    if(NATIVE){if(NATIVE.ttsReady())NATIVE.speakAs(text,rate,tk.pitch,tk.voice||"");else{ttsVoiceMissing=true;renderL()}return}
    if(tts){speak(text,slow);return}
    speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="zh-CN";u.rate=rate;u.pitch=tk.pitch;const vs=speechSynthesis.getVoices(),v=vs.find(v=>v.voiceURI===tk.voice)||vs.find(v=>/zh[-_]CN/i.test(v.lang))||vs.find(v=>/^zh/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u);
  }catch(e){speak(text,slow)}
}
const varTag=item=>varOn()&&varAvailable()&&item&&item.tk?`<span class="vtag" title="A different voice each time, on purpose: tones are relative to each speaker's range">${item.tk.pitch>1?"higher voice":item.tk.pitch<1?"lower voice":"mid voice"}${item.tk.rate>1?" · quick":item.tk.rate<1?" · slow":""}</span>`:"";

/* ---- dated log of what went wrong, for the weekly focus (14 days kept) ---- */
function wkLog(k,v){const t=today(),W=S.wk||(S.wk={});const d=W[t]||(W[t]={});d[k]=(d[k]||0)+(v==null?1:v);Object.keys(W).forEach(x=>{if(+x<t-14)delete W[x]})}
function wkSum(days){const t=today(),out={};Object.entries(S.wk||{}).forEach(([d,v])=>{if(+d>t-days)Object.entries(v).forEach(([k,n])=>out[k]=(out[k]||0)+n)});return out}
const TONE_PAIR_TIER=pr=>{for(let i=0;i<TP_TIERS.length;i++)if(TP_TIERS[i].includes(pr))return i+1;return 0};
/* up to three focus lines for the last 7 days, each with a chip into the right exercise */
function weeklyFocus(){
  const w=wkSum(7),out=[];
  const cN=w["coach:n"]||0,cOk=w["coach:ok"]||0;
  // tone confusions (said)
  const say=Object.entries(w).filter(([k])=>k.startsWith("tone:say:")).map(([k,n])=>({k:k.slice(9),n})).sort((a,b)=>b.n-a.n);
  if(say.length){const [e,p]=say[0].k.split(">");const type=fxType("ma"+e,+p,{})||"other";const cue=CUES[type]||CUES.other;const items=Object.values(S.fx.items||{}).filter(it=>it.type===type);
    out.push({n:say[0].n,text:`Tone ${e} came out as tone ${p} ${say[0].n}× — ${cue.line}`,go:items.length?{h:"#words",m:"say",sub:"fix"}:{h:"#words",m:"say",sub:"tones"},label:items.length?"Fix it":"Tone pairs"})}
  // Fix-it types added this week
  const fx=Object.entries(w).filter(([k])=>k.startsWith("fx:")).map(([k,n])=>({t:k.slice(3),n})).sort((a,b)=>b.n-a.n);
  if(fx.length&&!(say.length&&(CUES[fx[0].t]||{}).line===(CUES[fxType("ma"+say[0].k.split(">")[0],+say[0].k.split(">")[1],{})]||{}).line)){const c=CUES[fx[0].t]||CUES.other;const due=Object.values(S.fx.items||{}).filter(it=>it.type===fx[0].t&&it.due<=today()).length;
    out.push({n:fx[0].n,text:`${c.name} — ${fx[0].n} word${fx[0].n>1?"s":""} this week${due?", "+due+" due":""}. ${c.line}`,go:{h:"#words",m:"say",sub:"fix"},label:"Fix it"})}
  // heard confusions
  const hear=Object.entries(w).filter(([k])=>k.startsWith("tone:hear:")).map(([k,n])=>({k:k.slice(10),n})).sort((a,b)=>b.n-a.n);
  if(hear.length&&hear[0].n>=2){const [e,p]=hear[0].k.split(">");out.push({n:hear[0].n,text:`You heard tone ${e} as tone ${p} ${hear[0].n}× — listen for the shape, not the height: ${e==="2"?"2 climbs":e==="3"?"3 sinks and stays low":e==="4"?"4 falls from the top":"1 stays level"}`,go:{h:"#words",m:"say",sub:"tones"},label:"Hear & pick"})}
  // initials/finals
  const snd=Object.entries(w).filter(([k])=>k.startsWith("snd:")&&!k.startsWith("snd:tone:")).map(([k,n])=>({k:k.slice(4),n})).sort((a,b)=>b.n-a.n);
  if(snd.length&&snd[0].n>=2)out.push({n:snd[0].n,text:`${soundLabel(snd[0].k)} slipped ${snd[0].n}× — say the pair slowly, then in the word`,go:{h:"#words",m:"say",sub:"drill"},label:"Drill",snd:snd[0].k});
  // cadence
  const paceN=w["cad:paceN"]||0,pace=paceN?(w["cad:paceSum"]||0)/paceN:0,wrong=w["cad:wrong"]||0;
  if(paceN&&pace<0.65)out.push({n:paceN,text:`Pace ${Math.round(100*pace)}% of the model over ${paceN} reading${paceN>1?"s":""} — two-syllable beats, then squeeze`,go:{h:"#words",m:"say",sub:"cad"},label:"Cadence"});
  else if(wrong>=2)out.push({n:wrong,text:`${wrong} pauses inside a word group this week — keep each ‖ group as one breath`,go:{h:"#words",m:"say",sub:"cad"},label:"Cadence"});
  out.sort((a,b)=>b.n-a.n);
  return{lines:out.slice(0,3),coach:cN?{n:cN,ok:cOk}:null,any:Object.keys(w).length>0};
}
function weeklyHTML(){
  const f=weeklyFocus();
  const head=f.coach?`<div class="hint" style="text-align:left;margin-bottom:6px">Tones matched on ${Math.round(100*f.coach.ok/f.coach.n)}% of ${f.coach.n} syllables you read aloud this week.</div>`:"";
  const body=f.lines.length?`<ul class="tips" style="text-align:left;margin:0 0 4px;padding-left:18px">${f.lines.map(l=>`<li>${esc(l.text)} <button class="chip sm" data-go="${l.go.h}" data-gm="${l.go.m}" data-sub="${l.go.sub}"${l.snd?` data-sndsel="${esc(l.snd)}"`:""}>${l.label}</button></li>`).join("")}</ul>`:
    `<p class="hint" style="text-align:left;margin:0">${f.any?"Nothing stands out yet this week — keep reading aloud.":"Read aloud and do a tone drill or two; what to work on shows up here after a few sessions."}</p>`;
  return`<div class="card sum" style="text-align:left;margin-top:10px"><div class="cmph">This week's focus</div>${head}${body}</div>`;
}
