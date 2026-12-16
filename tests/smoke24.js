// Stage 3: on-device engine row in Progress, asrx/pcm/align events → tone & pace coaching on read-aloud results (sentence and drill)
// Listen-deck talker variety, Fix-it model→you→model self-comparison, engine timing line
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const st={lib:true,ready:false,fa:false,loading:false,installing:false,models:{},bytes:0};let engine="auto";const aligns=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},set:{lv:[1,2],hskv:"3",per:10,tour:true,py:true,ws:"say",saysub:"fix",auto:true,target:{fw:"opi",listen:"2",read:"2",speak:"1"}},fx:{items:{"是:0":{h:"是",k:0,type:"retro",exp:"shì",got:"sì",step:0,due:0,n:1,pass:[]}},seen:{}}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){calls.push('stop')},speak(t,r){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(t){},speechCheck(){},systemDark:()=>false,setDark(){},
    asrStatus:()=>JSON.stringify(st),asrInstall(){calls.push('asrInstall');st.installing=true},asrRemove(){calls.push('asrRemove');st.models={};st.ready=false;st.fa=false},asrEngine(p){engine=p;calls.push('engine:'+p)},align(t){aligns.push(t)},speakAs(t,r,p,v){calls.push('as:'+v+'/'+p+'/'+r)}}}});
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
/* charsiu-style frame data for the synthesized utterance: tone marginals per 10 ms frame and phone runs */
function toneData(al,ck,opts){opts=opts||{};const words=JSON.parse(al.align).words;const chars=words.filter(x=>x.t);const T=Math.round(JSON.parse(al.align).duration*100);const tone=new Array(T*5).fill(0);const runs=[];
  for(let f=0;f<T;f++){tone[5*f+4]=100}  // silence frames: whatever
  chars.forEach((wd,k)=>{const a=Math.round(wd.a*100),b=Math.round(wd.b*100);const lex=ck.syl[k].tone||0;const t=(opts.lex&&opts.lex[k]!=null?opts.lex[k]:(lex===0?5:lex));const conf=opts.conf&&opts.conf[k]!=null?opts.conf[k]:0.9;
    for(let f=a;f<b;f++){for(let i=0;i<5;i++)tone[5*f+i]=Math.round(100*(i===t-1?conf:(1-conf)/4))}
    const cs=w.csSyl(ck.syl[k].py);const ini=opts.ini&&opts.ini[k]!==undefined?opts.ini[k]:cs.ini;const fin=opts.fin&&opts.fin[k]?opts.fin[k]:cs.fin;
    const split=ini?a+Math.max(3,Math.round((b-a)*0.3)):a;if(ini)runs.push([ini,a,split,0.85]);runs.push([fin+t,split,b,0.9])});
  return{ms:10,n:T,runs,tone}}

const fail=m=>{console.log('FAIL',m);process.exitCode=1};
(async()=>{
  await wait(100);st.lib=true;st.models={"asr-zh-14M":true,"fa-zh":true,"tone-zh":true};st.ready=true;st.fa=true;st.tone=true;st.alignMs=41;st.toneMs=812;
  // ---- Progress: timing line and the renamed variety row
  w.location.hash='#progress';await wait(40);console.log('engine row:',txt('#asrInfo').slice(-60));if(!/aligner 41 ms, ear 812 ms/.test(txt('#asrInfo')))fail('timing line');
  console.log('variety row:',txt('#hvptRow').slice(0,60));
  // ---- Listen deck: each item gets a talker; replay keeps it
  w.location.hash='#listen';await wait(60);const n0=calls.length;click('#playB');await wait(30);const a1=calls.slice(n0).find(c=>c.startsWith('as:'));click('#playB');await wait(30);const a2=calls.slice(n0).filter(c=>c.startsWith('as:'));
  console.log('listen talker:',a1,'| replay same:',a2.length===2&&a2[0]===a2[1]);if(!a1)fail('listen deck did not use speakAs');
  // ---- Fix-it A/B on the on-device engine (pcm available)
  w.location.hash='#speak/fix';await wait(80);click('[data-fx="是:0"]');await wait(60);click('#fxNext');await wait(40);
  for(let i=0;i<6;i++){click(d.querySelector('[data-fxo="0"]'));await wait(20);click('#fxPickNext');await wait(20)}
  console.log('step3:',txt('#rPractice .fxsteps span.now'));
  click('#fxMic');await wait(30);const u=utter(["4"],{chars:["是"]});ev('asrx',JSON.stringify({text:'是',tokens:['是'],timestamps:[],probs:[],conf:0.9}));ev('pcm',u.b64);ev('final','是');ev('end','');await wait(60);
  console.log('after take:',txt('#rPractice .verdict'),'|',[...d.querySelectorAll('#rPractice [data-fxself]')].map(b=>b.textContent).join(' / '));
  if(!/Listen back/.test(txt('#rPractice .verdict')))fail('A/B prompt missing');
  const sp0=calls.length;click('#fxAB');await wait(50);console.log('playing:',txt('#fxAB'),'| spoke model:',calls.slice(sp0).some(c=>c.startsWith('speak:是')));
  ev('tts','speaking');ev('tts','idle');await wait(900);console.log('after sequence: button:',txt('#fxAB')||'(gone)');
  click('[data-fxself="1"]');await wait(40);console.log('verdict now:',txt('#rPractice .verdict'),'| note:',[...d.querySelectorAll('#rPractice p.hint')].map(p=>p.textContent).filter(x=>/agree|thought/.test(x)).join(''));
  if(!/Clean/.test(txt('#rPractice .verdict')))fail('verdict after self-judgement');
  const wk=JSON.parse(w.localStorage.getItem('hsk-reader-v1')).wk;const day=Object.keys(wk).sort().pop();console.log('ab log:',JSON.stringify(wk[day]));if(!(wk[day]['ab:n']===1&&wk[day]['ab:agree']===1))fail('ab log');
  // a new take resets the comparison
  click('#fxMic');await wait(30);ev('asrx',JSON.stringify({text:'四',tokens:['四'],timestamps:[],probs:[],conf:0.9}));ev('pcm',u.b64);ev('final','四');ev('end','');await wait(60);console.log('new take:',txt('#rPractice .verdict').slice(0,30));
  click('[data-fxself="0"]');await wait(40);console.log('second verdict:',txt('#rPractice .verdict').slice(0,40),'| note:',[...d.querySelectorAll('#rPractice p.hint')].map(p=>p.textContent).filter(x=>/agree|thought/.test(x)).join('').slice(0,60));
  // without a recording (Google engine, no pcm) the verdict shows at once
  click('#fxMic');await wait(30);ev('final','是');ev('end','');await wait(60);console.log('no pcm → verdict at once:',txt('#rPractice .verdict').slice(0,20));
  console.log('errors:',errs);
})();
