// Page 49 tone trainer additions: tone-pair accuracy grid, error-prone words, tone statistics with per-tone character lists
// and a weakest-30 drill, the character list (search / tone / status), story fill-in options and history,
// regional (Taiwan) readings in Settings, tone colours, and the records surviving a reload.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function boot(state){
  const calls=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.HSK_UNLOCK=true;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
    w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
    w.localStorage.setItem('hsk-reader-v1',JSON.stringify(state||{v:1,t:1,cards:{},words:{},lc:{},set:{lv:[1,2,3],hskv:"3",per:10,tour:true,theme:"dark"},ph:{done:true}}));
    w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){},speak(t){calls.push('speak:'+t)},speakAs(t){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>true,setDark(){},pageReady(){},persist(){},voices:()=>'[]',setVoice:()=>true,versionInfo:()=>JSON.stringify({app:"2.14",code:26,page:49}),checkUpdates(){},openUrl(){},installUpdate(){},updateInfo:()=>'{}',reminderStatus:()=>JSON.stringify({on:false,h:19,m:30,allowed:true}),setReminder(){},setReminderText(){},asrStatus:()=>'{}',driveState:()=>'null',driveClear(){}}}});
  const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
  const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
  const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
  return{w,d,errs,click,txt,calls,state:()=>JSON.parse(w.localStorage.getItem('hsk-reader-v1'))};
}
// answer the current tone item; wrong=true picks a different tone on purpose
async function answer(B,wrong){const it=B.w.tfCur();if(!it)return null;let t=it.exp;if(wrong)t=t===1?4:1;B.click(`[data-tft="${t}"]`);await wait(10);if(B.d.querySelector('#tfNext'))B.click('#tfNext');await wait(10);return it}
(async()=>{
  let B=boot();await wait(150);if(B.d.getElementById('tourSkip'))B.click('#tourSkip');await wait(30);
  B.w.location.hash='#speak/map';await wait(80);
  // 1. pair grid present, empty at first; a two-character word round fills cells
  if(!B.d.querySelector('.tpg [data-tfpair="13"]'))fail('tone-pair grid missing');
  if(B.d.querySelectorAll('.tpg .tcc:not(.nil)').length)fail('pair grid should start empty');
  B.w.location.hash='#speak/chars';await wait(60);B.click('[data-tnword="2"]');await wait(40);
  const live=()=>!!B.d.querySelector('[data-tft]');
  let n=0;while(live()&&n<80){await answer(B,n%5===0);n++}
  const pr=B.state().tc.pr||{};const prN=Object.values(pr).reduce((a,o)=>a+o.n,0);console.log('pairs logged:',Object.keys(pr).length,'cells,',prN,'answers');
  if(prN<20)fail('word round did not log tone pairs');
  B.w.location.hash='#speak/map';await wait(80);
  if(!B.d.querySelectorAll('.tpg .tcc:not(.nil)').length)fail('pair grid shows nothing after a word round');
  // tap a filled cell → a word round with that pattern
  const cell=B.d.querySelector('.tpg .tcc:not(.nil)');const key=cell.dataset.tfpair;B.click(cell);await wait(40);
  console.log('pair drill:',B.txt('#rPractice .meta'));if(!live()||!/tone \d \+/.test(B.txt('#rPractice .meta')))fail('pair cell did not start a drill');
  const first=B.w.tfCur();const pk=B.w.tcPairKey(first.word);if(pk!==key)fail('pair drill word '+first.word+' is '+pk+', wanted '+key);
  n=0;while(live()&&n<80){await answer(B,true);n++}   // miss them all → error-prone words
  B.w.location.hash='#speak/map';await wait(80);
  // 2. error-prone words card and drill; 3. tone statistics with per-tone lists and the weakest drill
  const ew=B.w.tcErrWords();console.log('error-prone words:',ew.length,'| card:',B.txt('#tfErrW'));if(!ew.length||!B.d.querySelector('#tfErrW'))fail('error-prone words not tracked / card missing');
  B.click('#tfErrW');await wait(30);if(!live())fail('error-prone words drill did not start');n=0;while(live()&&n<80){await answer(B,false);n++}
  B.w.location.hash='#speak/map';await wait(60);
  const rows=B.d.querySelectorAll('.tstat .trow');console.log('stats rows:',rows.length,'|',B.txt('.tstat details .tsum'));if(rows.length!==5)fail('tone statistics must list the five tones');
  const det=B.d.querySelector('.tstat details');if(!det||!det.querySelectorAll('.tch').length)fail('per-tone character list empty');
  if(!B.d.querySelector('#tfWorst'))fail('weakest drill button missing');B.click('#tfWorst');await wait(30);console.log('weakest drill:',B.txt('#rPractice .meta'));if(!live())fail('weakest drill did not start');n=0;while(live()&&n<80){await answer(B,false);n++}
  // 4. the character list: open, tone filter, status filter, search, tap to hear
  B.w.location.hash='#speak/chars';await wait(60);
  if(!/learning .* reviewing .* mastered .* not yet seen/.test(B.txt('#rPractice .hint')))fail('status counts line missing');
  B.click('#tnList');await wait(40);
  const listRows=B.d.querySelectorAll('.tnlist .tnl');console.log('list rows:',listRows.length,'| first:',B.txt('.tnlist .tnl .hz'),B.txt('.tnlist .tnl .py'),'|',B.txt('.tnlist .tnl .st'));
  if(listRows.length!==60)fail('character list should page 60 at a time');
  if(B.txt('.tnlist .tnl .hz')!=='的')fail('list not in frequency order');
  if(!B.d.querySelector('.tnlist .tnl .hz.tn5'))fail('tone colouring class missing on 的');
  B.click('[data-tnltone="3"]');await wait(30);if([...B.d.querySelectorAll('.tnlist .tnl .py b')].some(b=>!b.className.includes('tn'))||!B.d.querySelectorAll('.tnlist .tnl').length)fail('tone filter');
  if([...B.d.querySelectorAll('.tnlist .tnl')].some(r=>!r.querySelector('.py .tn3')))fail('tone-3 filter let a non-3 character through');
  B.click('[data-tnltone="0"]');B.click('[data-tnlst="learn"]');await wait(30);
  const learnRows=B.d.querySelectorAll('.tnlist .tnl');console.log('learning rows:',learnRows.length);if([...learnRows].some(r=>!r.querySelector('.st.learn')))fail('status filter');
  B.click('[data-tnlst="all"]');await wait(20);const q=B.d.getElementById('tnlQ');q.value='shi4';q.dispatchEvent(new B.w.Event('input',{bubbles:true}));await wait(20);
  const hits=[...B.d.querySelectorAll('.tnlist .tnl .hz')].map(e=>e.textContent);console.log('search shi4 →',hits.slice(0,8).join(''));if(!hits.includes('是')||!hits.includes('事'))fail('pinyin search');
  q.value='期';q.dispatchEvent(new B.w.Event('input',{bubbles:true}));await wait(20);if(B.txt('.tnlist .tnl .hz')!=='期'||!B.d.querySelector('.tnlist .twf'))fail('character search / TW flag on 期');
  B.calls.length=0;B.click('.tnlist .tnl .hz');await wait(20);if(!B.calls.some(c=>c==='speak:期'))fail('tap did not speak the character');
  B.click('#tnlClose');await wait(20);if(B.d.querySelector('.tnlist'))fail('list did not close');
  // 5. story fill-in options and history
  B.w.location.hash='#speak/map';await wait(60);
  if(!B.d.querySelector('[data-tfstlv="0"].on')||!B.d.querySelector('[data-tfstlen="3"].on'))fail('story options missing or wrong defaults');
  B.click('[data-tfstlen="6"]');await wait(20);B.click('[data-tfstopt="weak"]');await wait(20);if(!B.state().set.tfst||B.state().set.tfst.len!==6||!B.state().set.tfst.weak)fail('story options not saved');
  B.click('#tfStoryShort');await wait(40);const lines=B.d.querySelectorAll('.tfs > div').length,storyChars=[...B.d.querySelectorAll('.tfs .c')].map(e=>e.textContent.trim()[0]);
  console.log('story lines:',lines,'| title:',B.txt('#rPractice .meta'),'| chars',storyChars.length);
  if(!live()||lines!==6)fail('story did not start with the chosen length (6 sentences)');
  n=0;while(live()&&n<400){await answer(B,false);n++}
  const hist=B.state().tc.st||[];console.log('history:',hist.length,hist[0]&&hist[0].t,hist[0]&&hist[0].ok+'/'+hist[0].n);if(!hist.length||hist[0].len!==6||hist[0].n!==storyChars.length)fail('finished story not in history');
  const sid=hist[0].id;B.w.location.hash='#speak/map';await wait(60);if(!B.d.querySelector(`[data-tfhist="${sid}"]`))fail('history row has no Again');
  B.click(`[data-tfhist="${sid}"]`);await wait(30);if(!live()||!B.txt('#rPractice .meta').includes(hist[0].t))fail('Again did not restart that story');
  n=0;while(live()&&n<400){await answer(B,false);n++}
  // skip mastered: mark every character of that story mastered → nothing to ask → a message, no crash
  const T=B.w.tnS();storyChars.forEach(ch=>{T.cards[ch]={r:3,i:30,e:2.5,d:0,n:5,m:0,k:true}});B.w.save();
  B.w.location.hash='#speak/map';await wait(60);B.click('[data-tfstopt="skip"]');await wait(20);B.click(`[data-tfhist="${sid}"]`);await wait(30);
  console.log('skip-mastered on a fully mastered story →',B.txt('#rPractice .msg').slice(0,70));if(live())fail('skip mastered should leave nothing to ask here');
  // 6. regional readings: 期 qī; Taiwan qí accepted under Both, required under Taiwan
  const one=async(std,pick)=>{B.w.location.hash='#settings';await wait(40);B.click(`[data-readings="${std}"]`);await wait(20);B.w.location.hash='#speak/map';await wait(60);const it=B.w.tfItem('期','qī','期','period',0);B.w.tfNew('err',[it],{title:'tw'});B.w.renderToneMap();await wait(10);B.click(`[data-tft="${pick}"]`);await wait(10);const v=B.txt('#rPractice .verdict');const ok=/^Right/.test(v);if(B.d.querySelector('#tfNext'))B.click('#tfNext');await wait(10);return{ok,v}};
  let r=await one('both',2);console.log('both/期 tone 2 →',r.v.slice(0,70));if(!r.ok||!/Taiwan/.test(r.v))fail('Both should accept the Taiwan tone for 期');
  r=await one('tw',1);if(r.ok)fail('Taiwan standard should reject the mainland tone for 期');
  r=await one('cn',2);if(r.ok)fail('Mainland standard should not accept the Taiwan tone');
  // 7. settings: readings seg, tone colours apply and reset
  B.w.location.hash='#settings';await wait(60);if(!B.d.querySelector('#rdSeg [data-readings="tw"]')||!B.d.querySelectorAll('#tcolRow [data-tcol]').length)fail('settings rows missing');
  B.click('[data-readings="both"]');await wait(20);if(B.state().set.readings!=='both')fail('readings setting not saved');
  const inp=B.d.querySelector('[data-tcol="0"]');inp.value='#123456';inp.dispatchEvent(new B.w.Event('input',{bubbles:true}));await wait(20);
  console.log('tone 1 colour var:',B.d.documentElement.style.getPropertyValue('--tn1'));if(B.d.documentElement.style.getPropertyValue('--tn1')!=='#123456'||B.state().set.tcol[0]!=='#123456')fail('tone colour not applied/saved');
  B.click('#tcolReset');await wait(20);if(B.state().set.tcol||B.d.documentElement.style.getPropertyValue('--tn1')==='#123456')fail('tone colour reset');
  // 8. the records survive validState on reload; the hub shows the deck counters
  B.w.save();const st=B.state();let C=boot(st);await wait(150);const s2=C.state();
  if(!s2.tc.pr||Object.keys(s2.tc.pr).length!==Object.keys(st.tc.pr).length)fail('tc.pr dropped by validState');
  if(!s2.tc.w||Object.keys(s2.tc.w).length!==Object.keys(st.tc.w).length)fail('tc.w dropped by validState');
  if(!s2.tc.st||s2.tc.st.length!==st.tc.st.length)fail('tc.st dropped by validState');
  if(!Object.values(s2.tc.c).some(c=>c.t>=1))fail('c.t dropped by validState');
  if(s2.set.readings!=='both')fail('readings dropped');
  C.w.location.hash='#speak';await wait(60);const hub=[...C.d.querySelectorAll('#speakHub .hubc')].find(c=>/Characters/.test(c.textContent));console.log('hub chars:',hub&&hub.querySelector('.hs').textContent);
  if(!hub||!/mastered/.test(hub.querySelector('.hs').textContent))fail('hub card lacks the deck counters');
  // guides card on the Tones screen
  C.w.location.hash='#speak/tones';await wait(60);const g=[...C.d.querySelectorAll('.card .cmph')].find(e=>e.textContent==='Tone guides');if(!g||g.parentElement.querySelectorAll('details').length!==5)fail('tone guides card missing');
  console.log('errors:',B.errs.concat(C.errs));if(B.errs.length||C.errs.length)fail('page errors');
  if(!process.exitCode)console.log('all good');process.exit(process.exitCode||0);
})().catch(e=>{console.log('EXC',e);process.exit(1)});
