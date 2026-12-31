/* ================= COUPONS · PATCH & EVENTS =================
   /api/news (the server checks once an hour): coupon codes and patch notes from garmoth.com,
   the weekly event posts Pearl Abyss puts on Steam (already turned into safe HTML by the server) */
const CPN="Coupons",PEV="Patch & Events";
let NEWS=LS.get("bdoct-news",null),newsAt=NEWS?LS.get("bdoct-news-at",0):0,newsBusy=null;
/* the server refreshes at Brasília 0h/4h/8h/12h/16h/20h (UTC-3); fetch again once a new slot started (+3 min for the server's own fetch) */
const NSLOT=4*36e5,NOFF=3*36e5,slotStart=t=>Math.floor((t-NOFF)/NSLOT)*NSLOT+NOFF;
/* a saved copy without the official site's list (older version, or the site did not answer) is fetched again, at most every 10 min */
let newsTry=0;
const newsStale=max=>!NEWS||newsAt<slotStart(Date.now()-3*6e4)+3*6e4||Date.now()-Math.max(newsAt,newsTry)>(max||36e5)||(!offEvents().length&&Date.now()-newsTry>6e5);
/* the official site didn't let the server read it: the list this browser already had (pictures too) stays, for up to 6 days. The owner's browser also
   gives it back to the server, for everyone */
let offBack=null;
function offKeep(j){const o=NEWS&&NEWS.official;if(j.official&&j.official.events&&j.official.events.length||!o||!o.events||!o.events.length)return;
  const mine=o.events[0].d0!==undefined,t=mine?o.saved:NEWS.at||newsAt,raw=o.events.map(e=>({...e,days:e.d0!==undefined?e.d0:e.days})),gone=Math.floor((Date.now()-t)/864e5);if(!(gone<=6))return;
  j.official={...o,saved:t,events:raw.map(e=>({...e,d0:e.days,days:e.days==null?null:e.days-gone})).filter(e=>e.days==null||e.days>=0)};if(!o.saved||mine){offBack={t,o:{patch:o.patch,shop:o.shop,events:raw}};offGive()}}
function offGive(){if(!offBack||!ME||!ME.admin)return;const b=offBack;offBack=null;api("news-keep",b).catch(()=>{})}
/* coupons change at any hour: asked again after an hour, or after 3 minutes when the Coupons tab is opened */
function loadNews(max){if(newsBusy)return newsBusy;if(!newsStale(max))return Promise.resolve(NEWS);
  newsTry=Date.now();newsBusy=getPart("n","/api/news?v=2&s="+Math.floor(Date.now()/18e4)).then(j=>{if(j&&(j.coupons||j.events)){cpnNotify(j);offKeep(j);NEWS=j;newsAt=Date.now();LS.set("bdoct-news",j);LS.set("bdoct-news-at",newsAt);
    renderTabs();if(tab===CPN||tab===PEV){listDirty();render()}}return NEWS}).catch(()=>NEWS).finally(()=>{newsBusy=null});return newsBusy}
setTimeout(loadNews,2500);
(function newsTimer(){const n=Date.now(),t=slotStart(n)+NSLOT+3*6e4+Math.random()*12e4;setTimeout(()=>{if(document.visibilityState==="visible"||cpnOn())loadNews();newsTimer()},Math.min(t-n,2**31-1))})();
setInterval(()=>{if(document.visibilityState==="visible"||cpnOn())loadNews()},6e5);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")loadNews(tab===CPN?18e4:0)});
/* new-coupon notifications while the site/app is open; with it closed: 13k-push.js */
const cpnOn=()=>LS.get("bdoct-cpn-notify",0)===1&&"Notification"in window&&Notification.permission==="granted";
function cpnNotify(j){const codes=(j.coupons||[]).filter(c=>!c.exp||c.exp>Date.now()).map(c=>c.code),seen=LS.get("bdoct-cpn-seen",null);
  LS.set("bdoct-cpn-seen",[...new Set([...(seen||[]),...codes])].slice(-200));
  const fresh=seen?codes.filter(c=>!seen.includes(c)):[];if(!fresh.length||!cpnOn()||puOn())return;
  const A=window.BDOCT_APP,ttl=fresh.length>1?`${fresh.length} new BDO coupons`:"New BDO coupon";if(A&&A.notify){A.notify(ttl,fresh.join(" · "),CPN);return}
  try{const n=new Notification(fresh.length>1?`${fresh.length} new BDO coupons`:"New BDO coupon",{body:fresh.join(" · "),icon:"icon-192.png",tag:"bdoct-cpn"});
    n.onclick=()=>{window.focus();openTab(CPN);n.close()}}catch(e){}}
