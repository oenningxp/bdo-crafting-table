/* ================= GRIND ================= */
/* links every grind drop to its item page (it.gg) */
function linkGG(){for(const it of Object.values(BASE)){if(it.gg)it.gg=null;if(it.oz)it.oz=null}
  /* the game's own drop list per zone: grindspots without a community rate, and zones garmoth doesn't track */
  const addOz=(gid,z)=>{const id=GG.g2id[gid];if(id&&BASE[id])(BASE[id].oz??=[]).push(z)};
  for(const sp of GG.spots)if(sp.ol){const has=new Set(sp.d.map(d=>d[0]));sp.ol.forEach(gid=>{if(!has.has(gid))addOz(gid,{sp,n:sp.n,ap:sp.oap[0],apl:sp.oap[2],dp:sp.oap[1]})})}
  for(const z of GZ)z.l.forEach(gid=>addOz(gid,{n:z.n||"Monster zone",ap:z.ap,apl:z.apl,dp:z.dp,x:z.x,z:z.z}));
  for(const sp of GG.spots){sp.trash=sp.d.reduce((a,d)=>a+(d[2]?d[1]:0),0)||1;
    for(const d of sp.d){d.id=GG.g2id[d[0]]||null;if(d.id&&!d[2]){const it=BASE[d.id];(it.gg??=[]).push([sp,d[1]]);if(!it.grind&&!(it.ob||[]).some(o=>/grinding/.test(o))){it.ob=["Drops while grinding — see the grindspots below",...(it.rule?[]:(it.ob||[]))];it.rule=false}}}}}
/* fresher garmoth averages through the worker (refreshed daily); prices stay from the bundled copy */
function liveGG(){const c=LS.get("bdoct-gr",null);
  (c&&Date.now()-c.at<6*36e5?Promise.resolve(c.L):getPart("g","/api/grind-rates").then(L=>{LS.set("bdoct-gr",{at:Date.now(),L:L&&L.spots?L:null});return L}))
  .then(L=>{if(!L||!L.spots)return;let n=0;
  for(const sp of GG.spots){const x=L.spots[sp.id];if(!x)continue;const price={};sp.d.forEach(d=>price[d[0]]=d[3]);
    sp.f=x[0];sp.to=x[1];sp.h=x[2];sp.s=x[3];sp.d=x[4].map(([mk,rate,tr])=>[mk,rate,tr,price[mk]||0]);n++}
  if(!n)return;GG.live=L.at;linkGG();const id=location.hash.slice(1);if(tab==="Grind"||(DB[id]&&DB[id].gg))(listDirty(),render())}).catch(()=>{})}
/* garmoth's community items/hour, normalised to no buffs (+0%). In-game bonuses are additive:
   item drop rate +X% multiplies every non-trash drop by (1+X/100), drop amount +Y% the trash.
   With no amount bonus a kill gives one trash, so base trash/h ≈ kills/h. */
