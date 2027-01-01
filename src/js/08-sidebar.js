/* ================= TABS & SIDEBAR ================= */
/* "My Recipes" holds what you starred (★) on item pages */
const MYR="My Recipes",inTab=(k,t)=>t===MYR?!!DB[k]&&fav.includes(k):!!(DB[k]&&DB[k].tabs&&DB[k].tabs.has(t));
const tabCount=t=>t==="Grind"?(GG?GG.spots.length:0):t==="Boss Timer"?BOSS.length:t===CPN?activeCoupons().length:t===PEV?activeEvents().length:t===MYR?fav.filter(k=>DB[k]).length:LIBTABS.includes(t)?0:TABN[t]||0;
function renderTabs(){setTimeout(renderMCats);const cnt=t=>{const n=tabCount(t);return n?` <small>${n}</small>`:""},btn=t=>`<button data-tab="${esc(t)}" class="${t===tab?"on":""}">${esc(t)}${t===HOME?"":cnt(t)}</button>`,done=new Set();
  const h=TABS.filter(t=>t!==SLT).map(t=>{const g=Object.keys(TGROUP).find(g=>TGROUP[g].includes(t));if(!g)return btn(t);if(done.has(g))return "";done.add(g);const on=TGROUP[g].includes(tab);
    return `<div class="tgrp"><button class="tgb${on?" on":""}" data-tgrp="${esc(g)}" aria-haspopup="true" aria-expanded="false">${esc(g)}</button><div class="tmenu">${TGROUP[g].map(btn).join("")}</div></div>`}).join("");
  $("#cartBtn").classList.toggle("on",tab===SLT);   /* the shopping list opens from the cart in the top bar */
  const T=$("#tabs");if(T.dataset.h===h)return;T.dataset.h=h;T.innerHTML=h;fitTabs()}
/* the menu opens on hover; a click opens it too (touch screens), a second click or picking a tab closes it */
{const T=$("#tabs"),set=(g,o)=>{g.classList.toggle("open",o);g.firstElementChild.setAttribute("aria-expanded",o)};
  T.addEventListener("pointerover",e=>{const g=e.target.closest(".tgrp");if(g&&e.pointerType==="mouse"&&!g.classList.contains("shut"))set(g,true)});
  T.addEventListener("pointerout",e=>{const g=e.target.closest(".tgrp");if(g&&e.pointerType==="mouse"&&!g.contains(e.relatedTarget)){g.classList.remove("shut");set(g,false)}});
  document.addEventListener("pointerover",e=>{if(!e.target.closest||!e.target.closest(".tgrp"))document.querySelectorAll(".tgrp.shut").forEach(g=>g.classList.remove("shut"))});
  T.addEventListener("click",e=>{const g=e.target.closest(".tgrp");if(!g)return;if(e.target.closest("[data-tgrp]")){const mouse=matchMedia("(hover:hover)").matches;if(!mouse||!g.classList.contains("open"))set(g,!g.classList.contains("open"))}
    else{const n=()=>document.querySelector(".tgrp");set(g,false);g.classList.add("shut");setTimeout(()=>{const x=n();if(x&&x!==g)x.classList.add("shut")})}});
  T.addEventListener("focusout",e=>{const g=e.target.closest(".tgrp");if(g&&!g.contains(e.relatedTarget)&&!g.matches(":hover"))set(g,false)});
  T.addEventListener("keydown",e=>{const g=e.target.closest(".tgrp");if(g&&e.key==="Escape"){set(g,false);g.firstElementChild.focus()}});
  document.addEventListener("pointerdown",e=>{if(!e.target.closest(".tgrp"))document.querySelectorAll(".tgrp.open").forEach(g=>set(g,false))})}
/* every tab in one row, all the same width; when they don't fit, the counts go, then long names wrap, then the text gets smaller */
function fitTabs(){const T=$("#tabs");if(!T||!T.offsetWidth)return;T.style.setProperty("--tn",T.children.length);
  // the text + count must fit inside the button's padding (scrollWidth misses text running into the padding)
  const R=document.createRange(),over=()=>[...T.querySelectorAll(":scope>button,.tgb")].some(b=>{R.selectNodeContents(b);const w=R.getBoundingClientRect().width,cs=getComputedStyle(b);return b.scrollWidth>b.clientWidth+1||w>b.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)+.5-(T.classList.contains("nocount")?0:6)});
  T.classList.remove("nocount","wrap","tight");for(const c of ["nocount","wrap","tight"]){if(!over())break;T.classList.add(c)}}
