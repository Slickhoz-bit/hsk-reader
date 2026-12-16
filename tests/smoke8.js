const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;/* these tests predate the known-words gate and read the file's first sentence */w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1],per:10,gate:false}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){},speak(t,r){calls.push('speak:'+t.slice(0,6))},stopSpeak(){},installVoice(){},copy(t){},speechCheck(){},systemDark:()=>false,setDark(d){}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  console.log('nav:',txt('nav'),'| level chips:',txt('#lvChips'),'| read modes:',txt('#rModes'));
  // meet some words: read a sentence (with one lookup), finish quickly
  click('#stage .w[data-i="2"]');click('#mic');ev('final','我是学生');ev('end','');click('#nextNow');
  click('#mic');ev('final','你叫什么名字');ev('end','');click('#nextNow');
  // Words tab
  w.location.hash='#words';await wait(50);console.log('words modes:',txt('#wModes'),'| chips hidden:',d.getElementById('lvChips').hidden);
  console.log('read deck:',txt('#rWords .big')||txt('#rWords p').slice(0,40));
  click('[data-ws="hear"]');console.log('hear deck:',txt('#lWords .meta'),'| opts:',d.querySelectorAll('#lWords .opt').length);
  click('[data-ws="write"]');console.log('write deck:',txt('#wWrite .meta'),'|',txt('#wWrite .q'),'|',txt('#wWrite .hint'));
  d.getElementById('wwIn').value=txt('#wWrite .q')==='I'?'wo3':'xx';d.getElementById('wwform').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  console.log('write answered:',txt('#wWrite .verdict'),'|',txt('#wWrite .auto'));click('#wwNext');
  console.log('write next:',txt('#wWrite .q'));click('#wwIdk');console.log('idk:',txt('#wWrite .verdict'),'|',txt('#wWrite .auto'));click('#wwNext');
  w.location.hash='#speak/drill';await wait(60);console.log('say deck:',txt('#rPractice .big')||txt('#rPractice p').slice(0,50));
  click('[data-ws="master"]');console.log('mastery:',txt('#wMaster .stats'),'| rows:',d.querySelectorAll('.mrow').length,'| first row:',txt('.mrow'));
  // Listen tab stories
  w.location.hash='#listen';await wait(50);console.log('listen modes:',txt('#lModes'));
  click('[data-lmode="story"]');console.log('library:',d.querySelectorAll('[data-lstory]').length,'|',txt('.sc .r'));
  click('[data-lstory="t0"]');console.log('listen phase:',txt('#lStory .meta'),'|',txt('#lStory .tools'));
  click('#lsAll');click('#lsNxt');click('#lsOne');console.log('spoke:',calls.filter(c=>c.startsWith('speak')).slice(-2).join(','),'| idx:',txt('#lStory .meta'));
  click('#lsTx');console.log('transcript:',txt('#lStory .zh'));click('#lsTx');
  click('#lsReady');console.log('questions:',d.querySelectorAll('[data-lq]').length/4,'| review btn:',!!d.querySelector('#lsReview'));
  [1,1,1,1].forEach((a,qi)=>{click(`[data-lq="${qi}"][data-lqo="${qi===0?(a+1)%4:a}"]`)});
  console.log('answered; review btn:',!!d.querySelector('#lsReview'));click('#lsReview');console.log('review:',txt('#lStory .verdict'));
  click('#lStory .w[data-ls="1"][data-i="2"]');console.log('marked:',d.querySelectorAll('#lStory .w.missed').length,'| note:',txt('#sA'));
  click('#lsFinish');console.log('done:',txt('#lStory .verdict'),'|',txt('#lStory .score'),'|',txt('#lStory .sum .msg'));
  click('#lsBack');console.log('library after:',txt('.sc .r'));
  w.location.hash='#words';await wait(50);click('[data-ws="hear"]');console.log('hear deck now:',txt('#lWords .meta'));
  console.log('errors:',errs);
})();
