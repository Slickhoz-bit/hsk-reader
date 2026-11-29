/* ---------- Stage 2: tone verification from audio, tone-pair ladder, error registry and the Fix-it loop ---------- */
const TONE_MARK={a:"aāáǎà",e:"eēéěè",i:"iīíǐì",o:"oōóǒò",u:"uūúǔù","ü":"üǖǘǚǜ"};
function pyWithTone(base,t){base=pyBase(base).replace(/v/g,"ü");if(!t||t===5||t===0)return base;const i=base.includes("a")?base.indexOf("a"):base.includes("e")?base.indexOf("e"):base.includes("ou")?base.indexOf("o"):Math.max(...[..."iouü"].map(v=>base.lastIndexOf(v)));if(i<0)return base;const ch=base[i],row=TONE_MARK[ch];return row?base.slice(0,i)+row[t]+base.slice(i+1):base}
const TONE_NAME={1:"high level",2:"rising",3:"low (dipping)",4:"falling",0:"neutral"};
/* error-type registry: cue text (shown in full the first time), one-line reminder, gesture, minimal pairs [zh,py] × 2, feedback template */
const CUES={
"t2>3":{name:"Tone 2 heard as tone 3",cue:"Your tone 2 starts too low and sags before it rises, so it sounds like a third tone. Start in the MIDDLE of your voice, not the bottom, and climb like a short “huh?”.",line:"Tone 2: start mid, climb.",gest:"hand from chest to face",pairs:[["麻","má","马","mǎ"],["埋","mái","买","mǎi"],["无","wú","五","wǔ"],["言","yán","眼","yǎn"],["明天","míngtiān","每天","měitiān"]],fb:"Your {s} sagged like a third tone — start in the middle and climb."},
"t3>2":{name:"Tone 3 heard as tone 2",cue:"Your third tone rises too early or too far, so it sounds like a second tone. Third tone = drop into the bottom of your voice and stay there (creaky is fine). The rise only exists when you stop after it; before another syllable it just stays low.",line:"Tone 3: sink and stay low.",gest:"hand flat at the hip",pairs:[["马","mǎ","麻","má"],["买","mǎi","埋","mái"],["五","wǔ","无","wú"],["眼","yǎn","言","yán"],["每天","měitiān","明天","míngtiān"]],fb:"Your {s} climbed like a question — keep it low, right at the bottom of your voice."},
"t1>4":{name:"Tone 1 drops",cue:"English stressed words end with a pitch fall, so your level tone starts high and then drops. Hold a sung note — a doctor's “aaah” — the same pitch from start to finish, and keep holding it at the end of a sentence.",line:"Tone 1: hold one level note.",gest:"hand flat at face level, sliding sideways",pairs:[["妈","mā","骂","mà"],["汤","tāng","烫","tàng"],["书","shū","树","shù"],["东","dōng","动","dòng"],["吃","chī","赤","chì"]],fb:"Nice high start on {s} — now hold it level to the very end instead of letting it drop."},
"t2>1":{name:"Tone 2 flattened",cue:"You start high and stay high; the rise is missing. Start LOWER than feels natural — the middle of your voice — and slide up. The climb is the tone.",line:"Tone 2: begin lower, slide up.",gest:"hand from chest to face",pairs:[["麻","má","妈","mā"],["甜","tián","天","tiān"],["糖","táng","汤","tāng"],["回","huí","灰","huī"],["鞋","xié","些","xiē"]],fb:"Your {s} stayed high — begin lower and let it rise, like asking “huh?”"},
"t4":{name:"Tone 4 too weak",cue:"Your falling tone starts halfway down and only drifts. Start at the very TOP of your voice and drop fast, like a firm “No!” — short and decisive.",line:"Tone 4: top of the voice, drop fast.",gest:"hand chops from face to hip",pairs:[["要","yào","腰","yāo"],["去","qù","区","qū"],["卖","mài","买","mǎi"],["大","dà","搭","dā"],["看","kàn","刊","kān"]],fb:"Your {s} started halfway down — begin at the top and drop sharply."},
"t1":{name:"Tone 1 not level",cue:"Tone 1 is one steady high note from start to finish — no slide up, no drop. Think of the doctor's “aaah”.",line:"Tone 1: one steady high note.",gest:"hand flat at face level",pairs:[["妈","mā","麻","má"],["汤","tāng","糖","táng"],["书","shū","熟","shú"],["天","tiān","甜","tián"],["吃","chī","池","chí"]],fb:"Keep {s} on one high note from start to finish."},
"t3":{name:"Tone 3 shape",cue:"Third tone lives at the bottom of your voice: drop in and stay there. Only when the syllable is the last thing you say does it rise a little at the end.",line:"Tone 3: low, then stay low.",gest:"hand flat at the hip",pairs:[["马","mǎ","骂","mà"],["买","mǎi","卖","mài"],["眼","yǎn","燕","yàn"],["五","wǔ","雾","wù"],["好","hǎo","号","hào"]],fb:"Sink {s} to the bottom of your voice and stay there."},
"half3":{name:"Full third tone inside a word",cue:"Before another syllable the third tone is just LOW: drop and move on. The dip-and-rise only happens when it is the last thing you say (老。 but 老师). The slow dip makes the word sing-song and sounds like tone 2.",line:"Inside a word, tone 3 stays low.",gest:"hand flat at the hip, then straight on",pairs:[["老","lǎo","老师","lǎoshī"],["北京","běijīng","北","běi"],["美国","měiguó","美","měi"],["可是","kěshì","可","kě"],["我们","wǒmen","我","wǒ"]],fb:"In {w}, keep {s} low and short — the rise only happens when {s} ends the phrase."},
"sandhi33":{name:"Two third tones in a row",cue:"Rule: two third tones in a row — the first becomes a RISING second tone. 你好 is ní hǎo, 可以 is ké yǐ. (A third tone before any other tone stays low.)",line:"3+3: the first one rises.",gest:"hand up for the first, flat low for the second",pairs:[["你好","níhǎo","美国","měiguó"],["可以","kéyǐ","可是","kěshì"],["水果","shuíguǒ","水平","shuǐpíng"],["老虎","láohǔ","老师","lǎoshī"],["手表","shóubiǎo","手机","shǒujī"]],fb:"In {w}, the first syllable should rise — {s} becomes a second tone before another third tone."},
"neutral":{name:"Neutral tone too long",cue:"A neutral tone is half the length, no effort, no tune of its own — it falls off the previous syllable (low after tones 1, 2, 4; a little higher after 3). Tap it, don't say it.",line:"Neutral tone: short and light.",gest:"a quick flick of the hand",pairs:[["东西","dōngxi","东西","dōngxī"],["地方","dìfang","地方","dìfāng"],["妈妈","māma","妈","mā"],["桌子","zhuōzi","桌","zhuō"],["我们","wǒmen","我","wǒ"]],fb:"The {s} in {w} should be half as long and light — let it drop off the syllable before."},
"retro":{name:"s/z/c vs sh/zh/ch vs x/j/q",cue:"Three series, one English habit. s/z/c: tongue tip behind the lower teeth, flat, a thin hiss. zh/ch/sh/r: tip curled up and back, lips slightly out, a dark “sh”. j/q/x: tip DOWN behind the lower teeth, tongue body against the roof, big smile, a bright thin “sh”. Spelling tells you which: j/q/x only ever come before i or ü.",line:"Tip up (zh/ch/sh), flat (z/c/s), or down with a smile (j/q/x).",gest:"",pairs:[["四","sì","是","shì"],["细","xì","是","shì"],["子","zǐ","纸","zhǐ"],["三","sān","山","shān"],["从","cóng","虫","chóng"],["吃","chī","七","qī"]],fb:"Your {s} sounded like {g} — {hint}"},
"asp":{name:"Aspiration (the puff of air)",cue:"Chinese tells b/p, d/t, g/k, z/c, zh/ch, j/q apart by AIR, not voice. Hold your palm in front of your mouth: p, t, k, c, ch, q must move it; b, d, g, z, zh, j must not. Chinese b is the p in “spin”, not the b in “bin”.",line:"p/t/k/c/ch/q: a puff on your palm.",gest:"palm in front of the mouth",pairs:[["爸","bà","怕","pà"],["肚","dù","兔","tù"],["哥","gē","科","kē"],["在","zài","菜","cài"],["住","zhù","处","chù"],["鸡","jī","七","qī"]],fb:"Your {s} needed {more} air — {hint}"},
"umlaut":{name:"ü vs u",cue:"Say “ee”, freeze the tongue, then round the lips tightly as if whistling — nothing else moves. After j, q, x, y the u is ALWAYS ü. lü/nü keep the dots because lu/nu are different words.",line:"ü = “ee” with whistling lips.",gest:"lips rounded, tongue forward",pairs:[["绿","lǜ","路","lù"],["女","nǚ","努","nǔ"],["鱼","yú","无","wú"],["去","qù","处","chù"],["句","jù","住","zhù"],["雨","yǔ","五","wǔ"]],fb:"Your {s} had a plain “oo” — say “ee” first, then round your lips without moving the tongue."},
"ng":{name:"-n vs -ng",cue:"-n: the tongue tip touches the ridge behind the top teeth, mouth fairly closed, the a moves toward “e”. -ng: the tongue stays back, the tip never touches, mouth open “ah”, and it rings in the nose like “song”.",line:"-ng: tongue back, ring in the nose; -n: tip up front.",gest:"",pairs:[["反","fǎn","访","fǎng"],["班","bān","帮","bāng"],["分","fēn","风","fēng"],["心","xīn","星","xīng"],["人","rén","仍","réng"],["前","qián","墙","qiáng"]],fb:"At the end of {s}, {hint}"},
"apical":{name:"The “-i” after zh/ch/sh/r and z/c/s",cue:"There is no “ee” here. Keep the tongue exactly where the consonant was and just voice it: zi/ci/si is a buzzing “zzz”, zhi/chi/shi/ri an r-coloured hum with relaxed lips.",line:"zi/ci/si: hold the consonant and buzz — no “ee”.",gest:"",pairs:[["四","sì","细","xì"],["字","zì","记","jì"],["词","cí","七","qí"],["是","shì","戏","xì"],["吃","chī","七","qī"],["知","zhī","鸡","jī"]],fb:"In {s}, don't open to “ee” — hold the consonant position and buzz."},
"r":{name:"The r sound",cue:"Start from the buzz in English “measure”, curl the tongue tip back, and keep the lips relaxed — no rounding, no English r.",line:"r: the buzz of “measure”, tip curled, lips relaxed.",gest:"",pairs:[["热","rè","乐","lè"],["入","rù","路","lù"],["让","ràng","样","yàng"],["然","rán","言","yán"],["肉","ròu","漏","lòu"]],fb:"For {s}, start from the buzz in “measure” with the tongue tip curled back — no lip rounding."},
"e":{name:"e and o",cue:"e (哥/喝/车): say “uh” as in “the”, then pull the tongue back and up with the lips spread — a polite “ugh”. bo/po/mo/fo hide a w: “bwo”.",line:"e: tongue back, lips spread.",gest:"",pairs:[["喝","hē","呼","hū"],["乐","lè","路","lù"],["哥","gē","姑","gū"],["波","bō","不","bù"],["默","mò","木","mù"]],fb:"Your {s} sounded like “huh” — pull the tongue back and keep the lips unrounded."},
"er":{name:"er and 儿化",cue:"A relaxed “uh” that curls into an American r late — “her” without the h. In 这儿, the 儿 is not a syllable: just curl the tongue at the end of 这.",line:"er: “uh”, then curl late.",gest:"",pairs:[["二","èr","饿","è"],["儿","ér","鹅","é"],["耳","ěr","恶","ě"],["这儿","zhèr","这","zhè"]],fb:"For {s}, start with “uh” and curl the tongue only at the end."},
"ian":{name:"ian vs iang",cue:"ian rhymes with “yen”, mouth half closed; iang opens wide to “ah” and ends in the nose.",line:"ian = “yen”, iang = “yahng”.",gest:"",pairs:[["前","qián","墙","qiáng"],["年","nián","娘","niáng"],["先","xiān","香","xiāng"],["连","lián","凉","liáng"],["剪","jiǎn","讲","jiǎng"]],fb:"In {s}, aim for “yen”, not “yan”."},
"ou":{name:"ou vs uo",cue:"ou: start “oh” and close toward “oo”. uo: start rounded “oo” and open to “aw” — the lips move the opposite way.",line:"ou closes, uo opens.",gest:"",pairs:[["都","dōu","多","duō"],["走","zǒu","左","zuǒ"],["够","gòu","过","guò"],["楼","lóu","罗","luó"],["头","tóu","脱","tuō"]],fb:"{s} — {hint}"},
"iu":{name:"ui / iu / un hidden vowels",cue:"The hidden vowel comes back: ui is “way”, iu is “yo” (as in yo-yo), un is “wun”.",line:"ui = “way”, iu = “yo”, un = “wun”.",gest:"",pairs:[["水","shuǐ","书","shū"],["回","huí","胡","hú"],["六","liù","路","lù"],["牛","niú","奴","nú"],["对","duì","度","dù"]],fb:"{s} — the hidden vowel comes back: {hint}"},
"other":{name:"A different sound",cue:"Listen to the model and your own version back to back, copy the mouth shape, and say it slowly three times before putting it in a sentence.",line:"Copy the model's mouth shape.",gest:"",pairs:[],fb:"Your {s} sounded like {g} — listen to both and copy the mouth shape."},
};
const ASP_PAIRS={b:"p",p:"b",d:"t",t:"d",g:"k",k:"g",z:"c",c:"z",zh:"ch",ch:"zh",j:"q",q:"j"};
/* classify an expected / produced pinyin pair into an error type (produced may be a tone number for audio verdicts) */
function fxType(exp,got,ctx){
  const te=pyTone(exp),eb=pyBase(exp),ei=pyInitial(eb),ef=finalOf(exp);
  if(typeof got==="number"){const th=got;if(te===th)return null;if(ctx&&ctx.half&&te===3)return"half3";if(te===2&&th===3)return"t2>3";if(te===3&&th===2)return"t3>2";if(te===1&&th===4)return"t1>4";if(te===2&&th===1)return"t2>1";if(te===4)return"t4";if(te===1)return"t1";if(te===3)return"t3";if(te===2)return"t2>1";return"other"}
  if(!got)return"other";const th=pyTone(got),hb=pyBase(got),hi=pyInitial(hb),hf=finalOf(got);
  if(ei!==hi){if(ASP_PAIRS[ei]===hi)return"asp";if(/^(z|c|s|zh|ch|sh|j|q|x)$/.test(ei)&&/^(z|c|s|zh|ch|sh|j|q|x)$/.test(hi))return"retro";if(ei==="r"||hi==="r")return"r";return"other"}
  if(ef!==hf){if(/ü/.test(ef)||/ü/.test(hf)||(/^(u|un|uan)$/.test(ef)&&/^[jqxy]/.test(ei)))return"umlaut";if(ef.replace(/ng$/,"n")===hf.replace(/ng$/,"n"))return"ng";if(/^i$/.test(ef)&&/^(z|c|s|zh|ch|sh|r)$/.test(ei))return"apical";if((ef==="ian"&&hf==="iang")||(ef==="iang"&&hf==="ian"))return"ian";if(/^(ou|uo)$/.test(ef)&&/^(ou|uo)$/.test(hf))return"ou";if(/^(ui|iu|un)$/.test(ef))return"iu";if(/^er$/.test(ef))return"er";if(/^(e|o|uo)$/.test(ef)&&/^(e|o|u|uo)$/.test(hf))return"e";return"other"}
  if(te!==th)return fxType(exp,th,ctx);
  return null;
}
function fxHint(type,exp,got){const eb=pyBase(exp||""),ei=pyInitial(eb),ef=finalOf(exp||"");
  if(type==="retro")return/^(zh|ch|sh)/.test(ei)?"curl the tongue tip up and back and make it darker.":/^[jqx]/.test(ei)?"tongue tip down behind the lower teeth, big smile, bright and thin.":"tongue tip flat behind the lower teeth, a thin hiss.";
  if(type==="asp")return/^(p|t|k|c|ch|q)$/.test(ei)?"push a puff you could feel on your hand.":"no puff at all — like the p in “spin”.";
  if(type==="ng")return/ng$/.test(ef)?"keep the tongue back and let it ring in the nose — don't let the tip touch.":"touch the tongue tip to the ridge behind your top teeth.";
  if(type==="ou")return ef==="ou"?"start “oh” and close toward “oo”.":"start rounded “oo” and open out — “dwaw”, not “doh”.";
  if(type==="iu")return ef==="ui"?"ui is “way”.":ef==="iu"?"iu is “yo”, as in yo-yo.":"un is “wun”.";
  return"";}
