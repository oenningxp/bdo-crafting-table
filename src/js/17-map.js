/* ================= WORLD MAP (tiles from the game client) ================= */
const MAP={meta:null,cx:0,cz:0,k:0,hl:new Set(),tiles:new Map(),marks:null,raf:0,ptr:new Map()};
const mapEl=()=>$("#map");
MAP.others=LS.get("bdoct-mapothers",false);MAP.cities=LS.get("bdoct-mapcities",true);MAP.nodes=LS.get("bdoct-mapnodes",true);MAP.grind=LS.get("bdoct-mapgrind",false);MAP.barter=LS.get("bdoct-mapbarter",false);MAP.boss=LS.get("bdoct-mapboss",true);
/* the vendor type most of an item's sellers have ("Material Vendor", "Potion Vendor"…) */
/* the game's minimap icon for an NPC's job */
const npcIcon=t=>/Blacksmith/i.test(t)?"blacksmith":/Arms|Weapon/i.test(t)?"weapon":/Armor|Guard|Quartermaster/i.test(t)?"guard":/Storage/i.test(t)?"storage":/Stable/i.test(t)?"stable":/Wharf|Shipyard|Sailing/i.test(t)?"wharf":/Wagon|Carriage/i.test(t)?"wagon":/Old Moon|Crow Coin|Black Market|Luxury|Bank/i.test(t)?"money":/Jewel|Art Dealer|Connoisseur|Painter/i.test(t)?"jewel":/Furniture|Carpet|Side Table|Candlestick|Ceramics/i.test(t)?"furniture":/Seed|Farm|Herb|Fruit|Mushroom|Flower|Basket|Spice/i.test(t)?"farm":/Fish/i.test(t)?"fish":/Cook|Food|Chef/i.test(t)?"food":/Node Manage|Work Supervisor|Workshop|Timber|Labor/i.test(t)?"worker":/Trade|Auction|Herald/i.test(t)?"trade":"general";
function vendorType(it){const c={};(it.vd||[]).forEach(k=>{const t=(VNPC[k]||[])[1];if(t)c[t]=(c[t]||0)+1});return Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]||"Other vendors"}
/* gathering points (bdolytics map): one dot per tree, plant, rock… */
const GCOL=["#ffd54a","#6fe07a","#5fc8ff","#ff8a65","#c792ea","#f48fb1","#80cbc4","#ffab40"];
const gSources=it=>((it.gm&&it.gm.gf)||[]).filter(n=>GSRC[n]);
function gatherHtml(it){const src=gSources(it);if(!src.length)return "";const tot=src.reduce((a,n)=>a+GSRC[n][1],0);
  return `<div class="vend"><div class="vchips">${src.slice(0,16).map((n,i)=>`<span class="chip"><i class="gdot" style="background:${GCOL[i%GCOL.length]}"></i>${esc(n)} · ${fmt(GSRC[n][1])}</span>`).join("")}${src.length>16?`<span class="chip">+${src.length-16} more</span>`:""}</div><div class="acts"><button class="pri" data-gather>📍 Show where to gather (${fmt(tot)})</button>${trBtn()}</div></div>`}
async function openGather(id){const it=DB[id],src=gSources(it).slice(0,24);openMap([],nm(id)+" — where to gather",[]);
  $("#mapInfo").textContent="Loading gathering points…";
  const sets=await Promise.all(src.map((n,i)=>lazyJson(`gather/${GSRC[n][0]}.json`).then(p=>({n,c:GCOL[i%GCOL.length],p:Int32Array.from(p)})).catch(()=>null)));
  MAP.gpts=sets.filter(Boolean);$("#mapTitle").textContent=nm(id)+" — where to gather";const tot=MAP.gpts.reduce((a,s)=>a+s.p.length/2,0);
  $("#mapInfo").innerHTML=`${fmt(tot)} spots · `+MAP.gpts.map(s=>`<i class="gdot" style="background:${s.c}"></i>${esc(s.n)}`).join(" ");
  /* fit the view to the points */let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const s of MAP.gpts)for(let i=0;i<s.p.length;i+=2){a=Math.min(a,s.p[i]);b=Math.max(b,s.p[i]);c=Math.min(c,s.p[i+1]);d=Math.max(d,s.p[i+1])}
  MAP.gbox=tot?[{x:a,z:c},{x:b,z:d}]:null;if(MAP.meta)fitMap();redraw()}
function drawGather(W,H,k){const c=$("#mapG");if(!MAP.gpts||!MAP.gpts.length){c.hidden=true;return}c.hidden=false;const dpr=devicePixelRatio||1;
  if(c.width!==W*dpr||c.height!==H*dpr){c.width=W*dpr;c.height=H*dpr;c.style.width=W+"px";c.style.height=H+"px"}
  const x=c.getContext("2d");x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);const r=Math.max(1.6,Math.min(4,k*900));
  for(const s of MAP.gpts){x.fillStyle=s.c;x.strokeStyle="#000a";x.lineWidth=1;x.beginPath();const p=s.p;
    for(let i=0;i<p.length;i+=2){const sx=(p[i]-MAP.cx)*k+W/2,sy=(MAP.cz-p[i+1])*k+H/2;if(sx<-5||sy<-5||sx>W+5||sy>H+5)continue;x.moveTo(sx+r,sy);x.arc(sx,sy,r,0,6.2832)}
    x.fill();if(r>2)x.stroke()}}
