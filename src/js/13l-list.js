/* ================= SHOPPING LIST (#list) =================
   Recipes with an amount; what they need is counted together by the calculator's rules (buy instead, chosen ingredients, "Have")
   and split into Central Market, NPCs (fewest and nearest stops from the town you are in) and what nobody sells. */
let SL=Object.assign({i:{},town:"Heidel"},LS.get("bdoct-list",{}));
const slSave=()=>{SL.m=Date.now();LS.set("bdoct-list",SL);pfPush();slPin();slCount()};
/* the cart in the top bar: how many recipes are on the list */
function slCount(){const n=Object.keys(SL.i||{}).length,e=$("#cartN");e.textContent=n;e.hidden=!n;$("#cartBtn").setAttribute("aria-label",n?`Shopping List, ${n} recipe${n>1?"s":""}`:"Shopping List")}
$("#cartBtn").addEventListener("click",()=>openTab(SLT));setTimeout(slCount);
const slKeys=()=>Object.keys(SL.i).filter(k=>DB[k]&&recipe(k));
const slTowns=()=>[...new Set(Object.values(NODES).filter(isTown).map(n=>n.n))].sort((a,b)=>a.localeCompare(b));
function slAdd(id,q){SL.i[id]=(SL.i[id]||0)+Math.max(1,Math.round(q));slSave()}
/* everything still needed: {market:[[k,need,left]], stops:[{n,km,L}], other:[…]} */
function slRun(){const tot={};for(const k of slKeys())leaves(calc(k,SL.i[k],new Set()),tot);const market=[],npc=[],other=[],R={tot,market,other,stops:[],silver:{m:0,n:0},lt:0};
  for(const k of Object.keys(tot).sort((a,b)=>nm(a).localeCompare(nm(b)))){const need=tot[k],left=Math.max(0,need-(+have[k]||0)),e=[k,need,left],v=vendorPrice(k)&&(DB[k].vd||[]).some(x=>VNPC[x]),m=mkt(k);R.lt+=left*wtOf(k);
    if(v){npc.push(e);R.silver.n+=left*vendorPrice(k)}else if(m){market.push(e);R.silver.m+=left*(prices[k]||m[0])}else other.push(e)}
  /* NPC stops: again and again the one with the best distance per item it sells of what is left (weighted set cover) */
  const T=Object.values(NODES).find(n=>isTown(n)&&n.n===SL.town)||Object.values(NODES).find(n=>isTown(n)&&n.n==="Heidel")||{x:0,z:0},todo=new Map(npc.map(e=>[e[0],e]));
  while(todo.size){const C={};for(const [k] of todo)for(const v of DB[k].vd)if(VNPC[v])(C[v]??=[]).push(k);
    let best=null,bs=Infinity;for(const v in C){const n=VNPC[v],km=Math.hypot(n[2]-T.x,n[3]-T.z)/1e5,s=(km+3)/C[v].length;if(s<bs){bs=s;best={n,km,ks:C[v]}}}
    if(!best)break;R.stops.push({n:best.n,km:best.km,L:best.ks.map(k=>todo.get(k))});for(const k of best.ks)todo.delete(k)}
  R.stops.sort((a,b)=>a.km-b.km);return R}
function slRow([k,need,left],how){const m=mkt(k),v=vendorPrice(k),p=how==="npc"?v:m?prices[k]||m[0]:0,low=how==="market"&&left&&m[1]<left;
  return `<div class="slr${left?"":" ok"}"><input type="checkbox" data-slgot="${esc(k)}" data-need="${need}"${left?"":" checked"} aria-label="Got all ${esc(nm(k))}">${slot(k,36)}<span class="sln"><a href="#${esc(k)}" class="n${(DB[k]||{}).gr||0}">${esc(nm(k))}</a><small>${left?`${fmt(left)} to get${left<need?` of ${fmt(need)}`:""}`:`${fmt(need)}, you have them`}${p&&left?` · ${short(p)} each`:""}</small>${low?`<small class="low">${m[1]?`only ${fmt(m[1])} for sale`:"none for sale now"}</small>`:""}${how==="other"&&left?farmHint(k)||(recipe(k)?`<small>Has a recipe: open it to craft it</small>`:""):""}</span>
    <label class="slh">Have<input type="number" min="0" inputmode="numeric" data-slhave="${esc(k)}" value="${haveV(k)}" placeholder="${havePh(k)}"></label><b>${p&&left?short(Math.round(p*left)):""}</b>${low?watchBtn(k):""}</div>`}
