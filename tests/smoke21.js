// Voice variety in tone drills (talker per item, speakAs on app 2.4) and the weekly focus card on Today
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const spoken=[];
function boot(nativeExtra,seed){
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);if(seed)w.localStorage.setItem('hsk-reader-v1',JSON.stringify(seed));
    w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
    w.Android=Object.assign({hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(t,r){spoken.push({t,r})},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},
      voices:()=>JSON.stringify([{name:"cmn-cn-x-ccc-local",locale:"zh_CN",quality:400,network:false,current:true},{name:"cmn-cn-x-ccd-local",locale:"zh_CN",quality:400,network:false,current:false},{name:"cmn-cn-x-cce-network",locale:"zh_CN",quality:500,network:true,current:false}]),setVoice:()=>true},nativeExtra||{})}});
  const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
  const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
  const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
  return{w,d,errs,click,txt,ev:(n,v)=>w.__nativeEvent(n,v)};
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  // ---- app 2.3 (no speakAs): setting shows "Needs app 2.4", drills use plain speak
  let {w,d,errs,click,txt}=boot({});
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  w.location.hash='#progress';await wait(30);console.log('2.3 chip:',txt('#hvptT'),'| disabled:',d.getElementById('hvptT').disabled);
  w.location.hash='#speak';await wait(60);click('[data-saysub="tones"]');await wait(20);click('#tdHear');await wait(400);
  console.log('2.3 hear item spoke via speak():',spoken.length>0,'| tag:',!!d.querySelector('#rPractice .vtag'));
  console.log('errors:',errs);
  // ---- app 2.4 (speakAs): talkers vary per item, stay fixed on replay
  const as=[];({w,d,errs,click,txt}=boot({speakAs(t,r,p,v){as.push({t,r,p,v})}}));
  await wait(100);if(d.getElementById('tourSkip'))click('#tourSkip');
  w.location.hash='#progress';await wait(30);console.log('2.4 chip:',txt('#hvptT'));
  w.location.hash='#speak';await wait(60);click('[data-saysub="tones"]');await wait(20);click('#tdHear');await wait(400);
  const first=as[as.length-1];console.log('item 1 talker:',first&&[first.v,first.p,first.r].join('/'),'| tag:',txt('#rPractice .vtag'));
  click('#tdPlay');const again=as[as.length-1];console.log('replay same talker:',again.v===first.v&&again.p===first.p&&again.r===first.r);
  click('#tdSlow');console.log('slow replay keeps voice/pitch, slower:',as[as.length-1].v===first.v&&as[as.length-1].p===first.p&&as[as.length-1].r<first.r);
  // answer a few items wrongly to feed the log, note the talkers
  const talkers=new Set();for(let i=0;i<6;i++){const opts=[...d.querySelectorAll('#rPractice [data-tdo]')];if(!opts.length)break;const wrong=opts.find(o=>o.dataset.tdo!==undefined);click(opts[opts.length-1]);await wait(20);click('#tdNext');await wait(350);const t=as[as.length-1];if(t)talkers.add([t.v,t.p,t.r].join('/'))}
  console.log('distinct talkers over 6 items:',talkers.size,'| no network voice used:',[...talkers].every(k=>!k.includes('network')));
  // turn variety off → plain speak
  w.location.hash='#progress';await wait(30);click('#hvptT');console.log('toggled:',txt('#hvptT'));
  const n0=as.length,s0=spoken.length;w.location.hash='#speak/tones';await wait(60);click(d.querySelector('#tdPlay')?'#tdPlay':'#tdHear');await wait(400);console.log('off → speakAs calls unchanged:',as.length===n0,'| speak used:',spoken.length>s0);
  // ---- weekly focus: log entries from this session show on Today
  w.location.hash='#today';await wait(30);console.log('focus card:',txt('#todayS .card.sum .cmph'),'|',txt('#todayS .card.sum').slice(0,160));
  const chips=[...d.querySelectorAll('#todayS .card.sum [data-go]')].map(c=>c.textContent+'→'+c.dataset.go+'/'+c.dataset.gm+'/'+c.dataset.sub);console.log('chips:',chips.join(' ; '));
  if(chips.length){click('#todayS .card.sum [data-go]');await wait(30);console.log('chip routed to:',w.location.hash,txt('#rPractice .meta').slice(0,40)||txt('#rPractice .cmph').slice(0,40))}
  // the log survives a backup round-trip
  const st=JSON.parse(w.localStorage.getItem('hsk-reader-v1'));console.log('wk days logged:',Object.keys(st.wk||{}).length,'| keys:',Object.values(st.wk||{}).map(o=>Object.keys(o).join(',')).join(' '));
  console.log('errors:',errs);
  // ---- seeded week: three focus lines with chips that route into the right exercise
  const dd=new Date(),tday=Math.floor((dd-dd.getTimezoneOffset()*6e4)/864e5);const wk={};wk[tday-1]={"tone:say:3>2":3,"fx:t3>2":2,"snd:ini:zh|z":3,"cad:paceSum":1.2,"cad:paceN":3,"coach:n":40,"coach:ok":33};wk[tday-20]={"tone:say:1>4":9};
  ({w,d,errs,click,txt}=boot({speakAs(){}},{v:1,t:1,cards:{},words:{},wk,fx:{items:{"妈:0":{h:"妈",k:0,type:"t3>2",exp:"mā",got:null,step:0,due:tday,n:1,pass:[]}},seen:{}},set:{tour:true,lv:[1]}}));
  await wait(100);w.location.hash='#today';await wait(30);
  console.log('seeded card:',txt('#todayS .card.sum').slice(0,400));
  const ch=[...d.querySelectorAll('#todayS .card.sum [data-go]')].map(c=>c.textContent+'→'+c.dataset.sub+(c.dataset.sndsel?'['+c.dataset.sndsel+']':''));console.log('chips:',ch.join(' ; '));
  const drill=d.querySelector('#todayS .card.sum [data-sndsel]');if(drill){click(drill);await wait(30);console.log('weak-spot chip →',w.location.hash,'| weak spot selected:',txt('#rPractice .weak .chip.on')||'(none)')}
  console.log('old week ignored (1>4 not shown):',!txt('#todayS .card.sum').includes('Tone 1 came out'));
  console.log('errors:',errs);
})();
