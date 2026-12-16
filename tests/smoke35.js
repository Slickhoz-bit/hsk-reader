// Comprehensible-input gate (page 37): sentences wait for known words, the Learn deck teaches toward them, beginners learn first,
// stories show words-to-go, placement marks lower levels known, Settings switch restores the old behaviour
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
function boot(state){const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify(state));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>false,ttsReady:()=>true,startListen(){},stopListen(){},speak(){},speakAs(){},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){}}}});
  const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));return{w,d,errs}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};
(async()=>{
  // ---- a brand-new learner at HSK 1
  let {w,d,errs}=boot({v:1,t:1,cards:{},words:{},set:{lv:[1],hskv:"3",per:10,tour:true}});
  const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
  const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
  await wait(100);w.location.hash='#read';await wait(80);
  console.log('known:',w.knownCount(),'| gateMax:',w.gateMax(),'| gated new:',w.gatedNew({}).length,'| waiting:',w.gateWaiting({}));
  const stage=txt('#stage');console.log('read deck:',stage.slice(0,120));
  if(w.gatedNew({}).length){ // sentences with ≤1 unknown word on an empty account are legitimate (one-word sentences); the deck shows them
    console.log('note: some one-unknown sentences exist on an empty account');
  }else if(!/waiting for words/.test(stage)||!d.querySelector('#stage [data-gm="learn"]'))fail('empty account should be told to learn words first');
  // session order: New words before sentences for a beginner
  const steps=w.sessionSteps(w.dueSummary()).map(s=>s.k);console.log('session order:',steps.join(' > '));
  if(steps.includes('learn')&&steps.includes('sent')&&steps.indexOf('learn')>steps.indexOf('sent'))fail('beginner should learn words before reading');
  // the learn pool is ordered by unlock value: its first words must appear in some near-readable sentence
  const pool=w.learnPool().slice(0,6),sc=w.gateWordScores();console.log('learn pool head:',pool.join(' '),'| scores:',pool.map(h=>(sc[h]||0).toFixed(2)).join(' '));
  if(!pool.length||!(sc[pool[0]]>0)||sc[pool[0]]<sc[pool[5]])fail('learn pool should be sorted by unlock score');
  // learn the four highest-value words → sentences unlock
  const before=w.gatedNew({}).length;w.location.hash='#words';await wait(50);
  w.buildLearn();for(let i=0;i<4;i++)w.learnRate(true);
  const after=w.gatedNew({}).length;console.log('gated new before/after learning 4 words:',before,after,'| known now:',w.knownCount());
  if(after<=before)fail('learning words should unlock sentences');
  w.build();if(!w.counts().nw)fail('Read deck should now have new sentences');
  // each served new sentence respects the gate
  w.location.hash='#read';await wait(60);const un=w.unknownIn(w.curCard());console.log('current sentence unknowns:',un.length,un.join(' '));if(un.length>w.gateMax())fail('served sentence exceeds the gate');
  // stories: locked ones carry a words-to-go label and sort after unlocked ones
  click('[data-rm="story"]');await wait(40);const rows=[...d.querySelectorAll('#rStory .sc')];console.log('stories:',rows.length,'| locked:',d.querySelectorAll('#rStory .sc.locked').length,'| first r:',rows[0]&&rows[0].querySelector('.r').textContent);
  if(!rows.length||!d.querySelector('#rStory .sc.locked .r')||!/to go/.test(d.querySelector('#rStory .sc.locked .r').textContent))fail('locked stories should show words to go');
  // ---- switch the gate off: old behaviour (file order, no waiting)
  w.location.hash='#read';await wait(40);w.location.hash='#settings';await wait(40);if(!d.querySelector('[data-gate]'))w.renderModes();click('[data-gate="false"]');await wait(30);
  console.log('gate off → gated new:',w.gatedNew({}).length,'waiting:',w.gateWaiting({}),'| setting:',JSON.parse(w.localStorage.getItem('hsk-reader-v1')).set.gate);
  if(w.gateWaiting({})!==0||JSON.parse(w.localStorage.getItem('hsk-reader-v1')).set.gate!==false)fail('gate off');
  if(errs.length)fail('page errors '+errs.join(';'));
  // ---- placement at HSK 3 marks HSK 1–2 words known (no review flood)
  ({w,d,errs}=boot({v:1,t:1,cards:{},words:{},set:{lv:[1],hskv:"3",per:10,tour:true}}));await wait(100);
  w.plApply(3,3);await wait(20);
  const st=JSON.parse(w.localStorage.getItem('hsk-reader-v1'));const kn=Object.values(st.words).filter(x=>x.last===1).length;console.log('after placement at 3: known words',kn,'| in review',Object.keys(st.wc).length,'| levels',st.set.lv);
  if(kn<100||Object.keys(st.wc).length>0)fail('placement should mark lower-level words known without adding reviews');
  if(errs.length)fail('page errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