addEventListener("resize",()=>{clearTimeout(fitTabs.t);fitTabs.t=setTimeout(fitTabs,80)});
/* a locally installed game font can arrive after the first fit and is wider: fit again */
try{document.fonts.ready.then(fitTabs);document.fonts.addEventListener("loadingdone",()=>fitTabs())}catch(e){}
try{new ResizeObserver(()=>{clearTimeout(fitTabs.t);fitTabs.t=setTimeout(fitTabs,60)}).observe($("#tabs"))}catch(e){}setTimeout(fitTabs,400);setTimeout(fitTabs,1500);
function passFilters(k){const it=DB[k],lvl=$("#fLvl").value,gr=$("#fGr").value;if(gr!==""&&(it.gr||0)!==+gr)return false;if(lvl&&!(it.r||[]).some(r=>(r.lv||"").startsWith(lvl)))return false;return true}
function rowHTML(k,sub){const it=DB[k];return `<div class="row ${k===location.hash.slice(1)?"on":""}" data-go="${esc(k)}">${slot(k,30)}<span class="nm n${it.gr||0}">${esc(it.n)}</span>${sub?`<span class="sub">${esc(sub)}</span>`:""}</div>`}
const CAT_ORDER={Alchemy:["Elixir","Perfume","Draught","Potion","Oil","Blood","Reagent","Essence","Alchemy Stone","Lightstone","Magic Crystal","Edania Crystal","Crystal","Special"],Cooking:["Meal","Dish","Drink","Ingredient Dish","Feed"],Processing:["Plank & Plywood","Shard & Ingot","Pure Crystal","Gem","Crystal","Coral","Hide & Leather","Feather","Fabric & Thread","Cooking Ingredient","Jerky","Water","Powder"],"Craft House":["Life Skill Tool","Gathering Tool","Fishing Rod","Matchlock"]};
/* the sidebar list is rebuilt only when what it shows changes (tab, search, filters, data, prices);
   opening another item just moves the highlight and refreshes the small Favourites/Recent block */
