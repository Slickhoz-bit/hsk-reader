// Daily study in five blocks (page 38): words → sentences → speak → write → story; Today's list grouped the same way; the character deck joins the session
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},wc:{"我":{due:0,ivl:1,ease:2.5,reps:1,lapses:0,lk:0}},tn:{cards:{"是":{r:1,i:1,e:2.5,d:0,n:1,m:0}},nd:{day:0,n:0},set:{pool:1000,per:10},extra:0},set:{lv:[1],hskv:"3",per:10,tour:true,target:{fw:"hsk",listen:"2",read:"2",speak:"2"}}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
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
  const order=['read','hear','learn','sent','lis','gram','tones','say','fix','cad','tchars','write','hand','story'];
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
  w.stopSession();
  if(errs.length)fail('page errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