function fxFeedback(type,word,syl,exp,got){const c=CUES[type]||CUES.other;const more=type==="asp"&&/^(p|t|k|c|ch|q)$/.test(pyInitial(pyBase(exp||"")))?"more":"less";return c.fb.replace(/\{w\}/g,word).replace(/\{s\}/g,syl).replace(/\{g\}/g,got||"something else").replace(/\{more\}/g,more).replace(/\{hint\}/g,fxHint(type,exp,got))}
/* ---- registry + schedule ---- */
const FX_LADDER=[1,3,7,14,30];
function fxKey(h,k){return h+":"+k}
function fxAdd(h,k,type,exp,got){if(!S.fx)S.fx={items:{},seen:{}};const key=fxKey(h,k),it=S.fx.items[key]||{h,k,type,exp,got:got||null,step:0,due:today(),n:0,pass:[]};it.type=type;it.exp=exp;if(got)it.got=got;it.n++;it.due=Math.min(it.due,today());S.fx.items[key]=it;save();return it}
function fxDue(){const t=today();return Object.values(S.fx&&S.fx.items||{}).filter(it=>it.due<=t&&WORDS[it.h])}
function fxCount(){return fxDue().length}
let FX=null,fxAudio=null;
function fxStart(it){cadStop(true);FX={it,step:1,word:WORDS[it.h],picks:[],pi:0,play:null,tries:0,res:null,phraseRes:null,done:false,why:false};const type=it.type;const seen=S.fx.seen[type];FX.full=!seen;if(!seen)S.fx.seen[type]=today();fxBuildPicks();renderFix();window.scrollTo({top:0})}
function fxBuildPicks(){const c=CUES[FX.it.type]||CUES.other;const pairs=c.pairs.length?c.pairs:[];FX.picks=[];for(let i=0;i<6&&pairs.length;i++){const p=pairs[Math.floor(Math.random()*pairs.length)];const which=Math.random()<0.5?0:2;FX.picks.push({zh:p[which],py:p[which+1],opts:[[p[0],p[1]],[p[2],p[3]]],ans:which?1:0,got:null})}if(!FX.picks.length)FX.step=3}
function fxCtx(){const W=FX.word,h=FX.it.h;return{card:FX.step===4&&FX.sent?FX.sent:{id:"fx:"+h,toks:[{h,p:W.p,m:W.m}],en:W.m},root:"#rPractice",render:renderFix,done:g=>{if(!FX)return;if(!g){renderFix();return}
  if(FX.step===3){FX.tries++;const d=g.detail&&g.detail[0]||[];const x=d[FX.it.k];const clean=g.speech>=100||(x&&x.kind==="match");FX.res={clean,g,x};if(canSpeak())setTimeout(()=>speak(h,false),400)}
  else{FX.tries++;const ti=FX.sent.toks.findIndex(t=>t.h===h);const mark=g.marks&&ti>=0?g.marks[ti]:null;FX.phraseRes={clean:mark!=null&&mark>=.99,g}}
  renderFix()}}}
