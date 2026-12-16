const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];let darkSet=null;
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){},speak(t,r){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(t){},speechCheck(){},systemDark:()=>true,setDark(d){darkSet=d}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));const zh=el=>el.textContent.replace(/[^一-鿿]/g,'');
(async()=>{
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  console.log('theme (system=dark):',d.documentElement.dataset.theme,'| native told:',darkSet);
  // ---- story read aloud
  click('[data-rm="story"]');click('[data-story="t0"]');
  click('[data-sm="aloud"]');console.log('aloud: cur sentence:',zh(d.querySelector('.sen.cur')),'| controls:',txt('.sctl .meta'),'| mic:',txt('#smic'));
  click('#smic');console.log('listening, live:',txt('#rStory #live'));
  ev('final','我叫王小命');ev('end','');
  console.log('after s1:',txt('.sctl .sumline'),'| auto:',!!d.querySelector('.sctl .auto'),'| marks:',[...d.querySelectorAll('.sen.cur .w')].map(b=>b.textContent+':'+(b.className.match(/ok|part|miss/)||[''])[0]).join(' '));
  click('.sen.cur .w[data-i="2"]');console.log('sheet cmp rows:',d.querySelectorAll('.sheet .cmpr').length,'| auto cancelled:',!d.querySelector('.sctl .auto'));
  click('#sNext');console.log('moved to:',txt('.sctl .meta').slice(0,20),zh(d.querySelector('.sen.cur')));
  // finish remaining sentences quickly with perfect readings
  for(let k=0;k<6;k++){click('#smic');ev('final',zh(d.querySelector('.sen.cur')));ev('end','');click('#sNext')}
  console.log('finished:',txt('.sum .verdict'),'|',txt('.sum .score'),'| say chip:',(()=>{w.location.hash='#words';return 'deferred'})());
  // ---- story listen mode
  await wait(50);console.log('words modes:',txt('#wModes'));
  click('[data-ws="hear"]');console.log('lw card:',txt('#lWords .meta'),'| options:',d.querySelectorAll('#lWords .opt').length);
  click('#lwPlay');const opts=[...d.querySelectorAll('#lWords .opt')];click(opts[0]);console.log('lw answered:',txt('#lWords .verdict'),'|',txt('#lWords .auto'),'| reveal:',txt('#lWords .reveal'));
  click('#lwNext');console.log('lw after next:',txt('#lWords .meta')||txt('#lWords p'));
  // ---- practice SRS: words slipped in story should be due
  w.location.hash='#speak/drill';await wait(60);console.log('practice:',txt('#rPractice .big'),txt('#rPractice .meta'));
  click('#dFix');console.log('after fix:',txt('#rPractice .card p')||txt('#rPractice .big'));
  // ---- theme buttons
  w.location.hash='#progress';await wait(50);click('[data-theme-pick="light"]');console.log('theme light:',d.documentElement.dataset.theme,darkSet);click('[data-theme-pick="dark"]');console.log('theme dark:',d.documentElement.dataset.theme,darkSet);
  console.log('wstats:',txt('#wstats'));
  console.log('errors:',errs);
})();
