/* ---------- Cadence: prosodic chunking, pace and pause metrics, exercises (Say › Cadence) ---------- */
const CONN_B=new Set(["然后","但是","可是","不过","因为","所以","如果","虽然","而且","于是","后来","最后","首先","其次","另外","因此","要是","只要","无论","不管","既然","即使","哪怕","尽管","由于","比如","其实","当然","总之","可能","也许","那么","这样","还有","不然","否则","同时","接着","此外"]);
const CLAUSE_END=["的时候","以后","以前","之后","之前","的话","以来","为止","之中"];
const TIME_W=new Set(["今天","明天","昨天","现在","以前","以后","早上","上午","中午","下午","晚上","周末","去年","今年","明年","每天","有时候","后来","最近","刚才","平时","过去","将来","后天","前天","春天","夏天","秋天","冬天","星期天","星期六"]);
const PRON=new Set(["我","你","他","她","它","您","我们","你们","他们","她们","咱们","大家","这","那","这个","那个","这些","那些","这里","那里","这儿","那儿"]);
const PART=new Set(["了","吗","呢","吧","啊","的","嘛","啦","呀","呗","过","着","得","地"]);
const NEG=new Set(["不","没","没有","别","不要","未","非"]);
const PREP=new Set(["在","从","到","跟","给","对","往","离","把","被","向","比","为","用","和","与","让","叫","使","朝","沿","自"]);
const MEAS=/^[一二三四五六七八九十两几这那每半百千万]+[个本件杯瓶只条张位次块斤口辆双把家层间门节课岁天年月号点分种些]?$|^[个本件杯瓶只条张位次块斤口辆双把家层间门节课岁]$/;
/* -> {syl:[{ch,py,tone,ti}], gaps:{allow:Set,forbid:Set,hard:Set}, feet:[[sylIdx]], clauses:[[sylIdx]] } */
function chunkSentence(toks){
  const syl=[];const tokSyl=[];
  toks.forEach((t,ti)=>{if(!t.p){tokSyl.push(null);return}const chs=[...t.h],ps=sylSplit(t.p,chs.length,t.h)||[];const idx=[];chs.forEach((ch,k)=>{const py=ps[k]||pyOf(ch);idx.push(syl.length);syl.push({ch,py,tone:pyTone(py),ti,k})});tokSyl.push(idx)});
  const N=syl.length,allow=new Set(),forbid=new Set(),hard=new Set();
  // hard boundaries: punctuation between tokens
  toks.forEach((t,ti)=>{if(t.p)return;if(!/[，。！？；：、]/.test(t.h))return;let prev=ti-1;while(prev>=0&&!tokSyl[prev])prev--;if(prev>=0){const g=tokSyl[prev][tokSyl[prev].length-1];if(g<N-1){hard.add(g);allow.add(g)}}});
  // word-internal gaps are never pause sites
  tokSyl.forEach(idx=>{if(idx)for(let k=0;k<idx.length-1;k++)forbid.add(idx[k])});
  // clause-level rules
  const wordToks=toks.map((t,ti)=>({t,ti,idx:tokSyl[ti]})).filter(x=>x.idx);
  let clauseStart=true;
  wordToks.forEach((w,wi)=>{const h=w.t.h,last=w.idx[w.idx.length-1],next=wordToks[wi+1],prev=wordToks[wi-1];
    const gapAfter=last<N-1?last:null,gapBefore=w.idx[0]>0?w.idx[0]-1:null;
    if(gapAfter!=null){
      if(clauseStart&&(CONN_B.has(h)||TIME_W.has(h)))allow.add(gapAfter);
      if(clauseStart&&PRON.has(h)&&next&&!PART.has(next.t.h))allow.add(gapAfter);
      if(CLAUSE_END.some(e=>h.endsWith(e)&&h.length>=2))allow.add(gapAfter);
      if(h==="的"&&prev&&next&&wi>=2){let span=0;for(let k=wi-1;k>=0&&span<6;k--){if(hard.has(wordToks[k].idx[wordToks[k].idx.length-1]))break;span+=wordToks[k].idx.length}if(span>=3&&next.idx.length>=2)allow.add(gapAfter)}
      if(NEG.has(h)||PREP.has(h)||MEAS.test(h))forbid.add(gapAfter);
      if(next&&PART.has(next.t.h))forbid.add(gapAfter);
    }
    if(gapBefore!=null&&PART.has(h))forbid.add(gapBefore);
    clauseStart=gapAfter!=null&&hard.has(gapAfter);
  });
  hard.forEach(g=>forbid.delete(g));allow.forEach(g=>forbid.delete(g));
  // feet: words of two syllables are feet; single syllables pair with a neighbour; 3 = 2+1, 4 = 2+2
  const feet=[];let carry=null;
  wordToks.forEach((w,wi)=>{const idx=w.idx,next=wordToks[wi+1];const isPart=PART.has(w.t.h),endsClause=hard.has(idx[idx.length-1]);
    if(idx.length===1){
      if(carry){feet.push([...carry,idx[0]]);carry=null}
      else if(isPart){if(feet.length&&!hard.has(feet[feet.length-1][feet[feet.length-1].length-1]))feet[feet.length-1].push(idx[0]);else feet.push([idx[0]])}
      else if(next&&next.idx.length===1&&!endsClause&&!PART.has(next.t.h)){carry=[idx[0]]}
      else if(feet.length&&!hard.has(feet[feet.length-1][feet[feet.length-1].length-1])&&feet[feet.length-1].length<3)feet[feet.length-1].push(idx[0]);
      else feet.push([idx[0]]);
    }else{if(carry){feet.push(carry);carry=null}for(let k=0;k<idx.length;k+=2){const part=idx.slice(k,k+2);if(part.length===1&&feet.length&&feet[feet.length-1].length===2)feet[feet.length-1].push(part[0]);else feet.push(part)}}
  });
  if(carry)feet.push(carry);
  const F=feet.filter(Boolean);
  const clauses=[];let cur=[];syl.forEach((s,k)=>{cur.push(k);if(hard.has(k)||k===N-1){clauses.push(cur);cur=[]}});
  return{syl,gaps:{allow,forbid,hard},feet:F,clauses,N};
}
/* text with feet (thin spaces) and clause marks; optional pause marks per gap: {gap:kind} */
function chunkHTML(ck,marks,dim){
  const footEnd=new Set(ck.feet.map(f=>f[f.length-1]));let html="";
  ck.syl.forEach((s,k)=>{const neutral=s.tone===0;html+=`<span class="cs${neutral?" nt":""}${dim&&dim[k]?" "+dim[k]:""}" data-k="${k}">${esc(s.ch)}</span>`;
    const m=marks&&marks[k];if(m)html+=`<span class="pm ${m.kind}" title="${m.ms} ms">${m.kind==="wrong"?"✗":m.kind==="ok"?"‖":"·"}</span>`;
    else if(ck.gaps.hard.has(k))html+=`<span class="fb">‖</span>`;else if(ck.gaps.allow.has(k))html+=`<span class="fb soft">｜</span>`;else if(footEnd.has(k))html+=`<span class="fb ft"> </span>`});
  return html;
}
const CAD_T={"0+":{ar:2.0,wrong:1,pp:4},"1":{ar:2.0,wrong:1,pp:4},"1+":{ar:2.5,wrong:.5,pp:3},"2":{ar:3.0,wrong:.35,pp:2},"2+":{ar:3.5,wrong:.25,pp:1.5},"3":{ar:4.0,wrong:.15,pp:1}};
const modelAR=()=>5.5*(S.set.rate||1);
/* metrics for one recorded sentence */
function cadenceMetrics(fr,vc,syls,ck,info){
  const N=ck.N,totalMs=vc.first>=0?(vc.last-vc.first+1)*10:0;let pauseMs=0;vc.pauses.forEach(p=>pauseMs+=p.ms);const phonMs=Math.max(1,totalMs-pauseMs);
  const ar=N/(phonMs/1000),pace=ar/modelAR();
  const pauses=vc.pauses.map(p=>{let gap=null;for(let k=0;k<syls.length-1;k++){if(syls[k].b<=p.a+1&&syls[k+1].a>=p.b-1){gap=k;break}}if(gap==null){for(let k=0;k<syls.length-1;k++)if(syls[k].b<=p.a+2){gap=k}}
    const kind=gap==null?"tol":ck.gaps.forbid.has(gap)?"wrong":ck.gaps.allow.has(gap)?"ok":"tol";return{gap,ms:p.ms,kind}});
  const wrong=pauses.filter(p=>p.kind==="wrong").length,ok=pauses.filter(p=>p.kind==="ok").length;
  const sp=info.sp;const st=f=>12*Math.log2(f/100);
  // neutral-tone length ratio and half-third shape
  const neutral=[],half3=[];const surf=anSurface(ck.syl.map(s=>s.tone)).map(x=>x.s);
  syls.forEach((s,k)=>{if(k>=N)return;if(surf[k].startsWith("0")&&k>0&&syls[k-1].ms>0)neutral.push({k,ratio:s.ms/syls[k-1].ms});
    if(surf[k]==="3h"&&s.f0.length>=4){const c=anContour(s.f0,sp);if(c){const mn=Math.min(...c);half3.push({k,dip:c[9]-mn>=0.9,low:Math.max(...c)<=2.6})}}});
  // pitch span, declination, final movement
  const vf=[];for(let i=0;i<fr.n;i++)if(vc.f0[i])vf.push({t:i/100,s:st(vc.f0[i])});
  let span=0,decl=0,finalMove=null;
  if(vf.length>=10){const ss=vf.map(v=>v.s);span=anPct(ss,.95)-anPct(ss,.05);const n=vf.length;let sx=0,sy=0,sxx=0,sxy=0;vf.forEach(v=>{sx+=v.t;sy+=v.s;sxx+=v.t*v.t;sxy+=v.t*v.s});const den=n*sxx-sx*sx;decl=den?(n*sxy-sx*sy)/den:0;
    const lastT=vf[vf.length-1].t,tail=vf.filter(v=>v.t>lastT-0.1),pre=vf.filter(v=>v.t<=lastT-0.1&&v.t>lastT-0.3);if(tail.length>=3&&pre.length>=5)finalMove=tail.reduce((a,v)=>a+v.s,0)/tail.length-pre.reduce((a,v)=>a+v.s,0)/pre.length}
  const lastTone=ck.syl[N-1]?ck.syl[N-1].tone:0;
  const rise=info.statement&&finalMove!=null&&finalMove>1.0&&lastTone!==2;
  return{N,totalMs,phonMs,ar,pace,pauses,wrong,ok,tol:pauses.length-wrong-ok,pp:pauses.length/Math.max(1,N)*10,mlr:N/(pauses.length+1),neutral,half3,span,decl,finalMove,rise};
}
/* feedback lines for a result (at most two flags + praise) */
function cadenceLines(m,ck,ex){
  const lv=tgt().speak,T=CAD_T[lv]||CAD_T["1+"],out=[],flags=[];
  const paceTxt=`Pace ${m.ar.toFixed(1)} syllables/s — ${Math.round(100*m.pace)}% of the model${m.ar>=T.ar?" ✓":" (aim ≥ "+T.ar+" for ILR "+lv+")"}`;
  if(m.pauses.length){const w=m.pauses.filter(p=>p.kind==="wrong");const where=w.slice(0,2).map(p=>"after "+ck.syl[p.gap].ch).join(", ");
    if(w.length)flags.push(`${w.length} pause${w.length>1?"s":""} inside a group (${where}) — keep each group as one breath`);
    else if(m.pp>T.pp)flags.push(`${m.pauses.length} pauses in ${m.N} syllables — natives pause only at ‖ marks`);}
  const dip=m.half3.filter(h=>h.dip);if(dip.length)flags.push(`${ck.syl[dip[0].k].ch} dipped and rose — inside a word keep tone 3 low and flat (half-third)`);
  const longN=m.neutral.filter(n=>n.ratio>0.8);if(longN.length)flags.push(`${ck.syl[longN[0].k].ch} is as long as the syllable before it — make the neutral tone short and light`);
  if(m.rise)flags.push("the ending rose like a question — statements fall at the end");
  out.push(paceTxt);
  if(!flags.length){if(m.pauses.length===0&&m.N>=6)out.push("One breath, no breaks — natural grouping");else if(m.ok)out.push("Pauses in the right places ✓");}
  flags.slice(0,2).forEach(f=>out.push(f));
  const psc=(m.wrong?"停连不当":"停连基本得当")+"，"+(m.pace<0.5?"语速偏慢":m.pace<0.8?"语速适中":"语速自然")+(m.rise?"，句末语调偏升":"");
  return{lines:out,psc,flags:flags.length,pass:!flags.length&&m.ar>=T.ar};
}
/* ---- exercises ---- */
const CAD_EX=[["chunk","Chunks"],["beat","Beat"],["squeeze","Squeeze"],["end","Endings"],["shadow","Shadow"]];
const ENDINGS=[["他来了","He's coming / he came"],["你吃饭了","You've eaten"],["我们明天去","We're going tomorrow"],["她是老师","She's a teacher"],["你喜欢这个","You like this one"],["他在家","He's at home"]];
let CD=null,cdAuto=null,cdBeat=null;
function cadDoneToday(){return S.cad&&S.cad.day===today()?S.cad.n:0}
function cadCount(){if(!cadAvailable())return 0;return Math.max(0,3-cadDoneToday())}
function cadAvailable(){if(NATIVE){const v=versionInfo();const a=parseFloat(v.app||"0");if(a&&a<2.2)return false}return auSupported()}
function cadPool(ex){
  const pool=CARDS.filter(c=>inLv(c)&&c.toks.filter(t=>t.p).reduce((n,t)=>n+[...t.h].length,0)>=(ex==="squeeze"?4:6));
  if(ex==="squeeze"){const f=pool.filter(c=>{const ck=chunkSentence(c.toks);const tones=ck.syl.map(s=>s.tone);return tones.some((t,i)=>t===0&&i>0)||tones.some((t,i)=>t===3&&i<tones.length-1&&tones[i+1]!==3)});return f.length?f:pool}
  const known=pool.filter(c=>S.cards[c.id]);return known.length>=5?known:pool;
}
function cadPick(ex){if(ex==="end"){const it=ENDINGS[Math.floor(Math.random()*ENDINGS.length)];return{end:it,step:0}}const pool=cadPool(ex);if(!pool.length)return null;const c=pool[Math.floor(Math.random()*pool.length)];return{card:c}}
function cadStart(ex){cadStop(true);const p=cadPick(ex);if(!p){CD={ex,empty:true};renderCadence();return}
  if(p.end){const [zh,en]=p.end;CD={ex,end:p.end,step:0,phase:"idle",res:[],card:null};cdEndCard(0)}
  else{CD={ex,card:p.card,ck:chunkSentence(p.card.toks),phase:"idle",res:null,tries:0,level:S.cad.shadow||0.7}}
  renderCadence();window.scrollTo({top:0});
}
function cdEndCard(step){const [zh,en]=CD.end;const forms=[zh+"。",zh+"吗？",zh+"？"];const t={id:"end",toks:[],en};const text=forms[step];t.toks=[...zh].map(c=>({h:c,p:pyOf(c),m:""})).concat(step===1?[{h:"吗",p:"ma",m:"(question)"}]:[]).concat([{h:step===0?"。":"？"}]);CD.card=t;CD.ck=chunkSentence(t.toks);CD.step=step;CD.text=text;CD.phase="idle";CD.res=null;CD.err=""}
function cadStop(silent){clearTimeout(cdAuto);cdAuto=null;if(cdBeat){clearInterval(cdBeat.iv);try{cdBeat.ctx.close()}catch(e){}cdBeat=null}if(AU.on){auStop()}if(!silent&&CD){CD.phase="idle";renderCadence()}}
async function cadRecord(){
  if(!CD||CD.phase==="rec")return;stopSpeech();CD.phase="rec";CD.err="";renderCadence();
  let spoke=false,lastLoud=0,t0=Date.now();
  const ok=await auStart(l=>{const m=$("cdLvl");if(m)m.style.width=Math.min(100,l*600)+"%";const now=Date.now();if(l>0.012){spoke=true;lastLoud=now}if(spoke&&now-lastLoud>1400&&now-t0>1500)cadFinish();else if(now-t0>15000)cadFinish()});
  if(!ok){CD.phase="idle";CD.err=AU.err==="not_granted"?"The page can't use the microphone. On Android, allow the microphone for HSK Reader; this needs app version 2.2 or later.":AU.err==="no_mic"?"No microphone found.":"Couldn't start recording.";renderCadence()}
}
function cadFinish(){
  if(!CD||CD.phase!=="rec")return;const a=auStop();CD.phase="done";
  if(!a||a.dur<0.4){CD.res=null;CD.err="Nothing recorded — try again.";renderCadence();return}
  const fr=anFrames(a.pcm,a.sr),vc=anVoice(fr);
  if(vc.first<0||(vc.last-vc.first)<20){CD.res=null;CD.err="I couldn't hear speech — speak a little louder, closer to the phone.";renderCadence();return}
  const spClip=anSpeaker(vc.f0),sp=anSpeakerMerge(spClip)||spClip;if(spClip){S.sp.f0=anSpeakerMerge(spClip)}
  const syls=anSyllables(fr,vc,CD.ck.N);
  const statement=CD.ex==="end"?CD.step===0:!/[？?]/.test(CD.card.toks.map(t=>t.h).join(""));
  const m=cadenceMetrics(fr,vc,syls,CD.ck,{sp,statement});
  const surf=anSurface(CD.ck.syl.map(s=>s.tone)).map(x=>x.s);
  syls.forEach((s,k)=>{if(k<surf.length){const r=anTone(s,surf[k],sp);s.ok=r.ok;s.contour=r.contour;s.closest=r.closest}});
  CD.res={m,syls,sp,surf,fb:cadenceLines(m,CD.ck,CD.ex)};CD.tries++;
  if(CD.ex==="end"){const fm=m.finalMove;const want=CD.step===0?"fall":CD.step===1?"fall":"rise";const got=fm==null?null:fm>1?"rise":fm<-0.5?"fall":"level";CD.res.endOk=got===null?null:want==="rise"?got==="rise":got!=="rise";CD.res.endGot=got;CD.res.fb.lines=[CD.step===0?"Statement: the end should fall":CD.step===1?"吗 question: 吗 itself falls — the lift comes before it":"Question without 吗: the end rises",got==null?"Couldn't read the ending — say it a little louder":"Your ending "+(got==="rise"?"rose":got==="fall"?"fell":"stayed level")+(CD.res.endOk?" ✓":" — try again")]}
  if(CD.ex==="beat"&&cdBeat){const tgtAR=cdBeat.bpm/60*2;CD.res.fb.lines.unshift(`Beat ${cdBeat.bpm}: target ${tgtAR.toFixed(1)} syllables/s, you ${m.ar.toFixed(1)}${Math.abs(m.ar-tgtAR)/tgtAR<0.15?" ✓ in step":m.ar<tgtAR?" — a little behind the beat":" — ahead of the beat"}`)}
  if(!S.cad)S.cad={hist:[],n:0,day:0};const t=today();if(S.cad.day!==t){S.cad.day=t;S.cad.n=0}S.cad.n++;
  S.cad.hist.push({day:t,ex:CD.ex,ar:+m.ar.toFixed(2),pace:+m.pace.toFixed(2),p:m.pauses.length,w:m.wrong,N:m.N,flags:CD.res.fb.flags});if(S.cad.hist.length>60)S.cad.hist=S.cad.hist.slice(-60);
  if(CD.ex==="shadow"&&CD.res.fb.pass&&m.pace>=0.85*CD.level/1&&CD.level<1){S.cad.shadow=Math.min(1,+(CD.level+0.15).toFixed(2))}
  logReview();save();renderCadence();
  requestAnimationFrame(()=>{const cv=$("cdStrip");if(cv)anDrawStrip(cv,syls.slice(0,CD.ck.N),surf,sp,CD.ck.syl.map(s=>s.ch))});
}
function cadHear(whole){if(!CD||!canSpeak())return;const text=CD.ex==="end"?CD.text:CD.card.toks.map(t=>t.h).join("");if(whole||CD.ex==="end"){speak(text,false);return}
  const parts=CD.ck.clauses.map(c=>c.map(k=>CD.ck.syl[k].ch).join(""));let i=0;const next=()=>{if(!CD)return;if(i<parts.length){speakThen(parts[i++],()=>setTimeout(next,350))}else speakThen(text,()=>{})};next()}