/* your total AP vs a spot: red below the recommended AP, green inside, blue past the AP cap */
const spMt=sp=>sp&&(sp.mt||(sp.sp&&sp.sp.mt));
const myAP=sp=>(spMt(sp)&&MYGEAR.sap&&MYGEAR.sap[spMt(sp)])||MYGEAR.ap;
const apCls=sp=>{if(!sp||!MYGEAR.ap)return "";const a=myAP(sp);return a<sp.ap?"apno":sp.apl&&a>sp.apl?"apcap":"apok"};
const apTip=sp=>!sp||!MYGEAR.ap?"":` title="Your AP${spMt(sp)?" vs "+((GSPEC.find(x=>x[0]===spMt(sp))||[])[1]||spMt(sp)):""} ${myAP(sp)} · recommended ${sp.ap}${sp.apl?` · cap ${sp.apl}`:""}${MYGEAR.dp&&sp.dp&&MYGEAR.dp<sp.dp?` · your DP ${MYGEAR.dp} is below ${sp.dp}`:""}"`;
const apLegend=()=>MYGEAR.ap?`<p class="note aplg">Your AP ${MYGEAR.ap}${MYGEAR.dp?" · DP "+MYGEAR.dp:""}: <span class="apok">enough</span> · <span class="apno">below recommended</span> · <span class="apcap">above the AP cap</span></p>`:`<p class="note">Set your AP/DP in your profile to see which spots fit your gear.</p>`;
/* AP data: bdolytics when its spot matches, else garmoth (starting AP, cap, DP) */
const gBs0=sp=>sp.oap?{ap:sp.oap[0],dp:sp.oap[1],apl:sp.oap[2],m:(sp.bs||{}).m}:sp.ap||(sp.bs&&!sp.lo?sp.bs:null);
const gBs=sp=>{const o=gBs0(sp);return o&&sp.mt?Object.assign({},o,{mt:sp.mt}):o};
let GSET=Object.assign({dr:100,amt:100,tr:{}},LS.get("bdoct-grind",{}));
const GREG=["Balenos","Serendia","Calpheon","Mediah","Valencia","Kamasylvia","Drieghan","O'dyllita","Mountain of Eternal Winter","Ulukita","Land of the Morning Light","Outer Edania","Inner Edania",""];
const gM=p=>1+p/100;const gKills=sp=>{const t=GSET.tr[sp.id];return t>0?t/gM(GSET.amt)/sp.trash:1};
const gRate=(sp,rate,trash)=>rate*gKills(sp)*gM(trash?GSET.amt:GSET.dr);
const gChance=(sp,rate)=>Math.min(1,rate/sp.trash*gM(GSET.dr));
const gPrice=d=>{if(d.id&&!d[2]){const m=mkt(d.id);if(m)return m[0]}return d[3]||(d.id&&DB[d.id]&&DB[d.id].gm&&DB[d.id].gm.sv)||0};
const gName=d=>d.id?nm(d.id):((GG.names[d[0]]||[])[0]||"Item #"+d[0]);
const gGrade=d=>d.id?(DB[d.id].gr||0):Math.min((GG.names[d[0]]||[])[1]||0,4);
const pct=p=>p>=.1?(p*100).toFixed(1)+"%":p>=.001?(p*100).toFixed(3)+"%":p>0?(p*100).toPrecision(2)+"%":"—";
const num=n=>n>=100?fmt(n):n>=1?n.toFixed(1):n>0?n.toPrecision(2):"0";
const every=r=>r<=0?"—":r>=1?Math.max(1,Math.round(60/r))+" min":r>=1/48?(1/r).toFixed(1)+" h":Math.round(1/r/24)+" days";
const gSilver=sp=>sp.d.reduce((a,d)=>a+gRate(sp,d[1],d[2])*gPrice(d),0);
function grindSet(sp){return `<div class="gset"><label title="The Item Drop Rate bonus from your buffs window (scrolls, pets, node war, Eye of Arsha…)">Item drop rate +<input type="number" min="0" max="2000" step="5" data-gset="dr" value="${GSET.dr}"> %</label><label title="Drop amount bonus: loot scrolls, Agris Fever (+200%, +300% with the Book of Margahan), Agris coins — affects trash only">Drop amount +<input type="number" min="0" max="1000" step="50" data-gset="amt" value="${GSET.amt}"> %</label>${sp?`<label>Your trash/h <input type="number" min="0" step="100" data-gset="tr" data-sp="${sp.id}" value="${GSET.tr[sp.id]||""}" placeholder="${fmt(sp.trash*gM(GSET.amt))}"></label>`:""}</div>`}
function grindList(){if(!GG)return `<div class="hint">Loading grindspots…</div>`;const cur=location.hash.slice(1);const by={};GG.spots.forEach(sp=>(by[sp.r]??=[]).push(sp));
  return GREG.filter(r=>by[r]).map(r=>{const key="Grind|"+r,list=by[r].sort((a,b)=>((gBs(a)||{ap:9999}).ap-(gBs(b)||{ap:9999}).ap)||a.n.localeCompare(b.n));const open=list.some(sp=>"grind-"+sp.id===cur)||(key in openG?openG[key]:true);
    return `<details class="grp" data-g="${esc(key)}" ${open?"open":""}><summary><span>${esc(r||"Other")}</span><small>${list.length}</small></summary>${list.map(sp=>`<div class="row ${"grind-"+sp.id===cur?"on":""}" data-go="grind-${sp.id}"><span class="gico">⚔</span><span class="nm ${apCls(gBs(sp))}"${apTip(gBs(sp))}>${esc(sp.n)}</span><span class="sub">${gBs(sp)?"AP "+gBs(sp).ap:esc(sp.c)}</span></div>`).join("")}</details>`}).join("")}
