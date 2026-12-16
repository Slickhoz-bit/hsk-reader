// Chronology (page 42): phase line + defaults, goal-met state, evening re-listen, week rhythm (Wed / Sat / Sun), Fix it one contrast
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
function boot(state,dow,hour){const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=dow;w.localStorage.setItem('hsk-reader-v1',JSON.stringify(state));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  if(hour!=null){const RD=w.Date;class D extends RD{getHours(){return hour}}w.Date=D}
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},setLineDash(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(){},speakAs(){},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){}}}});
  const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));return{w,d,errs}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const T=(d,sel)=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const click=(w,d,sel)=>{const x=d.querySelector(sel);if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const words=n=>{const o={};for(let i=0;i<n;i++)o['w'+i]={s:1,k:1,l:0,last:1};return o};
(async()=>{
  const base={v:1,t:1,cards:{},words:{},set:{lv:[1,2],hskv:"3",per:10,tour:true,target:{fw:"hsk",listen:"2",read:"2",speak:"2"}},rv:{day:0,n:0}};
  // ---- Tuesday, fresh: phase 1 line and defaults
  let {w,d,errs}=boot(base,2);await wait(120);w.location.hash='';await wait(60);
  console.log('phase line:',T(d,'.tline.phase').slice(0,90));if(!/Phase 1 · Foundations/.test(T(d,'.tline.phase')))fail('phase 1 line');
  console.log('defaults: newWords',w.newWordsPerDayX?'':w.learnLeft(),'| gateMax',w.gateMax(),'| fxOne on:',w.fxDue().length===0);
  if(w.learnLeft()!==6)fail('phase 1 default is 6 new words');
  if(errs.length)fail('errors '+errs.join(';'));
  // ---- Wednesday: role-play step in the Speak block, new words halved
  ({w,d,errs}=boot(base,3));await wait(120);w.location.hash='';await wait(60);
  let ks=w.sessionSteps(w.dueSummary()).map(s=>s.k);console.log('Wed steps:',ks.join(' > '),'| learnLeft',w.learnLeft());
  if(!ks.includes('opi')||ks.indexOf('opi')<ks.indexOf('tones')||w.learnLeft()!==3)fail('Wednesday rhythm');
  // ---- Saturday: a read-a-story step last (unlocked stories exist once L1 words are known)
  const sat=Object.assign({},base,{set:Object.assign({},base.set,{gate:false})});({w,d,errs}=boot(sat,6));await wait(120);w.location.hash='';await wait(60);
  ks=w.sessionSteps(w.dueSummary()).map(s=>s.k);console.log('Sat steps:',ks.join(' > '));if(ks[ks.length-1]!=='rstory')fail('Saturday story step');
  // ---- Sunday: reviews only
  ({w,d,errs}=boot(base,0));await wait(120);w.location.hash='';await wait(60);
  ks=w.sessionSteps(w.dueSummary()).map(s=>s.k);console.log('Sun steps:',ks.join(' > ')||'(none)','| newLeft',w.newLeft(),'learnLeft',w.learnLeft(),'| hint:',/Sunday: reviews only/.test(T(d,'#todayS')));
  if(ks.includes('learn')||ks.includes('sent')||w.newLeft()!==0||!/Sunday: reviews only/.test(T(d,'#todayS')))fail('Sunday rhythm');
  // week rhythm off restores new items
  w.location.hash='#settings';await wait(60);click(w,d,'[data-week="false"]');await wait(40);console.log('rhythm off → newLeft',w.newLeft(),'learnLeft',w.learnLeft());if(!w.newLeft()||!w.learnLeft())fail('week off');
  // ---- goal met + evening re-listen (Tuesday, 18:00, 30 reviews done, 3 sentences read today)
  const day=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
  const gm=Object.assign({},base,{rv:{day,n:30},hist:{[String(day)]:30},rt:{day,ids:["s0","s1","s2"],done:false}});
  ({w,d,errs}=boot(gm,2,18));await wait(120);w.plApply(3,3);w.location.hash='#read';await wait(40);w.location.hash='';await wait(80);
  console.log('goal card:',T(d,'#todayS').match(/Goal met · \d+ reviews/)?.[0],'| start btn:',T(d,'#startSess'),'| phase:',T(d,'.tline.phase').slice(0,40));
  if(!/Goal met/.test(T(d,'#todayS'))||!/More anyway/.test(T(d,'#startSess')))fail('goal-met state');
  if(!/Phase 2 · Building/.test(T(d,'.tline.phase')))fail('553 known words → phase 2');
  if(!d.querySelector('#relisten'))fail('re-listen chip');click(w,d,'#relisten');await wait(80);
  console.log('relisten →',w.location.hash,'|',T(d,'#lstage').slice(0,40),'| done flag:',JSON.parse(w.localStorage.getItem('hsk-reader-v1')).rt.done);
  if(w.location.hash!=='#listen'||!JSON.parse(w.localStorage.getItem('hsk-reader-v1')).rt.done)fail('relisten should open the listening deck over today\'s sentences');
  // evening card when the goal is not met
  const ev=Object.assign({},gm,{rv:{day,n:5},hist:{[String(day)]:5}});({w,d,errs}=boot(ev,2,19));await wait(120);w.location.hash='';await wait(80);
  console.log('evening card:',/Evening/.test(T(d,'#todayS')));if(!/Evening/.test(T(d,'#todayS'))||!d.querySelector('#relisten'))fail('evening card');
  // ---- Fix it: one contrast at a time
  const fx=Object.assign({},base,{fx:{items:{"买:0":{h:"买",k:0,type:"t3>2",exp:"mǎi",got:"tone 2",step:0,due:0,n:1,pass:[]},"卖:0":{h:"卖",k:0,type:"t4>1",exp:"mài",got:"tone 1",step:0,due:1,n:1,pass:[]},"好:0":{h:"好",k:0,type:"t3>2",exp:"hǎo",got:"tone 2",step:0,due:2,n:1,pass:[]}},seen:{}}});
  ({w,d,errs}=boot(fx,2));await wait(120);console.log('fxDue types:',w.fxDue().map(x=>x.type).join(','));if(w.fxDue().length!==2||w.fxDue().some(x=>x.type!=='t3>2'))fail('Fix it should hold the earliest contrast only');
  w.location.hash='#settings';await wait(60);click(w,d,'[data-fxone="false"]');await wait(40);console.log('fxOne off:',w.fxDue().length);if(w.fxDue().length!==3)fail('fxOne off');
  if(errs.length)fail('errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
