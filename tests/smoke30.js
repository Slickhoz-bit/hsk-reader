// Words › Learn: new vocabulary a few a day in level order → reveal → Got it / Already know it → quick check every four → review decks; Today step; setting
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{newWords:8,lv:[1,2],hskv:"3",per:10,tour:true,py:true}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(t){calls.push('speak:'+t)},speakAs(t){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){}}}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};const state=()=>JSON.parse(w.localStorage.getItem('hsk-reader-v1'));
(async()=>{
  await wait(100);
  // Today lists the step; Progress has the setting
  w.location.hash='#today';await wait(60);const rows=[...d.querySelectorAll('.drow')].map(r=>r.textContent.replace(/\s+/g,' ').trim());console.log('today rows:',rows.slice(0,3).join(' | '));
  if(!rows.some(r=>/^New words/.test(r)))fail('Today should list New words');
  w.location.hash='#progress';await wait(40);console.log('setting:',[...d.querySelectorAll('#nwSeg .chip')].map(c=>c.textContent+(c.classList.contains('on')?'*':'')).join(' '));if(!/8\*/.test([...d.querySelectorAll('#nwSeg .chip')].map(c=>c.textContent+(c.classList.contains('on')?'*':'')).join(' ')))fail('default 8');
  // Words › Learn
  w.location.hash='#words';await wait(40);click('[data-ws="learn"]');await wait(30);
  console.log('chips:',[...d.querySelectorAll('#wModes .chip')].map(c=>c.textContent).join(' / '));
  console.log('card:',txt('#wLearn .meta'),'|',txt('#wLearn .big'),'| revealed:',!!d.querySelector('#wLearn .py'));
  if(!/New word 1 of 8/.test(txt('#wLearn .meta'))||d.querySelector('#wLearn .py'))fail('first card should be hidden');
  const first=txt('#wLearn .big');const lv1=w.wordLv?null:null;
  click('#lnShow');await wait(10);console.log('revealed:',txt('#wLearn .py'),'|',txt('#wLearn .en').slice(0,30),'| example:',txt('#wLearn .ex').slice(0,20),'| spoke:',calls.filter(c=>c.startsWith('speak:')).length);
  if(!d.querySelector('#wLearn .py')||!d.querySelector('[data-ln-rate="0"]'))fail('reveal');
  click('[data-ln-rate="0"]');await wait(10);let st=state();console.log('got it →',first,'wc due today:',st.wc[first]&&st.wc[first].due===st.learn.day,'| words:',JSON.stringify(st.words[first]),'| learn.n',st.learn.n);
  if(!st.wc[first]||st.wc[first].due!==st.learn.day||!st.words[first]||st.learn.n!==1)fail('got it should schedule today');
  const second=txt('#wLearn .big');click('#lnShow');await wait(5);click('[data-ln-rate="1"]');await wait(10);st=state();console.log('already know →',second,'ivl',st.wc[second].ivl,'k',st.words[second].k);if(!(st.wc[second].ivl>=3))fail('already-know interval');
  // skip one, then two more → quick check after four learned
  click('#lnShow');await wait(5);const skipped=txt('#wLearn .big');click('#lnSkip');await wait(10);if(txt('#wLearn .big')===skipped)fail('skip should move on');st=state();if(!st.learn.skip.includes(skipped))fail('skip remembered');
  const third=txt('#wLearn .big');click('#lnShow');await wait(5);click('[data-ln-rate="0"]');await wait(10);const fourth=txt('#wLearn .big');click('#lnShow');await wait(5);click('[data-ln-rate="0"]');await wait(10);
  console.log('after four:',txt('#wLearn .meta'),'| options:',[...d.querySelectorAll('#wLearn .opt')].map(o=>o.textContent.trim()).join(' / '));
  if(!/Quick check/.test(txt('#wLearn .meta'))||d.querySelectorAll('#wLearn .opt').length!==4)fail('quick check after four');
  // answer: pick a wrong option deliberately for the first item, right for the rest
  for(let i=0;i<4;i++){const meaning=txt('#wLearn .en');const opts=[...d.querySelectorAll('#wLearn .opt')];const right=opts.find(o=>{const h=o.querySelector('span').textContent;return w.wordCard?true:true});
    // find the right option via the meaning text
    const idx=opts.findIndex(o=>{const h=o.querySelector('span').textContent;return (JSON.stringify(st.wc).includes(h)||true)&&w.eval?false:false});
    const pick=i===0?opts.find(o=>o.querySelector('span').textContent!==first&&o.querySelector('span').textContent!==second&&o.querySelector('span').textContent!==third&&o.querySelector('span').textContent!==fourth)||opts[0]:null;
    if(i===0){click(pick);await wait(5);console.log('check 1:',txt('#wLearn .verdict'))}else{  // choose by trying the verdict colour: click the option whose hanzi the meaning belongs to
      const target=[first,second,third,fourth].find(h=>w.WORDS?w.WORDS[h].m===meaning:false);let el=opts.find(o=>o.querySelector('span').textContent===target);if(!el)el=opts[0];click(el);await wait(5)}
    click('#lnCheckNext');await wait(10)}
  st=state();console.log('after check: learn.n',st.learn.n,'| meta:',txt('#wLearn .meta').slice(0,30),'| wk learn:',JSON.stringify(Object.values(st.wk||{}).map(o=>o['learn:n'])));
  if(st.learn.n!==4)fail('four learned');
  // finish the day's budget: 4 more → done card
  for(let k=0;k<4;k++){click('#lnShow');await wait(5);click('[data-ln-rate="0"]');await wait(10)}
  for(let i=0;i<4&&d.querySelector('#wLearn .opt');i++){click(d.querySelector('#wLearn .opt'));await wait(5);click('#lnCheckNext');await wait(10)}
  console.log('done:',txt('#wLearn .card.done').slice(0,80),'| more button:',!!d.querySelector('#lnMore'));if(!/8 new words today/.test(txt('#wLearn .card.done'))||!d.querySelector('#lnMore'))fail('done card');
  click('#lnMore');await wait(10);console.log('more:',txt('#wLearn .meta'));if(!/New word 9 of 12/.test(txt('#wLearn .meta')))fail('learn more');
  // the Read deck now has the new words due today
  click('[data-ws="read"]');await wait(20);console.log('read deck:',txt('#rWords .meta'));if(!/Due/.test(txt('#rWords .meta')))fail('read deck should have them');
  // level order: everything introduced was level 1 (the lowest selected)
  console.log('card lv:',txt('#rWords .lv'));if(!/L1$/.test(txt('#rWords .lv')))fail('level order');
  // setting off → Today hides the step
  w.location.hash='#progress';await wait(30);click('[data-nw="0"]');await wait(10);w.location.hash='#today';await wait(60);if([...d.querySelectorAll('.drow')].some(r=>/^New words/.test(r.textContent.trim())))fail('off should hide the step');
  if(errs.length)fail('page errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
