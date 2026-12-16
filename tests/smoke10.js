const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];let persisted='';
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(){},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},
    pageReady(){},checkUpdates(){},versionInfo:()=>'{"app":"1.7","page":2}',restart(){},openUrl(){},persist(j){persisted=j;calls.push('persist')},loadPersisted:()=>'',exportBackup(j){calls.push('export:'+j.length)},importBackup(){calls.push('import')}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  console.log('nav:',txt('nav'),'| today visible:',!d.getElementById('todayS').hidden,'| hero:',txt('.tophero'));
  console.log('rows:',[...d.querySelectorAll('.drow')].map(b=>b.querySelector('.dn').firstChild.textContent+'='+txt.call(null,'.x')&&b.querySelector('.dc').textContent).join(','));
  click('#startSess');await wait(50);
  console.log('session bar:',txt('#sessbar'),'| hash:',w.location.hash,'| card:',txt('#stage .zh'));
  // clear the sentence deck quickly: 10 new sentences
  for(let i=0;i<12;i++){if(!d.querySelector('#mic'))break;click('#mic');ev('final',txt('#stage .zh').replace(/[^一-鿿]/g,''));ev('end','');click('#nextNow')}
  await wait(1200);
  console.log('after sentences -> bar:',txt('#sessbar'),'| hash:',w.location.hash);
  click('#sessSkip');await wait(100);console.log('skip -> bar:',txt('#sessbar'),'| hash:',w.location.hash);
  console.log('session ended (bar hidden):',d.getElementById('sessbar').hidden,'| complete card:',txt('#todayS .sum .verdict'));
  // target proficiency
  click('#tgtEdit');click('[data-fw="dlpt"]');console.log('target:',txt('.tline span'),'| levels:',txt('#lvChips'));
  click('[data-tl="listen"][data-tv="2+"]');console.log('target 2:',txt('.tline span'));click('[data-fw="opi"]');console.log('opi:',txt('.tline span'),'|',txt('.tcard .hint').slice(0,70));click('#tgtEdit');
  w.location.hash='#read';await wait(50);console.log('card tag:',txt('#stage .lv'));
  w.location.hash='';await wait(50);console.log('today after:',txt('.tophero'),'| goal chips:',txt('[data-goal].on'));
  click('[data-goal="60"]');console.log('goal 60:',txt('.rt'));
  // backup
  w.location.hash='#progress';await wait(50);console.log('file backup row visible:',!d.getElementById('fileBkRow').hidden);
  click('#bkFile');click('#rsFile');ev('backup','Backup saved.');console.log('msg:',txt('#fileBkMsg'));
  await wait(1700);console.log('persist called:',calls.includes('persist'),'| persisted bytes:',persisted.length);
  const snap=persisted;ev('restore','{"nope":1}');console.log('bad restore:',txt('#fileBkMsg'));ev('restore',snap);console.log('good restore:',txt('#fileBkMsg'));
  w.__flush();console.log('calls:',calls.filter((c,i,a)=>a.indexOf(c)===i).join(','));
  console.log('errors:',errs);
})();
