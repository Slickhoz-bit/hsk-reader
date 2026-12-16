// In-app APK update (download → permission → installer states, browser fallback on an older app) and the daily reminder row
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
let rem={on:false,h:19,m:30,allowed:true,next:0};let remText=null;const fail=m=>{console.log('FAIL',m);process.exitCode=1};
function mk(modern){
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1],hskv:"3",per:10,tour:true,py:true}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
    w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
    const A={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(){},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},
      versionInfo:()=>JSON.stringify({app:"2.8",code:19,page:24,usingDownloaded:false}),checkUpdates(){calls.push('check')},openUrl(u){calls.push('open:'+u)}};
    if(modern){A.installUpdate=()=>{calls.push('install')};A.updateInfo=()=>JSON.stringify({name:"2.9",code:20,bytes:44*1048576,downloaded:false,busy:false});
      A.reminderStatus=()=>JSON.stringify(rem);A.setReminder=(on,h,m)=>{calls.push('rem:'+on+':'+h+':'+m);rem={on,h,m,allowed:true,next:on?Date.now()+3600e3:0}};A.setReminderText=(t,b)=>{remText=t+'|'+b};A.testReminder=()=>{}}
    w.Android=A}});
  return dom}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  // ---- older app (no installUpdate): browser fallback stays
  {const dom=mk(false),w=dom.window,d=w.document;const errs=[];w.addEventListener('error',e=>errs.push(e.message));await wait(80);
    w.location.hash='#progress';await wait(40);w.__nativeEvent('update','apk:2.9:https://example.test/HSK-Reader.apk');await wait(20);
    const msg=d.querySelector('#updMsg').textContent,btn=d.querySelector('#updGetWeb');console.log('old app:',msg.slice(0,60),'| button:',btn&&btn.textContent);
    if(!btn||!/browser/.test(msg))fail('old app should offer the browser download');
    btn.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await wait(10);if(!calls.includes('open:https://example.test/HSK-Reader.apk'))fail('browser fallback did not open the url');
    console.log('reminder row hidden on old app:',d.querySelector('#remRow').hidden);if(!d.querySelector('#remRow').hidden)fail('reminder row should hide without the bridge');
    if(errs.length)fail('page errors '+errs.join(';'))}
  calls.length=0;
  // ---- new app: update states
  {const dom=mk(true),w=dom.window,d=w.document;const errs=[];w.addEventListener('error',e=>errs.push(e.message));await wait(80);
    w.location.hash='#progress';await wait(40);
    console.log('info line:',d.querySelector('#updInfo').textContent.slice(-40));if(!/install from here/.test(d.querySelector('#updInfo').textContent))fail('info line');
    w.__nativeEvent('update','apk:2.9:https://example.test/HSK-Reader.apk');await wait(20);
    const t=s=>(d.querySelector(s)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
    console.log('offer:',t('#updMsg'),'|',t('#updGet'));if(!/44 MB/.test(t('#updMsg'))||!/Update to 2.9/.test(t('#updGet')))fail('offer text');
    d.querySelector('#updGet').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await wait(10);if(!calls.includes('install'))fail('Update button should call installUpdate');
    w.__nativeEvent('update','dl:42:18:44');await wait(10);console.log('progress:',t('#updMsg'),'| bar:',d.querySelector('#updTools progress')&&d.querySelector('#updTools progress').value);
    if(!/42%/.test(t('#updMsg'))||!d.querySelector('#updTools progress'))fail('progress state');
    w.__nativeEvent('update','dlok');await wait(10);console.log('dlok:',t('#updMsg'));
    w.__nativeEvent('update','perm');await wait(10);console.log('perm:',t('#updMsg').slice(0,70),'|',t('#updInstall'));if(!/Allow from this source/.test(t('#updMsg'))||!d.querySelector('#updInstall'))fail('perm state');
    calls.length=0;d.querySelector('#updInstall').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await wait(10);if(!calls.includes('install'))fail('Install button should call installUpdate');
    w.__nativeEvent('update','installing');await wait(10);console.log('installing:',t('#updMsg').slice(0,60));if(!/confirm/.test(t('#updMsg')))fail('installing state');
    w.__nativeEvent('update','error:The download is build 19, not build 20.');await wait(10);console.log('error:',t('#updMsg').slice(0,50),'|',[...d.querySelectorAll('#updTools button')].map(b=>b.textContent).join(' / '));
    if(!d.querySelector('#updGet')||!d.querySelector('#updGetWeb'))fail('error state should offer retry + browser');
    // ---- reminder row
    const row=d.querySelector('#remRow');console.log('reminder row:',row.hidden?'hidden':'shown','|',t('#remT'),'|',d.querySelector('#remTime').value);
    if(row.hidden||t('#remT')!=='Off'||d.querySelector('#remTime').value!=='19:30')fail('reminder row initial');
    d.querySelector('#remTime').value='07:15';calls.length=0;d.querySelector('#remT').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await wait(10);
    console.log('after toggle:',calls.join(','),'|',t('#remT'),'|',t('#remInfo').slice(0,40));if(!calls.includes('rem:true:7:15')||t('#remT')!=='On'||!/Every day at 07:15/.test(t('#remInfo')))fail('reminder on');
    d.querySelector('#remTime').value='21:00';d.querySelector('#remTime').dispatchEvent(new w.Event('change',{bubbles:true}));await wait(10);console.log('after time change:',calls[calls.length-1]);if(calls[calls.length-1]!=='rem:true:21:0')fail('time change should re-arm');
    rem.allowed=false;w.__nativeEvent('remind',JSON.stringify(rem));await wait(10);console.log('blocked:',t('#remInfo').slice(0,50));if(!/turned off/.test(t('#remInfo')))fail('blocked notice');
    rem.allowed=true;d.querySelector('#remT').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await wait(10);if(t('#remT')!=='Off')fail('reminder off');
    // ---- reminder text follows Today
    w.location.hash='';await wait(60);console.log('reminder text:',remText);if(!remText||!/Time for Chinese\|Today/.test(remText))fail('reminder text not pushed');
    if(errs.length)fail('page errors '+errs.join(';'))}
  console.log(process.exitCode?'FAILED':'all good');
})();
