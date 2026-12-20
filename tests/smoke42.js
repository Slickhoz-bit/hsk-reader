// Page 48 layout: five-item bottom navigation, Speak and Words as hubs with full-screen sessions, the session top bar with
// back and a switcher, docked primary actions, options behind a summary line + sheet, phased Stories / DLPT / Characters / Tone map,
// Today ordered action-first with a Progress card, accordion without a default-open card, density setting.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function boot(state,pre){
  const calls=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);if(pre)pre(w);
    w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
    w.localStorage.setItem('hsk-reader-v1',JSON.stringify(state||{v:1,t:1,cards:{},words:{},lc:{},set:{lv:[1,2],hskv:"3",per:10,tour:true,theme:"dark"},ph:{done:true}}));
    w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){},speak(t){calls.push('speak')},speakAs(t){calls.push('speak')},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>true,setDark(){},pageReady(){},persist(){},voices:()=>'[]',setVoice:()=>true,versionInfo:()=>JSON.stringify({app:"2.14",code:26,page:48}),checkUpdates(){},openUrl(){},installUpdate(){},updateInfo:()=>'{}',reminderStatus:()=>JSON.stringify({on:false,h:19,m:30,allowed:true}),setReminder(){},setReminderText(){},asrStatus:()=>'{}',driveState:()=>'null',driveClear(){}}}});
  const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
  const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
  const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
  return{w,d,errs,click,txt,calls,state:()=>JSON.parse(w.localStorage.getItem('hsk-reader-v1'))};
}
(async()=>{
  let B=boot();await wait(150);if(B.d.getElementById('tourSkip'))B.click('#tourSkip');await wait(30);
  // 1. chrome: one app bar, a five-item bottom bar, no top tab row
  const nav=B.d.querySelectorAll('#bnav a');console.log('bottom nav:',[...nav].map(a=>a.textContent.trim()).join(' · '));
  if(nav.length!==5)fail('bottom nav must have five destinations');
  if(B.d.querySelector('header nav'))fail('top tab row still present');
  if(B.d.getElementById('tProg'))fail('Progress is still a top-level tab');
  if(!B.d.querySelector('#bnav a.on')||B.txt('#bnav a.on span')!=='Today')fail('Today not marked on the bottom bar');
  // 2. Today: the action first, decks before the Progress card, Progress reachable from the card
  const order=[...B.d.querySelectorAll('#todayS .today > *')].map(e=>(e.id==='startSess'||e.querySelector&&e.querySelector('#startSess'))?'start':e.classList.contains('dlist')?'decks':e.classList.contains('progcard')?'progress':e.classList.contains('tophero')?'hero':'');
  const iStart=order.indexOf('start'),iDecks=order.indexOf('decks'),iProg=order.indexOf('progress');console.log('today order:',order.filter(Boolean).join(' → '));
  if(iStart<0||iDecks<0||iProg<0||!(iStart<iDecks&&iDecks<iProg))fail('Today must run Start → decks → Progress card');
  if(order.indexOf('hero')>=0&&order.indexOf('hero')<iStart)fail('the stat hero sits above the Start button');
  B.click('.progcard');await wait(40);if(B.w.location.hash!=='#progress'||B.d.getElementById('prog').hidden)fail('Progress card did not open Progress');
  if(!B.d.getElementById('tSet').classList.contains('on'))fail('gear not lit on Progress');
  // 3. Speak: a hub of seven cards; a card opens a full-screen session (#speak/<sub>) with back + switcher; locked cards are disabled
  B.w.location.hash='#speak';await wait(60);
  const cards=B.d.querySelectorAll('#speakHub .hubc');console.log('speak hub:',[...cards].map(c=>c.querySelector('.hn').firstChild.textContent.trim()+(c.classList.contains('locked')?' 🔒':'')).join(' · '));
  if(cards.length!==7)fail('Speak hub must list seven activities');
  if(B.d.body.classList.contains('sess'))fail('hub must not be a session (bottom bar hidden)');
  if(B.d.querySelectorAll('#speakHub .btn.main').length!==1)fail('exactly one filled button on the hub');
  const locked=[...B.d.querySelectorAll('#speakHub .hubc.locked .hn')].map(e=>e.firstChild.textContent.trim());
  if(!locked.includes('Characters')||!locked.includes('Tone map'))fail('Characters / Tone map should be locked for a new account (phased)');
  const lockedBtn=B.d.querySelector('#speakHub .hubc.locked[data-saysub]');if(!lockedBtn||lockedBtn.getAttribute('aria-disabled')!=='true')fail('locked card not marked disabled');
  B.click(lockedBtn);await wait(30);if(B.w.location.hash!=='#speak')fail('a locked card navigated');
  if(!B.d.querySelectorAll('#speakHub .hubc[role=button]:not(.locked) .chev, #speakHub .hubc .btn.main').length)fail('open cards need a chevron or the one Start');
  B.click('[data-saysub="drill"]');await wait(60);
  console.log('session:',B.w.location.hash,'| sess class',B.d.body.classList.contains('sess'),'| top:',B.txt('#saySubs summary'),'| back:',B.txt('#saySubs [data-back]'));
  if(B.w.location.hash!=='#speak/drill')fail('card did not open #speak/drill');
  if(!B.d.body.classList.contains('sess'))fail('session must hide the bottom bar (body.sess)');
  if(B.txt('#saySubs summary')!=='Drills')fail('session top bar title');
  if(B.d.querySelector('#rPractice .subtabs'))fail('the old sub-tab strip is still rendered');
  const menu=B.d.querySelectorAll('#saySubs .menu [data-saysub]');if(menu.length!==7)fail('switcher must list the seven activities');
  if(![...menu].some(b=>b.disabled))fail('switcher must show locked activities as disabled');
  if(B.d.querySelector('#rPractice .big')&&!B.d.querySelector('#rPractice .dock'))fail('the drill has no docked action row');
  B.click('#saySubs .menu [data-saysub="opi"]');await wait(60);
  if(B.w.location.hash!=='#speak/opi'||!B.d.querySelector('#saySubs .seg [data-opview]'))fail('switcher → OPI with the Prompts|Script segment in the top bar');
  // direct URL to a locked session falls back to the hub
  B.w.location.hash='#speak/map';await wait(80);console.log('locked url →',B.w.location.hash);if(B.w.location.hash!=='#speak')fail('a locked session URL must fall back to the hub');
  B.click('[data-saysub="tones"]');await wait(60);B.click('[data-back="#speak"]');await wait(60);
  if(B.w.location.hash!=='#speak'||!B.d.querySelector('#speakHub'))fail('back did not return to the hub');
  // 4. Words: a hub of six (Say lives under Speak); a card opens #words/<skill> with the top bar
  B.w.location.hash='#words';await wait(60);
  const wc=[...B.d.querySelectorAll('#wordsHub .hubc .hn')].map(e=>e.firstChild.textContent.trim());console.log('words hub:',wc.join(' · '));
  if(wc.length!==6||wc.includes('Say'))fail('Words hub must list six skills without Say');
  B.click('[data-ws="hear"]');await wait(60);
  if(B.w.location.hash!=='#words/hear'||B.d.getElementById('lWords').hidden||B.txt('#wsTop summary')!=='Hear')fail('Words card did not open the Hear session');
  B.click('[data-back="#words"]');await wait(40);if(!B.d.querySelector('#wordsHub'))fail('back to the Words hub');
  // 5. Read: levels behind a summary line; the sheet holds the chips and they still work; modes segmented and phased
  B.w.location.hash='#read';await wait(60);
  if(B.d.getElementById('lvSum').hidden)fail('level summary line hidden on Read');
  console.log('summary line:',B.txt('#lvSumT'));if(!/HSK.*1–2/.test(B.txt('#lvSumT')))fail('summary line does not name the levels');
  if(!B.d.getElementById('cfg').hidden)fail('options sheet open before any tap');
  B.click('#lvSum');await wait(20);if(B.d.getElementById('cfg').hidden||!B.d.querySelector('#cfg #lvChips.on'))fail('summary line did not open the levels sheet');
  B.click('#lvChips [data-lv="3"]');await wait(30);if(!/1–3/.test(B.txt('#lvSumT')))fail('level chip in the sheet did not update the summary');
  B.click('[data-cfgclose]');await wait(20);if(!B.d.getElementById('cfg').hidden)fail('sheet did not close');
  if(!B.d.querySelector('#rModes .seg [data-rm="sent"].on'))fail('mode row is not a segmented control');
  const stLocked=B.d.querySelector('#rModes [data-rm="story"].dim'),dlLocked=B.d.querySelector('#rModes [data-rm="dlpt"].dim');
  if(!stLocked||!dlLocked)fail('Stories / DLPT must be locked for a new account');
  B.click('[data-rm="dlpt"]');await wait(30);console.log('gate:',B.txt('#rGate').slice(0,60));if(!/500 known words/.test(B.txt('#rGate'))||!B.d.getElementById('rDlpt').hidden)fail('locked DLPT chip must explain the gate and stay closed');
  if(!B.d.querySelector('#stage .dock .btn'))fail('Read deck has no docked action');
  // the gate opens with the vocabulary
  B.w.HSK_KNOWN=600;B.w.location.hash='#listen';await wait(60);if(B.d.querySelector('#lModes [data-rm="dlpt"].dim,#lModes [data-lmode="dlpt"].dim'))fail('DLPT still locked at 600 known words');
  B.w.HSK_KNOWN=undefined;
  // 6. OPI script builder: no card opens by itself; the next one is outlined; Topics folded
  B.w.location.hash='#speak/opi';await wait(60);B.click('[data-opview="script"]');await wait(40);
  if(B.d.querySelector('.osq.open'))fail('a script card opened by itself');if(!B.d.querySelector('.osq.next'))fail('next question not outlined');
  if(!B.d.querySelector('details.ostop'))fail('topics not folded behind a summary');
  if(B.d.querySelector('[data-osclose]'))fail('Close pill still present');
  // 7. Settings: Progress link, density; the setting survives a reload
  B.w.location.hash='#settings';await wait(60);
  if(!B.d.querySelector('#settings [data-go="#progress"]'))fail('no Progress link in Settings');
  B.click('[data-dense="dense"]');await wait(30);if(!B.d.body.classList.contains('dense'))fail('density did not apply');
  B.w.save();const st=B.state();if(!st.set.dense)fail('density not saved');
  let C=boot(st);await wait(150);if(!C.d.body.classList.contains('dense'))fail('density lost on reload');
  // 8. the guided session still reaches its screens through the new routes
  C.w.location.hash='';await wait(60);if(C.d.getElementById('tourSkip'))C.click('#tourSkip');
  if(C.d.getElementById('startSess')){C.click('#startSess');await wait(120);console.log('session →',C.w.location.hash,'| sessbar:',C.txt('#sessbar').slice(0,50));
    if(!/^#(read|listen|words\/|speak\/)/.test(C.w.location.hash))fail('session step did not land on a session route: '+C.w.location.hash);
    if(C.w.location.hash.startsWith('#speak/')&&!C.d.body.classList.contains('sess'))fail('speak step not full-screen')}
  console.log('errors:',B.errs.concat(C.errs));if(B.errs.length||C.errs.length)fail('page errors');
  if(!process.exitCode)console.log('all good');process.exit(process.exitCode||0);
})().catch(e=>{console.log('EXC',e);process.exit(1)});
