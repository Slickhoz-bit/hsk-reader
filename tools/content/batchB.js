/* ---------- Handwriting: write characters stroke by stroke (HSK 3.0 手写汉字 list, 1,200 characters) ---------- */
const HW=(()=>{const bin=atob(HWD),n=bin.length,b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=bin.charCodeAt(i);const idx={},cs=[...HWC],lv={},py=HWP.split("|"),gl=HWG.split("|");let p=0;cs.forEach((c,i)=>{idx[c]=p;lv[c]=+HWL[i];const ns=b[p++];for(let s=0;s<ns;s++){p+=1+2*b[p]}});return{b,idx,lv,cs,py:Object.fromEntries(cs.map((c,i)=>[c,py[i]])),gl:Object.fromEntries(cs.map((c,i)=>[c,gl[i]]))}})();
function hwStrokes(ch){let p=HW.idx[ch];if(p==null)return null;const b=HW.b,ns=b[p++],out=[];for(let s=0;s<ns;s++){const np=b[p++],pts=[];for(let i=0;i<np;i++){pts.push([b[p]*4+2,b[p+1]*4+2]);p+=2}out.push(pts)}return out}
const hwLv=ch=>hsk3()?HW.lv[ch]:(LV_3TO2[HW.lv[ch]]||[6])[0];
const hwInLv=ch=>S.set.lv.includes(hwLv(ch));
function hwNewLeft(){return Math.max(0,S.set.per-(S.hwnd.day===today()?S.hwnd.n:0))}
const hwDueList=()=>{const t=today();return Object.keys(S.hw).filter(h=>HW.idx[h]!=null&&S.hw[h].due<=t&&!isLeech(S.hw[h]))};
function hwNewList(){const met=new Set();Object.keys(S.words).forEach(w=>[...w].forEach(c=>met.add(c)));return HW.cs.filter(c=>hwInLv(c)&&!S.hw[c]).sort((a,b)=>(met.has(b)-met.has(a))||(HW.lv[a]-HW.lv[b]))}
function hwCount(){return hwDueList().length+Math.min(hwNewLeft(),hwNewList().length)}
let hwq=[],hwcur=null,HWS=null,hwAnim=null;
function buildHW(){const due=hwDueList().sort((a,b)=>S.hw[a].due-S.hw[b].due),fr=hwNewList().slice(0,hwNewLeft());hwq=[...due,...fr];hwcur=hwq.shift()||null;newHW()}
function newHW(){cancelAuto();hwStopAnim();HWS=hwcur?{strokes:hwStrokes(hwcur),i:0,done:false,mist:0,hints:0,trace:!S.hw[hwcur],drawn:[],flash:null,order:0,manual:false,gaveUp:false}:null}
/* geometry */
const hwLen=pts=>{let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return L};
function hwResample(pts,n){if(pts.length===1)return Array(n).fill(pts[0]);const L=hwLen(pts)||1,step=L/(n-1),out=[pts[0]];let acc=0,i=1,prev=pts[0];while(out.length<n&&i<pts.length){const seg=Math.hypot(pts[i][0]-prev[0],pts[i][1]-prev[1]);if(acc+seg>=step-1e-6){const t=(step-acc)/seg,q=[prev[0]+(pts[i][0]-prev[0])*t,prev[1]+(pts[i][1]-prev[1])*t];out.push(q);prev=q;acc=0}else{acc+=seg;prev=pts[i];i++}}while(out.length<n)out.push(pts[pts.length-1]);return out}
const hwDist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function hwShape(u,e){const n=16,A=hwResample(u,n),B=hwResample(e,n);let d=0;for(let i=0;i<n;i++)d+=hwDist(A[i],B[i]);return d/n}
function hwDir(u,e){const du=[u[u.length-1][0]-u[0][0],u[u.length-1][1]-u[0][1]],de=[e[e.length-1][0]-e[0][0],e[e.length-1][1]-e[0][1]],lu=Math.hypot(...du),le=Math.hypot(...de);if(lu<1||le<1)return 1;return(du[0]*de[0]+du[1]*de[1])/(lu*le)}
/* Does a user stroke (1024-unit frame) match an expected median? -> {ok, reversed} */
function hwMatch(u,e){
  if(u.length<2)u=[u[0],[u[0][0]+1,u[0][1]+1]];
  const lu=hwLen(u),le=hwLen(e),dot=le<90;
  const start=hwDist(u[0],e[0]),end=hwDist(u[u.length-1],e[e.length-1]),shape=hwShape(u,e),dir=hwDir(u,e);
  if(dot)return{ok:shape<=170&&lu<=260,reversed:false};
  const ratio=lu/le,ok=shape<=150&&start<=230&&end<=230&&ratio>=0.45&&ratio<=2.1&&dir>=0.5;
  if(ok)return{ok:true,reversed:false};
  const r=[...u].reverse();
  if(hwShape(r,e)<=150&&hwDist(r[0],e[0])<=230&&ratio>=0.45&&ratio<=2.1&&hwDir(r,e)>=0.5)return{ok:false,reversed:true};
  return{ok:false,reversed:false};
}
/* canvas */
function hwCanvas(){const c=$("hwC");if(!c)return null;const size=c.clientWidth||300,dpr=Math.min(2,window.devicePixelRatio||1);if(c.width!==Math.round(size*dpr)){c.width=Math.round(size*dpr);c.height=Math.round(size*dpr)}const g=c.getContext("2d");g.setTransform(dpr*size/1024,0,0,dpr*size/1024,0,0);return{c,g,size}}
function hwStrokePath(g,pts){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);if(pts.length===1)g.lineTo(pts[0][0]+1,pts[0][1]+1);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.stroke()}
function hwDraw(live){
  const cv=hwCanvas();if(!cv||!HWS)return;const{g}=cv;g.clearRect(0,0,1024,1024);
  const dark=document.documentElement.dataset.theme==="dark"||(document.documentElement.dataset.theme!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
  g.lineCap="round";g.lineJoin="round";
  g.strokeStyle=dark?"#2a2d33":"#e2e2e2";g.lineWidth=4;g.setLineDash([14,14]);g.beginPath();g.moveTo(512,0);g.lineTo(512,1024);g.moveTo(0,512);g.lineTo(1024,512);g.stroke();g.setLineDash([]);
  if(HWS.trace||HWS.done||HWS.gaveUp){g.strokeStyle=dark?"#3a3d45":"#d6d6d6";g.lineWidth=74;HWS.strokes.forEach(s=>hwStrokePath(g,s))}
  g.strokeStyle=dark?"#e8e6e3":"#1a1a1a";g.lineWidth=70;HWS.drawn.forEach(s=>hwStrokePath(g,s));
  if(HWS.flash){g.strokeStyle=HWS.flash.ok?"var(--teal)":"#d44";g.strokeStyle=HWS.flash.ok?(dark?"#4fc3b5":"#1d8f82"):(dark?"#ff6b6b":"#c62828");g.lineWidth=70;g.globalAlpha=0.7;hwStrokePath(g,HWS.flash.pts);g.globalAlpha=1}
  if(live&&live.length){g.strokeStyle=dark?"#e8e6e3":"#1a1a1a";g.lineWidth=70;hwStrokePath(g,live)}
  if(hwAnim&&hwAnim.pts){g.strokeStyle=dark?"#4fc3b5":"#1d8f82";g.lineWidth=70;hwStrokePath(g,hwAnim.pts)}
}
function hwStopAnim(){if(hwAnim&&hwAnim.raf)cancelAnimationFrame(hwAnim.raf);hwAnim=null}
/* animate one expected stroke (hint) or all strokes in order */
function hwAnimate(list,done){
  hwStopAnim();const strokes=list.map(i=>hwStrokes(hwcur)[i]);let si=0,t0=0;
  const step=now=>{if(!hwAnim)return;if(!t0)t0=now;const s=strokes[si],dur=Math.max(350,hwLen(s)*0.9);const f=Math.min(1,(now-t0)/dur);const n=16,R=hwResample(s,n);hwAnim.pts=R.slice(0,Math.max(2,Math.round(f*n)));hwDraw();if(f>=1){si++;t0=0;if(si>=strokes.length){hwAnim.pts=null;hwAnim=null;hwDraw();if(done)done();return}}hwAnim.raf=requestAnimationFrame(step)};
  hwAnim={raf:requestAnimationFrame(step),pts:null};
}
let hwPts=null;
function hwPointer(e){
  const c=$("hwC");if(!c||!HWS||HWS.done||HWS.gaveUp)return;const r=c.getBoundingClientRect(),k=1024/r.width;
  const pt=[(e.clientX-r.left)*k,(e.clientY-r.top)*k];
  if(e.type==="pointerdown"){hwStopAnim();hwPts=[pt];try{c.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault();return}
  if(!hwPts)return;
  if(e.type==="pointermove"){const last=hwPts[hwPts.length-1];if(hwDist(last,pt)>=6)hwPts.push(pt);hwDraw(hwPts);e.preventDefault();return}
  const u=hwPts;hwPts=null;if(hwLen(u)<12&&u.length<3){hwDraw();return}
  hwStrokeDone(u);
}
function hwStrokeDone(u){
  const exp=HWS.strokes[HWS.i],m=hwMatch(u,exp);
  if(m.ok){HWS.drawn.push(u);HWS.i++;HWS.flash=null;HWS.msg="";if(HWS.i>=HWS.strokes.length)hwFinish();else hwDraw();hwStatus();return}
  // out of order: accept a later stroke if it matches clearly, note it
  let other=-1;for(let j=HWS.i+1;j<HWS.strokes.length;j++){if(HWS.drawn.some(d=>d.__k===j))continue;if(hwMatch(u,HWS.strokes[j]).ok){other=j;break}}
  if(other>=0&&!HWS.drawn.some(d=>d.__k===other)){u.__k=other;HWS.drawn.push(u);HWS.order++;HWS.msg=`That was stroke ${other+1} — stroke ${HWS.i+1} comes first.`;hwSkipDone();hwDraw();hwStatus();return}
  HWS.mist++;HWS.flash={pts:u,ok:false};HWS.msg=m.reversed?"Right shape, wrong direction — strokes go left→right, top→bottom.":HWS.mist>=3?"Watch the hint, then try again.":"Not that stroke — try again.";hwDraw();hwStatus();
  if(HWS.mist>=3&&HWS.mist%3===0){HWS.hints++;hwAnimate([HWS.i],()=>{HWS.flash=null;hwDraw()})}
  else setTimeout(()=>{if(HWS&&HWS.flash&&HWS.flash.pts===u){HWS.flash=null;hwDraw()}},700);
}
/* strokes drawn out of order count as done; advance past them */
function hwSkipDone(){while(HWS.i<HWS.strokes.length&&HWS.drawn.some(d=>d.__k===HWS.i))HWS.i++;if(HWS.i>=HWS.strokes.length)hwFinish()}
function hwSug(){if(!HWS||!HWS.done)return-1;if(HWS.gaveUp)return 0;const m=HWS.mist+HWS.order;let g=HWS.hints?0:m>=4?0:m>=2?1:m===1?2:3;if(HWS.trace&&g>2)g=2;return g}
function hwFinish(){if(!HWS||HWS.done)return;HWS.done=true;HWS.msg="";hwDraw();if(S.set.auto)startAuto("hw",2600,()=>rateHW(hwSug()));renderHW()}
function hwGiveUp(){if(!HWS||HWS.done)return;HWS.gaveUp=true;HWS.done=true;hwDraw();hwAnimate(HWS.strokes.map((s,i)=>i));if(S.set.auto)startAuto("hw",4500,()=>rateHW(0));renderHW()}
function rateHW(g){if(!hwcur||!HWS||!HWS.done)return;cancelAuto();hwStopAnim();logReview();const t=today();if(!S.hw[hwcur]){if(S.hwnd.day!==t)S.hwnd={day:t,n:0};S.hwnd.n++}S.hw[hwcur]=next(S.hw[hwcur]||blank(),g);if(g===0)hwq.splice(Math.min(3,hwq.length),0,hwcur);save();hwcur=hwq.shift()||null;newHW();renderHW();window.scrollTo({top:0})}
function hwExample(ch){const met=Object.keys(S.words).filter(w=>w.length>1&&w.includes(ch)&&WORDS[w]);const pool=met.length?met:Object.keys(WORDS).filter(w=>w.length>1&&w.includes(ch));if(!pool.length)return null;const w=pool.sort((a,b)=>wordLv(a)-wordLv(b))[0];return{w,blank:[...w].map(c=>c===ch?"＿":c).join(""),p:WORDS[w].p,m:WORDS[w].m}}
function hwStatus(){const el=$("hwMsg");if(el&&HWS)el.innerHTML=HWS.msg?esc(HWS.msg):`Stroke <b>${Math.min(HWS.i+1,HWS.strokes.length)}</b> of ${HWS.strokes.length}`}
const WRSUBS=[["py","Pinyin"],["hand","Handwriting"]];
function writeSubHTML(){const m=S.set.wrsub||"py";return`<div class="modes" style="justify-content:flex-start;margin:0 0 10px">${WRSUBS.map(([k,n])=>`<button class="chip${m===k?" on":""}" data-wrsub="${k}" aria-pressed="${m===k}">${n}${k==="hand"&&hwCount()?" · "+hwCount():k==="py"&&wwCount()?" · "+wwCount():""}</button>`).join("")}</div>`}
function renderHW(){
  const el=$("wWrite");
  if(!hwcur){deckEmpty("hand");el.innerHTML=writeSubHTML()+`<div class="card done"><div class="zh">写字</div><p>${Object.keys(S.hw).length?"Nothing due for handwriting right now.":"Write characters stroke by stroke with your finger. New characters show the strokes to trace; reviews ask you to write from the pinyin and meaning. Characters come from the HSK 3.0 handwriting list for your levels, those from words you've met first."}</p>${hwNewList().length&&!hwNewLeft()?`<p class="hint">Today's ${S.set.per} new characters are done; more tomorrow.</p>`:""}</div>`;return}
  const st=S.hw[hwcur],sug=hwSug(),ex=hwExample(hwcur),single=WORDS[hwcur];
  el.innerHTML=writeSubHTML()+`<div class="meta"><span>Due <b>${hwq.length+1}</b></span><span>${st?"Review":"New character"}${HWS.trace?" · trace":""}</span></div>
  <div class="card wcard hwcard"><span class="lv">${lvName(hwLv(hwcur))}</span>
    <div class="hwprompt"><div class="py" style="font-size:22px;font-weight:700">${esc(HW.py[hwcur])}</div><div class="q" style="font-size:17px">${esc(HW.gl[hwcur]||(single?single.m:""))}</div>
      ${ex?`<div class="hint" lang="zh-CN" style="font-size:16px">${esc(ex.blank)} <span style="font-family:system-ui">· ${esc(ex.p)} · ${esc(ex.m)}</span></div>`:""}</div>
    <div class="hwbox"><canvas id="hwC" aria-label="Writing area"></canvas>${HWS.done||HWS.gaveUp?`<div class="hwbig" lang="zh-CN">${hwcur}</div>`:""}</div>
    <div class="hint" id="hwMsg"></div>
    ${HWS.done?`<div class="verdict" style="color:${HWS.gaveUp?"var(--red)":sug>=2?"var(--teal)":"var(--amber)"}">${HWS.gaveUp?"Shown":sug===3?"Perfect":sug===2?"Good":sug===1?"Shaky":"Needs work"} · ${HWS.strokes.length} strokes${HWS.mist?` · ${HWS.mist} miss${HWS.mist>1?"es":""}`:""}${HWS.order?` · ${HWS.order} out of order`:""}${HWS.hints?` · ${HWS.hints} hint${HWS.hints>1?"s":""}`:""}</div>`
    :`<div class="tools"><button class="btn" id="hwShow">Show strokes</button><button class="btn" id="hwClear">Clear</button>${canSpeak()?`<button class="btn" id="hwHear">${SPK}Hear it</button>`:""}<button class="btn" id="hwIdk">I don't know</button></div>`}
  </div>
  ${HWS.done&&S.set.auto&&!HWS.manual?autoHTML("Rated",sug,"hwNext","hwChange"):""}
  <div class="rate" ${HWS.done&&(!S.set.auto||HWS.manual)?"":"hidden"}>${["Again","Hard","Good","Easy"].map((n,g)=>`<button class="${g===0?"a":g===2?"g":""}${g===sug?" sug":""}" data-hwg="${g}">${n}<small>${fmt(next(st||blank(),g).ivl)}</small></button>`).join("")}</div>`;
  const c=$("hwC");if(c){["pointerdown","pointermove","pointerup","pointercancel","pointerleave"].forEach(t=>c.addEventListener(t,hwPointer));c.style.touchAction="none"}
  hwStatus();requestAnimationFrame(()=>hwDraw());
}
