/* ---------- OPI role-plays with a voiced partner ---------- */
const RP=[
{id:"r1",ilr:"0+",title:"在咖啡店",en:"At a café: order a drink and pay.",you:"You are a customer.",partner:"店员 (shop assistant)",turns:[
 {say:"您好！想喝点儿什么？",en:"Hello! What would you like to drink?",expect:["要","咖啡","茶","杯","来","水","奶"],hint:["我要一杯咖啡","一杯茶，谢谢"],fn:"order a drink"},
 {say:"好的。热的还是冰的？",en:"OK. Hot or iced?",expect:["热","冰","凉"],hint:["热的","冰的，谢谢"],fn:"choose hot or iced"},
 {say:"对不起，今天没有牛奶了。可以吗？",en:"Sorry, we're out of milk today. Is that all right?",c:true,expect:["可以","没关系","好","那","换","不要","别的"],hint:["没关系","那我要一杯茶"],fn:"handle the complication"},
 {say:"一共二十五块。",en:"That's twenty-five yuan in all.",expect:["给","这","钱","微信","支付","卡","好"],hint:["给你钱","可以用微信吗？"],fn:"pay"},
 {say:"谢谢，请稍等。",en:"Thank you, one moment please.",end:true},
]},
{id:"r2",ilr:"0+",title:"认识新同学",en:"Meet a new classmate: introduce yourself and ask about them.",you:"You are a new student.",partner:"同学 (classmate)",turns:[
 {say:"你好！我叫李明。你叫什么名字？",en:"Hi! I'm Li Ming. What's your name?",expect:["叫","我是","名字"],hint:["我叫…","你好，我是…"],fn:"give your name"},
 {say:"你是哪国人？",en:"Where are you from?",expect:["人","国","来自","美国","英国","从"],hint:["我是美国人","我来自…"],fn:"say where you're from"},
 {say:"你学汉语多长时间了？",en:"How long have you been learning Chinese?",expect:["年","月","个","时间","刚","久"],hint:["一年了","三个月"],fn:"say how long"},
 {say:"哦，我也喜欢学语言。你周末做什么？",en:"Oh, I like learning languages too. What do you do at weekends?",expect:["喜欢","去","看","打","玩","睡","学习","运动"],hint:["我喜欢打篮球","我常常看电影"],fn:"talk about weekends"},
 {say:"太好了！那我们周末一起去吧。再见！",en:"Great! Let's go together this weekend then. Bye!",end:true},
]},
{id:"r3",ilr:"1",title:"在饭馆点菜",en:"At a restaurant: order for two, deal with a dish that's sold out, ask for the bill.",you:"You are eating out with a friend.",partner:"服务员 (waiter)",turns:[
 {say:"欢迎光临！几位？",en:"Welcome! How many?",expect:["两","二","位","个人"],hint:["两位","两个人"],fn:"say how many"},
 {say:"请坐。你们想吃点儿什么？",en:"Please sit. What would you like?",expect:["要","来","个","份","菜","鱼","肉","饭","面"],hint:["我们要一个鱼，一个…","来一份…"],fn:"order dishes"},
 {say:"不好意思，鱼今天卖完了。要不要换一个？",en:"Sorry, the fish is sold out today. Would you like something else?",c:true,expect:["换","那","别的","什么","推荐","好吃","没关系","鸡","牛"],hint:["那换一个鸡肉吧","你们有什么推荐的？"],fn:"handle the complication",alt:[{if:["推荐","什么","好吃"],say:"我们的牛肉面很好吃，很多人点。"}]},
 {say:"好的。要喝什么？",en:"OK. Anything to drink?",expect:["茶","水","啤酒","可乐","杯","喝","不"],hint:["两杯茶","一瓶啤酒"],fn:"order drinks"},
 {say:"请问，菜怎么样？",en:"How is the food?",expect:["好吃","不错","太","有点儿","咸","辣","还可以"],hint:["很好吃","有点儿咸"],fn:"comment on the food"},
 {say:"谢谢。一共一百二十块。",en:"Thank you. That's 120 yuan in total.",expect:["买单","结账","刷卡","微信","现金","给","发票"],hint:["可以刷卡吗？","用微信付"],fn:"pay the bill"},
 {say:"好的，谢谢，欢迎下次再来！",en:"Thanks, come again!",end:true},
]},
{id:"r4",ilr:"1",title:"问路",en:"Ask for directions, deal with a closed road, confirm how to get there.",you:"You are looking for the station.",partner:"路人 (passer-by)",turns:[
 {say:"你好，有什么可以帮你的？",en:"Hi, can I help you?",expect:["请问","怎么走","在哪","火车站","地铁","找"],hint:["请问，火车站怎么走？","地铁站在哪儿？"],fn:"ask the way"},
 {say:"火车站啊，往前走，到红绿灯往左拐。",en:"The station? Go straight and turn left at the lights.",expect:["远","多","分钟","走","车","谢谢","左"],hint:["远吗？","要走多长时间？"],fn:"ask about distance or time"},
 {say:"走路大概二十分钟。不过前面那条路今天修路，走不了。",en:"About twenty minutes on foot. But that road is being repaired today, you can't go that way.",c:true,expect:["那","怎么","别的","公共汽车","地铁","出租","车","办"],hint:["那怎么办？","可以坐车吗？"],fn:"handle the complication"},
 {say:"你可以坐十路车，在火车站下。车站就在那边。",en:"You can take the number 10 bus and get off at the station. The stop is just over there.",expect:["几","路","多少","钱","哪","谢谢","十"],hint:["车票多少钱？","在哪儿上车？"],fn:"ask a follow-up"},
 {say:"两块钱。不客气，一路顺风！",en:"Two yuan. You're welcome, safe travels!",end:true},
]},
{id:"r5",ilr:"1",title:"买衣服",en:"Buy a jacket: ask size, price and colour; the size you want is out.",you:"You are shopping.",partner:"售货员 (shop assistant)",turns:[
 {say:"您好，想看点儿什么？",en:"Hello, what are you looking for?",expect:["衣服","外套","件","看","买","裤","鞋"],hint:["我想买一件外套","看看那件衣服"],fn:"say what you want"},
 {say:"这件怎么样？是今年的新款。",en:"How about this one? It's this year's style.",expect:["多少钱","贵","颜色","大","小","号","试"],hint:["多少钱？","有没有别的颜色？"],fn:"ask about price or colour"},
 {say:"三百八。对不起，中号只有红色的了。",en:"380. Sorry, medium only comes in red now.",c:true,expect:["那","大号","小号","红","别的","便宜","算了","可以","试"],hint:["那我试试大号","可以便宜一点儿吗？"],fn:"handle the complication"},
 {say:"可以试试。穿着合适吗？",en:"You can try it. Does it fit?",expect:["合适","大","小","长","短","好看","舒服","要"],hint:["有点儿大","很合适，我要了"],fn:"say whether it fits"},
 {say:"好的，请到那边付钱。谢谢！",en:"OK, please pay over there. Thanks!",end:true},
]},
{id:"r6",ilr:"1",title:"看病",en:"See a doctor: describe symptoms, answer questions, ask about medicine.",you:"You are the patient.",partner:"医生 (doctor)",turns:[
 {say:"你好，哪里不舒服？",en:"Hello, what's wrong?",expect:["疼","头","肚子","发烧","咳嗽","不舒服","感冒"],hint:["我头疼，还有点儿发烧","我肚子疼"],fn:"describe symptoms"},
 {say:"从什么时候开始的？",en:"When did it start?",expect:["昨天","前天","天","早上","晚上","星期","开始"],hint:["从昨天晚上开始","两天了"],fn:"say when it began"},
 {say:"你对什么药过敏吗？",en:"Are you allergic to any medicine?",expect:["不","没有","过敏","青霉素"],hint:["没有","我对…过敏"],fn:"answer about allergies"},
 {say:"问题不大，是感冒。不过这个药一天要吃三次，不能喝咖啡。",en:"Nothing serious, it's a cold. But take this medicine three times a day and no coffee.",c:true,expect:["几","天","可以","不能","什么时候","好","上班","工作","喝"],hint:["要吃几天？","那我可以上班吗？"],fn:"ask about the treatment"},
 {say:"吃三天就好了。多喝水，多休息。",en:"Three days and you'll be fine. Drink water, rest.",end:true},
]},
{id:"r7",ilr:"1+",title:"酒店的问题",en:"At a hotel: your room has a problem; ask for a change, negotiate.",you:"You are a guest calling the front desk.",partner:"前台 (front desk)",turns:[
 {say:"您好，前台。请问有什么可以帮您？",en:"Hello, front desk. How can I help?",expect:["房间","空调","热水","吵","坏","没有","不","问题"],hint:["我房间的空调坏了","房间里没有热水"],fn:"explain the problem"},
 {say:"非常抱歉。您的房间号是多少？",en:"So sorry. What's your room number?",expect:["号","房","零","一","二","三","四","五","六","七","八","九"],hint:["八零五","我住在三楼"],fn:"give the room number"},
 {say:"我们马上派人去看。不过今天客房都满了，不能换房间。",en:"We'll send someone right away. But we're full tonight, so we can't move you.",c:true,expect:["那","什么时候","修","多久","便宜","退","免费","怎么办","可以"],hint:["那什么时候能修好？","可以便宜一点儿吗？"],fn:"handle the complication",alt:[{if:["便宜","退","免费"],say:"这样吧，我们给您今晚打八折。"}]},
 {say:"大概半个小时。还需要别的吗？",en:"About half an hour. Anything else?",expect:["谢谢","早饭","几点","毛巾","水","不用","没有"],hint:["早饭几点开始？","再给我两瓶水"],fn:"ask for something else"},
 {say:"好的，马上送过去。打扰您了，祝您晚安。",en:"Right away. Sorry for the trouble, good night.",end:true},
]},
{id:"r8",ilr:"1+",title:"改变计划",en:"Call a friend to change a plan: explain why, suggest another time, agree on details.",you:"You can't make tomorrow's meet-up.",partner:"朋友 (friend)",turns:[
 {say:"喂？是你啊！明天我们还是两点在电影院见面吧？",en:"Hello? It's you! Still meeting at the cinema at two tomorrow?",expect:["不","对不起","不能","有事","明天","工作","考试","去不了"],hint:["对不起，明天我去不了","明天我有事"],fn:"say you can't come"},
 {say:"啊？怎么了？",en:"Oh? What happened?",expect:["因为","要","加班","考试","生病","家","老板","妈妈"],hint:["因为我要加班","我妈妈生病了"],fn:"give the reason"},
 {say:"那怎么办？票我已经买了，不能退。",en:"So what now? I've already bought the tickets, non-refundable.",c:true,expect:["那","换","晚上","后天","周末","可以","给","钱","别人","改"],hint:["可以换到晚上吗？","我把钱给你"],fn:"handle the complication"},
 {say:"晚上七点可以。在哪儿见？",en:"Seven in the evening works. Where shall we meet?",expect:["门口","地铁","电影院","饭馆","家","见","点"],hint:["电影院门口见","先在饭馆吃饭"],fn:"fix the details"},
 {say:"好，就这么定了。别再放我鸽子啊！",en:"OK, that's settled. Don't stand me up again!",end:true},
]},
{id:"r9",ilr:"1+",title:"退换手机",en:"Return a faulty phone: explain the fault, insist on a solution, agree on next steps.",you:"You bought the phone last week.",partner:"店员 (shop assistant)",turns:[
 {say:"您好，有什么问题吗？",en:"Hello, is there a problem?",expect:["手机","坏","不能","开机","充电","买","星期","上周"],hint:["我上个星期买的手机坏了","它不能充电"],fn:"explain the fault"},
 {say:"您有发票吗？是哪天买的？",en:"Do you have the receipt? When did you buy it?",expect:["有","发票","号","星期","上","这","天"],hint:["有，上星期三买的","这是发票"],fn:"show proof of purchase"},
 {say:"按规定，超过七天不能退钱，只能修。",en:"By the rules, after seven days there's no refund, only repair.",c:true,expect:["但是","可是","换","退","修","多久","新","质量","经理","要求"],hint:["可是它是新的，我要换一个","修要多长时间？"],fn:"handle the complication",alt:[{if:["经理","换"],say:"我问一下经理……好的，可以给您换一个新的。"}]},
 {say:"那请您留一下电话，好了我们通知您。",en:"Please leave your phone number; we'll let you know when it's ready.",expect:["电话","号码","一","三","五","八","九","零","什么时候"],hint:["我的电话是…","大概什么时候？"],fn:"leave contact details"},
 {say:"好的，三天以内。给您添麻烦了。",en:"OK, within three days. Sorry for the trouble.",end:true},
]},
{id:"r10",ilr:"2",title:"租房谈判",en:"Negotiate a lease: ask about terms, raise the pet clause, agree a compromise.",you:"You want to rent the flat but have a cat.",partner:"房东 (landlord)",turns:[
 {say:"您好，您对这套房子满意吗？有什么想问的？",en:"Hello, are you happy with the flat? Any questions?",expect:["租金","押金","多少","包括","水电","合同","期","物业"],hint:["房租包括水电费吗？","押金是多少？"],fn:"ask about the terms"},
 {say:"月租三千五，押一付三，水电自己交。租期最少一年。",en:"3,500 a month, one month's deposit plus three up front, utilities yours. One year minimum.",expect:["可以","便宜","贵","一点","少","考虑","长","短","签"],hint:["能便宜一点儿吗？","如果租两年呢？"],fn:"negotiate the price or term"},
 {say:"价格可以商量。不过合同里写了，不能养宠物。",en:"The price is negotiable. But the contract says no pets.",c:true,expect:["猫","但是","可是","保证","干净","安静","赔","押金","例外","理解","不会"],hint:["我养了一只猫，但是它很安静","我可以多交一些押金"],fn:"argue for an exception",alt:[{if:["押金","赔","保证"],say:"这样的话……多交一个月押金，我可以接受。"}]},
 {say:"那如果房子有损坏怎么办？",en:"And if there's damage to the flat?",expect:["赔","修","负责","原状","押金","扣","恢复"],hint:["我负责修好","可以从押金里扣"],fn:"propose a solution"},
 {say:"好吧，我们把这条写进合同。什么时候签？",en:"All right, we'll put that in the contract. When do we sign?",expect:["明天","今天","周","星期","现在","下","点","方便"],hint:["明天下午可以吗？","现在就可以"],fn:"set a time"},
 {say:"没问题。那明天见。",en:"No problem. See you tomorrow.",end:true},
]},
{id:"r11",ilr:"2",title:"求职面试",en:"A job interview: describe your experience, explain a gap, ask about the job.",you:"You are applying for a marketing job.",partner:"面试官 (interviewer)",turns:[
 {say:"你好，请先简单介绍一下你的工作经历。",en:"Hello, please briefly describe your work experience.",expect:["工作","公司","负责","经验","年","做过","毕业","市场"],hint:["我在一家公司做了三年市场","我负责…"],fn:"describe your experience"},
 {say:"你为什么想换工作？",en:"Why do you want to change jobs?",expect:["因为","希望","发展","机会","学习","挑战","工资","离"],hint:["因为我希望有更多发展的机会","我想学习新的东西"],fn:"explain your motivation"},
 {say:"我看你的简历上，去年有半年没有工作。是什么原因？",en:"I see on your CV you weren't working for six months last year. Why?",c:true,expect:["因为","家","照顾","学习","考试","旅行","休息","生病","准备","期间"],hint:["因为我在准备考试","我需要照顾家人，期间我也在学习"],fn:"explain the gap"},
 {say:"明白了。这个工作经常要出差，你可以接受吗？",en:"I see. This job involves frequent travel; is that acceptable?",expect:["可以","没问题","喜欢","接受","多久","一个月","几次","问题"],hint:["没问题，我喜欢出差","一个月大概几次？"],fn:"respond to a condition"},
 {say:"好的。你还有什么想问我们的吗？",en:"Good. Do you have any questions for us?",expect:["工资","什么时候","团队","培训","福利","通知","几","开始"],hint:["请问工资和福利怎么样？","什么时候能知道结果？"],fn:"ask about the job"},
 {say:"我们一周内通知你。谢谢你今天来。",en:"We'll let you know within a week. Thanks for coming.",end:true},
]},
{id:"r12",ilr:"2+",title:"投诉快递",en:"Complain about a lost delivery: state the facts, reject a weak offer, demand a remedy.",you:"Your parcel is a week late and the tracking stopped.",partner:"客服 (customer service)",turns:[
 {say:"您好，这里是客服中心，请问有什么可以帮您？",en:"Hello, customer service. How can I help?",expect:["快递","包裹","没","收到","一个星期","物流","显示","单号"],hint:["我的包裹一个星期了还没收到","物流信息三天没有更新"],fn:"state the problem"},
 {say:"请您提供一下单号，我帮您查询。",en:"Please give me the tracking number and I'll check.",expect:["单号","是","一","二","三","四","五","六","七","八","九","零","号"],hint:["单号是…","我这就发给您"],fn:"give the details"},
 {say:"查到了，包裹在中转站丢失了。我们可以给您赔偿五十元。",en:"Found it: the parcel was lost at the hub. We can compensate you fifty yuan.",c:true,expect:["不","接受","价值","原价","全额","要求","赔偿","规定","投诉","不够","合理"],hint:["我不能接受，东西的价值是五百元","按规定应该全额赔偿"],fn:"reject the offer and make a demand",alt:[{if:["全额","规定","价值","投诉"],say:"我理解您的心情。按照保价规定，我们可以赔偿您申报的价值。"}]},
 {say:"那请您把购买凭证发给我们，我们三个工作日内处理。",en:"Then please send us the proof of purchase; we'll handle it within three working days.",expect:["如果","超过","怎么","保证","书面","邮件","确认","没有"],hint:["如果三天没有处理呢？","请给我一个书面确认"],fn:"pin down the commitment"},
 {say:"我会给您发邮件确认。再次向您道歉。",en:"I'll confirm by email. Once again, our apologies.",end:true},
]},
];
let RPS=null,rpTimer=null,ttsDoneCb=null,ttsDoneT=null;
function speakThen(text,cb){clearTimeout(ttsDoneT);ttsDoneCb=null;const ms=600+[...text].length*260;if(!canSpeak()){setTimeout(cb,Math.min(ms,2500));return}
  if(NATIVE){ttsDoneCb=cb;ttsDoneT=setTimeout(()=>{if(ttsDoneCb===cb){ttsDoneCb=null;cb()}},ms+1500);speak(text,false);return}
  if("speechSynthesis" in window&&!tts){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="zh-CN";u.rate=baseRate();const vs=speechSynthesis.getVoices(),v=(S.set.voice&&vs.find(v=>v.voiceURI===S.set.voice))||vs.find(v=>/zh[-_]CN/i.test(v.lang))||vs.find(v=>/^zh/i.test(v.lang));if(v)u.voice=v;let done=false;const fin=()=>{if(done)return;done=true;clearTimeout(ttsDoneT);cb()};u.onend=fin;u.onerror=fin;ttsDoneT=setTimeout(fin,ms+1500);speechSynthesis.speak(u);return}catch(e){}}
  speak(text,false);ttsDoneT=setTimeout(cb,ms);
}
function rpTurn(){return RPS?RPS.rp.turns[RPS.i]:null}
function rpStart(id){const rp=RP.find(r=>r.id===id);if(!rp)return;rpAbort();OP=null;RPS={rp,i:0,replies:[],cur:"",phase:"partner",extra:null,hints:0,heard:0,secs:0,t0:0,showEn:{},start:Date.now()};renderOpi();window.scrollTo({top:0});rpPartner()}
function rpAbort(){if(!RPS)return;clearTimeout(rpTimer);clearTimeout(ttsDoneT);ttsDoneCb=null;stopSpeech();RPS=null}
function rpPartner(){
  if(!RPS)return;const t=rpTurn();if(!t){rpFinish();return}RPS.phase="partner";RPS.cur="";renderOpi();
  const line=RPS.extra?RPS.extra:null;RPS.extra=null;
  const go=()=>{if(!RPS)return;speakThen(t.say,()=>{if(!RPS||RPS.phase!=="partner")return;if(t.end){rpFinish();return}RPS.phase="you";RPS.t0=Date.now();renderOpi();if(rec)rpListen()})};
  if(line)speakThen(line,()=>setTimeout(go,250));else go();
}
function rpCtx(){return{free:true,card:{id:"rp",toks:[],en:""},root:"#rPractice",render:renderOpi,done:heard=>{if(!RPS||RPS.phase!=="you")return;const h=(heard||"").trim();if(h){RPS.cur+=(RPS.cur&&!/[，。？！,.?!]$/.test(RPS.cur)?"，":"")+h;RPS.heard++}
  if(!h&&nativeErr){RPS.err=nativeErr}renderOpi();
  if(RPS.cur&&S.set.auto){clearTimeout(rpTimer);rpTimer=setTimeout(()=>{if(RPS&&RPS.phase==="you"&&!listening)rpSubmit()},2500)}}}}