function cadBeatStart(){if(cdBeat)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const ctx=new AC();const bpm=(S.cad&&S.cad.bpm)||110;cdBeat={ctx,bpm,iv:null,n:0};
  const tick=()=>{try{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=cdBeat.n%2?880:1200;g.gain.value=0.15;o.connect(g);g.connect(ctx.destination);const t=ctx.currentTime;o.start(t);g.gain.setValueAtTime(0.15,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.06);o.stop(t+0.07)}catch(e){}cdBeat.n++;const b=$("cdBeatDot");if(b){b.classList.add("on");setTimeout(()=>b.classList.remove("on"),90)}};
  cdBeat.iv=setInterval(tick,60000/bpm);tick()}
function cadBeatStop(){if(!cdBeat)return;clearInterval(cdBeat.iv);try{cdBeat.ctx.close()}catch(e){}cdBeat=null}
function renderCadence(){
  const el=$("rPractice"),ex=CD?CD.ex:(S.set.cadex||"chunk");
  const tabs=`<div class="modes" style="justify-content:flex-start;margin:0 0 8px">${CAD_EX.map(([k,n])=>`<button class="chip sm${ex===k?" on":""}" data-cadex="${k}">${n}</button>`).join("")}</div>`;
  const intro={chunk:"Read the sentence in its natural groups: one breath per ‖ group, no breaks inside a word or before 了/吗. Hear it group by group, then record.",beat:"Two-by-two: tap once per foot (two syllables) with the beat and read in time. Start slow, then raise the beat.",squeeze:"Neutral tones short and light; tone 3 inside a word low and flat (no dip-rise). Hear it, then record.",end:"Statements fall at the end. A 吗 question lifts before 吗 and 吗 itself falls. Only a question without 吗 rises.",shadow:"Hear the model, then say it straight after at the same pace. The model speeds up as you keep up."}[ex];
  if(!cadAvailable()){el.innerHTML=saySubHTML()+tabs+`<div class="card"><div class="cmph">Cadence</div><p class="msg" style="text-align:left">${NATIVE?"Cadence practice records your voice directly and needs app version 2.2 or later — Progress › Check now.":"This browser can't record audio here."}</p></div>`;return}
  if(!CD||CD.empty){el.innerHTML=saySubHTML()+tabs+`<div class="card"><div class="cmph">Cadence · ${CAD_EX.find(x=>x[0]===ex)[1]}</div><p class="msg" style="text-align:left;margin-top:4px">${esc(intro)}</p>${CD&&CD.empty?`<p class="hint">No sentences at your levels fit this exercise yet.</p>`:""}<div class="tools" style="justify-content:flex-start"><button class="btn main" id="cdStart">Start</button></div><p class="hint" style="text-align:left">${cadDoneToday()} sentence${cadDoneToday()===1?"":"s"} today · goal 3. Pace is judged against the model voice at your speed setting; pauses against the ‖ and ｜ marks.</p></div>`+cadHistHTML();return}
  const ck=CD.ck,r=CD.res,rec=CD.phase==="rec";
  const marks={};if(r)r.m.pauses.forEach(p=>{if(p.gap!=null)marks[p.gap]={kind:p.kind,ms:p.ms}});
  const dim={};if(r)r.syls.forEach((s,k)=>{if(s.ok===false)dim[k]="bad"});
  const textHTML=CD.ex==="end"?`<div class="zh cad" lang="zh-CN">${chunkHTML(ck,marks,dim)}${CD.step===0?"。":"？"}</div><div class="en">${esc(CD.end[1])} — ${["as a statement","as a 吗 question","as a question without 吗"][CD.step]}</div>`:`<div class="zh cad" lang="zh-CN">${chunkHTML(ck,marks,dim)}</div><div class="en">${esc(CD.card.en)}</div>`;
  const legend=`<div class="hint" style="text-align:left">‖ breath group · ｜ optional pause · ✗ a pause where none belongs${r&&r.syls.some(s=>s.ok===false)?" · red syllable: tone sounded different":""}</div>`;
  let body="";
  if(rec)body=`<div class="meter"><i id="cdLvl"></i></div><div class="hint">Listening… stops by itself after you finish</div><div class="tools"><button class="btn mic on" id="cdStop">${MIC}Stop</button></div>`;
  else if(r){body=`<ul class="tips cadl">${r.fb.lines.map(l=>`<li>${esc(l)}</li>`).join("")}</ul><canvas id="cdStrip" class="strip" aria-label="Pitch contour"></canvas><div class="hint" style="text-align:left">${esc(r.fb.psc)}${r.m.span?" · pitch span "+r.m.span.toFixed(1)+" st":""}</div>
    <div class="tools">${canSpeak()?`<button class="btn" id="cdHear">${SPK}Model</button>`:""}<button class="btn mic main" id="cdRec">${MIC}Again</button><button class="btn main" id="cdNext">${CD.ex==="end"&&CD.step<2?"Next form":"Next"}</button></div>`}
  else body=`${CD.err?`<div class="msg">${esc(CD.err)}</div>`:""}${CD.ex==="beat"?`<div class="beatbar"><span class="dot" id="cdBeatDot"></span><span>Beat <b>${(S.cad&&S.cad.bpm)||110}</b> per foot</span><button class="btn" data-bpm="-10">−</button><button class="btn" data-bpm="10">+</button><button class="btn" id="cdBeatT">${cdBeat?"Stop beat":"Start beat"}</button></div>`:""}${CD.ex==="shadow"?`<div class="hint">Model at ${Math.round(CD.level*100)}% speed</div>`:""}
    <div class="tools">${canSpeak()?`<button class="btn" id="cdHear">${SPK}${CD.ex==="shadow"?"Model, then speak":CD.ex==="chunk"?"Hear by groups":"Model"}</button>`:""}<button class="btn mic main" id="cdRec">${MIC}Record</button><button class="btn" id="cdNext">Skip</button></div>`;
  el.innerHTML=saySubHTML()+tabs+`<div class="meta"><span>${CAD_EX.find(x=>x[0]===ex)[1]}${CD.tries?" · try "+CD.tries:""}</span><span>${cadDoneToday()} / 3 today</span></div><div class="card wcard">${textHTML}${legend}${body}</div>`;
}
function cadHistHTML(){const h=(S.cad&&S.cad.hist||[]).slice(-6).reverse();if(!h.length)return"";return`<div class="card" style="margin-top:10px"><div class="cmph">Recent</div>${h.map(x=>`<div class="row" style="grid-template-columns:70px minmax(0,1fr) auto"><b>${esc(CAD_EX.find(e=>e[0]===x.ex)?.[1]||x.ex)}</b><span style="font-size:14px;color:var(--mute)">${x.ar.toFixed(1)} syl/s · ${Math.round(100*x.pace)}% of model</span><span>${x.p} pause${x.p===1?"":"s"}${x.w?" · "+x.w+" misplaced":""}</span></div>`).join("")}</div>`}
/* shadow: model then record automatically */
function cadShadowGo(){if(!CD||CD.ex!=="shadow")return;const text=CD.card.toks.map(t=>t.h).join("");const keep=S.set.rate;S.set.rate=CD.level;speakThen(text,()=>{S.set.rate=keep;setTimeout(()=>{if(CD&&CD.phase==="idle")cadRecord()},300)});S.set.rate=keep}
