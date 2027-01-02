/* the picture behind each tab's title (public/hero/<tab>.webp, tools/make_heroes.py) and which height of it the strip shows, in % */
const HERO={"Home":45,"Nodes":48,"Fishing":36,"Alchemy":45,"Cooking":25,"Processing":58,"Craft House":45,"Gathering":65,"Vendors":4,"Barter":60,"Grind":15,"Boss Timer":25,"Coupons":85,"Patch & Events":8,"Community Websites":38,"My Recipes":5,"Artifacts & Lightstones":35,"Alchemy Stones":35,"Fitness":42,"Royal Workshop":30,"Carrack":24,"Treasure Codex":45,"Classes":40,"Journals":30,"AFK Planner":45,"Shopping List":4};
/* tabs without a picture of their own use a region's */
const HEROPIC={"Treasure Codex":"treasures","AFK Planner":"alchemy","Shopping List":"vendors","Artifacts & Lightstones":"r-outer-edania","Classes":"r-calpheon","Journals":"r-balenos"};
/* dried fish: the fish it is dried from (its one-ingredient recipe, or "Dried X" → X) */
let FBN=null;function fishBase(id){const it=DB[id];if(!it)return null;const fishy=k=>DB[k]&&((DB[k].fish&&DB[k].fish.length)||inTab(k,"Fishing"));
  for(const r of it.r||[])if(r.i&&r.i.length===1&&fishy(r.i[0][0]))return r.i[0][0];
  const m=/^Dried (.+)$/.exec(it.n||"");if(!m)return null;
  if(!FBN){FBN={};for(const k in DB)if(fishy(k)&&!/^Dried /.test(DB[k].n||""))FBN[DB[k].n]=k}return FBN[m[1]]||null}
function fishFrom(b){const f=DB[b].fish||[],a=`<a href="#${esc(b)}" class="n${DB[b].gr||0}">${esc(nm(b))}</a>`;
  return `<h3>Where to fish</h3><p class="note">Dried from ${a}${f.length?` — fish it at its ${f.length} spot${f.length>1?"s":""}. Nearby: ${esc([...new Set(f.map(p=>nearTown(p[0],p[1])).filter(Boolean))].slice(0,8).join(", "))}`:" — its exact spots aren't known yet; the zones show where it lives"}.</p>
  <div class="acts"><button ${f.length?"":'class="pri" '}data-fzone="${esc(b)}">🗺 Fishing zones</button>${f.length?`<button class="pri" data-fish="${esc(b)}">🎣 Show ${esc(nm(b))} on the map</button>`:""}</div>`}
/* pictures wider than 2:1 */
const HEROR={"community-websites":2.27,"r-outer-edania":2.8,"r-land-of-the-morning-light":3.72,"royal-workshop":2.1,"c-valkyrie":2.18,"c-shai":2.18,"c-witch":2.18,"c-wizard":2.18,"c-tenebraum":2.13},heroR=f=>`;--heroR:${HEROR[f]||2.03}`;
/* tabs whose picture is bigger and fades out behind the cards */
const HEROBIG=new Set(["Artifacts & Lightstones","Alchemy Stones","Fitness","Royal Workshop","Carrack","Treasure Codex","Classes","Journals","Coupons","Patch & Events","Community Websites"]);
function heroFor(t){const v=document.getElementById("view");if(!v)return;v.classList.toggle("bigh",HEROBIG.has(t));const k=HERO[t]?t:"Home";v.style.setProperty("--hero",`url(/hero/${HEROPIC[k]||k.toLowerCase().replace(/[^a-z]+/g,"-")}.webp)`);v.style.setProperty("--heroY",HERO[k]+"%");v.style.setProperty("--heroR",HEROR[HEROPIC[k]||k.toLowerCase().replace(/[^a-z]+/g,"-")]||2.03);
  const all=t==="Carrack";for(const [p,x] of [["E","44.5%"],["F","48%"],["G","55%"],["W","56%"]])all?v.style.setProperty("--hero"+p,x):v.style.removeProperty("--hero"+p)}   // the four ships: smaller, and the fade ends before the first one