function renderGrind(sid){const v=$("#view");if(!GG){v.innerHTML=`<div class="home"><h2>Grind</h2><p class="note">Loading grindspots…</p></div>`;return}
  const sp=GG.spots.find(x=>x.id===sid);
  if(!sp){const rows=GG.spots.map(sp=>[sp,gSilver(sp)]).sort((a,b)=>b[1]-a[1]);
    v.innerHTML=`<div class="home"><h2>Grind</h2><p class="note">${GG.spots.length} grindspots with real drop data. Pick one to see the chance of every drop and how many you'd get per hour with your buffs.</p><div class="acts"><button class="pri" data-gmap="all">⚔ Show all grindspots on the map</button></div>${apLegend()}
    ${gTiles(rows)}
    <p class="note">Community averages from player sessions${GG.live?`, updated ${esc(new Date(GG.live).toLocaleDateString())}`:""}; each spot counts sessions since its last game change, normalised to no buffs and scaled to the drop bonuses you set on a grindspot's page. They come from real players' sessions, so spots with few hours are less reliable.</p></div>`;return}
  const tr=gRate(sp,sp.trash,true),items=sp.d.map(d=>({d,r:gRate(sp,d[1],d[2]),p:gPrice(d)})).map(x=>Object.assign(x,{s:x.r*x.p})).sort((a,b)=>b.d[2]-a.d[2]||b.s-a.s||b.r-a.r);const tot=items.reduce((a,x)=>a+x.s,0);
  const bs=gBs(sp);
  v.innerHTML=`<div class="tip">${sp.pic?`<img class="gbig" src="map/grind/${sp.pic}.webp" alt="">`:`<span class="gico big">⚔</span>`}<div><h2 class="${apCls(gBs(sp))}"${apTip(gBs(sp))}>${esc(sp.n)}</h2>
   <div class="meta">${sp.r?`<span class="chip">${esc(sp.r)}</span>`:""}<span class="chip">${esc(sp.c)}</span>${bs?`<span class="chip">AP ${bs.ap}${bs.apl&&bs.apl!==bs.ap?"–"+bs.apl:""} · DP ${bs.dp}</span>`:""}<span class="chip" title="Sessions from ${esc(sp.f)} to ${esc(sp.to)}">${fmt(sp.h)} h · ${fmt(sp.s)} sessions since ${esc(sp.f)}</span>${sp.t[0]?`<span class="chip">High tier ${fmt(sp.t[0])}${sp.t[1]?" · Top "+fmt(sp.t[1]):""} trash/h</span>`:""}</div>
   ${sp.nt?`<p class="fx">${esc(sp.nt)}</p>`:""}${sp.bs?`<p class="note">${esc(sp.bs.m.slice(0,8).join(", "))}${sp.lo?` · position from ${esc(sp.bs.n)}`:""}</p>`:""}</div></div>
  ${grindSet(sp)}${gBs(sp)?apLegend():""}
  <div class="sum"><div><small>Trash per hour</small><b>${fmt(tr)}</b></div><div><small>Silver per hour</small><b>${short(Math.round(tot))}</b></div><div><small>Drop rate · amount</small><b>+${GSET.dr}% · +${GSET.amt}%</b></div></div>
  <div class="tscroll"><table class="gtab"><thead><tr><th>Item</th><th>Per kill</th><th>Per hour</th><th>1 every</th><th>Price</th><th>Silver/h</th></tr></thead><tbody>${items.map(({d,r,p,s})=>`<tr><td class="gi">${d.id?slot(d.id,28):""}${d.id?`<a href="#${esc(d.id)}" class="n${gGrade(d)}">${esc(gName(d))}</a>`:`<span class="n${gGrade(d)}">${esc(gName(d))}</span>`}${d[2]?` <small class="note">trash</small>`:""}</td><td>${d[2]?"—":pct(gChance(sp,d[1]))}</td><td>${num(r)}</td><td>${d[2]?"—":every(r)}</td><td>${p?short(p):"—"}</td><td>${s?short(Math.round(s)):"—"}</td></tr>`).join("")}</tbody></table></div>
  ${sp.ol?(()=>{const has=new Set(sp.d.map(d=>d[0])),more=sp.ol.filter(g=>!has.has(g)).map(g=>GG.g2id[g]).filter(Boolean);return more.length?`<h3>Also in the in-game drop list (${more.length})</h3><div class="vchips">${more.map(k=>`<a class="chip" href="#${esc(k)}">${slot(k,20)} ${esc(nm(k))}</a>`).join("")}</div><p class="note">No community drop rate yet for these.</p>`:""})():""}
  <p class="note">Per kill ≈ chance per trash loot (a kill gives one trash with no amount bonus). Rates are community averages from player sessions (${fmt(sp.h)} hours), scaled to your drop rate, drop amount and trash/h. Prices: Central Market EU base price${MARKET?"":" (saved copy, market not loaded)"}; trash at its vendor price.</p>
  ${gPos(sp)?`<div class="acts"><button class="pri" data-gmap="${sp.id}">⚔ Show on map</button></div>`:""}`}

