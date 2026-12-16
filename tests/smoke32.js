// Drive mode: a Pimsleur-style script is built from the Hear deck, handed to the Android service (or spoken by the page on the web),
// events move it along, listening results credit the Hear deck, and a reloaded page picks a running session back up.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const today=()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};
function boot(opts){
  opts=opts||{};const calls=[];let script=null,svc={running:false,paused:false,i:0,t0:0,heard:[]};
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/'+(opts.hash||''),beforeParse(w){w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
    w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
    const st={v:1,t:1,cards:{},words:{},lc:{},set:{lv:[1],hskv:"3",per:10,tour:true,theme:"dark"}};
    const t=today();for(let i=0;i<6;i++)st.lc["s"+i]={ivl:3,ease:2.5,reps:2,lapses:0,due:t-1};   // six sentences due for a hearing
    if(opts.state)Object.assign(st,opts.state(st));
    w.localStorage.setItem('hsk-reader-v1',JSON.stringify(st));
    if(opts.saved)w.localStorage.setItem('hsk-drive-v1',JSON.stringify(opts.saved));
    if(opts.web){w.speechSynthesis={cancel(){},getVoices:()=>[{lang:'zh-CN',name:'zh',voiceURI:'zh'},{lang:'en-US',name:'en',voiceURI:'en'}],speak(u){calls.push('web:'+u.lang+':'+u.text);setTimeout(()=>u.onend&&u.onend(),5)}};w.SpeechSynthesisUtterance=function(t){this.text=t};return}
    w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){},speak(t,r){calls.push('speak:'+t)},stopSpeak(){calls.push('stopSpeak')},installVoice(){},copy(){},speechCheck(){},systemDark:()=>true,setDark(){},pageReady(){},persist(){},voices:()=>'[]',setVoice:()=>true,
      versionInfo:()=>JSON.stringify({app:"2.12",code:24,page:32}),checkUpdates(){},openUrl(){},installUpdate(){},updateInfo:()=>'{}',reminderStatus:()=>JSON.stringify({on:false,h:19,m:30,allowed:true}),setReminder(){},setReminderText(){},
      asrStatus:()=>JSON.stringify({lib:false,ready:false,fa:false,models:{},bytes:0}),
      driveStart(j){script=JSON.parse(j);svc={running:true,paused:false,i:0,t0:opts.t0||0,heard:[]};calls.push('driveStart')},drivePause(){calls.push('drivePause');svc.paused=true},driveResume(){calls.push('driveResume');svc.paused=false},
      driveSkip(){calls.push('driveSkip')},driveRepeat(){calls.push('driveRepeat')},driveStop(){calls.push('driveStop');svc.running=false},driveState:()=>JSON.stringify(opts.svc||svc),driveClear(){calls.push('driveClear')}};}});
  const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
  const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
  const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
  return{w,d,errs,click,txt,calls,script:()=>script,state:()=>JSON.parse(w.localStorage.getItem('hsk-reader-v1'))};
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  /* ---- 1. native: plan, hand-off, events, credit ---- */
  let B=boot({t0:0});await wait(80);if(B.d.getElementById('tourSkip'))B.click('#tourSkip');
  B.w.location.hash='#drive';await wait(40);
  console.log('setup:',B.txt('#drive .card p.hint'));
  if(!/phrases.*due for review.*about \d+ minutes/.test(B.txt('#drive .card p.hint')))fail('plan summary missing');
  // Today row
  B.w.location.hash='';await wait(40);if(!/Drive mode/.test(B.txt('#todayS')))fail('Today row missing');
  B.w.location.hash='#drive';await wait(40);
  // make it a 10-minute session with new phrases on
  B.click('[data-drmin="10"]');await wait(10);
  B.click('[data-dr="start"]');await wait(60);
  const sc=B.script();if(!sc||!sc.steps||!sc.steps.length)fail('no script handed to the service');
  const steps=sc.steps;const items=[...new Set(steps.map(s=>s.item))];
  console.log('script:',steps.length,'steps,',items.length,'items, rate',sc.rate,'| first:',steps.slice(0,3).map(s=>s.t+':'+(s.text||s.ms)).join(' | '));
  if(steps[0].t!=='say'||steps[0].lang!=='en'||!/HSK Reader/.test(steps[0].text))fail('no spoken opening');
  // an intro has the English, the phrase, a backward build-up with pauses, and a "How do you say" prompt with a listening pause
  const byItem={};steps.forEach(s=>(byItem[s.item]=byItem[s.item]||[]).push(s));
  const intros=Object.values(byItem).filter(st=>st.some(s=>s.lang==='en'&&!/^How do you say/.test(s.text)&&!/HSK Reader|end of this session/.test(s.text)));
  console.log('intros:',intros.length,'| recalls/reviews:',Object.values(byItem).filter(st=>st.length>=3&&st[0].lang==='en'&&/^How do you say/.test(st[0].text)).length);
  if(!intros.length)fail('no intro items');
  const it=intros[0];const zh=it.filter(s=>s.lang==='zh').map(s=>s.text);const full=zh[0].replace(/[。！？，]/g,'');
  console.log('intro:',it.map(s=>s.t==='say'?(s.lang==='en'?'EN':'zh:'+s.text):'…'+(s.listen?'(listen)':'')).join(' '));
  if(!zh.slice(1).some(t=>t!==full&&full.endsWith(t)))fail('no backward build-up chunk');
  if(!it.some(s=>s.t==='pause'&&s.listen&&s.listen.replace(/[。！？，]/g,'')===full))fail('intro has no listening pause');
  if(!it.some(s=>s.lang==='en'&&/^How do you say/.test(s.text)))fail('intro has no recall prompt');
  // graduated recall: the same phrase comes back later at least twice, with widening gaps
  const firstItemOf=id=>Math.min(...steps.filter(s=>s.id===id).map(s=>s.item));
  const introId=it[0].id;const itemsOf=[...new Set(steps.filter(s=>s.id===introId).map(s=>s.item))].sort((a,b)=>a-b);
  console.log('phrase',introId,'appears at items',itemsOf.join(','));
  if(itemsOf.length<3)fail('introduced phrase is not recalled at least twice');
  const gaps=itemsOf.slice(1).map((x,i)=>x-itemsOf[i]);if(gaps.length>=2&&!(gaps[1]>=gaps[0]))fail('recall gaps do not widen: '+gaps.join(','));
  // last item is the closing line
  if(!/今天就到这里/.test(steps[steps.length-2].text+steps[steps.length-1].text))fail('no closing line');
  // running view + controls
  console.log('running:',B.txt('#drStat'),'|',B.txt('#drive .stage'));
  if(!/Phrase \d+ of \d+|Starting/.test(B.txt('#drStat')))fail('status line missing');
  const ev=(v)=>B.w.__nativeEvent('drive',v);
  const k=steps.findIndex(s=>s.t==='pause'&&s.listen);ev('step:'+k);await wait(10);
  if(!/Your turn/.test(B.txt('#drive .stage')))fail('listening pause not shown as "Your turn"');
  ev('heard:'+k+':'+steps[k].listen);await wait(10);console.log('heard:',B.txt('#drive .heard'));
  if(!/✓/.test(B.txt('#drive .heard')))fail('a correct hearing is not ticked');
  B.click('[data-dr="pause"]');await wait(10);if(!B.calls.includes('drivePause')||!/Resume/.test(B.txt('[data-dr="pause"]')))fail('pause did not reach the service');
  B.click('[data-dr="pause"]');await wait(10);if(!B.calls.includes('driveResume'))fail('resume did not reach the service');
  B.click('[data-dr="skip"]');await wait(10);if(!B.calls.includes('driveSkip'))fail('skip did not reach the service');
  // finish: credit — the heard phrase gets a good grade, an introduced-but-unheard phrase is marked seen once, reviews without a hearing are untouched
  const before=B.state().lc;ev('step:'+steps.length);ev('done');await wait(30);
  const after=B.state().lc;const heardId=steps[k].id;
  console.log('credit:',heardId,JSON.stringify(before[heardId]),'→',JSON.stringify(after[heardId]),'| last:',B.txt('#drive p.hint'));
  if(!after[heardId]||after[heardId].due<=today())fail('heard phrase not rescheduled');
  if(!/Last session: \d+ phrase/.test(B.txt('#drive')))fail('no session summary');
  if(B.w.localStorage.getItem('hsk-drive-v1'))fail('script not cleared after the session');
  if(B.errs.length)fail('errors '+B.errs.join('; '));
  /* ---- 2. reload while the service is still running ---- */
  const saved={t0:777,script:steps,items:items.map(i=>({id:(steps.find(s=>s.item===i)||{}).id||null,kind:i===0?'start':i===items.length-1?'end':'recall',n:0,ms:1000})),cfg:{min:10,en:true,listen:true,fresh:true,slow:false},est:60000};
  let C=boot({saved,svc:{running:true,paused:true,i:k,t0:777,heard:[{i:k,text:steps[k].listen}]},hash:'#drive'});await wait(80);
  console.log('reattached:',C.txt('#drStat'),'|',C.txt('#drive .heard'));
  if(!/paused/.test(C.txt('#drStat'))||!/✓/.test(C.txt('#drive .heard')))fail('running session not picked up after a reload');
  if(C.errs.length)fail('errors(reload) '+C.errs.join('; '));
  /* ---- 3. finished while the page was away: results applied, service cleared ---- */
  let E=boot({saved,svc:{running:false,done:true,i:steps.length,t0:777,heard:[{i:k,text:steps[k].listen}]},hash:'#drive'});await wait(80);
  console.log('finished away:',E.txt('#drive p.hint').slice(0,60),'| calls:',E.calls.filter(c=>/drive/.test(c)).join(','));
  if(!E.calls.includes('driveClear')||!/Last session/.test(E.txt('#drive')))fail('results of a session finished while away not applied');
  /* ---- 4. web: the page speaks both languages itself and stops when you leave the view ---- */
  let W=boot({web:true,hash:'#drive'});await wait(80);
  W.click('[data-drmin="10"]');W.click('[data-dr="start"]');await wait(200);
  const web=W.calls.filter(c=>c.startsWith('web:'));console.log('web spoke:',web.slice(0,3).join(' | '));
  if(!web.some(c=>c.startsWith('web:en-US'))||!web.some(c=>c.startsWith('web:zh-CN')))fail('web runner did not speak both languages');
  if(!/Keep this tab open/.test(W.txt('#drive')))fail('web warning missing');
  W.w.location.hash='';await wait(40);if(!/Last session|Drive mode/.test(W.txt('#todayS')+W.txt('#drive')))fail('web session not stopped on leaving');
  if(W.errs.length)fail('errors(web) '+W.errs.join('; '));
  console.log(process.exitCode?'FAILED':'all good');process.exit(process.exitCode||0);
})();
