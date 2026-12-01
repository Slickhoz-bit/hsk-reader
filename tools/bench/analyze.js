// Look at what native-quality syllables actually look like under the judge's normalisation, per expected tone.
const fs=require('fs'),path=require('path'),vm=require('vm');
const html=fs.readFileSync('/home/claude/hsk-reader.html','utf8');const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
const src=cut('const AN={','/* ---------- Cadence:').replace(/^const AU=/m,'var AU=').replace(/^let auResult/m,'var auResult');
const E={S:{sp:{}},console,Math,Float32Array,Uint8Array,Array,Object,String,Number};vm.createContext(E);vm.runInContext(src+'\nthis.anFrames=anFrames;this.anVoice=anVoice;this.anSyllables=anSyllables;this.anSpeaker=anSpeaker;this.anTone=anTone;this.anContour=anContour;this.anLevel=anLevel;this.anMedian=anMedian;this.TONE_T=TONE_T;this.TONE_P=TONE_P;',E);
const ex=JSON.parse(fs.readFileSync(process.argv[2]||'/home/claude/bench/bench-export.json','utf8'));
const pcmOf=c=>{const b=Buffer.from(c.wav,'base64'),n=b.length>>1,o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=b.readInt16LE(2*i)/32768;return o};
const norm=e=>e.replace('h','').replace(/^0.$/,'0');
const acc={},accRel={},accPos={};let nclip=0;
for(const c of ex.clips){if(c.reason!=='tts-right'||!c.syls)continue;const pcm=pcmOf(c),fr=E.anFrames(pcm,16000),vc=E.anVoice(fr);if(vc.first<0)continue;const sp=E.anSpeaker(vc.f0);if(!sp)continue;nclip++;
  // utterance trend: linear fit of semitone f0 over voiced frames
  const pts=[];for(let i=0;i<fr.n;i++)if(vc.f0[i])pts.push([i,12*Math.log2(vc.f0[i]/100)]);const n=pts.length,mx=pts.reduce((a,p)=>a+p[0],0)/n,my=pts.reduce((a,p)=>a+p[1],0)/n;let sxy=0,sxx=0;pts.forEach(p=>{sxy+=(p[0]-mx)*(p[1]-my);sxx+=(p[0]-mx)**2});const slope=sxx?sxy/sxx:0;const trend=i=>my+slope*(i-mx);
  c.syls.forEach((s,k)=>{const f0=[];const st=[];for(let i=s.a;i<s.b;i++)if(vc.f0[i]){f0.push(vc.f0[i]);st.push(12*Math.log2(vc.f0[i]/100)-trend(i))}
    const cont=E.anContour(f0,sp);if(!cont)return;const e=c.surf[k];(acc[e]=acc[e]||[]).push(cont);
    // detrended contour in semitones, 10 points
    let v=st.slice();if(v.length>=8){const t=Math.max(1,Math.round(v.length*0.1));v=v.slice(t,v.length-t)}if(v.length<3)return;const out=[];for(let i=0;i<10;i++){const p=i*(v.length-1)/9,a=Math.floor(p),b=Math.min(v.length-1,a+1);out.push(v[a]+(v[b]-v[a])*(p-a))}(accRel[e]=accRel[e]||[]).push(out);
    const pos=k===0?'first':k===c.syls.length-1?'last':'mid';(accPos[e+'/'+pos]=accPos[e+'/'+pos]||[]).push(cont);});}
const mean=a=>{const m=new Array(10).fill(0);a.forEach(c=>c.forEach((v,i)=>m[i]+=v));return m.map(v=>(v/a.length).toFixed(1))};
const sd=a=>{const m=mean(a).map(Number);const s=new Array(10).fill(0);a.forEach(c=>c.forEach((v,i)=>s[i]+=(v-m[i])**2));return s.map(v=>Math.sqrt(v/a.length).toFixed(1))};
console.log('clips',nclip);console.log('\n== mean contour under the current normalisation (levels 1–5), vs template ==');
Object.keys(acc).sort().forEach(e=>console.log(e.padEnd(3),'n',String(acc[e].length).padStart(4),'| mean',mean(acc[e]).join(' '),'| sd',sd(acc[e]).join(' '),'| tpl',(E.TONE_T[e]||[]).join(' ')));
console.log('\n== by position ==');Object.keys(accPos).sort().forEach(e=>console.log(e.padEnd(8),'n',String(accPos[e].length).padStart(4),'| mean',mean(accPos[e]).join(' ')));
console.log('\n== detrended semitones relative to the utterance trend ==');
Object.keys(accRel).sort().forEach(e=>console.log(e.padEnd(3),'n',String(accRel[e].length).padStart(4),'| mean',mean(accRel[e]).join(' '),'| sd',sd(accRel[e]).join(' ')));