/* zones whose in-game drop list has the item (no community rate for it there) */
function ozHtml(it){const z=it.oz||[];if(!z.length)return "";const seen=new Set(),L=z.filter(o=>!seen.has(o.n+o.ap)&&seen.add(o.n+o.ap)).sort((a,b)=>a.ap-b.ap);
  return `<h3>Drops at (in-game drop list) (${L.length})</h3><div class="gspots">${L.map(o=>`<div class="gs">${o.sp?`<a href="#grind-${o.sp.id}"><b class="${apCls(o)}"${apTip(o)}>${esc(o.n)}</b></a>`:`<b class="${apCls(o)}"${apTip(o)}>${esc(o.n)}</b>`} <span class="chip">AP ${o.ap}${o.apl&&o.apl!==o.ap?"–"+o.apl:""} · DP ${o.dp}</span></div>`).join("")}</div>
  ${apLegend()}<p class="note">From the game's own monster-zone drop list — no drop rate is known for these.</p>${L.some(o=>o.x||(o.sp&&gPos(o.sp)))?`<div class="acts"><button class="pri" data-ozmap>⚔ Show on map</button></div>`:""}`}
/* barter: trades from the game's barter table, grouped by what is given and got; islands where each one shows up */
function barterGroup(it){const m=/^\[Level (\d)\]/.exec(it.n||"");return m?"Barter level "+m[1]:it.bt?"Barter rewards":"Goods to trade"}
function barterRows(L){const by={};L.forEach(t=>{const k=t.slice(1,5).join(",");(by[k]??={t,isl:new Set()}).isl.add(t[0])});return Object.values(by)}
function barterHtml(it){if(!it.bt&&!it.bg)return "";const lnk=(k,n)=>{return DB[k]?`<a class="chip" href="#${esc(k)}">${slot(k,20)} ${esc(nm(k))}${n>1?" ×"+fmt(n):""}</a>`:""};
  const tbl=(L,ttl)=>{const R=barterRows(L);if(!R.length)return "";R.sort((a,b)=>b.isl.size-a.isl.size);
    return `<h3>${ttl} (${R.length})</h3><div class="gspots">${R.slice(0,40).map(r=>{const I=[...r.isl].map(k=>BISL[k]).filter(Boolean).map(i=>i[0]).sort();
      return `<div class="gs">${lnk(r.t[1],r.t[2])} → ${lnk(r.t[3],r.t[4])} <span class="note" title="${esc(I.join(", "))}">${I.slice(0,3).map(esc).join(", ")}${I.length>3?` +${I.length-3} more`:""}</span></div>`}).join("")}</div>${R.length>40?`<p class="note">Showing 40 of ${R.length}.</p>`:""}`};
  return tbl(it.bt||[],"Barter — get it by trading")+tbl(it.bg||[],"Barter — trade it for")+`<p class="note">Barter trades from the game files; each day the game offers only some of them, on a few of these islands.</p><div class="acts"><button class="pri" data-bmap>⇄ Barter islands on map</button></div>`}
function vendorsHtml(it){const v=(it.vd||[]).map(k=>VNPC[k]).filter(Boolean);if(!v.length)return "";
  const by={};v.forEach(n=>(by[n[4]||"—"]??=[]).push(n));const areas=Object.keys(by).sort();
  return `<div class="vend"><p class="note">${v.length} vendor${v.length>1?"s":""} in ${areas.length} place${areas.length>1?"s":""}:</p><div class="vchips">${areas.slice(0,14).map(a=>`<span class="chip" title="${esc(by[a].map(n=>n[0]+(n[1]?" — "+n[1]:"")).join("\n"))}">${esc(a)}</span>`).join("")}${areas.length>14?`<span class="chip" title="${esc(areas.slice(14).join(", "))}">+${areas.length-14} more</span>`:""}</div><div class="acts"><button class="pri" data-vmap="${esc(it.k||"")}">🛒 Show vendors on map</button></div></div>`}
/* island popup: what can be bartered there */
function barterPop(rk){const i=BISL[rk];if(!i)return;const got={};for(const it of Object.values(DB))for(const t of it.bt||[])if(t[0]===rk)got[t[3]]=1;
  const L=Object.keys(got).sort((a,b)=>nm(a).localeCompare(nm(b)));
  $("#mapPop").innerHTML=`<b>⇄ ${esc(i[0])}</b><p class="note">Barter island · ${L.length} item${L.length===1?"":"s"} can show up here</p><div class="vchips">${L.slice(0,24).map(k=>`<a class="chip" href="#${esc(k)}" data-close>${slot(k,18)} ${esc(nm(k))}</a>`).join("")}${L.length>24?`<span class="chip">+${L.length-24} more</span>`:""}</div>`;$("#mapPop").hidden=false}
