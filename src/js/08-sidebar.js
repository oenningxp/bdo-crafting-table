/* ================= TABS & SIDEBAR ================= */
/* "My Recipes" holds what you starred (★) on item pages */
const MYR="My Recipes",inTab=(k,t)=>t===MYR?!!DB[k]&&fav.includes(k):!!(DB[k]&&DB[k].tabs&&DB[k].tabs.has(t));
const tabCount=t=>t==="Grind"?(GG?GG.spots.length:0):t==="Boss Timer"?BOSS.length:t===CPN?activeCoupons().length:t===PEV?activeEvents().length:t===MYR?fav.filter(k=>DB[k]).length:TABN[t]||0;
function renderTabs(){setTimeout(renderMCats);$("#tabs").innerHTML=TABS.map(t=>{const n=tabCount(t);return `<button data-tab="${esc(t)}" class="${t===tab?"on":""}">${esc(t)}${t===HOME?"":` <small>${n}</small>`}</button>`}).join("");fitTabs()}
/* every tab in one row, all the same width; when they don't fit, the counts go, then long names wrap, then the text gets smaller */
function fitTabs(){const T=$("#tabs");if(!T||!T.offsetWidth)return;T.style.setProperty("--tn",T.children.length);
  // the text + count must fit inside the button's padding (scrollWidth misses text running into the padding)
  const R=document.createRange(),over=()=>[...T.children].some(b=>{R.selectNodeContents(b);const w=R.getBoundingClientRect().width,cs=getComputedStyle(b);return b.scrollWidth>b.clientWidth+1||w>b.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)+.5-(T.classList.contains("nocount")?0:6)});
  T.classList.remove("nocount","wrap","tight");for(const c of ["nocount","wrap","tight"]){if(!over())break;T.classList.add(c)}}
addEventListener("resize",()=>{clearTimeout(fitTabs.t);fitTabs.t=setTimeout(fitTabs,80)});
/* a locally installed game font can arrive after the first fit and is wider: fit again */
try{document.fonts.ready.then(fitTabs);document.fonts.addEventListener("loadingdone",()=>fitTabs())}catch(e){}
try{new ResizeObserver(()=>{clearTimeout(fitTabs.t);fitTabs.t=setTimeout(fitTabs,60)}).observe($("#tabs"))}catch(e){}setTimeout(fitTabs,400);setTimeout(fitTabs,1500);
function passFilters(k){const it=DB[k],lvl=$("#fLvl").value,gr=$("#fGr").value;if($("#fEd").checked&&!it.ed)return false;if(gr!==""&&(it.gr||0)!==+gr)return false;if(lvl&&!(it.r||[]).some(r=>(r.lv||"").startsWith(lvl)))return false;return true}
function rowHTML(k,sub){const it=DB[k];return `<div class="row ${k===location.hash.slice(1)?"on":""}" data-go="${esc(k)}">${slot(k,30)}<span class="nm n${it.gr||0}">${esc(it.n)}</span>${sub?`<span class="sub">${esc(sub)}</span>`:""}</div>`}
const CAT_ORDER={Alchemy:["Elixir","Perfume","Draught","Potion","Oil","Blood","Reagent","Essence","Alchemy Stone","Lightstone","Magic Crystal","Edania Crystal","Crystal","Special"],Cooking:["Meal","Dish","Drink","Ingredient Dish","Feed"],Processing:["Plank & Plywood","Shard & Ingot","Pure Crystal","Gem","Crystal","Coral","Hide & Leather","Feather","Fabric & Thread","Cooking Ingredient","Jerky","Water","Powder"],"Craft House":["Life Skill Tool","Gathering Tool","Fishing Rod","Matchlock"]};
/* the sidebar list is rebuilt only when what it shows changes (tab, search, filters, data, prices);
   opening another item just moves the highlight and refreshes the small Favourites/Recent block */
