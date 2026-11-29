/* ---------- Acoustic tone / sound check: charsiu frame-level phone posteriors fused with the pitch verdict ---------- */
/* charsiu's phone set: initials (b…s, zh ch sh r) and tonal finals in its own spelling (iou, ui, un, v, ve, iii for zhi/chi/shi/ri, ii for zi/ci/si).
   The labels are lexical tones (dictionary tone 3 even where sandhi makes it tone 2), so the acoustic verdict is read against the lexical tone. */
const CS_T={ju:"jv",qu:"qv",xu:"xv",jue:"jve",que:"qve",xue:"xve",quan:"qvan",xuan:"xvan",juan:"jvan",qun:"qvn",xun:"xvn",jun:"jvn",yuan:"van",yue:"ve",yun:"vn",you:"iou",yan:"ian",yin:"in",wa:"ua",wo:"uo",wai:"uai",weng:"ueng",wang:"uang",wu:"u",yu:"v",yi:"i",yo:"io",ya:"ia",ye:"ie",yao:"iao",yang:"iang",ying:"ing",yong:"iong",wei:"ui",wan:"uan",wen:"un",zhi:"zhiii",chi:"chiii",shi:"shiii",zi:"zii",ci:"cii",si:"sii",lue:"lve",nue:"nve"};
const CS_CONS=["zh","ch","sh","b","p","m","f","d","t","n","l","g","k","h","j","q","x","r","z","c","s"];
function csSyl(py){
  let b=String(py||"").normalize("NFD").replace(/[\u0300\u0301\u0304\u030c]/g,"").normalize("NFC").toLowerCase().replace(/ü/g,"v").replace(/u:/g,"v").replace(/[^a-z]/g,"");
  if(!b)return null;b=CS_T[b]||b;
  if(b==="ri")return{ini:"r",fin:"iii"};if(b==="er"||b==="r")return{ini:"",fin:"e",er:true};
  let ini="";for(const c of CS_CONS)if(b.startsWith(c)){ini=c;break}
  let fin=b.slice(ini.length);if(fin==="iu")fin="iou";if(/^[jqx]$/.test(ini)&&/^u/.test(fin))fin="v"+fin.slice(1);
  return{ini,fin};
}
/* back to a pinyin spelling the learner recognises */
const CS_BACK={iou:"iu",iii:"i",ii:"i"};const CS_Y={i:"yi",in:"yin",ing:"ying",ia:"ya",ie:"ye",iao:"yao",iou:"you",ian:"yan",iang:"yang",iong:"yong",io:"yo",u:"wu",ua:"wa",uo:"wo",uai:"wai",ui:"wei",uan:"wan",un:"wen",uang:"wang",ueng:"weng",v:"yu",ve:"yue",van:"yuan",vn:"yun"};
function csToPy(ini,fin,tone){let base;if(!ini)base=CS_Y[fin]||fin;else{let f=CS_BACK[fin]||fin;if(/^[jqxy]$/.test(ini))f=f.replace(/^v/,"u");base=ini+f}base=base.replace(/v/g,"ü");return pyWithTone(base,tone)}
const csIsFinal=t=>/^[a-z]+[1-5]$/.test(t),csIsInitial=t=>/^[a-z]+$/.test(t)&&CS_CONS.includes(t);
/* per aligned syllable: tone distribution over its vowel part, the initial and final heard, from the frame posteriors */
function acousticSyllables(tn,ivs){
  if(!tn||!tn.tone||!tn.runs)return null;const ms=tn.ms||10,sc=10/ms;const T=tn.n;
  return ivs.map(iv=>{const a=Math.max(0,Math.round(iv.a/sc)),b=Math.min(T,Math.round(iv.b/sc));if(b-a<3)return null;
    const from=a+Math.round((b-a)*0.3);const acc=[0,0,0,0,0];let n=0;for(let f=from;f<b;f++){for(let t=0;t<5;t++)acc[t]+=tn.tone[5*f+t];n++}
    let best=0;for(let t=1;t<5;t++)if(acc[t]>acc[best])best=t;const conf=n?acc[best]/n/100:0;const second=acc.map((v,i)=>i===best?-1:v).reduce((m,v)=>Math.max(m,v),-1);const margin=n?(acc[best]-second)/n/100:0;
    const mid=a+Math.round((b-a)*0.5);let ini=null,fin=null;
    tn.runs.forEach(r=>{const [tok,s,e,p]=r;const o1=Math.max(s,a),o2=Math.min(e,b);if(o2-o1<2)return;
      if(csIsInitial(tok)){const ov=Math.min(e,mid)-Math.max(s,a);if(ov>=2&&p>=0.5&&(!ini||ov>ini.ov))ini={tok,ov,p}}
      else if(csIsFinal(tok)){const ov=o2-o1;if(p>=0.4&&(!fin||ov>fin.ov))fin={tok:tok.slice(0,-1),tone:+tok.slice(-1),ov,p}}});
    return{t:best+1,conf:+conf.toFixed(2),margin:+margin.toFixed(2),ini,fin}});
}
/* fuse with the pitch verdicts; tones[k].ok / closest may change, seg lists initial/final substitutions */
function acousticFuse(ac,ck,tones){
  const seg=[];
  tones.forEach((t,k)=>{const a=ac[k];if(!a)return;const lex=ck.syl[k].tone||0;const expT=lex===0?5:lex;t.ac={t:a.t,conf:a.conf};
    const sandhi=lex===3&&t.exp==="2";const match=a.t===expT||(sandhi&&a.t===2);
    const strong=a.conf>=0.6&&a.margin>=0.25;
    if(t.ok===true){if(strong&&!match&&a.conf>=0.8){t.ok=null;t.note="pitch and ear disagree"}}
    else if(t.ok===false){if(match&&a.conf>=0.7){t.ok=null;t.note="pitch says "+t.closest+", ear says "+String(lex).replace("0","neutral")}else if(strong&&!match&&String(a.t===5?0:a.t)!==t.closest)t.closest=String(a.t===5?0:a.t)}
    else{if(strong){t.ok=match;if(!match)t.closest=String(a.t===5?0:a.t)}}
    const cs=csSyl(ck.syl[k].py);if(!cs)return;
    if(a.ini&&cs.ini&&a.ini.tok!==cs.ini&&a.ini.p>=0.6)seg.push({k,ch:ck.syl[k].ch,kind:"ini",exp:cs.ini,got:a.ini.tok,py:csToPy(a.ini.tok,cs.fin,lex||5)});
    else if(a.ini&&!cs.ini&&a.ini.p>=0.75&&a.ini.ov>=4)seg.push({k,ch:ck.syl[k].ch,kind:"ini",exp:"",got:a.ini.tok,py:csToPy(a.ini.tok,cs.fin,lex||5)});
    if(a.fin&&cs.fin&&a.fin.tok!==cs.fin&&a.fin.p>=0.6&&a.fin.ov>=5&&!(cs.er))seg.push({k,ch:ck.syl[k].ch,kind:"fin",exp:cs.fin,got:a.fin.tok,py:csToPy(cs.ini,a.fin.tok,lex||5)});
  });
  return seg;
}
function segLines(c){
  if(!c.seg||!c.seg.length)return[];
  return c.seg.slice(0,2).map(s=>`${s.ch} ${c.ck.syl[s.k].py} sounded like ${s.py}${s.kind==="ini"?(s.exp?" — initial "+s.exp+" came out as "+s.got:" — an extra "+s.got+" at the start"):" — final "+(CS_BACK[s.exp]||s.exp).replace(/v/g,"ü")+" came out as "+(CS_BACK[s.got]||s.got).replace(/v/g,"ü")}`);
}
function segChips(c){
  if(!c.seg||!c.seg.length)return"";
  return c.seg.filter(s=>{const w=c.ck.syl[s.k].ti!=null&&c.toks?c.toks[c.ck.syl[s.k].ti]:null;return w&&WORDS[w.h]}).slice(0,2).map(s=>{const w=c.toks[c.ck.syl[s.k].ti].h,ki=c.ck.syl[s.k].k,exp=(sylSplit(WORDS[w].p,[...w].length,w)||[])[ki]||"";if(!exp)return"";const type=fxType(exp,s.py);if(!type||type==="other")return"";return`<button class="chip sm fxchip" data-fxword="${esc(w)}" data-fxk="${ki}" data-fxexp="${esc(exp)}" data-fxgot="${esc(s.py)}">Fix ${esc(s.ch)}</button>`}).join("");
}