let LISTK="",LISTV=0;const listDirty=()=>LISTV++;
function renderList(){
  const q=$("#q").value.trim(),L=$("#list");
  /* desktop: no list on the left — tabs open category tiles in the page; the list comes back only for a search */
  document.body.classList.toggle("noside",!q&&!(matchMedia("(max-width:800px)").matches&&!document.body.classList.contains("electron")));
  {const cur=location.hash.slice(1),key=[tab,q,$("#fLvl").value,$("#fGr").value,$("#fMode")&&$("#fMode").value,LISTV].join("|");
  if(key===LISTK&&!q&&tab!=="Grind"&&tab!=="Boss Timer"&&tab!==CPN&&tab!==PEV&&!LIBTABS.includes(tab)){const fr=$("#favRec"),rows=[...L.querySelectorAll(`.row[data-go="${CSS.escape(cur)}"]`)];
    if(!DB[cur]||!inTab(cur,tab)||rows.some(r=>!fr||!fr.contains(r))){if(fr)fr.innerHTML=favRecent(true);L.querySelectorAll(".row.on").forEach(r=>r.classList.remove("on"));L.querySelectorAll(`.row[data-go="${CSS.escape(cur)}"]`).forEach(r=>r.classList.add("on"));return}}
  LISTK=key}
  {const f=$("#asideIn .flt");if(f)f.hidden=!q&&(tab==="Boss Timer"||tab==="Grind"||tab===CPN||tab===PEV||tab===HOME||LIBTABS.includes(tab))}kbIndex=-1;
  if(q){setTimeout(searchView);const res=search(q).filter(x=>passFilters(x[0]));
    const alt=res.length||$("#fMode").value==="uses"?[]:searchNear(q).filter(x=>passFilters(x[0]));
    L.innerHTML=alt.length?`<div class="hint dym">Nothing called “${esc(q)}”. Did you mean <b>${esc(nm(alt[0][0]))}</b>?</div>`+alt.map(([k])=>rowHTML(k,[...DB[k].tabs][0]||"")).join(""):res.length?`<div class="hint">${res.length} result${res.length>1?"s":""} in all tabs · ↑↓ Enter</div>`+res.map(([k,,via])=>rowHTML(k,via?($("#fMode").value==="uses"?"uses "+nm(via):"was "+via):[...DB[k].tabs][0]||"")).join(""):`<div class="empty">Nothing found for “${esc(q)}”.<br>Try fewer letters, or switch to “used as ingredient”.</div>`;return}
  if(tab==="Grind"){L.innerHTML=grindList();return}
  if(tab==="Boss Timer"){L.innerHTML=bossList();return}
  if(tab===HOME){const F=fav.filter(k=>DB[k]),R=recent.filter(k=>DB[k]);L.innerHTML=(F.length?`<div class="hint">★ My recipes</div>`+F.slice(0,15).map(k=>rowHTML(k)).join(""):"")+(R.length?`<div class="hint">Recently opened</div>`+R.slice(0,15).map(k=>rowHTML(k)).join(""):"")||`<div class="hint">Your saved and recently opened items show up here.</div>`;return}
  if(tab===CPN){L.innerHTML=couponList();return}
  if(tab===PEV){L.innerHTML=pevList();return}
  if(LIBTABS.includes(tab)){L.innerHTML="";return}
  if(tab===MYR){const f=fav.filter(k=>DB[k]&&passFilters(k));L.innerHTML=f.length?f.map(k=>rowHTML(k)).join(""):`<div class="hint">Nothing here yet — open an item and tap ☆ to add it.</div>`;return}
  const G=tabGroups(tab),cur=location.hash.slice(1),np=G.filter(x=>x.prod).length;
  const grp=x=>{const key=tab+"|"+x.g;const isOpen=x.ids.includes(cur)||(key in openG?openG[key]:x.prod&&np<=12&&tab!=="Vendors"&&tab!=="Barter");return `<details class="grp" data-g="${esc(key)}" ${isOpen?"open":""}><summary><span>${esc(x.g)}</span><small>${x.ids.length}</small></summary>${!isOpen?"":x.ids.map(k=>rowHTML(k,x.sub(k))).join("")}</details>`};
  const st=L.scrollTop;
  L.innerHTML=favRecent()+(G.length?G.map(grp).join(""):`<div class="hint">No items in this tab yet — it fills up as recipes are added.</div>`);
  L.scrollTop=st;const on=L.querySelector(".row.on");if(on){const a=on.getBoundingClientRect(),b=L.getBoundingClientRect();if(a.top<b.top||a.bottom>b.bottom)on.scrollIntoView({block:"nearest"})}
}
function favRecent(inner){return inner?"":`<div id="favRec"></div>`}


/* ---- the groups of a tab in display order: [{g, ids, sub, prod}] — the sidebar list and the category tiles share them */
let TGC={k:"",v:null};const byNm=(a,b)=>nm(a).localeCompare(nm(b));
function tabGroups(t){const key=[t,$("#fLvl").value,$("#fGr").value,LISTV,Object.keys(DB).length].join("|");if(TGC.k===key)return TGC.v;
  const ids=Object.keys(DB).filter(k=>inTab(k,t)&&passFilters(k));let out;
  if(t==="Vendors"||t==="Barter"){const m={};ids.forEach(k=>{const g=t==="Barter"?barterGroup(DB[k]):vendorType(DB[k]);(m[g]??=[]).push(k)});
    out=Object.keys(m).sort().map(g=>({g,ids:m[g].sort(byNm),sub:k=>DB[k].bp?short(DB[k].bp):"",prod:1}))}
  else{const prods={},mats={},byPt=t==="Processing"||t==="Craft House";
    ids.forEach(k=>{const it=DB[k];const r=(it.r||[]).find(r=>r.sk===t);const g=t==="Fishing"?fishGroup(k):r?(byPt&&r.pt?r.pt:(it.c||"Other")):((["Gathering","Nodes","Fishing"].includes(t)?"":"Materials · ")+(it.c||"Other"));(r?prods:mats)[g]??=[];(r?prods:mats)[g].push(k)});
    const ord=t==="Fishing"?FISH_ORD:CAT_ORDER[t]||[];const sortG=o=>Object.keys(o).sort((a,b)=>{const ia=ord.indexOf(a),ib=ord.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)||a.localeCompare(b)});
    const sub=k=>{const r=(DB[k].r||[]).find(r=>r.sk===t);return r?(r.lv||r.pt||""):""};
    out=[...sortG(prods).map(g=>({g,ids:prods[g].sort(byNm),sub,prod:1})),...sortG(mats).map(g=>({g,ids:mats[g].sort(byNm),sub,prod:0}))]}
  TGC={k:key,v:out};return out}
