/* ================= HOME =================
   The app opens here: your character and gear, the next bosses, the newest coupons, events going on and the latest patch notes. */
const HOME="Home";
/* a link to a page that lives in another tab: switch tab, then open it */
function hgo(t,id){setTab(t);if(location.hash.slice(1)!==id)location.hash=id||"";else render();scrollTo(0,0)}
document.addEventListener("click",e=>{const a=e.target.closest("[data-hgo]");if(!a||e.target.closest("[data-copy]"))return;e.preventDefault();const [t,id]=a.dataset.hgo.split("|");hgo(t,id||"")});
function homeMe(){
  if(!ME)return `<div class="hcard hme"><div class="hmeh"><span class="hcls">👤</span><div><b>Your character</b><small>Log in to keep your gear, life skills and saved recipes on every device.</small></div></div>
    <div class="acts"><button class="pri" data-hlogin="1">Log in or sign up</button></div></div>`;
  const c=ME.cls||"",E=(MYGEAR&&MYGEAR.eq)||{},T=GDB&&Object.keys(E).length?gearCalc(MYGEAR):null;
  const sv=T?((T.sp&&T.sp[GVIEW])||[Math.round(T.ap),Math.round(T.aap)]):null,ap=sv?sv[0]:MYGEAR.ap||0,dp=T?Math.round(T.dp):MYGEAR.dp||0;
  // the same ring of slots as Profile → Gear, read-only
  const has=GSLOTS.some(([k])=>E[k]);
  const ic=has?`<div class="gboard hboard"><div class="gring"></div>`+[[41.9,31.5],[57.7,31.5],[31.2,44.1],[68.4,44.1]].map(([x,y])=>`<i class="gbox" style="left:${x}%;top:${y}%"></i>`).join("")+`<i class="gslot gout" style="left:88.6%;top:92.5%"></i>`+
    GSLOTS.map(([k,lab])=>{const e=E[k],it=e&&GDB&&GDB.it[e[0]],ps=GPOS[k];return `<span class="gslot${k==="alch"?" galch":""}${e?" on g"+((it&&it[2])||0):""}" style="left:${ps[0]}%;top:${ps[1]}%" title="${esc(it?it[0]+(e[1]?" "+lvTxt(e[1]):""):lab)}">${e?`<img src="icons/${e[0]}.webp" alt="" data-oe="rm">`:""}${e&&e[1]?`<b>${lvTxt(e[1])}</b>`:""}</span>`}).join("")+`</div>`:"";
  return `<div class="hcard hme"><div class="hmeh"><span class="hcls">${c?`<img src="/classes/${clsSlug(c)}.webp" alt="" data-oe="user">`:"👤"}</span>
      <div><b>${esc(ME.nick||"Adventurer")}</b><small>${c?esc(CLASSES.find(x=>x.toLowerCase()===c)||c):"Pick your class in Profile → Life skills"}</small></div>
      ${ap||dp?`<div class="hst"><span><small>AP</small><b>${ap}</b></span>${sv?`<span><small>AAP</small><b>${sv[1]}</b></span>`:""}<span><small>DP</small><b>${dp}</b></span></div>`:""}</div>
    ${ic||`<p class="note">No gear saved yet.</p>`}
    <div class="acts"><button data-hgear="1">${ic?"Edit gear":"Set up your gear"}</button></div></div>`}
function homeBoss(){const L=bossSpawns().slice(0,5);
  return `<div class="hcard"><h3><a href="#" data-hgo="Boss Timer|">Next bosses</a></h3>${L.length?`<div class="hlist">${L.map(({b,t})=>`<a class="hrow" href="#" data-hgo="Boss Timer|${esc(b.id)}">${bBadge(b)}<span class="hn">${esc(b.n)}<small>${new Date(t).toLocaleTimeString([],{weekday:"short",hour:"2-digit",minute:"2-digit",hour12:false})}</small></span>${cdEl(t)}</a>`).join("")}</div>`:`<p class="note">No spawns found.</p>`}</div>`}