async function cpnToggle(){if(!("Notification"in window))return;
  if(cpnOn()){LS.set("bdoct-cpn-notify",0)}else{const p=Notification.permission==="granted"?"granted":await Notification.requestPermission();if(p==="granted")LS.set("bdoct-cpn-notify",1)}
  if(tab===CPN)render()}
const dur=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return d?`${d}d ${h}h`:h?`${h}h ${m}m`:`${m}m`};
const dDate=t=>new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
const activeCoupons=()=>((NEWS&&NEWS.coupons)||[]).filter(c=>!c.exp||c.exp>Date.now());
/* events going on now. The official site's list (with pictures) when the server could read it; it only gives whole days
   left, so the exact end is taken from the Steam post of the same name when there is one. Else the Steam posts alone */
const offEvents=()=>(NEWS&&NEWS.official&&NEWS.official.events)||[];
function steamEvents(){const out=[],seen=new Set(),n=Date.now();
  for(const p of (NEWS&&NEWS.events)||[])p.sections.forEach((s,i)=>{if(!s.end||s.end<n||!s.title||seen.has(s.title))return;seen.add(s.title);out.push({p,s,i})});
  return out}
function activeEvents(){const n=Date.now(),st=steamEvents(),low=t=>String(t).toLowerCase().replace(/\[[^\]]*\]/g,"").replace(/[^a-z0-9]+/g,"");
  const off=offEvents().map(e=>{const m=st.find(x=>low(x.s.title)===low(e.title));
    const end=m?m.s.end:e.days!=null?(NEWS.at||n)+e.days*864e5:0;
    return {p:{id:"o"},i:e.no,s:{title:e.title,end,approx:!m,url:e.url,img:e.img,tag:e.tag}}}).filter(x=>!x.s.end||x.s.end>n);
  return (off.length?off:st).sort((a,b)=>(a.s.end||9e15)-(b.s.end||9e15))}
/* "29 days" when only whole days are known, else "7d 9h" */
const evLeft=s=>{if(!s.end)return "";if(!s.approx)return dur(s.end-Date.now());const d=Math.max(1,Math.round((s.end-Date.now())/864e5));return d===1?"1 day":`${d} days`};
/* an item from a coupon: our page when we have it, the game icon otherwise */
let GIDM=null,GIDN=-1;
function gidKey(g){const n=Object.keys(DB).length;if(n!==GIDN){GIDM={};GIDN=n;for(const k in DB)if(DB[k].gid)GIDM[DB[k].gid]=k}return GIDM[g]}
function newsItem([gid,amt,name,gr,img]){const k=gidKey(gid),alt=img&&/^[\w/.-]+\.(webp|png)$/.test(img)?"https://assets.garmoth.com/img/"+img:"";
  const inner=`<span class="slot g${gr||0} hasimg" style="width:40px;height:40px"><img src="icons/${+gid}.webp" data-alt="${esc(alt)}" alt="" loading="lazy" data-oe="next"><b>${esc(short(amt))}</b></span><span class="n${gr||0}">${esc(name)}</span>`;
  return k?`<a class="cpi" href="#${esc(k)}">${inner}</a>`:`<span class="cpi">${inner}</span>`}