let LISTK="",LISTV=0;const listDirty=()=>LISTV++;
function renderList(){
  const q=$("#q").value.trim(),L=$("#list");
  /* desktop: no list on the left — tabs open category tiles in the page; the list comes back only for a search */
  document.body.classList.toggle("noside",!q&&!(matchMedia("(max-width:800px)").matches&&!document.body.classList.contains("electron")));
  {const cur=location.hash.slice(1),key=[tab,q,$("#fLvl").value,$("#fGr").value,$("#fEd").checked,$("#fMode")&&$("#fMode").value,LISTV].join("|");
  if(key===LISTK&&!q&&tab!=="Grind"&&tab!=="Boss Timer"&&tab!==CPN&&tab!==PEV){const fr=$("#favRec"),rows=[...L.querySelectorAll(`.row[data-go="${CSS.escape(cur)}"]`)];
    if(!DB[cur]||!inTab(cur,tab)||rows.some(r=>!fr||!fr.contains(r))){if(fr)fr.innerHTML=favRecent(true);L.querySelectorAll(".row.on").forEach(r=>r.classList.remove("on"));L.querySelectorAll(`.row[data-go="${CSS.escape(cur)}"]`).forEach(r=>r.classList.add("on"));return}}
  LISTK=key}
  {const f=$("#asideIn .flt");if(f)f.hidden=!q&&(tab==="Boss Timer"||tab==="Grind"||tab===CPN||tab===PEV||tab===HOME)}kbIndex=-1;
  if(q){setTimeout(searchView);const res=search(q).filter(x=>passFilters(x[0]));
    L.innerHTML=res.length?`<div class="hint">${res.length} result${res.length>1?"s":""} in all tabs · ↑↓ Enter</div>`+res.map(([k,,via])=>rowHTML(k,via?($("#fMode").value==="uses"?"uses "+nm(via):"was "+via):[...DB[k].tabs][0]||"")).join(""):`<div class="empty">Nothing found for “${esc(q)}”.<br>Try fewer letters, or switch to “used as ingredient”.</div>`;return}
  if(tab==="Grind"){L.innerHTML=grindList();return}
  if(tab==="Boss Timer"){L.innerHTML=bossList();return}
  if(tab===HOME){const F=fav.filter(k=>DB[k]),R=recent.filter(k=>DB[k]);L.innerHTML=(F.length?`<div class="hint">★ My recipes</div>`+F.slice(0,15).map(k=>rowHTML(k)).join(""):"")+(R.length?`<div class="hint">Recently opened</div>`+R.slice(0,15).map(k=>rowHTML(k)).join(""):"")||`<div class="hint">Your saved and recently opened items show up here.</div>`;return}
  if(tab===CPN){L.innerHTML=couponList();return}
  if(tab===PEV){L.innerHTML=pevList();return}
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
function tabGroups(t){const key=[t,$("#fLvl").value,$("#fGr").value,$("#fEd").checked,LISTV,Object.keys(DB).length].join("|");if(TGC.k===key)return TGC.v;
  const ids=Object.keys(DB).filter(k=>inTab(k,t)&&passFilters(k));let out;
  if(t==="Vendors"||t==="Barter"){const m={};ids.forEach(k=>{const g=t==="Barter"?barterGroup(DB[k]):vendorType(DB[k]);(m[g]??=[]).push(k)});
    out=Object.keys(m).sort().map(g=>({g,ids:m[g].sort(byNm),sub:k=>DB[k].bp?short(DB[k].bp):"",prod:1}))}
  else{const prods={},mats={},byPt=t==="Processing"||t==="Craft House";
    ids.forEach(k=>{const it=DB[k];const r=(it.r||[]).find(r=>r.sk===t);const g=r?(byPt&&r.pt?r.pt:(it.c||"Other")):((["Gathering","Nodes","Fishing"].includes(t)?"":"Materials · ")+(it.c||"Other"));(r?prods:mats)[g]??=[];(r?prods:mats)[g].push(k)});
    const ord=CAT_ORDER[t]||[];const sortG=o=>Object.keys(o).sort((a,b)=>{const ia=ord.indexOf(a),ib=ord.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)||a.localeCompare(b)});
    const sub=k=>{const r=(DB[k].r||[]).find(r=>r.sk===t);return r?(r.lv||r.pt||""):""};
    out=[...sortG(prods).map(g=>({g,ids:prods[g].sort(byNm),sub,prod:1})),...sortG(mats).map(g=>({g,ids:mats[g].sort(byNm),sub,prod:0}))]}
  TGC={k:key,v:out};return out}
