// Speak › Tone map: Tonal content — character SRS by frequency, word tone rounds, sandhi round (spoken tones), listening rounds
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const calls=[];
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_UNLOCK=true;w.HSK_DOW=2;w.localStorage.setItem('hsk-reader-v1',JSON.stringify({v:1,t:1,cards:{},words:{},tn:{cards:{"是":{r:2,i:3,e:2.5,d:0,n:2,m:0},"的":{r:9,i:40,e:2.8,d:99999,n:9,m:0},"<x>":{r:1},"一":{r:1,i:1,e:"bad",d:1,n:1,m:0,k:1},"人":{r:6,i:30,e:2.6,d:5,n:6,m:0}},nd:{day:0,n:7},set:{pool:777,per:7},extra:-3},set:{lv:[1,2],hskv:"3",per:10,tour:true,py:true,ws:"say",saysub:"chars"}}));w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.requestAnimationFrame=f=>setTimeout(f,0);
  w.HTMLCanvasElement.prototype.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},fillRect(){},arc(){},fill(){},measureText:()=>({width:10})});
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(t){calls.push('speak:'+t)},speakAs(t,r,p,v){calls.push('as:'+t)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){}}}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=sel=>{const x=typeof sel==='string'?d.querySelector(sel):sel;if(!x)throw new Error('missing '+sel);x.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));const fail=m=>{console.log('FAIL',m);process.exitCode=1};
const state=()=>JSON.parse(w.localStorage.getItem('hsk-reader-v1'));
(async()=>{
  await wait(100);w.location.hash='#speak/chars';await wait(80);w.save();
  // ---- data
  const D=w.tnData();console.log('data: chars',D.chars.length,'words',D.words.length,'sandhi',D.sandhi.yi.length,D.sandhi.bu.length,D.sandhi.t33.length);
  if(D.chars.length!==3000||D.words.length<2190||D.sandhi.yi.length!==90||D.sandhi.bu.length!==65||D.sandhi.t33.length!==160)fail('data counts');
  let badR=0;D.chars.forEach(c=>{if(!c.rs.length||c.rs.some(r=>!(r.t>=1&&r.t<=5)||/[0-9]/.test(r.py)))badR++});D.words.forEach(wd=>{if(wd.t.length!==wd.ps.length||wd.ps.some((r,k)=>r.t!==+wd.t[k]&&!(r.t===5&&wd.t[k]==='5')))badR++});
  console.log('bad readings:',badR,'| 的:',JSON.stringify(D.chars[0]),'| first word:',JSON.stringify(D.words[0]));if(badR)fail('readings');
  if(D.chars[0].h!=='的'||D.chars[0].rs[0].py!=='de'||D.chars[0].rs[1].py!=='dí')fail('numeric→marked pinyin');
  const nv=D.chars.find(c=>c.h==='女'),lv=D.chars.find(c=>c.h==='绿');console.log('ü:',nv&&nv.rs[0].py,lv&&lv.rs.map(r=>r.py).join('/'));
  const hasU=py=>/u\u0308/.test(py.normalize('NFD'));if(!nv||!hasU(nv.rs[0].py)||nv.rs[0].t!==3||!lv||lv.rs.length!==1||!hasU(lv.rs[0].py))fail('ü must survive and duplicate readings collapse');
  // dictionary-mode word items accept the spoken sandhi tone, erhua syllables are skipped
  const yg=D.words.find(x=>x.h==='一个'),its=w.tnWordItems(yg);console.log('一个 items:',its.map(i=>i.ch+':'+i.exp+'/'+JSON.stringify(i.alts)).join(' '));
  if(!its[0].alts.includes(2))fail('一 before 4th should accept 2');
  const ky=D.words.find(x=>x.h==='可以');if(ky&&!w.tnWordItems(ky)[0].alts.includes(2))fail('3+3 should accept 2');
  const er=D.words.find(x=>/儿$/.test(x.h)&&[...x.h].length===2&&/^r$/i.test(x.ps[1].py.normalize('NFD').replace(/[\u0300-\u036f]/g,'')));if(er&&w.tnWordItems(er).length!==1)fail('erhua 儿 should not be asked');
  // sandhi items: dictionary tone and pinyin kept for the record
  const jb=D.sandhi.t33[0],sit=w.tnWordItems(jb,jb.st);console.log('sandhi item:',sit[0].ch,sit[0].exp,sit[0].dictT,sit[0].dictPy);if(sit[0].exp!==2||sit[0].dictT!==3||!sit[0].dictPy)fail('sandhi item fields');
  // ---- state validation
  const st=state().tn;console.log('tn after validState:',JSON.stringify(st).slice(0,200));
  if(st.cards['<x>']||st.cards['一'].e!==2.5||st.cards['一'].k!==true||st.set.pool!==1000||st.set.per!==10||st.extra!==0)fail('validState tn');
  // ---- cards + counts (day rolled over, so new today resets to 0)
  const heads=[...d.querySelectorAll('#rPractice .cmph')].map(x=>x.textContent.trim());console.log('cards:',heads.join(' | '));
  ['Character tones','Word tones','Tone sandhi','Listening'].forEach(h=>{if(!heads.includes(h))fail('card '+h)});
  const stats=[...d.querySelectorAll('#rPractice .stats .stat b')].map(b=>b.textContent);console.log('stats due/new/mastered/studied:',stats.join(' '));
  if(stats[0]!=='2'||stats[1]!=='0/10'||stats[2]!=='3'||stats[3]!=='4')fail('counts (是 and interval-mastered 人 due, 的 一 人 mastered)');
  if(!/Start · 12/.test(txt('#tnStart')))fail('start count = 2 due + 10 new');
  // ---- SRS round
  click('#tnStart');await wait(30);const n0=+((txt('#rPractice .meta').match(/of (\d+)/)||[])[1]||0);console.log('srs round:',txt('#rPractice .meta'));
  if(n0!==12||w.tfCur().ch!=='是')fail('due review first (是 due earlier than 人)');
  // wrong on 是 → requeued 3 later, card reset
  const wrongT=(w.tfCur().exp%5)+1;click(`[data-tft="${wrongT}"]`);await wait(10);console.log('verdict:',txt('#rPractice .verdict'),'| items now:',w.TF?'-':'', (txt('#rPractice .meta').match(/of (\d+)/)||[])[1]);
  const c是=state().tn.cards['是'];if(c是.r!==0||c是.i!==0||c是.e!==2.3||c是.m!==1)fail('wrong answer resets the card: '+JSON.stringify(c是));
  if(!/of 13/.test(txt('#rPractice .meta')))fail('miss should be requeued');
  click('#tfNext');await wait(10);
  if(w.tfCur().ch!=='人')fail('interval-mastered card still reviews');click(`[data-tft="${w.tfCur().exp}"]`);await wait(5);{const c=state().tn.cards['人'];if(c.i!==78||c.d!==state().tn.nd.day+78)fail('30-day card × 2.6 → 78: '+JSON.stringify(c))}click('#tfNext');await wait(10);
  // next three are new characters in frequency order (skipping 的/一 already studied) — 不 了 人? check they're new cards
  const nxt=w.tfCur();console.log('next:',nxt.ch,nxt.py,'| alts:',JSON.stringify(nxt.alts));if(state().tn.cards[nxt.ch])fail('new card expected');
  click(`[data-tft="${nxt.exp}"]`);await wait(10);const cn=state().tn.cards[nxt.ch];if(!cn||cn.r!==1||cn.i!==1||state().tn.nd.n!==1)fail('right on new: reps 1, ivl 1, new today 1: '+JSON.stringify(cn));
  click('#tfNext');await wait(10);
  // walk on: the requeued 是 must come back (graded as a relearn step: 1 day, no ease bonus); K masters the first fresh card after it
  let saw=false,kDone=false;for(let i=0;i<8&&w.tfCur();i++){const it=w.tfCur();
    if(it.ch==='是'&&it.again){saw=true;click(`[data-tft="${it.exp}"]`);await wait(5)}
    else if(saw&&!kDone&&!it.again){d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'k',bubbles:true}));await wait(10);console.log('K:',txt('#rPractice .verdict'));if(!/Marked mastered/.test(txt('#rPractice .verdict'))||!state().tn.cards[it.ch].k)fail('K should master');kDone=true}
    else{click(`[data-tft="${it.exp}"]`);await wait(5)}
    click('#tfNext');await wait(5)}
  console.log('requeued 是 seen:',saw,'| 是 after relearn:',JSON.stringify(state().tn.cards['是']));if(!saw||!kDone)fail('requeue / K');
  {const c=state().tn.cards['是'];if(c.r!==1||c.i!==1||c.e!==2.3||c.d!==state().tn.nd.day+1)fail('relearn: 1 day, no ease bonus')}
  click('#tfQuit');await wait(10);
  // multi-reading: 的 accepts dí
  // multi-reading characters are asked inside a word
  {let ctx=0;for(let i=0;i<6;i++){const it=w.tnCharItem('的');if(it.ctx&&it.word!=='的'&&it.ki!=null)ctx++}console.log('的 in context:',ctx,'of 6');if(ctx!==6)fail('multi-reading char should come with a word')}
  // ---- word round: 20 two-character words = 40 syllables, word on screen with target marked
  click('[data-tnword="2"]');await wait(20);console.log('word round:',txt('#rPractice .meta'),'| face:',d.querySelector('#rPractice .big').innerHTML.slice(0,80));
  const wn=+((txt('#rPractice .meta').match(/of (\d+)/)||[])[1]||0);if(wn<36||wn>40||!d.querySelector('.tfw .t'))fail('word round shape');
  for(let i=0;i<60&&w.tfCur();i++){click(`[data-tft="${w.tfCur().exp}"]`);await wait(3);click('#tfNext');await wait(3)}
  console.log('word round done:',txt('#rPractice .verdict'));if(!new RegExp(wn+' of '+wn).test(txt('#rPractice .verdict')))fail('word round finish');click('#tfClose');await wait(10);
  // ---- sandhi: spoken tones, rule shown
  click('[data-tnsandhi="yi"]');await wait(20);let noteSeen=false,spokenOK=false;
  for(let i=0;i<200&&w.tfCur();i++){const it=w.tfCur();if(it.ch==='一'){if(it.exp!==1)spokenOK=true;click(`[data-tft="${it.exp}"]`);await wait(3);if(/一 is said/.test(txt('#rPractice .tip')))noteSeen=true}else{click(`[data-tft="${it.exp}"]`);await wait(3)}click('#tfNext');await wait(3)}
  console.log('sandhi: spoken tones asked:',spokenOK,'| rule shown:',noteSeen);
  if(d.querySelector('#tfClose'))click('#tfClose');else click('#tfQuit');await wait(10);
  click('[data-tnsandhi="t33"]');await wait(20);{const it=w.tfCur();const before=JSON.stringify((state().tc.c||{})[it.ch]||null);click(`[data-tft="${it.dictT}"]`);await wait(10);w.save();const after=JSON.stringify((state().tc.c||{})[it.ch]||null);console.log('dictionary answer in sandhi round:',txt('#rPractice .verdict').slice(0,40),'| record unchanged:',before===after);if(before!==after)fail('sandhi dictionary answer must not log a miss');if(/^Right/.test(txt('#rPractice .verdict')))fail('sandhi round should still mark the dictionary tone wrong');click('#tfNext');await wait(10)}if(!spokenOK||!noteSeen)fail('sandhi round');
  if(d.querySelector('#tfClose'))click('#tfClose');else click('#tfQuit');await wait(10);
  // ---- listening: plays, hides
  calls.length=0;click('[data-tnlisten="chars"]');await wait(350);console.log('listen:',txt('#rPractice .meta'),'| spoke:',calls.length,'| big:',txt('#rPractice .big'));
  if(!/30 characters by ear/.test(txt('#rPractice .meta'))||!calls.length||!/^？+$/.test(txt('#rPractice .big')))fail('listening round');
  click('#tfQuit');await wait(10);
  // ---- settings chips
  click('[data-tnpool="3000"]');await wait(10);click('[data-tnper="20"]');await wait(10);click('#tnMore');await wait(10);
  const s2=state().tn;console.log('settings:',s2.set.pool,s2.set.per,s2.extra);if(s2.set.pool!==3000||s2.set.per!==20||s2.extra!==10)fail('settings');
  // hub shows due
  w.location.hash='#today';await wait(30);w.location.hash='#speak';await wait(50);console.log('hub:',txt('.hub'));
  // Progress › Tones
  w.location.hash='#progress';await wait(60);console.log('prog tones:',txt('#tstats'),'|',txt('#tsum').slice(0,80));
  if(d.querySelectorAll('#tstats .stat').length!==4||!d.querySelector('#tsum [data-sub="chars"]'))fail('Progress tones panel');
  if(errs.length)fail('page errors '+errs.join(';'));
  console.log(process.exitCode?'FAILED':'all good');
})();
