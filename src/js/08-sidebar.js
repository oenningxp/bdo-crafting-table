/* ================= TABS & SIDEBAR ================= */
/* "My Recipes" holds what you starred (★) on item pages */
const MYR="My Recipes",inTab=(k,t)=>t===MYR?!!DB[k]&&fav.includes(k):!!(DB[k]&&DB[k].tabs&&DB[k].tabs.has(t));
const tabCount=t=>t==="Grind"?(GG?GG.spots.length:0):t==="Boss Timer"?BOSS.length:t===CPN?activeCoupons().length:t===PEV?activeEvents().length:t===MYR?fav.filter(k=>DB[k]).length:TABN[t]||0;
function renderTabs(){setTimeout(renderMCats);$("#tabs").innerHTML=TABS.map(t=>{const n=tabCount(t);return `<button data-tab="${esc(t)}" class="${t===tab?"on":""}">${esc(t)} <small>${n}</small></button>`}).join("");fitTabs()}
/* every tab the same width: as many per row as the widest one allows, rows balanced (8+7, not 13+2) */
function fitTabs(){const T=$("#tabs");if(!T||!T.offsetWidth)return;const B=[...T.children];if(!B.length)return;
  T.classList.add("meas");const w=Math.max(...B.map(b=>b.getBoundingClientRect().width))+1;T.classList.remove("meas");
  const per=Math.max(1,Math.floor(T.clientWidth/w)),rows=Math.ceil(B.length/per),cols=Math.ceil(B.length/rows);T.style.setProperty("--tw",(100/cols)+"%")}
addEventListener("resize",()=>{clearTimeout(fitTabs.t);fitTabs.t=setTimeout(fitTabs,80)});
function passFilters(k){const it=DB[k],lvl=$("#fLvl").value,gr=$("#fGr").value;if($("#fEd").checked&&!it.ed)return false;if(gr!==""&&(it.gr||0)!==+gr)return false;if(lvl&&!(it.r||[]).some(r=>(r.lv||"").startsWith(lvl)))return false;return true}
function rowHTML(k,sub){const it=DB[k];return `<div class="row ${k===location.hash.slice(1)?"on":""}" data-go="${esc(k)}">${slot(k,30)}<span class="nm n${it.gr||0}">${esc(it.n)}</span>${sub?`<span class="sub">${esc(sub)}</span>`:""}</div>`}
const CAT_ORDER={Alchemy:["Elixir","Perfume","Draught","Potion","Oil","Blood","Reagent","Essence","Alchemy Stone","Lightstone","Magic Crystal","Edania Crystal","Crystal","Special"],Cooking:["Meal","Dish","Drink","Ingredient Dish","Feed"],Processing:["Plank & Plywood","Shard & Ingot","Pure Crystal","Gem","Crystal","Coral","Hide & Leather","Feather","Fabric & Thread","Cooking Ingredient","Jerky","Water","Powder"],"Craft House":["Life Skill Tool","Gathering Tool","Fishing Rod","Matchlock"]};
/* the sidebar list is rebuilt only when what it shows changes (tab, search, filters, data, prices);
   opening another item just moves the highlight and refreshes the small Favourites/Recent block */