const catHref=(t,g)=>"#cat/"+encodeURIComponent(t)+"/"+encodeURIComponent(g);
const catName=g=>g.replace(/^Materials · /,"");
/* category tiles on a tab's page: a few icons, the name and how many items */
function catTiles(t){const G=tabGroups(t);if(!G.length)return `<p class="note">No items here with these filters.</p>`;
  const tile=x=>`<a class="ctile" href="${catHref(t,x.g)}"><span class="cti">${x.ids.slice(0,3).map(k=>slot(k,34)).join("")}</span><b>${esc(catName(x.g))}</b><small>${x.ids.length} item${x.ids.length===1?"":"s"}</small></a>`;
  const A=G.filter(x=>x.prod),B=G.filter(x=>!x.prod),mixed=A.length&&B.length;
  return (A.length?`${mixed?"<h3>Made here</h3>":""}<div class="ctiles">${A.map(tile).join("")}</div>`:"")+(B.length?`${mixed?"<h3>Materials</h3>":""}<div class="ctiles">${B.map(tile).join("")}</div>`:"")}
/* the filters, mirrored into the page (the real ones live in the hidden sidebar) */
function filterBar(){const o=id=>$("#"+id).innerHTML;
  return `<div class="cflt"><select data-fs="fLvl" aria-label="Level">${o("fLvl")}</select><select data-fs="fGr" aria-label="Grade">${o("fGr")}</select><label><input type="checkbox" data-fs="fEd"> Edania</label></div>`}
function syncFilterBar(){document.querySelectorAll("#view [data-fs]").forEach(el=>{const src=$("#"+el.dataset.fs);if(el.type==="checkbox")el.checked=src.checked;else el.value=src.value})}
document.addEventListener("change",e=>{const el=e.target.closest("#view [data-fs]");if(!el)return;const src=$("#"+el.dataset.fs);
  if(el.type==="checkbox")src.checked=el.checked;else src.value=el.value;src.dispatchEvent(new Event("change"));render()});
/* one category: every item as a card */
function renderCat(t,g){const v=$("#view"),x=tabGroups(t).find(y=>y.g===g);
  v.innerHTML=`<div class="home"><nav class="crumb"><a href="#">${esc(t)}</a> › <span>${esc(catName(g))}</span></nav><h2>${esc(catName(g))}</h2>${filterBar()}
    ${x&&x.ids.length?`<div class="slots big cgrid">${x.ids.map(k=>{const s=x.sub(k);return `<a href="#${esc(k)}" title="${esc(nm(k))}" class="card">${slot(k,48)}<span class="n${DB[k].gr||0}">${esc(nm(k))}</span>${s?`<small>${esc(s)}</small>`:""}</a>`}).join("")}</div>`:`<p class="note">Nothing here with these filters.</p>`}</div>`;
  syncFilterBar()}
/* item pages: where it sits (tab › category) at the top */
function crumbHTML(id){if(!inTab(id,tab))return "";const x=tabGroups(tab).find(y=>y.ids.includes(id));
  return `<nav class="crumb"><a href="#">${esc(tab)}</a>${x?` › <a href="${catHref(tab,x.g)}">${esc(catName(x.g))}</a>`:""}</nav>`}
