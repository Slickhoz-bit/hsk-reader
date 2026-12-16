// Handwriting deck: data decode, deck building by level, drawing strokes with pointer events, grading, out-of-order, give-up, Today row, session step, state round-trip
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.HTMLCanvasElement.prototype.getContext=()=>null;
  w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{"学生":{s:1,k:1,l:0,last:1}},set:{lv:[1,2],hskv:"3",per:10,tour:true,ws:"write",wrsub:"hand",auto:false}}));}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
// stroke data straight from the page text (the page script is block-scoped)
const vm=require('vm');const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
const ctx={atob:s=>Buffer.from(s,'base64').toString('binary'),Uint8Array};vm.createContext(ctx);vm.runInContext(cut('const HWC="','const hwLv=')+'\nthis.HW=HW;this.hwStrokes=hwStrokes;',ctx);
const canvas=()=>d.getElementById('hwC');
function drawStroke(pts,jitter=0){const c=canvas();c.getBoundingClientRect=()=>({left:0,top:0,width:256,height:256});const ev=(t,p)=>c.dispatchEvent(new w.MouseEvent(t,{bubbles:true,clientX:p[0]/4+(Math.random()-0.5)*jitter,clientY:p[1]/4+(Math.random()-0.5)*jitter}));
  ev('pointerdown',pts[0]);for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[i];for(let t=0;t<=1;t+=0.25)ev('pointermove',[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}ev('pointerup',pts[pts.length-1])}
(async()=>{
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  const w2=dom.window,d2=w2.document;const t2=sel=>(d2.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const c2=el=>{const x=typeof el==='string'?d2.querySelector(el):el;if(!x)throw new Error('missing '+el);x.dispatchEvent(new w2.MouseEvent('click',{bubbles:true}))};
  w2.location.hash='#today';await wait(80);
  const rows=[...d2.querySelectorAll('.drow')].map(r=>r.textContent.replace(/\s+/g,' ').trim());const hand=rows.find(r=>r.startsWith('Characters: write'));console.log('Today row:',hand);if(!hand||!/\d+$/.test(hand))fail('no handwriting row with a count');
  // Words › Write › Handwriting
  w2.location.hash='#words/write';await wait(80);
  console.log('write sub chips:',[...d2.querySelectorAll('[data-wrsub]')].map(b=>b.textContent.trim()).join(' | '));
  if(!d2.getElementById('hwC'))fail('no canvas');
  console.log('prompt:',t2('.hwprompt'),'| meta:',t2('.meta'),'| status:',t2('#hwMsg'));
  // the first character should come from the met word 学生 (学 or 生 are in the level-2 list?) — just log it
  const first=t2('.meta');
  // draw the current character's strokes from the data: find which character by reading the page state via backup
  w2.location.hash='#progress';await wait(50);c2('#bk');const st0=JSON.parse(d2.getElementById('bkTxt').value);console.log('hw ledger before:',Object.keys(st0.hw||{}).length,'| set.wrsub:',st0.set.wrsub);
  w2.location.hash='#words/write';await wait(80);
  // which char? the page shows pinyin+gloss; derive candidate by matching HW.py/gl text
  const py=t2('.hwprompt .py');const cand=ctx.HW.cs.filter(c=>ctx.HW.py[c]===py);console.log('candidates for',py,':',cand.join(''));
  // try each candidate until stroke 1 is accepted
  let ch=null;for(const c of cand){const s=ctx.hwStrokes(c);drawStroke(s[0]);await wait(20);if(/Stroke 2 of|Perfect|Good/.test(t2('#hwMsg')+t2('.verdict'))){ch=c;break}d2.querySelector('#hwClear')&&c2('#hwClear');await wait(20)}
  console.log('character:',ch,'| status:',t2('#hwMsg'));if(!ch)fail('first stroke not accepted');
  const strokes=ctx.hwStrokes(ch);
  // a wrong stroke (reversed stroke 2) must be rejected with the direction message
  if(strokes.length>1){drawStroke([...strokes[1]].reverse());await wait(20);console.log('reversed:',t2('#hwMsg'));if(!/direction|Not that/.test(t2('#hwMsg')))fail('reversed stroke accepted')}
  // draw the rest in order with jitter
  for(let i=1;i<strokes.length;i++){drawStroke(strokes[i],3);await wait(20)}
  await wait(50);console.log('verdict:',t2('.verdict'),'| rate hidden:',d2.querySelector('.rate').hidden);
  if(!/strokes/.test(t2('.verdict')))fail('character not finished');
  const sug=d2.querySelector('.rate .sug');console.log('suggested:',sug&&sug.textContent.trim());
  c2(d2.querySelector('[data-hwg="2"]'));await wait(50);
  w2.location.hash='#progress';await wait(50);c2('#bk');const st1=JSON.parse(d2.getElementById('bkTxt').value);console.log('hw ledger after:',JSON.stringify(st1.hw),'| hwnd:',JSON.stringify(st1.hwnd));
  if(!st1.hw[ch]||st1.hw[ch].reps!==1)fail('rating not stored');
  // second character: give up → Again suggested, strokes shown
  w2.location.hash='#words';await wait(80);c2('#hwIdk');await wait(50);console.log('after give up:',t2('.verdict'),'| big glyph:',t2('.hwbig'));
  if(!d2.querySelector('[data-hwg="0"].sug'))fail('give-up should suggest Again');
  c2(d2.querySelector('[data-hwg="0"]'));await wait(50);
  // out-of-order: draw stroke 2 first on the third character
  const py3=t2('.hwprompt .py');const cand3=ctx.HW.cs.filter(c=>ctx.HW.py[c]===py3&&!st1.hw[c]);let ch3=null;
  for(const c of cand3){const s=ctx.hwStrokes(c);if(s.length<2)continue;drawStroke(s[1]);await wait(20);if(/stroke 2/.test(t2('#hwMsg'))){ch3=c;break}c2('#hwClear');await wait(20)}
  console.log('out of order:',ch3,'|',t2('#hwMsg'));if(!ch3)fail('out-of-order stroke not recognised');
  if(ch3){const s=ctx.hwStrokes(ch3);drawStroke(s[0]);await wait(20);for(let i=2;i<s.length;i++){drawStroke(s[i]);await wait(20)}await wait(50);console.log('verdict:',t2('.verdict'));if(!/out of order/.test(t2('.verdict')))fail('out-of-order not reported')}
  // state validation keeps hw on restore
  const bad=Object.assign({},st1,{hw:{"学":{due:"x"},"生":{ivl:3,ease:2.5,reps:2,lapses:0,due:1}}});
  w2.location.hash='#progress';await wait(50);c2('#rsT');d2.getElementById('bkTxt').value=JSON.stringify(bad);c2('#bkGo');await wait(50);c2('#bk');const st2=JSON.parse(d2.getElementById('bkTxt').value);console.log('restored hw keys:',Object.keys(st2.hw).join(','));if(st2.hw['学']||!st2.hw['生'])fail('hw validation');
  console.log('errors:',JSON.stringify(errs));if(errs.length)process.exitCode=1;
})();
