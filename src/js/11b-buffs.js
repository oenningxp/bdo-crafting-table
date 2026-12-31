/* ================= BUFFS FOR LIFE SKILLS (on the page of every life skill item) =================
   Two sets, picked with a switch: the most weight (and mastery) or the most EXP. One row per slot of buffs that don't stack with
   each other, shown as one square: a click lists its options, like swapping an ingredient, or leaves it out. Effects: the game's item texts, plus the official event pages.
   Option: [game item id (0 = no page), name, {lt, exp, m (mastery), t (seconds off a cooking/alchemy craft), <skill>: EXP of that skill}, minutes, note, end] */
const BFAC=["cooking","alchemy"],BFE=(y,m,d,h)=>Date.UTC(y,m-1,d,h||0);
const BUFFS=[
  ["draught","Draught","use",[[800,"Viridian Draught",{lt:300,exp:30,m:25,t:3},20],[791,"Verdure Draught",{lt:200,exp:20,t:1},20],[767695,"Deep Blue Tidal Draught",{fishing:30,mf:100},600],[767693,"Tidal Draught",{fishing:20,mf:50},180],[757031,"Fiery Celerity Draught",{training:30},600],[796,"Celerity Draught",{training:20,sailing:20},180],[890074,"Endless Ocean Draught",{sailing:25,barter:25},600],[890072,"Ocean Draught",{sailing:20,barter:20},180],[792,"Beast's Draught",{lt:100},20],[750,"Elixir of Flowing Time",{exp:15},15],[749,"Elixir of Time",{exp:10},10]]],
  ["perfume","Perfume","use",[[890,"Perfume of Verdure",{lt:300,exp:25,m:50},20],[735,"Perfume of Swiftness",{lt:200,exp:20},20]]],
  ["meal","Meal","use",[[9691,"Seafood Cron Meal",{lt:250,exp:10,m:25,t:.6},120],[9642,"Marvelous Eilton Meal",{lt:300,processing:25},600],[9643,"Marvelous Balacs Lunchbox",{fishing:25},600],[9649,"Oquilla Wave Meal",{sailing:25,barter:25},600],[9458,"Fresh Whale Meat Salad",{exp:15},120],[9456,"Whale Meat Salad",{exp:10},90],[9641,"Special Eilton Meal",{lt:100,processing:10},120],[9207,"Sute Tea",{exp:8},90],[9637,"Special Drieghanese Meal",{lt:100},90],[9692,"Simple Cron Meal",{lt:100},120],[9490,"Skewered Llama Cheese Melt",{lt:100},60]]],
  ["r1","Royal dish","use",[[821140,"Assorted Kimchi",{lt:100,exp:250},180,"Royal Workshop"],[821141,"Tricolor Namul",{lt:50,exp:150},180,"Royal Workshop"]]],
  ["r2","Royal hot pot","use",[[821142,"Yeolgujatang",{lt:100,m:500},180,"Royal Workshop"],[821143,"Gujeolpan",{lt:50,m:300},180,"Royal Workshop"]]],
  ["r3","Royal medicine","use",[[821144,"Mystical Herbal Medicine",{lt:100},180,"Royal Workshop"],[821145,"Mellow Herbal Medicine",{lt:50},180,"Royal Workshop"]]],
  ["villa","Villa","use",[[43704,"[Villa] Turning Gates",{exp:10},180,"Villa, or your campsite with the Secret Book of Old Moon"]]],
  ["florin","Scroll","use",[[768064,"Secret Book of Florin",{exp:20,m:100},60,"Loyalties shop, weekly quests and events"]]],
  ["house","Residence","use",[[790781,"Blessing of Mystic Beasts - Life Skill Mastery",{m:100},60,"Doesn't stack with other residence furniture buffs"]]],
  ["ev1","Event item","ev",[[0,"[Event] Grim Reaper's Respite (Life)",{lt:200,exp:50,m:50},60,"10 Grim Reaper's Seals each, up to 10 per family. Removed on Jan 28",BFE(2027,1,28,6),"10982"]]],
  ["ev2","Hot Time","ev",[[0,"Calpheon Ball Hot Time",{exp:100,nt:1},0,"Always on for every server while it lasts",BFE(2026,12,31,6),"10981"]]],
  ["ev3","Event item","ev",[[750490,"[Event] Lara's Warm Black Tea",{lt:100,exp:30},180,"From past events: worth checking your storage"]]],
  ["ev4","Event item","ev",[[750589,"[Event] Giovan Grolin's Support Scroll",{exp:20,m:100},60,"From season and login rewards"]]],
  ["vp","Value Pack","on",[[17098,"Value Pack",{lt:200,exp:30},0,"Pearl Shop, coupons and events"]]],
  ["om","Old Moon","on",[[601205,"Secret Book of Old Moon",{exp:50},0,"Pearl Shop. Stacks with the other EXP buffs"]]],
  ["stone","Alchemy stone","on",[[761850,"Shining Khan's Heart: Life",{lt:120,exp:30,m:25,t:2.5},0],[761849,"Splendid Khan's Heart: Life",{lt:105,exp:30,m:25,t:2},0],[45514,"Khan's Heart: Life",{lt:70,exp:30,m:25,t:1.3},0],[45296,"Shining Alchemy Stone of Life",{lt:120,t:2.5},0],[45292,"Splendid Alchemy Stone of Life",{lt:105,t:2},0],[45288,"Resplendent Alchemy Stone of Life",{lt:90,t:1.7},0],[721092,"Treant's Tear",{lt:50,exp:30,t:1},0,"Quest reward of the season questline [Life 101], once per family"],[45265,"Imperfect Alchemy Stone of Life",{lt:15,t:0.5},0],[761848,"Resplendent Khan's Heart: Life",{lt:90,exp:30,m:25,t:1.7},0],[45280,"Sturdy Alchemy Stone of Life",{lt:60,t:1.1},0],[45284,"Sharp Alchemy Stone of Life",{lt:75,t:1.4},0],[750472,"[Event] Stella's Spirit Stone (7 Days)",{m:100},0]]],
  ["ls","Lightstones","on",[[762006,"Trained (4× Wind: Feather)",{lt:150},0,"The four stones give 80 LT, the set 70"],...[["cooking","Cooking",764014],["alchemy","Alchemy",764015],["processing","Processing",764016],["gathering","Gathering",764011],["fishing","Fishing",764012],["training","Training",764017],["sailing","Sailing",764020]].map(([k,n,g])=>[g,`Choice & Focus: ${n}`,{[k]:44},0,`Takes 500 ${n} mastery away`]),[764001,"Delotia (3× Flora: Wildlife)",{exp:26},0,"Keeps your mastery"]]],
  ["cry","Crystals","on",[[15662,"4× Combined Magic Crystal - Gervish",{lt:150},0,"75 LT for two and 75 more for four"]]],
  ["orb","Orb","on",[[933601,"Evergreen Orb",{exp:90},0]]]
];
/* left out until ticked: what is worn or always active, and items of past events */
const bfOpt=(k,kind)=>kind==="on"||k==="ev3"||k==="ev4";
let BF=Object.assign({goal:"lt",off:{},on:{},pick:{}},LS.get("bdoct-buff",{}));
const bfExp=(e,sk)=>(e.exp||0)+(e[sk]||0),bfTimed=(sk,r)=>BFAC.includes(sk)&&r&&!r.pt,bfM=(e,sk)=>(e.m||0)+(sk==="fishing"?e.mf||0:0),bfMast=sk=>!!(LSK[sk]&&LSK[sk][0]);
/* which life skill an item's page is about */
function bfSkill(id,r){const s=r&&String(r.sk).toLowerCase();if(s&&["cooking","alchemy","processing"].includes(s)&&!/^Imperial/.test(r.pt||""))return s;if(r)return "";return ["Fishing","Gathering"].filter(t=>inTab(id,t)).map(t=>t.toLowerCase())[0]||""}
/* how good an option is for the goal; 0 = it does nothing for it */
function bfScore(e,sk,goal,timed){const x=bfExp(e,sk)*(e.nt&&sk==="trading"?0:1),m=bfMast(sk)?bfM(e,sk):0,t=timed?e.t||0:0;
  return goal==="exp"?(x||t?x+t*20+m*.001:0):(e.lt||m?(e.lt||0)*100+m+t+x*.001:0)}