function gridPop(sid){const sp=GG.spots.find(x=>x.id===sid),a=gBs(sp);
  $("#mapPop").innerHTML=`<b class="${apCls(a)}">${esc(sp.n)}</b><p class="note">${esc(sp.r)} · ${esc(sp.c)}${a?` · AP ${a.ap}${a.apl?"–"+a.apl:""} · DP ${a.dp}`:""}<br>Silver/h ${short(Math.round(gSilver(sp)))} · ${fmt(Math.round(gRate(sp,sp.trash,true)))} trash/h</p>${a&&MYGEAR.ap?`<p class="note ${apCls(a)}">${{apno:"Below the recommended AP",apcap:"Above the AP cap",apok:"Your AP fits"}[apCls(a)]}</p>`:""}<div class="acts"><a class="pri" href="#grind-${sp.id}" data-close>Open spot</a></div>`;$("#mapPop").hidden=false}
/* where to draw a spot: the game's world-map position when bdolytics has no exact match */
const gPos=sp=>sp.pos?{x:sp.pos[0],z:sp.pos[1]}:sp.bs?{x:sp.bs.x,z:sp.bs.z}:null;
const grindPts=list=>list.filter(gPos).map(sp=>[gPos(sp).x,gPos(sp).z,sp.n,"⚔",apCls(gBs(sp)),sp.id]);
const gPicEl=(el,sp)=>{if(sp&&sp.pic){el.classList.add("gpic");el.style.backgroundImage=`url(map/grind/${sp.pic}.webp)`;const c=apCls(gBs(sp));if(c)el.classList.add("r-"+c)}};
function openMap(keys,title,pts){const w=$("#mapWrap");w.hidden=false;MAP.gpts=null;MAP.gbox=null;FZ.hl=null;$("#mapZones").checked=FZ.on;$("#mapCities").checked=MAP.cities;$("#mapNodes").checked=MAP.nodes;$("#mapGrind").checked=MAP.grind;$("#mapBarter").checked=MAP.barter;$("#mapBoss").checked=MAP.boss;$("#mapZ").hidden=!FZ.on;if(FZ.on)loadZones().then(paintZones);$("#mapOthers").checked=MAP.others;$("#mapOthersL").hidden=!(keys&&keys.length)&&!(pts&&pts.length);document.body.style.overflow="hidden";MAP.hl=new Set(keys||[]);MAP.pts=pts||[];MAP.ptName=title||"";
  const grind=pts&&pts.length&&pts[0][3]==="⚔",vend=pts&&pts.length&&pts[0][3]==="🛒",bart=pts&&pts.length&&pts[0][3]==="⇄",qst=pts&&pts.length&&pts[0][3]==="❗";
  $("#mapTitle").textContent=title?title+(grind||vend||bart||qst?"":pts?" — fishing spots":" — worker nodes"):"World map";$("#mapPop").hidden=true;
  $("#mapInfo").textContent=qst?"Quest area":bart?`${pts.length} island${pts.length>1?"s":""}`:vend?`${pts.length} vendor${pts.length>1?"s":""}`:grind?`${pts.length} grindspot${pts.length>1?"s":""}`:pts&&pts.length?`${pts.length} spot${pts.length>1?"s":""} · fish where the float lands`:keys&&keys.length?`${keys.length} node${keys.length>1?"s":""} highlighted`:`${Object.keys(NODES).length} nodes`;
  const go=()=>{buildMarks();fitMap();drawMap()};
  if(MAP.meta)go();else lazyJson("map/meta.json").then(m=>{MAP.meta=m;mapEl().style.background=`rgb(${m.ocean.join(",")})`;go()}).catch(()=>{$("#mapInfo").textContent="The map is only available on the website."})}
/* ---- Fishing zones: the game's regions, each with the fish whose known spots fall in it (partial lists) ---- */
const FZ={on:LS.get("bdoct-fzones",false),hl:null};
function loadZones(){if(FZ.p)return FZ.p;return FZ.p=Promise.all([lazyJson("fishzones/zones.%%FZV%%.json"),new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src="fishzones/idx.%%FZV%%.png"})]).then(([m,img])=>{
  const c=document.createElement("canvas");c.width=m.w;c.height=m.h;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0);const d=x.getImageData(0,0,m.w,m.h).data;
  const idx=new Uint8Array(m.w*m.h);for(let i=0;i<idx.length;i++)idx[i]=d[i*4];FZ.m=m;FZ.idx=idx;FZ.byZ={};m.zones.forEach(z=>FZ.byZ[z.z]=z);paintZones();addHotMarks()}).catch(()=>{FZ.p=null})}