const fxToneType=t=>/^t|^half3|^sandhi|^neutral/.test(t);
async function fxRecord(){if(!FX||FX.rec)return;stopSpeech();FX.rec=true;FX.err="";renderFix();let spoke=false,last=0,t0=Date.now();
  const ok=await auStart(l=>{const m=$("fxLvl");if(m)m.style.width=Math.min(100,l*600)+"%";const now=Date.now();if(l>0.012){spoke=true;last=now}if(spoke&&now-last>1200&&now-t0>1200)fxStopRec();else if(now-t0>12000)fxStopRec()});
  if(!ok){FX.rec=false;FX.err="Couldn't use the microphone here.";renderFix()}}
function fxStopRec(){if(!FX||!FX.rec)return;const a=auStop();FX.rec=false;FX.tries++;
  const h=FX.it.h,W=FX.word,inPhrase=FX.step===4&&FX.sent;const text=inPhrase?FX.sent.toks.map(t=>t.h).join(""):h;
  const toks=inPhrase?FX.sent.toks:[{h,p:W.p,m:W.m}];const ck=chunkSentence(toks);
  if(!a||a.dur<0.3){FX.res={clean:false,none:true};renderFix();return}
  const fr=anFrames(a.pcm,a.sr),vc=anVoice(fr);if(vc.first<0){(inPhrase?FX.phraseRes=FX.phraseRes:0);FX.res={clean:false,none:true};renderFix();return}
  const spClip=anSpeaker(vc.f0),sp=anSpeakerMerge(spClip)||spClip;if(spClip)S.sp.f0=anSpeakerMerge(spClip);
  const syls=anSyllables(fr,vc,ck.N),surf=anSurface(ck.syl.map(s=>s.tone)).map(x=>x.s);
  // the target syllable's index in this text
  let k=FX.it.k;if(inPhrase){const ti=toks.findIndex(t=>t.h===h);const first=ck.syl.findIndex(s=>s.ti===ti);k=first>=0?first+FX.it.k:0}
  const exp=inPhrase?surf[k]:(FX.it.type==="half3"||FX.it.type==="sandhi33"||FX.it.type==="neutral"?surf[k]:String(ck.syl[k]?ck.syl[k].tone:0));
  const r=anTone(syls[k],exp==="3"&&!inPhrase&&W.p.split(/\s+/).length===1?"3":exp,sp);
  syls.forEach((s,i)=>{if(i<surf.length){const v=anTone(s,i===k?exp:surf[i],sp);s.ok=v.ok;s.contour=v.contour}});
  const res={clean:r.ok===true,unclear:r.ok===null,closest:r.closest,syls,surf,sp,ck,k,verdict:r};
  if(inPhrase)FX.phraseRes=res;else FX.res=res;
  if(canSpeak())setTimeout(()=>speak(text,false),400);
  renderFix();requestAnimationFrame(()=>{const cv=$("fxStrip");if(cv)anDrawStrip(cv,syls.slice(0,ck.N),surf.map((s,i)=>i===k?exp:s),sp,ck.syl.map(s=>s.ch))});
}
function fxPass(step){const it=FX.it,t=today();if(!it.pass.includes(t))it.pass.push(t);it.step=Math.min(FX_LADDER.length-1,it.step+1);it.due=t+FX_LADDER[it.step];S.fx.items[fxKey(it.h,it.k)]=it;logReview();save()}
function fxNext(){if(!FX)return;cadStop(true);abandonRec();
  if(FX.step===1){FX.step=FX.picks.length?2:3}
  else if(FX.step===2){FX.step=3;FX.tries=0;FX.res=null}
  else if(FX.step===3){FX.step=4;FX.tries=0;FX.sent=example(FX.it.h)||null;if(!FX.sent)FX.step=5}
  else if(FX.step===4){FX.step=5}
  if(FX.step===5&&!FX.done){FX.done=true;fxPass()}
  renderFix();window.scrollTo({top:0})}