function renderList2(){setTimeout(()=>mktLive(),60);if(location.hash.startsWith("#share/"))return renderShare(libSub());const v=$("#view"),K=slKeys(),R=K.length?slRun():null,n=R?Object.keys(R.tot).length:0,sec=(t,note,L,how)=>L.length?`<h3>${t}</h3>${note?`<p class="note">${note}</p>`:""}<div class="slb">${L.map(e=>slRow(e,how)).join("")}</div>`:"";
  if(!K.length){v.innerHTML=`<div class="home"><h2>${SLT}</h2><p class="note lnote">Everything you still need for the recipes you choose, split by where to buy it.</p><div class="afq"><p class="note">Your list is empty. Open a recipe, set the amount and press <b>Add to shopping list</b>. The AFK Planner has the same button.</p><div class="acts"><button class="pri" data-go="afk">Open the AFK Planner</button></div></div></div>`;return}
  const pinned=PIN&&PIN.k==="list";
  v.innerHTML=`<div class="home"><h2>${SLT}</h2><p class="note lnote">Everything you still need for the recipes you choose, split by where to buy it.</p>
  <div class="lbar"><label class="slt">I'm in<select id="slTown">${slTowns().map(t=>`<option${t===SL.town?" selected":""}>${esc(t)}</option>`).join("")}</select></label>${PINAPP?`<button id="slPinB" class="${pinned?"on":""}" aria-pressed="${!!pinned}">${pinHtml(pinned)}</button>`:""}<button data-share="list">Share</button><button id="slClear">Empty the list</button></div>
  <div class="afq"><b>To craft</b><div class="afx">${K.map(k=>`<div>${slot(k,30)}<a href="#${esc(k)}" class="n${DB[k].gr||0}">${esc(nm(k))}</a><input type="number" min="1" data-slq="${esc(k)}" value="${SL.i[k]}" aria-label="How many ${esc(nm(k))}"><button data-slx="${esc(k)}" aria-label="Remove ${esc(nm(k))}">✕</button></div>`).join("")}</div>
  <p class="cltout">${fmt(n)} material${n>1?"s":""}: <b>${short(Math.round(R.silver.m))}</b> on the market and <b>${short(Math.round(R.silver.n))}</b> at NPCs. What is left weighs <b>${fmtLT(R.lt)}</b>.</p>${qhHtml()}</div>
  ${sec("Central Market",MARKET?`EU stock and base prices, updated ${mktAgo(Object.keys(R.tot))}. ${liveBtn()}`:"",R.market,"market")}
  ${R.stops.length?`<h3>NPCs</h3><p class="note">The fewest and nearest stops from ${esc(SL.town)}.</p>${R.stops.map((s,i)=>`<div class="sls"><div class="slsh"><b>${esc(s.n[0])}</b><span>${esc([s.n[1],s.n[4]].filter(Boolean).join(", "))}</span><small>${s.km<.05?"in town":`${s.km.toFixed(1)} km in a straight line`}</small><button data-slmap="${i}">Show on map</button></div><div class="slb">${s.L.map(e=>slRow(e,"npc")).join("")}</div></div>`).join("")}`:""}
  ${sec("Not sold","Gather, farm or craft these.",R.other,"other")}
  <p class="note">The amounts follow the calculator: what you set to "buy instead", the ingredients you swapped and what you typed in "Have" count here too.</p></div>`;qhChips()}
