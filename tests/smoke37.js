// Phase 0 · Sounds (page 41): first-run choice, Today card and gate, phase session (hear & pick → tone pairs → say → sounds), vocabulary locked, skip/open
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1],hskv:"3",per:10,py:true}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},setLineDash(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(t){calls.push('speak:'+t)},speakAs(t){calls.push('as:'+t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){}}}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>{errs.push(e.message);console.log('ERR',e.error&&e.error.stack&&e.error.stack.split('\n').slice(0,3).join(' | '))});
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const state=()=>JSON.parse(w.localStorage.getItem('hsk-reader-v1'));
(async()=>{
  await wait(100);w.location.hash='';await wait(80);
  if(!d.querySelector('#tourSounds'))fail('first-run should offer Start with sounds');
  click('#tourSounds');await wait(60);
  console.log('phase:',state().ph.phase,'| card:',/Sounds first · day 1/.test(txt('#todayS')),'| blocks shown:',d.querySelectorAll('#todayS .blk').length);
  if(state().ph.phase!=='sounds'||!/Sounds first · day 1/.test(txt('#todayS'))||d.querySelectorAll('#todayS .blk').length)fail('sounds card should replace the block list');
  // vocabulary locked
  console.log('learn pool:',w.learnPool().length,'| gated new:',w.gatedNew({}).length);if(w.learnPool().length||w.gatedNew({}).length)fail('vocabulary must be locked in phase 0');
  w.location.hash='#read';await wait(60);console.log('read deck:',txt('#stage').slice(0,70));if(!/Sounds first/.test(txt('#stage')))fail('Read deck should explain the phase');w.location.hash='';await wait(60);
  // sound sets exist and are well-formed
  const sets=w.sndSets();console.log('sound sets:',sets.length,'| kinds:',[...new Set(sets.map(s=>s.kind))].slice(0,8).join(' '),'| sample:',sets.slice(0,3).map(s=>s.opts.map(o=>o[1]).join('~')).join(' '));
  if(sets.length<30)fail('too few sound sets');
  const tn=py=>{const m=[...py.normalize('NFD')].map(c=>({'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4})[c]).filter(Boolean);return m.length?m[0]:5};let bad=0;sets.forEach(s=>{const [a,b]=s.opts;if(tn(a[1])!==tn(b[1]))bad++});if(bad)fail('sound pairs must share a tone');
  // the phase session
  const steps=w.sessionSteps(w.dueSummary());console.log('steps:',steps.map(s=>s.k+'('+s.n+')').join(' > '));
  if(steps.map(s=>s.k).join()!=='lesson,tones,tpair,tsay,snd,sndsay')fail('phase session order');
  click('#startSess');await wait(400);console.log('step 0:',txt('#sessbar').slice(0,40),'|',txt('#rPractice .meta').slice(0,40));
  if(!/Lesson 1/.test(txt('#sessbar')))fail('the session should open with lesson 1');
  while(d.querySelector('#lsNext')){click('#lsNext');await wait(5)}click('#lsCheck');await wait(350);
  for(let i=0;i<10&&d.querySelector('[data-tdo]');i++){const it=w.tdCurItem();click(`[data-tdo="${it.ti}"]`);await wait(5);click('#tdNext');await wait(5)}
  await wait(1100);console.log('step 1:',txt('#sessbar').slice(0,40),'|',txt('#rPractice .meta').slice(0,50),'| lessons:',state().ph.lessons);
  if(!/of 20/.test(txt('#rPractice .meta'))||state().ph.lessons!==1)fail('hear & pick should have 20 items in phase 0 after the lesson');
  for(let i=0;i<20&&d.querySelector('[data-tdo]');i++){const it=w.tdCurItem();click(`[data-tdo="${it.ti}"]`);await wait(5);click('#tdNext');await wait(5)}
  await wait(1100);console.log('step 2:',txt('#sessbar').slice(0,40),'|',txt('#rPractice .meta').slice(0,50));
  if(!/Tone pairs/.test(txt('#sessbar')))fail('tone pairs should follow');
  for(let i=0;i<10&&d.querySelector('[data-tpo]');i++){const it=w.tpCur();click(`[data-tpo="${it.ans}"]`);await wait(5);if(d.querySelector('#tpNext'))click('#tpNext');await wait(5)}
  await wait(1100);console.log('step 3:',txt('#sessbar').slice(0,40));
  if(!/Say and check/.test(txt('#sessbar')))fail('say step should follow');
  click('#sessSkip');await wait(300);console.log('step 4:',txt('#sessbar').slice(0,40),'|',txt('#rPractice .meta').slice(0,50));
  if(!/Which sound did you hear/.test(txt('#rPractice .meta')))fail('sounds drill should start');
  for(let i=0;i<10&&d.querySelector('[data-tdo]');i++){const it=w.tdCurItem();click(`[data-tdo="${it.ti}"]`);await wait(5);click('#tdNext');await wait(5)}
  await wait(1100);console.log('step 5:',txt('#sessbar').slice(0,40));if(!/Say the sounds/.test(txt('#sessbar')))fail('say-sounds step should follow');click('#sessSkip');await wait(1100);console.log('after:',txt('#sessbar')||'(bar hidden)','| sessions:',state().ph.sess,'| heard logged:',state().ph.h.length,'| wk snd:',JSON.stringify(Object.values(state().wk).reduce((a,o)=>{Object.entries(o).forEach(([k,v])=>{if(k.startsWith('snd'))a[k]=(a[k]||0)+v});return a},{})));
  if(state().ph.sess!==1||state().ph.h.length!==30)fail('session count and hear log (10 lesson + 20 round)');
  // gate: fill the log with right answers → passes; a weak tone keeps it closed
  const P=state().ph;{const st=w.phStats();console.log('gate before:',st.pass,Math.round(100*(st.acc||0))+'%')}
  for(let i=0;i<100;i++)w.phLogHear(1+(i%4),1+(i%4));for(let i=0;i<60;i++)w.phLogSnd('ini:s|sh',true);w.phS().lessons=6;w.save();let st=w.phStats();console.log('gate after 100 right:',st.pass);if(!st.pass)fail('gate should pass');
  for(let i=0;i<30;i++)w.phLogHear(3,2);w.save();st=w.phStats();console.log('after 30 tone-3 misses:',st.pass,'tone 3:',Math.round(100*st.tones[2].pct)+'%');if(st.pass)fail('a weak tone should keep the gate closed');
  w.location.hash='';await wait(60);click('#phSkip');await wait(60);console.log('after skip:',state().ph.phase,state().ph.skipped,'| learn pool:',w.learnPool().length);
  if(state().ph.phase!=='words'||!state().ph.skipped||!w.learnPool().length)fail('skip should open the words');
  if(errs.length)fail('page errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