function fxPick(oi){const p=FX.picks[FX.pi];if(!p||p.got!=null)return;p.got=oi;const ok=oi===p.ans;const T=S.tones||(S.tones={hear:{},say:{},n:0,ok:0});T.n++;if(ok)T.ok++;renderFix()}
function renderFix(){
  const el=$("rPractice");if(!FX){renderFixList();return}
  const it=FX.it,W=FX.word,c=CUES[it.type]||CUES.other,syl=[...it.h][it.k]||it.h,audio=cadAvailable()&&fxToneType(it.type);
  const steps=["Hear","Pick","Say","Phrase","Done"];const prog=`<div class="fxsteps">${steps.map((n,i)=>`<span class="${i+1<FX.step?"done":i+1===FX.step?"now":""}">${n}</span>`).join("")}</div>`;
  const head=`<div class="meta"><span>Fix it · <b lang="zh-CN">${esc(it.h)}</b> ${esc(W.p)}</span><span>${esc(c.name)}</span></div>`;
  const cueHTML=FX.full||FX.why?`<div class="cue"><b>${esc(c.name)}</b><p>${esc(c.cue)}</p>${c.gest?`<p class="hint" style="text-align:left">Gesture: ${esc(c.gest)} while you say it.</p>`:""}</div>`:`<div class="cue one"><span>${esc(c.line)}</span><button class="back" id="fxWhy">Why?</button></div>`;
  let body="";
  if(FX.step===1)body=`<div class="big" lang="zh-CN">${[...it.h].map((ch,i)=>i===it.k?`<mark>${ch}</mark>`:ch).join("")}</div><div class="py" style="font-size:24px">${esc(W.p)}</div><div>${esc(W.m)}</div>${cueHTML}
    <p class="hint">${it.got?esc(fxFeedback(it.type,it.h,syl,it.exp,it.got)):"Listen, then say it with the model in mind."}</p>
    <div class="tools">${canSpeak()?`<button class="btn main" id="fxModel">${SPK}Model</button><button class="btn" id="fxSlow">${SPK}Slow</button>`:""}<button class="btn main" id="fxNext">Next</button></div>`;
  else if(FX.step===2){const p=FX.picks[FX.pi];const n=FX.picks.filter(x=>x.got!=null&&x.got===x.ans).length;
    body=`<div class="hint">Which one did you hear? · ${FX.pi+1} of ${FX.picks.length} · ${n} right</div><div class="plays"><button class="play${speaking?" on":""}" id="fxPlay" aria-label="Play">${PLAY}</button></div>
    <div class="opts" style="margin-top:10px">${p.opts.map((o,oi)=>`<button class="opt${p.got!=null?(oi===p.ans?" right":oi===p.got?" wrong":""):""}" data-fxo="${oi}" ${p.got!=null?"disabled":""} style="font-size:22px;text-align:center">${esc(o[1])}<small style="display:block;font-size:14px;color:var(--mute)" lang="zh-CN">${esc(o[0])}</small></button>`).join("")}</div>
    ${p.got!=null?`<div class="verdict" style="color:${p.got===p.ans?"var(--teal)":"var(--red)"}">${p.got===p.ans?"Right":"It was "+esc(p.py)}</div><div class="tools">${bothHTML(p.opts[0][0],p.opts[1][0])}<button class="btn main" id="fxPickNext">${FX.pi<FX.picks.length-1?"Next":"Done picking"}</button></div>`:""}`;}
  else if(FX.step===3||FX.step===4){const inPhrase=FX.step===4;const r=inPhrase?FX.phraseRes:FX.res;const lst=listening&&LC&&LC.root==="#rPractice";
    const text=inPhrase?`<div class="zh" lang="zh-CN">${FX.sent.toks.map(t=>t.p?(t.h===it.h?`<mark>${esc(t.h)}</mark>`:esc(t.h)):`<span class="p">${esc(t.h)}</span>`).join("")}</div><div class="en">${esc(FX.sent.en)}</div>`:`<div class="big" lang="zh-CN">${[...it.h].map((ch,i)=>i===it.k?`<mark>${ch}</mark>`:ch).join("")}</div><div class="py" style="font-size:24px">${esc(W.p)}</div>`;
    const verdict=!r?"":r.none?`<div class="msg">Nothing heard — try again.</div>`:r.clean?`<div class="verdict" style="color:var(--teal)">${inPhrase?"Clean in the sentence":"Clean"} ✓</div>`:r.unclear?`<div class="verdict" style="color:var(--amber)">Hard to tell — say it a little louder and longer</div>`:`<div class="verdict" style="color:var(--red)">${r.closest?"Sounds closer to tone "+esc(r.closest):"Not yet"}</div><p class="tip">${esc(fxFeedback(it.type,it.h,syl,it.exp,r.closest?"tone "+r.closest:(r.x&&r.x.sub)||null))}</p>`;
    body=text+cueHTML+`${FX.rec?`<div class="meter"><i id="fxLvl"></i></div><div class="hint">Listening…</div>`:lst?`<div class="live" id="live" lang="zh-CN"></div>${NATIVE?`<div class="meter"><i id="lvl"></i></div>`:""}`:""}${verdict}${r&&r.syls?`<canvas id="fxStrip" class="strip"></canvas>`:""}
    <div class="hint">Attempt ${Math.min(3,FX.tries+(FX.rec||lst?1:0))} of 3${FX.tries>=3&&!(r&&r.clean)?" — good enough for today; it's scheduled to come back":""}</div>
    <div class="tools">${canSpeak()?`<button class="btn" id="fxModel">${SPK}Model</button>`:""}${audio?`<button class="btn mic main${FX.rec?" on":""}" id="fxRec">${MIC}${FX.rec?"Stop":r?"Again":"Say it"}</button>`:rec?`<button class="btn mic main${lst?" on":""}" id="fxMic">${MIC}${lst?"Stop":r?"Again":"Say it"}</button>`:""}${(r&&r.clean)||FX.tries>=3?`<button class="btn main" id="fxNext">${inPhrase?"Finish":"In a sentence"}</button>`:`<button class="btn" id="fxNext">Skip</button>`}</div>`;}
  else body=`<div class="big" lang="zh-CN">${esc(it.h)}</div><div class="verdict" style="color:var(--teal)">Scheduled</div><p class="msg">${esc(it.h)} comes back in ${FX_LADDER[it.step]} day${FX_LADDER[it.step]>1?"s":""}. Mastery needs clean passes on two different days.</p><div class="tools"><button class="btn main" id="fxDone">Done</button></div>`;
  el.innerHTML=saySubHTML()+prog+head+`<div class="card wcard">${body}</div>`;
  if(listening&&LC&&LC.root==="#rPractice")live();
  if((FX.step===3||FX.step===4)){const r=FX.step===4?FX.phraseRes:FX.res;if(r&&r.syls)requestAnimationFrame(()=>{const cv=$("fxStrip");if(cv)anDrawStrip(cv,r.syls.slice(0,r.ck.N),r.surf,r.sp,r.ck.syl.map(s=>s.ch))})}
}
function renderFixList(){
  const el=$("rPractice"),due=fxDue(),all=Object.values(S.fx&&S.fx.items||{}).filter(it=>WORDS[it.h]);
  const seen=Object.keys(S.fx&&S.fx.seen||{});
  el.innerHTML=saySubHTML()+`<div class="card"><div class="cmph">Fix it</div><p class="msg" style="text-align:left;margin-top:4px">A six-step loop for one diagnosed error: hear the model, pick it out of a minimal pair, say it (with the contour for tones), say it in a sentence, and it's scheduled to come back. Items arrive from Tones › Say, from reading aloud, and from the Drills.</p>
  ${due.length?`<div class="dlist">${due.map(it=>`<button class="drow" data-fx="${esc(fxKey(it.h,it.k))}"><span class="dn"><span lang="zh-CN">${esc(it.h)}</span> ${esc(WORDS[it.h].p)} · ${esc((CUES[it.type]||CUES.other).name)}<small>${it.pass.length?"passed "+it.pass.length+" day"+(it.pass.length>1?"s":"")+" · ":""}step ${it.step+1} of ${FX_LADDER.length}</small></span><span class="dc">›</span></button>`).join("")}</div>`:`<p class="hint">${all.length?"Nothing due. "+all.length+" item"+(all.length>1?"s":"")+" scheduled.":"Nothing to fix yet."}</p>`}
  ${seen.length?`<div class="cmph" style="margin-top:10px">Error types met</div><div class="words">${seen.map(t=>`<span class="wd">${esc((CUES[t]||CUES.other).name)}</span>`).join("")}</div>`:""}</div>`;
}
/* ---- tone-pair ladder ---- */
const TP_TIERS=[["11","14","41","44"],["12","21","24","42"],["13","43","31","34"],["22","23","32"],["33","10","20","30","40"]];
function tpPairOf(py){const ps=py.trim().split(/\s+/);if(ps.length!==2)return null;const t=p=>{const x=pyTone(p);return x===5?0:x};return String(t(ps[0]))+String(t(ps[1]))}
let TP_INDEX=null;function tpIndex(){if(TP_INDEX)return TP_INDEX;TP_INDEX={};Object.entries(WORDS).forEach(([h,w])=>{if([...h].length!==2||!/^[一-鿿]{2}$/.test(h))return;const pr=tpPairOf(w.p);if(!pr)return;(TP_INDEX[pr]=TP_INDEX[pr]||[]).push(h)});return TP_INDEX}
function tpTier(){return(S.tp&&S.tp.tier)||1}
function tpStat(pr){const st=S.tp&&S.tp.stats&&S.tp.stats[pr]||{h:[0,0],s:[0,0]};return st}
function tpRecord(pr,mode,ok){if(!S.tp)S.tp={tier:1,stats:{},met:{}};const st=S.tp.stats[pr]=S.tp.stats[pr]||{h:[0,0],s:[0,0]};const a=st[mode==="hear"?"h":"s"];a[0]+=ok?1:0;a[1]++;if(a[1]>20){a[0]=Math.round(a[0]*20/a[1]);a[1]=20}
  // tier met today?
  const tier=tpTier(),pairs=TP_TIERS[tier-1];const done=pairs.every(p=>{const x=S.tp.stats[p];return x&&x.h[1]>=8&&x.h[0]/x.h[1]>=.9&&x.s[1]>=4&&x.s[0]/x.s[1]>=.75});
  if(done){const m=S.tp.met[tier]=S.tp.met[tier]||[];if(!m.includes(today()))m.push(today());if(m.length>=2&&tier<TP_TIERS.length){S.tp.tier=tier+1;S.tp.unlocked=today()}}
  save()}