const slRe=()=>{if(tab===SLT&&!DB[location.hash.slice(1)]){const v=$("#view"),y=v.scrollTop;renderList2();v.scrollTop=y}};
$("#view").addEventListener("change",e=>{const t=e.target,D=t.dataset;
  if(t.id==="slTown"){SL.town=t.value}
  else if(D.slq){SL.i[D.slq]=Math.max(1,Math.floor(+t.value||1))}
  else if(D.slgot){if(t.checked)have[D.slgot]=+D.need;else delete have[D.slgot];LS.set("bdoct-have",have)}
  else if(D.slhave){const v=Math.max(0,Math.floor(+t.value||0));if(v)have[D.slhave]=v;else delete have[D.slhave];LS.set("bdoct-have",have)}
  else return;slSave();slRe()});
$("#view").addEventListener("click",e=>{const x=e.target.closest("#slPinB,#slClear,[data-slx],[data-slmap],[data-sladd]");if(!x)return;const D=x.dataset;
  if(D.sladd){slAdd(D.sladd,+D.q||settings.qty);x.textContent="✓ In your shopping list";x.classList.add("on");return}
  if(x.id==="slPinB"){PINAPP.set(PIN&&PIN.k==="list"?null:slPinData()).then(s=>{PIN=s;slRe()});return}
  if(D.slmap){const s=slRun().stops[+D.slmap];if(s)openMap([],s.n[0]+" — "+(s.n[4]||""),[[s.n[2],s.n[3],s.n[0]+(s.n[1]?" · "+s.n[1]:""),"🛒",npcIcon(s.n[1])]]);return}
  const was=SL.i,k0=D.slx;SL.i=x.id==="slClear"?{}:Object.fromEntries(Object.entries(was).filter(([k])=>k!==k0));slSave();slRe();
  undoBar(x.id==="slClear"?"Shopping list emptied":`${nm(k0)} left the shopping list`,()=>{SL.i={...was,...SL.i};slSave();slRe()})});
/* over the game: only what is still missing, under the place that sells it */
function slPinData(){const R=slRun(),ic=k=>{const s=iconSrcs(DB[k]||{})[0];return s?`<img src="${/^icons\//.test(s)?"/"+s:esc(s)}" alt="">`:"<i></i>"},row=([k,,l])=>`<div class="r">${ic(k)}<span class="n${(DB[k]||{}).gr||0}">${esc(nm(k))}</span><p><b>${fmt(l)}</b></p></div>`;
  const sec=(t,s,L)=>{L=L.filter(e=>e[2]);return L.length?`<div class="g"><b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:""}</div>${L.map(row).join("")}`:""};
  const h=sec("Central Market","",R.market)+R.stops.map(s=>sec(s.n[0],[s.n[1],s.n[4]].filter(Boolean).join(", "),s.L)).join("")+sec("Not sold","",R.other);
  return {k:"list",q:1,css:PINCSS+"#pin{width:240px}#pin.two{width:470px}#pin.two .l{display:block;columns:2;column-gap:14px}.r{break-inside:avoid}.g{padding:7px 0 3px;border-bottom:1px solid #6d5c33;break-after:avoid;break-inside:avoid}.g b{color:#f0d48f;font-weight:600}.g small{display:block}",html:`<div class="h"><div><b>Shopping list</b><small>${slKeys().map(k=>esc(nm(k))).join(", ")}</small></div>${PINX}</div><div class="l">${h||`<div class="r"><span>You have everything.</span></div>`}</div>`}}
function slPin(){if(PINAPP&&PIN&&PIN.k==="list")PINAPP.set(slKeys().length?slPinData():null).then(s=>{PIN=s})}

/* ================= EVERYTHING THE PLAYER SETS, IN THE ACCOUNT =================
   Buffs (b) and the shopping list (l) carry their own time (m). Every other setting is one localStorage key of SCHEMA.sync, sent as
   d[key]={v,m}; the times are kept in bdoct-sync. LS.set marks a changed key by itself, so a new setting only needs its key in
   shared/schema.json and a line in SYL. For each part the newest one wins, here and on the server. */