const catHref=(t,g)=>"#cat/"+encodeURIComponent(t)+"/"+encodeURIComponent(g);
const catName=g=>g.replace(/^Materials · /,"");
/* a tab's page, the same for every tab: one row of 6 cards with 9 lines each. The biggest categories get a card with their most
   used items; the small ones go into the last card, "More" */
const CARDS=6,LINES=9,MORE="More";
const bigFirst=L=>[...L].sort((a,b)=>b.ids.length-a.ids.length||b.g.localeCompare(a.g));
const moreCats=t=>{const G=tabGroups(t);return G.length>CARDS?bigFirst(G).slice(CARDS-1):[]};
const topItems=ids=>[...ids].sort((a,b)=>usedIn(b).length-usedIn(a).length||(DB[b].gr||0)-(DB[a].gr||0)||byNm(a,b));
function catTiles(t){const G=tabGroups(t);if(!G.length)return `<p class="note">No items here with these filters.</p>`;
  const rest=moreCats(t),own=G.length>CARDS?bigFirst(G).slice(0,CARDS-1):t==="Fishing"?G:bigFirst(G);
  const row=(href,k,name,sub,cls)=>`<a class="crow" href="${href}">${slot(k,34)}<span><b class="${cls||""}">${esc(name)}</b>${sub&&name.length<=24?`<small>${esc(sub)}</small>`:""}</span></a>`; /* a long name takes both lines */
  const item=(k,sub)=>row("#"+esc(k),k,nm(k),sub,"n"+(DB[k].gr||0));
  const card=(href,name,n,rows)=>`<section class="cpanel"><h3><a href="${href}">${esc(name)}</a><a class="hall" href="${href}">${n>LINES?"See all "+n:n}</a></h3>${rows.join("")}</section>`;
  const H=own.map(x=>card(catHref(t,x.g),catName(x.g),x.ids.length,topItems(x.ids).slice(0,LINES).map(k=>{const s=x.sub(k);return item(k,s===x.g?"":s)})));
  if(rest.length){const n=rest.reduce((a,x)=>a+x.ids.length,0),of=k=>rest.find(x=>x.ids.includes(k));
    H.push(card(catHref(t,MORE),MORE,n,rest.length>=LINES?rest.slice(0,LINES).map(x=>row(catHref(t,x.g),x.ids[0],catName(x.g),`${x.ids.length} item${x.ids.length===1?"":"s"}`))
      :topItems(rest.flatMap(x=>x.ids)).slice(0,LINES).map(k=>item(k,catName(of(k).g)))))}
  return `<div class="cpanels">${H.join("")}</div>`}
/* Fishing: fresh and dried fish by grade (dried fish are all white in the game: they count as the fish they come from), rods, gear */
let FGR=null;function fishGroup(k){const x=DB[k];if(/Fishing Rod$/.test(x.n))return "Fishing Rod";if(!/^(Fish|Seafood)$/.test(x.c||""))return "Fishing Gear";
  if(!FGR||FGR.n!==Object.keys(DB).length){FGR={n:Object.keys(DB).length,m:{}};for(const q in DB)if(DB[q].c==="Fish"||DB[q].c==="Seafood")FGR.m[DB[q].n]=DB[q].gr||0}
  const m=/^Dried (.+)$/.exec(x.n),g=m&&FGR.m[m[1]]!=null?FGR.m[m[1]]:x.gr||0;return `${x.c}: ${g>=3?"High":"Low"} Grade`}
