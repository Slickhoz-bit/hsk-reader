// Speech lab → Send to Claude: auto-sampled readings, flag upgrades, GitHub contents PUT with a pasted token (never in the state/backups), unsent tracking, errors
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const st={lib:true,ready:false,fa:false,loading:false,installing:false,models:{},bytes:0};let engine="auto";const aligns=[];let exported=null;
const puts=[];let ghStatus=201;
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.scrollTo=()=>{};w.fetch=async(url,opt)=>{puts.push({url,method:opt.method,auth:opt.headers.Authorization,body:JSON.parse(opt.body)});if(ghStatus!==201)return{ok:false,status:ghStatus,json:async()=>({message:'Not Found'})};return{ok:true,status:201,json:async()=>({content:{path:'x'}})}};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){calls.push('stop')},speak(t,r){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(t){},speechCheck(){},systemDark:()=>false,setDark(){},
    asrStatus:()=>JSON.stringify(st),asrInstall(){calls.push('asrInstall');st.installing=true},asrRemove(){calls.push('asrRemove');st.models={};st.ready=false;st.fa=false},asrEngine(p){engine=p;calls.push('engine:'+p)},align(t){aligns.push(t)},exportBackup(j){calls.push('export');exported=j}}}});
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
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
(async()=>{
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  w.location.hash='#progress';await wait(30);click('#pyT');st.ready=true;st.fa=true;st.models={"asr-zh-14M":true,"fa-zh":true};
  // ---- auto sampling: with Math.random forced low every coached reading is sampled; forced high, none
  w.Math.random=()=>0.01;w.location.hash='#read';await wait(30);click('[data-rm="sent"]');await wait(20);
  click('#mic');const r1=readAloud(stageCard('#stage'),{});ev('align',r1.u.align);await wait(30);
  let L=JSON.parse(w.localStorage.getItem('hsk-lab-v1'));console.log('after one reading:',L.clips.map(c=>c.reason+':'+c.text).join(','));if(!(L.clips.length===1&&L.clips[0].reason==='auto'))fail('auto sample expected');
  console.log('chip still offered:',txt('#stage .labq'));if(!/Judged wrong/.test(txt('#stage .labq')))fail('auto sampling must not hide the flag chip');
  // flagging the same recording upgrades the auto clip instead of adding a second one
  click('#stage [data-lab]');click('#stage [data-labr="missed"]');await wait(10);L=JSON.parse(w.localStorage.getItem('hsk-lab-v1'));
  console.log('after flag:',L.clips.map(c=>c.reason+':'+c.text+(c.flagged?'(flagged)':'')).join(','),'|',txt('#stage .labq').slice(0,30));if(!(L.clips.length===1&&L.clips[0].reason==='missed'))fail('flag should upgrade the auto clip');
  w.Math.random=()=>0.99;click('#mic');const r2=readAloud(stageCard('#stage'),{prod:{0:"1"}});ev('align',r2.u.align);await wait(30);
  L=JSON.parse(w.localStorage.getItem('hsk-lab-v1'));console.log('random high → clips:',L.clips.length);if(L.clips.length!==1)fail('no sample when random is high');
  click('#stage [data-lab]');click('#stage [data-labr="right"]');await wait(10);
  // ---- Progress: no token yet → Send opens the token form; token saved outside the state
  w.location.hash='#progress';await wait(30);console.log('lab row:',txt('#labInfo').slice(0,80),'| tools:',txt('#labTools'));
  if(!/2 flagged \+ 0 sampled/.test(txt('#labInfo'))||!/2 not sent yet/.test(txt('#labInfo')))fail('lab row counts');
  click('#labSend');await wait(20);console.log('no token:',txt('#labMsg'),'| form shown:',!d.querySelector('#ghBox').hidden);if(d.querySelector('#ghBox').hidden)fail('token form should open');
  d.querySelector('#ghTok').value='github_pat_TEST123';d.querySelector('#ghForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait(10);
  console.log('saved:',txt('#labMsg'),'| key:',w.localStorage.getItem('hsk-gh-token'));
  if(w.localStorage.getItem('hsk-gh-token')!=='github_pat_TEST123'||w.localStorage.getItem('hsk-reader-v1').includes('TEST123'))fail('token must live outside the state');
  click('#bkFile');await wait(10);if(exported&&exported.includes('TEST123'))fail('backup must not carry the token');exported=null;
  // ---- send: one PUT to the lab-data branch with the unsent clips, base64 JSON
  click('#labSend');await wait(60);console.log('send msg:',txt('#labMsg'));const p=puts[0];console.log('PUT:',p&&p.url,'| branch:',p&&p.body.branch,'| auth ok:',p&&p.auth==='Bearer github_pat_TEST123','| msg:',p&&p.body.message);
  if(!p||!/api\.github\.com\/repos\/Slickhoz-bit\/hsk-reader\/contents\/lab\/\d{4}-\d\d-\d\d-[a-z0-9]+-[a-z0-9]+\.json$/.test(p.url)||p.body.branch!=='lab-data'||p.method!=='PUT')fail('PUT shape');
  const payload=JSON.parse(Buffer.from(p.body.content,'base64').toString('utf8'));console.log('payload:',payload.kind,'clips',payload.clips.length,'tone_p',Object.keys(payload.tone_p||{}).length,'dev',payload.dev,'| reasons',payload.clips.map(c=>c.reason).join(','));
  if(payload.clips.length!==2||!payload.tone_p||!payload.tone_p.okMargin||payload.clips.some(c=>!c.wav))fail('payload');
  console.log('after send:',txt('#labMsg').slice(0,60),'|',txt('#labInfo').slice(0,70));if(!/^Sent 2 recordings/.test(txt('#labMsg'))||!/all sent/.test(txt('#labInfo')))fail('sent message');
  if(!d.querySelector('#labSend').disabled)fail('Send should be disabled with nothing new');
  // a new recording → only it is sent next time
  w.Math.random=()=>0.01;w.location.hash='#read';await wait(30);click('#mic');const r3=readAloud(stageCard('#stage'),{});ev('align',r3.u.align);await wait(30);
  w.location.hash='#progress';await wait(30);click('#labSend');await wait(60);const p2=puts[1];const pl2=JSON.parse(Buffer.from(p2.body.content,'base64').toString('utf8'));console.log('second send clips:',pl2.clips.length,pl2.clips[0].reason);if(pl2.clips.length!==1)fail('only unsent clips go');
  // ---- errors surface; forget token
  ghStatus=404;w.Math.random=()=>0.99;w.location.hash='#read';await wait(30);click('#mic');const r4=readAloud(stageCard('#stage'),{prod:{1:"2"}});ev('align',r4.u.align);await wait(30);click('#stage [data-lab]');click('#stage [data-labr="pace"]');await wait(10);w.location.hash='#progress';await wait(30);click('#labSend');await wait(60);
  console.log('404:',txt('#labMsg').slice(0,90));if(!/HTTP 404/.test(txt('#labMsg'))||!/repository access/.test(txt('#labMsg')))fail('404 message');
  click('#labSetup');await wait(5);if(d.querySelector('#ghBox').hidden)fail('Token button should open the form');click('#ghForget');await wait(10);console.log('forget:',txt('#labMsg'),'| key:',w.localStorage.getItem('hsk-gh-token'));if(w.localStorage.getItem('hsk-gh-token'))fail('forget');
  // the export still works and never includes the token
  click('#labExport');await wait(10);if(!exported||exported.includes('TEST123'))fail('export');
  console.log('errors:',errs);if(errs.length)fail('page errors');
  console.log(process.exitCode?'FAILED':'all good');
})();
