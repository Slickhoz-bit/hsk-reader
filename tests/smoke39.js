// Pinyin & tones course (page 43): syllable inventory, pinyin table, six lessons with checks, systematic Sounds drill, say-sounds via the recognizer, gate with lessons and sounds
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},ph:{phase:"sounds",start:0,sess:0,h:[],s:[]},set:{lv:[1],hskv:"3",per:10,tour:true,py:true,ws:"say",saysub:"tones"}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},setLineDash(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){},speak(t){calls.push('speak:'+t)},speakAs(t){calls.push('as:'+t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){}}}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>{errs.push(e.message)});
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const state=()=>JSON.parse(w.localStorage.getItem('hsk-reader-v1'));
(async()=>{
  await wait(100);w.location.hash='#speak/tones';await wait(80);
  // inventory
  const I=w.sylIndex();const nb=Object.keys(I.bases).length,nk=Object.keys(I.by).length;console.log('syllables:',nb,'bases,',nk,'base+tone | nǚ:',JSON.stringify(w.sylFor('nü',3)),'| shì:',JSON.stringify(w.sylFor('shi',4)));
  if(nb<330||!w.sylFor('nü',3)||!w.sylFor('shi',4)||!w.sylFor('lü',4))fail('inventory should hold most syllables including ü');
  // course card and table
  console.log('course chips:',d.querySelectorAll('[data-lesson]').length,'| enabled:',d.querySelectorAll('[data-lesson]:not([disabled])').length);
  if(d.querySelectorAll('[data-lesson]').length!==6||d.querySelectorAll('[data-lesson]:not([disabled])').length!==1)fail('six lessons, one unlocked per session');
  click('#pyTable');await wait(30);const cells=d.querySelectorAll('.pytab [data-pysyl]');console.log('table cells:',cells.length,'| first row:',[...d.querySelectorAll('.pytab tbody tr:first-child td button')].slice(0,6).map(b=>b.textContent).join(' '));
  if(cells.length<300||!d.querySelector('[data-pysyl="yi"]')||!d.querySelector('[data-pysyl="ju"]')||d.querySelector('[data-pysyl="bi"]')===null)fail('pinyin table');
  calls.length=0;click('[data-pysyl="ma"]');await wait(20);console.log('tap ma →',calls[0],'|',txt('#rPractice .msg').slice(-40));if(!calls[0]||!/ma/.test(txt('#rPractice .msg')))fail('tap a cell plays and shows the syllable');
  click('#pyClose');await wait(20);
  // lesson 1: pages, examples with characters, check = tone hear & pick
  click('[data-lesson="0"]');await wait(30);console.log('lesson:',txt('#rPractice .meta'),'| examples:',[...d.querySelectorAll('.lex .chip')].map(b=>b.textContent.trim()).slice(0,4).join(' / '));
  if(!/Lesson 1/.test(txt('#rPractice .meta'))||d.querySelectorAll('.lex .chip').length<4||!d.querySelector('.lex .chip small'))fail('lesson 1 page with character examples');
  let pages=1;while(d.querySelector('#lsNext')&&pages<12){click('#lsNext');await wait(10);pages++}console.log('lesson 1 pages:',pages);if(pages!==6)fail('lesson 1 has six parts');
  click('#lsCheck');await wait(350);console.log('check:',txt('#rPractice .meta').slice(0,50),'| lessons done:',state().ph.lessons);
  if(!/Which tone did you hear\? · 1 of 10/.test(txt('#rPractice .meta'))||state().ph.lessons!==1)fail('lesson 1 check');
  for(let i=0;i<10&&d.querySelector('[data-tdo]');i++){const it=w.tdCurItem();click(`[data-tdo="${it.ti}"]`);await wait(5);click('#tdNext');await wait(5)}
  // lesson 3 check draws only sibilant contrasts (unlock by faking sessions)
  w.phS().sess=5;w.phS().lessons=2;w.save();w.lessonOpen(2);await wait(20);while(d.querySelector('#lsNext')){click('#lsNext');await wait(5)}click('#lsCheck');await wait(350);
  const kinds=new Set();for(let i=0;i<10&&d.querySelector('[data-tdo]');i++){const it=w.tdCurItem();kinds.add(it.pair);click(`[data-tdo="${it.ti}"]`);await wait(5);click('#tdNext');await wait(5)}
  console.log('lesson 3 check kinds:',[...kinds].join(' '));if(![...kinds].every(k=>/^ini:/.test(k)&&/(z|c|s|zh|ch|sh|j|q|x|r)/.test(k)))fail('lesson 3 check should draw sibilant contrasts');
  // systematic Sounds drill: coverage counts rise, least-covered kinds first
  const cov0=Object.keys(state().ph.cov||{}).length;click('#tdSnd');await wait(350);const seen=[];for(let i=0;i<10&&d.querySelector('[data-tdo]');i++){const it=w.tdCurItem();seen.push(it.pair);click(`[data-tdo="${it.ti}"]`);await wait(5);click('#tdNext');await wait(5)}
  console.log('sounds round kinds:',new Set(seen).size,'distinct of',seen.length,'| cov kinds:',cov0,'→',Object.keys(state().ph.cov).length);if(new Set(seen).size<8)fail('systematic sampling should spread across contrasts');
  // say-sounds through the recognizer: a same-base different-tone answer is right, a different initial is wrong with a tip
  calls.length=0;click('#tdSndSay');await wait(30);console.log('say sounds:',txt('#rPractice .meta').slice(0,40),'| face:',txt('#rPractice .big'),txt('#rPractice .py'));
  click('#tdMic');await wait(30);console.log('mic → recognizer used:',calls.includes('listen'));if(!calls.includes('listen'))fail('say-sounds must use the recognizer, not the pitch judge');
  const it=w.tdCurItem(),[h,p]=it.opts[it.ti],other=it.opts[1-it.ti][0];
  const ev=(n,v)=>w.__nativeEvent(n,v);ev('speech','ready');ev('speech','begin');ev('partial',other);ev('speech','end');ev('final',other);ev('end','');await wait(60);console.log('verdict after wrong sound:',txt('#rPractice .verdict').slice(0,60),'| tip:',txt('#rPractice .tip').slice(0,50));
  if(!/different sound/.test(txt('#rPractice .verdict'))||!d.querySelector('#rPractice .tip'))fail('wrong sound verdict with tip');
  const stt=w.phStats();console.log('gate:',JSON.stringify({toneOK:stt.toneOK,sndOK:stt.sndOK,lessOK:stt.lessOK,sndN:stt.sndN,lessons:stt.lessons}));if(stt.pass)fail('gate should not pass yet');
  // phase session includes the lesson and say-sounds steps
  const steps=w.sessionSteps(w.dueSummary()).map(s=>s.k);console.log('phase steps:',steps.join(' > '));if(steps[0]!=='lesson'||!steps.includes('sndsay'))fail('phase session steps');
  if(errs.length)fail('page errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