let LISTK="",LISTV=0;const listDirty=()=>LISTV++;
function renderList(){
  const q=$("#q").value.trim(),L=$("#list");
  /* Coupons and Patch & Events use the whole width: no list on the left (it comes back for a search) */
  document.body.classList.toggle("noside",!q&&(tab===CPN||tab===PEV));
  {const cur=location.hash.slice(1),key=[tab,q,$("#fLvl").value,$("#fGr").value,$("#fEd").checked,$("#fMode")&&$("#fMode").value,LISTV].join("|");
  if(key===LISTK&&!q&&tab!=="Grind"&&tab!=="Boss Timer"&&tab!==CPN&&tab!==PEV){const fr=$("#favRec"),rows=[...L.querySelectorAll(`.row[data-go="${CSS.escape(cur)}"]`)];
    if(!DB[cur]||!inTab(cur,tab)||rows.some(r=>!fr||!fr.contains(r))){if(fr)fr.innerHTML=favRecent(true);L.querySelectorAll(".row.on").forEach(r=>r.classList.remove("on"));L.querySelectorAll(`.row[data-go="${CSS.escape(cur)}"]`).forEach(r=>r.classList.add("on"));return}}
  LISTK=key}
  {const f=$("#asideIn .flt");if(f)f.hidden=!q&&(tab==="Boss Timer"||tab==="Grind"||tab===CPN||tab===PEV)}kbIndex=-1;
  if(q){setTimeout(searchView);const res=search(q).filter(x=>passFilters(x[0]));
    L.innerHTML=res.length?`<div class="hint">${res.length} result${res.length>1?"s":""} in all tabs · ↑↓ Enter</div>`+res.map(([k,,via])=>rowHTML(k,via?($("#fMode").value==="uses"?"uses "+nm(via):"was "+via):[...DB[k].tabs][0]||"")).join(""):`<div class="empty">Nothing found for “${esc(q)}”.<br>Try fewer letters, or switch to “used as ingredient”.</div>`;return}
  if(tab==="Grind"){L.innerHTML=grindList();return}
  if(tab==="Boss Timer"){L.innerHTML=bossList();return}
  if(tab===CPN){L.innerHTML=couponList();return}
  if(tab===PEV){L.innerHTML=pevList();return}
  if(tab===MYR){const f=fav.filter(k=>DB[k]&&passFilters(k));L.innerHTML=f.length?f.map(k=>rowHTML(k)).join(""):`<div class="hint">Nothing here yet — open an item and tap ☆ to add it.</div>`;return}
  const ids=Object.keys(DB).filter(k=>inTab(k,tab)&&passFilters(k));
  const prods={},mats={};
  const byPt=tab==="Processing"||tab==="Craft House";
  if(tab==="Vendors"||tab==="Barter"){ids.forEach(k=>{const g=tab==="Barter"?barterGroup(DB[k]):vendorType(DB[k]);(mats[g]??=[]).push(k)});const st=L.scrollTop;const cur=location.hash.slice(1);
    L.innerHTML=favRecent()+Object.keys(mats).sort().map(g=>{const key=tab+"|"+g;const isOpen=mats[g].includes(cur)||(key in openG?openG[key]:false);return `<details class="grp" data-g="${esc(key)}" ${isOpen?"open":""}><summary><span>${esc(g)}</span><small>${mats[g].length}</small></summary>${!isOpen?"":mats[g].sort((a,b)=>nm(a).localeCompare(nm(b))).map(k=>rowHTML(k,DB[k].bp?short(DB[k].bp):"")).join("")}</details>`}).join("");L.scrollTop=st;return}
  ids.forEach(k=>{const it=DB[k];const r=(it.r||[]).find(r=>r.sk===tab);const isProd=!!r;const g=isProd?(byPt&&r.pt?r.pt:(it.c||"Other")):((["Gathering","Nodes","Fishing"].includes(tab)?"":"Materials · ")+(it.c||"Other"));(isProd?prods:mats)[g]??=[];(isProd?prods:mats)[g].push(k)});
  const ord=CAT_ORDER[tab]||[];const sortG=o=>Object.keys(o).sort((a,b)=>{const ia=ord.indexOf(a),ib=ord.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)||a.localeCompare(b)});
  const cur=location.hash.slice(1);
  const grp=(o,open)=>!Object.keys(o).length?"":sortG(o).map(g=>{const key=tab+"|"+g;const isOpen=o[g].includes(cur)||(key in openG?openG[key]:open&&Object.keys(o).length<=12);return `<details class="grp" data-g="${esc(key)}" ${isOpen?"open":""}><summary><span>${esc(g)}</span><small>${o[g].length}</small></summary>${!isOpen?"":o[g].sort((a,b)=>nm(a).localeCompare(nm(b))).map(k=>{const r=(DB[k].r||[]).find(r=>r.sk===tab);return rowHTML(k,r?(r.lv||r.pt||""):"")}).join("")}</details>`}).join("");
  const st=L.scrollTop;
  L.innerHTML=favRecent()+(ids.length?grp(prods,true)+grp(mats,false):`<div class="hint">No items in this tab yet — it fills up as recipes are added.</div>`);
  L.scrollTop=st;const on=L.querySelector(".row.on");if(on){const a=on.getBoundingClientRect(),b=L.getBoundingClientRect();if(a.top<b.top||a.bottom>b.bottom)on.scrollIntoView({block:"nearest"})}
}
function favRecent(inner){const f=[],r=recent.filter(k=>DB[k]&&inTab(k,tab)).slice(0,6); /* ★ items have their own tab now */
  const h=(f.length?`<details class="grp" data-g="fav" ${openG.fav===false?"":"open"}><summary><span>★ My recipes</span><small>${f.length}</small></summary>${f.map(k=>rowHTML(k)).join("")}</details>`:"")+(r.length?`<details class="grp" data-g="recent" ${openG.recent?"open":""}><summary><span>Recently viewed</span><small>${r.length}</small></summary>${r.map(k=>rowHTML(k)).join("")}</details>`:"");return inner?h:`<div id="favRec">${h}</div>`}

