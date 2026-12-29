/* ================= SHOPPING LIST (#list) =================
   Recipes with an amount; what they need is counted together by the calculator's rules (buy instead, chosen ingredients, "Have")
   and split into Central Market, NPCs (fewest and nearest stops from the town you are in) and what nobody sells. */
let SL=Object.assign({i:{},town:"Heidel"},LS.get("bdoct-list",{}));
const slSave=()=>{SL.m=Date.now();LS.set("bdoct-list",SL);pfPush();slPin()};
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
    <label class="slh">Have<input type="number" min="0" inputmode="numeric" data-slhave="${esc(k)}" value="${have[k]||""}" placeholder="0"></label><b>${p&&left?short(Math.round(p*left)):""}</b>${low?watchBtn(k):""}</div>`}
function renderList2(){const v=$("#view"),K=slKeys(),R=K.length?slRun():null,n=R?Object.keys(R.tot).length:0,sec=(t,note,L,how)=>L.length?`<h3>${t}</h3>${note?`<p class="note">${note}</p>`:""}<div class="slb">${L.map(e=>slRow(e,how)).join("")}</div>`:"";
  if(!K.length){v.innerHTML=`<div class="home"><h2>${SLT}</h2><p class="note lnote">Everything you still need for the recipes you choose, split by where to buy it.</p><div class="afq"><p class="note">Your list is empty. Open a recipe, set the amount and press <b>Add to shopping list</b>. The AFK Planner has the same button.</p><div class="acts"><button class="pri" data-go="afk">Open the AFK Planner</button></div></div></div>`;return}
  const pinned=PIN&&PIN.k==="list";
  v.innerHTML=`<div class="home"><h2>${SLT}</h2><p class="note lnote">Everything you still need for the recipes you choose, split by where to buy it.</p>
  <div class="lbar"><label class="slt">I'm in<select id="slTown">${slTowns().map(t=>`<option${t===SL.town?" selected":""}>${esc(t)}</option>`).join("")}</select></label>${PINAPP?`<button id="slPinB" class="${pinned?"on":""}" aria-pressed="${!!pinned}">${pinHtml(pinned)}</button>`:""}<button id="slClear">Empty the list</button></div>
  <div class="afq"><b>To craft</b><div class="afx">${K.map(k=>`<div>${slot(k,30)}<a href="#${esc(k)}" class="n${DB[k].gr||0}">${esc(nm(k))}</a><input type="number" min="1" data-slq="${esc(k)}" value="${SL.i[k]}" aria-label="How many ${esc(nm(k))}"><button data-slx="${esc(k)}" aria-label="Remove ${esc(nm(k))}">✕</button></div>`).join("")}</div>
  <p class="cltout">${fmt(n)} material${n>1?"s":""}: <b>${short(Math.round(R.silver.m))}</b> on the market and <b>${short(Math.round(R.silver.n))}</b> at NPCs. What is left weighs <b>${fmtLT(R.lt)}</b>.</p></div>
  ${sec("Central Market",MARKET?`EU stock and base prices, updated ${ago(MARKET.t)}.`:"",R.market,"market")}
  ${R.stops.length?`<h3>NPCs</h3><p class="note">The fewest and nearest stops from ${esc(SL.town)}.</p>${R.stops.map((s,i)=>`<div class="sls"><div class="slsh"><b>${esc(s.n[0])}</b><span>${esc([s.n[1],s.n[4]].filter(Boolean).join(", "))}</span><small>${s.km<.05?"in town":`${s.km.toFixed(1)} km in a straight line`}</small><button data-slmap="${i}">Show on map</button></div><div class="slb">${s.L.map(e=>slRow(e,"npc")).join("")}</div></div>`).join("")}`:""}
  ${sec("Not sold","Gather, farm or craft these.",R.other,"other")}
  <p class="note">The amounts follow the calculator: what you set to "buy instead", the ingredients you swapped and what you typed in "Have" count here too.</p></div>`}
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
  if(x.id==="slClear")SL.i={};else delete SL.i[D.slx];slSave();slRe()});
/* over the game: only what is still missing, under the place that sells it */
function slPinData(){const R=slRun(),ic=k=>{const s=iconSrcs(DB[k]||{})[0];return s?`<img src="${/^icons\//.test(s)?"/"+s:esc(s)}" alt="">`:"<i></i>"},row=([k,,l])=>`<div class="r">${ic(k)}<span class="n${(DB[k]||{}).gr||0}">${esc(nm(k))}</span><p><b>${fmt(l)}</b></p></div>`;
  const sec=(t,s,L)=>{L=L.filter(e=>e[2]);return L.length?`<div class="g"><b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:""}</div>${L.map(row).join("")}`:""};
  const h=sec("Central Market","",R.market)+R.stops.map(s=>sec(s.n[0],[s.n[1],s.n[4]].filter(Boolean).join(", "),s.L)).join("")+sec("Not sold","",R.other);
  return {k:"list",q:1,css:PINCSS+"#pin{width:240px}#pin.two{width:470px}#pin.two .l{display:block;columns:2;column-gap:14px}.r{break-inside:avoid}.g{padding:7px 0 3px;border-bottom:1px solid #6d5c33;break-after:avoid;break-inside:avoid}.g b{color:#f0d48f;font-weight:600}.g small{display:block}",html:`<div class="h"><div><b>Shopping list</b><small>${slKeys().map(k=>esc(nm(k))).join(", ")}</small></div></div><div class="l">${h||`<div class="r"><span>You have everything.</span></div>`}</div>`}}
function slPin(){if(PINAPP&&PIN&&PIN.k==="list")PINAPP.set(slKeys().length?slPinData():null).then(s=>{PIN=s})}

/* ================= BUFFS AND LIST IN THE ACCOUNT ================= */
let pfT=0,PFU=LS.get("bdoct-prefs-u","");const pfBody=()=>JSON.stringify({prefs:{b:BF,l:SL}});
function pfPush(){if(!ME)return;clearTimeout(pfT);pfT=setTimeout(()=>{pfT=0;api("prefs",JSON.parse(pfBody())).catch(()=>{})},1500)}
addEventListener("pagehide",()=>{if(pfT&&ME){clearTimeout(pfT);pfT=0;try{fetch("/api/prefs",{method:"POST",keepalive:true,credentials:"same-origin",headers:{"content-type":"application/json"},body:pfBody()})}catch(e){}}});
/* login: of the buffs and of the list, the newest wins (this device or the account); logout: an account's choices leave the device */
function pfUser(u,off){const clean=()=>{BF={goal:"lt",off:{},on:{},pick:{}};SL={i:{},town:"Heidel"}},keep=()=>{LS.set("bdoct-buff",BF);LS.set("bdoct-list",SL);LS.set("bdoct-prefs-u",PFU);BFX={}};
  if(!u){if(PFU&&!off){PFU="";clean();keep()}return}
  if(PFU&&PFU!==u.key)clean();PFU=u.key;const P=u.prefs||{};let up=0;
  if(P.b&&(P.b.m||0)>(BF.m||0))BF=Object.assign({goal:"lt",off:{},on:{},pick:{}},P.b);else if((BF.m||0)>((P.b||{}).m||0))up=1;
  if(P.l&&(P.l.m||0)>(SL.m||0))SL=Object.assign({i:{},town:"Heidel"},P.l);else if((SL.m||0)>((P.l||{}).m||0))up=1;keep();if(up)pfPush()}
addEventListener("storage",e=>{if(e.key==="bdoct-list"){SL=Object.assign({i:{},town:"Heidel"},LS.get("bdoct-list",{}));slRe()}else if(e.key==="bdoct-buff"){BF=Object.assign({goal:"lt",off:{},on:{},pick:{}},LS.get("bdoct-buff",{}));BFX={}}});
