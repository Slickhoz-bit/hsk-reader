const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;/* these tests predate the known-words gate and read the file's first sentence */w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1],per:10,gate:false}}));w.scrollTo=()=>{};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){},speak(t,r){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(t){},speechCheck(){}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  // 1. graded reading with a slip -> auto UI
  click('#mic');ev('final','我水学生');ev('end','');
  console.log('auto box:',txt('.auto'),'| rate row hidden:',d.querySelector('#stage ~ .rate, .rate').hidden);
  const firstSentence=txt('#stage .zh');
  // tapping a word pauses
  click('#stage .w[data-i="1"]');console.log('after word tap, autobar present:',!!d.querySelector('.autobar'),'| auto box:',txt('.auto'));
  click('#nextNow');console.log('advanced:',txt('#stage .zh')!==firstSentence,'| read today:',txt('#nToday'));
  // 2. auto-advance by timer
  click('#mic');ev('final',txt('#stage .zh').replace(/[^一-鿿]/g,''));ev('end','');
  console.log('score:',txt('.score b'),'| auto:',txt('.auto'));const s2=txt('#stage .zh');await wait(4300);
  console.log('timer advanced:',txt('#stage .zh')!==s2,'| read today:',txt('#nToday'));
  // 3. Change -> manual buttons
  click('#mic');ev('final','今天');ev('end','');click('#changeRate');console.log('manual row hidden:',d.querySelector('.rate').hidden,'| auto box gone:',!d.querySelector('.auto'));click('[data-g="1"]');
  // 4. skip -> Next without timer
  click('#show');console.log('skip: auto box:',txt('.auto'),'| autobar:',!!d.querySelector('.autobar'));click('#nextNow');
  // 5. practice mode
  console.log('modes:',txt('#rModes'));
  w.location.hash='#speak/drill';await wait(60);
  console.log('practice card:',txt('#rPractice .big'),txt('#rPractice .py'),'| weak:',txt('.weak'),'| last time rows:',d.querySelectorAll('#rPractice .cmpr').length,'| tip:',txt('#rPractice .tip').slice(0,60));
  click('#dmic');console.log('drill listening:',txt('#rPractice #live'),'| calls:',calls.filter(c=>c==='listen').length);
  ev('final','是');ev('end','');console.log('drill result:',txt('#rPractice .verdict'),'|',txt('#rPractice .msg'));
  click('#dmic');ev('final','是');ev('end','');console.log('second clean:',txt('#rPractice .msg'),'| meta:',txt('#rPractice .meta'));
  click('#dNext');console.log('after next:',txt('#rPractice .big')||txt('#rPractice .card p'),'| modes:',txt('#wModes'));
  // weak spot tip
  const snd=d.querySelector('[data-snd]');if(snd){click(snd);console.log('weak tip:',txt('#rPractice .tip').slice(0,80))}
  // 6. listen auto
  w.location.hash='#listen';await wait(50);click('#playB');click('[data-o="0"]');console.log('listen auto:',txt('#lstage .auto'));const lz=txt('#lstage .reveal');await wait(3800);console.log('listen advanced:',txt('#lstage .reveal')!==lz||!d.querySelector('#lstage .reveal'));
  // 7. words deck two buttons
  w.location.hash='#words';await wait(50);click('[data-ws="read"]');console.log('words:',txt('#rWords .big'),'|',[...d.querySelectorAll('#rWords .rate button')].map(b=>b.textContent.split(/\d|</)[0]).join('/'));
  console.log('errors:',errs);
})();
