// Dump sentences from the page's content with expected surface tones, plus one tone-swapped version each (for the offline bench)
const {JSDOM}=require('/home/claude/hsk-android/tests/node_modules/jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1,2,3,4],hskv:"3",per:10,tour:true,py:true}}));w.scrollTo=()=>{};w.requestAnimationFrame=f=>setTimeout(f,0);w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})})}});
const w=dom.window;const pyTone=p=>{const m=String(p).normalize('NFD').match(/[\u0300-\u036f]/);const t={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4};return m?(t[m[0]]||0):0};
setTimeout(()=>{
  const alt=w.jcCharAlts();
  const items=w.jcState?null:null;
  // use the page's own item builder logic but over all cards: replicate jcBuild without the 8 cap
  const out=[];let seed=7;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280};
  const cards=w.contentCards();
  const list=cards?cards.filter(c=>c.toks.every(t=>!t.p||/^[一-鿿]+$/.test(t.h))):[];
  list.forEach((c,ci)=>{let ck;try{ck=w.chunkSentence(c.toks)}catch(e){return}if(ck.N<4||ck.N>12)return;
    const surf=w.anSurface(ck.syl.map(s=>s.tone)).map(x=>x.s),chars=ck.syl.map(s=>s.ch),text=chars.join("");
    out.push({id:"r"+ci,text,spoken:text,chars,surf,py:ck.syl.map(s=>s.py),N:ck.N,wrongAt:-1,lv:c.lv||c.l3||0});
    const norm=s=>s.replace("h","").replace(/^0.$/,"0");
    const cand=ck.syl.map((sy,k)=>({k,sy})).filter(({k,sy})=>alt[sy.ch]&&alt[sy.ch].some(y=>String(pyTone(y[1]))!==norm(surf[k])&&!(surf[k]==="3h"&&pyTone(y[1])===3)&&!(surf[k]==="2"&&pyTone(y[1])===3)));
    if(cand.length){const {k,sy}=cand[Math.floor(rnd()*cand.length)];const ys=alt[sy.ch].filter(y=>String(pyTone(y[1]))!==norm(surf[k])&&!(surf[k]==="3h"&&pyTone(y[1])===3)&&!(surf[k]==="2"&&pyTone(y[1])===3));const y=ys[Math.floor(rnd()*ys.length)];
      const sp=chars.slice();sp[k]=y[0];out.push({id:"w"+ci,text,spoken:sp.join(""),chars,surf,py:ck.syl.map(s=>s.py),N:ck.N,wrongAt:k,wrongTone:String(pyTone(y[1])),swap:sy.ch+"→"+y[0],lv:c.lv||c.l3||0})}});
  fs.writeFileSync('/home/claude/bench/sentences.json',JSON.stringify(out));
  console.log('sentences',out.length,'right',out.filter(x=>x.wrongAt<0).length,'swapped',out.filter(x=>x.wrongAt>=0).length,'| sample',JSON.stringify(out[0]),JSON.stringify(out[1]));
  process.exit(0);
},400);