let pfT=0,PFU=LS.get("bdoct-prefs-u","");const PFD=new Set(),SYT=()=>LS.get("bdoct-sync",{}),syRaw=(k,v)=>{try{localStorage.setItem("bdoct-"+k,JSON.stringify(v))}catch(e){}};
const newBF=o=>Object.assign({goal:"lt",off:{},on:{},pick:{}},o),newSL=o=>Object.assign({i:{},town:"Heidel"},o);
const syMap=(k,id)=>v=>{MAP[k]=v;$(id).checked=v;if(MAP.meta){buildMarks();redraw()}};
/* puts a value into the running page; no value = as on a new device */
const SYL={have:v=>have=v||{},prices:v=>prices=v||{},buy:v=>buy=v||{},rsel:v=>rsel=v||{},grp:v=>{GROUP_PICK=v||{};applyGroups();rebuild()},
  set:v=>settings=Object.assign({qty:10,vp:true,sec:{}},v),afk:v=>{AF=newAF(v);setTimeout(haveMig)},watch:v=>WATCH=v||{},bossbell:v=>BBELL=new Set(v||[]),pins:v=>{PINS=v||[];pinMenu()},tips:()=>{},"cpn-notify":()=>{},
  grind:v=>GSET=Object.assign({dr:100,amt:100,tr:{}},v),fgr:v=>$("#fGr").value=v||"",gview:v=>{GVIEW=v||"monster";$("#gView").value=GVIEW},lsf:v=>lsF=v||{life:1,f:""},fit:v=>FIT=v||{},car:v=>CAR=v||{},"codex-sel":()=>{},
  fzones:v=>{if(MAP.meta)setZones(!!v);else FZ.on=!!v},mapothers:v=>syMap("others","#mapOthers")(!!v),mapcities:v=>syMap("cities","#mapCities")(v!==false),mapnodes:v=>syMap("nodes","#mapNodes")(v!==false),
  mapgrind:v=>syMap("grind","#mapGrind")(!!v),mapbarter:v=>syMap("barter","#mapBarter")(!!v),mapboss:v=>syMap("boss","#mapBoss")(v!==false),mmap:v=>{MMAP=v||{};if(TR.on)trSet(TR.items.map(i=>i.k))},skey:v=>{SKEY=typeof v==="string"?v:"";skPaint()},noai:v=>{if(!AIAPP)return;const c=$("#setAi");if(c)c.checked=!v;aiShow(!v)}};
const syLoad=k=>{try{const v=LS.get("bdoct-"+k,null);SYL[k](v===null?undefined:v)}catch(e){}};
const pfBody=()=>{const d={},t=SYT();for(const k of PFD){const v=LS.get("bdoct-"+k,null);if(v!==null)d[k]={v,m:t[k]||Date.now()}}return JSON.stringify({prefs:{b:BF,l:SL,d}})};
function syncMark(key){const k=key.slice(6);if(!SCHEMA.sync.includes(k))return;const t=SYT();t[k]=Date.now();localStorage.setItem("bdoct-sync",JSON.stringify(t));PFD.add(k);pfPush();if(/^(bossbell|watch|cpn-notify)$/.test(k))setTimeout(puDraw)}
function pfPush(){if(!ME)return;clearTimeout(pfT);pfT=setTimeout(()=>{pfT=0;const b=JSON.parse(pfBody());PFD.clear();api("prefs",b).catch(()=>{for(const k in b.prefs.d)PFD.add(k)})},2000)}
addEventListener("pagehide",()=>{if(pfT&&ME){clearTimeout(pfT);pfT=0;try{fetch("/api/prefs",{method:"POST",keepalive:true,credentials:"same-origin",headers:{"content-type":"application/json"},body:pfBody()})}catch(e){}}});
/* login: what was set here before joins the account (the account wins where both have the same thing); later the newest wins.
   Logout: an account's choices leave the device. Returns whether something on the page changed */