const newsWait=t=>`<div class="home"><h2>${t}</h2><p class="note">Loading…</p></div>`;

/* ---- Coupons ---- */
function couponList(){if(!NEWS)return `<div class="hint">Loading…</div>`;const cur=location.hash.slice(1),a=activeCoupons();
  return `<div class="hint">${a.length} active code${a.length===1?"":"s"} · click to copy</div>`+a.map(c=>`<div class="row ${"cpn-"+c.code===cur?"on":""}" data-go="cpn-${esc(c.code)}" data-copy="${esc(c.code)}"><span class="nm code">${esc(c.code)}</span><span class="sub">${c.exp?dur(c.exp-Date.now()):""}</span></div>`).join("")}
function renderCoupons(code){const v=$("#view");loadNews(18e4);if(!NEWS){v.innerHTML=newsWait("Coupons");return}
  const n=Date.now(),act=activeCoupons(),old=(NEWS.coupons||[]).filter(c=>c.exp&&c.exp<=n);
  const card=c=>{const gone=c.exp&&c.exp<=n,left=c.exp-n;
    /* one reward: icon and name side by side; several: the icons in a line and the names under them */
    const many=c.items.length>1,names=c.items.map(([gid,amt,name,gr])=>`<span class="n${gr||0}">${esc(name.replace(/^\[Event\] /,""))}</span>`).join("<i>, </i>");
    const reg=c.regions?c.regions.map(r=>esc(r.toUpperCase())).join(" / ")+" only":"";
    return `<div class="cpn${gone?" gone":""}${c.code===code?" hl":""}" id="cpn-${esc(c.code)}">
      <div class="cph"><code>${esc(c.code)}</code><span class="cpt${!gone&&c.exp&&left<7*864e5?" soon":""}" title="${c.exp?(gone?"Expired ":"Until ")+dDate(c.exp):""}">${!c.exp?"No end date":gone?dDate(c.exp):dur(left)+" left"}${reg?`<small>${reg}</small>`:""}</span></div>
      <div class="cpis${many?" many":""}">${many?`<div class="cpics">${c.items.map(x=>newsItem(x).replace(/^<(a|span) class="cpi"/,`<$1 class="cpi" title="${esc(x[2])}" aria-label="${esc(x[2])}"`)).join("")}</div><p>${names}</p>`:c.items.map(newsItem).join("")}</div>
      ${gone?"":`<div class="cpb"><button data-copy="${esc(c.code)}">Copy</button><button class="pri" data-redeem="${esc(c.code)}" title="${RDTIP}">Redeem</button></div>`}</div>`};
  /* the last card takes whatever is left of the last row */
  const bellBox=`<div class="cpn cpbell"><div><b>New coupons</b><p>Checked every hour.${"Notification"in window?(Notification.permission==="denied"?" Notifications are blocked: allow them in your system or browser settings.":""):""}</p></div>${"Notification"in window?`<button id="cpnBell" class="${cpnOn()?"":"pri"}">${cpnOn()?"🔔 Notifications on: turn off":"🔔 Notify me"}</button>`:""}</div>`;
  v.innerHTML=`<div class="home"><h2>Coupons</h2>
    <p class="note">Codes for the NA/EU servers. Redeem in game: <b>ESC › Adventurer Support › Redeem Coupon Code</b>, or press <b>Redeem</b> to use the official website.</p>
    ${act.length?"":`<p class="note">No active codes right now.</p>`}<div class="cpgrid" id="cpAct">${act.map(card).join("")}${bellBox}</div>${puHtml()}
    ${old.length?`<details class="cpold"><summary>Expired recently (${old.length})</summary><div class="cpgrid">${old.map(card).join("")}</div></details>`:""}</div>`;
  fitBell();
  const bell=$("#cpnBell");if(bell)bell.onclick=cpnToggle;
  if(code){const el=document.getElementById("cpn-"+code);if(el){if(el.closest("details"))el.closest("details").open=true;el.scrollIntoView({block:"center"})}}}