function addHotMarks(){if(!FZ.m||!FZ.m.hot||!MAP.marks)return;const box=$("#mapMarks");if(box.querySelector(".mk.hot"))return;
  FZ.m.hot.forEach((h,i)=>{const el=document.createElement("button");el.className="mk hot";el.dataset.hot=i;el.title="Hotspot: "+h.n;el.textContent="🔥";box.appendChild(el);MAP.marks.push([{x:h.x,z:h.z,k:-1e6-i,hot:1},el])});redraw()}
function zoneCol(z){const h=(z*.618034)%1;return `hsl(${Math.round(h*360)} 85% 62%)`}
/* the zone layer is a full-map pixel pass (~100 ms): redo it only when the highlighted zones change */
function paintZones(){if(!FZ.m)return;{const k=FZ.hl?[...FZ.hl].sort().join(","):"-";if(FZ.pk===k&&$("#mapZ").width===FZ.m.w)return;FZ.pk=k}const m=FZ.m,c=$("#mapZ");c.width=m.w;c.height=m.h;const x=c.getContext("2d"),im=x.createImageData(m.w,m.h),d=im.data,pal=new Uint8Array(256*4);
  for(const z of m.zones){const h=(z.z*.618034)%1,rgb=hsv(h,.55,.95),hit=!FZ.hl||FZ.hl.has(z.z);pal.set([rgb[0],rgb[1],rgb[2],hit?(z.w?110:55):12],z.z*4)}
  const idx=FZ.idx,w=m.w;for(let i=0;i<idx.length;i++){const v=idx[i];if(!v)continue;const o=i*4,p=v*4;d[o]=pal[p];d[o+1]=pal[p+1];d[o+2]=pal[p+2];
    const edge=(i%w&&idx[i-1]!==v)||(i%w<w-1&&idx[i+1]!==v)||(i>=w&&idx[i-w]!==v)||(i+w<idx.length&&idx[i+w]!==v);d[o+3]=edge&&pal[p+3]>12?230:pal[p+3]}
  x.putImageData(im,0,0);redraw()}
function hsv(h,s,v){const i=Math.floor(h*6),f=h*6-i,p=v*(1-s),q=v*(1-f*s),t=v*(1-(1-f)*s);const r=[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6];return r.map(x=>Math.round(x*255))}
function setZones(on){FZ.on=on;LS.set("bdoct-fzones",on);$("#mapZones").checked=on;$("#mapZ").hidden=!on;if(on)loadZones();if(!on)$("#mapPop").hidden=true;redraw()}
function zoneAt(wx,wz){const m=FZ.m;if(!m)return null;const u=Math.floor((wx-m.x0)/(m.x1-m.x0)*m.w),v=Math.floor((wz-m.z0)/(m.z1-m.z0)*m.h);if(u<0||v<0||u>=m.w||v>=m.h)return null;return FZ.byZ[FZ.idx[v*m.w+u]]||null}
let GIDX=null;const byGid=g=>{if(!GIDX){GIDX={};for(const k in DB)if(DB[k].gid)GIDX[DB[k].gid]=k}return GIDX[g]};
const ZCAT=[["price","Prize"],["rare","Rare"],["big","Big"],["general","General"],["treasure","Treasure"],["other","Also caught here"]];
function zonePop(z){const seen=new Set();let n=0;
  const sec=ZCAT.map(([c,label])=>{const rows=((z.d||{})[c]||[]).map(([g,sh])=>[byGid(g),sh]).filter(([k])=>k&&!seen.has(DB[k].n)&&seen.add(DB[k].n));n+=rows.length;
    return rows.length?`<h4>${label}</h4><div class="zfish">${rows.map(([k,sh])=>`<a href="#${esc(k)}" data-close>${slot(k,26)}<span class="n${DB[k].gr||0}">${esc(nm(k))}</span>${sh?`<small>${sh>=.1?Math.round(sh*100):(sh*100).toFixed(sh>=.01?1:2)}%</small>`:""}</a>`).join("")}</div>`:""}).join("");
  $("#mapPop").innerHTML=`<b style="color:${zoneCol(z.z)}">${esc(z.n)}</b> <small>${n} catch${n===1?"":"es"}</small>${sec||`<p class="note">No fish table is known for this zone yet.</p>`}
  <p class="note">% = share within its group; the float's landing spot decides the zone.</p>`;$("#mapPop").hidden=false}
function hotPop(h){$("#mapPop").innerHTML=`<b>🔥 Hotspot: ${esc(h.n)}</b> <small>Fishing ${esc(String(h.lv[0]))}+ to fish, ${esc(String(h.lv[1]))}+ to see</small>
  <div class="zfish">${[...new Set(h.i)].map(byGid).filter(Boolean).map(k=>`<a href="#${esc(k)}" data-close>${slot(k,26)}<span class="n${DB[k].gr||0}">${esc(nm(k))}</span></a>`).join("")}</div><p class="note">Hotspots appear for a while, then move.</p>`;$("#mapPop").hidden=false}
