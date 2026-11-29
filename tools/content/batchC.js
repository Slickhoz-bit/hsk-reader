/* ---------- Grammar: the 593 points of the 2025 HSK syllabus 语法 list — browser, cloze drill, tags on sentences ---------- */
const GP=GRAM.map(r=>({id:r[0],lv:r[1],cat:GCAT[r[2]][0],catz:GCAT[r[2]][1],pat:r[3],en:r[4],ex:r[5],d:r[6],c:r[7]}));
const GBYID={};GP.forEach(p=>GBYID[p.id]=p);
const gLv=p=>hsk3()?p.lv:(LV_3TO2[p.lv]||[6])[0];
const gInLv=p=>S.set.lv.includes(gLv(p));
function gTok(h){if(WORDS[h])return{h,p:WORDS[h].p,m:WORDS[h].m};const g=GDICT[h];if(g){const i=g.indexOf("/");return{h,p:g.slice(0,i),m:g.slice(i+1)}}return{h,p:[...h].map(c=>PYMAP[c]||"").join(""),m:""}}
const gText=ex=>ex.replace(/\|/g,"");
/* example as tappable tokens; blank = [start,end) char range in the joined text to replace with a blank, fill = text shown in the blank */
function gExHTML(ex,blank,fill){
  const toks=ex.split("|");let html="",pos=0,put=false;
  toks.forEach(t=>{const a=pos,b=pos+t.length;pos=b;
    if(blank&&b>blank[0]&&a<blank[1]){const pre=t.slice(0,Math.max(0,blank[0]-a)),post=t.slice(Math.min(t.length,blank[1]-a));if(pre)html+=esc(pre);if(!put){html+=fill!=null?`<b class="gfill">${esc(fill)}</b>`:`<span class="gblank">＿＿</span>`;put=true}if(post)html+=esc(post);return}
    html+=/[一-鿿]/.test(t)?`<span class="w" data-gw="${esc(t)}">${esc(t)}</span>`:esc(t)});
  return html;
}
/* cloze candidates: an option of the point that occurs exactly once in an example */
function gCloze(p){const out=[];p.ex.forEach(ex=>{const t=gText(ex);p.c.forEach(o=>{if(!o||o.length>4)return;const i=t.indexOf(o);if(i<0||t.indexOf(o,i+1)>=0)return;out.push({ex,o,i})})});return out}
function grNewLeft(){return Math.max(0,S.set.per-(S.grnd.day===today()?S.grnd.n:0))}
const grDueList=()=>{const t=today();return Object.keys(S.gr).filter(k=>GBYID[k]&&S.gr[k].due<=t&&!isLeech(S.gr[k]))};
function grNewList(){return GP.filter(p=>gInLv(p)&&!S.gr[p.id]&&gCloze(p).length).sort((a,b)=>a.lv-b.lv||a.id-b.id).map(p=>String(p.id))}
function grCount(){return grDueList().length+Math.min(grNewLeft(),grNewList().length)}
let grq=[],grcur=null,GR=null,grOpen=null,grSearch="",grLvF=null;
function buildGR(){const due=grDueList().sort((a,b)=>S.gr[a].due-S.gr[b].due),fr=grNewList().slice(0,grNewLeft());grq=[...due,...fr];grcur=grq.shift()||null;newGR()}
function newGR(){cancelAuto();if(!grcur){GR=null;return}const p=GBYID[grcur],cands=gCloze(p);if(!cands.length){GR=null;return}const c=cands[Math.floor(Math.random()*cands.length)],text=gText(c.ex);
  let ds=p.d.filter(o=>o!==c.o&&!text.includes(o));if(ds.length<3){const pool=GP.filter(q=>q.lv===p.lv&&q.id!==p.id).flatMap(q=>q.c).filter(o=>o&&o!==c.o&&!text.includes(o)&&!ds.includes(o)&&o.length<=4);while(ds.length<3&&pool.length)ds.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])}
  const opts=[c.o,...ds.slice(0,3)],perm=opts.map((o,i)=>i).sort(()=>Math.random()-.5);
  GR={p,ex:c.ex,o:c.o,i:c.i,opts:perm.map(i=>opts[i]),ans:null,done:false,manual:false,other:p.ex.find(e=>e!==c.ex)||null}}
