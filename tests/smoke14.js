// Review fixes: safe restore, abandoned recordings, watchdog, shuffled options, pageReady order, discard button
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('start')},stopListen(){calls.push('stop')},speak(){},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},
    pageReady(){calls.push('ready:'+(w.document.querySelector('#stage .zh')?'built':'empty'))},checkUpdates(){},versionInfo:()=>'{"app":"2.1","page":6,"usingDownloaded":true}',restart(){},openUrl(){},persist(){},loadPersisted:()=>'',exportBackup(){},importBackup(){},discardPage(){calls.push('discard')},pageFailed(m){calls.push('failed:'+m)}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
(async()=>{
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  // pageReady must be called after the page is built
  console.log('pageReady order:',calls.filter(c=>c.startsWith('ready')).join(','));if(!calls.includes('ready:built'))fail('pageReady before build');
  // 1. nav away mid-recording drops the recording
  w.location.hash='#read';await wait(50);click('#mic');w.location.hash='#listen';await wait(50);
  ev('final','我');ev('end','');await wait(4500);
  click('#bk');const st=JSON.parse(d.getElementById('bkTxt').value);console.log('cards after abandoned recording:',Object.keys(st.cards).length,'| pr.words:',Object.keys(st.pr.words).length);
  if(Object.keys(st.cards).length||Object.keys(st.pr.words).length)fail('abandoned recording was graded');
  w.location.hash='#read';await wait(50);console.log('mic label after return:',txt('#mic'));if(txt('#mic')!=='Read aloud')fail('mic stuck');
  // 2. bad restore keeps current progress
  w.location.hash='#progress';await wait(50);click('#rsT');d.getElementById('bkTxt').value='{"cards":{},"words":null,"set":{"lv":3}}';click('#bkGo');await wait(50);
  console.log('bad text restore:',txt('#bkMsg').slice(0,60),'| ls key ok:',!!w.localStorage.getItem('hsk-reader-v1'));
  ev('restore','{"nope":1}');console.log('bad file restore:',txt('#fileBkMsg').slice(0,40));
  ev('restore','{"cards":{"s0":{"due":"x"},"s1":{"ivl":1,"ease":2.5,"reps":1,"lapses":0,"due":20790}},"words":{"我":{"s":1,"k":1,"l":0,"last":1}},"wc":{"我":null},"set":{"lv":[1,2,"x"],"per":99}}');
  console.log('partial file restore:',txt('#fileBkMsg').slice(0,40));
  click('#bk');const st2=JSON.parse(d.getElementById('bkTxt').value);console.log('restored shape: cards',Object.keys(st2.cards).join(','),'| lv',JSON.stringify(st2.set.lv),'| per',st2.set.per,'| wc',JSON.stringify(st2.wc));
  if(st2.cards.s0||st2.set.lv.length!==2||st2.set.per!==10)fail('validation did not normalise');
  // 3. discard downloaded page button
  w.location.hash='#progress';await wait(50);console.log('discard button visible:',!d.getElementById('updDiscard').hidden);click('#updDiscard');click('#updDiscard');console.log('discard called:',calls.includes('discard'));
  // 4. shuffled options: open the same story twice, compare option order
  w.location.hash='#read';await wait(50);click('[data-rm="story"]');const sid=d.querySelector('[data-story]').dataset.story;
  const order=()=>[...d.querySelectorAll('[data-q="0"]')].map(b=>b.dataset.qo).join('');
  const seen=new Set();for(let i=0;i<6;i++){click(`[data-story="${sid}"]`);seen.add(order());click('#sBack')}
  console.log('option orders seen for q1:',[...seen].join(' '));if(seen.size<2)fail('options not shuffled');
  // answer the correct one via original index: find the story's answer
  click(`[data-story="${sid}"]`);const btn=[...d.querySelectorAll('[data-q="0"]')].find(b=>b.dataset.qo==='0');click(btn);console.log('answer marked:',[...d.querySelectorAll('[data-q="0"]')].map(b=>b.className.replace('opt','').trim()||'-').join(','));
  // 5. sylSplit: 可能 -> kě néng
  w.location.hash='';await wait(30);
  console.log('errors:',JSON.stringify(errs));process.exit(errs.length?1:process.exitCode||0);
})().catch(e=>{console.log('EXC',e);process.exit(1)});
