// "Why?" notes: after a sentence is revealed in the Read deck (and answered in the Listen deck) a Why? chip shows the
// sentence's question first, the explanation on a second tap, and the state resets with the next card.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  // the sentence gate off so the first file sentence (s0, which has a note) is served; no sounds phase
  w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},lc:{},set:{lv:[1],hskv:"3",per:10,tour:true,theme:"dark",gate:false},ph:{done:true}}));}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
(async()=>{
  await wait(120);if(d.getElementById('tourSkip'))click('#tourSkip');
  console.log('notes in page:',Object.keys(w.whyNotes()||{}).length);
  if(!w.whyNotes||Object.keys(w.whyNotes()).length<200)fail('WHY notes missing');
  w.location.hash='#read';await wait(80);
  // walk to a card that has a note (the first few sentences all do)
  let c=w.curCard&&w.curCard();let guard=0;while(c&&!w.whyNotes()[c.id]&&guard++<5){click('#show');await wait(20);const nb=d.querySelector('[data-rate="2"],[data-rate="1"],#next');if(nb)click(nb);await wait(30);c=w.curCard()}
  if(!c||!w.whyNotes()[c.id]){console.log('no noted card reached; current',c&&c.id);fail('could not reach a card with a note');process.exit(1)}
  if(d.querySelector('#stage .why'))fail('Why? shown before the reveal');
  click('#show');await wait(30);
  console.log('after reveal:',txt('#stage .why'));
  if(!/Why\?/.test(txt('#stage .why')))fail('no Why? chip after the reveal');
  if(/Think, then show/.test(txt('#stage .why')))fail('question shown before the chip was tapped');
  click('#stage [data-why]');await wait(20);
  console.log('question:',txt('#stage .why').slice(0,90));
  if(!txt('#stage .why').includes(w.whyNotes()[c.id][0]))fail('question not shown');
  if(txt('#stage .why').includes(w.whyNotes()[c.id][1]))fail('answer shown before the second tap');
  click('#stage [data-why]');await wait(20);
  console.log('answer:',txt('#stage .why .a').slice(0,90));
  if(!txt('#stage .why').includes(w.whyNotes()[c.id][1]))fail('answer not shown on the second tap');
  // next card resets
  const nb=d.querySelector('[data-rate="2"],[data-rate="1"],#next');if(nb){click(nb);await wait(40);click('#show');await wait(30);
    if(/Think, then show|^Why\? [^›]/.test(txt('#stage .why'))&&!/Why\? ›/.test(txt('#stage .why')))fail('Why state did not reset on the next card');else console.log('next card:',txt('#stage .why'))}
  // the notes read well: every note has a question and an answer about a sentence that exists
  const ids=new Set(w.contentCards().map(x=>x.id));let bad=0;for(const [id,v] of Object.entries(w.whyNotes())){if(!ids.has(id)||!Array.isArray(v)||v.length!==2||!v[0].trim().endsWith('?')||v[1].length<20)bad++}
  console.log('malformed notes:',bad);if(bad)fail('malformed notes');
  if(errs.length)fail('errors '+errs.join('; '));
  console.log(process.exitCode?'FAILED':'all good');process.exit(process.exitCode||0);
})();
