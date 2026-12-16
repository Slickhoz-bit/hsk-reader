// Speak › Tone map (page 33): per-character tone record, confusion matrix, error-prone characters, same-phonetic groups, story tone fill-in
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{"买":{due:1,n:2}},tc:{m:{say:{"1>1":3,"1>4":2}},c:{"妈":{n:2,m:2,s:0,p:{4:2},w:"妈妈",d:1}}},set:{lv:[1,2],hskv:"3",per:10,tour:true,py:true,ws:"say",saysub:"map"}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(t){calls.push('speak:'+t)},speakAs(t,r,p,v){calls.push('as:'+t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){}}}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const state=()=>JSON.parse(w.localStorage.getItem('hsk-reader-v1'));
(async()=>{
  await wait(100);w.location.hash='#speak';await wait(80);
  const subs=[...d.querySelectorAll('[data-saysub]')].map(b=>b.textContent.trim());console.log('sub-tabs:',subs.join(' / '));
  if(!subs.includes('Tone map'))fail('Tone map sub-tab missing');
  // state kept through validState
  const st0=state();console.log('tc kept:',JSON.stringify(st0.tc).slice(0,120));
  if(!st0.tc||!st0.tc.c['妈']||st0.tc.c['妈'].m!==2)fail('S.tc must survive load');
  // cards present
  const heads=[...d.querySelectorAll('#rPractice .cmph')].map(x=>x.textContent.trim());console.log('cards:',heads.join(' | '));
  ['Tone confusion','Error-prone characters','Same phonetic','Story tone fill-in'].forEach(h=>{if(!heads.some(x=>x.startsWith(h)))fail('card missing: '+h)});
  if(!/妈/.test(txt('#rPractice .mlist')))fail('error-prone list should show 妈');
  // matrix: Said mode shows the seeded counts
  click('[data-tcmode="say"]');await wait(20);
  const cells=[...d.querySelectorAll('.tcc')];console.log('matrix cells:',cells.length,'| 1>1:',txt('[data-tcell="1>1"]'),'1>4:',txt('[data-tcell="1>4"]'));
  if(cells.length!==25||txt('[data-tcell="1>1"]')!=='3'||txt('[data-tcell="1>4"]')!=='2')fail('matrix counts');
  if(!/60% on the diagonal/.test(txt('#rPractice .card .hint')))fail('diagonal share');
  // helpers
  console.log('tcNorm:',['3h','0a','0b','2','5',0,'x'].map(x=>w.tcNorm(x)).join(','));
  if(w.tcNorm('3h')!==3||w.tcNorm('0a')!==5||w.tcNorm('x')!==0)fail('tcNorm');
  const groups=w.phonGroups();console.log('phonetic groups:',groups.length,'| sample:',groups.slice(0,3).map(g=>g.ph+':'+g.chars.join('')).join(' '));
  if(groups.length<40)fail('too few phonetic groups');
  let badG=0;groups.forEach(g=>{if(g.chars.length<3||g.chars.some(c=>!w.charTone(c)))badG++;if(new Set(g.chars.map(c=>w.charTone(c))).size<2)badG++});console.log('groups without a tone contrast or reading:',badG);if(badG)fail('phonetic groups');
  // ---- tap a matrix cell → pair drill (hear, since TTS is available)
  click('[data-tcell="1>4"]');await wait(350);
  console.log('pair drill head:',txt('#rPractice .meta'),'| spoke:',calls.length);
  if(!/Which tone\? · 1 of 10 · tone 1 \/ 4/.test(txt('#rPractice .meta'))||calls.length)fail('a Said cell drills by typing the tone, silently');
  if(d.querySelectorAll('[data-tft]').length!==5)fail('five tone buttons');
  click('[data-tft="1"]');await wait(20);console.log('verdict:',txt('#rPractice .verdict'));
  if(!d.querySelector('#rPractice .verdict'))fail('verdict after a pick');
  // stop via Done/Stop
  if(d.querySelector('#tfNext')){click('#tfNext');await wait(20)}
  click('#tfQuit');await wait(20);if(d.querySelector('#tfNext'))fail('Stop should leave the drill');
  // ---- story short round
  click('#tfStoryShort');await wait(50);
  const n=+((txt('#rPractice .meta').match(/of (\d+)/)||[])[1]||0);console.log('story items:',n,'| title:',txt('#rPractice .meta'));
  if(!n||!d.querySelector('.tfs .c.cur'))fail('story should start with a current character');
  const before=state();const tapBefore=Object.values(before.wk||{}).reduce((a,o)=>a+(o['tap:n']||0),0);
  let right=0,wrong=0;
  for(let i=0;i<n;i++){const exp=w.tfCur().exp;const pick=i%3===0?(exp%5)+1:exp;click(`[data-tft="${pick}"]`);await wait(5);if(/^Right/.test(txt('#rPractice .verdict')))right++;else wrong++;click('#tfNext');await wait(5)}
  console.log('story done:',txt('#rPractice .verdict'),'| right',right,'wrong',wrong,'| ok/miss spans:',d.querySelectorAll('.tfs .c.ok').length,d.querySelectorAll('.tfs .c.miss').length);
  if(!new RegExp(right+' of '+n).test(txt('#rPractice .verdict')))fail('story verdict');
  if(d.querySelectorAll('.tfs .c.miss').length!==wrong)fail('missed characters should be marked in the text');
  const after=state();const tapAfter=Object.values(after.wk||{}).reduce((a,o)=>a+(o['tap:n']||0),0);
  console.log('tap:n logged:',tapAfter-tapBefore,'| tc chars:',Object.keys(after.tc.c).length,'| tap matrix:',JSON.stringify(after.tc.m.tap).slice(0,80));
  if(tapAfter-tapBefore!==n)fail('every story answer should log tap:n');
  if(!after.tc.m.tap||Object.keys(after.tc.c).length<3)fail('story answers should feed S.tc');
  if(wrong&&!d.querySelector('#tfRedo'))fail('redo button after misses');
  click('#tfClose');await wait(20);
  if(wrong&&!/Error-prone/.test(txt('#rPractice')))fail('error list present');
  // ---- phonetic group round
  click('[data-tfgrp="青"]');await wait(20);const gn=+((txt('#rPractice .meta').match(/of (\d+)/)||[])[1]||0);console.log('group 青 items:',gn);
  if(gn<4)fail('青 group size');
  for(let i=0;i<gn;i++){click(`[data-tft="${w.tfCur().exp}"]`);await wait(5);click('#tfNext');await wait(5)}
  console.log('group done:',txt('#rPractice .verdict'),'| rows:',d.querySelectorAll('.tfg .mrow').length);
  if(!new RegExp(gn+' of '+gn).test(txt('#rPractice .verdict'))||d.querySelectorAll('.tfg .mrow').length!==gn)fail('group summary');
  click('#tfClose');await wait(20);
  // ---- error-prone drill (tap) and the "Known" matrix
  click('#tfErr');await wait(20);console.log('err drill:',txt('#rPractice .meta'));
  if(!/Which tone\?/.test(txt('#rPractice .meta')))fail('error drill should start');
  click('#tfQuit');await wait(20);
  calls.length=0;click('#tfErrHear');await wait(350);console.log('err hear drill:',txt('#rPractice .meta'),'| spoke:',calls.length,'| big:',txt('#rPractice .big'));
  if(!/Which tone did you hear/.test(txt('#rPractice .meta'))||!calls.length||txt('#rPractice .big')!=='?')fail('Hear variant should play and hide the character');
  click('#tfQuit');await wait(20);click('[data-tcmode="tap"]');await wait(20);
  if(!d.querySelector('.tcc:not(.nil)'))fail('Known matrix should have counts after the story');
  // ---- Tones › Hear & pick feeds per-character records too
  click('[data-saysub="tones"]');await wait(30);click('#tdHear');await wait(350);
  const nc=Object.keys(state().tc.c).length;click(d.querySelector('[data-tdo]'));await wait(20);
  console.log('tc chars after a Hear pick:',Object.keys(state().tc.c).length,'(was',nc+')','| hear matrix:',JSON.stringify(state().tc.m.hear));
  if(!state().tc.m.hear)fail('hear-and-pick should log into S.tc.m.hear');
  if(errs.length)fail('page errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
