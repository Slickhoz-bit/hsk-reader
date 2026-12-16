// Grammar: data integrity, Today row, cloze drill (answer, rating, ledger), browse (levels, search, expand, word tap), sentence chips, restore
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.HTMLCanvasElement.prototype.getContext=()=>null;
  w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1,2],hskv:"3",per:10,tour:true,ws:"gram",grsub:"drill",auto:false,gate:false}}));}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{const x=typeof el==='string'?d.querySelector(el):el;if(!x)throw new Error('missing '+el);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const vm=require('vm');const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));const ctx={};vm.createContext(ctx);vm.runInContext(cut('const GCAT=','/* ---------- Grammar:')+'\nthis.GRAM=GRAM;this.GDICT=GDICT;this.GTAG=GTAG;this.GCAT=GCAT;',ctx);
(async()=>{
  await wait(100);
  // data checks
  const G=ctx.GRAM;console.log('points',G.length,'cats',ctx.GCAT.length,'gdict',Object.keys(ctx.GDICT).length,'tagged',Object.keys(ctx.GTAG).length);
  if(G.length!==593)fail('expected 593 points');
  const ids=new Set(G.map(r=>r[0]));if(ids.size!==593)fail('duplicate ids');
  G.forEach(r=>{if(!(r[1]>=1&&r[1]<=7))fail('level '+r[0]);if(!r[3]||(!r[4]&&!/[A-Z]/.test(r[3])))fail('empty pattern/en '+r[0]);if(!Array.isArray(r[5])||!r[5].length)fail('no examples '+r[0]);if(/\d\s*$/.test(r[4])||/[一-鿿]\d/.test(r[4]))fail('sense digit left in en '+r[0]+' '+r[4])});
  Object.values(ctx.GTAG).forEach(v=>{if(v.length>4)fail('too many tags');v.forEach(id=>{if(!ids.has(id))fail('bad tag id '+id)})});
  // Today row
  w.location.hash='#today';await wait(80);const row=[...d.querySelectorAll('.drow')].map(r=>r.textContent.replace(/\s+/g,' ').trim()).find(r=>r.startsWith('Grammar drill'));console.log('Today:',row);if(!row||!(+row.match(/(\d+)$/)[1]>0))fail('no grammar row with a count');
  // drill
  w.location.hash='#words/gram';await wait(80);
  console.log('chips:',[...d.querySelectorAll('#wModes .chip')].map(b=>b.textContent.trim()).join(' | '));
  const q=txt('#wGram .gex');console.log('cloze:',q,'| options:',[...d.querySelectorAll('[data-gro]')].map(b=>b.textContent.trim()).join(' / '));
  if(!d.querySelector('.gblank'))fail('no blank');if(d.querySelectorAll('[data-gro]').length!==4)fail('need 4 options');
  // answer wrongly: pick an option, check verdict; we can't know the right one, so test both outcomes across two items
  const opts=[...d.querySelectorAll('[data-gro]')];click(opts[0]);await wait(30);
  console.log('verdict:',txt('#wGram .verdict'),'| pattern shown:',txt('#wGram .gans b'),'| rate visible:',!d.querySelector('#wGram .rate').hidden);
  if(!/Correct|Not quite/.test(txt('#wGram .verdict')))fail('no verdict');if(!txt('#wGram .gans b'))fail('pattern not shown');
  const sug=d.querySelector('#wGram .rate .sug');console.log('suggested:',sug&&sug.textContent.trim());
  const wasRight=/Correct/.test(txt('#wGram .verdict'));if(wasRight&&!d.querySelector('[data-grg="2"].sug'))fail('right answer should suggest Good');if(!wasRight&&!d.querySelector('[data-grg="0"].sug'))fail('wrong answer should suggest Again');
  click(d.querySelector('#wGram [data-grg="2"]'));await wait(30);
  w.location.hash='#progress';await wait(50);click('#bk');const st=JSON.parse(d.getElementById('bkTxt').value);console.log('gr ledger:',JSON.stringify(st.gr),'grnd:',JSON.stringify(st.grnd));if(Object.keys(st.gr).length!==1)fail('ledger');
  // browse
  w.location.hash='#words/gram';await wait(50);click('[data-grsub="browse"]');await wait(50);
  console.log('browse count:',txt('#wGram .hint'));const n1=d.querySelectorAll('#wGram .gp').length;if(!n1)fail('no points listed');
  click('[data-glv="3"]');await wait(50);const n2=d.querySelectorAll('#wGram .gp').length;console.log('points L1-2:',n1,'L1-3:',n2);if(n2<=n1)fail('level filter');
  d.getElementById('gsIn').value='把';d.getElementById('gsForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait(50);
  const n3=d.querySelectorAll('#wGram .gp').length;console.log('search 把:',n3,[...d.querySelectorAll('#wGram .gph b')].slice(0,3).map(b=>b.textContent).join(' | '));if(!n3||n3>=n2)fail('search');
  click(d.querySelector('#wGram [data-gopen]'));await wait(50);const ex=d.querySelector('#wGram .gp.open .gex');console.log('expanded example:',ex&&ex.textContent);if(!ex)fail('expand');
  const wtok=d.querySelector('#wGram .gp.open .gex .w');click(wtok);await wait(30);console.log('sheet:',txt('#sH'),txt('#sP'),'|',txt('#sM').slice(0,40));if(!d.getElementById('sheet').classList.contains('open')||!txt('#sP'))fail('word sheet');
  click('#sX');
  click(d.querySelector('#wGram [data-gdrill]'));await wait(50);console.log('drill this point →',txt('#wGram .meta'),'|',txt('#wGram .gex').slice(0,40));if(!d.querySelector('#wGram .gblank'))fail('drill this point');
  // sentence chips in the Read tab
  w.location.hash='#read';await wait(80);click('#show');await wait(50);const chips=[...d.querySelectorAll('#stage .gchips .chip')].map(c=>c.textContent);console.log('sentence chips:',chips.join(' | ')||'(none for this sentence)');
  // find a sentence with chips: cycle up to 6 cards
  let found=chips.length>0,tries=0;while(!found&&tries<8){click(d.querySelector('#stage [data-g="2"]'));await wait(30);click('#show');await wait(30);found=!!d.querySelector('#stage .gchips .chip');tries++}
  if(found){click(d.querySelector('#stage .gchips .chip'));await wait(80);console.log('chip → hash',w.location.hash,'open point:',txt('#wGram .gp.open .gph b'));if(w.location.hash!=='#words/gram'||!d.querySelector('#wGram .gp.open'))fail('chip navigation')}else fail('no sentence with grammar chips in 8 cards');
  // restore validation
  w.location.hash='#progress';await wait(50);click('#rsT');d.getElementById('bkTxt').value=JSON.stringify(Object.assign({},st,{gr:{"5":{due:"x"},"6":{ivl:2,ease:2.5,reps:1,lapses:0,due:1}}}));click('#bkGo');await wait(50);click('#bk');const st2=JSON.parse(d.getElementById('bkTxt').value);console.log('restored gr:',Object.keys(st2.gr).join(','));if(st2.gr['5']||!st2.gr['6'])fail('gr validation');
  console.log('errors:',JSON.stringify(errs));if(errs.length)process.exitCode=1;
})();
