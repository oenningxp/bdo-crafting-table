/* ================= HOME =================
   The app opens here: your character and gear, the next bosses, the newest coupons, events going on and the latest patch notes. */
const HOME="Home";
/* a link to a page that lives in another tab: switch tab, then open it */
function hgo(t,id){setTab(t);if(location.hash.slice(1)!==id)location.hash=id||"";else render();scrollTo(0,0)}
document.addEventListener("click",e=>{const a=e.target.closest("[data-hgo]");if(!a||e.target.closest("[data-copy]"))return;e.preventDefault();const [t,id]=a.dataset.hgo.split("|");hgo(t,id||"")});
function homeMe(){
  if(!ME)return `<div class="hcard hme"><div class="hmeh"><span class="hcls">👤</span><div><b>Your character</b><small>Log in to keep your gear, life skills and saved recipes on every device.</small></div></div>
    <div class="acts"><button class="pri" data-hlogin="1">Log in or sign up</button></div></div>`;
  const c=ME.cls||"",E=(MYGEAR&&MYGEAR.eq)||{};
  // the same ring of slots as Profile → Gear, read-only
  const has=GSLOTS.some(([k])=>E[k]);
  const ic=has?`<div class="gboard hboard"><div class="gring"></div>`+GSLOTS.map(([k,lab])=>{const e=E[k],it=e&&GDB&&GDB.it[e[0]],ps=GPOS[k];return `<span class="gslot${k==="alch"?" galch":""}${e?" on g"+((it&&it[2])||0):""}" style="left:${ps[0]}%;top:${ps[1]}%" title="${esc(it?it[0]+(e[1]?" "+lvTxt(e[1]):""):lab)}">${e?`<img src="icons/${e[0]}.webp" alt="" data-oe="rm">`:""}${e&&e[1]?`<b>${lvTxt(e[1])}</b>`:""}</span>`}).join("")+`</div>`:"";
  /* only the gear, under a title like the other cards (the class picture takes the place of the diamond); a click opens the gear page */
  return `<div class="hcard hme hgc"><h3><span class="hcls">${c?`<img src="/classes/${clsSlug(c)}.webp" alt="" data-oe="user">`:"👤"}</span>${esc(ME.nick||"Adventurer")}</h3>
    ${ic?`<a class="hglink" href="#" data-hgear="1" title="Open your gear" aria-label="Open your gear">${ic}</a>`:`<p class="note">No gear saved yet.</p><div class="acts"><button data-hgear="1">Set up your gear</button></div>`}</div>`}
/* card title: the name, and a link to the full tab on the right */
const hHead=(t,go,more)=>`<h3><a href="#" data-hgo="${go}|">${t}</a><a class="hall" href="#" data-hgo="${go}|">${more||"See all"}</a></h3>`;
/* bosses that appear together share one line */
function homeBoss(){const G=[];for(const x of bossSpawns()){const g=G.find(y=>y.t===x.t);if(g)g.L.push(x.b);else if(G.length<5)G.push({t:x.t,L:[x.b]})}
  return `<div class="hcard">${hHead("Next bosses","Boss Timer")}${G.length?`<div class="hlist">${G.map(({t,L},i)=>`<a class="hrow hboss${i?"":" next"}" href="#" data-hgo="Boss Timer|${esc(L[0].id)}"><span class="hbd n${Math.min(L.length,3)}">${L.slice(0,3).map(b=>bBadge(b)).join("")}</span><span class="hn">${L.map(b=>esc(b.n)).join(" + ")}<small>${new Date(t).toLocaleTimeString([],{weekday:"short",hour:"2-digit",minute:"2-digit",hour12:false})}</small></span>${cdEl(t)}</a>`).join("")}</div>`:`<p class="note">No spawns found.</p>`}</div>`}
function homeCpn(){if(!NEWS)return `<div class="hcard"><h3>Coupons</h3><p class="note">Loading…</p></div>`;
  const A=activeCoupons(),a=A.slice(0,5),n=Date.now();
  return `<div class="hcard">${hHead("Coupons",CPN,A.length>5?`See all ${A.length}`:"")}${a.length?`<div class="hlist">${a.map(c=>`<a class="hrow" href="#" data-hgo="${CPN}|cpn-${esc(c.code)}"><span class="hn"><code>${esc(c.code)}</code><small class="${c.exp&&c.exp-n<3*864e5?"soon":""}">${c.exp?`${dur(c.exp-n)} left`:"No end date"}</small></span><span class="cpb"><button class="sm" data-copy="${esc(c.code)}">Copy</button><button class="pri sm" data-redeem="${esc(c.code)}" title="${RDTIP}">Redeem</button></span></a>`).join("")}</div>`:`<p class="note">No active codes right now.</p>`}</div>`}
function homeEv(){if(!NEWS)return `<div class="hcard"><h3>Events now</h3><p class="note">Loading…</p></div>`;const A=activeEvents(),ev=A.slice(0,5),n=Date.now();
  return `<div class="hcard">${hHead("Events ending soon",PEV,A.length>5?`See all ${A.length}`:"")}${ev.length?`<div class="hlist">${ev.map(({p,s,i})=>`<a class="hrow hev" href="#" data-hgo="${PEV}|ev-${p.id}-${i}"><span class="evpic">${s.img?`<img src="${esc(s.img)}" alt="" loading="lazy" data-oe="rm">`:""}</span><span class="hn"><span class="h2l">${esc(evTitle(s.title))}</span>${s.end?`<small class="${s.end-n<3*864e5?"soon":""}">${evLeft(s)} left</small>`:""}</span></a>`).join("")}</div>`:`<p class="note">No events running right now.</p>`}</div>`}
