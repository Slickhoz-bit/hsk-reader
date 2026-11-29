/* ---------- DLPT-style practice (timed passage + questions, no help) ---------- */
let DL=null,dlTick=null,dlSel={listen:null,read:null};
const ILR_ORDER=["0+","1","1+","2","2+"];
const dlKey=(kind,id)=>kind+":"+id;
function dlStats(kind){const out={};ILR_ORDER.forEach(l=>out[l]={n:0,right:0,q:0});Object.entries(S.dl||{}).forEach(([k,r])=>{if(k.startsWith(kind+":")&&out[r.ilr]){out[r.ilr].n++;out[r.ilr].right+=r.right;out[r.ilr].q+=r.n}});return out}
function dlEstimate(kind){const st=dlStats(kind);let best="";ILR_ORDER.forEach(l=>{const x=st[l];if(x.n>=3&&x.right/x.q>=.7)best=l});return best}
function dlPick(kind,ilr){const cands=STORIES.filter(s=>ilrOf(s.lv,s)===ilr);if(!cands.length)return null;const scored=cands.map(s=>({s,r:S.dl[dlKey(kind,s.id)]}));const un=scored.filter(x=>!x.r);const pool=un.length?un:scored.sort((a,b)=>a.r.day-b.r.day).slice(0,Math.max(1,Math.ceil(scored.length/3)));return pool[Math.floor(Math.random()*pool.length)].s}
function dlStart(kind,ilr){const s=dlPick(kind,ilr);if(!s)return;const secs=kind==="listen"?60+30*s.qs.length:15*s.sens.length+30*s.qs.length;DL={kind,ilr,story:s,ans:{},played:0,done:false,start:Date.now(),deadline:Date.now()+secs*1000,secs,used:0,tr:false};stopSpeech();dlStop();dlTick=setInterval(dlTimer,500);renderDlpt(kind);window.scrollTo({top:0})}
function dlTimer(){if(!DL||DL.done){dlStop();return}const left=Math.max(0,DL.deadline-Date.now());const el=$("dlTime");if(el)el.textContent=Math.ceil(left/1000)+"s";const b=$("dlBar");if(b)b.style.width=(100*left/(DL.secs*1000))+"%";if(left<=0)dlSubmit()}
function dlStop(){if(dlTick)clearInterval(dlTick);dlTick=null}
function dlSubmit(){
  if(!DL||DL.done)return;dlStop();stopSpeech();
  const s=DL.story,right=s.qs.filter((q,i)=>DL.ans[i]===q[2]).length;
  DL.done=true;DL.used=Math.min(DL.secs,Math.round((Date.now()-DL.start)/1000));DL.right=right;
  S.dl[dlKey(DL.kind,s.id)]={day:today(),right,n:s.qs.length,secs:DL.used,ilr:DL.ilr,lv:s.lv};
  const g=right===s.qs.length?3:right*2>=s.qs.length?2:right?1:0;
  if(DL.kind==="listen")S.lst[s.id]=Object.assign(next(S.lst[s.id]||blank(),g),{last:right+"/"+s.qs.length,tx:false,day:today()});
  else{const prev=S.st[s.id]||{n:0,sp:null};S.st[s.id]={n:prev.n+1,day:today(),look:0,q:right,mode:"dlpt",sp:prev.sp==null?null:prev.sp}}
  logReview();save();renderDlpt(DL.kind);window.scrollTo({top:0});
}
function renderDlpt(kind){
  const el=$(kind==="listen"?"lDlpt":"rDlpt");if(!el||el.hidden)return;
  const t=tgt(),def=kind==="listen"?t.listen:t.read;
  const sel=(DL&&DL.kind===kind?DL.ilr:null)||dlSel[kind]||(ILR_ORDER.includes(def)?def:"1");dlSel[kind]=sel;
  if(!DL||DL.kind!==kind){
    const st=dlStats(kind),est=dlEstimate(kind),have=ILR_ORDER.filter(l=>STORIES.some(s=>ilrOf(s.lv,s)===l));
    el.innerHTML=`<div class="card"><div class="cmph">DLPT-style ${kind} practice</div>
      <p class="msg" style="text-align:left;margin-top:4px">${kind==="listen"?"You hear the passage once at normal speed, with the questions already on screen. No transcript, no replays.":"You read the passage against the clock, then answer. No word lookups, no pinyin."} About 30 seconds per question${kind==="listen"?", plus one hearing.":", plus reading time."}</p>
      <div class="set" style="border:0;padding:4px 0"><span>Passage level (ILR)</span><div class="seg">${have.map(l=>`<button class="chip sm${sel===l?" on":""}" data-dlv="${l}" data-dlk="${kind}">${l}</button>`).join("")}</div></div>
      <div class="tools" style="justify-content:flex-start"><button class="btn main" id="dlStart" data-dlk="${kind}">Start a passage</button>${!canSpeak()&&kind==="listen"?`<span class="hint">This device can't play speech.</span>`:""}</div></div>
      <div class="card" style="margin-top:10px"><div class="cmph">Readiness · ${kind}</div>
      ${have.map(l=>{const x=st[l];const pct=x.q?Math.round(100*x.right/x.q):0;return`<div class="row"><b>ILR ${l}</b><div class="bar"><i class="${pct>=70?"m":"l"}" style="width:${x.q?pct:0}%"></i></div><span>${x.n?pct+"% · "+x.n:"—"}</span></div>`}).join("")}
      <p class="hint" style="text-align:left;margin-top:8px">${est?"You are consistently passing ILR "+est+" "+kind+" passages (70%+ over three or more).":"Pass three or more passages at a level with 70%+ to call it ready."}${t.fw==="dlpt"?" Your target is ILR "+def+".":""}</p></div>`;
    return;
  }
  const s=DL.story,N=s.qs.length,answered=Object.keys(DL.ans).length;
  const qs=s.qs.map((q,qi)=>{const pk=DL.ans[qi];return`<div class="q">${qi+1}. ${q[0]}</div><div class="opts">${q[1].map((o,oi)=>`<button class="opt${DL.done?(oi===q[2]?" right":oi===pk?" wrong":""):oi===pk?" on":""}" data-dq="${qi}" data-dqo="${oi}" ${DL.done?"disabled":""}>${o}</button>`).join("")}</div>`}).join("");
  const passage=`<div class="card text${DL.tr?" tr":""}" lang="zh-CN" style="margin-top:10px">${s.sens.map(x=>`<span class="sen">${x.toks.map(t=>t.h).join("")}${DL.done&&DL.tr?`<span class="en">${x.en}</span>`:""}</span>`).join("")}</div>`;
  if(!DL.done){
    el.innerHTML=`<div class="story"><div class="meta"><span>ILR ${DL.ilr} · ${lvName(s.lv)} · ${kind}</span><span>Time left <b id="dlTime">${Math.ceil((DL.deadline-Date.now())/1000)}s</b></span></div><div class="tbar"><i id="dlBar" style="width:${Math.max(0,100*(DL.deadline-Date.now())/(DL.secs*1000))}%"></i></div>
      ${kind==="listen"?`<div class="card" style="margin-top:10px"><div class="plays"><button class="play" id="dlPlay" ${DL.played?"disabled":""} aria-label="Play the passage">${PLAY}</button><div><div style="font-weight:700">${DL.played?"Played once — answer from memory":"Play the passage (one hearing)"}</div><div class="pc" style="text-align:left">${s.sens.length} sentences · ${N} questions</div></div></div></div>`:passage}
      <div class="card" style="margin-top:10px"><div class="qs" style="margin-top:0">${qs}</div><div class="tools"><button class="btn main" id="dlSubmit">${answered===N?"Submit":"Submit ("+answered+"/"+N+" answered)"}</button><button class="btn" id="dlQuit">Quit</button></div></div></div>`;
  }else{
    const r=DL.right,pct=Math.round(100*r/N),est=dlEstimate(kind);
    el.innerHTML=`<div class="story"><div class="card sum"><div class="verdict">${r} of ${N} — ${pct>=70?"pass":"below the 70% line"}</div><div class="score"><div><b>${pct}%</b><span>ILR ${DL.ilr} ${kind}</span></div><div><b>${DL.used}s</b><span>of ${DL.secs}s</span></div></div>
      <p class="msg">${pct===100?"Clean. Try the next level up.":pct>=70?"Solid. Stay at this level until three passages pass, then move up.":"Go through the passage now with lookups, then come back to this level."}${est?" Ready at ILR "+est+".":""}</p>
      <div class="tools"><button class="btn main" id="dlAgain">Another passage</button><button class="btn" id="dlOpen">${kind==="listen"?"Read it with lookups":"Open in Stories"}</button><button class="chip${DL.tr?" on":""}" id="dlTr">Translation</button>${kind==="listen"&&canSpeak()?`<button class="btn" id="dlReplay">${SPK}Hear it again</button>`:""}</div></div>
      <div class="card" style="margin-top:10px"><div class="qs" style="margin-top:0">${qs}</div></div>${passage}</div>`;
  }
}

/* ---------- OPI-style speaking practice ---------- */
const OPI_PROMPTS=[
 {id:"a1",ilr:"0+",kind:"Describe",zh:"请介绍一下你自己。",en:"Introduce yourself: name, where you're from, what you do.",help:["我叫…","我是…人","我今年…岁","我是学生 / 我在…工作","我喜欢…"]},
 {id:"a2",ilr:"0+",kind:"Describe",zh:"说说你的家人。",en:"Talk about your family.",help:["我家有…口人","爸爸、妈妈、哥哥…","他是…，她是…","我们都喜欢…"]},
 {id:"a3",ilr:"0+",kind:"Describe",zh:"你每天几点起床？每天做什么？",en:"What time do you get up? What do you do every day?",help:["我早上…点起床","然后我…","中午 / 下午 / 晚上","…点睡觉"]},
 {id:"a4",ilr:"0+",kind:"Describe",zh:"你喜欢吃什么？喜欢喝什么？",en:"What do you like to eat and drink?",help:["我喜欢吃…","我不喜欢…","…很好吃","我常常喝…"]},
 {id:"a5",ilr:"0+",kind:"Describe",zh:"今天天气怎么样？你住的地方天气怎么样？",en:"How's the weather today, and where you live?",help:["今天很热 / 很冷","常常下雨","我喜欢…天气","冬天 / 夏天"]},
 {id:"a6",ilr:"0+",kind:"Describe",zh:"你的朋友是谁？他/她是什么样的人？",en:"Who is your friend? What are they like?",help:["我的朋友叫…","他 / 她很…","我们常常一起…"]},
 {id:"a7",ilr:"0+",kind:"Ask",zh:"你想认识一个新同学。问他三个问题。",en:"You want to get to know a new classmate. Ask them three questions.",help:["你叫什么名字？","你是哪国人？","你喜欢…吗？","你住在哪儿？"]},
 {id:"b1",ilr:"1",kind:"Describe",zh:"请描述一下你住的地方：房子、房间、附近有什么。",en:"Describe where you live: the home, your room, what's nearby.",help:["我住在…","房子不大，有…个房间","附近有商店 / 公园","离…很近 / 很远"]},
 {id:"b2",ilr:"1",kind:"Narrate",zh:"你昨天做了什么？从早上说到晚上。",en:"What did you do yesterday, from morning to night?",help:["早上我…了","然后…","中午我和…一起…","晚上…，…点睡觉"]},
 {id:"b3",ilr:"1",kind:"Plan",zh:"这个周末你打算做什么？",en:"What are you planning to do this weekend?",help:["我打算…","先…，然后…","如果天气好，我们…","可能会…"]},
 {id:"b4",ilr:"1",kind:"Describe",zh:"说说你的工作或者学习。你每天做什么？喜欢什么，不喜欢什么？",en:"Talk about your work or studies: what you do daily, what you like and dislike.",help:["我在…工作 / 学习","每天要…","我最喜欢的是…","有时候很忙，因为…"]},
 {id:"b5",ilr:"1",kind:"Role-play",zh:"你在饭馆。点两个菜和一杯饮料，然后问多少钱。",en:"You're at a restaurant. Order two dishes and a drink, then ask the price.",help:["服务员，我要…","再来一杯…","不要太辣","一共多少钱？"]},
 {id:"b6",ilr:"1",kind:"Role-play",zh:"你找不到火车站。向路人问路。",en:"You can't find the train station. Ask a passer-by for directions.",help:["请问，火车站在哪儿？","离这儿远吗？","怎么走？","坐几路车？"]},
 {id:"b7",ilr:"1",kind:"Describe",zh:"介绍你最喜欢的一个地方。为什么喜欢？",en:"Describe a favourite place and why you like it.",help:["我最喜欢的地方是…","那里有…","因为…，所以我喜欢去","我常常…"]},
 {id:"c1",ilr:"1+",kind:"Narrate",zh:"讲讲你最近一次旅行：去了哪儿，和谁，发生了什么。",en:"Tell about your most recent trip: where, with whom, what happened.",help:["去年 / 上个月我去了…","我们先…，然后…","最有意思的是…","后来…"]},
 {id:"c2",ilr:"1+",kind:"Narrate",zh:"说一件让你很高兴（或者很生气）的事。",en:"Tell about something that made you very happy (or angry).",help:["有一次…","那天…","我觉得…，因为…","最后…"]},
 {id:"c3",ilr:"1+",kind:"Role-play",zh:"你买的手机坏了。给商店打电话，说明问题，要求退钱或者换一个。",en:"The phone you bought is broken. Call the shop, explain the problem, and ask for a refund or exchange.",help:["我上个星期买了…","可是…不能用","我想退钱 / 换一个","你们什么时候可以…？"]},
 {id:"c4",ilr:"1+",kind:"Compare",zh:"比较一下你的城市和另一个城市：天气、交通、吃的东西。",en:"Compare your city with another: weather, transport, food.",help:["…比…大 / 热","…没有…方便","两个城市都…","不过，我更喜欢…"]},
 {id:"c5",ilr:"1+",kind:"Describe",zh:"你怎么学习中文？什么方法有用，什么方法没用？",en:"How do you study Chinese? What works and what doesn't?",help:["我每天…","我觉得…最有用","…帮助不大，因为…","以后我打算…"]},
 {id:"c6",ilr:"1+",kind:"Role-play",zh:"朋友请你周六吃饭，但是你有事。打电话解释，再约一个时间。",en:"A friend invited you to dinner Saturday but you're busy. Call, explain, and suggest another time.",help:["不好意思，周六我…","因为…","星期天怎么样？","我们改天…，好吗？"]},
 {id:"c7",ilr:"1+",kind:"Narrate",zh:"说说你小时候的一天。那时候和现在有什么不一样？",en:"Describe a typical day when you were a child. How is it different from now?",help:["小时候我…","那时候…，现在…","以前没有…","变化最大的是…"]},
 {id:"d1",ilr:"2",kind:"Narrate",zh:"讲一讲你遇到过的一个困难，你是怎么解决的。",en:"Describe a difficulty you ran into and how you solved it.",help:["几年前 / 当时…","问题是…","一开始我…，但是…","最后…，我学到了…"]},
 {id:"d2",ilr:"2",kind:"Opinion",zh:"你觉得在家工作好还是去公司工作好？说说好处和坏处。",en:"Is working from home or at the office better? Give pros and cons.",help:["我认为…","一方面…，另一方面…","好处是…，坏处是…","比如…","总的来说…"]},
 {id:"d3",ilr:"2",kind:"Role-play",zh:"你在酒店，房间很吵，而且空调坏了。去前台说明情况，要求换房间。前台说没有空房。",en:"At a hotel your room is noisy and the air-con is broken. Explain at the front desk and ask to change rooms. They say nothing is free — handle it.",help:["我房间的…有问题","我需要…","如果没有空房，能不能…？","我希望今天就能解决"]},
 {id:"d4",ilr:"2",kind:"Describe",zh:"介绍你们国家的一个节日：人们什么时候过，怎么过，为什么重要。",en:"Describe a festival in your country: when, how people celebrate, why it matters.",help:["每年…","人们会…","对我们来说，…很重要","小时候我最喜欢…"]},
 {id:"d5",ilr:"2",kind:"Opinion",zh:"现在很多人离不开手机。你觉得这是好事还是坏事？",en:"Many people can't live without their phones. Good or bad? Explain.",help:["我觉得…，因为…","手机让我们…，但是…","举个例子…","应该…"]},
 {id:"d6",ilr:"2",kind:"Narrate",zh:"你最近看了什么电影或者书？讲讲故事，再说说你的看法。",en:"What movie or book did you see recently? Retell the story and give your view.",help:["故事讲的是…","主人公…","后来…，最后…","我觉得这个故事…"]},
 {id:"d7",ilr:"2",kind:"Role-play",zh:"你的同事总是迟到，影响了大家的工作。和他谈一谈。",en:"A colleague is always late and it affects the team. Talk to them about it.",help:["我想跟你谈一件事","最近你常常…","这样会…","我们能不能…？"]},
 {id:"e1",ilr:"2+",kind:"Opinion",zh:"有人说网络让人与人之间的关系更远了，也有人说更近了。你怎么看？请说明理由。",en:"Some say the internet pushes people apart; others say it brings them closer. Where do you stand, and why?",help:["这个问题要从两方面看","支持…的人认为…","然而，…","在我看来…","关键在于…"]},
 {id:"e2",ilr:"2+",kind:"Opinion",zh:"政府应该不应该限制年轻人玩游戏的时间？支持你的观点。",en:"Should governments limit young people's gaming time? Defend your position.",help:["我认为政府…","首先…，其次…","反对的人可能会说…，但是…","因此…"]},
 {id:"e3",ilr:"2+",kind:"Hypothesize",zh:"如果你可以改变你们国家教育制度的一件事，你会改变什么？会有什么影响？",en:"If you could change one thing about your country's education system, what would it be, and what effects would it have?",help:["如果…，我会…","这样做的好处是…","当然，也可能带来…","长远来看…"]},
 {id:"e4",ilr:"2+",kind:"Explain",zh:"解释一下你所在行业最近的一个变化，以及它对普通人的影响。",en:"Explain a recent change in your field and how it affects ordinary people.",help:["近年来…","过去…，现在…","对普通人来说…","我预计…"]},
 {id:"e5",ilr:"2+",kind:"Role-play",zh:"你的房东要涨房租百分之三十。和房东谈判：说明你的理由，提出一个双方都能接受的办法。",en:"Your landlord wants a 30% rent rise. Negotiate: give your reasons and propose a solution both can accept.",help:["我理解您的情况，不过…","按照合同…","我可以接受…，条件是…","这样对双方都…"]},
 {id:"e6",ilr:"2+",kind:"Opinion",zh:"城市发展和保护老建筑之间常常有矛盾。应该怎么平衡？",en:"Urban development often conflicts with preserving old buildings. How should the two be balanced?",help:["一方面…，另一方面…","不能简单地…","可以借鉴…的做法","归根结底…"]},
 {id:"e7",ilr:"2+",kind:"Narrate",zh:"讲一个改变了你想法的经历，并说明它为什么重要。",en:"Tell about an experience that changed your thinking, and explain why it mattered.",help:["以前我一直认为…","直到有一次…","这件事让我意识到…","从那以后…"]},
];
const OPI_LIMIT={"0+":45,"1":60,"1+":75,"2":90,"2+":120};
const CONNECT={seq:["然后","先","再","最后","以后","以前","的时候","接着","后来","开始","最近","从那以后"],cause:["因为","所以","但是","可是","虽然","不过","然而","因此","于是","由于"],elab:["而且","比如","另外","不仅","还有","特别是","除了","举个例子","首先","其次"],opin:["我觉得","我认为","我想","应该","其实","总之","当然","重要","希望","建议","同意","反对","在我看来","关键"],cond:["如果","无论","只要","要是","即使","假如"]};
let OP=null,opTick=null;
function opiCtx(){return{free:true,card:{id:"opi",toks:[],en:""},root:"#rPractice",render:renderOpi,done:heard=>{
  if(!OP)return;const h=(heard||"").trim();
  if(h)OP.text+=(OP.text&&!/[，。？！,.?!]$/.test(OP.text)?"，":"")+h;OP.segs++;
  if(OP.phase==="speak"&&!OP.stopping&&Date.now()<OP.deadline){setTimeout(()=>{if(OP&&OP.phase==="speak"&&!OP.stopping&&!listening)startRec(opiCtx())},300);renderOpi()}
  else opiFinish();
}}}
function opiPick(ilr,skipId){const c=OPI_PROMPTS.filter(p=>p.ilr===ilr&&p.id!==skipId);if(!c.length)return null;const used=new Set((S.opi||[]).map(r=>r.pid));const fr=c.filter(p=>!used.has(p.id));const pool=fr.length?fr:c;return pool[Math.floor(Math.random()*pool.length)]}
function opiStart(ilr,same){const p=same&&OP?OP.prompt:opiPick(ilr,OP&&OP.prompt?OP.prompt.id:null);if(!p)return;if(opTick)clearInterval(opTick);OP={ilr,prompt:p,phase:"prompt",text:"",segs:0,limit:OPI_LIMIT[ilr]||60,rubric:{}};msg="";renderOpi();window.scrollTo({top:0})}
function opiSpeak(){
  if(!OP||!rec||OP.phase==="speak")return;
  OP.phase="speak";OP.start=Date.now();OP.deadline=OP.start+OP.limit*1000;OP.text="";OP.segs=0;OP.stopping=false;
  if(opTick)clearInterval(opTick);
  opTick=setInterval(()=>{if(!OP||OP.phase!=="speak"){clearInterval(opTick);return}const left=Math.max(0,OP.deadline-Date.now());const el=$("opTime");if(el)el.textContent=Math.ceil(left/1000)+"s";const b=$("opBar");if(b)b.style.width=(100*left/(OP.limit*1000))+"%";if(left<=0&&!OP.stopping){OP.stopping=true;if(listening)stopRec();else opiFinish()}},500);
  startRec(opiCtx());renderOpi();
}
function opiStop(){if(!OP||OP.phase!=="speak")return;OP.stopping=true;if(listening)stopRec();else opiFinish()}
function opiFinish(){
  if(!OP||OP.phase==="done")return;if(opTick)clearInterval(opTick);
  OP.phase="done";OP.secs=Math.max(1,Math.round((Math.min(Date.now(),OP.deadline)-OP.start)/1000));
  OP.a=opiAnalyze(OP.text,OP.secs);
  S.opi.push({day:today(),ilr:OP.ilr,pid:OP.prompt.id,chars:OP.a.chars,cpm:OP.a.cpm,band:OP.a.band});if(S.opi.length>60)S.opi=S.opi.slice(-60);
  logReview();save();renderOpi();window.scrollTo({top:0});
}
function segWords(text){const out=[];const s=text.replace(/[^一-鿿]/g,"");let i=0;while(i<s.length){let hit=null;for(let L=Math.min(4,s.length-i);L>=1;L--){const w=s.slice(i,i+L);if(WORDS[w]){hit=w;break}}if(hit){out.push(hit);i+=hit.length}else i++}return out}
const bandRank=b=>ILR_ORDER.indexOf(b);
function opiAnalyze(text,secs){
  const chars=(text.match(CJK)||[]).length,words=segWords(text),uniq=new Set(words),cpm=Math.round(chars/(secs/60));
  const lvN={1:0,2:0,3:0,4:0,5:0,6:0};uniq.forEach(w=>lvN[WORDS[w].lv]++);
  const conn={};let connTotal=0;Object.entries(CONNECT).forEach(([k,ws])=>{conn[k]=ws.filter(w=>text.includes(w));connTotal+=conn[k].length});
  let band="0+";
  if(chars>=40&&cpm>=40)band="1";
  if(band==="1"&&chars>=80&&connTotal>=2&&cpm>=55)band="1+";
  if(band==="1+"&&chars>=150&&conn.seq.length>=1&&conn.cause.length>=1&&connTotal>=4&&cpm>=70)band="2";
  if(band==="2"&&chars>=240&&conn.opin.length>=1&&conn.elab.length>=1&&(lvN[5]+lvN[6])>=3)band="2+";
  const tips=[];
  if(chars<40)tips.push("Keep going: several full sentences, not single words or lists.");
  if(connTotal<2)tips.push("Link your ideas: 因为…所以…, 但是, 然后, 而且.");
  if(band==="1"||band==="1+")tips.push("Narrate in order with time words (先…，然后…，最后…) and say when things happened (昨天, 去年, 以后).");
  if(band==="2"||(band==="1+"&&chars>=120))tips.push("State a clear opinion and support it: 我认为…，因为…，比如…. Handle the other side: 有人说…，但是….");
  if(conn.elab.length===0&&chars>=80)tips.push("Add an example or detail: 比如, 另外, 特别是.");
  if(cpm<60&&chars>=40)tips.push("Pace: "+cpm+" characters a minute. Comfortable speech is 120–180; long pauses to translate are what an interviewer notices first.");
  return{chars,words:words.length,uniq:uniq.size,cpm,lvN,conn,connTotal,band,tips:tips.slice(0,3)};
}
function opiBest(ilr){const rs=(S.opi||[]).filter(r=>r.ilr===ilr);let b="";rs.forEach(r=>{if(bandRank(r.band)>bandRank(b))b=r.band});return b}
function renderOpi(){
  const el=$("rPractice"),t=tgt(),def=ILR_ORDER.includes(t.speak)?t.speak:"1";
  const ilr=OP?OP.ilr:(opiLv||def);opiLv=ilr;
  const chips=`<div class="set" style="border:0;padding:4px 0"><span>Prompt level (ILR)</span><div class="seg">${ILR_ORDER.map(l=>`<button class="chip sm${ilr===l?" on":""}" data-olv="${l}" ${OP&&OP.phase==="speak"?"disabled":""}>${l}</button>`).join("")}</div></div>`;
  const hist=(S.opi||[]).slice(-8).reverse();
  const histHTML=hist.length?`<div class="card" style="margin-top:10px"><div class="cmph">Recent attempts</div>${hist.map(r=>{const p=OPI_PROMPTS.find(x=>x.id===r.pid);return`<div class="row" style="grid-template-columns:56px minmax(0,1fr) auto"><b>≈ ${r.band}</b><span style="font-size:14px;color:var(--mute)">${p?esc(p.en):""}</span><span>${r.chars} chars · ${r.cpm}/min</span></div>`}).join("")}<p class="hint" style="text-align:left;margin-top:8px">Best at ILR ${ilr}: ${opiBest(ilr)||"—"}. The band is a rough estimate from length, pace, vocabulary level and how you link ideas — not an official rating.</p></div>`:"";
  if(!OP){
    el.innerHTML=saySubHTML()+`<div class="card"><div class="cmph">OPI-style speaking practice</div><p class="msg" style="text-align:left;margin-top:4px">You get a prompt like the interview: describe, narrate, give an opinion, or handle a situation with a complication. Speak for the full time; the app transcribes you and estimates a band.</p>${chips}<div class="tools" style="justify-content:flex-start"><button class="btn main" id="opStart">Get a prompt</button></div>${rec?"":`<p class="hint" style="text-align:left">No microphone here, so there's no transcript — you can still practise answering out loud.</p>`}</div>`+histHTML;
    return;
  }
  const p=OP.prompt;
  const promptCard=`<div class="card"><span class="lv">ILR ${OP.ilr} · ${p.kind}</span><div class="zh" lang="zh-CN" style="font-size:clamp(22px,6vw,30px)">${p.zh}</div><div class="en" style="margin-top:6px">${esc(p.en)}</div>
    <div class="cmph" style="margin-top:12px">Useful phrases</div><div class="words">${p.help.map(h=>`<span class="wd" lang="zh-CN">${h}</span>`).join("")}</div>`;
  if(OP.phase==="prompt"){
    el.innerHTML=saySubHTML()+chips+promptCard+`<div class="tools" style="margin-top:12px">${rec?`<button class="btn mic main" id="opSpeak">${MIC}Start speaking (${OP.limit}s)</button>`:""}${canSpeak()?`<button class="btn" id="opHear">${SPK}Hear the prompt</button>`:""}<button class="btn" id="opNext">Another prompt</button></div><p class="hint">Take up to 20 seconds to think, then start. Keep talking until the time runs out — stopping early is scored as a short answer.</p></div>`;
    return;
  }
  if(OP.phase==="speak"){
    el.innerHTML=saySubHTML()+promptCard+`<div class="meta" style="margin-top:12px"><span>Speaking…</span><span>Time left <b id="opTime">${Math.ceil(Math.max(0,OP.deadline-Date.now())/1000)}s</b></span></div><div class="tbar"><i id="opBar" style="width:${Math.max(0,100*(OP.deadline-Date.now())/(OP.limit*1000))}%"></i></div>
      <div class="heard" lang="zh-CN" style="margin-top:10px;min-height:28px">${esc(OP.text)}</div>
      ${listening?`<div class="live" id="live" lang="zh-CN"></div>${NATIVE?`<div class="meter"><i id="lvl"></i></div>`:""}`:`<div class="hint">…</div>`}
      <div class="tools"><button class="btn mic on" id="opStop">${MIC}Stop</button></div></div>`;
    if(listening)live();
    return;
  }
  const a=OP.a,rb=OP.rubric,rub=[["topic","Stayed on the topic the whole time"],["sent","Spoke in full sentences, not word lists"],["comp",p.kind==="Role-play"?"Dealt with the complication":"Gave reasons or examples"]];
  el.innerHTML=saySubHTML()+promptCard+`<div class="card sum" style="margin-top:10px"><div class="verdict">≈ ILR ${a.band} · ACTFL ${ACTFL_FOR_ILR[a.band]||""}</div>
    <div class="score"><div><b>${a.chars}</b><span>characters</span></div><div><b>${a.cpm}</b><span>per minute</span></div><div><b>${a.uniq}</b><span>different words</span></div><div><b>${a.connTotal}</b><span>linking words</span></div></div>
    ${a.tips.length?`<ul class="tips">${a.tips.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:`<p class="msg">That is a full, well-linked answer for this level. Move up a level.</p>`}
    <div class="cmph" style="margin-top:10px">Vocabulary used</div><div class="hint" style="text-align:left">${[1,2,3,4,5,6].map(l=>"HSK "+l+": "+a.lvN[l]).join(" · ")}${a.connTotal?" · linked with "+Object.values(a.conn).flat().slice(0,8).join("、"):""}</div>
    <div class="cmph" style="margin-top:10px">Self-check</div><div class="modes" style="justify-content:flex-start">${rub.map(([k,n])=>`<button class="chip sm${rb[k]?" on":""}" data-rub="${k}" aria-pressed="${!!rb[k]}">${n}</button>`).join("")}</div>
    <div class="cmph" style="margin-top:10px">What the recognizer heard</div><div class="heard" lang="zh-CN">${esc(OP.text)||"(nothing was transcribed — check the Speech check in Progress)"}</div>
    <div class="tools" style="margin-top:10px"><button class="btn main" id="opRetry">Same prompt again</button><button class="btn" id="opNext">Next prompt</button>${canSpeak()&&OP.text?`<button class="btn" id="opHearMe">${SPK}Hear it read back</button>`:""}</div></div>`+histHTML;
}
let opiLv=null;

/* ---------- tone drills: minimal pairs ---------- */
const TONESETS=[
 [["妈","mā","mom"],["麻","má","numb; hemp"],["马","mǎ","horse"],["骂","mà","to scold"]],
 [["汤","tāng","soup"],["糖","táng","sugar"],["躺","tǎng","to lie down"],["烫","tàng","scalding"]],
 [["诗","shī","poem"],["十","shí","ten"],["使","shǐ","to make"],["是","shì","to be"]],
 [["温","wēn","warm"],["文","wén","writing"],["吻","wěn","kiss"],["问","wèn","to ask"]],
 [["医","yī","doctor"],["姨","yí","aunt"],["椅","yǐ","chair"],["意","yì","meaning"]],
 [["八","bā","eight"],["拔","bá","to pull"],["把","bǎ","(object marker)"],["爸","bà","dad"]],
 [["买","mǎi","to buy"],["卖","mài","to sell"]],
 [["教","jiāo","to teach"],["脚","jiǎo","foot"],["叫","jiào","to call"]],
 [["香","xiāng","fragrant"],["想","xiǎng","to think"],["向","xiàng","towards"]],
 [["清","qīng","clear"],["情","qíng","feeling"],["请","qǐng","please"],["庆","qìng","to celebrate"]],
 [["书","shū","book"],["熟","shú","ripe; familiar"],["数","shǔ","to count"],["树","shù","tree"]],
 [["喝","hē","to drink"],["河","hé","river"],["贺","hè","to congratulate"]],
 [["西","xī","west"],["习","xí","to practise"],["洗","xǐ","to wash"],["系","xì","department"]],
 [["东","dōng","east"],["懂","dǒng","to understand"],["动","dòng","to move"]],
 [["鸡","jī","chicken"],["急","jí","urgent"],["几","jǐ","how many"],["记","jì","to remember"]],
 [["猪","zhū","pig"],["竹","zhú","bamboo"],["主","zhǔ","main"],["住","zhù","to live"]],
 [["花","huā","flower"],["滑","huá","slippery"],["话","huà","speech"]],
 [["羊","yáng","sheep"],["养","yǎng","to raise"],["样","yàng","kind; appearance"]],
 [["杯","bēi","cup"],["北","běi","north"],["被","bèi","(passive)"]],
 [["水","shuǐ","water"],["睡","shuì","to sleep"]],
 [["锅","guō","pot"],["国","guó","country"],["果","guǒ","fruit"],["过","guò","to pass"]],
 [["鱼","yú","fish"],["雨","yǔ","rain"],["遇","yù","to meet"]],
 [["高","gāo","tall"],["搞","gǎo","to do"],["告","gào","to tell"]],
 [["读","dú","to read"],["堵","dǔ","to block"],["度","dù","degree"]],
 [["踢","tī","to kick"],["题","tí","question"],["体","tǐ","body"],["替","tì","to replace"]],
 [["生","shēng","to be born"],["绳","shéng","rope"],["省","shěng","province"],["胜","shèng","to win"]],
 [["搭","dā","to take (transport)"],["答","dá","to answer"],["打","dǎ","to hit"],["大","dà","big"]],
 [["包","bāo","bag"],["薄","báo","thin"],["饱","bǎo","full"],["报","bào","newspaper"]],
 [["插","chā","to insert"],["茶","chá","tea"],["差","chà","poor; lacking"]],
 [["离","lí","to leave"],["里","lǐ","inside"],["力","lì","strength"]],
 [["飞","fēi","to fly"],["肥","féi","fat"],["费","fèi","fee"]],
 [["好","hǎo","good"],["号","hào","number"]],
 [["多","duō","many"],["夺","duó","to seize"],["躲","duǒ","to hide"]],
 [["天","tiān","sky"],["甜","tián","sweet"],["舔","tiǎn","to lick"]],
 [["冰","bīng","ice"],["饼","bǐng","cake"],["病","bìng","illness"]],
 [["金","jīn","gold"],["紧","jǐn","tight"],["近","jìn","near"]],
 [["菜","cài","dish"],["猜","cāi","to guess"],["才","cái","only then"],["彩","cǎi","colour"]],
 [["星","xīng","star"],["行","xíng","OK"],["醒","xǐng","to wake"],["姓","xìng","surname"]],
];
let TD=null;
function tdWeak(){const T=S.tones||{hear:{},say:{}};const agg={};[T.hear||{},T.say||{}].forEach(o=>Object.entries(o).forEach(([k,n])=>agg[k]=(agg[k]||0)+n));return Object.entries(agg).sort((a,b)=>b[1]-a[1]).slice(0,3)}
function tdNew(mode){
  const weakT=new Set(tdWeak().map(([k])=>+k.split(">")[0]));const items=[];
  for(let i=0;i<10;i++){const set=TONESETS[Math.floor(Math.random()*TONESETS.length)];const opts=shuffle(set).slice(0,4);let ti=Math.floor(Math.random()*opts.length);
    if(weakT.size&&Math.random()<.6){const w=opts.map((o,j)=>weakT.has(pyTone(o[1]))?j:-1).filter(j=>j>=0);if(w.length)ti=w[Math.floor(Math.random()*w.length)]}
    items.push({opts,ti})}
  TD={mode,items,i:0,ok:0,pick:-1,res:null,done:false};msg="";
}
const tdCur=()=>TD&&TD.items[TD.i];
function tdPlay(slow){const it=tdCur();if(it)speak(it.opts[it.ti][0],!!slow)}
function tdRecord(mode,te,th,ok){const T=S.tones||(S.tones={hear:{},say:{},n:0,ok:0});T.n++;if(ok)T.ok++;else{const k=te+">"+th;T[mode][k]=(T[mode][k]||0)+1;if(mode==="say")S.pr.sounds["tone:"+te]=(S.pr.sounds["tone:"+te]||0)+1}logReview();save()}
function tdAnswer(oi){const it=tdCur();if(!it||TD.res)return;TD.pick=oi;const ok=oi===it.ti;if(ok)TD.ok++;TD.res={ok};tdRecord("hear",pyTone(it.opts[it.ti][1]),pyTone(it.opts[oi][1]),ok);renderTones()}
function tdCtx(){const it=tdCur(),[h,p,m]=it.opts[it.ti];return{card:{id:"tone:"+h,toks:[{h,p,m}],en:m},root:"#rPractice",render:renderTones,done:g=>{
  if(!TD||TD.res)return;if(!g){renderTones();return}
  const heard=((g.heard||"").match(CJK)||[])[0]||"",hp=heard?pyOf(heard):"",te=pyTone(p),th=hp?pyTone(hp):0,sameBase=!!hp&&pyBase(hp)===pyBase(p),ok=heard===h||(sameBase&&te===th);
  if(ok)TD.ok++;TD.res={ok,heard,hp,sameBase,th,te};tdRecord("say",te,th||te,ok);renderTones()}}}
function tdNext(){if(!TD)return;TD.pick=-1;TD.res=null;msg="";if(TD.i<TD.items.length-1){TD.i++;renderTones();if(TD.mode==="hear")setTimeout(()=>tdPlay(false),300)}else{TD.done=true;renderTones()}}
function tdPct(){const T=S.tones||{n:0,ok:0};return T.n?Math.round(100*T.ok/T.n):null}
function renderTones(){
  const el=$("rPractice"),weak=tdWeak();
  const weakHTML=weak.length?`<div class="weak"><span class="wl">Mix-ups</span>${weak.map(([k,n])=>{const [a,b]=k.split(">");return`<span class="chip sm">tone ${a} heard as ${b} · ${n}</span>`}).join("")}</div>`:"";
  const sub=saySubHTML();
  if(!TD||TD.done){
    const pct=tdPct();
    el.innerHTML=sub+weakHTML+`<div class="card"><div class="cmph">Tone drills</div>${TD&&TD.done?`<div class="verdict">${TD.ok} of ${TD.items.length}</div>`:""}<p class="msg" style="text-align:left;margin-top:4px">Minimal pairs: the same syllable with different tones. <b>Hear</b> plays one and you pick the tone; <b>Say</b> shows one and checks the tone you produce.${pct!=null?" Overall "+pct+"% over "+S.tones.n+" items.":""}</p>
      <div class="tools" style="justify-content:flex-start"><button class="btn main" id="tdHear" ${canSpeak()?"":"disabled"}>${SPK}Hear · 10</button><button class="btn main" id="tdSay" ${rec?"":"disabled"}>${MIC}Say · 10</button></div>
      ${weak.length?`<p class="tip" style="margin-top:10px">${esc("Tone "+weak[0][0].split(">")[0]+" is "+TONES[+weak[0][0].split(">")[0]]+". Tone "+weak[0][0].split(">")[1]+" is "+TONES[+weak[0][0].split(">")[1]]+".")}</p>`:""}</div>`;
    return;
  }
  const it=tdCur(),tgtO=it.opts[it.ti],lst=listening&&LC&&LC.root==="#rPractice"&&LC.card&&String(LC.card.id).startsWith("tone:");
  const head=`<div class="meta"><span>${TD.mode==="hear"?"Which tone did you hear?":"Say this one"} · <b>${TD.i+1}</b> of ${TD.items.length}</span><span>${TD.ok} right</span></div>`;
  let body="";
  if(TD.mode==="hear"){
    body=`<div class="plays"><button class="play${speaking?" on":""}" id="tdPlay" aria-label="Play">${PLAY}</button><button class="btn" id="tdSlow">Slow</button></div>
      <div class="opts" style="margin-top:12px">${it.opts.map((o,oi)=>`<button class="opt${TD.res?(oi===it.ti?" right":oi===TD.pick?" wrong":""):""}" data-tdo="${oi}" ${TD.res?"disabled":""} style="font-size:22px;text-align:center">${o[1]}${TD.res?`<small style="display:block;font-size:14px;color:var(--mute)"><span lang="zh-CN">${o[0]}</span> · ${esc(o[2])}</small>`:""}</button>`).join("")}</div>
      ${TD.res?`<div class="verdict" style="color:${TD.res.ok?"#1f7a8c":"var(--red)"}">${TD.res.ok?"Right":"It was "+tgtO[1]+" — tone "+pyTone(tgtO[1])}</div>${TD.res.ok?"":`<p class="tip">${esc("Tone "+pyTone(tgtO[1])+": "+TONES[pyTone(tgtO[1])]+" You picked tone "+pyTone(it.opts[TD.pick][1])+": "+TONES[pyTone(it.opts[TD.pick][1])]+".")}</p>${bothHTML(tgtO[0],it.opts[TD.pick][0])}`}<div class="tools"><button class="btn main" id="tdNext">${TD.i<TD.items.length-1?"Next":"Finish"}</button></div>`:""}`;
  }else{
    const r=TD.res;
    body=`<div class="big" lang="zh-CN">${tgtO[0]}</div><div class="py" style="font-size:26px">${tgtO[1]}</div><div>${esc(tgtO[2])} · tone ${pyTone(tgtO[1])}</div>
      ${lst?`<div class="live" id="live" lang="zh-CN"></div>${NATIVE?`<div class="meter"><i id="lvl"></i></div>`:""}`:""}
      ${msg&&!lst?`<div class="msg">${esc(msg)}</div>`:""}
      ${r&&!lst?`<div class="verdict" style="color:${r.ok?"#1f7a8c":"var(--red)"}">${r.ok?"Tone "+r.te+" — clean":!r.heard?"Nothing heard":r.sameBase?"Heard "+r.heard+" "+r.hp+" — tone "+r.th+" instead of "+r.te:"Heard "+r.heard+" "+r.hp+" — a different syllable"}</div>${r.ok||!r.heard?"":`<p class="tip">${esc("Tone "+r.te+" is "+TONES[r.te]+".")}</p>${bothHTML(tgtO[0],r.heard)}`}`:""}
      <div class="tools">${canSpeak()?`<button class="btn" id="tdModel">${SPK}Listen</button>`:""}${rec?`<button class="btn mic main${lst?" on":""}" id="tdMic">${MIC}${lst?"Stop":r?"Try again":"Say it"}</button>`:""}${r&&!lst?`<button class="btn main" id="tdNext">${TD.i<TD.items.length-1?"Next":"Finish"}</button>`:`<button class="btn" id="tdSkip" ${lst?"disabled":""}>Skip</button>`}</div>`;
  }
  el.innerHTML=sub+weakHTML+head+`<div class="card wcard">${body}</div>`;
  if(lst)live();
}

/* Say tab: drills · tones · OPI */
const SAYSUBS=[["drill","Drills"],["tones","Tones"],["opi","OPI"]];
function saySubHTML(){const m=S.set.saysub||"drill";return`<div class="modes" style="justify-content:flex-start;margin:0 0 10px">${SAYSUBS.map(([k,n])=>`<button class="chip${m===k?" on":""}" data-saysub="${k}" aria-pressed="${m===k}">${n}</button>`).join("")}</div>`}

/* ---------- placement test ---------- */
let PL=null;
function plStart(){PL={skill:"read",lv:2,i:0,n:8,used:new Set(),hist:[],cur:null,pick:-1,done:false,res:null};plNext();window.scrollTo({top:0})}
function plNext(){
  if(!PL)return;
  const pool=CARDS.filter(c=>c.lv===PL.lv&&!PL.used.has(c.id));
  const c=pool.length?pool[Math.floor(Math.random()*pool.length)]:CARDS.filter(c=>!PL.used.has(c.id))[0];
  if(!c){plFinishSkill();return}
  PL.used.add(c.id);PL.cur={card:c,opts:makeOpts(c)};PL.pick=-1;renderToday();
  if(PL.skill==="listen")setTimeout(()=>speak(zhText(c),false),300);
}
function plAnswer(oi){
  if(!PL||!PL.cur||PL.pick>=0)return;
  const ok=PL.cur.opts[oi]===PL.cur.card.id;PL.pick=oi;PL.hist.push({skill:PL.skill,lv:PL.lv,ok});
  PL.lv=ok?Math.min(6,PL.lv+1):Math.max(1,PL.lv-1);PL.i++;
  renderToday();
  setTimeout(()=>{if(!PL)return;if(PL.i>=PL.n)plFinishSkill();else plNext()},700);
}
function plEstimate(skill){const h=PL.hist.filter(x=>x.skill===skill);if(!h.length)return null;const last=h.slice(-4);const okLv=h.filter(x=>x.ok).map(x=>x.lv);const top=okLv.length?Math.max(...okLv):1;const avg=last.reduce((a,x)=>a+x.lv+(x.ok?.5:-.5),0)/last.length;return Math.max(1,Math.min(6,Math.round(Math.min(top,avg))))}
function plFinishSkill(){
  if(PL.skill==="read"&&canSpeak()){PL.skill="listen";PL.lv=Math.max(1,(plEstimate("read")||2));PL.i=0;plNext();return}
  const read=plEstimate("read"),listen=plEstimate("listen");
  PL.done=true;PL.res={read,listen};S.place={day:today(),read,listen};
  const lv=new Set([read,listen].filter(Boolean));if(lv.size){S.set.lv=[...lv].sort()}
  const t=Object.assign({},tgt());if(t.fw==="dlpt"){if(read)t.read=ILR_OF_HSK[read];if(listen)t.listen=ILR_OF_HSK[listen];S.set.target=t}
  save();build();buildL();renderToday();window.scrollTo({top:0});
}
function renderPlacement(){
  const el=$("todayS");
  if(PL.done){
    const r=PL.res;
    el.innerHTML=`<div class="today"><div class="card sum"><div class="verdict">Placement result</div>
      <div class="score"><div><b>${r.read?lvName(r.read):"—"}</b><span>Reading · ILR ${r.read?ILR_OF_HSK[r.read]:"—"}</span></div><div><b>${r.listen?lvName(r.listen):"—"}</b><span>Listening · ILR ${r.listen?ILR_OF_HSK[r.listen]:"—"}</span></div></div>
      <p class="msg">Your study levels are now set to HSK ${S.set.lv.join(" and ")}. New sentences and stories come from there; you can change the level chips at the top of Read or Listen any time.${tgt().fw==="dlpt"?" Your DLPT targets were set to match.":""}</p>
      <div class="tools"><button class="btn main" id="plDone">Start studying</button><button class="btn" id="plAgain">Retake</button></div></div></div>`;
    return;
  }
  const c=PL.cur;if(!c){el.innerHTML="";return}
  const total=PL.n*(canSpeak()?2:1),done=PL.hist.length;
  el.innerHTML=`<div class="today"><div class="meta"><span>Placement · ${PL.skill==="read"?"reading":"listening"} ${PL.i+1} of ${PL.n}</span><span>${lvName(PL.lv)}</span></div><div class="tbar"><i style="width:${100*done/total}%"></i></div>
    <div class="card" style="margin-top:10px">${PL.skill==="read"?`<div class="zh" lang="zh-CN">${zhText(c.card)}</div>`:`<div class="plays"><button class="play${speaking?" on":""}" id="plPlay" aria-label="Play">${PLAY}</button><button class="btn" id="plSlow">Slow</button></div><div class="pc">Listen, then pick the meaning</div>`}
    <div class="q">What does it mean?</div><div class="opts">${c.opts.map((id,oi)=>`<button class="opt${PL.pick>=0?(id===c.card.id?" right":oi===PL.pick?" wrong":""):""}" data-plo="${oi}" ${PL.pick>=0?"disabled":""}>${CARDS.find(x=>x.id===id).en}</button>`).join("")}</div>
    <div class="tools"><button class="btn" id="plQuit">Quit</button></div></div></div>`;
}

/* ---------- leeches in Progress ---------- */
function renderLeeches(){
  const el=$("leechBox");if(!el)return;const list=leechList();
  el.innerHTML=list.length?`<p class="hint" style="text-align:left">These missed ${LEECH} or more times, so they are parked and no longer clog your reviews. Relearn one to start it fresh.</p><div class="lib">${list.map(x=>`<div class="sc" style="cursor:default"><span class="lvb">${x.deck}</span><span><span class="t" lang="zh-CN">${esc(x.zh)}</span><br><span class="e">${esc(x.sub)}</span></span><button class="btn" data-relearn="${x.k}" data-rid="${esc(x.id)}">Relearn</button></div>`).join("")}</div><div class="tools" style="justify-content:flex-start"><button class="btn" id="relearnAll">Relearn all</button></div>`
    :`<p class="hint" style="text-align:left">Nothing parked. An item that you miss ${LEECH} times gets parked here instead of coming back every day.</p>`;
}