function openFishZones(id){const it=DB[id];openMap([],"","");setZones(true);$("#mapTitle").textContent=it?it.n+" — fishing zones":"Fishing zones";
  const ready=()=>MAP.meta?Promise.resolve():new Promise(r=>{const t=setInterval(()=>{if(MAP.meta||$("#mapWrap").hidden){clearInterval(t);r()}},100)});
  Promise.all([loadZones(),ready()]).then(()=>{if(!FZ.m||!MAP.meta)return;const gs=new Set(it?Object.keys(DB).filter(k=>DB[k].gid&&DB[k].n===it.n).map(k=>DB[k].gid):[]),hit=new Set(gs.size?FZ.m.zones.filter(z=>z.f.some(f=>gs.has(f))).map(z=>z.z):[]);FZ.hl=hit.size?hit:null;paintZones();
    $("#mapInfo").textContent=hit.size?`found in ${hit.size} zone${hit.size>1?"s":""}`:"click a zone to see its fish";
    if(hit.size){const m=FZ.m;let a=1e9,b=-1e9,c=1e9,d=-1e9;const sx=(m.x1-m.x0)/m.w,sz=(m.z1-m.z0)/m.h;for(let i=0;i<FZ.idx.length;i++)if(hit.has(FZ.idx[i])){const x=m.x0+(i%m.w)*sx,z=m.z0+Math.floor(i/m.w)*sz;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}
      const el=mapEl();MAP.cx=(a+b)/2;MAP.cz=(c+d)/2;MAP.k=Math.max(kMin(),Math.min(el.clientWidth/((b-a)*1.3+40000),el.clientHeight/((d-c)*1.3+40000),kMax()/8));redraw()}})}
function closeMap(){$("#mapWrap").hidden=true;document.body.style.overflow=""}
/* the world the map shows (game units): the view never goes past it, neither by dragging nor by zooming out */
const WORLD0={x0:-1620000,x1:1490000,z0:-815000,z1:1740000},WORLDZ={x0:-2047000,x1:1433400,z0:-950000,z1:2047000}; // with the fishing zones on: as far as the zones go
const WORLD=new Proxy({},{get:(_,k)=>(FZ.on?WORLDZ:WORLD0)[k]});
/* clouds over the corner without land (tools/make_map_clouds.py) and stray tile pieces and seams painted as sea */
const CLOUD={x0:-150400,x1:1129600,z0:-953600,z1:-153600},MSEA=[[-1435000,1628000,-1366000,1597000],[1304000,-253000,1334000,-284000],[-283500,-766000,-266500,-782500],[-722000,-620000,-712000,-820000],[1324000,-380000,1336000,-820000],[1420000,72000,1436000,48000],[1420000,-218000,1436000,-244000]];
const kMax=()=>1024*2**MAP.meta.maxZoom/MAP.meta.worldZ0,kMin=()=>Math.max(mapEl().clientWidth/(WORLD.x1-WORLD.x0),mapEl().clientHeight/(WORLD.z1-WORLD.z0));
function clampMap(){const el=mapEl(),k=MAP.k=Math.max(kMin(),Math.min(kMax(),MAP.k)),w=el.clientWidth/2/k,h=el.clientHeight/2/k;
  MAP.cx=Math.max(WORLD.x0+w,Math.min(WORLD.x1-w,MAP.cx));MAP.cz=Math.max(WORLD.z0+h,Math.min(WORLD.z1-h,MAP.cz))}
/* centre on a set of points: their middle when they all fit, else where most of them are */
function centreOn(xs,zs){const el=mapEl(),mid=(L,room)=>{const a=Math.min(...L),b=Math.max(...L);return b-a<=room?(a+b)/2:[...L].sort((p,q)=>p-q)[L.length>>1]};MAP.cx=mid(xs,el.clientWidth/MAP.k);MAP.cz=mid(zs,el.clientHeight/MAP.k)}
function fitMap(){const el=mapEl(),W=el.clientWidth,H=el.clientHeight;
  let pts=MAP.gpts&&MAP.gbox?MAP.gbox:MAP.pts&&MAP.pts.length?MAP.pts.map(p=>({x:p[0],z:p[1]})):[...MAP.hl].map(k=>NODES[k]).filter(Boolean);if(!pts.length)pts=Object.values(NODES);
  if(!pts.length){MAP.cx=0;MAP.cz=100000;MAP.k=W/900000;return}
  const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs);
  MAP.k=Math.max(kMin(),Math.min(W/((b-a)*1.3+40000),H/((d-c)*1.3+40000),kMax()/8));centreOn(xs,zs)}