function rpListen(){if(!RPS||RPS.phase!=="you"||listening)return;clearTimeout(rpTimer);startRec(rpCtx());renderOpi()}
function rpSubmit(text){
  if(!RPS||RPS.phase!=="you")return;clearTimeout(rpTimer);if(listening){abandonRec()}
  const t=rpTurn(),reply=(text!=null?text:RPS.cur).trim();RPS.secs+=Math.max(1,Math.round((Date.now()-RPS.t0)/1000));
  const hit=(t.expect||[]).filter(k=>reply.includes(k));
  RPS.replies.push({i:RPS.i,text:reply,ok:hit.length>0,fn:t.fn,c:!!t.c,hint:t.hint});
  if(t.alt&&reply){const a=t.alt.find(a=>a.if.some(k=>reply.includes(k)));if(a)RPS.extra=a.say}
  RPS.i++;rpPartner();
}
function rpSkip(){if(!RPS||RPS.phase!=="you")return;rpSubmit("")}
function rpFinish(){
  if(!RPS||RPS.phase==="done")return;clearTimeout(rpTimer);RPS.phase="done";stopSpeech();
  const text=RPS.replies.map(r=>r.text).filter(Boolean).join("。"),secs=Math.max(10,RPS.secs);
  const a=opiAnalyze(text,secs),need=RPS.replies.length,ok=RPS.replies.filter(r=>r.ok).length,comp=RPS.replies.find(r=>r.c);
  let band=a.band;const cov=need?ok/need:0;
  if(cov<0.5)band=ILR_ORDER[Math.max(0,bandRank(band)-1)];
  if(comp&&!comp.ok&&bandRank(band)>bandRank("1"))band=ILR_ORDER[bandRank(band)-1];
  RPS.a=Object.assign(a,{band,cov,ok,need,compOk:!!(comp&&comp.ok)});
  S.opi.push({day:today(),ilr:RPS.rp.ilr,pid:RPS.rp.id,chars:a.chars,cpm:a.cpm,band,rp:true,cov:Math.round(100*cov)});if(S.opi.length>60)S.opi=S.opi.slice(-60);
  logReview();save();renderOpi();window.scrollTo({top:0});
}
function rpListHTML(ilr){const list=RP.filter(r=>r.ilr===ilr);if(!list.length)return`<p class="hint" style="text-align:left">No role-plays at ILR ${esc(ilr)} yet — the prompts above cover this level.</p>`;const done=new Set((S.opi||[]).filter(r=>r.rp).map(r=>r.pid));
  return`<div class="dlist">${list.map(r=>`<button class="drow" data-rp="${r.id}"><span class="dn"><span lang="zh-CN">${esc(r.title)}</span> · ${esc(r.en)}<small>${r.turns.filter(t=>!t.end).length} turns · partner: ${esc(r.partner)}${done.has(r.id)?" · done":""}</small></span><span class="dc">›</span></button>`).join("")}</div>`}
