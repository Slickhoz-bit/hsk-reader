const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const spoken=[];let listenCalls=0;
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.HSK_KNOWN=5000;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){listenCalls++},stopListen(){setTimeout(()=>w.__nativeEvent('end',''),10)},speak(t){spoken.push(t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},
    pageReady(){},checkUpdates(){},versionInfo:()=>'{"app":"1.8","page":3}',restart(){},openUrl(){},persist(){},loadPersisted:()=>'',exportBackup(){},importBackup(){}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
(async()=>{
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  // ---- Today rows with DLPT target
  click('#tgtEdit');click('[data-fw="dlpt"]');
  const rows=[...d.querySelectorAll('#todayS .drow .dn')].map(x=>x.firstChild.textContent);
  console.log('rows:',rows.join(' | '));
  if(!rows.includes('DLPT listening passage'))fail('no DLPT rows');
  // ---- DLPT reading drill
  click('[data-go="#read"][data-gm="dlpt"]');await wait(80);
  console.log('read dlpt panel:',!d.getElementById('rDlpt').hidden,'|',txt('#rDlpt .cmph'));
  click('#rDlpt [data-dlv="1+"]');click('#rDlpt #dlStart');await wait(50);
  console.log('started:',txt('#rDlpt .meta'),'| passage sentences:',d.querySelectorAll('#rDlpt .sen').length,'| questions:',d.querySelectorAll('#rDlpt .q').length);
  if(d.querySelectorAll('#rDlpt .w').length)fail('lookups present in DLPT reading');
  // answer all with the correct option via internal story
  const qs=[...d.querySelectorAll('#rDlpt .q')].length;
  for(let i=0;i<qs;i++){click(`#rDlpt [data-dq="${i}"][data-dqo="0"]`)}
  click('#dlSubmit');await wait(50);
  console.log('result:',txt('#rDlpt .verdict'),'|',txt('#rDlpt .score'));
  console.log('readiness after another:',(click('#dlAgain'),txt('#rDlpt .meta')));
  click('#dlQuit');console.log('quit ->',txt('#rDlpt .cmph'),'| readiness rows:',d.querySelectorAll('#rDlpt .row').length);
  // ---- DLPT listening drill: play once only
  w.location.hash='#listen';await wait(50);click('[data-lmode="dlpt"]');await wait(30);
  click('#lDlpt #dlStart');await wait(30);
  click('#dlPlay');const playedOnce=spoken.length;click('#dlPlay');
  console.log('listen dlpt: play button disabled after one play:',d.getElementById('dlPlay').disabled,'| speaks:',playedOnce,spoken.length);
  click('#dlSubmit');await wait(30);console.log('listen result:',txt('#lDlpt .verdict'));
  click('#dlOpen');await wait(150);console.log('open in stories -> hash',w.location.hash,'| story open:',txt('#rStory h3'));
  // ---- OPI
  w.location.hash='#speak';await wait(60);click('[data-saysub="opi"]');
  console.log('opi panel:',txt('#rPractice .cmph'));
  click('[data-olv="2"]');click('#opStart');console.log('prompt:',txt('#rPractice .lv'),'|',txt('#rPractice .zh').slice(0,20));
  click('#opSpeak');await wait(30);console.log('speaking: listening calls',listenCalls,'| timer:',txt('#opTime'));
  ev('final','我觉得在家工作比较好，因为不用坐车，而且时间很自由。但是有时候很难集中注意力，所以我先做重要的工作，然后休息。比如上个星期我在家写报告，最后按时完成了。');ev('end','');
  await wait(400);console.log('after first segment: listening calls',listenCalls,'| text len',txt('#rPractice .heard').length);
  ev('final','另外，公司的同事可以面对面交流，这一点在家没有。总之，我认为两种方式各有好处，应该根据工作的性质来选择。');ev('end','');
  await wait(100);click('#opStop');await wait(100);
  console.log('opi done:',txt('#rPractice .verdict'),'|',txt('#rPractice .score'));
  console.log('tips:',[...d.querySelectorAll('#rPractice .tips li')].map(l=>l.textContent.slice(0,40)).join(' / '));
  click('[data-rub="topic"]');console.log('rubric toggled:',d.querySelector('[data-rub="topic"]').classList.contains('on'));
  click('#opNext');console.log('next prompt phase ok:',!!d.getElementById('opSpeak'));
  // ---- tone drills: hear
  click('[data-saysub="tones"]');console.log('tones panel:',txt('#rPractice .cmph'));
  click('#tdHear');await wait(400);console.log('hear item:',txt('#rPractice .meta'),'| options:',d.querySelectorAll('[data-tdo]').length,'| spoken last:',spoken[spoken.length-1]);
  // pick a wrong one deliberately if possible
  const opts=[...d.querySelectorAll('[data-tdo]')];click(opts[0]);console.log('answered:',txt('#rPractice .verdict'));
  for(let i=0;i<10;i++){if(d.getElementById('tdNext'))click('#tdNext');const o=d.querySelector('[data-tdo]');if(o)click(o)}
  console.log('hear summary:',txt('#rPractice .verdict'),'| mixups shown:',!!d.querySelector('.weak'));
  // say
  click('#tdSay');console.log('say item:',txt('#rPractice .meta'));
  const targetChar=d.querySelector('#rPractice .big').textContent;
  click('#tdMic');ev('final',targetChar);ev('end','');await wait(50);console.log('say correct:',txt('#rPractice .verdict'));
  click('#tdNext');const t2=d.querySelector('#rPractice .big').textContent;
  click('#tdMic');ev('final','去');ev('end','');await wait(50);console.log('say wrong (去 vs '+t2+'):',txt('#rPractice .verdict'));
  // ---- placement
  w.location.hash='';await wait(50);click('#plStart');await wait(50);
  console.log('placement:',txt('#todayS .meta'));
  for(let k=0;k<20;k++){const o=d.querySelector('[data-plo]');if(!o)break;click(o);await wait(760)}
  console.log('placement done:',txt('#todayS .verdict'),'|',txt('#todayS .score'));
  click('#plDone');console.log('back to today:',txt('.tophero').slice(0,30));
  w.location.hash='#read';await wait(50);console.log('levels after placement:',[...d.querySelectorAll('#lvChips [data-lv].on')].map(x=>x.dataset.lv).join(','));
  // ---- leeches: inject via text backup
  w.location.hash='#progress';await wait(50);click('#bk');const st=JSON.parse(d.getElementById('bkTxt').value);
  const t=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
  st.cards.s0={ivl:0,ease:1.3,reps:0,lapses:9,due:t};st.wc['我']={ivl:0,ease:1.3,reps:0,lapses:8,due:t};st.set.lv=[1];
  click('#rsT');d.getElementById('bkTxt').value=JSON.stringify(st);click('#bkGo');await wait(50);
  console.log('restore:',txt('#bkMsg'),'| leech box:',txt('#leechBox').slice(0,60),'| items:',d.querySelectorAll('[data-relearn]').length);
  w.location.hash='#read';await wait(50);const first=txt('#stage .zh');console.log('first read card (s0 is 我是学生):',first);
  w.location.hash='#progress';await wait(50);click('#relearnAll');console.log('after relearn:',d.querySelectorAll('[data-relearn]').length);
  w.location.hash='#read';await wait(50);console.log('first read card after relearn:',txt('#stage .zh'));
  w.location.hash='';await wait(50);console.log('today rows:',[...d.querySelectorAll('#todayS .drow .dn')].map(x=>x.firstChild.textContent).join(' | '));
  console.log('errors:',JSON.stringify(errs));
  process.exit(errs.length?1:0);
})().catch(e=>{console.log('EXC',e);process.exit(1)});
