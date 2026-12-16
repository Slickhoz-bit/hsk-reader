const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/#progress',beforeParse(w){w.HSK_DOW=2;w.scrollTo=()=>{};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(){},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},
    pageReady(){calls.push('pageReady')},checkUpdates(){calls.push('check')},versionInfo:()=>JSON.stringify({app:"1.6",code:7,page:1,builtin:1,downloaded:0,usingDownloaded:false}),restart(){calls.push('restart')},openUrl(u){calls.push('open:'+u)}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=sel=>{const x=d.querySelector(sel);if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const ev=(n,v)=>w.__nativeEvent(n,v);
setTimeout(()=>{
  console.log('pageReady called:',calls.includes('pageReady'),'| info:',txt('#updInfo'));
  click('#updBtn');ev('update','checking');console.log('checking:',txt('#updMsg'),txt('#updBtn'));
  ev('update','none');console.log('none:',txt('#updMsg'));
  ev('update','page:2');console.log('page:',txt('#updMsg').slice(0,60),'| sync:',txt('#sync'));click('#updApply');
  ev('update','apk:1.7:https://github.com/Slickhoz-bit/hsk-reader/releases/download/latest/HSK-Reader.apk');console.log('apk:',txt('#updTools'));click('#updGetWeb');
  ev('update','error:timeout');console.log('err:',txt('#updMsg'));
  console.log('calls:',calls.join(','),'| errors:',errs);
},100);