let TPD=null;
function tpNew(){const tier=tpTier(),pairs=TP_TIERS[tier-1],idx=tpIndex();const items=[];const avail=pairs.filter(p=>idx[p]&&idx[p].length);if(!avail.length){TPD={none:true};return}
  for(let i=0;i<25;i++){const pr=avail[Math.floor(Math.random()*avail.length)],h=idx[pr][Math.floor(Math.random()*idx[pr].length)];const say=i%5===4&&cadAvailable();
    const ps=WORDS[h].p.trim().split(/\s+/),bases=ps.map(pyBase);const opts=[pr];const pool=TP_TIERS.flat().filter(x=>x!==pr);while(opts.length<4&&pool.length){const j=Math.floor(Math.random()*pool.length);opts.push(pool.splice(j,1)[0])}
    const shown=shuffle(opts).map(p=>({pr:p,py:pyWithTone(bases[0],+p[0])+pyWithTone(bases[1],+p[1])}));items.push({h,pr,say,opts:shown,ans:shown.findIndex(o=>o.pr===pr),got:null,res:null})}
  TPD={items,i:0,ok:0,tier,done:false}}
function tpCur(){return TPD&&TPD.items&&TPD.items[TPD.i]}
function tpAnswer(oi){const it=tpCur();if(!it||it.got!=null)return;it.got=oi;const ok=oi===it.ans;if(ok)TPD.ok++;tpRecord(it.pr,"hear",ok);renderTones()}
async function tpRecordSay(){const it=tpCur();if(!it||TPD.rec)return;stopSpeech();TPD.rec=true;renderTones();let spoke=false,last=0,t0=Date.now();
  const ok=await auStart(l=>{const m=$("tpLvl");if(m)m.style.width=Math.min(100,l*600)+"%";const now=Date.now();if(l>0.012){spoke=true;last=now}if(spoke&&now-last>1100&&now-t0>1000)tpStopSay();else if(now-t0>8000)tpStopSay()});
  if(!ok){TPD.rec=false;msg="Couldn't use the microphone.";renderTones()}}
