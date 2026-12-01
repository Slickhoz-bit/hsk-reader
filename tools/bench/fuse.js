// Evaluate verdict rules combining the final-restricted ear (posterior over the syllable's 5 tone variants) with the
// data-driven pitch judge, leave-one-voice-out. Targets: accept ≥ 90% of correct syllables, let through ≤ 20% of swapped.
const fs=require('fs');
const fitSrc=fs.readFileSync('/home/claude/bench/fit.js','utf8');
// reuse fit.js internals by evaluating it as a module body up to the leave-one-talker-out section
const head=fitSrc.slice(0,fitSrc.indexOf('/* ---- leave-one-talker-out ---- */'));
const fn=new Function('require','process','console',head+'\nreturn {rows,talkers,fit,dist,judge,CLASSES,norm};');
const {rows,talkers,fit,dist,judge,CLASSES,norm}=fn(require,{argv:['','',...process.argv.slice(2)]},console);
const ear=JSON.parse(fs.readFileSync('/home/claude/bench/bench-ear2.json','utf8'));
rows.forEach(r=>{const q=ear[r.id]&&ear[r.id][r.k];r.q=q||null});
const tIdx=e=>{const n=norm(e);return n==='0'?4:+n-1};
/* ear verdict from the posterior q over [t1,t2,t3,t4,neutral] */
function earVerdict(q,exp,next,P){if(!q)return{ok:null,why:'no ear'};const ei=tIdx(exp);let pe=q[ei];
  // 3-3 sandhi: expected surface 2 from an underlying 3 may be realised as 3; neutral expected accepts 0 or a weak version of the base tone
  if(norm(exp)==='2'&&norm(next||'')==='3')pe=Math.max(pe,q[2]);
  const best=q.indexOf(Math.max(...q));const pb=q[best];
  if(pe>=P.earOk||(best===ei)||(pb-pe)<=P.earTie)return{ok:true,pe,pb,best};
  if(pb>=P.earNo&&pe<=P.earLow)return{ok:false,pe,pb,best};
  return{ok:null,pe,pb,best}}
function evalRules(M,test,P,mode){let okR=0,nR=0,abR=0,noR=0,caught=0,nW=0,passW=0,abW=0;const per={};
  test.forEach(r=>{const e=earVerdict(r.q,r.exp,r.next,P);const p=judge(M,r.f,r.exp,P);let v;
    if(mode==='ear')v=e.ok;else if(mode==='pitch')v=p.ok;
    else if(mode==='fused'){ // ear decides when it has an opinion; pitch only when the ear abstains, and never alone flags wrong unless strong
      if(e.ok===true)v=true;else if(e.ok===false)v=(p.ok===true&&P.pitchRescue)?null:false;else v=p.ok===false?(p.margin>P.pitchStrong?false:null):p.ok}
    else{ // fused2: a syllable is wrong only when the ear says so and the pitch does not disagree; expected neutral is never flagged by the ear alone
      const neutral=norm(r.exp)==='0';
      if(e.ok===true)v=true;else if(e.ok===false)v=(p.ok===true)?null:(neutral&&p.ok!==false)?null:false;else v=p.ok===false?(p.margin>P.pitchStrong?false:null):p.ok}
    if(!r.isWrong){nR++;const t=norm(r.exp);per[t]=per[t]||{n:0,ok:0,no:0,un:0};per[t].n++;if(v===true){okR++;per[t].ok++}else if(v===false){noR++;per[t].no++}else{abR++;per[t].un++}}
    else{nW++;if(v===false)caught++;else if(v===true)passW++;else abW++}});
  return{acc:okR/nR,no:noR/nR,abst:abR/nR,caught:caught/nW,passW:passW/nW,abW:abW/nW,per,nR,nW}}
const pct=x=>Math.round(100*x)+'%';
const base={okM:0.4,falseM:1.0,wDur:0.5,shortLog:-0.35,pitchStrong:1.3,pitchRescue:false};
const earSets=[{earOk:0.5,earTie:0.15,earNo:0.6,earLow:0.2},{earOk:0.4,earTie:0.2,earNo:0.6,earLow:0.25},{earOk:0.5,earTie:0.1,earNo:0.7,earLow:0.15},{earOk:0.35,earTie:0.25,earNo:0.5,earLow:0.3}];
for(const es of earSets){const P={...base,...es};
  for(const mode of ['ear','fused','fused2','pitch']){if(mode==='pitch'&&es!==earSets[0])continue;let agg={acc:0,no:0,abst:0,caught:0,passW:0,abW:0,n:0};const perAgg={};
    for(const t of talkers){const train=rows.filter(r=>r.talker!==t),test=rows.filter(r=>r.talker===t);const M=fit(train);const r=evalRules(M,test,P,mode);['acc','no','abst','caught','passW','abW'].forEach(k=>agg[k]+=r[k]);agg.n++;Object.entries(r.per).forEach(([k,x])=>{const a=perAgg[k]=perAgg[k]||{n:0,ok:0,no:0,un:0};a.n+=x.n;a.ok+=x.ok;a.no+=x.no;a.un+=x.un})}
    console.log(`${mode.padEnd(6)} ${JSON.stringify(es)}: correct → ok ${pct(agg.acc/agg.n)} wrong ${pct(agg.no/agg.n)} unclear ${pct(agg.abst/agg.n)} | swapped → caught ${pct(agg.caught/agg.n)} let through ${pct(agg.passW/agg.n)} unclear ${pct(agg.abW/agg.n)} | per tone ok: `+Object.keys(perAgg).sort().map(k=>k+':'+pct(perAgg[k].ok/perAgg[k].n)).join(' '))}}