/* the title picture has one height on every page and the first cards start right under it, never over it */
const HERO_FIRST=".cwg,.lbar,.afq,.ccls,.jimpw,.jwin,.hgrid,.cpanels,.ctiles,.rtiles,.bhero,.cpgrid,.latest,h3,.cgrid";
function heroFit(){const v=document.getElementById("view"),h=v&&v.querySelector(":scope>.home");if(!h||!h.offsetParent||h.dataset.fit===innerWidth+"")return;
  /* the line where the cards start; a section title, when there is one, sits just above it */
  const f=[...h.children].find(e=>e.matches(HERO_FIRST)),L=innerWidth>800?(h.matches(".bosshome")?226:292):255;h.dataset.fit=innerWidth;if(!f){h.style.setProperty("--heroH",L-12+"px");return}
  const c=f.tagName==="H3"&&f.nextElementSibling||f,y=()=>c.getBoundingClientRect().top-h.getBoundingClientRect().top;
  f.style.marginTop="";const want=Math.max(L,Math.ceil(y()));h.style.setProperty("--heroH",want-12+"px");
  for(let k=0;k<2;k++){const d=want-y();if(Math.abs(d)>.5)f.style.marginTop=(parseFloat(getComputedStyle(f).marginTop)||0)+d+"px"}}   /* twice: margins of neighbours collapse */
{const v=document.getElementById("view");if(v)new MutationObserver(heroFit).observe(v,{childList:true});addEventListener("resize",heroFit)}
/* ================= ITEM PANEL ================= */
const GRN=["White","Green","Blue","Yellow","Red"];
/* the "How to Obtain" lines of the in-game description, for items no table gives a source for */
function howOf(d){const L=(d||"").split("\n"),o=[];for(let i=0;i<L.length;i++){const m=L[i].match(/^\W*(?:How|Where) to (?:Obtain|Acquire|Get|Find)\b[^:]*:\s*(.*)$/i);if(!m)continue;let t=m[1];const more=[];while(i+1<L.length&&L[i+1]&&!/^-\s/.test(L[i+1]))more.push(L[++i]);if(more.length)t+=(t?" ":"")+more.join(", ");if(t&&!/^n\/?a\.?$/i.test(t)&&!o.includes(t))o.push(t)}return o}
let qtyFor=null;
/* the overlay is mostly opened to work out a craft: there an item with a recipe has two tabs, Calculator (first) and Item info, and the last one used stays while it is open */
const OVL=!!(window.BDOCT_APP&&BDOCT_APP.overlay);let ovTab="calc";
document.addEventListener("click",e=>{const b=e.target.closest("[data-ovt]");if(!b)return;ovTab=b.dataset.ovt;const v=$("#view");v.querySelector(".ovi").dataset.on=ovTab;for(const x of v.querySelectorAll("[data-ovt]")){const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-selected",on)}v.scrollTop=0});
function renderItem(id){const it=DB[id],v=$("#view");
  if(!it&&tab==="Grind"){renderGrind(null);return}
  if(!it&&tab==="Boss Timer"){renderBosses(null);return}
  if(!it&&tab===HOME){renderHome();return}
  if(!it&&tab===CPN){renderCoupons(null);return}
  if(!it&&tab===PEV){renderPev(null);return}
  if(!it&&LIBTABS.includes(tab)){renderLib();return}
  if(!it){const ids=Object.keys(DB).filter(k=>inTab(k,tab));const withR=ids.filter(k=>(DB[k].r||[]).some(r=>tab===MYR||r.sk===tab));
    const byGr=[0,1,2,3,4].map(g=>ids.filter(k=>(DB[k].gr||0)===g).length);
    const sec=(t,list)=>list.length?`<h3>${t}</h3><div class="slots big">${list.map(k=>`<a href="#${esc(k)}" title="${esc(nm(k))}" class="card">${slot(k,48)}<span class="n${DB[k].gr||0}">${esc(nm(k))}</span></a>`).join("")}</div>`:"";
    v.innerHTML=`<div class="home"><h2>${esc(tab)}</h2><p class="note">${tab===MYR?"Your saved recipes, on every device you log in on.":"Pick a category, or search any name (old names work too)."}<span class="kbdh"${SKEY?"":" hidden"}> Press <kbd data-skey>${esc(SKEY)}</kbd> to search.</span></p>
    <div class="msum"><p><b>${fmt(ids.length)}</b> items, <b>${fmt(withR.length)}</b> with a recipe</p><p>${byGr.map((n,g)=>n?`<span class="gpill" title="${GRN[g]} grade"><i class="g${g}"></i><b class="n${g}">${fmt(n)}</b></span>`:"").join("")}</p></div>
    ${tab===MYR?(fav.some(k=>DB[k])?sec("★ My recipes",fav.filter(k=>DB[k])):`<p class="note">No recipes saved yet. Open any item and tap ☆ to keep it here.</p>`):`${filterBar(tab==="Fishing"?`<button class="pri" data-fzone="">🗺 Open the fishing zones map</button>`:"")}${catTiles(tab)}`}</div>`;syncFilterBar();return}
  if(qtyFor!==id){qtyFor=id;settings.qty=typeof PIN!=="undefined"&&PIN&&PIN.k===id?PIN.q:1} /* every item opens at 1 (a pinned one at its own quantity) */
  recent=[id,...recent.filter(x=>x!==id)].slice(0,80);LS.set("bdoct-recent",recent);
  const longD=!!it.d&&it.d.length>420,howD=(it.ob||[]).length||(it.r||[]).length?[]:howOf(it.d);
  const rs=it.r||[],ri=Math.min(rsel[id]||0,Math.max(rs.length-1,0)),r=rs[ri],ui=usedIn(id).sort((a,b)=>nm(a).localeCompare(nm(b)));
  const mat=(x,j)=>{let [c,q,alts]=x;const G=x.grp&&window.GMEM&&GMEM[x.grp];const auto=G&&!GROUP_PICK[x.grp];if(auto){COST={};c=pickAlt(x,new Set())}return `<div class="mat" data-go="${esc(c)}">${slot(c,44,q)}<span class="t"><span class="n${(DB[c]||{}).gr||0}">${x.en?`+${x.en} `:""}${esc(nm(c))}</span><small>${G?`${esc(G.label)} · ${auto?"cheapest":"your pick"}`:DB[c]&&DB[c].r?"craftable":"base material"}</small>${G?"":alts&&alts.length?`<span class="alt">or ${alts.slice(0,8).map(a=>`<a href="#${esc(a)}">${esc(nm(a))}</a>`).join(", ")}${alts.length>8?` and ${alts.length-8} more`:""}</span>`:""}</span>${G?`<button class="swap" data-swap="${esc(x.grp)}" title="Swap for another ${esc(G.label.replace(/^any /,""))}" aria-label="Swap ingredient">⇄</button>`:swapBtn(id,j)}</div>`};
  const rlab0=x=>(x.self?"Upgrade · ":"")+(x.pt||x.sk)+(x.o>1?" ×"+x.o:"");
  /* recipes with the same name get the ingredient that sets them apart */
  const rlab=x=>{const l=rlab0(x),twins=rs.filter(y=>y!==x&&rlab0(y)===l);if(!twins.length)return l;const u=x.i.find(m=>twins.every(y=>!y.i.some(n=>n[0]===m[0])));return l+" · "+(u?nm(u[0]):"#"+(rs.indexOf(x)+1))};
  const tabsR=rs.length>6?`<div class="rtabs"><select id="rSel" aria-label="Recipe">${rs.map((x,i)=>`<option value="${i}" ${i===ri?"selected":""}>${i+1}. ${esc(rlab(x))} — ${esc(x.i.map(m=>nm(m[0])).join(", ").slice(0,70))}</option>`).join("")}</select> <small class="note">${rs.length} recipes</small></div>`:rs.length>1?`<div class="rtabs">${rs.map((x,i)=>`<button data-rsel="${i}" class="${i===ri?"on":""}">${esc(rlab(x))}</button>`).join("")}</div>`:"";
  const isFav=fav.includes(id),two=OVL&&!!r;
  v.innerHTML=`${two?`<div class="ovi" data-on="${ovTab}">`:""}<div class="tip">${slot(id,64)}<div><h2 class="n${it.gr||0}">${esc(it.n)}</h2>
   <div class="meta"><span class="chip">${esc(it.c||"Other")}</span><span class="chip">${GRN[it.gr||0]} grade</span>${skillChip(r)}${r&&r.exp?`<span class="chip">${fmt(r.exp)} EXP</span>`:""}${it.ed?`<span class="chip ed">Edania</span>`:""}${(it.a||[]).slice(0,4).map(a=>`<span class="chip">aka ${esc(a)}</span>`).join("")}${it.gid?`<span class="chip" title="Item ID in the game">#${it.gid}</span>`:""}${mkt(id)?`<span class="chip mkt" title="Central Market EU · ${fmt(mkt(id)[2])} sold in total">Market EU ${fmt(mkt(id)[0])} · stock ${fmt(mkt(id)[1])}</span>`:""}${it.gm&&it.gm.sv?`<span class="chip npc" title="What a vendor (NPC) pays you for one — trash loot from grindspots is sold this way">Sell to NPC ${fmt(it.gm.sv)} each</span>`:""}<span class="chip ${it.gm||it.s==="v"?"v":"u"}">${it.gm?"from game files":it.s==="v"?"verified":"unverified"}</span></div>
   ${it.fx?`<p class="fx">${esc(it.fx)}</p>`:it.d?(longD?"":`<p class="fx">${esc(it.d.replace(/\s*\n\s*/g," "))}</p>`):needText(it)}${it.note?`<p class="note">ⓘ ${esc(it.note)}</p>`:""}${it.gid&&(RWF[it.gid]||it.gid===761321)?`<p class="fx"><a href="#workshop">Royal Workshop guide ›</a></p>`:""}${it.gid&&(KRC[it.gid]||KRM[it.gid]||/^Ship License: Epheria (Carrack|Sailboat|Frigate)|^Epheria (Carrack|Caravel|Galleass): /.test(it.n))?`<p class="fx"><a href="#carrack">Carrack guide ›</a></p>`:""}${it.gid&&stOf(it.gid)?`<p class="fx"><a href="#stones/${stOf(it.gid)}">Alchemy stone guide: fusing and growing it ›</a></p>`:""}${mkt(id)?`<div class="watp">${watchBtn(id)}</div>`:""}</div>
   ${PINAPP&&r?`<div class="tipb">${pinBtn(id)}`:""}<button class="star ${isFav?"on":""}" id="favBtn" aria-label="${isFav?"Remove from":"Add to"} My recipes" title="${isFav?"In My recipes — tap to remove":"Add to My recipes (top of the list, on every device you log in on)"}">${isFav?"★":"☆"}</button>${PINAPP&&r?"</div>":""}</div>
  ${two?`<div class="ovt" role="tablist">${[["calc","Calculator"],["item","Item info"]].map(([k,l])=>`<button role="tab" data-ovt="${k}" class="${k===ovTab?"on":""}" aria-selected="${k===ovTab}">${l}</button>`).join("")}</div>${tabsR}`:""}
  <div class="cols"><div class="colA">
  ${r?`<h3>Acquisition</h3>${two?"":tabsR}<p class="note">${esc(r.t)}${r.lv?" · "+esc(r.lv):""} · ${r.sk==="Exchange"?`gives ${esc(r.o||1)} per exchange`:r.fx?`always makes ${esc(r.o)} per craft`:`makes ${esc(r.o||1)} per craft (base, before mastery)`}</p><div class="mats" style="margin-top:8px">${r.i.map(mat).join("")}</div>
     ${r.by&&r.by.length?`<p class="note">Possible byproduct: ${r.by.map(b=>`<a href="#${esc(b)}" style="color:var(--acc)">${esc(nm(b))}</a>`).join(", ")}</p>`:""}`:""}
  ${(it.ob||[]).length?`<h3>How to obtain</h3><ul class="plain">${it.ob.map((o,i)=>`<li>${esc(o)}${QPIN[id]&&QPIN[id][o]?` <button class="qpin" data-qpin="${i}" title="Show ${esc(QPIN[id][o][2])} on the map">📍 Map</button>`:""}</li>`).join("")}</ul>${it.rule?`<p class="note">General rule for this material type — not checked item by item yet.</p>`:""}${vendorsHtml(it)}${gatherHtml(it)}`:(!r?`<h3>How to obtain</h3>${howD.length?`<ul class="plain">${howD.map(l=>`<li>${esc(l)}</li>`).join("")}</ul>`:`<p class="note">The game files don't say how to get this item.</p>`}`:"")}
  ${it.byOf&&it.byOf.length?`<h3>Byproduct</h3><p class="note">Can come out as a rare byproduct when making${it.byL?" (by the skill level each recipe needs)":""}:${it.byL?"</p>":" "}${(it.byL||[["",it.byOf]]).map(([l,L])=>(l?`<p class="note byl"><b>${esc(l)}</b> `:"")+L.map(b=>`<a href="#${esc(b)}" style="color:var(--acc)">${esc(nm(b))}</a>`).join(", ")+"</p>").join("")}`:""}
  ${!(it.fish&&it.fish.length)&&fishBase(id)?fishFrom(fishBase(id)):!(it.fish&&it.fish.length)&&inTab(id,"Fishing")?`<h3>Where to fish</h3><div class="acts"><button class="pri" data-fzone="${esc(id)}">🗺 Fishing zones</button></div>`:""}
  ${barterHtml(it)}
  ${ozHtml(it)}
  ${it.gg&&it.gg.length?`<h3>Drop rates while grinding (${it.gg.length})</h3>${grindSet()}
    <div class="tscroll"><table class="gtab"><thead><tr><th>Grindspot</th><th>Per kill</th><th>Per hour</th><th>1 every</th></tr></thead><tbody>${[...it.gg].sort((a,b)=>b[1]/b[0].trash-a[1]/a[0].trash).map(([sp,rate])=>{const r=gRate(sp,rate,false);return `<tr><td><a href="#grind-${sp.id}" class="${apCls(gBs(sp))}"${apTip(gBs(sp))}>${esc(sp.n)}</a> <small class="note">${esc(sp.r)}</small></td><td>${pct(gChance(sp,rate))}</td><td>${num(r)}</td><td>${every(r)}</td></tr>`}).join("")}</tbody></table></div>
    <p class="note">Community averages from player sessions, scaled to your drop rate.</p>`:""}
  ${it.grind&&it.grind.length?`<h3>Grindspots (${it.grind.length})</h3>
    <div class="gspots">${[...it.grind].sort((a,b)=>a.ap-b.ap).map(sp=>`<div class="gs"><b class="${apCls(sp)}"${apTip(sp)}>${esc(sp.n)}</b><span class="chip">AP ${sp.ap}${sp.apl&&sp.apl!==sp.ap?`–${sp.apl}`:""} · DP ${sp.dp}</span><small>${esc(sp.m.slice(0,4).join(", "))}${sp.m.length>4?"…":""} · near ${esc(nearTown(sp.x,sp.z)||"—")}</small></div>`).join("")}</div>
    ${apLegend()}<p class="note">AP shown is the recommended range.</p>
    <div class="acts"><button class="pri" data-grind="${esc(id)}">⚔ Show on map</button></div>`:""}
  ${it.fish&&it.fish.length?`<h3>Fishing spots (${it.fish.length})</h3><p class="note">Where your float lands decides the fish. Nearby: ${esc([...new Set(it.fish.map(p=>nearTown(p[0],p[1])).filter(Boolean))].slice(0,8).join(", "))}</p><div class="acts"><button data-fzone="${esc(id)}">🗺 Fishing zones</button><button class="pri" data-fish="${esc(id)}">🎣 Show on map</button></div>`:""}
  ${it.nodes&&it.nodes.length?nodeAdvice(id,it):""}
  ${ui.length?`<h3>Used in (${ui.length})</h3><div class="slots">${ui.map(u=>`<a href="#${esc(u)}" title="${esc(nm(u))}">${slot(u,44)}</a>`).join("")}</div>`:""}
  ${r&&!two?`<div id="baseOut"></div>`:""}
  ${longD?`<h3>In-game description</h3><p class="note gdesc">${esc(it.d)}</p>`:""}
  </div><div class="colB">
  ${r?`<h3>Calculator</h3><div class="panel cx"><div class="cx1"><label>How many to make<input type="number" id="cQty" min="1" value="${settings.qty}"></label><label class="cxv"><input type="checkbox" id="cVp" ${settings.vp?"checked":""}> Value Pack</label></div>${mktLine(id)}<div class="cx1 cx2">${ltHtml("c","or by weight limit (LT)")}</div><p class="cltout" id="cLtOut" hidden></p>
      <div id="cSum"></div><div id="cExp"></div>
      <div class="acts"><button data-sladd="${esc(id)}">🛒 Add to shopping list</button><button data-share="${esc(id)}">🔗 Share</button><button data-failed="${esc(id)}">This recipe failed</button></div>
      ${two?'</div><div class="panel cx">':""}<h4>What goes in</h4><div id="calcOut"></div><p class="note" id="cNote">${procNote(id)}</p></div>`:""}
  <div id="buffBox" data-id="${esc(id)}" hidden></div>${two?`<div id="baseOut"></div>`:""}
  </div></div>${two?"</div>":""}
  <footer>Data: read from the game client (Dec 24, 2026 patch). Market tax 35%, Value Pack returns 30% of it.</footer>`;
  renderCalc(id);paintBuffs(id);
}