/* the newest patch notes and Pearl Shop update as two pictures */
function homePn(){if(!NEWS)return "";const P=latestNews();if(!P.length)return "";
  return `<div class="hcard">${hHead("Latest updates",PEV)}<div class="hnews">${P.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy" data-oe="rm">`:""}<span><small class="${x.kind==="Pearl Shop"?"shop":""}">${x.kind==="Pearl Shop"?"Pearl Shop":"Patch notes"}</small><b>${esc(x.title.replace(/^(Patch Notes|Pearl Shop Update)\s*-\s*/i,""))}</b>${x.desc?`<em>${esc(x.desc)}</em>`:""}</span></a>`).join("")}</div></div>`}
function homeMine(){const F=fav.filter(k=>DB[k]).slice(0,8),R=recent.filter(k=>DB[k]&&!F.includes(k)).slice(0,8);if(!F.length&&!R.length)return "";
  const chip=k=>`<a class="hchip" href="#${esc(k)}">${slot(k,26)}<span class="n${DB[k].gr||0}">${esc(DB[k].n)}</span></a>`;
  return `<div class="hcard hwide">${F.length?`<h3><a href="#" data-hgo="${MYR}|">★ My recipes</a></h3><div class="hchips">${F.map(chip).join("")}</div>`:""}${R.length?`<h3>Recently opened</h3><div class="hchips">${R.map(chip).join("")}</div>`:""}</div>`}
/* the official site's own tools, under the cards: in the app they open in the floating reader, on the site in a new tab. The last one is ours (13g-codex.js) */
const HTOOLS=[["Central Market","Buy, sell and collect your silver","https://eu-trade.naeu.playblackdesert.com/","vendors",40],
  ["Redeem Coupon Code","Enter a code on your account","https://payment.naeu.playblackdesert.com/en-us/Shop/Coupon/","coupons",45],
  ["Family Information","Your family and characters","https://www.naeu.playblackdesert.com/Adventure/Profile","r-calpheon",45],
  ["Bring Twitch Drops","Move your drops to the game","https://www.naeu.playblackdesert.com/en-us/MyPage/WebItemStorage","patch-events",40],
  ["Treasure Codex","","#codex","treasures",22]];
const homeTools=()=>`<div class="htools">${HTOOLS.map(([t,d,u,h,y])=>{const own=u[0]==="#",n=own?CDL.filter(cdHas).length:0;if(own)d=n?`${n} of ${CDL.length} treasures complete`:"Track the treasures you are hunting";return `<a href="${u}"${own?"":` target="_blank" rel="noopener"`} style="background-image:url(/hero/${h}.webp);background-position:center ${y}%"><span><b>${t}</b><em>${d}</em></span></a>`}).join("")}</div>`;
/* they take the empty space between the cards and the footer, no more */
/* measured after heroFit (11-item.js) has set where the cards start */
function fitTools(){const T=document.querySelector(".htools");if(!T)return;T.style.height="";if(innerWidth<=1100)return;const m=$("#view");T.style.height="52px";
  const free=m.getBoundingClientRect().bottom-(T.getBoundingClientRect().top+m.scrollTop)-16;T.style.height=Math.max(52,Math.min(240,free))+"px";const h=T.offsetHeight,o=m.scrollHeight-m.clientHeight;if(o>0&&h>52)T.style.height=Math.max(52,h-o)+"px";T.classList.toggle("low",T.offsetHeight<96)}
/* the overlay only exists in the desktop app, so the site says where to get it */
const HABOUT=`BDO Crafting Table is an all-in-one tool made by players, for players, to make your time in Black Desert Online better. ${window.BDOCT_APP?"Its in-game overlay":"The desktop app's in-game overlay"} lets you look up items, recipes and much more without leaving the game. You also get quick access to useful links, like claiming Twitch drops or using the Central Market without opening the game, plus coupons, news and much more.`;
function renderHome(){const v=$("#view");loadNews();
  if(ME&&MYGEAR&&MYGEAR.eq&&!GDB&&!renderHome.gl){renderHome.gl=1;loadGear().then(()=>{if(tab===HOME&&location.hash.length<2)render()}).catch(()=>{})}
  v.innerHTML=`<div class="home hhome"><h2>${ME&&ME.nick?`Welcome back, ${esc(ME.nick)}`:"BDO Crafting Table"}</h2>
    <p class="note habout">${HABOUT}</p>
    <div class="hgrid">${homeMe()}${homeBoss()}${homeCpn()}${homeEv()}${homePn()||`<div class="hcard"><h3>Patch notes</h3><p class="note">Loading…</p></div>`}</div>${homeTools()}</div>`;requestAnimationFrame(fitTools);if(!renderHome.ro){renderHome.ro=new ResizeObserver(fitTools)}renderHome.ro.disconnect();renderHome.ro.observe(v);renderHome.ro.observe(v.querySelector(".hgrid"))}
document.addEventListener("click",e=>{if(e.target.closest("[data-hlogin]"))openAuth();
  if(e.target.closest("[data-hgear]")){e.preventDefault();openAuth();const b=document.querySelector('button[data-pt="gear"]');if(b)b.click()}});
