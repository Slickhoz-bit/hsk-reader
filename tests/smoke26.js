// Tones › Which word: meaning-based minimal pairs (words differing only in tone), mixed into Hear rounds, logged as tone mix-ups
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{"买":{due:1,n:2},"练习":{due:1,n:1}},set:{lv:[1,2],hskv:"3",per:10,tour:true,py:true,ws:"say",saysub:"tones"}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(t){calls.push('speak:'+t)},speakAs(t,r,p,v){calls.push('as:'+t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){}}}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};
(async()=>{
  await wait(100);w.location.hash='#speak/tones';await wait(80);
  console.log('buttons:',[...d.querySelectorAll('#rPractice .tools button')].map(b=>b.textContent.trim()).join(' / '));
  if(!d.querySelector('#tdWord'))fail('Which word button missing');
  const groups=w.mpGroups();console.log('groups:',groups.length,'| sample:',groups.slice(0,3).map(g=>g.map(x=>x[0]+' '+x[1]).join('/')).join(' | '));
  if(groups.length<20)fail('too few minimal-pair groups');
  // every group: distinct pinyin among options, same toneless base
  let bad=0;groups.forEach(g=>{const base=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const bases=new Set(g.map(x=>base(x[1])));const pys=new Set(g.map(x=>x[1].toLowerCase()));if(bases.size!==1||pys.size!==g.length)bad++});console.log('ill-formed groups:',bad);if(bad)fail('groups must share a base and differ in pinyin');
  const multi=groups.filter(g=>[...g[0][0]].length>1).length;console.log('multi-syllable groups:',multi);
  // mpDiff on a two-syllable pair
  const dd=w.mpDiff(["练习","liànxí","to practice"],["联系","liánxì","connection"]);console.log('diff 练习/联系:',JSON.stringify(dd));if(dd.i!==0||dd.te!==4||dd.th!==2)fail('mpDiff');
  // ---- full Which-word round
  click('#tdWord');await wait(350);
  console.log('head:',txt('#rPractice .meta'),'| spoke:',calls.filter(c=>c.startsWith('as:')).length);
  if(!/Which word did you hear/.test(txt('#rPractice .meta')))fail('word round head');
  const opts=[...d.querySelectorAll('#rPractice .opt')];console.log('options:',opts.map(o=>o.textContent.replace(/\s+/g,' ').trim()).join(' | '));
  if(opts.length<2||opts.some(o=>/[āáǎàēéěèīíǐìōóǒòūúǔù]/.test(o.textContent)))fail('options must show hanzi+meaning, no pinyin before answering');
  // answer wrong on purpose: pick the option that is not the target (the target index is hidden; try each until a verdict says wrong)
  let wrongSeen=false,rightSeen=false;
  for(let i=0;i<10;i++){const os=[...d.querySelectorAll('#rPractice .opt')];click(os[i%os.length]);await wait(20);const v=txt('#rPractice .verdict');if(/^Right/.test(v))rightSeen=true;else{wrongSeen=true;if(i===0)console.log('wrong verdict:',v,'|',txt('#rPractice .tip').slice(0,120))}
    if(i===0&&!d.querySelector('#rPractice .opt small:last-child'))fail('pinyin should be revealed after answering');
    click('#tdNext');await wait(20)}
  console.log('round done:',txt('#rPractice .verdict'),'| right seen:',rightSeen,'wrong seen:',wrongSeen);
  if(!/of 10/.test(txt('#rPractice .verdict')))fail('round should finish');
  // logged
  const st=JSON.parse(w.localStorage.getItem('hsk-reader-v1'));const wk=Object.values(st.wk||{}).reduce((a,o)=>{Object.entries(o).forEach(([k,v])=>a[k]=(a[k]||0)+v);return a},{});
  console.log('wk:',JSON.stringify({mpn:wk['mp:n'],mpok:wk['mp:ok'],hearn:wk['hear:n']}),'| tone mix-ups:',JSON.stringify(st.tones&&st.tones.hear));
  if(wk['mp:n']!==10||!wk['hear:n'])fail('word items should log mp:n and hear:n');
  if(wrongSeen&&!Object.keys((st.tones||{}).hear||{}).length)fail('a wrong pick should record a tone mix-up');
  // ---- a Hear round mixes 4 word items in
  click('#tdHear');await wait(50);let kinds=0;for(let i=0;i<10;i++){if(/Which word/.test(txt('#rPractice .meta')))kinds++;const os=[...d.querySelectorAll('#rPractice .opt')];click(os[0]);await wait(15);click('#tdNext');await wait(15)}
  console.log('word items in a Hear round:',kinds);if(kinds!==4)fail('Hear round should include 4 word items');
  if(errs.length)fail('page errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