const FISH_ORD=["Fish: Low Grade","Fish: High Grade","Seafood: Low Grade","Seafood: High Grade","Fishing Rod","Fishing Gear"];
/* the filters, mirrored into the page (the real ones live in the hidden sidebar) */
function filterBar(extra=""){const o=id=>$("#"+id).innerHTML;
  /* levels only where recipes have one (Cooking, Alchemy…), or while that filter is on */
  const lv=$("#fLvl").value||Object.keys(DB).some(k=>inTab(k,tab)&&(DB[k].r||[]).some(r=>r.sk===tab&&r.lv));
  return `<div class="cflt">${lv?`<select data-fs="fLvl" aria-label="Level">${o("fLvl")}</select>`:""}<select data-fs="fGr" aria-label="Grade">${o("fGr")}</select>${extra}</div>`}
function syncFilterBar(){document.querySelectorAll("#view [data-fs]").forEach(el=>{const src=$("#"+el.dataset.fs);if(el.type==="checkbox")el.checked=src.checked;else el.value=src.value})}
document.addEventListener("change",e=>{const el=e.target.closest("#view [data-fs]");if(!el)return;const src=$("#"+el.dataset.fs);
  if(el.type==="checkbox")src.checked=el.checked;else src.value=el.value;src.dispatchEvent(new Event("change"));render()});
/* one category: every item as a card. "More": all the small categories, with their items when there are few */
function renderCat(t,g){const v=$("#view"),x=tabGroups(t).find(y=>y.g===g);
  if(!x&&g===MORE){const R=moreCats(t),n=c=>`${c} item${c===1?"":"s"}`;
    const cd=(y,k)=>{const q=y.sub(k);return `<a href="#${esc(k)}" title="${esc(nm(k))}" class="card">${slot(k,48)}<span class="n${DB[k].gr||0}">${esc(nm(k))}</span>${q?`<small>${esc(q)}</small>`:""}</a>`};
    v.innerHTML=`<div class="home"><nav class="crumb"><a href="#">${esc(t)}</a> › <span>${MORE}</span></nav><h2>${MORE}</h2>${filterBar()}
    ${!R.length?`<p class="note">Nothing here with these filters.</p>`:R.length>=LINES?`<div class="ctiles">${R.map(y=>`<a class="ctile" href="${catHref(t,y.g)}"><span class="cti">${y.ids.slice(0,3).map(k=>slot(k,34)).join("")}</span><b>${esc(catName(y.g))}</b><small>${n(y.ids.length)}</small></a>`).join("")}</div>`
      :R.map(y=>`<h3>${esc(catName(y.g))}</h3><div class="slots big cgrid">${y.ids.map(k=>cd(y,k)).join("")}</div>`).join("")}</div>`;syncFilterBar();return}
  v.innerHTML=`<div class="home"><nav class="crumb"><a href="#">${esc(t)}</a> › <span>${esc(catName(g))}</span></nav><h2>${esc(catName(g))}</h2>${filterBar()}
    ${x&&x.ids.length?`<div class="slots big cgrid">${x.ids.map(k=>{const s=x.sub(k);return `<a href="#${esc(k)}" title="${esc(nm(k))}" class="card">${slot(k,48)}<span class="n${DB[k].gr||0}">${esc(nm(k))}</span>${s?`<small>${esc(s)}</small>`:""}</a>`}).join("")}</div>`:`<p class="note">Nothing here with these filters.</p>`}</div>`;
  syncFilterBar()}
/* item pages: where it sits (tab › category) at the top */
function crumbHTML(id){if(!inTab(id,tab))return "";const x=tabGroups(tab).find(y=>y.ids.includes(id));
  return `<nav class="crumb"><a href="#">${esc(tab)}</a>${x?` › <a href="${catHref(tab,x.g)}">${esc(catName(x.g))}</a>`:""}</nav>`}