function fitBell(){const g=$("#cpAct"),b=g&&g.querySelector(".cpbell");if(!b)return;b.style.gridColumn="";const cols=getComputedStyle(g).gridTemplateColumns.split(" ").length,n=g.children.length-1,free=cols-n%cols;b.style.gridColumn="span "+free;b.classList.toggle("wide",free>1);b.classList.toggle("row",free===cols)}
addEventListener("resize",fitBell);
async function copyCode(code,el){let ok=false;try{await navigator.clipboard.writeText(code);ok=true}catch{
    const t=document.createElement("textarea");t.value=code;document.body.appendChild(t);t.select();try{ok=document.execCommand("copy")}catch{}t.remove()}
  if(!el)return;el.classList.add(ok?"copied":"nocopy");if(el.tagName==="BUTTON"){const o=el.textContent;el.textContent=ok?"Copied ✓":"Copy failed";setTimeout(()=>{el.textContent=o},1600)}
  setTimeout(()=>el.classList.remove("copied","nocopy"),1600)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-copy]");if(b)copyCode(b.dataset.copy,b)});
/* Redeem: the official page with the code already typed (in the app, see 13e-reader.js); a browser can't fill another site, so there the code is copied to be pasted */
const RD0=(A=>A&&A.reader&&(!A.overlay||A.reader.overlay))(window.BDOCT_APP),RDURL="https://payment.naeu.playblackdesert.com/en-us/Shop/Coupon/",RDAPP=!!RD0,RDTIP=RDAPP?"Opens the official page with the code filled in":"Copies the code and opens the official page: just paste it";
document.addEventListener("click",e=>{const b=e.target.closest("[data-redeem]");if(!b)return;e.preventDefault();e.stopImmediatePropagation();const c=b.dataset.redeem;copyCode(c);
  if(RDAPP&&typeof rdOpen==="function")rdOpen(RDURL,"Redeem Coupon Code",c);else if(window.BDOCT_APP)window.BDOCT_APP.open(RDURL);else window.open(RDURL,"_blank","noopener")},true);

/* ---- Patch & Events ---- */
const evTitle=t=>t.replace(/^\[[^\]]+\]\s*/,"");
const OLDER="https://www.naeu.playblackdesert.com/en-us/News/Notice?boardType=2";
/* the newest patch notes and Pearl Shop update, nothing older */
function latestNews(){const O=(NEWS&&NEWS.official)||{},g=((NEWS&&NEWS.patches)||[])[0];
  const patch=O.patch||(g?{no:g.no,title:g.title,desc:g.line,url:g.url,img:""}:null);
  return [patch&&{kind:"Updates",...patch},O.shop&&{kind:"Pearl Shop",...O.shop}].filter(Boolean)}
function pevList(){if(!NEWS)return `<div class="hint">Loading…</div>`;const cur=location.hash.slice(1);
  const row=(go,name,sub)=>`<div class="row ${go===cur?"on":""}" data-go="${esc(go)}"><span class="nm">${esc(name)}</span>${sub?`<span class="sub">${esc(sub)}</span>`:""}</div>`;
  const ev=activeEvents();
  return `<div class="hint">Latest updates</div>`+latestNews().map(x=>row(`pn-${x.no}`,x.title,"")).join("")+
    (ev.length?`<div class="hint">Events now · ends in</div>`+ev.map(({p,s,i})=>row(`ev-${p.id}-${i}`,s.title,evLeft(s))).join(""):"")}