function rpHTML(){
  const r=RPS.rp,t=rpTurn(),cur=RPS.i;
  const head=`<div class="card" style="text-align:start"><span class="lv">ILR ${r.ilr} · role-play</span><div class="cmph"><span lang="zh-CN">${esc(r.title)}</span> · ${esc(r.en)}</div><div class="hint" style="text-align:left">${esc(r.you)} Your partner: ${esc(r.partner)}. Reply to each line in Chinese; the partner answers and moves on.</div></div>`;
  const lines=[];
  r.turns.slice(0,Math.min(cur+1,r.turns.length)).forEach((tt,i)=>{const rep=RPS.replies.find(x=>x.i===i);
    lines.push(`<div class="rpl p${i===cur&&RPS.phase!=="done"?" now":""}"><span class="who">${esc(r.partner.split(" ")[0])}</span><span class="zh" lang="zh-CN">${esc(tt.say)}</span>${RPS.showEn[i]||RPS.phase==="done"?`<span class="en">${esc(tt.en)}</span>`:`<button class="back" data-rpen="${i}">meaning</button>`}</div>`);
    if(rep)lines.push(`<div class="rpl y${rep.ok?"":" miss"}"><span class="who">You</span><span class="zh" lang="zh-CN">${rep.text?esc(rep.text):"(no reply)"}</span><span class="en">${rep.ok?"✓ "+esc(rep.fn):"missed: "+esc(rep.fn)}</span></div>`)});
  const chat=`<div class="rpchat">${lines.join("")}</div>`;
  if(RPS.phase==="partner")return head+chat+`<div class="card" style="text-align:center"><div class="hint">${esc(r.partner.split(" ")[0])} is speaking… ${canSpeak()?"":"(no voice here — read the line)"}</div><div class="tools"><button class="btn" id="rpSkipP">Skip ahead</button><button class="btn" id="rpQuit">Quit</button></div></div>`;
  if(RPS.phase==="you"){const hint=RPS.showHint===cur;
    return head+chat+`<div class="card" style="text-align:center"><div class="meta"><span>Your turn${t.c?" · complication":""}</span><span>${esc(t.fn)}</span></div>
      <div class="heard" lang="zh-CN" style="min-height:28px">${esc(RPS.cur)||"<span class='hint'>say your reply…</span>"}</div>
      ${listening?`<div class="live" id="live" lang="zh-CN"></div>${NATIVE?`<div class="meter"><i id="lvl"></i></div>`:""}`:""}
      ${hint?`<div class="words">${t.hint.map(h=>`<span class="wd" lang="zh-CN">${esc(h)}</span>`).join("")}</div>`:""}
      ${rec?`<div class="tools">${listening?`<button class="btn mic on" id="rpStop">${MIC}Stop</button>`:`<button class="btn mic main" id="rpSay">${MIC}${RPS.cur?"Say more":"Speak"}</button>`}${RPS.cur&&!listening?`<button class="btn main" id="rpNext">Done, next</button>`:""}<button class="btn" id="rpHear">${SPK}Hear again</button>${hint?"":`<button class="btn" id="rpHint">Hint</button>`}<button class="btn" id="rpSkipY">Skip</button></div>`
      :`<form class="tin" id="rpForm" style="margin-top:8px"><input id="rpIn" lang="zh-CN" placeholder="Type your reply in Chinese" autocomplete="off"><button class="btn main" style="min-width:0">Send</button></form><div class="tools">${canSpeak()?`<button class="btn" id="rpHear">${SPK}Hear again</button>`:""}${hint?"":`<button class="btn" id="rpHint">Hint</button>`}<button class="btn" id="rpSkipY">Skip</button></div>`}
      ${RPS.err?`<div class="msg">${esc(RPS.err)}</div>`:""}</div>`;
  }
  const a=RPS.a,missed=RPS.replies.filter(x=>!x.ok);
  return head+chat+`<div class="card sum" style="margin-top:10px"><div class="verdict">≈ ILR ${a.band} · ACTFL ${ACTFL_FOR_ILR[a.band]||""}</div>
    <div class="score"><div><b>${a.ok}/${a.need}</b><span>turns handled</span></div><div><b>${a.compOk?"yes":"no"}</b><span>complication handled</span></div><div><b>${a.chars}</b><span>characters</span></div><div><b>${a.cpm}</b><span>per minute</span></div></div>
    ${missed.length?`<div class="cmph" style="margin-top:8px">Turns to work on</div><ul class="tips">${missed.map(m=>`<li>${esc(m.fn)} — try: <span lang="zh-CN">${m.hint.map(esc).join("　")}</span></li>`).join("")}</ul>`:`<p class="msg">Every turn handled, including the complication. Try a higher level.</p>`}
    ${a.tips.length?`<ul class="tips">${a.tips.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
    <div class="tools" style="margin-top:10px"><button class="btn main" id="rpAgain">Same role-play again</button><button class="btn" id="rpBack">Other role-plays</button></div></div>`;
}
