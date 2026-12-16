const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;/* these tests predate the known-words gate and read the file's first sentence */w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1],per:10,gate:false}}));w.scrollTo=()=>{};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(t,r){calls.push(t+'@'+r)},stopSpeak(){},installVoice(){},copy(t){},speechCheck(){}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);
setTimeout(()=>{
  click('#mic');ev('final','我水学');ev('end','');
  console.log('summary:',d.querySelector('.sumline').textContent,'| hearSlips:',!!d.getElementById('hearSlips'));
  click('#hearSlips');
  click('#stage .w[data-i="1"]');
  const pbs=[...d.querySelectorAll('.cmpw [data-say]')];console.log('pills:',pbs.map(b=>b.dataset.say).join(' | '));
  pbs.forEach(b=>click(b));
  console.log('spoken:',calls.join(' ; '));
  console.log('row text:',d.querySelector('.cmpr').textContent.replace(/\s+/g,' '));
  console.log('errors:',errs);
},100);
