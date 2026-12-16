const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const calls=[];let copied='';
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;
  w.scrollTo=()=>{};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('startListen')},stopListen(){calls.push('stopListen')},
    speak(t,r){calls.push('speak')},stopSpeak(){},installVoice(){},copy(t){copied=t},speechCheck(){calls.push('speechCheck')}};
}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);
setTimeout(()=>{
  // 1. reading with route fallback
  click('#mic'); ev('route','phone\'s default speech recognizer'); 
  console.log('live text:',d.getElementById('live').textContent);
  ev('partial','我是'); console.log('partial shown:',d.getElementById('live').textContent);
  ev('recognizer','Google voice-input dialog'); ev('final','我是学生'); ev('end','');
  console.log('score:',d.querySelector('.score b').textContent,'| heard line:',d.querySelector('.heard').textContent);
  click('[data-g="2"]');
  // 2. failed reading: all routes dropped
  click('#mic'); ev('error','server_11'); ev('end','');
  console.log('error msg:',d.querySelector('.msg').textContent);
  // 3. not supported
  click('#mic'); ev('error','language_not_supported'); ev('end','');
  console.log('error msg 2:',d.querySelector('.msg').textContent.slice(0,70));
  // 4. speech check in Progress
  w.location.hash='#progress';
  setTimeout(()=>{
    console.log('diag row visible:',!d.getElementById('diagRow').hidden);
    click('#diagBtn'); console.log('calls:',calls.join(','),'| btn:',d.getElementById('diagBtn').textContent);
    ev('diag',JSON.stringify({app:'1.2',device:'samsung SM-S918U, Android 14 (API 34)',services:['com.samsung.android.bixby.agent','com.google.android.googlequicksearchbox'],google:'com.google.android.googlequicksearchbox',dialog:true,onDevice:true,
      results:[{route:'Google speech recognizer (zh-CN)',mode:0,ok:false,detail:'error 11 server disconnected'},{route:'Google speech recognizer (cmn-Hans-CN)',mode:1,ok:false,detail:'error 11 server disconnected'},{route:"phone's default speech recognizer",mode:2,ok:false,detail:'error 12 language not supported'},{route:'on-device speech recognizer',mode:3,ok:true,detail:'ready to listen'}]}));
    console.log('--- report ---\n'+d.getElementById('diagOut').textContent);
    click('#diagCopy'); console.log('copied chars:',copied.length,'| btn:',d.getElementById('diagBtn').textContent);
    ev('diag',JSON.stringify({error:'Microphone permission was refused.'})); console.log('err report:',d.getElementById('diagOut').textContent);
    console.log('errors:',errs);
  },30);
},100);
