/* ================= ITEM PANEL ================= */
const GRN=["White","Green","Blue","Yellow","Red"];
function renderItem(id){const it=DB[id],v=$("#view");
  if(!it&&tab==="Grind"){renderGrind(null);return}
  if(!it&&tab==="Boss Timer"){renderBosses(null);return}
  if(!it&&tab===CPN){renderCoupons(null);return}
  if(!it&&tab===PEV){renderPev(null);return}
  if(!it){const ids=Object.keys(DB).filter(k=>inTab(k,tab));const withR=ids.filter(k=>(DB[k].r||[]).some(r=>r.sk===tab));
    const byGr=[0,1,2,3,4].map(g=>ids.filter(k=>(DB[k].gr||0)===g).length);
    /* popular = most viewed pages of this tab on the site (last 30 days), else a few picks */
    const pick=[...(POP||[]),"perfume-of-courage","elixir-of-edania","strong-elixir-of-edania","perfume-of-envy","great-ocean-oil","trace-of-nature","beer","balacs-lunchbox"].filter((k,i,a)=>DB[k]&&inTab(k,tab)&&a.indexOf(k)===i).slice(0,12);loadPop();
    const sec=(t,list)=>list.length?`<h3>${t}</h3><div class="slots big">${list.map(k=>`<a href="#${esc(k)}" title="${esc(nm(k))}" class="card">${slot(k,48)}<span class="n${DB[k].gr||0}">${esc(nm(k))}</span></a>`).join("")}</div>`:"";
    v.innerHTML=`<div class="home"><h2>${esc(tab)}</h2><p class="note">Pick an item on the left, or search any name (old names work too). Press <kbd>/</kbd> to search.</p>${tab==="Fishing"?`<div class="acts"><button class="pri" data-fzone="">🗺 Open the fishing zones map</button></div>`:""}
    <div class="sum"><div><small>Items in this tab</small><b>${fmt(ids.length)}</b></div><div><small>Craftable here</small><b>${fmt(withR.length)}</b></div>${byGr.map((n,g)=>n?`<div><small>${GRN[g]} grade</small><b class="n${g}">${fmt(n)}</b></div>`:"").join("")}</div>
    ${tab===MYR?sec("★ My recipes",fav.filter(k=>DB[k])):""}${sec("Recently viewed",recent.filter(k=>DB[k]&&inTab(k,tab)).slice(0,12))}${sec("Popular",pick)}</div>`;return}
  recent=[id,...recent.filter(x=>x!==id)].slice(0,80);LS.set("bdoct-recent",recent);
  const rs=it.r||[],ri=Math.min(rsel[id]||0,Math.max(rs.length-1,0)),r=rs[ri],ui=usedIn(id).sort((a,b)=>nm(a).localeCompare(nm(b)));
  const mat=x=>{let [c,q,alts]=x;const G=x.grp&&window.GMEM&&GMEM[x.grp];const auto=G&&!GROUP_PICK[x.grp];if(auto){COST={};c=pickAlt(x,new Set())}return `<div class="mat" data-go="${esc(c)}">${slot(c,44,q)}<span class="t"><span class="n${(DB[c]||{}).gr||0}">${x.en?`+${x.en} `:""}${esc(nm(c))}</span><small>${G?`${esc(G.label)} · ${auto?"cheapest":"your pick"}`:DB[c]&&DB[c].r?"craftable":"base material"}</small>${G?"":alts&&alts.length?`<span class="alt">or ${alts.slice(0,8).map(a=>`<a href="#${esc(a)}">${esc(nm(a))}</a>`).join(", ")}${alts.length>8?` and ${alts.length-8} more`:""}</span>`:""}</span>${G?`<button class="swap" data-swap="${esc(x.grp)}" title="Swap for another ${esc(G.label.replace(/^any /,""))}" aria-label="Swap ingredient">⇄</button>`:""}</div>`};
  const rlab0=x=>(x.self?"Upgrade · ":"")+(x.pt||x.sk)+(x.o>1?" ×"+x.o:"");
  /* recipes with the same name get the ingredient that sets them apart */
  const rlab=x=>{const l=rlab0(x),twins=rs.filter(y=>y!==x&&rlab0(y)===l);if(!twins.length)return l;const u=x.i.find(m=>twins.every(y=>!y.i.some(n=>n[0]===m[0])));return l+" · "+(u?nm(u[0]):"#"+(rs.indexOf(x)+1))};
  const tabsR=rs.length>6?`<div class="rtabs"><select id="rSel" aria-label="Recipe">${rs.map((x,i)=>`<option value="${i}" ${i===ri?"selected":""}>${i+1}. ${esc(rlab(x))} — ${esc(x.i.map(m=>nm(m[0])).join(", ").slice(0,70))}</option>`).join("")}</select> <small class="note">${rs.length} recipes</small></div>`:rs.length>1?`<div class="rtabs">${rs.map((x,i)=>`<button data-rsel="${i}" class="${i===ri?"on":""}">${esc(rlab(x))}</button>`).join("")}</div>`:"";
  const isFav=fav.includes(id);
  v.innerHTML=`<div class="tip">${slot(id,64)}<div><h2 class="n${it.gr||0}">${esc(it.n)}</h2>
   <div class="meta"><span class="chip">${esc(it.c||"Other")}</span><span class="chip">${GRN[it.gr||0]} grade</span>${skillChip(r)}${r&&r.exp?`<span class="chip">${fmt(r.exp)} EXP</span>`:""}${it.ed?`<span class="chip ed">Edania</span>`:""}${(it.a||[]).slice(0,4).map(a=>`<span class="chip">aka ${esc(a)}</span>`).join("")}${it.gid?`<a class="chip" href="https://bdocodex.com/us/item/${it.gid}/" target="_blank" rel="noopener">BDOCodex #${it.gid} ↗</a>`:""}${mkt(id)?`<span class="chip mkt" title="Central Market EU · ${fmt(mkt(id)[2])} sold in total">Market EU ${fmt(mkt(id)[0])} · stock ${fmt(mkt(id)[1])}</span>`:""}<span class="chip ${it.gm||it.s==="v"?"v":"u"}">${it.gm?"from game files":it.s==="v"?"verified":"unverified"}</span></div>
   ${it.fx?`<p class="fx">${esc(it.fx)}</p>`:it.d?`<p class="fx">${esc(it.d.replace(/<PA[^>]*>/g,""))}</p>`:needText(it)}${it.note?`<p class="note">ⓘ ${esc(it.note)}</p>`:""}</div>
   <button class="star ${isFav?"on":""}" id="favBtn" aria-label="${isFav?"Remove from":"Add to"} My recipes" title="${isFav?"In My recipes — tap to remove":"Add to My recipes (top of the list, on every device you log in on)"}">${isFav?"★":"☆"}</button></div>
  <div class="cols"><div class="colA">
  ${r?`<h3>Acquisition</h3>${tabsR}<p class="note">${esc(r.t)}${r.lv?" · "+esc(r.lv):""} · ${r.sk==="Exchange"?`gives ${esc(r.o||1)} per exchange`:r.fx?`always makes ${esc(r.o)} per craft`:`makes ${esc(r.o||1)} per craft (base, before mastery)`}</p><div class="mats" style="margin-top:8px">${r.i.map(mat).join("")}</div>
     ${r.by&&r.by.length?`<p class="note">Possible byproduct: ${r.by.map(b=>`<a href="#${esc(b)}" style="color:var(--acc)">${esc(nm(b))}</a>`).join(", ")}</p>`:""}`:""}
  ${(it.ob||[]).length?`<h3>How to obtain</h3><ul class="plain">${it.ob.map((o,i)=>`<li>${esc(o)}${QPIN[id]&&QPIN[id][o]?` <button class="qpin" data-qpin="${i}" title="Show ${esc(QPIN[id][o][2])} on the map">📍 Map</button>`:""}</li>`).join("")}</ul>${it.rule?`<p class="note">General rule for this material type — not checked item by item yet.</p>`:""}${vendorsHtml(it)}${gatherHtml(it)}`:(!r?`<h3>How to obtain</h3><p class="note">The game files don't say how to get this item.</p>`:"")}
  ${it.byOf&&it.byOf.length?`<h3>Byproduct</h3><p class="note">Can come out as a rare byproduct when making: ${it.byOf.slice(0,12).map(b=>`<a href="#${esc(b)}" style="color:var(--acc)">${esc(nm(b))}</a>`).join(", ")}</p>`:""}
  ${!(it.fish&&it.fish.length)&&inTab(id,"Fishing")?`<h3>Where to fish</h3><div class="acts"><button class="pri" data-fzone="${esc(id)}">🗺 Fishing zones</button></div>`:""}
  ${barterHtml(it)}
  ${ozHtml(it)}
  ${it.gg&&it.gg.length?`<h3>Drop rates while grinding (${it.gg.length})</h3>${grindSet()}
    <div class="tscroll"><table class="gtab"><thead><tr><th>Grindspot</th><th>Per kill</th><th>Per hour</th><th>1 every</th></tr></thead><tbody>${[...it.gg].sort((a,b)=>b[1]/b[0].trash-a[1]/a[0].trash).map(([sp,rate])=>{const r=gRate(sp,rate,false);return `<tr><td><a href="#grind-${sp.id}" class="${apCls(gBs(sp))}"${apTip(gBs(sp))}>${esc(sp.n)}</a> <small class="note">${esc(sp.r)}</small></td><td>${pct(gChance(sp,rate))}</td><td>${num(r)}</td><td>${every(r)}</td></tr>`}).join("")}</tbody></table></div>
    <p class="note">Community averages from garmoth.com Grind Tracker sessions, scaled to your drop rate.</p>`:""}
  ${it.grind&&it.grind.length?`<h3>Grindspots (${it.grind.length})</h3>
    <div class="gspots">${[...it.grind].sort((a,b)=>a.ap-b.ap).map(sp=>`<div class="gs"><b class="${apCls(sp)}"${apTip(sp)}>${esc(sp.n)}</b><span class="chip">AP ${sp.ap}${sp.apl&&sp.apl!==sp.ap?`–${sp.apl}`:""} · DP ${sp.dp}</span><small>${esc(sp.m.slice(0,4).join(", "))}${sp.m.length>4?"…":""} · near ${esc(nearTown(sp.x,sp.z)||"—")}</small></div>`).join("")}</div>
    ${apLegend()}<p class="note">AP shown is the recommended range. Grindspots and drops: bdolytics.</p>
    <div class="acts"><button class="pri" data-grind="${esc(id)}">⚔ Show on map</button></div>`:""}
  ${it.fish&&it.fish.length?`<h3>Fishing spots (${it.fish.length})</h3><p class="note">Where your float lands decides the fish. Nearby: ${esc([...new Set(it.fish.map(p=>nearTown(p[0],p[1])).filter(Boolean))].slice(0,8).join(", "))}</p><div class="acts"><button data-fzone="${esc(id)}">🗺 Fishing zones</button><button class="pri" data-fish="${esc(id)}">🎣 Show on map</button></div>`:""}
  ${it.nodes&&it.nodes.length?nodeAdvice(id,it):""}
  ${ui.length?`<h3>Used in (${ui.length})</h3><div class="slots">${ui.map(u=>`<a href="#${esc(u)}" title="${esc(nm(u))}">${slot(u,44)}</a>`).join("")}</div>`:""}
  ${r?`<div id="baseOut"></div>`:""}
  </div><div class="colB">
  ${r?`<h3>Calculator</h3><div class="panel"><div class="prow">
      <label>How many to make<input type="number" id="cQty" min="1" value="${settings.qty}"></label>

      <label style="flex-direction:row;align-items:center;gap:6px;min-height:36px"><input type="checkbox" id="cVp" ${settings.vp?"checked":""}> Value Pack</label></div>
      <p class="note" id="cNote">${procNote(id)}</p><div id="cExp"></div>
      <div id="calcOut"></div></div>`:""}
  </div></div>
  <footer>Fishing spots: waypoints by flockenberger (bdo-fish-waypoints); fishing zones: bdolytics and BDOCodex; grindspots: bdolytics; grind drop rates: garmoth.com Grind Tracker. Data: read from the game client (NA, 28 Nov 2026) with bdo-data-extractor by iDevelopThings; levels, EXP and effects from BDOCodex, GrumpyG, Incendar, Garmoth, BDO Foundry and official patch notes. Market tax 35%, Value Pack returns 30% of it.</footer>`;
  renderCalc(id);
}
