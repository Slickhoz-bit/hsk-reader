const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.env.HSK_PAGE||'/home/claude/hsk-reader.html','utf8');const spoken=[];let voice='';
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){w.HSK_DOW=2;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};
  w.Android={hasRecognizer:()=>true,ttsReady:()=>true,startListen(){},stopListen(){},speak(t,r){spoken.push(t+'@'+r)},stopSpeak(){},installVoice(){},copy(){},speechCheck(){},systemDark:()=>false,setDark(){},
    voices:()=>JSON.stringify([{name:"cmn-cn-x-ccc-local",locale:"zh_CN",quality:400,network:false,current:true},{name:"cmn-cn-x-ddd-network",locale:"zh_CN",quality:500,network:true,current:false}]),setVoice(n){voice=n;return true},
    pageReady(){},checkUpdates(){},versionInfo:()=>'{"app":"1.9","page":4}',restart(){},openUrl(){},persist(){},loadPersisted:()=>'',exportBackup(){},importBackup(){}};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const click=el=>{if(typeof el==='string'){const x=d.querySelector(el);if(!x)throw new Error('missing '+el);el=x}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const txt=sel=>(d.querySelector(sel)||{textContent:'(none)'}).textContent.replace(/\s+/g,' ').trim();const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await wait(100);
  console.log('tour shown:',txt('#todayS .verdict'),'| buttons:',!!d.getElementById('tourPlace'));
  click('#tourTarget');console.log('after tour->target: editor open',!!d.querySelector('.tcard'),'| tline:',txt('.tline span'));
  click('[data-hskv="3"]');console.log('3.0 target text:',txt('.tline span'));
  w.location.hash='#read';await wait(50);console.log('3.0 chips:',txt('#lvChips'),'| card tag:',txt('#stage .lv'));
  click('[data-lv="3"]');console.log('after picking 3.0 L3 chips:',[...d.querySelectorAll('#lvChips .on')].map(x=>x.textContent).join(','),'| card tag now:',txt('#stage .lv'));
  click('[data-rm="story"]');console.log('story lib tags:',[...d.querySelectorAll('#rStory .lvb')].map(x=>x.textContent).join(' | '));
  click('[data-lv="7"]');console.log('7-9 selected:',[...d.querySelectorAll('#lvChips .on')].map(x=>x.textContent).join(','),'| stories:',d.querySelectorAll('#rStory .sc').length);
  click('[data-rm="dlpt"]');console.log('dlpt levels available:',[...d.querySelectorAll('#rDlpt [data-dlv]')].map(x=>x.textContent).join(','));
  click('[data-rm="sent"]');
  w.location.hash='';await wait(50);if(!d.querySelector('.tcard'))click('#tgtEdit');click('[data-hskv="2"]');console.log('back to 2.0:',txt('.tline span'));w.location.hash='#progress';await wait(50);console.log('progress rows (2.0):',[...d.querySelectorAll('#rows .row b')].map(x=>x.textContent).join(','));w.location.hash='';await wait(50);if(!d.querySelector('.tcard'))click('#tgtEdit');click('[data-hskv="3"]');w.location.hash='#progress';await wait(50);console.log('progress rows (3.0):',[...d.querySelectorAll('#rows .row')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).join(' | '));w.location.hash='';await wait(50);if(!d.querySelector('.tcard'))click('#tgtEdit');click('[data-hskv="2"]');
  // voice & speed
  w.location.hash='#progress';await wait(50);
  console.log('voice row visible:',!d.getElementById('voiceRow').hidden,'| options:',[...d.querySelectorAll('#voiceSel option')].map(o=>o.textContent).join(' | '),'| selected:',d.getElementById('voiceSel').value);
  const sel=d.getElementById('voiceSel');sel.value='cmn-cn-x-ddd-network';sel.dispatchEvent(new w.Event('change',{bubbles:true}));
  console.log('setVoice called with:',voice,'| spoke test:',spoken[spoken.length-1]);
  click('[data-rate="1.15"]');console.log('rate chips on:',txt('#rateSeg .on'),'| spoke at:',spoken[spoken.length-1]);
  w.location.hash='#listen';await wait(50);click('#playB');console.log('listen play rate:',spoken[spoken.length-1].split('@')[1]);click('#slowB');console.log('slow rate:',spoken[spoken.length-1].split('@')[1]);
  console.log('errors:',JSON.stringify(errs));process.exit(errs.length?1:0);
})().catch(e=>{console.log('EXC',e);process.exit(1)});
