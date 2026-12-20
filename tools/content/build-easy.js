#!/usr/bin/env node
// Builds the easy retellings' token strings (tok/pinyin/gloss|…) from stories-easy.json + stories-easy-gloss.json,
// using the page's own dictionary (W3 levels, sentence and story tokens, the character pinyin table).
// usage: node tools/content/build-easy.js [path/to/index.html]  → writes stories-easy-built.json and prints the level mix.
const fs=require("fs"),path=require("path");
const page=process.argv[2]||path.join(__dirname,"../../app/src/main/assets/index.html");
const s=fs.readFileSync(page,"utf8");
const slab=start=>{const i=s.indexOf(start);const j=s.indexOf("\n];",i)+3;return s.slice(i,j)};
const line=start=>{const i=s.indexOf(start);return s.slice(i,s.indexOf("\n",i))};
const ctx={};new Function("ctx",line("const W3=")+"\n"+slab("const RAW=[")+"\n"+slab("const SRAW=[")+"\n"+line("const PYC=")+`
const parseToks=x=>x.split("|").map(t=>{const p=t.split("/");return p.length>2?{h:p[0],p:p[1],m:p[2]}:{h:p[0]}});
const CARDS=RAW.map((r,i)=>({lv:r[0],l3:r[3]||r[0],toks:parseToks(r[1])}));
const STORIES=SRAW.map((r,i)=>({lv:r[0],l3:r[5]||r[0],sens:r[3].map(x=>({toks:parseToks(x[0])}))}));
const WORDS={};CARDS.forEach(c=>c.toks.forEach(t=>{if(t.p&&!WORDS[t.h])WORDS[t.h]={p:t.p,m:t.m,l3:W3[t.h]||c.l3}}));
STORIES.forEach(st=>st.sens.forEach(x=>x.toks.forEach(t=>{if(t.p&&!WORDS[t.h])WORDS[t.h]={p:t.p,m:t.m,l3:W3[t.h]||st.l3}})));
const PYMAP={};{const cs=[...PYC],ps=PYP.split(",");cs.forEach((c,i)=>PYMAP[c]=ps[i])}
ctx.WORDS=WORDS;ctx.PYMAP=PYMAP;`)(ctx);
const {WORDS,PYMAP}=ctx;
const EASY=JSON.parse(fs.readFileSync(path.join(__dirname,"stories-easy.json"),"utf8"));
const GLOSS=JSON.parse(fs.readFileSync(path.join(__dirname,"stories-easy-gloss.json"),"utf8"));
const CTX=GLOSS._ctx||[];delete GLOSS._ctx;   // per-passage overrides: {story, ctx, word, toks:[[hanzi,pinyin,gloss,level]…]} for a reading the dictionary gets wrong there
const lvOf=(w,g)=>g[2]!=null?g[2]:(WORDS[w]?WORDS[w].l3:9);
const PUNCT=/[，。！？：；、“”（）《》…—\s]/;let tot=0,low=0,l3=0;const oov=new Set();const out={};const used=new Set();
for(const [id,sens] of Object.entries(EASY)){out[id]=sens.map(([zh,en])=>{const toks=[];const cs=[...zh];let i=0;
  while(i<cs.length){const ch=cs[i];let g=null,wl=0;
    for(let L=Math.min(8,cs.length-i);L>=1;L--){const w=cs.slice(i,i+L).join("");if(!g&&GLOSS[w])g={h:w,p:GLOSS[w][0],m:GLOSS[w][1],lv:lvOf(w,GLOSS[w])};if(!wl&&WORDS[w])wl=L}
    let hit=null;if(g&&[...g.h].length>=wl)hit=g;else if(wl){const w=cs.slice(i,i+wl).join("");hit={h:w,p:WORDS[w].p,m:WORDS[w].m,lv:WORDS[w].l3}}
    if(hit){const at=zh.indexOf(hit.h,0);const rule=CTX.find(r=>r.story===id&&r.word===hit.h&&(()=>{const k=zh.indexOf(r.ctx);if(k<0)return false;const pos=cs.slice(0,i).join("").length;return pos>=k&&pos<k+r.ctx.length})());
      if(rule){used.add(rule);rule.toks.forEach(([h,p,m,lv])=>{tot++;if(lv<=2)low++;if(lv<=3)l3++;toks.push({h,p,m,lv})});i+=[...hit.h].length;continue}}
    if(!hit){if(PUNCT.test(ch)||/[A-Za-z0-9]/.test(ch)){let j=i;while(j<cs.length&&(PUNCT.test(cs[j])||/[A-Za-z0-9]/.test(cs[j])))j++;toks.push({h:cs.slice(i,j).join("")});i=j;continue}
      hit={h:ch,p:PYMAP[ch]||"?",m:"?",lv:9};oov.add(ch)}
    tot++;if(hit.lv<=2)low++;if(hit.lv<=3)l3++;toks.push(hit);i+=[...hit.h].length}
  // a fourth field carries the HSK level of a word the page's dictionary does not have (so the words table can place it)
  return [toks.map(t=>t.p?[t.h,t.p,String(t.m).replace(/[\/|]/g,"／")].concat(WORDS[t.h]?[]:[t.lv]).join("/"):t.h).join("|"),en]})}
fs.writeFileSync(path.join(__dirname,"stories-easy-built.json"),JSON.stringify(out));
const unused=CTX.filter(r=>!used.has(r));if(unused.length){console.log("context rules that matched nothing:",unused.map(r=>r.story+" "+r.ctx).join(", "));process.exitCode=1}
console.log(`${Object.keys(out).length} stories, ${tot} tokens: ${Math.round(100*low/tot)}% at HSK 1–2, ${Math.round(100*l3/tot)}% at HSK 1–3${oov.size?"; no gloss for: "+[...oov].join(" "):""}`);
if(oov.size)process.exitCode=1;
