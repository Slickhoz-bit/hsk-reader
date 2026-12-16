// Upgrade path: state saved by page version 1 (no dl/opi/tones/place, old set without target/goal/saysub/hskv)
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const oldState={v:1,t:1795000000000,cards:{s0:{ivl:4,ease:2.65,reps:1,lapses:0,due:20780},s3:{ivl:1,ease:2.5,reps:1,lapses:0,due:20780}},nd:{day:20780,n:2},rv:{day:0,n:0},words:{"学生":{s:2,k:2,l:0,last:1},"喝":{s:1,k:0,l:1,last:0}},sp:{n:2,sum:150},lc:{s1:{ivl:1,ease:2.5,reps:1,lapses:0,due:20780}},lnd:{day:0,n:0},ls:{n:0,sum:0},wc:{"喝":{ivl:0,ease:2.5,reps:0,lapses:0,due:20780}},st:{t0:{n:1,day:20780,look:1,q:3,mode:"read",sp:null}},pr:{words:{"是":{m:1,ok:0,t:1,slip:{raw:"是",py:"shì",sub:"四",subPy:"sì",kind:"sound"}}},sounds:{"ini:s|sh":1}},set:{lv:[1,2],per:10,py:false,lm:"mc",rm:"sent",tr:false,auto:true}};
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.HSK_KNOWN=5000;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};
  w.localStorage.setItem('hsk-reader-v1',JSON.stringify(oldState));
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(){},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},pageReady(){},checkUpdates(){},versionInfo:()=>'{"app":"1.6","page":5}',restart(){},openUrl(){},persist(){},loadPersisted:()=>'',exportBackup(){},importBackup(){}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await wait(100);
  console.log('key used?',Object.keys(w.localStorage).join(','));
  console.log('today:',txt('.tophero').slice(0,40),'| tour shown:',!!d.getElementById('tourSkip'));
  console.log('rows:',[...d.querySelectorAll('#todayS .drow .dc')].map(x=>x.textContent).join(','));
  click('#startSess');await wait(50);console.log('session:',txt('#sessbar').slice(0,60));
  for(const h of ['#read','#listen','#words','#speak','#progress']){w.location.hash=h;await wait(60);console.log(h,'ok, errors so far',errs.length)}
  w.location.hash='#speak';await wait(60);click('[data-saysub="tones"]');click('[data-saysub="opi"]');click('[data-saysub="drill"]');
  w.location.hash='#read';await wait(50);click('[data-rm="dlpt"]');click('#rDlpt #dlStart');click('#dlQuit');
  w.location.hash='';await wait(50);click('#tgtEdit');click('[data-fw="dlpt"]');click('[data-hskv="3"]');click('[data-hskv="2"]');
  console.log('errors:',JSON.stringify(errs));process.exit(errs.length?1:0);
})().catch(e=>{console.log('EXC',e);process.exit(1)});
