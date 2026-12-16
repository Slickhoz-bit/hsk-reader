// OPI script builder: questions by level and topic in three wordings with pinyin, the learner's saved answer and its level meter,
// a practise run checked against that answer, Copy script, and the state surviving a reload (validState whitelist).
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function boot(state){
  const calls=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/#speak',beforeParse(w){w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
    w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
    w.localStorage.setItem('hsk-reader-v1',JSON.stringify(state||{v:1,t:1,cards:{},words:{},lc:{},set:{lv:[1,2],hskv:"3",per:10,tour:true,theme:"dark",saysub:"opi"},ph:{done:true}}));
    w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){calls.push('listen')},stopListen(){calls.push('stopListen')},speak(t){calls.push('speak:'+t)},speakAs(t){calls.push('speak:'+t)},stopSpeak(){},installVoice(){},copy(t){calls.push('copy');w.__copied=t},speechCheck(){},systemDark:()=>true,setDark(){},pageReady(){},persist(){},voices:()=>'[]',setVoice:()=>true,
      versionInfo:()=>JSON.stringify({app:"2.14",code:26,page:45}),checkUpdates(){},openUrl(){},installUpdate(){},updateInfo:()=>'{}',reminderStatus:()=>JSON.stringify({on:false,h:19,m:30,allowed:true}),setReminder(){},setReminderText(){},asrStatus:()=>'{}',driveState:()=>'null',driveClear(){}};}});
  const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
  const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
  const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
  return{w,d,errs,click,txt,calls,state:()=>JSON.parse(w.localStorage.getItem('hsk-reader-v1'))};
}
(async()=>{
  let B=boot();await wait(120);if(B.d.getElementById('tourSkip'))B.click('#tourSkip');
  B.w.location.hash='#speak';await wait(60);
  if(!B.d.querySelector('[data-saysub="opi"]'))fail('no OPI sub-tab');B.click('[data-saysub="opi"]');await wait(40);
  if(!B.d.querySelector('[data-opview="script"]'))fail('no Script builder chip on the OPI view');
  B.click('[data-opview="script"]');await wait(40);
  const n0=B.d.querySelectorAll('[data-osq]').length;console.log('default level',B.txt('[data-oslv].on'),'questions',n0);
  if(!n0)fail('no questions listed');
  // every question: three wordings, each with pinyin; key words; a textarea; a meter
  const q0=B.d.querySelector('[data-osq]');const ws=q0.querySelectorAll('.osw');
  console.log('first question:',q0.querySelector('.hint').textContent.trim().slice(0,60),'| wordings',ws.length,'| py:',ws[0].querySelector('small').textContent.slice(0,40));
  if(ws.length!==3)fail('a question does not have three wordings');
  if(!/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(ws[0].querySelector('small').textContent))fail('no pinyin under the wording');
  if(!q0.querySelector('.words .wd')||!q0.querySelector('textarea[data-osresp]')||!q0.querySelector('[data-osmeter] li'))fail('question card incomplete');
  // level + topic filters
  B.click('[data-oslv="2"]');await wait(30);const n2=B.d.querySelectorAll('[data-osq]').length;
  B.click('[data-ostop="travel"]');await wait(30);const nt=B.d.querySelectorAll('[data-osq]').length;
  console.log('level 2:',n2,'· travel only:',nt,'|',B.txt('[data-osq] .lv'));
  if(!(n2>0&&nt>0&&nt<n2))fail('level/topic filter did not narrow the list');
  if(!/ILR 2/.test(B.txt('[data-osq] .lv')))fail('level chip did not change the questions');
  // write an answer: meter ticks, state saved
  const ta=B.d.querySelector('textarea[data-osresp]');const qid=ta.dataset.osresp;
  const answer='去年夏天我和朋友去了上海旅行。我们先坐飞机到了浦东机场，然后坐地铁去市中心的酒店。第二天早上我们去了外滩，那里的风景非常漂亮，还照了很多照片。因为白天天气太热了，所以我们晚上才出去逛街。最后一天我买了很多礼物送给家人。这次旅行我觉得很难忘，以后我还想再去一次。';
  ta.value=answer;ta.dispatchEvent(new B.w.Event('input',{bubbles:true}));await wait(700);
  const meter=B.txt(`[data-osmeter="${qid}"]`);console.log('meter:',meter.slice(0,120));
  const okN=B.d.querySelectorAll(`[data-osmeter="${qid}"] li.ok`).length,allN=B.d.querySelectorAll(`[data-osmeter="${qid}"] li`).length;
  if(okN<allN)fail('a full level-2 narration does not tick every mark ('+okN+'/'+allN+')');
  if(!(B.state().os&&B.state().os.resp[qid]&&B.state().os.resp[qid].text===answer))fail('answer not saved');
  // practise: the phone asks a wording, listens, and checks the spoken answer against the key points
  B.click(`[data-ospr="${qid}"]`);await wait(50);
  if(!B.calls.some(c=>c.startsWith('speak:')))fail('practise did not speak a wording');
  // the TTS mock never reports done: speakThen falls back on its timer; wait for the recognizer
  for(let i=0;i<40&&!B.calls.includes('listen');i++)await wait(200);
  if(!B.calls.includes('listen'))fail('practise did not start listening');
  B.w.__nativeEvent('final','去年我去了上海，坐飞机到浦东机场，然后去了外滩，风景很漂亮，买了礼物，很难忘');B.w.__nativeEvent('end','');await wait(450);
  // a short answer keeps listening once; feed the end of it
  if(B.calls.filter(c=>c==='listen').length>1){B.w.__nativeEvent('final','天气很热，晚上才出去逛街');B.w.__nativeEvent('end','');await wait(450)}
  if(B.calls.filter(c=>c==='listen').length>2){B.w.__nativeEvent('final','以后还想再去');B.w.__nativeEvent('end','');await wait(60)}
  const res=B.txt('.osprac');console.log('practise:',res.slice(0,140));
  if(!/Your key points · \d+ of \d+/.test(res))fail('no key-point check after practise');
  const m=res.match(/(\d+) of (\d+)/);if(m&&+m[1]<3)fail('too few key points matched: '+m[0]);
  if(!(B.state().os.prac[qid]&&B.state().os.prac[qid].n===1))fail('practise result not saved');
  // copy script
  B.click('[data-oscopy]');await wait(20);console.log('copied:',(B.w.__copied||'').split('\n').slice(0,3).join(' | '));
  if(!B.calls.includes('copy')||!/OPI script · ILR 2/.test(B.w.__copied||'')||!(B.w.__copied||'').includes(answer))fail('Copy script missing');
  if(B.errs.length)fail('errors '+B.errs.join('; '));
  /* ---- reload: level, topics, answers and practise results survive validState ---- */
  const st=B.state();let C=boot(st);await wait(120);C.w.location.hash='#speak';await wait(60);C.click('[data-saysub="opi"]');await wait(40);
  const kept=C.state().os;console.log('after reload: lv',kept&&kept.lv,'topics',kept&&kept.topics,'answers',kept&&Object.keys(kept.resp).length,'prac',kept&&Object.keys(kept.prac).length,'| jc/drive kept:',!!C.state().jc===!!st.jc,!!C.state().drive===!!st.drive);
  if(!kept||kept.lv!=='2'||!kept.topics.includes('travel')||!kept.resp[qid]||!kept.prac[qid])fail('script state lost on reload');
  if(!/ILR 2/.test(C.txt('[data-osq] .lv')))fail('script view not restored');
  // the jc / drive blocks are kept too
  st.jc={day:1,ta:0.9,fa:0.05,n:100,nw:20,bias:[]};st.drive={sessions:2,min:30,phrases:12,ok:8};let D=boot(st);await wait(120);
  if(!D.state().jc||!D.state().drive||D.state().drive.sessions!==2)fail('jc/drive dropped by validState');
  if(C.errs.length||D.errs.length)fail('errors(reload) '+C.errs.concat(D.errs).join('; '));
  console.log(process.exitCode?'FAILED':'all good');process.exit(process.exitCode||0);
})();