function tpStopSay(){const it=tpCur();if(!it||!TPD.rec)return;const a=auStop();TPD.rec=false;if(!a||a.dur<0.3){it.res={none:true};renderTones();return}
  const fr=anFrames(a.pcm,a.sr),vc=anVoice(fr);if(vc.first<0){it.res={none:true};renderTones();return}
  const spClip=anSpeaker(vc.f0),sp=anSpeakerMerge(spClip)||spClip;if(spClip)S.sp.f0=anSpeakerMerge(spClip);
  const tones=[+it.pr[0],+it.pr[1]],surf=anSurface(tones).map(x=>x.s),syls=anSyllables(fr,vc,2);
  const v=syls.slice(0,2).map((s,k)=>{const r=anTone(s,surf[k],sp);s.ok=r.ok;s.contour=r.contour;return r});
  const ok=v.length===2&&v.every(r=>r.ok===true),unclear=v.some(r=>r.ok===null)&&!v.some(r=>r.ok===false);
  it.res={ok,unclear,v,syls,surf,sp};if(ok)TPD.ok++;if(!unclear)tpRecord(it.pr,"say",ok);
  if(!ok&&!unclear){const bad=v.findIndex(r=>r.ok===false);if(bad>=0){const type=fxType(WORDS[it.h].p.trim().split(/\s+/)[bad],v[bad].closest?+v[bad].closest:0,{half:surf[bad]==="3h"});if(type)it.fix={type,k:bad,exp:WORDS[it.h].p.trim().split(/\s+/)[bad],got:"tone "+v[bad].closest}}}
  if(canSpeak())setTimeout(()=>speak(it.h,false),300);
  renderTones();requestAnimationFrame(()=>{const cv=$("tpStrip");if(cv)anDrawStrip(cv,syls.slice(0,2),surf,sp,[...it.h])})}