function homeCpn(){if(!NEWS)return `<div class="hcard"><h3>Coupons</h3><p class="note">Loading…</p></div>`;
  const a=activeCoupons().slice(0,5),n=Date.now();
  return `<div class="hcard"><h3><a href="#" data-hgo="${CPN}|">Coupons</a>${activeCoupons().length>5?` <small>newest 5 of ${activeCoupons().length}</small>`:""}</h3>${a.length?`<div class="hlist">${a.map(c=>`<a class="hrow hcpn" href="#" data-hgo="${CPN}|cpn-${esc(c.code)}"><code>${esc(c.code)}</code><span class="hn"><small>${c.exp?`ends in ${dur(c.exp-n)}`:"no end date"}</small></span><button class="pri sm" data-copy="${esc(c.code)}">Copy</button></a>`).join("")}</div>`:`<p class="note">No active codes right now.</p>`}</div>`}
function homeEv(){if(!NEWS)return `<div class="hcard"><h3>Events</h3><p class="note">Loading…</p></div>`;const ev=activeEvents().slice(0,5),n=Date.now();
  return `<div class="hcard"><h3><a href="#" data-hgo="${PEV}|">Events now</a></h3>${ev.length?`<div class="hlist">${ev.map(({p,s,i})=>`<a class="hrow" href="#" data-hgo="${PEV}|ev-${p.id}-${i}"><span class="hn">${esc(s.title)}</span>${s.end?`<small class="${s.end&&s.end-n<2*864e5?"soon":""}">ends in ${evLeft(s)}</small>`:""}</a>`).join("")}</div>`:`<p class="note">No events running right now.</p>`}</div>`}
function homePn(){if(!NEWS)return "";const P=(NEWS.patches||[]).slice(0,3);if(!P.length)return "";
  return `<div class="hcard"><h3><a href="#" data-hgo="${PEV}|">Patch notes</a></h3><div class="hlist">${P.map(x=>`<a class="hrow" href="${esc(x.url)}" target="_blank" rel="noopener"><span class="hn">${esc(x.title.replace(/^Patch Notes\s*-\s*/i,""))}</span>${x.date?`<small>${dShort(x.date)}</small>`:""}</a>`).join("")}</div></div>`}
function homeMine(){const F=fav.filter(k=>DB[k]).slice(0,8),R=recent.filter(k=>DB[k]&&!F.includes(k)).slice(0,8);if(!F.length&&!R.length)return "";
  const chip=k=>`<a class="hchip" href="#${esc(k)}">${slot(k,26)}<span class="n${DB[k].gr||0}">${esc(DB[k].n)}</span></a>`;
  return `<div class="hcard hwide">${F.length?`<h3><a href="#" data-hgo="${MYR}|">★ My recipes</a></h3><div class="hchips">${F.map(chip).join("")}</div>`:""}${R.length?`<h3>Recently opened</h3><div class="hchips">${R.map(chip).join("")}</div>`:""}</div>`}
function renderHome(){const v=$("#view");loadNews();
  if(ME&&MYGEAR&&MYGEAR.eq&&!GDB&&!renderHome.gl){renderHome.gl=1;loadGear().then(()=>{if(tab===HOME&&location.hash.length<2)render()}).catch(()=>{})}
  v.innerHTML=`<div class="home hhome"><h2>${ME&&ME.nick?`Welcome back, ${esc(ME.nick)}`:"BDO Crafting Table"}</h2>
    <p class="note">Recipes, prices and timers for Black Desert. Search any item above, or pick a tab.</p>
    <div class="hgrid">${homeMe()}${homeBoss()}${homeCpn()}${homeEv()}${homePn()||`<div class="hcard"><h3>Patch notes</h3><p class="note">Loading…</p></div>`}</div></div>`}
document.addEventListener("click",e=>{if(e.target.closest("[data-hlogin]"))openAuth();
  if(e.target.closest("[data-hgear]")){openAuth();const b=document.querySelector('button[data-pt="gear"]');if(b)b.click()}});
