// Speech coach: homophone grading + N-best near miss, chunker, Fix-it registry/loop (recognizer path), tone-pair ladder data, Today rows, restore
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.HTMLCanvasElement.prototype.getContext=()=>null;
  w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1,2],hskv:"3",per:10,tour:true,ws:"say",saysub:"drill",auto:false,target:{fw:"opi",listen:"2",read:"2",speak:"1+"}}}));
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){calls.push('stop')},speak(t){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},
    pageReady(){},checkUpdates(){},versionInfo:()=>'{"app":"2.2","page":11,"usingDownloaded":true}',restart(){},openUrl(){},persist(){},loadPersisted:()=>'',exportBackup(){},importBackup(){},discardPage(){},pageFailed(){},voices:()=>'[]',setVoice(){},recognitionSupport(){calls.push('support')},downloadModel(){calls.push('download')}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{const x=typeof el==='string'?d.querySelector(el):el;if(!x)throw new Error('missing '+el);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ev=(n,v)=>w.__nativeEvent(n,v);const fail=m=>{console.log('FAIL',m);process.exitCode=1};
(async()=>{
  await wait(100);
  // 1. read aloud: homophone passes, near miss from alternatives
  w.location.hash='#read';await wait(80);
  const zh=txt('#stage .zh').replace(/[，。！？、]/g,'');console.log('sentence:',zh);
  click('#mic');await wait(30);
  // build a homophone transcript: replace the first character with a different one of the same reading if we can find it in the page's PYMAP via the sheet... simpler: send the exact text but with 他→她 and 的→地 (CANON) and check full match
  const alt=zh.replace(/他/g,'她');
  ev('alts',JSON.stringify([{t:alt.slice(0,-1),c:0.8},{t:alt,c:0.5}]));ev('final',alt.slice(0,-1));ev('end','');await wait(60);
  console.log('summary:',txt('#stage .sum, #stage .verdict').slice(0,160),'|',txt('#stage .heard').slice(0,80));
  const sumTxt=d.querySelector('#stage').textContent;if(!/second guess was closer/.test(sumTxt))fail('near miss not reported');
  // 2. Fix it chip from a slip row
  const missW=[...d.querySelectorAll('#stage .w')].find(b=>/miss|part/.test(b.className));if(missW)click(missW);await wait(40);
  const chip=d.querySelector('#sheet [data-fxword]');console.log('fix chip:',chip&&(chip.dataset.fxword+' k'+chip.dataset.fxk+' '+chip.dataset.fxexp+'>'+chip.dataset.fxgot));if(!chip)fail('no Fix it chip in the sheet');
  click(chip);await wait(80);console.log('chip → ',w.location.hash,txt('#rPractice .meta'));if(!/Fix it/.test(txt('#rPractice .meta')))fail('chip did not open the loop');click('#fxNext');await wait(20);
  // 3. Say tab: Today rows and sub-modes
  w.location.hash='#today';await wait(80);if(d.querySelector('#deckFold')){console.log('folded:',txt('#deckFold'));click('#deckFold');await wait(20)}const rows=[...d.querySelectorAll('.drow')].map(r=>r.textContent.replace(/\s+/g,' ').trim());console.log('rows:',rows.filter(r=>/Fix it|Cadence/.test(r)).join(' | '));
  if(!rows.some(r=>r.startsWith('Cadence')))fail('no cadence row');
  w.location.hash='#speak';await wait(80);console.log('say subs:',[...d.querySelectorAll('[data-saysub]')].map(b=>b.textContent.trim()).join(' | '));
  // 4. Tones: pairs round (hear items)
  click('[data-saysub="tones"]');await wait(60);console.log('tones idle has pairs card:',/Tone pairs · tier 1/.test(txt('#rPractice')));
  click('#tpStart');await wait(80);console.log('pair item:',txt('#rPractice .meta'),'| options:',[...d.querySelectorAll('[data-tpo]')].map(b=>b.textContent.trim().split(' ')[0]).join(' / '));
  if(d.querySelectorAll('[data-tpo]').length!==4)fail('pair options');
  const right=[...d.querySelectorAll('[data-tpo]')].findIndex(b=>/1-[14]|4-[14]/.test(b.textContent)&&true);
  click(d.querySelectorAll('[data-tpo]')[0]);await wait(40);console.log('after pick:',txt('#rPractice .verdict'));if(!/Right|It was/.test(txt('#rPractice .verdict')))fail('pair verdict');
  click('#tpNext');await wait(40);
  // 5. Fix-it loop via the registry (recognizer path for a segmental type)
  w.location.hash='#progress';await wait(50);click('#bk');const st=JSON.parse(d.getElementById('bkTxt').value);
  st.fx={items:{"是:0":{h:"是",k:0,type:"retro",exp:"shì",got:"sì",step:0,due:0,n:1,pass:[]}},seen:{}};st.set.saysub="fix";
  click('#rsT');d.getElementById('bkTxt').value=JSON.stringify(st);click('#bkGo');await wait(80);
  w.location.hash='#speak/fix';await wait(80);console.log('fix list:',txt('#rPractice .dlist'));if(!d.querySelector('[data-fx="是:0"]'))fail('fix item not listed');
  click('[data-fx="是:0"]');await wait(60);console.log('step1:',txt('#rPractice .fxsteps'),'|',txt('#rPractice .cue b'));if(!/Hear/.test(txt('#rPractice .fxsteps span.now')))fail('step 1');
  click('#fxNext');await wait(40);console.log('step2 options:',[...d.querySelectorAll('[data-fxo]')].map(b=>b.textContent.trim()).join(' / '));if(d.querySelectorAll('[data-fxo]').length!==2)fail('pick options');
  for(let i=0;i<6;i++){click(d.querySelector('[data-fxo="0"]'));await wait(20);click('#fxPickNext');await wait(20)}
  console.log('step3:',txt('#rPractice .fxsteps span.now'),'| mic:',!!d.querySelector('#fxMic'));if(!/Say/.test(txt('#rPractice .fxsteps span.now')))fail('step 3');
  click('#fxMic');await wait(30);ev('final','是');ev('end','');await wait(60);console.log('say verdict:',txt('#rPractice .verdict'));if(!/Clean/.test(txt('#rPractice .verdict')))fail('say clean');
  click('#fxNext');await wait(40);console.log('step4:',txt('#rPractice .fxsteps span.now'),'|',txt('#rPractice .zh').slice(0,30));
  if(/Phrase/.test(txt('#rPractice .fxsteps span.now'))){click('#fxMic');await wait(30);ev('final',d.querySelector('#rPractice .zh').textContent.replace(/[，。！？]/g,''));ev('end','');await wait(60);console.log('phrase verdict:',txt('#rPractice .verdict'));click('#fxNext');await wait(40)}
  console.log('done:',txt('#rPractice .verdict'),txt('#rPractice .msg').slice(0,60));if(!/Scheduled/.test(txt('#rPractice .verdict')))fail('not scheduled');
  click('#fxDone');await wait(30);
  w.location.hash='#progress';await wait(50);click('#bk');const st2=JSON.parse(d.getElementById('bkTxt').value);console.log('registry:',JSON.stringify(st2.fx.items['是:0']),'seen:',Object.keys(st2.fx.seen));
  if(st2.fx.items['是:0'].step!==1||st2.fx.items['是:0'].due<=st2.fx.items['是:0'].pass[0])fail('schedule');
  // 6. speech pack row + support event
  click('#packCheck');await wait(20);ev('support',JSON.stringify({api:true,installed:["en-US","zh-CN"],pending:[],supported:["zh-CN"],online:[]}));await wait(20);console.log('pack:',txt('#packInfo'));if(!/installed/.test(txt('#packInfo')))fail('pack info');
  console.log('errors:',JSON.stringify(errs));if(errs.length)process.exitCode=1;
})();
