/* ================= BOSS TIMER =================
   EU schedule from garmoth.com (Dec 2026), stored as minutes from Monday 00:00 Europe/Berlin time,
   so it follows the EU server through summer time and shows in the user's own time zone. */
const BSCH={"Sangoon":[120,720,1455,3600,5280,6900,8340,9975],"Nouver":[720,1140,2400,4215,4335,5880,7920,8655],"Bulgasal":[1335,2160,3840,5460,5880,6720,7215,8655],"Kutum":[15,960,2160,5460,6480,7095,8760],"Karanda":[120,1455,3600,5280,5775,8340,9975],"Uturi":[15,960,2580,4215,4335,6480,7320,9360],"Golden Pig King":[1140,2400,2895,4440,5775,7095,7920,8760],"Kzarka":[1335,2580,2895,4440,6720,7215,9360],"Garmoth":[840,1395,2280,2835,3720,4275,5160,5715,6600,7155,8040,9480,9795,10035],"Offin":[3840,6900,7320],"Vell":[4020,9600],"Rawr-Rawr":[1080,2520,3960,5400,6840,8280,9720],"Quint":[2775,5655],"Muraka":[2775,5655]};
const BOSS=[["kzarka","Kzarka","#ff5a5a",35595,-161993,"Serendia Shrine"],["nouver","Nouver","#ff9a3c",746400,-3600,"Valencia desert, east of Sand Grain Bazaar"],["kutum","Kutum","#b07cff",524529,144130,"Scarlet Sand Chamber"],["karanda","Karanda","#4aa8ff",-123130,33133,"Karanda Ridge"],["garmoth","Garmoth","#ff4d4d",-21964,-329086,"Garmoth's Nest"],["offin","Offin","#7fd36b",-442835,-319189,"Mirumok Ruins"],["vell","Vell","#2fd1b3",-89591,946651,"Vell's Realm (Margoria), north of Oquilla's Eye"],["rawr-rawr","Rawr-Rawr","#ffb648",-261485,-594713,"Narcion, O'dyllita"],["quint","Quint","#c9a27a",-300849,21104,"Quint Hill"],["muraka","Muraka","#d46b9a",-374905,-123663,"Mansha Forest"],["golden-pig-king","Golden Pig King","#e8c14a",-1148250,1152180,"Golden Pig Cave"],["sangoon","Sangoon","#6bc5e0",-1199430,1387610,"Beombawi Valley"],["bulgasal","Bulgasal","#e07a5f",-1519260,1125890,"Holbon"],["uturi","Uturi","#a8b8ff",-1270170,1508030,"Martial God Tournament"]].map(a=>({id:a[0],n:a[1],c:a[2],x:a[3],z:a[4],at:a[5],s:BSCH[a[1]]||[]})).filter(b=>b.s.length);
const BBY={};BOSS.forEach(b=>BBY[b.id]=b);
const BLIVE=15*60000; /* a boss counts as "up" for 15 min after it spawns */
const bInit=b=>b.n.includes(" ")?b.n.split(" ").map(w=>w[0]).join("").slice(0,3):b.n.includes("-")?b.n.split("-").map(w=>w[0]).join(""):b.n.slice(0,2);
const BICON=new Set(["vell","kzarka","nouver","karanda","kutum","garmoth","offin","bulgasal","golden-pig-king","uturi","quint","muraka","sangoon","rawr-rawr"]); /* pictures from the game's world map boss list */
const bBadge=(b,big)=>BICON.has(b.id)?`<b class="bbad bimg${big?" big":""}" style="--bc:${b.c}"><img src="/bosses/${b.id}.webp" alt="${esc(b.n)}"></b>`:`<b class="bbad${big?" big":""}" style="--bc:${b.c}">${esc(bInit(b))}</b>`;
const BTZ=(()=>{try{return new Intl.DateTimeFormat("en-US",{timeZone:"Europe/Berlin",hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"})}catch(e){return null}})();
function berParts(t){if(!BTZ){const d=new Date(t+3600000);return {y:d.getUTCFullYear(),mo:d.getUTCMonth(),d:d.getUTCDate(),h:d.getUTCHours(),mi:d.getUTCMinutes()}}
  const p={};BTZ.formatToParts(new Date(t)).forEach(x=>p[x.type]=+x.value);return {y:p.year,mo:p.month-1,d:p.day,h:p.hour%24,mi:p.minute}}
function berUtc(y,mo,d,h,mi){const g=Date.UTC(y,mo,d,h,mi);let t=g;for(let i=0;i<2;i++){const p=berParts(t);t=g-(Date.UTC(p.y,p.mo,p.d,p.h,p.mi)-Math.floor(t/60000)*60000)}return t}
let BCACHE={at:0,L:[]};
function bossSpawns(){const now=Date.now();if(now-BCACHE.at<30000)return BCACHE.L;const p=berParts(now),L=[];
  for(let off=-1;off<=8;off++){const wd=(new Date(Date.UTC(p.y,p.mo,p.d+off)).getUTCDay()+6)%7;
    for(const b of BOSS)for(const m of b.s)if(Math.floor(m/1440)===wd){const t=berUtc(p.y,p.mo,p.d+off,Math.floor(m%1440/60),m%60);if(t>now-BLIVE)L.push({b,t})}}
  L.sort((a,b)=>a.t-b.t||a.b.n.localeCompare(b.b.n));BCACHE={at:now,L};return L}
const bNext=b=>bossSpawns().find(x=>x.b===b);
function cdTxt(t){const d=t-Date.now();if(d<=0)return d>-BLIVE?"Up now!":"—";const s=Math.floor(d/1000),D=Math.floor(s/86400),H=Math.floor(s%86400/3600),M=Math.floor(s%3600/60),S=s%60;
  return D?`${D}d ${H}h`:H?`${H}h ${String(M).padStart(2,"0")}m`:`${M}:${String(S).padStart(2,"0")}`}
const cdEl=(t,c)=>`<span class="bcd${c?" "+c:""}" data-cd="${t}">${cdTxt(t)}</span>`;
const lTime=t=>new Date(t).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
const lDay=t=>new Date(t).toLocaleDateString([],{weekday:"short"});
const lWhen=t=>{const a=new Date(t),n=new Date(),dd=Math.round((new Date(a.getFullYear(),a.getMonth(),a.getDate())-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/864e5);return (dd===0?"Today":dd===1?"Tomorrow":lDay(t))+" "+lTime(t)};
/* notifications: only while the site/app is open (no push server) */
let BBELL=new Set(LS.get("bdoct-bossbell",[])),BFIRED=new Set(LS.get("bdoct-bossfired",[]));
const bellBtn=(b,wide)=>`<button class="bell${BBELL.has(b.id)?" on":""}${wide?" wide":""}" data-bell="${b.id}" data-wide="${wide?1:""}" title="${BBELL.has(b.id)?"Notifications on — click to turn off":"Notify me 15 min before and when it spawns"}" aria-label="Notify ${esc(b.n)}">${BBELL.has(b.id)?"🔔":"🔕"}${wide?(BBELL.has(b.id)?" Notifications on":" Notify me"):""}</button>`;
async function bNotify(title,body,tag){try{if(!("Notification" in window)||Notification.permission!=="granted")return;
  const reg="serviceWorker" in navigator?await navigator.serviceWorker.getRegistration():null;
  if(reg)reg.showNotification(title,{body,tag,icon:"icon-192.png",badge:"icon-192.png"});else new Notification(title,{body,tag,icon:"icon-192.png"})}catch(e){}}
async function toggleBell(id){const b=BBY[id];if(!b)return;
  if(BBELL.has(id))BBELL.delete(id);else{
    if(!("Notification" in window)){alert("This browser can't show notifications. On iPhone, add the site to your Home Screen first.");return}
    if(Notification.permission==="default"){try{await Notification.requestPermission()}catch(e){}}
    if(Notification.permission!=="granted"){alert("Notifications are blocked for this site. Allow them in your browser's site settings, then try again.");return}
    try{if("serviceWorker" in navigator&&!(await navigator.serviceWorker.getRegistration()))await navigator.serviceWorker.register("sw.js")}catch(e){}
    BBELL.add(id)}
  LS.set("bdoct-bossbell",[...BBELL]);document.querySelectorAll(`[data-bell="${id}"]`).forEach(x=>x.outerHTML=bellBtn(b,!!x.dataset.wide))}
function bossTick(){const now=Date.now();document.querySelectorAll("[data-cd]").forEach(el=>{const t=+el.dataset.cd,s=cdTxt(t);if(el.textContent!==s)el.textContent=s;el.classList.toggle("up",t<=now&&t>now-BLIVE);el.classList.toggle("soon",t>now&&t-now<15*60000)});
  if(!BBELL.size)return;let ch=0;for(const {b,t} of bossSpawns()){if(!BBELL.has(b.id))continue;
    for(const [lead,msg] of [[15*60000,"spawns in 15 minutes"],[0,"has spawned!"]]){const k=b.id+"@"+t+"-"+lead,due=t-lead;
      if(now>=due&&now<due+5*60000&&!BFIRED.has(k)){BFIRED.add(k);ch=1;bNotify(`${b.n} ${msg}`,`${b.at} · ${lTime(t)}`,k)}}}
  if(ch){BFIRED=new Set([...BFIRED].filter(k=>+k.split("@")[1].split("-")[0]>now-864e5));LS.set("bdoct-bossfired",[...BFIRED])}}
setInterval(bossTick,1000);
if(BBELL.size&&"serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
function bossList(){const cur=location.hash.slice(1);const L=BOSS.map(b=>[b,bNext(b)]).sort((a,c)=>(a[1]?a[1].t:9e15)-(c[1]?c[1].t:9e15));
  return `<div class="hint">Next spawns · your time zone</div>`+L.map(([b,nx])=>`<div class="row ${"boss-"+b.id===cur?"on":""}" data-go="boss-${b.id}">${bBadge(b)}<span class="nm" style="color:${b.c}">${esc(b.n)}</span><span class="sub">${nx?cdEl(nx.t):""}</span></div>`).join("")}
function bossWeek(){const now=Date.now(),L=bossSpawns().filter(x=>x.t>=now-BLIVE&&x.t<now-BLIVE+7*864e5);
  const days=[1,2,3,4,5,6,0],DN=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],grid={};
  L.forEach(({b,t})=>{const d=new Date(t),k=d.getHours()*60+d.getMinutes();((grid[k]??={})[d.getDay()]??=[]).push(b)});
  const rows=Object.keys(grid).map(Number).sort((a,b)=>a-b);
  return `<div class="tscroll"><table class="gtab btab"><thead><tr><th></th>${days.map(d=>`<th>${DN[d]}</th>`).join("")}</tr></thead><tbody>${rows.map(k=>`<tr><th>${String(Math.floor(k/60)).padStart(2,"0")}:${String(k%60).padStart(2,"0")}</th>${days.map(d=>`<td>${(grid[k][d]||[]).map(b=>`<a href="#boss-${b.id}" style="color:${b.c}">${esc(b.n)}</a>`).join("<br>")||`<span class="note">–</span>`}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}
function renderBosses(id){const v=$("#view"),b=BBY[id],now=Date.now();
  if(!b){const L=bossSpawns().filter(x=>x.t>now-BLIVE),first=L[0],grp=first?L.filter(x=>x.t===first.t):[];
    v.innerHTML=`<div class="home"><h2>Boss Timer</h2><p class="note">EU server world bosses, in your time zone (${esc(Intl.DateTimeFormat().resolvedOptions().timeZone||"local")}). Tap 🔕 to get a notification 15 minutes before and when that boss spawns.</p>
    ${first?`<div class="bnext"><small>${first.t<=now?"Up now":"Next spawn"} · ${esc(lWhen(first.t))}</small><div class="bnrow">${grp.map(x=>`<a href="#boss-${x.b.id}">${bBadge(x.b,1)}<b style="color:${x.b.c}">${esc(x.b.n)}</b></a>`).join("")}</div>${cdEl(first.t,"big")}</div>`:""}
    <div class="acts"><button class="pri" data-bossmap>☠ Bosses on the map</button></div>
    <h3>Coming up</h3><div class="bup">${L.slice(0,12).map(({b,t})=>`<div class="bu">${bBadge(b)}<a href="#boss-${b.id}" style="color:${b.c}">${esc(b.n)}</a><span class="note">${esc(lWhen(t))}</span>${cdEl(t)}${bellBtn(b)}</div>`).join("")}</div>
    <h3>This week</h3>${bossWeek()}
    <p class="note">Schedule: garmoth.com Boss Timer (EU). Notifications only work while this site or the app is open.</p></div>`;return}
  const L=bossSpawns().filter(x=>x.b===b&&x.t<now-BLIVE+7*864e5),nx=L[0];
  v.innerHTML=`<div class="tip">${bBadge(b,1)}<div><h2 style="color:${b.c}">${esc(b.n)}</h2><div class="meta"><span class="chip">${esc(b.at)}</span><span class="chip">${b.s.length}× a week</span></div></div></div>
   ${nx?`<div class="bnext"><small>${nx.t<=now?"Up now":"Next spawn"} · ${esc(lWhen(nx.t))}</small>${cdEl(nx.t,"big")}</div>`:""}
   <div class="acts">${bellBtn(b,1)}<button class="pri" data-bossmap="${b.id}">☠ Show on map</button></div>
   <h3>Weekly spawns (your time)</h3><div class="bup">${L.map(({t})=>`<div class="bu"><span>${esc(lDay(t))}</span><b>${esc(lTime(t))}</b>${cdEl(t)}</div>`).join("")}</div>
   <p class="note">Schedule: garmoth.com Boss Timer (EU).</p>`}
function openBossMap(id){const b=BBY[id];MAP.boss=true;LS.set("bdoct-mapboss",true);openMap([],b?b.n:"");
  const go=()=>{if($("#mapWrap").hidden)return;if(!MAP.meta)return setTimeout(go,100);const el=mapEl();$("#mapTitle").textContent=b?b.n+" — spawn":"World bosses";$("#mapInfo").textContent=b?b.at:BOSS.length+" bosses";
    if(b){MAP.cx=b.x;MAP.cz=b.z;MAP.k=Math.max(kMin(),Math.min(kMax()/8,el.clientWidth/250000));bossPop(b.id)}
    else{const xs=BOSS.map(b=>b.x),zs=BOSS.map(b=>b.z),a=Math.min(...xs),c=Math.max(...xs),d=Math.min(...zs),f=Math.max(...zs);MAP.cx=(a+c)/2;MAP.cz=(d+f)/2;MAP.k=Math.max(kMin(),Math.min(el.clientWidth/((c-a)*1.15+80000),el.clientHeight/((f-d)*1.15+80000)))}
    redraw()};go()}
function bossPop(id){const b=BBY[id],nx=b&&bNext(b);if(!b)return;
  $("#mapPop").innerHTML=`<b style="color:${b.c}">☠ ${esc(b.n)}</b><p class="note">${esc(b.at)}${nx?`<br>${nx.t<=Date.now()?"Up now":"Next"}: ${esc(lWhen(nx.t))} · ${cdEl(nx.t)}`:""}</p><div class="acts">${bellBtn(b,1)}<a class="pri" href="#boss-${b.id}" data-close>Open timer</a></div>`;$("#mapPop").hidden=false}