function buildMarks(){const box=$("#mapMarks");box.innerHTML="";MAP.marks=[];
  for(const n of Object.values(NODES)){const h=MAP.hl.has(n.k);const el=document.createElement("button");
    const city=n.kind===2?"major":n.kind===1?"city":"";
    el.className="mk"+(n.kind>=0&&n.kind<=15?" ni":"")+(city?" city"+(city==="major"?" major":""):(n.main?" main":""))+(h?" hl":"")+(NODE_ITEMS[n.k]&&!city?" has":"");if(n.kind>=0&&n.kind<=15)el.style.backgroundImage=`url(map/icons/k${n.kind}.webp)`;el.dataset.node=n.k;el.title=n.n+(city?` (${city==="major"?"Major city":"City"})`:"");
    if(h||city)el.innerHTML=`<span>${esc(n.n)}${city&&!h?`<small>${city==="major"?"Major city":"City"}</small>`:""}</span>`;box.appendChild(el);MAP.marks.push([n,el])}
  setTimeout(addHotMarks,0);
  if(MAP.barter){const shown=new Set((MAP.pts||[]).filter(p=>p[3]==="⇄").map(p=>p[2]));
    for(const [rk,i] of Object.entries(BISL)){if(shown.has(i[0]))continue;const el=document.createElement("button");el.className="mk fish bart";el.dataset.bi=rk;el.title=i[0]+" — barter";
      el.innerHTML=`<i>⇄</i><span>${esc(i[0])}</span>`;box.appendChild(el);MAP.marks.push([{x:i[1],z:i[2],k:-5000-rk,bi:1},el])}}
  if(MAP.boss)for(const b of BOSS){const el=document.createElement("button"),nx=bNext(b);el.className="mk boss";el.dataset.boss=b.id;el.title=b.n+" — "+b.at;
    el.innerHTML=bBadge(b)+`<span><em style="color:${b.c}">${esc(b.n)}</em>${nx?cdEl(nx.t):""}</span>`;box.appendChild(el);MAP.marks.push([{x:b.x,z:b.z,k:"boss-"+b.id,bo:1},el])}
  if(MAP.grind&&GG){const shown=new Set((MAP.pts||[]).map(p=>p[5]).filter(Boolean));
    for(const sp of GG.spots){const P=gPos(sp);if(!P||shown.has(sp.id))continue;const el=document.createElement("button");el.className="mk fish gsp";el.dataset.gs=sp.id;el.title=sp.n;
      el.innerHTML=`<i>⚔</i><span class="${apCls(gBs(sp))}">${esc(sp.n)}</span>`;gPicEl(el,sp);box.appendChild(el);MAP.marks.push([{x:P.x,z:P.z,k:-1000-sp.id,gs:1},el])}}
  (MAP.pts||[]).forEach((p,i)=>{const el=document.createElement("button");el.className="mk fish"+(p[2]?" lbl":"")+(p[3]==="⚔"?" gsp":"");el.dataset.pt=i;el.title=p[2]||MAP.ptName;el.innerHTML=`<i>${p[3]||"🎣"}</i>${p[2]?`<span class="${p[4]||""}">${esc(p[2])}</span>`:""}`;if(p[5]&&GG)gPicEl(el,GG.spots.find(x=>x.id===p[5]));if(p[3]==="🛒"){el.classList.add("vnd");el.style.setProperty("--ni",`url(map/npc/${p[4]||"general"}.webp)`);el.title=p[2];if(el.querySelector("span"))el.querySelector("span").className=""}box.appendChild(el);MAP.marks.push([{x:p[0],z:p[1],k:-1-i,pt:1},el])})}