function renderPev(id){const v=$("#view");loadNews();if(!NEWS){v.innerHTML=newsWait("Patch &amp; Events");return}
  const n=Date.now(),m=/^ev-(\d+)(?:-(\d+))?$/.exec(id||""),post=m&&(NEWS.events||[]).find(p=>p.id===m[1]);
  const when=s=>s.end?(s.end<n?`Ended ${dDate(s.end)}`:`${s.start>n?`Starts ${dDate(s.start)} · `:""}<b class="${s.end-n<2*864e5?"soon":""}">Ends in ${dur(s.end-n)}</b> · ${dDate(s.end)}`):"";
  if(post){v.innerHTML=`<div class="home evpost"><p class="note"><a href="#">‹ Patch &amp; Events</a> · ${dDate(post.date)}</p><h2>${esc(evTitle(post.title))}</h2>
      <div class="acts"><a class="btn" href="${esc(post.url)}" target="_blank" rel="noopener">Official page ↗</a></div>
      ${post.sections.map((s,i)=>`<section class="evs${m[2]==i?" hl":""}" id="evs-${i}"><h3>${esc(s.title)}</h3>${when(s)?`<p class="evw">${when(s)}</p>`:""}<div class="evbody">${s.html}</div></section>`).join("")}</div>`;
    if(m[2]!=null){const el=document.getElementById("evs-"+m[2]);if(el)el.scrollIntoView({block:"start"})}else scrollTo(0,0);return}
  const pn=/^pn-(\d+)$/.exec(id||""),off=/^ev-o-(\d+)$/.exec(id||""),ev=activeEvents();
  /* the page shows the official site's order (newest first) */
  const order=offEvents().map(e=>e.no),shown=ev.some(x=>x.p.id==="o")?[...ev].sort((a,b)=>order.indexOf(a.i)-order.indexOf(b.i)):ev;
  const card=({p,s,i})=>{const out=p.id==="o",soon=s.end&&s.end-n<3*864e5;
    const pic=s.img||((s.html||"").match(/<img src="([^"]+)"/)||[])[1]||"",tag=(s.tag||"").toUpperCase();
    return `<a class="evcard${off&&+off[1]===i?" hl":""}" id="ev-${esc(p.id)}-${i}" ${out?`href="${esc(s.url)}" target="_blank" rel="noopener"`:`href="#ev-${esc(p.id)}-${i}"`}>
      <span class="evpic">${pic?`<img src="${out?esc(pic):pic}" alt="" loading="lazy" data-oe="rm">`:""}${tag==="NEW"||tag==="HOT"?`<i class="evtag ${tag.toLowerCase()}">${tag}</i>`:""}</span>
      <b>${esc(s.title)}</b>${s.end?`<small class="${soon?"ending":""}"><em>${evLeft(s)}</em> left</small>`:""}</a>`};
  v.innerHTML=`<div class="home pevp"><h2>Patch &amp; Events</h2><p class="note">NA/EU events going on now and the latest updates, checked every 4 hours.</p>
    <h3>Patch notes</h3>
    <div class="latest">${latestNews().map(x=>`<a class="news${pn&&+pn[1]===x.no?" hl":""}" id="pn-${x.no}" href="${esc(x.url)}" target="_blank" rel="noopener">
      <span class="evpic">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy" data-oe="rm">`:""}</span>
      <span class="nwt"><small class="${x.kind==="Pearl Shop"?"shop":""}">${x.kind}</small><b>${esc(x.title)}</b>${x.desc?`<span>${esc(x.desc)}</span>`:""}</span></a>`).join("")}</div>
    <h3>Events now (${shown.length})</h3>
    ${shown.length?`<div class="evcards">${shown.map(card).join("")}</div>`:`<p class="note">Nothing found right now — see the official site.</p>`}
    <p class="older"><a class="btn" href="${OLDER}" target="_blank" rel="noopener">Older patch notes and updates on the official site ↗</a></p></div>`;
  const el=pn?document.getElementById("pn-"+pn[1]):off?document.getElementById("ev-o-"+off[1]):null;if(el)el.scrollIntoView({block:"center"})}
