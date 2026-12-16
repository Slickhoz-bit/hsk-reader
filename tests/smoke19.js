// Stage 3: on-device engine row in Progress, asrx/pcm/align events → tone & pace coaching on read-aloud results (sentence and drill)
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const st={lib:true,ready:false,fa:false,loading:false,installing:false,models:{},bytes:0};let engine="auto";const aligns=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){calls.push('stop')},speak(t,r){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(t){},speechCheck(){},systemDark:()=>false,setDark(){},
    asrStatus:()=>JSON.stringify(st),asrInstall(){calls.push('asrInstall');st.installing=true},asrRemove(){calls.push('asrRemove');st.models={};st.ready=false;st.fa=false},asrEngine(p){engine=p;calls.push('engine:'+p)},align(t){aligns.push(t)}}}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const ev=(n,v)=>w.__nativeEvent(n,v);const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* the page's state lives in a block scope: rebuild the current card from the DOM */
function stageCard(root){const toks=[];d.querySelector(root+' .zh').childNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.classList.contains('w')){const rb=n.querySelector('ruby');const h=rb?rb.childNodes[0].textContent:n.textContent;const rt=n.querySelector('rt');let tk=null;try{tk=w.wordCard(h).toks[0]}catch(e){tk={h,p:rt?rt.textContent:''}}toks.push(tk)}else toks.push({h:n.textContent})});return{toks}}
const bigCard=()=>({toks:[{h:txt('#rPractice .big'),p:txt('#rPractice .wcard .py')}]});
/* ---- synthetic speech: one syllable per character, tone contours from the page's templates ---- */
const TONE_T={1:[4.5,4.5,4.5,4.5,4.5,4.5,4.5,4.5,4.5,4.5],2:[2.6,2.6,2.7,2.9,3.2,3.5,3.9,4.3,4.6,4.8],3:[2.0,1.6,1.3,1.1,1.0,1.1,1.5,2.2,3.0,3.6],"3h":[2.0,1.7,1.5,1.3,1.2,1.1,1.0,1.0,1.0,1.0],4:[4.8,4.6,4.3,3.9,3.4,2.9,2.4,1.9,1.5,1.2],"0a":[2.6,2.4,2.2,2.0,1.8,1.6,1.5,1.4,1.3,1.2],"0b":[3.4,3.3,3.2,3.1,3.0,3.0,2.9,2.9,2.8,2.8]};
const SR=16000;let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
const hz=L=>120*Math.pow(2,(L-3)*1.6/12*2);  // male-ish speaker: level 1..5 over ~13 st
function sylPcm(levels,ms){const n=Math.round(ms/1000*SR),out=new Float32Array(n);let ph=0;for(let i=0;i<n;i++){const p=i/(n-1)*(levels.length-1),a=Math.floor(p),b=Math.min(levels.length-1,a+1),L=levels[a]+(levels[b]-levels[a])*(p-a);const f=hz(L);ph+=2*Math.PI*f/SR;const env=Math.min(1,i/200,(n-i)/300);out[i]=env*0.3*(Math.sin(ph)+0.5*Math.sin(2*ph)+0.25*Math.sin(3*ph))+(rnd()-0.5)*0.004}return out}
const silPcm=ms=>{const o=new Float32Array(Math.round(ms/1000*SR));for(let i=0;i<o.length;i++)o[i]=(rnd()-0.5)*0.002;return o};
function utter(surf,opts){opts=opts||{};const parts=[silPcm(300)],words=[];let t=0.3;
  surf.forEach((s,k)=>{const tpl=TONE_T[opts.prod&&opts.prod[k]!=null?opts.prod[k]:s];const ms=s.startsWith("0")?110:230;const p=sylPcm(tpl,ms);words.push({t:opts.chars[k],a:+t.toFixed(3),b:+(t+ms/1000).toFixed(3)});parts.push(p);t+=ms/1000;
    const gap=opts.pauseAfter===k?320:40;parts.push(silPcm(gap));words.push({t:"",a:+t.toFixed(3),b:+(t+gap/1000).toFixed(3)});t+=gap/1000});
  parts.push(silPcm(300));let n=0;parts.forEach(p=>n+=p.length);const pcm=new Float32Array(n);let k=0;parts.forEach(p=>{pcm.set(p,k);k+=p.length});
  const bytes=Buffer.alloc(pcm.length*2);for(let i=0;i<pcm.length;i++)bytes.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(pcm[i]*32767))),i*2);
  return{b64:bytes.toString('base64'),align:JSON.stringify({duration:t+0.3,words,phones:[]})}}