function drawMap(){MAP.raf=0;const m=MAP.meta;if(!m||$("#mapWrap").hidden)return;clampMap();const el=mapEl(),W=el.clientWidth,H=el.clientHeight,k=MAP.k;
  const L=Math.max(0,Math.min(m.maxZoom,Math.round(Math.log2(k*m.worldZ0/256)))),S=m.worldZ0/2**L,px=S*k;
  const x0=MAP.cx-W/2/k,x1=MAP.cx+W/2/k,z0=MAP.cz-H/2/k,z1=MAP.cz+H/2/k;
  const need=new Set(),layer=$("#mapTiles");
  for(let X=Math.floor(x0/S);X<=Math.floor(x1/S);X++)for(let Y=Math.floor(z0/S);Y<=Math.floor(z1/S);Y++){const key=`${L}/${X}/${Y}`;need.add(key);
    let img=MAP.tiles.get(key);if(!img){img=new Image();img.alt="";img.onerror=()=>img.style.visibility="hidden";img.src=`map/${MSQ.get(key)||key}.webp`;MAP.tiles.set(key,img);layer.appendChild(img)}
    img.style.cssText=`left:${((X*S-MAP.cx)*k+W/2).toFixed(1)}px;top:${((MAP.cz-(Y+1)*S)*k+H/2).toFixed(1)}px;width:${(px+.7).toFixed(1)}px;height:${(px+.7).toFixed(1)}px${img.style.visibility==="hidden"?";visibility:hidden":""}`}
  for(const [key,img] of MAP.tiles)if(!need.has(key)){img.remove();MAP.tiles.delete(key)}
  if(FZ.on&&FZ.m){const z=FZ.m,c=$("#mapZ");c.style.left=((z.x0-MAP.cx)*k+W/2).toFixed(1)+"px";c.style.top=((MAP.cz-z.z0)*k+H/2).toFixed(1)+"px";c.style.width=((z.x1-z.x0)*k).toFixed(1)+"px";c.style.height=((z.z0-z.z1)*k).toFixed(1)+"px";c.style.imageRendering=(z.x1-z.x0)*k/z.w>3?"pixelated":"auto"}
  {const c=$("#mapSky"),put=(e,a,b,x,z)=>{e.style.cssText=`left:${((a-MAP.cx)*k+W/2).toFixed(1)}px;top:${((MAP.cz-b)*k+H/2).toFixed(1)}px;width:${((x-a)*k).toFixed(1)}px;height:${((b-z)*k).toFixed(1)}px`};
    if(!c.firstChild)c.innerHTML=MSEA.map(()=>"<i></i>").join("")+'<img src="map/clouds.webp" alt="" draggable="false">';
    MSEA.forEach((q,i)=>put(c.children[i],...q));put(c.lastChild,CLOUD.x0,CLOUD.z1,CLOUD.x1,CLOUD.z0)}
  drawGather(W,H,k);
  const showAll=k*m.worldZ0>256*2**4;
  for(const [n,el] of MAP.marks){const sx=(n.x-MAP.cx)*k+W/2,sy=(MAP.cz-n.z)*k+H/2;
    const focus=MAP.hl.size||(MAP.pts&&MAP.pts.length)||(MAP.gpts&&MAP.gpts.length);
    if(n.bi){const v=MAP.barter&&sx>-60&&sx<W+60&&sy>-30&&sy<H+30;el.style.display=v?"":"none";if(v){el.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;el.classList.toggle("lbl",showAll)}continue}
    if(n.bo){const v=MAP.boss&&sx>-60&&sx<W+60&&sy>-40&&sy<H+40;el.style.display=v?"":"none";if(v)el.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;continue}
    if(n.gs){const v=MAP.grind&&sx>-60&&sx<W+60&&sy>-30&&sy<H+30;el.style.display=v?"":"none";if(v){el.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;el.classList.toggle("lbl",showAll)}continue}
    if(n.hot){const v=FZ.on&&sx>-30&&sx<W+30&&sy>-30&&sy<H+30&&k*m.worldZ0>256*2**3;el.style.display=v?"":"none";if(v)el.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;continue}
    const city=n.kind===1||n.kind===2;
    const vis=sx>-60&&sx<W+60&&sy>-30&&sy<H+30&&(city&&MAP.cities?true:!(FZ.on&&!n.pt&&!MAP.hl.has(n.k))&&(n.pt||MAP.hl.has(n.k)||(focus&&!MAP.others?false:(!city&&MAP.nodes&&(n.main||showAll)))));
    if(city)el.classList.toggle("far",n.kind===1&&k*m.worldZ0<=256*2**3&&!MAP.hl.has(n.k));
    el.style.display=vis?"":"none";if(vis)el.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`}}
const redraw=()=>{if(!MAP.raf)MAP.raf=requestAnimationFrame(drawMap)};
function zoomAt(f,sx,sy){const el=mapEl(),W=el.clientWidth,H=el.clientHeight;const k2=Math.max(kMin(),Math.min(kMax(),MAP.k*f));
  const wx=MAP.cx+(sx-W/2)/MAP.k,wz=MAP.cz-(sy-H/2)/MAP.k;MAP.k=k2;MAP.cx=wx-(sx-W/2)/k2;MAP.cz=wz+(sy-H/2)/k2;redraw()}
function nodePop(k){const n=NODES[k],p=$("#mapPop");if(!n)return;const its=(NODE_ITEMS[k]||[]).filter(id=>DB[id]);
  const city=n.kind===2?"Major city":n.kind===1?"City":"";
  p.innerHTML=`<b>${esc(n.n)}</b>${city?` <small>${city}</small>`:""}${n.cp?` <small>${n.cp} CP</small>`:""}${city&&!its.length?"":its.length?`<div class="slots">${its.map(id=>`<a href="#${esc(id)}" title="${esc(nm(id))}" data-close>${slot(id,40)}</a>`).join("")}</div>`:`<p class="note">No worker products listed for this node.</p>`}`;p.hidden=false}
(()=>{const el=mapEl();
  el.addEventListener("wheel",e=>{e.preventDefault();const r=el.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  /* a drag can start anywhere, names and icons included; under 5 px it is still a click on what is there */
  el.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button)return;if(e.isPrimary)MAP.ptr.clear();MAP.ptr.set(e.pointerId,[e.clientX,e.clientY]);if(MAP.ptr.size===1){MAP.moved=0;MAP.drag=false}});
  el.addEventListener("dragstart",e=>e.preventDefault());
  el.addEventListener("click",e=>{if(MAP.drag){MAP.drag=false;e.stopImmediatePropagation();e.preventDefault()}},true);
  el.addEventListener("pointermove",e=>{if(!MAP.ptr.has(e.pointerId))return;if(e.pointerType==="mouse"&&!e.buttons){MAP.ptr.clear();return}const prev=MAP.ptr.get(e.pointerId);const r=el.getBoundingClientRect();
    if(MAP.ptr.size===1){MAP.cx-=(e.clientX-prev[0])/MAP.k;MAP.cz+=(e.clientY-prev[1])/MAP.k;MAP.moved+=Math.abs(e.clientX-prev[0])+Math.abs(e.clientY-prev[1]);MAP.ptr.set(e.pointerId,[e.clientX,e.clientY]);redraw();if(!MAP.drag&&MAP.moved>5){MAP.drag=true;el.setPointerCapture(e.pointerId)}}
    else{MAP.drag=true;const [a,b]=[...MAP.ptr.entries()].map(([id,p])=>id===e.pointerId?[e.clientX,e.clientY]:p);const d0=Math.hypot(...[...MAP.ptr.values()].reduce((s,p,i)=>i?[s[0]-p[0],s[1]-p[1]]:p,[0,0]));
      MAP.ptr.set(e.pointerId,[e.clientX,e.clientY]);const d1=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d0>0)zoomAt(d1/d0,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top)}});
  const up=e=>{MAP.ptr.delete(e.pointerId)};el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
  el.addEventListener("click",e=>{const mk=e.target.closest(".mk");if(mk&&mk.dataset.boss){bossPop(mk.dataset.boss)}else if(mk&&mk.dataset.bi){barterPop(+mk.dataset.bi)}else if(mk&&mk.dataset.pt&&MAP.pts[+mk.dataset.pt][3]==="⇄"){const rk=Object.keys(BISL).find(k=>BISL[k][0]===MAP.pts[+mk.dataset.pt][2]);if(rk)barterPop(+rk)}else if(mk&&mk.dataset.gs){gridPop(+mk.dataset.gs)}else if(mk&&mk.dataset.pt&&MAP.pts[+mk.dataset.pt][5]){gridPop(MAP.pts[+mk.dataset.pt][5])}else if(mk&&mk.dataset.pt){const p=MAP.pts[+mk.dataset.pt];$("#mapPop").innerHTML=`<b>${esc(MAP.ptName)}</b><p class="note">Spot ${+mk.dataset.pt+1} of ${MAP.pts.length}${nearTown(p[0],p[1])?" · near "+esc(nearTown(p[0],p[1])):""}<br>Game position X ${p[0]}, Z ${p[1]}</p>`;$("#mapPop").hidden=false}else if(mk&&mk.dataset.hot)hotPop(FZ.m.hot[+mk.dataset.hot]);else if(mk)nodePop(+mk.dataset.node);else{const r=el.getBoundingClientRect(),z=FZ.on&&zoneAt(MAP.cx+(e.clientX-r.left-el.clientWidth/2)/MAP.k,MAP.cz-(e.clientY-r.top-el.clientHeight/2)/MAP.k);if(z)zonePop(z);else $("#mapPop").hidden=true}});
  $("#mapZones").addEventListener("change",e=>setZones(e.target.checked));
  $("#mapCities").addEventListener("change",e=>{MAP.cities=e.target.checked;LS.set("bdoct-mapcities",MAP.cities);redraw()});
  $("#mapPop").addEventListener("click",e=>{if(e.target.closest("[data-close]"))closeMap()});
  $("#mapZin").addEventListener("click",()=>zoomAt(1.6,el.clientWidth/2,el.clientHeight/2));
  $("#mapZout").addEventListener("click",()=>zoomAt(1/1.6,el.clientWidth/2,el.clientHeight/2));
  $("#mapFit").addEventListener("click",()=>{fitMap();redraw()});
  $("#mapNodes").addEventListener("change",e=>{MAP.nodes=e.target.checked;LS.set("bdoct-mapnodes",MAP.nodes);redraw()});
  $("#mapBoss").addEventListener("change",e=>{MAP.boss=e.target.checked;LS.set("bdoct-mapboss",MAP.boss);buildMarks();redraw()});
  $("#mapPop").addEventListener("click",e=>{const bl=e.target.closest("[data-bell]");if(bl){e.stopPropagation();toggleBell(bl.dataset.bell)}});
  $("#mapBarter").addEventListener("change",e=>{MAP.barter=e.target.checked;LS.set("bdoct-mapbarter",MAP.barter);buildMarks();redraw()});
  $("#mapGrind").addEventListener("change",e=>{MAP.grind=e.target.checked;LS.set("bdoct-mapgrind",MAP.grind);buildMarks();redraw()});
  $("#mapOthers").addEventListener("change",e=>{MAP.others=e.target.checked;LS.set("bdoct-mapothers",MAP.others);redraw()});
  $("#mapClose").addEventListener("click",closeMap);
  $("#mapBtn").addEventListener("click",()=>openMap([],""));
  window.addEventListener("resize",redraw);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#mapWrap").hidden)closeMap()});
})();

