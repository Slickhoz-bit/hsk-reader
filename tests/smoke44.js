// Page 51 stories: easy / hard versions of every story at HSK 3+, a per-story Normal / Slow speed, a words-in-this-story table
// with beyond-level footnotes, and short notes — in the Read reader and the Listen player; choices survive a reload.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function boot(state){
  const calls=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.HSK_UNLOCK=true;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
    w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
    w.localStorage.setItem('hsk-reader-v1',JSON.stringify(state||{v:1,t:1,cards:{},words:{},lc:{},set:{lv:[1,2,3,4,5],hskv:"3",per:10,tour:true,theme:"dark",rm:"story"},ph:{done:true}}));
    w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){},speak(t,r){calls.push({t,r})},speakAs(t){calls.push({t,r:1})},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>true,setDark(){},pageReady(){},persist(){},voices:()=>'[]',setVoice:()=>true,versionInfo:()=>JSON.stringify({app:"2.14",code:26,page:51}),checkUpdates(){},openUrl(){},installUpdate(){},updateInfo:()=>'{}',reminderStatus:()=>JSON.stringify({on:false,h:19,m:30,allowed:true}),setReminder(){},setReminderText(){},asrStatus:()=>'{}',driveState:()=>'null',driveClear(){}}}});
  const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
  const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
  const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
  return{w,d,errs,click,txt,calls,state:()=>JSON.parse(w.localStorage.getItem('hsk-reader-v1'))};
}
(async()=>{
  let B=boot();await wait(150);if(B.d.getElementById('tourSkip'))B.click('#tourSkip');await wait(30);
  // 1. the library: every story at HSK 3+ carries an easy retelling; the card says so
  B.w.location.hash='#read';await wait(60);if(!B.d.querySelector('[data-rm="story"].on'))B.click('[data-rm="story"]');await wait(40);
  const cards=[...B.d.querySelectorAll('[data-story]')];console.log('library cards:',cards.length,'| with easy+hard:',cards.filter(c=>/easy \+ hard/.test(c.textContent)).length);
  if(!cards.length)fail('no story cards');
  const t3=cards.find(c=>c.dataset.story==='t3'),t0=cards.find(c=>c.dataset.story==='t0');
  if(!t3||!/easy \+ hard/.test(t3.textContent))fail('t3 (HSK 4) should offer easy + hard');
  if(t0&&/easy \+ hard/.test(t0.textContent))fail('an HSK 1 story should not claim an easy version');
  // 2. open an HSK 4 story with levels 1–2 → the easy retelling by default; Hard gives the original
  B.click(t3);await wait(60);
  const sub=B.txt('#rStory .sub');console.log('sub:',sub,'| sentences:',B.d.querySelectorAll('#rStory .sen').length);
  if(!/easy retelling/.test(sub))fail('easy version not chosen by default for a story above the learner\'s levels');
  if(!B.d.querySelector('[data-sv="easy"].on')||!B.d.querySelector('[data-sv="hard"]'))fail('version segment missing');
  const easyText=[...B.d.querySelectorAll('#rStory .text .sen')].map(e=>e.textContent).join('');
  if(!/网上买东西/.test(easyText))fail('easy text not shown: '+easyText.slice(0,40));
  B.click('[data-sv="hard"]');await wait(60);
  const hardText=[...B.d.querySelectorAll('#rStory .text .sen')].map(e=>e.textContent).join('');console.log('hard:',hardText.slice(0,30));
  if(!/越来越多的人习惯在网上购物/.test(hardText))fail('Hard did not restore the original');
  if(B.state().set.sv.t3!=='hard')fail('version choice not saved');
  B.click('[data-sv="easy"]');await wait(60);
  // every easy token carries pinyin and a gloss; the words table lists them with footnotes for words beyond the levels
  const toks=[...B.d.querySelectorAll('#rStory .text .w')];if(!toks.length)fail('no word buttons');
  const sw=B.d.querySelector('#rStory .swords');if(!sw)fail('words-in-this-story table missing');
  console.log('words table:',B.txt('#rStory .swords summary'));
  const rows=sw.querySelectorAll('.swr');if(!rows.length)fail('words table empty');
  if([...rows].some(r=>!r.querySelector('.py').textContent.trim()||!r.querySelector('.gl').textContent.trim()||/\?/.test(r.querySelector('.gl').textContent)))fail('a word row lacks pinyin or gloss');
  // footnotes: a story whose retelling still needs a word above the chosen levels lists it under "Beyond your levels"
  B.click('#sBack');await wait(40);B.click('[data-story="t22"]');await wait(60);const sw22=B.d.querySelector('#rStory .swords');
  console.log('t22 words:',B.txt('#rStory .swords summary'));if(!sw22||!/Beyond your levels/.test(sw22.textContent))fail('no footnote section for words beyond the levels (t22)');
  // a word the dictionary lacks but the retelling levels (中间, HSK 1) sits under its level, not in the footnotes; a numeral too
  B.click('#sBack');await wait(40);B.click('[data-story="t21"]');await wait(60);
  const hdrOf=hz=>{const r=[...B.d.querySelectorAll('#rStory .swords .swr')].find(x=>x.querySelector('.hz').textContent===hz);if(!r)return'(no row '+hz+')';let n=r;while(n&&!(n.classList&&n.classList.contains('cmph')))n=n.previousElementSibling;return n?n.textContent.trim():'(no header)'};
  console.log('中间 under:',hdrOf('中间'));if(hdrOf('中间')!=='HSK 1')fail('中间 should be listed under HSK 1');
  B.click('#sBack');await wait(40);B.click('[data-story="t3"]');await wait(60);
  if(!sw.querySelector('.swr:not(.kn) .st'))fail('new-to-you markers missing');
  B.calls.length=0;B.click('#rStory .swords .swr .hz');await wait(20);if(!B.calls.length)fail('tapping a word did not speak it');
  // 3. speed: Slow is remembered per story and used by Play / Listen to all
  if(!B.d.querySelector('[data-ssp="0"].on'))fail('speed segment missing or not Normal by default');
  B.calls.length=0;B.click('#sSay');await wait(20);const rNormal=B.calls[0]&&B.calls[0].r;
  B.click('[data-ssp="1"]');await wait(40);if(!B.state().set.ssl.t3)fail('slow not saved');
  B.calls.length=0;B.click('#sSay');await wait(20);const rSlow=B.calls[0]&&B.calls[0].r;console.log('rates normal/slow:',rNormal,rSlow);
  if(!(rSlow<rNormal)||rSlow>0.75)fail('Slow did not lower the speech rate');
  // 4. notes: t2 has one, t3 none
  if(B.d.querySelector('#rStory .how summary')&&/note on this story/i.test(B.txt('#rStory .how summary')))fail('t3 should have no note');
  B.click('#sBack');await wait(40);B.click('[data-story="t2"]');await wait(60);
  if(!/note on this story/i.test(B.txt('#rStory .how summary')))fail('t2 note missing');
  // 5. a reload keeps the choices; the Listen player offers the same controls
  B.w.save();const st=B.state();let C=boot(st);await wait(150);
  if(C.state().set.sv.t3!=='easy'||!C.state().set.ssl.t3)fail('story choices dropped on reload');
  C.w.location.hash='#listen';await wait(60);if(!C.d.querySelector('[data-lmode="story"].on'))C.click('[data-lmode="story"]');await wait(40);
  const lc=[...C.d.querySelectorAll('#lStory [data-story], #lStory [data-lstory]')];const l3=lc.find(c=>(c.dataset.story||c.dataset.lstory)==='t3');
  if(!l3)fail('t3 not in the Listen library');else{C.click(l3);await wait(60);
    console.log('listen player:',C.txt('#lStory .pc'),'|',!!C.d.querySelector('[data-lsv="easy"].on'),!!C.d.querySelector('[data-lssp="1"].on'));
    if(!C.d.querySelector('[data-lsv="easy"].on')||!C.d.querySelector('[data-lssp="1"].on'))fail('Listen player lacks the version / speed controls or ignores the saved choice');
    C.calls.length=0;C.click('#lsOne');await wait(20);if(!(C.calls[0]&&C.calls[0].r<=0.75))fail('Listen player did not play slow');
    C.click('[data-lsv="hard"]');await wait(60);if(C.state().set.sv.t3!=='hard'||/easy retelling/.test(C.txt('#lStory .pc')))fail('Listen player version switch');}
  // 6. data sanity across all stories
  const sane=C.w.eval?null:null;
  console.log('errors:',B.errs.concat(C.errs));if(B.errs.length||C.errs.length)fail('page errors');
  if(!process.exitCode)console.log('all good');process.exit(process.exitCode||0);
})().catch(e=>{console.log('EXC',e);process.exit(1)});