function tpNext(){if(!TPD)return;msg="";if(TPD.i<TPD.items.length-1){TPD.i++;renderTones();const it=tpCur();if(it&&!it.say)setTimeout(()=>speak(it.h,false),300)}else{TPD.done=true;renderTones()}}
function tpHTML(){
  const tier=tpTier(),pairs=TP_TIERS[tier-1],idx=tpIndex();
  const prog=pairs.map(p=>{const st=tpStat(p);const hp=st.h[1]?Math.round(100*st.h[0]/st.h[1]):null,spc=st.s[1]?Math.round(100*st.s[0]/st.s[1]):null;return`<span class="chip sm${hp!=null&&hp>=90&&spc!=null&&spc>=75?" on":""}">${p[0]}-${p[1]}${hp!=null?" · "+hp+"%":""}${spc!=null?" / "+spc+"%":""}${idx[p]?"":" (no words)"}</span>`}).join("");
  const met=(S.tp&&S.tp.met&&S.tp.met[tier])||[];
  if(!TPD||TPD.done||TPD.none)return`<div class="card"><div class="cmph">Tone pairs · tier ${tier} of ${TP_TIERS.length}</div>${TPD&&TPD.done?`<div class="verdict">${TPD.ok} of ${TPD.items.length}</div>`:""}${TPD&&TPD.none?`<p class="hint">No two-syllable words at your levels for this tier yet.</p>`:""}<p class="msg" style="text-align:left;margin-top:4px">Tones are learned in two-syllable words, not alone. Each round mixes 20 hear-and-pick items with 5 say-and-check items from your own vocabulary. The next tier unlocks at 90% hearing and 75% saying on every pair, on two different days${met.length?" ("+met.length+" of 2 so far)":""}.</p><div class="modes" style="justify-content:flex-start">${prog}</div><div class="tools" style="justify-content:flex-start;margin-top:10px"><button class="btn main" id="tpStart" ${canSpeak()?"":"disabled"}>${SPK}Start a round</button></div><p class="hint" style="text-align:left">Tier order: 1·4 pairs → add tone 2 → tone 3 second then first → 2·3 → 3+3 sandhi and neutral tones.</p></div>`;
  const it=tpCur(),W=WORDS[it.h];const head=`<div class="meta"><span>${it.say?"Say this word":"Which tones did you hear?"} · <b>${TPD.i+1}</b> of ${TPD.items.length}</span><span>${TPD.ok} right · tier ${tier}</span></div>`;
  let body;
  if(!it.say){body=`<div class="plays"><button class="play${speaking?" on":""}" id="tpPlay" aria-label="Play">${PLAY}</button><button class="btn" id="tpSlow">Slow</button></div>
    <div class="opts" style="margin-top:12px">${it.opts.map((o,oi)=>`<button class="opt${it.got!=null?(oi===it.ans?" right":oi===it.got?" wrong":""):""}" data-tpo="${oi}" ${it.got!=null?"disabled":""} style="font-size:21px;text-align:center">${esc(o.py)}<small style="display:block;font-size:13px;color:var(--mute)">${o.pr[0]}-${o.pr[1]}</small></button>`).join("")}</div>
    ${it.got!=null?`<div class="verdict" style="color:${it.got===it.ans?"var(--teal)":"var(--red)"}">${it.got===it.ans?"Right":"It was "+esc(it.opts[it.ans].py)}</div><div><span lang="zh-CN" style="font-size:22px">${esc(it.h)}</span> · ${esc(W.m)}</div><div class="tools"><button class="btn main" id="tpNext">${TPD.i<TPD.items.length-1?"Next":"Finish"}</button></div>`:""}`}
  else{const r=it.res;body=`<div class="big" lang="zh-CN">${esc(it.h)}</div><div class="py" style="font-size:24px">${esc(W.p)}</div><div>${esc(W.m)} · tones ${it.pr[0]}-${it.pr[1]}${it.pr==="33"?" (said 2-3)":""}</div>
    ${TPD.rec?`<div class="meter"><i id="tpLvl"></i></div><div class="hint">Listening…</div>`:""}${msg?`<div class="msg">${esc(msg)}</div>`:""}
    ${r&&!TPD.rec?(r.none?`<div class="msg">Nothing heard — try again.</div>`:r.ok?`<div class="verdict" style="color:var(--teal)">Both tones clean ✓</div>`:r.unclear?`<div class="verdict" style="color:var(--amber)">Hard to tell — a little louder and longer</div>`:`<div class="verdict" style="color:var(--red)">${r.v.map((x,k)=>x.ok===false?[...it.h][k]+(x.closest?" sounds closer to tone "+x.closest:""):"").filter(Boolean).join(" · ")||"Not yet"}</div>`)+(r.syls?`<canvas id="tpStrip" class="strip"></canvas>`:""):""}
    <div class="tools">${canSpeak()?`<button class="btn" id="tpModel">${SPK}Listen</button>`:""}<button class="btn mic main${TPD.rec?" on":""}" id="tpRec">${MIC}${TPD.rec?"Stop":r?"Again":"Say it"}</button>${r&&!TPD.rec?`${it.fix?`<button class="btn" id="tpFix">Fix it</button>`:""}<button class="btn main" id="tpNext">${TPD.i<TPD.items.length-1?"Next":"Finish"}</button>`:`<button class="btn" id="tpNext" ${TPD.rec?"disabled":""}>Skip</button>`}</div>`}
  return head+`<div class="card wcard">${body}</div>`;
}
/* single-tone Say check from audio (replaces the recognizer path when audio capture is available) */
async function tdRecordAudio(){const it=tdCur();if(!it||TD.rec)return;stopSpeech();TD.rec=true;TD.res=null;msg="";renderTones();let spoke=false,last=0,t0=Date.now();
  const ok=await auStart(l=>{const m=$("tdLvl");if(m)m.style.width=Math.min(100,l*600)+"%";const now=Date.now();if(l>0.012){spoke=true;last=now}if(spoke&&now-last>1000&&now-t0>900)tdStopAudio();else if(now-t0>7000)tdStopAudio()});
  if(!ok){TD.rec=false;msg="Couldn't use the microphone.";renderTones()}}
