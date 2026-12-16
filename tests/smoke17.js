// OPI role-plays: list, partner speech via tts events, recognizer replies, alt line on keywords, skip, summary and history
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.HTMLCanvasElement.prototype.getContext=()=>null;
  w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1,2],hskv:"3",per:10,tour:true,ws:"say",saysub:"opi",auto:true,target:{fw:"opi",listen:"2",read:"2",speak:"1"}}}));
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){calls.push('stop')},speak(t){calls.push('speak:'+t)},stopSpeak(){calls.push('stopSpeak')},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},
    pageReady(){},checkUpdates(){},versionInfo:()=>'{"app":"2.1","page":9,"usingDownloaded":true}',restart(){},openUrl(){},persist(){},loadPersisted:()=>'',exportBackup(){},importBackup(){},discardPage(){},pageFailed(){},voices:()=>'[]',setVoice(){}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{const x=typeof el==='string'?d.querySelector(el):el;if(!x)throw new Error('missing '+el);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ev=(n,v)=>w.__nativeEvent(n,v);const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const lastSpeak=()=>calls.filter(c=>c.startsWith('speak:')).slice(-1)[0];
async function partnerDone(){const sp=lastSpeak();calls.length=0;calls.push(sp);ev('tts','speaking');await wait(20);ev('tts','idle');await wait(30);if(!calls.includes('listen'))await wait(800)}
async function reply(text){if(!calls.includes('listen'))fail('recognizer not started for the reply');ev('final',text);ev('end','');await wait(40);click('#rpNext');await wait(40)}
(async()=>{
  await wait(100);w.location.hash='#speak/opi';await wait(100);
  console.log('role-play list:',[...d.querySelectorAll('[data-rp]')].map(b=>b.dataset.rp).join(','));if(!d.querySelector('[data-rp="r3"]'))fail('r3 not listed at ILR 1');
  click('[data-rp="r3"]');await wait(50);console.log('partner says:',lastSpeak(),'| phase text:',txt('#rPractice .card:last-child .hint').slice(0,30));if(lastSpeak()!=='speak:欢迎光临！几位？')fail('first line not spoken');
  await partnerDone();console.log('after tts idle: mic?',!!d.querySelector('#rpStop'),'| meta:',txt('#rPractice .meta'));if(!calls.includes('listen'))fail('mic not started after partner line');
  await reply('两位');console.log('turn 2:',lastSpeak(),'| transcript rows:',d.querySelectorAll('.rpl').length);if(!/你们想吃点儿什么/.test(lastSpeak()))fail('turn 2');
  await partnerDone();await reply('我们要一个鱼');await partnerDone();
  console.log('complication:',lastSpeak());
  // keyword 推荐 should trigger the extra partner line before the next scripted turn
  await reply('那你们有什么推荐的');console.log('alt line:',lastSpeak());if(!/牛肉面/.test(lastSpeak()))fail('alt line not spoken');
  await partnerDone();await wait(300);console.log('then:',lastSpeak());if(!/要喝什么/.test(lastSpeak()))fail('scripted turn after alt');
  await partnerDone();await reply('两杯茶');await partnerDone();
  // skip a turn
  click('#rpSkipY');await wait(40);console.log('after skip:',lastSpeak());await partnerDone();await reply('可以刷卡吗');
  await partnerDone();await wait(100);
  console.log('summary:',txt('#rPractice .verdict'),'|',[...d.querySelectorAll('#rPractice .score b')].map(b=>b.textContent).join(' / '));
  if(!/ILR/.test(txt('#rPractice .verdict')))fail('no summary');const sc=[...d.querySelectorAll('#rPractice .score b')].map(b=>b.textContent);if(sc[0]!=='5/6')fail('turns handled should be 5/6, got '+sc[0]);if(sc[1]!=='yes')fail('complication should count as handled');
  const miss=txt('#rPractice .tips');console.log('to work on:',miss.slice(0,80));if(!/comment on the food/.test(miss))fail('skipped turn not listed');
  w.location.hash='#progress';await wait(50);click('#bk');const st=JSON.parse(d.getElementById('bkTxt').value);const last=st.opi[st.opi.length-1];console.log('history:',JSON.stringify(last));if(!last||!last.rp||last.pid!=='r3')fail('history entry');
  // quit mid-way and skip-partner
  w.location.hash='#speak/opi';await wait(80);click('[data-rp="r4"]');await wait(30);click('#rpSkipP');await wait(30);console.log('skip partner → mic?',calls.includes('listen'));if(!calls.includes('listen'))fail('skip partner');
  click('#rpQuit');await wait(30);console.log('after quit: list back?',!!d.querySelector('[data-rp]'));if(!d.querySelector('[data-rp]'))fail('quit');
  // leaving the tab aborts a role-play
  click('[data-rp="r4"]');await wait(30);w.location.hash='#read';await wait(50);w.location.hash='#speak/opi';await wait(50);console.log('after nav: list back?',!!d.querySelector('[data-rp]'));if(!d.querySelector('[data-rp]'))fail('route abort');
  console.log('errors:',JSON.stringify(errs));if(errs.length)process.exitCode=1;
})();
