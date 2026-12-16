// Daily study in five blocks (page 38): words → sentences → speak → write → story; Today's list grouped the same way; the character deck joins the session
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},wc:{"我":{due:0,ivl:1,ease:2.5,reps:1,lapses:0,lk:0}},tn:{cards:{"是":{r:1,i:1,e:2.5,d:0,n:1,m:0}},nd:{day:0,n:0},set:{pool:1000,per:10},extra:0},set:{lv:[1],hskv:"3",per:10,tour:true,target:{fw:"hsk",listen:"2",read:"2",speak:"2"}}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(){},speakAs(){},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){}}}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};
(async()=>{
  await wait(100);w.location.hash='';await wait(80);
  const steps=w.sessionSteps(w.dueSummary());console.log('steps:',steps.map(s=>s.bi+':'+s.k+'('+s.n+')').join(' '));
  const ks=steps.map(s=>s.k);
  const order=['read','hear','learn','gram','sent','lis','tones','say','fix','cad','tchars','write','hand','story'];
  const idx=ks.map(k=>order.indexOf(k));if(idx.some((v,i)=>i&&v<idx[i-1]))fail('steps out of block order');
  if(!ks.includes('tchars'))fail('character-tone deck with a due card should be a step');
  if(ks.indexOf('read')>ks.indexOf('sent')||ks.indexOf('learn')>ks.indexOf('sent'))fail('words before sentences');
  if(ks.indexOf('sent')>ks.indexOf('tones'))fail('sentences before speaking');
  // Today: block headings, in order, with numbered badges
  const blocks=[...d.querySelectorAll('#todayS .blk')].map(b=>b.textContent.replace(/\s+/g,' ').trim());console.log('blocks:',blocks.join(' | '));
  if(blocks.length<3||!/^1 ?Words first/.test(blocks[0]))fail('Today should group decks under block headings');
  const rows=[...d.querySelectorAll('#todayS .drow:not(.dim)')].map(r=>r.querySelector('.dn').firstChild.textContent.trim());console.log('live rows:',rows.join(' / '));
  if(!rows.includes('Character tones'))fail('Character tones row');
  // start the session: first step is a words block, the bar names the block
  click('#startSess');await wait(120);console.log('bar:',txt('#sessbar'));
  if(!/Words first|Read & listen/.test(txt('#sessbar')))fail('session bar should name the block');
  // jump to the tchars step directly and let the round start
  for(let i=0;i<10&&!/Character tones/.test(txt('#sessbar'));i++){click('#sessSkip');await wait(60)}await wait(200);console.log('bar:',txt('#sessbar').slice(0,50),'| view:',txt('#rPractice .meta').slice(0,60));
  if(!/Which tone\?/.test(txt('#rPractice .meta')))fail('tchars step should start the character round');
  // quitting the character round inside a session moves the session on (here: to the end)
  click('#tfQuit');await wait(1600);console.log('after quit:',txt('#sessbar')||'(bar hidden)','| complete card:',/Session complete/.test(txt('#todayS')));
  if(d.querySelector('#sessbar:not([hidden])')&&/Character tones/.test(txt('#sessbar')))fail('quit SRS round should advance the session');
  w.stopSession();
  // the Fix chip on an error row passes the picked tone as pinyin
  w.tcLog('tap','时',2,3,'时间');w.save();w.location.hash='#speak';await wait(40);click('[data-saysub="map"]');await wait(40);
  const fx=d.querySelector('#rPractice .mlist [data-fxword="时间"]');console.log('fix chip got:',fx&&fx.dataset.fxgot);if(!fx||!/^sh/.test(fx.dataset.fxgot)||/tone/.test(fx.dataset.fxgot))fail('Fix chip fxgot should be pinyin');
  // after New words, sentences that unlock join the session even if none were eligible at the start
  {const steps=[{k:'learn',label:'New words',n:4,block:'Words first',bi:0},{k:'gram',label:'Grammar drill',n:5,block:'Read & listen',bi:1},{k:'tones',label:'Tones',n:10,block:'Speak',bi:2}];
   w.startSessionWith(steps);await wait(60);w.sessionAdvance();await wait(60);const ks=w.sessionStepKinds();console.log('after learn step:',ks.join(' > '));
   if(ks.indexOf('sent')<0||ks.indexOf('sent')<ks.indexOf('gram')||ks.indexOf('sent')>ks.indexOf('tones'))fail('sent should be spliced into block 2 after grammar');w.stopSession()}
  if(errs.length)fail('page errors '+errs.join(';'));
  // ---- nothing due at all: Today still offers the folded deck list
  {const dom2=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w2){w2.HSK_DOW=2;w2.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[],hskv:"3",per:10,tour:true,newWords:0}}));w2.scrollTo=()=>{};w2.requestAnimationFrame=f=>setTimeout(f,0);w2.Android={hasRecognizer:()=>false,ttsReady:()=>false,speak(){},stopSpeak(){},systemDark:()=>false,setDark(){}}}});
   const w2=dom2.window,d2=w2.document;await wait(120);w2.location.hash='';await wait(80);
   const fold=d2.querySelector('#todayS #deckFold');console.log('nothing due → fold row:',fold?fold.textContent.replace(/\s+/g,' ').trim().slice(0,60):'(none)');if(!fold)fail('fold row must exist when nothing is due');
   fold.dispatchEvent(new w2.MouseEvent('click',{bubbles:true}));await wait(40);console.log('unfolded rows:',d2.querySelectorAll('#todayS .drow.dim').length,'| headings:',d2.querySelectorAll('#todayS .blk').length);if(d2.querySelectorAll('#todayS .blk').length<5)fail('unfolded list should show all blocks')}
  console.log(process.exitCode?'FAILED':'all good');
})();
