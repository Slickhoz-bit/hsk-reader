// Online second opinion (opt-in): settings row + key storage outside the state, rescue when the phone hears nothing,
// near-miss from a better online transcript, OPI answer transcribed online and shown next to the phone's
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];const posts=[];
let reply={text:""};let httpStatus=200;
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1],hskv:"3",per:10,tour:true,gate:false,py:true,auto:false,target:{fw:"opi",listen:"2",read:"2",speak:"1"}}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.fetch=async(url,opt)=>{const fd=opt.body;posts.push({url,auth:opt.headers.Authorization,model:fd.get('model'),lang:fd.get('language'),size:fd.get('file').size});if(httpStatus!==200)return{ok:false,status:httpStatus,text:async()=>'nope'};return{ok:true,status:200,json:async()=>reply}};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){calls.push('stop')},speak(t){calls.push('speak:'+t)},speakAs(t){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},
    asrStatus:()=>JSON.stringify({lib:true,ready:true,fa:false,tone:false,models:{"asr-zh-14M":true},bytes:1}),asrInstall(){},asrRemove(){},asrEngine(){},align(){},exportBackup(j){calls.push('backup:'+j)}}}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const pcmB64=n=>{const b=Buffer.alloc(n*2);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(3000*Math.sin(i/9)),i*2);return b.toString('base64')};
(async()=>{
  await wait(100);ev('recognizer','on-device recognizer');
  // ---- settings row: off until a key is saved; key never lands in the state or a backup
  w.location.hash='#progress';await wait(40);console.log('row:',txt('#onlInfo').slice(0,40),'|',[...d.querySelectorAll('#onlTools button')].map(b=>b.textContent+(b.disabled?'(disabled)':'')).join(' / '));
  if(!d.querySelector('#onlT').disabled)fail('toggle should be disabled without a key');
  click('#onlSetup');await wait(10);d.querySelector('#onlModel').value='whisper-1';d.querySelector('#onlKey').value='sk-test-123';d.querySelector('#onlForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait(10);
  console.log('after save:',txt('#onlInfo').slice(0,60),'|',txt('#onlT'));if(txt('#onlT')!=='On')fail('saving a key should switch it on');
  const st=JSON.parse(w.localStorage.getItem('hsk-reader-v1'));console.log('state has key?',JSON.stringify(st).includes('sk-test-123'),'| localStorage key:',w.localStorage.getItem('hsk-online-key'));
  if(JSON.stringify(st).includes('sk-test-123')||w.localStorage.getItem('hsk-online-key')!=='sk-test-123')fail('key must live outside the state');
  click('#bkFile');await wait(10);if(calls.some(c=>c.startsWith('backup:')&&c.includes('sk-test-123')))fail('backup must not carry the key');
  // test button
  reply={text:"你好"};click('#onlTest');await wait(20);console.log('test:',txt('#onlMsg'),'| posted:',JSON.stringify(posts[posts.length-1]));
  if(!/你好/.test(txt('#onlMsg'))||posts[posts.length-1].model!=='whisper-1'||posts[posts.length-1].auth!=='Bearer sk-test-123'||posts[posts.length-1].lang!=='zh')fail('test request');
  // ---- rescue: the phone hears nothing on a sentence read-aloud, the online ear hears the sentence
  w.location.hash='#read';await wait(60);const sent=[...d.querySelectorAll('#stage .w')].map(x=>x.querySelector('ruby')?x.querySelector('ruby').childNodes[0].textContent:x.textContent).join('');console.log('sentence:',sent);
  click('#mic');await wait(20);reply={text:sent};ev('pcm',pcmB64(16000));ev('end','');await wait(40);console.log('rescued:',(txt('#stage').match(/.{0,40}matched.{0,80}/)||['(none)'])[0],'| posts:',posts.length);
  if(!/4 of 4 characters matched/.test(txt('#stage')))fail('rescue should grade the online transcript');
  // ---- near miss: phone heard a wrong sentence, online heard it right
  click('#mic');await wait(20);reply={text:sent};ev('pcm',pcmB64(16000));ev('final','我是');ev('end','');await wait(40);
  console.log('near:',txt('#stage').match(/online ear heard[^·]*/)?txt('#stage').match(/online ear heard[^·]*/)[0].slice(0,60):'(none)');
  if(!/online ear heard/.test(txt('#stage')))fail('online near-miss note missing');
  // ---- OPI: segments collected, transcribed at the end, shown with its own band
  w.location.hash='#speak';await wait(60);click('[data-saysub="opi"]');await wait(40);click('[data-olv="0+"]');click('#opStart');await wait(30);click('#opSpeak');await wait(30);
  ev('pcm',pcmB64(32000));ev('final','我叫王明');ev('end','');await wait(500);ev('pcm',pcmB64(32000));ev('final','我是学生');ev('end','');await wait(500);
  reply={text:"我叫王明，我是美国人，我是学生，因为我喜欢中文，所以我在北京学习汉语。我每天早上八点起床，然后去学校。"};
  click('#opStop');await wait(20);ev('end','');await wait(60);
  console.log('opi result:',txt('#rPractice .verdict'),'| online:',txt('#rPractice').match(/Online ear.{0,160}/)?txt('#rPractice').match(/Online ear.{0,160}/)[0]:'(none)');
  const last=posts[posts.length-1];console.log('opi post size:',last.size,'(two segments of 2 s = 128044 bytes)');
  if(last.size!==128044)fail('OPI audio should be the concatenated segments');
  if(!/Online ear/.test(txt('#rPractice'))||!/≈ ILR/.test(txt('#rPractice').match(/Online ear.{0,200}/)[0]))fail('online OPI transcript missing');
  const st2=JSON.parse(w.localStorage.getItem('hsk-reader-v1'));console.log('history:',JSON.stringify(st2.opi[st2.opi.length-1]));if(!st2.opi[st2.opi.length-1].onl)fail('history should keep the online band');
  // ---- errors are reported, not thrown
  httpStatus=401;w.location.hash='#progress';await wait(40);click('#onlTest');await wait(20);console.log('401:',txt('#onlMsg').slice(0,60));if(!/HTTP 401/.test(txt('#onlMsg')))fail('error surfaced');
  click('#onlForget');await wait(10);console.log('forget:',txt('#onlMsg'),'|',txt('#onlT'),'| key:',w.localStorage.getItem('hsk-online-key'));if(w.localStorage.getItem('hsk-online-key'))fail('forget should remove the key');
  if(errs.length)fail('page errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