function tdStopAudio(){const it=tdCur();if(!it||!TD.rec)return;const a=auStop();TD.rec=false;const [h,p]=it.opts[it.ti],te=pyTone(p);
  if(!a||a.dur<0.25){TD.res={ok:false,none:true,te};renderTones();return}
  const fr=anFrames(a.pcm,a.sr),vc=anVoice(fr);if(vc.first<0){TD.res={ok:false,none:true,te};renderTones();return}
  const spClip=anSpeaker(vc.f0),sp=anSpeakerMerge(spClip)||spClip;if(spClip)S.sp.f0=anSpeakerMerge(spClip);
  const syls=anSyllables(fr,vc,1),r=anTone(syls[0],String(te),sp);if(syls[0]){syls[0].ok=r.ok;syls[0].contour=r.contour}
  const ok=r.ok===true,unclear=r.ok===null;if(ok)TD.ok++;TD.res={ok,unclear,te,th:r.closest?+r.closest:te,audio:true,syls,sp,heard:h,hp:p,sameBase:true};
  if(!unclear)tdRecord("say",te,r.closest?+r.closest:te,ok);
  if(!ok&&!unclear&&r.closest){const type=fxType(p,+r.closest,{});if(type)TD.res.fix={type,h,k:0,exp:p,got:"tone "+r.closest}}
  if(canSpeak())setTimeout(()=>speak(h,false),300);
  renderTones();requestAnimationFrame(()=>{const cv=$("tdStrip");if(cv)anDrawStrip(cv,syls.slice(0,1),[String(te)],sp,[h])})}