function pfUser(u,off){puUser(u,off);const keep=()=>{LS.set("bdoct-buff",BF);LS.set("bdoct-list",SL);slCount();LS.set("bdoct-prefs-u",PFU);BFX={}},
    clean=()=>{BF=newBF();SL=newSL();PFD.clear();for(const k of SCHEMA.sync){try{localStorage.removeItem("bdoct-"+k)}catch(e){}syLoad(k)}LS.set("bdoct-sync",{})};
  if(!u){if(PFU&&!off){PFU="";clean();keep()}return 0}
  if(PFU&&PFU!==u.key)clean();const first=PFU!==u.key;PFU=u.key;const P=u.prefs||{},pb=P.b||{},pl=P.l||{},D=P.d||{},t=SYT();let up=0,ch=0;
  if(P.b&&(first||(pb.m||0)>(BF.m||0))){ch|=(pb.m||0)!==(BF.m||0);BF=newBF(pb)}else if((BF.m||0)>(pb.m||0))up=1;
  if(P.l&&first&&Object.keys(SL.i).some(k=>!(k in pl.i))){SL=newSL({...pl,i:{...SL.i,...pl.i},m:Date.now()});up=ch=1}
  else if(P.l&&(first||(pl.m||0)>(SL.m||0))){ch|=(pl.m||0)!==(SL.m||0);SL=newSL(pl)}else if((SL.m||0)>(pl.m||0))up=1;
  for(const k of SCHEMA.sync){const s=D[k],v=LS.get("bdoct-"+k,null),m=t[k]||0;let n;
    if(!s){if(v!==null){t[k]=m||Date.now();PFD.add(k);up=1}continue}
    if(v===null)n=s.v;
    else if(first||!m)n=Array.isArray(v)&&Array.isArray(s.v)?[...new Set([...s.v,...v])]:v&&s.v&&typeof v==="object"&&typeof s.v==="object"?{...v,...s.v}:s.v;
    else if(s.m>m)n=s.v;else{if(m>s.m){PFD.add(k);up=1}continue}
    if(sySame(n,s.v))t[k]=s.m;else{t[k]=Date.now();PFD.add(k);up=1}
    if(!sySame(n,v)){syRaw(k,n);syLoad(k);ch=1}}
  LS.set("bdoct-sync",t);keep();if(up)pfPush();return ch}
/* the same content, whatever the order of the keys */
const syStr=x=>x&&typeof x==="object"&&!Array.isArray(x)?"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+syStr(x[k]))+"}":Array.isArray(x)?"["+x.map(syStr)+"]":JSON.stringify(x);
const sySame=(a,b)=>syStr(a)===syStr(b);
/* another window of this device changed something; back after 5+ minutes away: maybe another device did */
let syT=0,syAway=0;const syDraw=()=>{clearTimeout(syT);syT=setTimeout(()=>calm(()=>{const v=$("#view"),y=v.scrollTop;listDirty();render();v.scrollTop=y}),200)};
addEventListener("storage",e=>{const k=(e.key||"").slice(6);if(e.key==="bdoct-list"){SL=newSL(LS.get("bdoct-list",{}));slCount();slRe()}else if(e.key==="bdoct-buff"){BF=newBF(LS.get("bdoct-buff",{}));BFX={}}
  else if(k!=="noai"&&SCHEMA.sync.includes(k)){syLoad(k);if(!/^map|^fz|^set$|^codex|^pins$|^skey$|^mmap$/.test(k))syDraw()}});
addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){syAway=Date.now();return}if(!ME||!syAway||Date.now()-syAway<3e5)return;syAway=0;
  api("me").then(d=>{if(d.user&&ME&&d.user.key===ME.key&&pfUser(d.user))syDraw()}).catch(()=>{})});
