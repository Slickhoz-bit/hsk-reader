const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/#listen',beforeParse(w){w.HSK_DOW=2;w.speechSynthesis={cancel(){},speak(){},getVoices:()=>[]};w.SpeechSynthesisUtterance=function(){};w.scrollTo=()=>{}}});
const w=dom.window,d=w.document;const errs=[];w.addEventListener('error',e=>errs.push(e.message));
setTimeout(()=>{
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
 click('#playB');click('[data-o="0"]');console.log('verdict:',d.querySelector('.verdict').textContent);
 click('.rate .sug');click('[data-lm="type"]');
 d.getElementById('pyIn').value='wo3 shi4';d.getElementById('tform').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 console.log('type result:',d.querySelector('.verdict').textContent);click('[data-lg="2"]');
 w.location.hash='#progress';setTimeout(()=>{console.log('lstats:',d.getElementById('lstats').textContent);
 w.location.hash='';setTimeout(()=>{console.log('read card:',!!d.querySelector('.card .zh'));console.log('errors:',errs);},50)},50);
},100);