/* Grind page: one picture tile per region (its main city or landscape; official Black Desert pictures) */
const regSlug=r=>String(r||"other").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function gByRegion(rows){const by={};rows.forEach(x=>(by[x[0].r]??=[]).push(x));return GREG.concat(Object.keys(by).filter(r=>!GREG.includes(r))).filter(r=>by[r]).map(r=>[r,by[r]])}
/* regions whose emblem (the shield of the world map) we have: public/regions/mark. Missing on 01/01/2027, still to be taken from the game
   files with the game closed and his permission: O'dyllita, Mountain of Eternal Winter, Ulukita, Land of the Morning Light, both Edanias */
const RMK=["balenos","serendia","calpheon","mediah","valencia","kamasylvia","drieghan"];
/* long names, as the players call them */
const RSHORT={"Land of the Morning Light":"LOML","Mountain of Eternal Winter":"Everfrost"};
function gTiles(rows){return `<div class="rtiles">${gByRegion(rows).map(([r,L])=>{const best=Math.max(...L.map(x=>x[1]||0)),aps=L.map(x=>gBs(x[0])).filter(Boolean).map(b=>b.ap);
    const k=regSlug(r),n=r||"Other",ap=aps.length?`AP ${Math.min(...aps)}${Math.max(...aps)>Math.min(...aps)?"–"+Math.max(...aps):""}`:"";
    /* emblem, name and how many, in the middle (asked 01/01/2027); AP and silver are in the tooltip and on the region's page */
    return `<a class="rtile" href="#grindr/${k}" title="${esc([n,ap,best?`up to ${short(Math.round(best))}/h`:""].filter(Boolean).join(" · "))}"><img src="regions/city/${k}.webp" alt="" loading="lazy" data-oe="none"><span>${RMK.includes(k)?`<img class="rmk" src="regions/mark/${k}.webp" alt="">`:""}<b>${esc(RSHORT[n]||n)}</b><small>${L.length} grindspot${L.length===1?"":"s"}</small></span></a>`}).join("")}</div>`}
/* one region: its grindspots (picture, name in the AP colour, recommended AP, silver/h), best silver first */
function renderGrindRegion(slug){const v=$("#view");if(!GG){renderGrind(null);return}
  const rows=GG.spots.map(sp=>[sp,gSilver(sp)]).sort((a,b)=>b[1]-a[1]),hit=gByRegion(rows).find(([r])=>regSlug(r)===slug);
  if(!hit){renderGrind(null);return}const [r,L]=hit;
  v.innerHTML=`<div class="home rpage" style="--hero:url(/hero/r-${regSlug(r)}.webp);--heroY:${r==="Outer Edania"?18:45}%${heroR("r-"+regSlug(r))}"><nav class="crumb"><a href="#">Grind</a> › <span>${esc(r)}</span></nav><h2>${esc(r)}</h2><p class="note">${L.length} grindspot${L.length===1?"":"s"}, the most silver per hour first.</p>${apLegend()}
    <div class="ctiles gtiles">${L.map(([sp,s])=>{const bs=gBs(sp);
    return `<a class="ctile gtile" href="#grind-${sp.id}">${sp.pic?`<img src="map/grind/${sp.pic}.webp" alt="" loading="lazy" data-oe="none">`:`<span class="gico big">⚔</span>`}<span><b class="${apCls(bs)}"${apTip(bs)}>${esc(sp.n)}</b><small>${bs?"AP "+bs.ap+" · ":""}${s?short(Math.round(s))+`/${"h"}`:"—"}${sp.c==="Dead"?" · dead":""}</small></span></a>`}).join("")}</div></div>`}