function grSug(){if(!GR||!GR.done)return-1;if(GR.ans!==GR.o)return 0;const st=S.gr[grcur];return st&&st.ivl>=7?3:2}
function answerGR(o){if(!GR||GR.done)return;GR.ans=o;GR.done=true;GR.manual=false;if(S.set.auto)startAuto("gr",GR.ans===GR.o?2200:4500,()=>rateGR(grSug()));renderGram()}
function rateGR(g){if(!grcur||!GR||!GR.done)return;cancelAuto();logReview();const t=today();if(!S.gr[grcur]){if(S.grnd.day!==t)S.grnd={day:t,n:0};S.grnd.n++}S.gr[grcur]=next(S.gr[grcur]||blank(),g);if(g===0)grq.splice(Math.min(3,grq.length),0,grcur);save();grcur=grq.shift()||null;newGR();renderGram();window.scrollTo({top:0})}
const GRSUBS=[["drill","Drill"],["browse","Browse"]];
function gramSubHTML(){const m=S.set.grsub||"drill";return`<div class="modes" style="justify-content:flex-start;margin:0 0 10px">${GRSUBS.map(([k,n])=>`<button class="chip${m===k?" on":""}" data-grsub="${k}" aria-pressed="${m===k}">${n}${k==="drill"&&grCount()?" · "+grCount():""}</button>`).join("")}</div>`}
function gPointHTML(p,open){
  const tagged=Object.keys(GTAG).filter(k=>GTAG[k].includes(p.id));
  return`<div class="gp${open?" open":""}" data-gp="${p.id}"><button class="gph" data-gopen="${p.id}"><span class="lv" style="position:static;margin-right:8px">${lvName(gLv(p))}</span><b lang="zh-CN">${esc(p.pat)}</b><span class="gen">${esc(p.en)}</span></button>
  ${open?`<div class="gpb"><div class="hint" style="text-align:left">${esc(p.cat)} · <span lang="zh-CN">${esc(p.catz)}</span></div>
    ${p.ex.map(ex=>`<p class="gex" lang="zh-CN">${gExHTML(ex)}</p>`).join("")}
    ${tagged.length?`<div class="hint" style="text-align:left;margin-top:8px">In this app (${tagged.length} sentence${tagged.length>1?"s":""}):</div>${tagged.slice(0,3).map(k=>`<p class="gex small"><span lang="zh-CN">${esc(CARDS[+k].toks.map(t=>t.h).join(""))}</span><br><span class="hint">${esc(CARDS[+k].en)}</span></p>`).join("")}`:""}
    <div class="tools" style="justify-content:flex-start"><button class="btn" data-gdrill="${p.id}">Drill this point</button></div></div>`:""}</div>`;
}
function renderGram(){
  const el=$("wGram"),sub=S.set.grsub||"drill";
  if(sub==="browse"){
    const lvs=LEVELS(),f=grLvF||S.set.lv,q=grSearch.trim().toLowerCase();
    let list=GP.filter(p=>f.includes(gLv(p)));if(q)list=list.filter(p=>p.pat.toLowerCase().includes(q)||p.en.toLowerCase().includes(q)||p.cat.toLowerCase().includes(q)||p.catz.includes(q));
    const groups=[];list.forEach(p=>{let g=groups[groups.length-1];if(!g||g.cat!==p.cat){g={cat:p.cat,catz:p.catz,ps:[]};groups.push(g)}g.ps.push(p)});
    el.innerHTML=gramSubHTML()+`<div class="modes" style="justify-content:flex-start;margin:0 0 8px">${lvs.map(l=>`<button class="chip sm${f.includes(l)?" on":""}" data-glv="${l}">${lvName(l).replace("HSK 3.0 ","").replace("HSK ","")}</button>`).join("")}</div>
    <form class="tin" id="gsForm" style="margin:0 0 10px"><input id="gsIn" placeholder="Search patterns (把, 虽然, passive…)" value="${esc(grSearch)}" autocomplete="off"><button class="btn" style="min-width:0">Find</button></form>
    <div class="hint" style="text-align:left;margin-bottom:6px">${list.length} point${list.length===1?"":"s"} · ${GP.length} in the 2025 syllabus</div>
    ${groups.slice(0,60).map(g=>`<div class="gcat">${esc(g.cat)}</div>`+g.ps.map(p=>gPointHTML(p,grOpen===p.id)).join("")).join("")}`;
    if(grOpen){const o=el.querySelector(`.gp.open`);if(o&&grScroll){grScroll=false;o.scrollIntoView({block:"start"})}}
    return;
  }
  if(!GR){deckEmpty("gram");el.innerHTML=gramSubHTML()+`<div class="card done"><div class="zh">语法</div><p>${Object.keys(S.gr).length?"Nothing due in the grammar drill right now.":"Fill-the-blank drills on the grammar points of the 2025 HSK syllabus for your levels, each with its own review schedule. Browse lists every point with examples you can tap."}</p>${grNewList().length&&!grNewLeft()?`<p class="hint">Today's ${S.set.per} new points are done; more tomorrow.</p>`:""}</div>`;return}
  const p=GR.p,st=S.gr[grcur],sug=grSug(),right=GR.ans===GR.o;
  el.innerHTML=gramSubHTML()+`<div class="meta"><span>Due <b>${grq.length+1}</b></span><span>${st?"Review":"New point"} · ${esc(p.cat.split(" › ").slice(-1)[0])}</span></div>
  <div class="card wcard"><span class="lv">${lvName(gLv(p))}</span>
    <div class="hint" style="margin-top:14px">Fill the blank</div>
    <p class="gex big2x" lang="zh-CN">${gExHTML(GR.ex,[GR.i,GR.i+GR.o.length],GR.done?GR.o:null)}</p>
    ${GR.done?`<div class="verdict" style="color:${right?"var(--teal)":"var(--red)"}">${right?"Correct":"Not quite"}${!right?` · you chose <span lang="zh-CN">${esc(GR.ans)}</span>`:""}</div>
      <div class="gans"><b lang="zh-CN">${esc(p.pat)}</b><div class="gen">${esc(p.en)}</div><div class="hint">${esc(p.cat)}</div>${GR.other?`<p class="gex small" lang="zh-CN">${gExHTML(GR.other)}</p>`:""}</div>`
    :`<div class="opts gopts">${GR.opts.map(o=>`<button class="opt" data-gro="${esc(o)}" lang="zh-CN">${esc(o)}</button>`).join("")}</div>`}
  </div>
  ${GR.done&&S.set.auto&&!GR.manual?autoHTML("Rated",sug,"grNext","grChange"):""}
  <div class="rate" ${GR.done&&(!S.set.auto||GR.manual)?"":"hidden"}>${["Again","Hard","Good","Easy"].map((n,g)=>`<button class="${g===0?"a":g===2?"g":""}${g===sug?" sug":""}" data-grg="${g}">${n}<small>${fmt(next(st||blank(),g).ivl)}</small></button>`).join("")}</div>`;
}
let grScroll=false;
function gChipsHTML(c){const tags=GTAG[+c.id.slice(1)];if(!tags)return"";return`<div class="gchips">${tags.map(id=>GBYID[id]).filter(Boolean).map(p=>`<button class="chip sm" data-gchip="${p.id}" lang="zh-CN" title="${esc(p.en)}">${esc(p.pat.length>14?p.pat.slice(0,13)+"…":p.pat)}</button>`).join("")}</div>`}
function gOpenPoint(id){grOpen=id;grSearch="";grLvF=LEVELS();grScroll=true;S.set.ws="gram";S.set.grsub="browse";save();if(location.hash==="#words"){renderWordsTab()}else location.hash="#words"}