function bfRows(sk,goal,r){const n=Date.now(),timed=bfTimed(sk,r),o=[];
  for(const [k,label,kind,L] of BUFFS){const A=L.filter(x=>!x[5]||x[5]>n).map(x=>[x,bfScore(x[2],sk,goal,timed)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);if(!A.length)continue;
    const want=(BF.pick[goal+sk]||{})[k],cur=A.find(x=>x[1]===want)||A[0],on=bfOpt(k,kind)?!!BF.on[k]:!BF.off[k];o.push({k,label,kind,A,cur,on})}
  return o}
function bfFx(e,sk,timed,goal){const p=[];if(e.lt)p.push(["lt",`+${fmt(e.lt)} LT`]);const x=bfExp(e,sk);if(x)p.push(["exp",`+${x}% EXP`]);if(bfMast(sk)&&bfM(e,sk))p.push(["m",`+${bfM(e,sk)} mastery`]);if(timed&&e.t)p.push(["t",`−${e.t} s per craft`]);
  return p.sort((a,b)=>(b[0]===goal)-(a[0]===goal)).map(([k,t])=>`<b class="${k===goal?"hi":""}">${t}</b>`).join(" ")}
let bfWas=0;
const bfDur=m=>!m?"":m>=120&&m%60===0?m/60+" h":m+" min";
/* active events of the news feed that talk about life EXP, weight or mastery and aren't in the table above */
function bfNews(){try{return activeEvents().filter(x=>{const s=(steamEvents().find(y=>y.s.title===x.s.title)||x).s;return /life exp|life skill mastery|weight limit/i.test((s.html||"")+" "+(s.title||""))&&!/hot time|grim reaper/i.test(s.title)&&!BUFFS.some(b=>b[3].some(y=>y[6]&&String(x.i)===y[6]))}).slice(0,4)}catch{return []}}
/* the LT of what is worn or always active is never added: the limit the game shows already has it (a Value Pack turned on here was counted twice, 29/12/2026) */
function bfSum(R,sk){const s={lt:0,exp:0,m:0,t:0};for(const x of R)if(x.on){const e=x.cur[2];s.lt+=x.kind==="on"?0:e.lt||0;s.exp+=bfExp(e,sk);s.m+=bfM(e,sk);s.t+=e.t||0}return s}
/* the ticked buffs on top of the profile's life gear, for the calculator and the planner (BF.calc). Where the profile already has a buff of
   the same row (its meal, its stone…), only what the ticked one gives beyond it counts */
let BFX={};
function bfExtra(sk){const c=BFX[sk];if(c&&Date.now()-c.at<60000)return c;const B=lSet(sk),mine=new Set([...(B.cons||[]),(B.eq.alch||[])[0],(B.eq.orb||[])[0]].map(Number)),o={m:0,exp:0,at:Date.now()};
  for(const x of bfRows(sk,BF.goal,null))if(x.on){if(x.k==="ls"&&(B.ls||[]).some(Boolean))continue;const e=x.cur[2],p=(x.A.find(a=>a[0]&&mine.has(a[0]))||[])[2]||{};o.m+=Math.max(0,bfM(e,sk)-bfM(p,sk));o.exp+=Math.max(0,bfExp(e,sk)-bfExp(p,sk))}
  return BFX[sk]=o}
const skillNow=sk=>{const x=lifeSkill(sk);if(!BF.calc)return x;const b=bfExtra(sk);return Object.assign({},x,{mast:Math.min(3000,x.mast+b.m),exp:x.exp+b.exp})};
function buffHtml(id){const r=recipe(id),sk=bfSkill(id,r);if(!sk)return "";const g=BF.goal,timed=bfTimed(sk,r),R=bfRows(sk,g,r),sum=bfSum(R,sk);
  const tile=x=>{const n=x.cur[1];return `<button type="button" class="bfq${x.on?"":" off"}" data-bfslot="${x.k}" aria-haspopup="listbox" title="${esc(x.label)}: ${x.on?esc(n):"none"}" aria-label="${esc(x.label)}: ${x.on?esc(n):"none"}. Change">${bfIco(x.cur)}<small>${esc(x.label)}</small></button>`};
  const N=bfNews(),A=R.filter(x=>x.kind!=="on"),W=R.filter(x=>x.kind==="on"),grid=(L,x)=>`<div class="bfg">${L.map(tile).join("")}${x||""}</div>`,fl=+settings.fairy||0,
    fairy=r?`<button type="button" class="bfq${fl?"":" off"}" data-bfslot="fairy" aria-haspopup="listbox" title="Fairy: ${fl?"Feathery Steps "+FYR[fl]:"none"}" aria-label="Fairy: ${fl?"Feathery Steps "+FYR[fl]:"none"}. Change">${FAIRYI(fl)}<small>Fairy${fl?" "+FYR[fl]:""}</small></button>`:"";
  let out=[];if(r){const lt=ltFree();
    if(g==="lt"){if(settings.lt>0){const a=fitLt(id),l2=ltFree(sum.lt),b=fitLt(id,l2);if(b&&b.q)out.push(`${fmtLT(lt)} → <b>${fmtLT(l2)}</b> free${fairyT()}: <b>${fmt(b.crafts)} crafts</b>${a&&a.crafts?` instead of ${fmt(a.crafts)}`:""} (${b.out>b.mat+.005?`${fmtLT(b.out)} once crafted`:`${fmtLT(b.mat)} of ingredients`}). <button data-bfmake="${b.q}">Make ${fmt(b.q)}</button>`)}else out.push("Type your weight limit in the calculator to see how many crafts this set lets you carry.")}
    else if(r.exp)out.push(`One craft: ${fmt(r.exp)} → <b>${fmt(Math.round(r.exp*(1+sum.exp/100)))} EXP</b> with the ticked buffs alone.`);else out.push("The game data has no EXP for this recipe.")}
  return `<h3>Recommended buffs · ${esc(LSKN[sk])}</h3><section class="bfs"><div class="seg" role="group" aria-label="What to maximize"><button data-bfgoal="lt" class="${g==="lt"?"on":""}" aria-pressed="${g==="lt"}">Maximize LT</button><button data-bfgoal="exp" class="${g==="exp"?"on":""}" aria-pressed="${g==="exp"}">Maximize EXP</button></div>
    <p class="bfsum"><b>+${fmt(sum.lt)} LT</b><b>+${fmt(sum.exp)}% EXP</b>${bfMast(sk)?`<b>+${fmt(sum.m)} mastery</b>`:""}${timed&&sum.t?`<b>−${+sum.t.toFixed(1)} s per craft</b>`:""}</p>${out.map(t=>`<p class="cltout">${t}</p>`).join("")}
    ${r?`<label class="chk"><input type="checkbox" data-bfcalc${BF.calc?" checked":""}> Use these buffs in the calculator (mastery, EXP and time)</label>`:""}
    ${A.length?`<h4>Use before you start</h4>${grid(A)}`:""}${W.length||fairy?`<h4>Worn or always active</h4><p class="note">Turn on the ones you use, for their EXP, mastery and time. Their LT isn't added: the weight limit the game shows already includes it${fairy?" (all but the fairy)":""}.</p>${grid(W,fairy)}`:""}
    ${N.length?`<p class="note">These events also mention life EXP, mastery or weight: ${N.map(x=>`<a href="#ev-${esc(x.p.id)}-${esc(x.i)}">${esc(x.s.title)}</a>`).join(", ")}.</p>`:""}</section>`}
const bfIco=([gid,name])=>`<span class="bfi"><i>${esc(name.replace(/^\[[^\]]*\] /,"").split(" ").map(w=>w[0]).join("").slice(0,2))}</i>${gid?`<img src="icons/${gid}.webp" alt="" loading="lazy" data-oe="rm">`:""}</span>`;
const FAIRYI=n=>`<span class="bfi"><img src="icons/fairy-steps-${n||1}.webp" alt=""></span>`; // the game has one picture per level
/* the options of one square */
function bfList(btn){const was=btn.parentNode.querySelector(`.swappop[data-k="${btn.dataset.bfslot}"]`);document.querySelectorAll(".swappop").forEach(p=>p.remove());if(was)return;
  const show=h=>{btn.insertAdjacentHTML("afterend",`<div class="swappop bfpop" role="listbox" data-k="${btn.dataset.bfslot}" style="top:${btn.offsetTop+btn.offsetHeight+4}px">${h}</div>`);btn.nextElementSibling.scrollIntoView({block:"nearest"})};
  if(btn.dataset.bfslot==="fairy"){const c=+settings.fairy||0,o=(n,h)=>`<button type="button" role="option" aria-selected="${n===c}" class="${n===c?"on":""}" data-bfairy="${n}">${h}</button>`;
    return show(`<div class="sh"><span>Your fairy's Feathery Steps: counted in every weight calculation, stopping 1% short so the game doesn't slow you down</span></div>${[5,4,3,2,1].map(n=>o(n,`${FAIRYI(n)}<span class="bft"><span>Feathery Steps ${FYR[n]}</span><span class="bfx"><b class="hi">Carry up to ${100+n*5}% of your limit</b></span></span>`)).join("")}${o(0,"None")}`)}
  const id=$("#buffBox").dataset.id,r=recipe(id),sk=bfSkill(id,r),g=BF.goal,timed=bfTimed(sk,r),x=bfRows(sk,g,r).find(y=>y.k===btn.dataset.bfslot);if(!x)return;
  const opt=(a,i)=>{const [gid,name,e,min,note,end]=a,m=gid&&GID2[gid]&&mkt(GID2[gid]),on=x.on&&a===x.cur;
    const info=[bfDur(min)+(min?` (${fmt(Math.ceil(480/min))} for 8 h)`:""),m?`${short(m[0])}, ${m[1]?fmt(m[1])+" for sale":"none for sale"}`:"",end?`ends in ${dur(end-Date.now())}`:"",note||""].filter(Boolean).map(esc).join(" · ");
    return `<button type="button" role="option" aria-selected="${on}" class="${on?"on":""}" data-bfpick="${x.k}" data-n="${esc(name)}">${bfIco(a)}<span class="bft"><span>${esc(name)}${!i&&x.A.length>1?" <em>best</em>":""}</span><span class="bfx">${bfFx(e,sk,timed,g)}</span>${info?`<small>${info}</small>`:""}</span></button>`};
  const [cg,,,,,,ev]=x.cur,pid=cg&&GID2[cg],go=pid?`<a href="#${esc(pid)}">Open item page</a>`:ev?`<a href="https://www.naeu.playblackdesert.com/en-US/News/Detail?groupContentNo=${ev}" target="_blank" rel="noopener">Open event page</a>`:"";
  show(`<div class="sh"><span>${esc(x.label)}: pick one</span>${go}</div>${x.A.map(opt).join("")}<button type="button" role="option" aria-selected="${!x.on}" class="${x.on?"":"on"}" data-bfpick="${x.k}" data-n="">None</button>`)}
/* the buffs of new events, read by the server from the official event pages (worker/buffs.js). What the table above already has stays as we wrote it */
let bfAt=0;
function bfMerge(L){const key=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,""),num=n=>Math.max(0,Math.min(1000,+n||0));
  for(const b of BUFFS)for(let i=b[3].length;i--;)if(b[3][i][7])b[3].splice(i,1);
  const have=new Set(BUFFS.flatMap(b=>b[3].flatMap(x=>[key(x[1]),x[6]?"no"+x[6]:""])));
  for(const x of L||[]){if(!x||!x.e||!(x.end>Date.now())||have.has(key(x.name))||x.hot&&have.has("no"+x.no))continue;const e={};for(const k in x.e)if(/^[a-z]{1,12}$/.test(k))e[k]=num(x.e[k]);
    BUFFS.find(b=>b[0]===(x.hot?"ev2":"ev1"))[3].push([0,String(x.name),e,num(x.min),x.hot?"Read from the event page":`From “${x.title}”, read from the event page`,x.end,String(+x.no||0),1])}BFX={}}
function bfLoad(){if(Date.now()-bfAt<6e5)return;bfAt=Date.now();const c=LS.get("bdoct-evbuffs",null);if(c)bfMerge(c.L);if(c&&Date.now()-c.at<(c.wait?6e5:4*36e5))return;
  fetch("/api/buffs").then(r=>r.ok?r.json():null).then(d=>{if(!d||!Array.isArray(d.L))return;if(d.wait&&!d.L.length&&c&&c.L)d.L=c.L;LS.set("bdoct-evbuffs",{at:Date.now(),wait:d.wait,L:d.L});bfMerge(d.L);const b=$("#buffBox");if(b&&!b.hidden&&!b.querySelector(".swappop"))paintBuffs(b.dataset.id)}).catch(()=>{})}
function paintBuffs(id){if(bfSkill(id,recipe(id)))bfLoad();const b=$("#buffBox");if(b){b.innerHTML=buffHtml(id);b.hidden=!b.innerHTML}}
function bfSave(){BF.m=Date.now();BFX={};LS.set("bdoct-buff",BF);pfPush();const b=$("#buffBox");if(b){paintBuffs(b.dataset.id);if(BF.calc||bfWas)renderCalc(b.dataset.id)}bfWas=BF.calc}
/* an amount that was the most that fit stays the most that fits */
function fairySet(n){const id=$("#buffBox").dataset.id,f=fitLt(id),full=f&&f.q===settings.qty;settings.fairy=n;LS.set("bdoct-set",settings);if(full)useLt(id);else renderCalc(id);paintBuffs(id)}
document.addEventListener("click",e=>{const x=e.target.closest("[data-bfgoal],[data-bfmake],[data-bfpick],[data-bfslot],[data-bfairy]");if(!x)return;
  if(x.dataset.bfairy){fairySet(+x.dataset.bfairy);const q=document.querySelector('[data-bfslot="fairy"]');if(q)q.focus();return}
  if(x.dataset.bfslot){bfList(x);return}
  if(x.dataset.bfpick){const k=x.dataset.bfpick,n=x.dataset.n,b=$("#buffBox").dataset.id,key=BF.goal+bfSkill(b,recipe(b)),opt=bfOpt(k,BUFFS.find(y=>y[0]===k)[2]),S=opt?BF.on:BF.off;
    if(n)(BF.pick[key]=BF.pick[key]||{})[k]=n;if(opt===!!n)S[k]=1;else delete S[k];bfSave();const q=document.querySelector(`[data-bfslot="${k}"]`);if(q)q.focus();return}
  if(x.dataset.bfgoal){BF.goal=x.dataset.bfgoal;bfSave();const b=document.querySelector(`[data-bfgoal="${BF.goal}"]`);if(b)b.focus();return}
  const id=$("#buffBox").dataset.id;settings.qty=+x.dataset.bfmake;LS.set("bdoct-set",settings);const i=$("#cQty");if(i)i.value=settings.qty;renderCalc(id);pinSync(id)});
document.addEventListener("change",e=>{const t=e.target;if(t.dataset&&"bfcalc"in t.dataset){BF.calc=t.checked?1:0;bfSave()}});
