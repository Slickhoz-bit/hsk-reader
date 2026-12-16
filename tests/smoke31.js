// Judge check: the phone's voices as ground truth — synthToPcm requests, correct sentences pass, swapped tones are caught, results tallied and kept in the lab
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const st={lib:true,ready:false,fa:false,loading:false,installing:false,models:{},bytes:0};let engine="auto";const aligns=[];let exported=null;
const synths=[];const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){calls.push('stop')},speak(t,r){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(t){},speechCheck(){},systemDark:()=>false,setDark(){},
    asrStatus:()=>JSON.stringify(st),asrInstall(){calls.push('asrInstall');st.installing=true},asrRemove(){calls.push('asrRemove');st.models={};st.ready=false;st.fa=false},asrEngine(p){engine=p;calls.push('engine:'+p)},align(t){aligns.push(t)},exportBackup(j){calls.push('export');exported=j},synthToPcm(id,text,r,p,v){synths.push({id,text,r,p,v})},voices:()=>JSON.stringify([{name:'zh-a'},{name:'zh-b'}])}}});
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
/* synthesize what the mock TTS was asked for: correct tones for the characters, from the page's own pinyin */
function synthFor(req){const it=w.jcState().items.find(x=>x.id===req.id);const surf=it.surf.slice();if(it.wrongAt>=0)surf[it.wrongAt]=(it.wrongTone==="0"||it.wrongTone==="5")?"0a":it.wrongTone;const chars=[...it.spoken];
  const u=utter(surf,{chars});return{b64:u.b64,surf}}
(async()=>{
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  w.location.hash='#progress';await wait(40);console.log('row:',txt('#jcInfo').slice(0,60),'| button:',txt('#jcTools'));
  if(d.querySelector('#jcRow').hidden||!d.querySelector('#jcRun'))fail('judge-check row missing');
  click('#jcRun');await wait(30);console.log('started:',txt('#jcMsg').slice(0,50),'| first request:',JSON.stringify(synths[0]));
  if(!synths.length)fail('no synth request');
  // serve every request from the synthetic voice; the swapped items are spoken with the swapped character's tones
  let served=0;for(let guard=0;guard<40&&synths.length>served;guard++){const req=synths[served];const u=synthFor(req);ev('synth',JSON.stringify({id:req.id,sr:16000,pcm:u.b64}));served++;await wait(30)}
  await wait(50);console.log('served:',served,'| done:',txt('#jcMsg').slice(0,140));
  const items=served;const rightN=synths.filter(s=>s.id.startsWith('r')).length,wrongN=synths.filter(s=>s.id.startsWith('w')).length;console.log('items: right',rightN,'swapped',wrongN,'| talkers:',[...new Set(synths.map(s=>s.v+'/'+s.p+'/'+s.r))].join(' '));
  if(rightN<4||wrongN<2)fail('too few items');if(new Set(synths.map(s=>s.v)).size<2)fail('should use several voices');
  const m=txt('#jcMsg');const ta=+(m.match(/Correct sentences: (\d+)%/)||[])[1],caught=+(m.match(/Swapped tones: (\d+)%/)||[])[1];console.log('accepted',ta+'%','caught',caught+'%');
  if(!(ta>=85))fail('synthetic correct speech should mostly pass');if(!(caught>=60))fail('swapped tones should mostly be caught');
  console.log('table rows:',d.querySelectorAll('#jcReport tr').length-1,'| hint:',txt('#jcReport .hint').slice(0,80));
  // lab clips with tts reasons, wrongAt recorded; Send includes them
  const L=JSON.parse(w.localStorage.getItem('hsk-lab-v1'));const tts=L.clips.filter(c=>c.src==='jc');console.log('lab tts clips:',tts.length,'| reasons:',[...new Set(tts.map(c=>c.reason))].join(','),'| a wrong one:',JSON.stringify(tts.filter(c=>c.reason==='tts-wrong').map(c=>({wrongAt:c.wrongAt,swap:c.swap,ok:c.tones[c.wrongAt].ok}))[0]));
  if(tts.length!==items||!tts.some(c=>c.reason==='tts-wrong'&&c.wrongAt>=0&&c.swap))fail('lab clips');
  console.log('S.jc:',JSON.stringify(JSON.parse(w.localStorage.getItem('hsk-reader-v1')).jc));
  console.log('row after:',txt('#jcInfo').slice(0,70));if(!/Last check today/.test(txt('#jcInfo')))fail('row summary');
  console.log('errors:',errs);if(errs.length)fail('page errors');
  console.log(process.exitCode?'FAILED':'all good');
})();