function readAloud(card,opts){const ck=w.chunkSentence(card.toks),surf=w.anSurface(ck.syl.map(s=>s.tone)).map(x=>x.s),chars=ck.syl.map(s=>s.ch);
  console.log('surf:',surf.join(' '),'| syl:',ck.syl.map(s=>s.ch+s.py+'/'+s.tone).join(' '));const u=utter(surf,Object.assign({chars},opts||{}));const text=card.toks.filter(t=>t.p).map(t=>t.h).join("");
  ev('asrx',JSON.stringify({text,tokens:[...text],timestamps:chars.map((_,i)=>0.3+i*0.27),probs:chars.map(()=>-0.1),start:0,dur:u.align.length,conf:0.9}));
  ev('pcm',u.b64);ev('alts',JSON.stringify([{t:text,c:0.9}]));ev('final',text);ev('end','');return{u,surf,chars,text}}
(async()=>{
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  // ---- Progress row
  w.location.hash='#progress';await wait(30);click('#pyT');
  console.log('asr row:',!d.getElementById('asrRow').hidden,'|',txt('#asrInfo').slice(0,60),'| tools:',txt('#asrTools'));
  click('#asrInstall');console.log('install clicked:',calls.includes('asrInstall'),'|',txt('#asrInfo').slice(0,40));
  ev('install',JSON.stringify({id:"asr-zh-14M",progress:0.5,state:"downloading"}));console.log('progress:',txt('#asrInfo'));
  ev('install',JSON.stringify({id:"fa-zh",progress:0.2,state:"downloading"}));console.log('progress:',txt('#asrInfo'));
  st.installing=false;st.models={"asr-zh-14M":true,"fa-zh":true};st.bytes=62e6;ev('install',JSON.stringify({id:"all",progress:1,state:"done"}));console.log('done:',txt('#asrInfo'));
  st.ready=true;st.fa=true;ev('asr','ready');console.log('ready:',txt('#asrInfo'),'| tools:',txt('#asrTools'));
  click('#asrToggle');console.log('toggle→',engine,'|',txt('#asrToggle'));click('#asrToggle');console.log('toggle→',engine,'|',txt('#asrToggle'));
  ev('asr','failed');console.log('failed:',txt('#asrInfo').slice(0,50));ev('asr','ready');
  ev('install',JSON.stringify({id:"all",progress:0,state:"error",message:"UnknownHostException: github.com"}));console.log('error:',txt('#asrInfo').slice(0,70));ev('asr','ready');
  // ---- sentence read aloud with correct tones, one pause at a forbidden site
  w.location.hash='#read';await wait(30);click('[data-rm="sent"]');await wait(20);
  ev('recognizer','on-device recognizer');
  const cur=stageCard('#stage');console.log('sentence:',cur.toks.map(t=>t.h).join(''));
  click('#mic');const r1=readAloud(cur,{});
  console.log('align asked for:',aligns[aligns.length-1]===r1.text,'| pending:',txt('#stage .hint').slice(0,30));
  ev('align',r1.u.align);await wait(20);
  console.log('coach:',txt('#stage .coach'));console.log('strip:',!!d.querySelector('#stage .coachStrip'),'| heard by:',txt('#stage .heard').slice(0,40));
  // ---- again with the first syllable in a wrong tone and a pause inside a word
  const ck=w.chunkSentence(cur.toks);const wrongK=0;const exp0=w.anSurface(ck.syl.map(s=>s.tone))[0].s;const prod={};prod[wrongK]=exp0==="4"?"1":"4";
  let fk=null;for(let g=0;g<ck.N-1;g++)if(ck.gaps.forbid.has(g)){fk=g;break}
  click('#mic');const r2=readAloud(cur,{prod,pauseAfter:fk});ev('align',r2.u.align);await wait(20);
  console.log('coach2:',txt('#stage .coach'));
  console.log('fix chips:',[...d.querySelectorAll('#stage .coach .fxchip')].map(c=>c.textContent+'['+c.dataset.fxexp+'→'+c.dataset.fxgot+']').join(' '));
  const chip=d.querySelector('#stage .coach .fxchip');if(chip){click(chip);await wait(30);console.log('fix-it opened:',w.location.hash,'|',txt('#rPractice').slice(0,110))}
  // ---- alignment failure → approximate coaching from the audio alone
  w.location.hash='#read';await wait(30);click('#mic');const r3=readAloud(stageCard('#stage'),{});ev('align','');await wait(20);
  console.log('coach3 (fallback):',txt('#stage .coach'));
  // ---- a Google-engine reading (no asrx/pcm) shows no coach block
  click('#mic');ev('final',stageCard('#stage').toks.filter(t=>t.p).map(t=>t.h).join(''));ev('end','');console.log('no pcm → coach:',!!d.querySelector('#stage .coach'),'| score:',txt('#stage .score').slice(0,20));
  // ---- a slip (学声 for 学生) puts 学生 in the practice queue; its coaching still runs on the aligned text
  w.location.hash='#read';await wait(30);click('#mic');{const card=stageCard('#stage');const ck=w.chunkSentence(card.toks),surf=w.anSurface(ck.syl.map(s=>s.tone)).map(x=>x.s),chars=ck.syl.map(s=>s.ch);const u=utter(surf,{chars});
    ev('asrx',JSON.stringify({text:'我是学声',tokens:['我','是','学','声'],timestamps:[0.3,0.6,0.9,1.2],probs:[-0.1,-0.1,-0.3,-0.9],conf:0.7}));ev('pcm',u.b64);ev('final','我是学声');ev('end','');ev('align',u.align);await wait(20);
    console.log('slip reading:',txt('#stage .sumline').slice(0,60),'| coach:',txt('#stage .coach').slice(0,60));click('.rate button[data-g="2"]');await wait(20)}
  // ---- drill word
  w.location.hash='#speak';await wait(60);if(d.querySelector('[data-saysub="drill"]'))click('[data-saysub="drill"]');await wait(20);
  console.log('drill:',txt('#rPractice .big'));
  if(d.querySelector('#dmic')){click('#dmic');const card=bigCard();const r4=readAloud(card,{});ev('align',r4.u.align);await wait(20);
    console.log('drill coach:',txt('#rPractice .coach'),'| strip:',!!d.querySelector('#rPractice .coachStrip'),'| verdict:',txt('#rPractice .verdict'));
    // wrong tone on the second syllable of the word
    click('#dmic');const ck=w.chunkSentence(card.toks);const prod={};prod[ck.N-1]=w.anSurface(ck.syl.map(s=>s.tone))[ck.N-1].s==="4"?"1":"4";const r5=readAloud(card,{prod});ev('align',r5.u.align);await wait(20);
    console.log('drill coach2:',txt('#rPractice .coach'),'| chips:',[...d.querySelectorAll('#rPractice .coach .fxchip')].map(c=>c.dataset.fxexp+'→'+c.dataset.fxgot).join(' '))}
  // ---- story read aloud: per-sentence coaching, then the aggregate on the summary
  w.location.hash='#read';await wait(30);click('[data-rm="story"]');click('[data-story="t0"]');click('[data-sm="aloud"]');await wait(20);
  for(let k=0;k<7;k++){const el=d.querySelector('#rStory .sen.cur');if(!el||!d.querySelector('#smic'))break;click('#smic');
    const toks=[];el.childNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.classList.contains('w')){const rb=n.querySelector('ruby');const h=rb?rb.childNodes[0].textContent:n.textContent;let tk;try{tk=w.wordCard(h).toks[0]}catch(e){const rt=n.querySelector('rt');tk={h,p:rt?rt.textContent:''}}toks.push(tk)}else toks.push({h:n.textContent})});
    const card={toks};const prod={};if(k===1)prod[0]="1";const n0=aligns.length;const r=readAloud(card,{prod});console.log('  aligned?',aligns.length>n0,'text',r.text,'pending',txt('#rStory .sctl').includes('Checking'));ev('align',r.u.align);await wait(20);
    if(k<2)console.log('story s'+(k+1)+':',txt('#rStory .sctl').slice(0,120),'||',txt('#rStory .sctl .coach').slice(0,90),'| strip:',!!d.querySelector('#rStory .coachStrip'));
    click('#sNext')}
  console.log('story summary:',txt('#rStory .sum .coach'));
  console.log('calls:',calls.filter(c=>c!=='listen'&&c!=='stop').join(','));
  console.log('errors:',errs);
})();
