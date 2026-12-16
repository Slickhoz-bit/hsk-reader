// Live target tracking while speaking: OPI prompt phrases + linking words tick as partials arrive (with timed nudges); role-play turn function ticks live
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1,2],hskv:"3",per:10,tour:true,py:true,ws:"say",saysub:"opi",auto:false,target:{fw:"opi",listen:"2",read:"2",speak:"1"}}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){calls.push('stop')},speak(t){calls.push('speak:'+t)},speakAs(t){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){}}}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const lastSpeak=()=>calls.filter(c=>c.startsWith('speak:')).pop();
async function partnerDone(){const sp=lastSpeak();calls.length=0;if(sp)calls.push(sp);ev('tts','speaking');await wait(20);ev('tts','idle');await wait(30);if(!calls.includes('listen'))await wait(800)}
(async()=>{
  await wait(100);w.location.hash='#speak';await wait(80);click('[data-saysub="opi"]');await wait(40);
  // ---- helpMatch semantics
  const hm=w.helpMatch;console.log('helpMatch:',hm("我叫…","我叫王明"),hm("我是…人","我是美国人"),hm("我是学生 / 我在…工作","我在北京工作"),hm("我家有…口人","我家有三口人"),hm("我是…人","我是学生"));
  if(!(hm("我叫…","我叫王明")&&hm("我是…人","我是美国人")&&hm("我是学生 / 我在…工作","我在北京工作")&&!hm("我是…人","我是学生")))fail('helpMatch');
  // ---- OPI prompt a1 (0+): start speaking, partials tick the phrases and the linking words
  click('[data-olv="0+"]');await wait(20);click('#opStart');await wait(30);
  console.log('prompt:',txt('#rPractice .en').slice(0,50));
  click('#opSpeak');await wait(40);console.log('speaking, live box:',txt('#opLiveBox').slice(0,80));
  const chips=[...d.querySelectorAll('#opLiveBox .wd')].map(c=>c.textContent);const nH=chips.length;
  if(!d.querySelector('#opLiveBox')||!(new RegExp('0 of '+nH+' phrases')).test(txt('#opLiveBox')))fail('live box missing at start');
  const say=chips[0].split(/\s*\/\s*/)[0].split('…').join('热');   // fill the blank of the first phrase
  ev('partial',say);await wait(10);console.log('after partial',say,'→',txt('#opLiveBox').slice(0,90));
  if(!/✓ /.test(txt('#opLiveBox'))||!(new RegExp('1 of '+nH+' phrases')).test(txt('#opLiveBox')))fail('phrase should tick on a partial');
  calls.length=0;ev('final',say+'。');ev('end','');for(let k=0;k<40&&!calls.includes('listen');k++)await wait(100);  // the recorder restarts itself in the speak phase
  if(!calls.includes('listen'))fail('recorder did not restart after a segment');
  ev('partial','因为我喜欢中文所以我学汉语');await wait(10);console.log('linking:',txt('#opLiveBox').slice(-120));
  if(!(new RegExp('[1-9] of '+nH+' phrases')).test(txt('#opLiveBox'))||!/linking: 因为、所以/.test(txt('#opLiveBox')))fail('final + partial should accumulate; linking words listed');
  // a nudge appears from the timer once >50% of the time has gone with few characters: shift the clock
  const realNow=w.Date.now;const shift=Math.round(0.55*45*1000);w.Date.now=()=>realNow()+shift;
  calls.length=0;ev('final','');ev('end','');for(let k=0;k<40&&!calls.includes('listen');k++)await wait(100);await wait(600);console.log('nudge:',txt('#rPractice .nudge')||'(none)');if(!/Link an idea|Keep talking/.test(txt('#rPractice .nudge')))fail('timed nudge');
  w.Date.now=realNow;
  click('#opStop');await wait(30);ev('end','');await wait(100);console.log('after stop:',txt('#rPractice .verdict').slice(0,40),'| buttons:',[...d.querySelectorAll('#rPractice .tools button')].map(b=>b.id).join(','));click('#opBack');await wait(40);if(!d.querySelector('[data-rp="r1"]'))fail('All prompts should return to the list');
  // ---- role-play r1: the turn function ticks live when an expected keyword is heard
  click('[data-rp="r1"]');await wait(50);await partnerDone();
  console.log('turn line:',txt('#rpLive'));if(/✓/.test(txt('#rpLive')))fail('should not be ticked before speaking');
  ev('partial','我要一杯');await wait(10);console.log('after partial:',txt('#rpLive'));if(!/✓ order a drink · 要、杯/.test(txt('#rpLive')))fail('role-play function should tick on a partial');
  ev('final','我要一杯咖啡');ev('end','');await wait(40);console.log('after final:',txt('#rpLive'),'|',txt('#rPractice .heard').slice(0,20));
  if(!/✓ order a drink/.test(txt('#rpLive')))fail('tick should persist after the final');
  if(errs.length)fail('page errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
