// OPI script builder: questions by level and topic in three wordings with pinyin, the learner's saved answer and its level meter,
// a practise run checked against that answer, Copy script, and the state surviving a reload (validState whitelist).
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');
const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function boot(state){
  const calls=[];
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/#speak',beforeParse(w){w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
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
  const n0=B.d.querySelectorAll('[data-osq]').length;console.log('default level',B.txt('[data-oslv].on'),'questions',n0,'| first fn:',B.txt('[data-osq] .lv'));
  if(!n0)fail('no questions listed');
  // phased: a new account starts at ILR 1 with the higher levels locked; the first questions are "describe"
  if(!/1$/.test(B.txt('[data-oslv].on').replace(/[^0-9+]/g,'')))fail('new account did not start at ILR 1');
  if(!B.d.querySelector('[data-oslv="2"]').classList.contains('dim'))fail('ILR 2 not locked for a new account');
  if(!/Describe/.test(B.txt('.osq .osqh small')))fail('level does not open with describe questions');
  B.click('[data-oslv="2"]');await wait(30);console.log('locked tap:',B.txt('#osMsg').slice(0,80));
  if(!/Opens when ILR 1\+ is 60% answered/.test(B.txt('#osMsg'))||B.d.querySelectorAll('[data-osq]').length!==n0)fail('locked level opened or gave no gate text');
  // every wording names what it tests and the time frame it asks about
  // accordion: nothing opens by itself; the next unanswered card is outlined, a tap opens it
  if(B.d.querySelector('.osq.open'))fail('a question card opened by itself');
  const nextCard=B.d.querySelector('.osq.next');if(!nextCard)fail('the next unanswered card is not marked');
  B.click('.osq.next .osqh');await wait(30);
  const openCard=B.d.querySelector('.osq.open');if(!openCard)fail('tapping the row did not open the card');
  const tagEls=openCard?openCard.querySelectorAll('.osw .ostags'):[];if(tagEls.length!==3)fail('tags missing on some wordings of the open card');
  if(!openCard||!openCard.querySelector('em.tf'))fail('time-frame tag missing');
  console.log('tags on first wording:',tagEls.length?tagEls[0].textContent.trim().slice(0,100):'(none)');
  // accordion: the other cards are compact rows; tapping a row opens it and closes the first
  const rows=B.d.querySelectorAll('.osq:not(.open) .osqh');if(rows.length!==n0-1)fail('closed cards are not compact rows ('+rows.length+')');
  B.click(rows[0]);await wait(30);if(B.d.querySelectorAll('.osq.open').length!==1||B.d.querySelector('.osq.open').dataset.osq!==rows[0].closest('.osq').dataset.osq)fail('accordion did not switch');
  B.click(B.d.querySelector('.osq:not(.open) .osqh'));await wait(30);
  // a learner with the vocabulary: level 2 opens on exposure alone
  B.w.HSK_KNOWN=2000;
  // every question: three wordings, each with pinyin; key words; a textarea; a meter
  const q0=B.d.querySelector('.osq.open');const ws=q0.querySelectorAll('.osw');
  console.log('first question:',q0.querySelector('.hint').textContent.trim().slice(0,60),'| wordings',ws.length,'| py:',ws[0].querySelector('small').textContent.slice(0,40));
  if(ws.length!==3)fail('a question does not have three wordings');
  if(!/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(ws[0].querySelector('small').textContent))fail('no pinyin under the wording');
  if(!q0.querySelector('.words .wd')||!q0.querySelector('textarea[data-osresp]')||!q0.querySelector('[data-osmeter] li'))fail('question card incomplete');
  if(!B.d.querySelector('#saySubs button.on')||!B.d.querySelector('.seg [data-opview]')||!B.d.querySelector('.seg [data-oslv]'))fail('sub-tabs or segmented controls missing');
  // level + topic filters
  B.click('[data-oslv="2"]');await wait(30);const n2=B.d.querySelectorAll('[data-osq]').length;
  B.click('[data-ostop="travel"]');await wait(30);const nt=B.d.querySelectorAll('[data-osq]').length;
  console.log('level 2:',n2,'· travel only:',nt,'|',B.txt('[data-osq] .lv'));
  if(!(n2>0&&nt>0&&nt<n2))fail('level/topic filter did not narrow the list');
  if(!B.d.querySelector('.osq.open'))B.click('.osq .osqh');await wait(30);
  if(!/2$/.test(B.txt('[data-oslv].on').replace(/[^0-9+]/g,''))||!/ILR 2|Explain how|Describe|Narrate/.test(B.txt('.osq.open')||''))fail('level chip did not change the questions');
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
  // the TTS mock never reports done: speakThen falls back on its timer; then the time-frame question comes before listening
  for(let i=0;i<40&&!B.d.querySelector('[data-ostf]');i++)await wait(200);
  if(!B.d.querySelector('[data-ostf]'))fail('no time-frame check before answering');
  if(B.calls.includes('listen'))fail('listening started before the time-frame check');
  if(B.d.querySelector('.osq.open .osw'))fail('the wordings are visible during the listening check');
  const truth=B.w.osTF(B.w.osQuestions().find(q=>q.id===qid),B.w.osPracState?0:0);
  B.click('[data-ostf="past"]');await wait(50);console.log('time frame picked past; feedback:',B.txt('.osprac').slice(0,90));
  if(!/✓ Yes|✗ No/.test(B.txt('.osprac')))fail('no feedback on the time-frame pick');
  for(let i=0;i<40&&!B.calls.includes('listen');i++)await wait(200);
  if(!B.calls.includes('listen'))fail('practise did not start listening after the time-frame check');
  B.w.__nativeEvent('final','去年我去了上海，坐飞机到浦东机场，然后去了外滩，风景很漂亮，买了礼物，很难忘');B.w.__nativeEvent('end','');await wait(450);
  // a short answer keeps listening once; feed the end of it
  if(B.calls.filter(c=>c==='listen').length>1){B.w.__nativeEvent('final','天气很热，晚上才出去逛街');B.w.__nativeEvent('end','');await wait(450)}
  if(B.calls.filter(c=>c==='listen').length>2){B.w.__nativeEvent('final','以后还想再去');B.w.__nativeEvent('end','');await wait(60)}
  const res=B.txt('.osprac');console.log('practise:',res.slice(0,140));
  if(!/Your key points · \d+ of \d+/.test(res))fail('no key-point check after practise');
  if(!/Time frame: (✓ right|✗ it was)/.test(res))fail('time-frame result missing from the summary');
  if(!(B.state().os.tf&&B.state().os.tf.n===1))fail('time-frame check not recorded');
  const m=res.match(/(\d+) of (\d+)/);if(m&&+m[1]<3)fail('too few key points matched: '+m[0]);
  if(!(B.state().os.prac[qid]&&B.state().os.prac[qid].n===1))fail('practise result not saved');
  // Done is final: no mic restart after the learner stops it
  B.click(`[data-ospr="${qid}"]`);for(let i=0;i<150&&!B.d.querySelector('[data-ostf]');i++)await wait(100);
  const l0=B.calls.filter(c=>c==='listen').length;B.click('[data-ostf="past"]');for(let i=0;i<80&&B.calls.filter(c=>c==='listen').length<=l0;i++)await wait(100);
  B.click('[data-osstop]');B.w.__nativeEvent('final','去年去了上海');B.w.__nativeEvent('end','');await wait(700);
  console.log('after Done: listens',B.calls.filter(c=>c==='listen').length-l0,'| result shown',!!B.d.querySelector('.osprac .heard'));
  if(B.calls.filter(c=>c==='listen').length>l0+1||!B.d.querySelector('.osprac .heard'))fail('Done did not end the practise');
  // leaving the view aborts a practise: start one, go to Read, come back — nothing live
  B.click(`[data-ospr="${qid}"]`);await wait(80);B.w.location.hash='#read';await wait(60);B.w.location.hash='#speak/opi';await wait(80);
  if(B.d.querySelector('.osprac'))fail('a practise survived navigation');
  // copy script
  B.click('[data-oscopy]');await wait(20);console.log('copied:',(B.w.__copied||'').split('\n').slice(0,3).join(' | '));
  if(!B.calls.includes('copy')||!/OPI script · ILR 2/.test(B.w.__copied||'')||!(B.w.__copied||'').includes(answer))fail('Copy script missing');
  // the interview structure, the tester's rules and the interview moves are on the page
  B.click('[data-osintro]');await wait(40);const intro=B.txt('.osphases');console.log('interview card:',intro.slice(0,70));
  if(!/Warm-up/.test(intro)||!/Probes/.test(intro)||!/Wind-down/.test(intro))fail('interview phases missing');
  if(!B.d.querySelector('[data-osay="请您再说一遍，好吗？"]'))fail('interview moves missing');
  B.click('[data-osintro]');await wait(30);if(B.d.querySelector('.osphases'))fail('interview card did not fold away');
  // mock interview: warm-up → level checks → probes → wind-down, each through the practise flow
  if(B.d.querySelector('[data-osclose]'))B.click('[data-osclose]');await wait(20);B.calls.length=0;
  B.click('[data-osmock]');await wait(80);
  const seqN=+((B.txt('#osMock .cmph').match(/of (\d+)/)||[])[1]||0);console.log('mock interview:',B.txt('#osMock .cmph'),'| questions in sequence',seqN,'| cards shown',B.d.querySelectorAll('[data-osq]').length);
  if(B.d.querySelectorAll('[data-osq]').length!==1)fail('a running mock should show only the current question');
  if(!/Mock interview · 1 of \d+ · Warm-up/.test(B.txt('#osMock .cmph')))fail('mock interview did not start with the warm-up');
  if(seqN<6||seqN>9)fail('mock sequence has an odd length: '+seqN);
  const until=async(f,ms)=>{for(let i=0;i<ms/100;i++){if(f())return true;await wait(100)}return f()};
  for(let step=0;step<seqN+1;step++){
    if(/Mock interview — done/.test(B.txt('#osMock .cmph')))break;
    if(!await until(()=>B.d.querySelector('[data-ostf]'),15000)){fail('mock step '+step+' never asked for the time frame');break}
    const before=B.calls.filter(c=>c==='listen').length;B.click('[data-ostf="now"]');
    if(!await until(()=>B.calls.filter(c=>c==='listen').length>before,8000)){fail('mock step '+step+' did not listen');break}
    for(let seg=0;seg<3;seg++){const n=B.calls.filter(c=>c==='listen').length;B.w.__nativeEvent('final','我每天早上七点起床，然后吃早饭，八点去上班，晚上回家做饭看电视，周末跟朋友一起去公园');B.w.__nativeEvent('end','');await wait(450);if(B.calls.filter(c=>c==='listen').length<=n)break}
    await until(()=>/Mock interview — done/.test(B.txt('#osMock .cmph'))||(B.d.querySelector('[data-ostf]')&&B.txt('#osMock .cmph').includes(' '+(step+2)+' of ')),12000);
  }
  console.log('mock result:',B.txt('#osMock .msg').slice(0,120));
  if(!/Mock interview — done/.test(B.txt('#osMock .cmph'))||!/Time frame right on \d+ of \d+/.test(B.txt('#osMock .msg')))fail('mock interview did not finish with a summary');
  B.click('[data-osmockstop]');await wait(30);
  if(B.errs.length)fail('errors '+B.errs.join('; '));
  /* ---- reload: level, topics, answers and practise results survive validState ---- */
  const st=B.state();let C=boot(st);await wait(120);C.w.HSK_KNOWN=2000;C.w.location.hash='#speak';await wait(60);C.click('[data-saysub="opi"]');await wait(40);
  const kept=C.state().os;console.log('after reload: lv',kept&&kept.lv,'topics',kept&&kept.topics,'answers',kept&&Object.keys(kept.resp).length,'prac',kept&&Object.keys(kept.prac).length,'| jc/drive kept:',!!C.state().jc===!!st.jc,!!C.state().drive===!!st.drive);
  if(!kept||kept.lv!=='2'||!kept.topics.includes('travel')||!kept.resp[qid]||!kept.prac[qid]||!(kept.tf&&kept.tf.n>=1))fail('script state lost on reload');
  if(!/2$/.test(C.txt('[data-oslv].on').replace(/[^0-9+]/g,'')))fail('script view not restored');
  // the jc / drive blocks are kept too
  st.jc={day:1,ta:0.9,fa:0.05,n:100,nw:20,bias:[]};st.drive={sessions:2,min:30,phrases:12,ok:8};st.learn={day:Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5),n:7,skip:["你好"],bonus:4};let D=boot(st);await wait(120);
  if(!D.state().jc||!D.state().drive||D.state().drive.sessions!==2)fail('jc/drive dropped by validState');
  if(!D.state().learn||D.state().learn.n!==7||D.state().learn.skip[0]!=='你好')fail('S.learn dropped by validState');
  // Prompts & role-plays is gated too: a fresh account sees the higher prompt levels locked
  let P=boot();await wait(120);if(P.d.getElementById('tourSkip'))P.click('#tourSkip');P.w.location.hash='#speak';await wait(60);P.click('[data-saysub="opi"]');await wait(40);
  if(P.d.querySelector('[data-opview="prompts"]'))P.click('[data-opview="prompts"]');await wait(40);
  const lv2=P.d.querySelector('[data-olv="2"]');console.log('prompts view: level 2 chip',lv2&&lv2.className,'| selected',P.txt('[data-olv].on'));
  if(!lv2||!lv2.classList.contains('dim'))fail('prompt level 2 not locked for a new account');
  P.click('[data-olv="2"]');await wait(30);if(!/Opens when/.test(P.txt('#opMsg'))||P.d.querySelector('[data-olv="2"].on'))fail('locked prompt level opened or gave no gate text');
  if(C.errs.length||D.errs.length)fail('errors(reload) '+C.errs.concat(D.errs).join('; '));
  console.log(process.exitCode?'FAILED':'all good');process.exit(process.exitCode||0);
})();
