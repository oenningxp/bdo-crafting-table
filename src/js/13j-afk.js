/* ================= CRAFT TIME (calculator), AFK PLANNER (#afk) AND STOCK ALERTS ================= */
const AFSK=["alchemy","cooking","processing"],AFN={alchemy:SK_ALC,cooking:SK_COOK,processing:SK_PRO};
const newAF=o=>Object.assign({sk:"alchemy",h:8,sort:"profit",have:{},mk:0,bf:0,loss:0,big:1,deep:1},o);let AF=newAF(LS.get("bdoct-afk",{}));
settings.sec=settings.sec||{};
const saveSet=()=>LS.set("bdoct-set",settings),afSave=()=>LS.set("bdoct-afk",AF);
const secTxt=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h} h${m?` ${m} min`:""}`:m?`${m} min`:`${s} s`};
/* ---- how long a batch takes. The time of one craft depends on tool, clothes, stone and buffs, so the player gives it: per craft, or
   the total the game shows for the amount in the calculator */
const ctSkill=id=>{const r=recipe(id),s=r&&String(r.sk).toLowerCase();return r&&AFSK.includes(s)&&!/^Imperial/.test(r.pt||"")?s:""};
const ctBuff=id=>{const r=recipe(id),sk=ctSkill(id);return bfTimed(sk,r)?bfSum(bfRows(sk,BF.goal,r),sk).t:0};
const ctSec=(sk,cut)=>{const s=+settings.sec[sk]||0;return s&&cut?Math.max(Math.min(s,1),s-cut):s};
function timeHtml(id){const sk=ctSkill(id);if(!sk)return "";
  return `<div class="ctime"><div class="prow"><label title="Depends on your tool, clothes, alchemy stone and buffs">Seconds per craft<input type="number" id="cSec" min="0" step="any" value="${settings.sec[sk]?+settings.sec[sk].toFixed(2):""}" placeholder="e.g. 1.6"></label>
    <label title="The time the game shows for the amount above: the seconds per craft are worked out from it">or total the game shows (s)<input type="number" id="cTot" min="0" step="any" placeholder="e.g. 4587"></label>
    <label>Hours to fill<input type="number" id="cHrs" min="0" step="any" value="${AF.h||""}" placeholder="8"></label></div>
    <label class="ctb" id="cBfL" hidden><input type="checkbox" id="cBf"${settings.secBf?" checked":""}> <span></span></label><p class="cltout" id="cTimeOut"></p></div>`}
function paintTime(id){const o=$("#cTimeOut");if(!o)return;const sk=ctSkill(id),cut=ctBuff(id),L=$("#cBfL");L.hidden=!cut;L.lastElementChild.textContent=`Take off the ${+cut.toFixed(1)} s of the buffs ticked below (never under 1 s)`;
  const s=ctSec(sk,settings.secBf?cut:0);if(!s){o.innerHTML="Type how long one craft takes, or the total the game shows, to see how long the batch lasts.";return}
  const n=calc(id,settings.qty,new Set()).crafts||1,fill=AF.h>0?Math.floor(AF.h*3600/s):0;let t=`<b>${fmt(n)} craft${n>1?"s":""}</b> at ${+s.toFixed(2)} s: <b>${secTxt(n*s)}</b>.`;
  if(fill){const f=loadOf(id,fill);t+=` To fill ${+(+AF.h).toFixed(1)} h: <b>${fmt(fill)} crafts</b>, ${fmtLT(f.mat)} of ingredients${settings.lt>0?ltFree()>=f.mat?" (it fits)":` (you have ${fmtLT(ltFree())} free)`:""}.${f.q!==settings.qty?` <button data-cfill="${f.q}">Make ${fmt(f.q)}</button>`:""}`}
  o.innerHTML=t}
$("#view").addEventListener("input",e=>{const t=e.target,id=location.hash.slice(1),v=Math.max(0,+t.value||0);
  if(t.id==="cSec"){settings.sec[ctSkill(id)]=v;$("#cTot").value=""}
  else if(t.id==="cTot"){const n=calc(id,settings.qty,new Set()).crafts||1;settings.sec[ctSkill(id)]=v/n;$("#cSec").value=v?+(v/n).toFixed(2):""}
  else if(t.id==="cHrs"){AF.h=v;afSave()}else return;
  saveSet();paintTime(id)});
$("#view").addEventListener("change",e=>{if(e.target.id==="cBf"){settings.secBf=e.target.checked;saveSet();paintTime(location.hash.slice(1))}});
$("#view").addEventListener("click",e=>{const b=e.target.closest("[data-cfill]");if(!b)return;const id=location.hash.slice(1);settings.qty=+b.dataset.cfill;saveSet();$("#cQty").value=settings.qty;renderCalc(id);pinSync(id)});

/* ---- the planner */
const afHave=()=>new Map(Object.entries(AF.have).filter(([k])=>DB[k]).map(([k,n])=>[k,n>0?n:Infinity]));
let AFM={k:"",s:null};const afMats=()=>{const n=Object.keys(DB).length+AF.sk;if(AFM.k!==n){const s=new Set();for(const k in DB)for(const r of DB[k].r||[])if(r.sk===AFN[AF.sk]&&(AF.sk==="processing"||!r.pt))for(const x of r.i){s.add(x[0]);for(const a of x[2]||[])s.add(a)}AFM={k:n,s}}return AFM.s};
function afRun(){const sk=AF.sk,name=AFN[sk],bf=AF.bf?bfSum(bfRows(sk,BF.goal,null),sk).lt:0,lt=ltFree()+bf,s=ctSec(sk,0),max=s&&AF.h?Math.floor(AF.h*3600/s):0,o={mk:AF.mk,deep:AF.deep,time:s&&AF.h?AF.h*3600:0,secs:settings.sec},lvl=SKILLS[sk]||0,xp=1+(LDB?skillNow(sk).exp:0)/100,have=afHave(),L=[],gone={};COST={};
  for(const k in DB){const r=recipe(k);if(!r||r.sk!==name||(sk!=="processing"&&r.pt)||r.fx||r.self||r.pt==="Guild Processing"||/lightstone/.test(k))continue;if(lvl&&r.lv&&lvToN(r.lv)>lvl)continue;
    const x=aplPlan(k,lt,have,o);if(!x)continue;if(x.miss){gone[x.miss]=(gone[x.miss]||0)+1;continue}
    x.xp*=xp;x.pt=r.pt;if(AF.sort==="exp"?!x.xp:!AF.loss&&x.total<=0)continue;L.push(x)}
  const big=L.filter(x=>x.c>=500),few=AF.big&&!big.length&&L.length;if(AF.big&&big.length)L.splice(0,L.length,...big);
  const key={profit:x=>x.total,exp:x=>x.xp,time:x=>x.c}[AF.sort];L.sort((a,b)=>key(b)-key(a)||b.total-a.total);
  return {L,few,gone:Object.entries(gone).sort((a,b)=>b[1]-a[1]).slice(0,6),lt,s,max,bf}}
const afBy=x=>x.by==="time"?"your hours":x.by?`stock of ${nm(x.by)}`:"your weight";
function afRow(x,s){const src={npc:"NPC",market:"market",have:"you have it",make:"make it first, see below"};
  return `<details class="afr"><summary>${slot(x.id,40)}<span class="afn"><b class="n${DB[x.id].gr||0}">${esc(nm(x.id))}</b><small>${x.pt?esc(x.pt)+" · ":""}${x.steps.length?`make ${esc(x.steps.map(z=>nm(z.k)).join(", "))} first · `:""}limited by ${esc(afBy(x))}</small></span>
    <span class="afvs"><span class="afv"><small>Crafts</small><b>${fmt(x.c)}</b></span><span class="afv"><small>Time</small><b>${s?secTxt(x.sec):"—"}</b></span><span class="afv"><small>Profit</small><b class="${x.total>=0?"pos":"neg"}">${x.total<0?"−":""}${short(Math.round(Math.abs(x.total)))}</b></span><span class="afv"><small>EXP</small><b>${x.xp?short(Math.round(x.xp)):"—"}</b></span></span></summary>
    <div class="afb"><p class="note">Bring ${fmtLT(x.w*x.c)} of ingredients. Makes about ${fmt(Math.floor(x.c*x.out))}.${x.stock?` ${fmt(x.stock)} already for sale on the market.`:""}</p>
    <ul>${x.L.map(b=>{const need=b.q*x.c,m=mkt(b.k);return `<li>${slot(b.k,32)}<span><a href="#${esc(b.k)}" class="n${DB[b.k].gr||0}">${fmt(need)}× ${esc(nm(b.k))}</a><small>${src[b.from]}${b.from==="market"?`, ${fmt(m[1])} for sale at ${short(m[0])}`:b.from==="npc"?`, ${fmt(b.c)} each`:""}${b.own&&b.from!=="have"?`, you have ${fmt(b.own)}`:""}</small></span></li>`}).join("")}</ul>
    ${x.steps.map(z=>`<div class="afst"><b>Make first: ${fmt(z.want)}× ${esc(nm(z.k))}</b><p class="note">${fmt(z.n)} crafts, ${esc(pinWhere(z.r)||z.r.sk)}. The ingredients weigh ${fmtLT(z.w)}.</p><ul>${z.subs.map(y=>`<li>${slot(y.k,32)}<span><a href="#${esc(y.k)}" class="n${DB[y.k].gr||0}">${fmt(y.q*z.n)}× ${esc(nm(y.k))}</a><small>${src[y.from]}${y.from==="market"?`, ${fmt(mkt(y.k)[1])} for sale at ${short(mkt(y.k)[0])}`:y.from==="npc"?`, ${fmt(y.c)} each`:""}</small></span></li>`).join("")}</ul></div>`).join("")}
    <div class="acts"><button class="pri" data-mk="${esc(x.steps.map(z=>z.k).join(","))}" data-by="${esc(x.L.filter(b=>!b.mk).map(b=>b.k).join(","))}" data-afopen="${esc(x.id)}" data-q="${Math.max(1,Math.floor(x.c*x.out))}">Open in the calculator</button><button data-mk="${esc(x.steps.map(z=>z.k).join(","))}" data-by="${esc(x.L.filter(b=>!b.mk).map(b=>b.k).join(","))}" data-sladd="${esc(x.id)}" data-q="${Math.max(1,Math.floor(x.c*x.out))}">🛒 Add to shopping list</button></div></div></details>`}
function afResult(){if(!MARKET)return `<p class="note">Loading the market prices…</p>`;if(!(settings.lt>0))return `<p class="cltout">Type your weight limit to see what you can craft.</p>`;
  const R=afRun(),n=R.L.length;
  return `<p class="cltout"><b>${fmtLT(R.lt)}</b> free${R.bf?` (with ${fmt(R.bf)} LT of buffs)`:""}${R.max?`, up to <b>${fmt(R.max)} crafts</b> in ${+(+AF.h).toFixed(1)} h`:""}. ${n?`${fmt(n)} recipe${n>1?"s":""} with every ingredient available now${R.few?", but none reaches 500 crafts":""}.`:""}${R.s?"":" Type the seconds per craft to see the time."}</p>
  ${n?R.L.slice(0,30).map(x=>afRow(x,R.s)).join(""):`<p class="note">Nothing${AF.sort!=="exp"&&!AF.loss?" makes a profit":""} with what is available right now.${AF.sort!=="exp"&&!AF.loss?" Tick \"Show losses\", or sort by EXP.":""}</p>`}
  ${R.gone.length?`<h3>Out of stock right now</h3><p class="note">Ingredients that hold the most ${AFN[AF.sk]} recipes back. Turn on an alert to know when one is for sale again.</p><div class="afg">${R.gone.map(([k,c])=>`<div>${slot(k,36)}<span><a href="#${esc(k)}" class="n${DB[k].gr||0}">${esc(nm(k))}</a><small>${c} recipe${c>1?"s":""}</small></span>${mkt(k)?watchBtn(k):""}</div>`).join("")}</div>`:""}
  <p class="note">EU market prices and stock${MARKET.t?`, updated ${ago(MARKET.t)}`:""}. Profit counts the sale of everything at the base price${settings.vp?" with Value Pack":""}; what you already have costs nothing. Selling a big batch can take a while.</p>`}
function renderAfk(){const v=$("#view"),sk=AF.sk;if(!LDB)loadLife().then(()=>{if(tab===AFT&&!DB[location.hash.slice(1)])afPaint()});
  const seg=(at,v,cur,t)=>`<button data-${at}="${v}" class="${v===cur?"on":""}" aria-pressed="${v===cur}">${t}</button>`,chk=(k,t)=>`<label class="chk"><input type="checkbox" data-afc="${k}"${AF[k]?" checked":""}> ${t}</label>`,num=(id,t,val,ph,tt)=>`<label title="${tt}">${t}<input type="number" id="${id}" min="0" step="any" value="${val||""}" placeholder="${ph}"></label>`;
  v.innerHTML=`<div class="home"><h2>${AFT}</h2><p class="note lnote">What to leave crafting with the weight and time you have, using only ingredients you can get right now.</p>
  <div class="lbar"><div class="seg" role="group" aria-label="Life skill">${AFSK.map(k=>seg("afk",k,sk,AFN[k])).join("")}</div><div class="seg" role="group" aria-label="Sort by">${seg("afs","profit",AF.sort,"Most profit")}${seg("afs","exp",AF.sort,"Most EXP")}${seg("afs","time",AF.sort,"Most crafts")}</div></div>
  <div class="afq"><div class="prow">${num("aLt","Weight limit (LT)",settings.lt,"e.g. 3469","The second number of your inventory's weight")}${num("aLtc","Already carrying (LT)",settings.ltc,"0","What your inventory weighs before the ingredients")}${num("aH","Hours",AF.h,"8","How long you will be away")}${num("aSec","Seconds per craft",settings.sec[sk]&&+settings.sec[sk].toFixed(2),"e.g. 1.6","The time the game shows for one craft")}</div>
  <div class="afc">${chk("mk","Central Market only (no NPC)")}${chk("bf","Add the LT of my ticked buffs")}${chk("deep","Make missing ingredients first")}${chk("big","Only batches of 500+ crafts")}${chk("loss","Show losses")}<label class="chk"><input type="checkbox" id="aVp"${settings.vp?" checked":""}> Value Pack</label></div>
  <div class="afh"><label>I already have<input id="aHave" type="search" autocomplete="off" placeholder="Search an ingredient…"></label><div id="aSug" class="lchips"></div><div id="aChips" class="afx"></div></div></div>
  <div id="aOut"></div><div id="aWatch"></div></div>`;afPaint()}
function afPaint(){const o=$("#aOut");if(!o)return;const open=[...o.querySelectorAll("details[open] [data-afopen]")].map(b=>b.dataset.afopen);o.innerHTML=afResult();for(const k of open){const b=o.querySelector(`[data-afopen="${CSS.escape(k)}"]`);if(b)b.closest("details").open=true}
  $("#aChips").innerHTML=Object.keys(AF.have).filter(k=>DB[k]).map(k=>`<div>${slot(k,30)}<span>${esc(nm(k))}</span><input type="number" min="0" data-afn="${esc(k)}" value="${AF.have[k]||""}" placeholder="plenty" aria-label="How many ${esc(nm(k))}"><button data-afx="${esc(k)}" aria-label="Remove ${esc(nm(k))}">✕</button></div>`).join("");
  paintWatch()}
let afT=0;const afSoon=()=>{clearTimeout(afT);afT=setTimeout(afPaint,250)};
$("#view").addEventListener("input",e=>{const t=e.target,v=Math.max(0,+t.value||0);
  if(t.id==="aHave"){const q=norm(t.value),M=afMats();$("#aSug").innerHTML=q.length<2?"":[...M].filter(k=>DB[k]&&norm(nm(k)).includes(q)&&!(k in AF.have)).sort((a,b)=>norm(nm(a)).indexOf(q)-norm(nm(b)).indexOf(q)||nm(a).length-nm(b).length).slice(0,8).map(k=>`<button data-afa="${esc(k)}">${esc(nm(k))}</button>`).join("");return}
  if(t.dataset.afn){AF.have[t.dataset.afn]=v;afSave();clearTimeout(afT);afT=setTimeout(()=>{const o=$("#aOut");if(o)o.innerHTML=afResult()},250);return}
  if(t.id==="aLt")settings.lt=v;else if(t.id==="aLtc")settings.ltc=v;else if(t.id==="aSec")settings.sec[AF.sk]=v;else if(t.id==="aH")AF.h=v;else return;saveSet();afSave();afSoon()});
$("#view").addEventListener("change",e=>{const t=e.target;if(t.dataset.afc){AF[t.dataset.afc]=t.checked?1:0;afSave();afPaint()}else if(t.id==="aVp"){settings.vp=t.checked;saveSet();afPaint()}
  else if(t.dataset.wmin){const w=WATCH[t.dataset.wmin];if(w){w.n=Math.max(1,Math.floor(+t.value||1));const m=mkt(t.dataset.wmin);w.f=m&&m[1]>=w.n?1:0;wSave();watchDraw(t.dataset.wmin)}}});
$("#view").addEventListener("click",e=>{const x=e.target.closest("[data-afk],[data-afs],[data-afa],[data-afx],[data-afopen],[data-watch],[data-mk]");if(!x)return;const D=x.dataset;
  /* the calculator and the list follow the plan: made ingredients are crafted, the others bought */
  if("mk"in D){for(const k of D.mk.split(","))if(k)buy[k]=false;for(const k of D.by.split(","))if(k&&recipe(k))buy[k]=true;LS.set("bdoct-buy",buy);if(D.sladd)return}
  if(D.watch){e.preventDefault();toggleWatch(D.watch);return}
  if(D.afopen){settings.qty=+D.q;saveSet();const k=D.afopen;qtyFor=k;location.hash=k;return}
  if(D.afk){AF.sk=D.afk;afSave();const y=$("#view").scrollTop;renderAfk();$("#view").scrollTop=y;return}
  if(D.afs){AF.sort=D.afs;document.querySelectorAll("[data-afs]").forEach(b=>{const on=b.dataset.afs===AF.sort;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)})}
  if(D.afa){AF.have[D.afa]=0;$("#aHave").value="";$("#aSug").innerHTML="";$("#aHave").focus()}
  if(D.afx){const k=D.afx,n=AF.have[k];delete AF.have[k];undoBar(`${nm(k)} removed`,()=>{if(!(k in AF.have))AF.have[k]=n;afSave();afPaint()})}afSave();afPaint()});

/* ---- stock alerts: a notification when an item is for sale again (while the site or the app is open: there is no push server) */
let WATCH=LS.get("bdoct-watch",{});const wSave=()=>{for(const k in WATCH){const it=DB[k];if(it&&it.gid){WATCH[k].g=it.gid;WATCH[k].t=it.n}}LS.set("bdoct-watch",WATCH)},watchOn=()=>Object.keys(WATCH).length>0;
function watchBtn(k){const w=WATCH[k],m=mkt(k),n=m?m[1]:0;if(!w)return `<span class="wat" data-w="${esc(k)}"><button data-watch="${esc(k)}">🔕 Stock alert</button></span>`;
  return `<span class="wat on" data-w="${esc(k)}"><button data-watch="${esc(k)}" title="Turn this alert off">🔔 Alert on</button><label>when at least <input type="number" min="1" data-wmin="${esc(k)}" value="${w.n}"> for sale</label><small>${n>=w.n?`${fmt(n)} for sale now`:`now ${fmt(n)}`}</small></span>`}
function watchDraw(k){document.querySelectorAll(`[data-w="${CSS.escape(k)}"]`).forEach(x=>x.outerHTML=watchBtn(k));paintWatch()}
async function toggleWatch(k){const ask=WATCH[k]&&!window.BDOCT_APP&&"Notification"in window&&Notification.permission==="default";if(WATCH[k]&&!ask){const w=WATCH[k];delete WATCH[k];undoBar(`Stock alert for ${nm(k)} is off`,()=>{WATCH[k]=w;wSave();watchDraw(k);paintWatch()})}else{const A=window.BDOCT_APP;
    if(!(A&&A.notify)){if(!("Notification"in window)){alert("This browser can't show notifications. On iPhone, add the site to your Home Screen first.");return}
      if(Notification.permission==="default"){try{await Notification.requestPermission()}catch(e){}}
      if(Notification.permission!=="granted"){alert("Notifications are blocked for this site. Allow them in your browser's site settings, then try again.");return}
      try{if("serviceWorker"in navigator&&!(await navigator.serviceWorker.getRegistration()))await navigator.serviceWorker.register("sw.js")}catch(e){}}
    const m=mkt(k);if(!ask)WATCH[k]={n:1,f:m&&m[1]>=1?1:0}}
  wSave();watchDraw(k)}
/* after every price update: one notice each time the stock goes from under the wanted amount to it */
function watchCheck(){WATCH=LS.get("bdoct-watch",{});let ch=0;const hit=[];for(const k in WATCH){const w=WATCH[k],m=mkt(k);if(!m)continue;if(m[1]>=w.n){if(!w.f){w.f=1;ch=1;hit.push([k,m])}}else if(w.f){w.f=0;ch=1}}
  if(ch)wSave();if(!hit.length||puOn())return;const title=hit.length>1?`${hit.length} items are for sale again`:`${nm(hit[0][0])} is for sale`,body=hit.slice(0,5).map(([k,m])=>`${nm(k)}: ${fmt(m[1])} at ${fmt(m[0])}`).join("\n"),A=window.BDOCT_APP;
  if(A&&A.notify){A.notify(title,body,AFT);return}
  (async()=>{try{if(!("Notification"in window)||Notification.permission!=="granted")return;const reg="serviceWorker"in navigator?await navigator.serviceWorker.getRegistration():null,o={body,tag:"bdoct-stock",icon:"icon-192.png"};if(reg)reg.showNotification(title,o);else new Notification(title,o)}catch(e){}})()}
function paintWatch(){const b=$("#aWatch");if(!b)return;const K=Object.keys(WATCH).filter(k=>DB[k]);b.innerHTML=K.length?`<h3>My stock alerts (${K.length})</h3><p class="note">Checked every 30 minutes. Items with many preorders can sell before they show up here.</p>${puHtml()}<div class="afg">${K.map(k=>`<div>${slot(k,36)}<span><a href="#${esc(k)}" class="n${DB[k].gr||0}">${esc(nm(k))}</a></span>${watchBtn(k)}</div>`).join("")}</div>`:""}
