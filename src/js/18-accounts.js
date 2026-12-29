/* ================= ACCOUNTS (login, register with 2FA, suggestions) ================= */
%%QR%%
let ME=null,authMode="login",pending=null;
const api=(path,body)=>fetch(`/api/${path}`,body?{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),credentials:"same-origin"}:{credentials:"same-origin"})
  .then(async r=>{let d={};try{d=await r.json()}catch(e){d={error:"The account service isn't available here — use the website."}}if(!r.ok)throw Object.assign(new Error(d.error||"Something went wrong."),{data:d});return d});
const SCHEMA=%%SCHEMA%%;/* shared/schema.json: the same lists the server checks against */
const CLASSES=SCHEMA.classes;
const clsSlug=c=>String(c||"").toLowerCase().replace(/\s+/g,"-");
function paintMe(){const b=$("#authBtn"),mb=$("#mnMe");if(mb){const c=ME&&ME.cls;mb.innerHTML=c?`<img src="/classes/${clsSlug(c)}.webp" alt="" data-oe="user">`:`<i class="mi" style="--mi:url(/ui/mn-me.png)"></i>`;mb.classList.toggle("on",!!ME)}$("#auStats").hidden=!(ME&&ME.admin);$("#auDon").innerHTML=ME&&ME.donor?" "+donTag():"";$("#auDonTip").hidden=!!(ME&&ME.donor);setTimeout(paintAds);if(!ME){b.textContent="Log in / Register";return}
  const c=ME.cls||"";b.innerHTML=(c?`<img class="clsic" src="/classes/${clsSlug(c)}.webp" alt="" data-oe="user">`:"👤")+" "+esc(ME.nick||"Set a nickname")+(ME.donor?" "+donTag():"");b.title=c?CLASSES.find(x=>x.toLowerCase()===c)||"":""}
/* writes only real changes, so two windows (app + overlay) don't wake each other up for nothing */
const lsPut=(k,v)=>{const t=JSON.stringify(v);if(localStorage.getItem(k)!==t)localStorage.setItem(k,t)};
/* another window of the site (the app's overlay, another tab) logged in/out or saved gear: follow it */
addEventListener("storage",e=>{if(e.key==="bdoct-gear"||e.key==="bdoct-skills"||e.key===null){clearTimeout(window.__lsT);window.__lsT=setTimeout(()=>api("me").then(d=>{const u=d.user;if((u&&u.key)!==(ME&&ME.key)||u)setUser(u)}).catch(()=>{}),300)}});
/* the one place that switches accounts: the profile, skills and gear always belong to who is logged in */
const hasGear=g=>!!(g&&((g.eq&&Object.keys(g.eq).length)||g.life||g.ap||g.dp));
/* My recipes (★) follow the account: the server list and this browser's list are merged on login */
function saveFavs(){if(ME)api("favs",{favs:fav.slice(0,300)}).catch(()=>{})}
function mergeFavs(u){if(!u||!Array.isArray(u.favs))return;const all=[...new Set([...fav,...u.favs])].slice(0,300);const grew=all.length!==u.favs.length;fav=all;LS.set("bdoct-fav",fav);if(grew)saveFavs()}
function setUser(u,off){ME=u||null;setTimeout(offGive,500);if(!off)LS.set("bdoct-in",ME?1:0);paintMe();mergeFavs(ME);cdUser(ME,off);jnUser(ME,off);pfUser(ME,off);
  if(!ME){setSkills({});MYGEAR={ap:0,dp:0};try{localStorage.removeItem("bdoct-gear")}catch(e){}try{lifeLoad()}catch(e){}(listDirty(),render());return}
  setSkills(ME.skills||{});
  /* the server copy wins; the local copy is kept only if it is this account's and the server has none yet */
  setGear(hasGear(ME.gear)||MYGEAR._u!==ME.key?ME.gear:MYGEAR)}
/* only a browser that logged in here asks the server who it is (bdoct-in: 1 logged in, 0 not; unknown on the first visit after this change) */
(LS.get("bdoct-in",null)===0?Promise.resolve({user:null}):LS.get("bdoct-in",null)===null?startIn().then(i=>i===0?{user:null}:api("me")):api("me")).catch(()=>({user:null,off:1})).then(d=>setUser(d.user,d.off)).catch(()=>{});
function setAuthMode(m){authMode=m;pending=null;document.querySelectorAll("[data-am]").forEach(b=>b.classList.toggle("on",b.dataset.am===m));
  const reg=m==="register",rst=m==="reset";document.querySelector('[data-am="reset"]').hidden=!rst;
  $("#auPass2L").hidden=!reg;$("#auNickL").hidden=!reg;$("#auMailL").hidden=!(reg||rst);$("#auQR").hidden=true;$("#auCodeL").hidden=true;$("#auECodeL").hidden=true;$("#auNewPL").hidden=true;
  $("#auUser").closest("label").hidden=rst;$("#auPass").closest("label").hidden=rst;$("#auUser").required=$("#auPass").required=!rst;$("#auForgot").hidden=m!=="login";
  $("#auUser").disabled=$("#auPass").disabled=$("#auMail").disabled=false;$("#auMail").required=rst;$("#auMail").value=$("#auECode").value=$("#auNewP").value=$("#auCode").value="";$("#au2fa").checked=true;
  $("#auPass").autocomplete=reg?"new-password":"current-password";$("#auGo").textContent=m==="login"?"Log in":rst?"Send code":"Create account";paint2fa();
  $("#auMsg").textContent=reg?"Password: at least 10 characters.":rst?"Type the e-mail of your account. We'll send a code to set a new password.":""}
function paint2fa(){const reg=authMode==="register"&&!pending,has=!!$("#auMail").value.trim();$("#au2faL").hidden=!reg;const c=$("#au2fa");
  if(!has){c.checked=true;c.disabled=true;$("#au2faWhy").textContent="— required when you don't add an e-mail"}else{c.disabled=false;$("#au2faWhy").textContent="— optional with an e-mail"}}
$("#auMail").addEventListener("input",paint2fa);
$("#auForgot").addEventListener("click",e=>{e.preventDefault();setAuthMode("reset");$("#auMail").focus()});
const LS_NAMES=SCHEMA.lifeSkills;
const LS_RANKS=[["Beginner",10],["Apprentice",10],["Skilled",10],["Professional",10],["Artisan",10],["Master",30],["Guru",100]];
function lvToN(s){const m=String(s||"").trim().match(/^(\w+)\s*(\d+)?/);if(!m)return 0;let base=0;for(const[r,n]of LS_RANKS){if(r.toLowerCase()===m[1].toLowerCase())return base+Math.max(1,Math.min(n,+(m[2]||1)));base+=n}return 0}
function nToLv(n){for(const[r,c]of LS_RANKS){if(n<=c)return r+" "+n;n-=c}return "Guru 100"}
let MYGEAR={ap:0,dp:0};try{MYGEAR=Object.assign(MYGEAR,JSON.parse(localStorage.getItem("bdoct-gear")||"{}"))}catch(e){}
setTimeout(()=>{try{lifeLoad()}catch(e){}},0);
function setGear(g){MYGEAR=Object.assign({ap:0,dp:0},g||{});if(ME)MYGEAR._u=ME.key;try{lifeLoad()}catch(e){}try{lsPut("bdoct-gear",MYGEAR)}catch(e){}syncGearAP().then(ch=>{if(!ch)(listDirty(),render())})}
/* AP/DP always come from the saved gear (displayed AP = higher of AP and AAP); fixes old manual totals */
/* gear.json is big (2.6 MB): only recount when the gear data changed since the totals were saved */
async function syncGearAP(){const eq=MYGEAR&&MYGEAR.eq;if(!ME||!eq||!Object.keys(eq).length||MYGEAR.gv==="%%GEARFILE%%")return false;await loadGear();const T=gearCalc(MYGEAR);
  const ap=Math.round(Math.max(T.ap,T.aap)),dp=Math.round(T.dp),sap=gSap(T);if(ap===MYGEAR.ap&&dp===MYGEAR.dp&&JSON.stringify(sap)===JSON.stringify(MYGEAR.sap)){MYGEAR.gv="%%GEARFILE%%";try{lsPut("bdoct-gear",MYGEAR)}catch(e){}return false}MYGEAR=Object.assign({},MYGEAR,{ap,dp,sap,gv:"%%GEARFILE%%"});try{lsPut("bdoct-gear",MYGEAR)}catch(e){}(listDirty(),render());
  if(ME)api("gear",{gear:MYGEAR}).then(d=>{ME.gear=d.gear}).catch(()=>{});return true}
let SKILLS={};try{SKILLS=JSON.parse(localStorage.getItem("bdoct-skills")||"{}")||{}}catch(e){}
function setSkills(o){SKILLS=o||{};try{lsPut("bdoct-skills",SKILLS)}catch(e){}const id=location.hash.slice(1);if(DB[id])renderItem(id)}
function skillChip(r){if(!r||!r.lv)return "";const need=lvToN(r.lv),key=String(r.sk||"").toLowerCase(),have=SKILLS[key];
  if(!need||!have)return `<span class="chip">${esc(r.lv)}</span>`;const ok=have>=need;
  return `<span class="chip ${ok?"lvok":"lvno"}" title="Your ${esc(r.sk)}: ${esc(nToLv(have))}">${esc(r.lv)} ${ok?"✓":"✗"}</span>`}
function paintSkills(){$("#auSkills").innerHTML=LS_NAMES.map(n=>{const k=n.toLowerCase(),v=SKILLS[k]||0;let rank="",lvl="";if(v){const t=nToLv(v).split(" ");rank=t[0];lvl=t[1]}
  return `<label class="sk" data-k="${k}"><span>${n}</span><select><option value="">—</option>${LS_RANKS.map(([r])=>`<option ${r===rank?"selected":""}>${r}</option>`).join("")}</select><input type="number" min="1" value="${lvl}" placeholder="lv"><input class="pct" type="number" min="0" max="99.999" step="0.01" value="${(LIFE.pct||{})[k]||""}" placeholder="%" title="How far into the level you are (the % shown in the game)"></label>`}).join("");
  $("#auSkills").querySelectorAll(".sk").forEach(l=>{const sel=l.querySelector("select"),inp=l.querySelector("input");const fix=()=>{const c=(LS_RANKS.find(x=>x[0]===sel.value)||[0,10])[1];inp.max=c;if(sel.value&&!inp.value)inp.value=1;if(+inp.value>c)inp.value=c;if(!sel.value)inp.value=""};sel.addEventListener("change",fix);inp.addEventListener("change",fix)})}
function readPct(){const o={};$("#auSkills").querySelectorAll(".sk").forEach(l=>{const v=+(l.querySelector(".pct")||{}).value;if(v>0)o[l.dataset.k]=Math.min(99.999,Math.round(v*1000)/1000)});return o}
function readSkills(){const o={};$("#auSkills").querySelectorAll(".sk").forEach(l=>{const r=l.querySelector("select").value,v=+l.querySelector("input").value||1;if(r){const n=lvToN(r+" "+v);if(n)o[l.dataset.k]=n}});return o}
function openAuth(){$("#authDlg").classList.add("open");const inn=!!ME;$("#authForm").hidden=inn;$("#auIn").hidden=!inn;document.querySelector("#authDlg>div>.atabs").style.display=inn?"none":"";
  if(inn){secStep=null;paintSec();$("#delCodeL").hidden=!ME.twofa;$("#delMsg").textContent="";lifeLoad();paintCls();paintSkills();paintLife();$("#auSkMsg").textContent="";$("#lMsg").textContent="";$("#auName").textContent=ME.nick||"(no nickname yet)";$("#auNick2").value=ME.nick||"";$("#auNickMsg").textContent=ME.nick?"":"Pick a nickname so your login name stays private."}else{setAuthMode(authMode);$("#auUser").focus()}}
$("#authBtn").addEventListener("click",openAuth);
$("#authX").addEventListener("click",()=>$("#authDlg").classList.remove("open"));
function paintCls(){const cur=ME.cls||"";$("#auClsName").textContent=cur?CLASSES.find(x=>x.toLowerCase()===cur)||"":"None picked yet.";
  $("#auCls").innerHTML=[...CLASSES].sort().map(c=>`<button type="button" data-cls="${c.toLowerCase()}" class="${c.toLowerCase()===cur?"on":""}" title="${c}"><img src="/classes/${clsSlug(c)}.webp" alt="${c}"></button>`).join("")}
$("#auCls").addEventListener("click",async e=>{const b=e.target.closest("[data-cls]");if(!b)return;const v=b.classList.contains("on")?"":b.dataset.cls;
  try{const d=await api("class",{cls:v});ME.cls=d.cls;paintMe();paintCls()}catch(err){$("#auSkMsg").textContent=err.message}});
$("#authX2").addEventListener("click",()=>$("#authDlg").classList.remove("open"));
$("#auSkSave").addEventListener("click",async()=>{const m=$("#auSkMsg");try{const d=await api("skills",{skills:readSkills()});ME.skills=d.skills;setSkills(d.skills);LIFE.pct=readPct();
  const g=await api("gear",{gear:Object.assign({},MYGEAR,{life:Object.assign({},(MYGEAR&&MYGEAR.life)||{},{pct:LIFE.pct})})});if(g&&g.gear)setGear(g.gear);paintLife();m.textContent="Saved.";(listDirty(),render())}catch(e){m.textContent=e.message}});
$("#lSave").addEventListener("click",async()=>{const m=$("#lMsg");try{const g=await api("gear",{gear:Object.assign({},MYGEAR,{life:Object.assign({},LIFE,{pct:((MYGEAR&&MYGEAR.life)||{}).pct||{}})})});if(g&&g.gear)setGear(g.gear);paintLife();m.textContent="Saved.";(listDirty(),render())}catch(e){m.textContent=e.message}});
$("#lGear").addEventListener("click",e=>{const b=e.target.closest("[data-ls]");if(b){lPickSlot=b.dataset.ls;openLifeSet("lpick")}});
$("#lGear").addEventListener("change",e=>{if(e.target.id==="lAct"){LIFE.act=e.target.value;paintLife()}});
$("#lXs").addEventListener("click",e=>{const b=e.target.closest("[data-lx]");if(b)openLifeSet(b.dataset.lx)});
$("#auSkills").addEventListener("input",()=>paintLifeSum());$("#auSkills").addEventListener("change",()=>paintLifeSum());
document.querySelectorAll("[data-am]").forEach(b=>b.addEventListener("click",()=>setAuthMode(b.dataset.am)));
$("#authForm").addEventListener("submit",async e=>{e.preventDefault();const u=$("#auUser").value.trim(),p=$("#auPass").value,c=$("#auCode").value.trim(),ec=$("#auECode").value.trim(),mail=$("#auMail").value.trim(),msg=$("#auMsg");msg.textContent="…";
  const done=()=>{paintMe();$("#authDlg").classList.remove("open");$("#auPass").value=$("#auPass2").value=$("#auCode").value=$("#auECode").value="";pending=null;msg.textContent=""};
  try{
    if(authMode==="login"){try{const d=await api("login",{username:u,password:p,code:c});setUser(d.user);done()}
      catch(err){if(err.data&&err.data.need2fa){$("#auCodeL").hidden=false;$("#auCode").focus();msg.textContent=err.message;return}throw err}return}
    if(authMode==="reset"){
      if(!pending){await api("reset/start",{email:mail});pending={reset:1};$("#auMail").disabled=true;$("#auECodeL").hidden=false;$("#auNewPL").hidden=false;$("#auGo").textContent="Set new password";msg.textContent="If that e-mail belongs to an account, a code is on its way (check spam too).";$("#auECode").focus();return}
      const d=await api("reset/finish",{email:mail,code:ec,password:$("#auNewP").value});setAuthMode("login");$("#auUser").value=d.username||"";$("#auNewP").value="";$("#auECode").value="";
      msg.textContent="Password changed. Log in with the new one"+(d.twofa?" and your authenticator code.":".");$("#auPass").focus();return}
    if(!pending){if(p!==$("#auPass2").value)throw new Error("The passwords don't match.");
      const d=await api("register",{username:u,password:p,nickname:$("#auNick").value,email:mail,twofa:$("#au2fa").checked});pending=d;
      const steps=[];if(d.uri)steps.push("scan the QR code with your authenticator app and type the 6-digit code it shows");if(d.email)steps.push("type the code we sent to your e-mail (check spam too)");
      $("#auQR").innerHTML=`<p class="note"><b>Step 2 of 2.</b> ${steps.join(", and ")}.</p>`+(d.uri?`<div class="qr">${QR.svg(d.uri,4)}</div><p class="note">Can't scan? Enter this key by hand: <code>${esc(d.secret.replace(/(.{4})/g,"$1 ").trim())}</code></p>`:"");
      $("#auQR").hidden=false;$("#auCodeL").hidden=!d.uri;$("#auECodeL").hidden=!d.email;$("#auPass2L").hidden=true;$("#auNickL").hidden=true;$("#auMailL").hidden=true;$("#au2faL").hidden=true;$("#auUser").disabled=$("#auPass").disabled=true;
      $("#auGo").textContent="Confirm and log in";msg.textContent="";$("#auCode").value=$("#auECode").value="";(d.uri?$("#auCode"):$("#auECode")).focus();return}
    const d=await api("register/confirm",{username:u,password:p,code:c,ecode:ec});setUser(d.user);done()}
  catch(err){msg.textContent=err.message}});
/* profile: e-mail and 2FA */
let secStep=null;
function paintSec(){const box=$("#auSec");if(!box||!ME)return;
  const mailTxt=ME.email?`${esc(ME.email)} ${ME.emailOk?'<span class="chip lvok">confirmed</span>':'<span class="chip">not confirmed</span>'}`:'<span class="note">none</span>';
  box.innerHTML=`<p>E-mail: ${mailTxt}</p>
  ${secStep==="mail2"?`<div class="gearset"><label>Code sent to the e-mail<input id="secCode" inputmode="numeric" maxlength="6"></label></div><div class="acts"><button class="pri" data-sec="mailok">Confirm e-mail</button><button data-sec="cancel">Cancel</button></div>`
   :secStep==="mail"?`<div class="gearset"><label>${ME.email?"New e-mail":"E-mail"}<input id="secMail" type="email" maxlength="120" autocomplete="email"></label><label>Your password<input id="secPass" type="password" autocomplete="current-password"></label></div><div class="acts"><button class="pri" data-sec="mailsend">Send code</button><button data-sec="cancel">Cancel</button></div>`
   :`<div class="acts"><button data-sec="mail">${ME.email?"Change e-mail":"Add e-mail"}</button></div>`}
  <p>2FA (authenticator app): ${ME.twofa?'<span class="chip lvok">on</span>':'<span class="chip">off</span>'}</p>
  ${secStep==="off"?`<div class="gearset"><label>Authenticator code<input id="secCode" inputmode="numeric" maxlength="6"></label></div><div class="acts"><button class="pri" data-sec="offok">Turn off 2FA</button><button data-sec="cancel">Cancel</button></div>`
   :secStep&&secStep.uri?`<p class="note">Scan this QR code with your authenticator app, then type the code it shows.</p><div class="qr">${QR.svg(secStep.uri,4)}</div><p class="note">Key: <code>${esc(secStep.secret.replace(/(.{4})/g,"$1 ").trim())}</code></p><div class="gearset"><label>Authenticator code<input id="secCode" inputmode="numeric" maxlength="6"></label></div><div class="acts"><button class="pri" data-sec="onok">Turn on 2FA</button><button data-sec="cancel">Cancel</button></div>`
   :ME.twofa?(ME.emailOk?`<div class="acts"><button data-sec="off">Turn off 2FA</button></div>`:`<p class="note">2FA is required while your account has no confirmed e-mail.</p>`)
   :`<div class="acts"><button data-sec="on">Turn on 2FA</button></div>`}
  <p class="note" id="secMsg"></p>`}
$("#auSec").addEventListener("click",async e=>{const b=e.target.closest("[data-sec]");if(!b)return;const k=b.dataset.sec,m=()=>$("#secMsg"),v=id=>($("#"+id)||{}).value||"";
  try{if(k==="cancel"){secStep=null;paintSec();return}
    if(k==="mail"||k==="off"){secStep=k;paintSec();return}
    if(k==="mailsend"){await api("email",{email:v("secMail"),password:v("secPass")});secStep="mail2";paintSec();m().textContent="Code sent — check your inbox (and spam).";return}
    if(k==="mailok"){const d=await api("email/confirm",{code:v("secCode")});ME=d.user;secStep=null;paintSec();m().textContent="E-mail confirmed.";return}
    if(k==="offok"){const d=await api("2fa/off",{code:v("secCode")});ME=d.user;secStep=null;paintSec();m().textContent="2FA is off. Your e-mail keeps the account recoverable.";return}
    if(k==="on"){secStep=await api("2fa/on",{});paintSec();return}
    if(k==="onok"){const d=await api("2fa/on",{code:v("secCode")});ME=d.user;secStep=null;paintSec();m().textContent="2FA is on.";return}}
  catch(err){m().textContent=err.message}});
$("#auNickSave").addEventListener("click",async()=>{try{const d=await api("nickname",{nickname:$("#auNick2").value});ME=d.user;paintMe();$("#auName").textContent=ME.nick;$("#auNickMsg").textContent="Saved."}catch(e){$("#auNickMsg").textContent=e.message}});
$("#auOut").addEventListener("click",()=>api("logout",{}).finally(()=>{setUser(null);$("#authDlg").classList.remove("open")}));
$("#authDlg").addEventListener("click",e=>{if(e.target.closest("[data-close-auth]"))$("#authDlg").classList.remove("open")});
$("#auStats").addEventListener("click",()=>{$("#authDlg").classList.remove("open");location.hash="#stats"});
/* ---- visit stats: each page shown (after 1.5s) waits in this browser (bdoct-hq, shared with the stand-alone pages, src/pages.js).
   Opening the site takes the list along with /api/start (hitBody). Otherwise it goes out on its own when 10 minutes passed since the last
   time and 8 pages wait (or 40 at any time); fewer stay saved for the next visit. A random id this browser keeps; no IP is stored */
const HITWAIT=6e5;let hitT=0;function trackHit(){if(new URLSearchParams(location.search).has("overlay"))return;clearTimeout(hitT);hitT=setTimeout(()=>{
  const h=location.hash.slice(1).replace(/^share\/.*/,"share");const k=h||"tab:"+tab;if(h==="stats")return;if(k===HIT1){HIT1="";return}const q=LS.get("bdoct-hq",[]);q.push(k);LS.set("bdoct-hq",q.slice(-80));if(q.length>=40)flushHits(1)},1500)}
function hitBody(first){const q=LS.get("bdoct-hq",[]);if(first)q.push(first);
  let v=LS.get("bdoct-vid","");if(!v){v=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,"0")).join("");LS.set("bdoct-vid",v)}
  LS.set("bdoct-hq",q.slice(50));LS.set("bdoct-hq-at",Date.now());return JSON.stringify({v,ps:q.slice(0,50),app:!!(window.BDOCT_APP)})}
function flushHits(now){const n=LS.get("bdoct-hq",[]).length;if(!n||(now!==1&&(n<8||Date.now()-LS.get("bdoct-hq-at",0)<HITWAIT)))return;
  try{fetch("/api/hit",{method:"POST",headers:{"content-type":"application/json"},credentials:"same-origin",keepalive:true,body:hitBody()}).catch(()=>{})}catch(e){}}
setInterval(flushHits,6e4);addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flushHits()});addEventListener("pagehide",flushHits);
let statDays=30;
async function renderStats(){const v=$("#view");if(!ME||!ME.admin){v.innerHTML=`<h2>Site stats</h2><p class="note">Only the site admin can see this — log in first.</p>`;return}
  v.innerHTML=`<h2>Site stats</h2><p class="note">Loading…</p>`;let d;flushHits(1);try{d=await api("stats?days="+statDays)}catch(e){v.innerHTML=`<h2>Site stats</h2><p class="note">${esc(e.message)}</p>`;return}
  const T=d.total||{},mx=Math.max(1,...d.daily.map(r=>r.visitors)),flag=c=>/^[A-Z]{2}$/.test(c)?String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))):"🏳";
  const pname=p=>{if(/^grind-\d+$/.test(p)){const sp=GG&&GG.spots.find(s=>s.id===+p.slice(6));return "⚔ "+(sp?sp.n:p)}if(p.startsWith("tab:"))return "Tab: "+p.slice(4);if(p.startsWith("page:"))return "Page: /"+p.slice(5).replace(/:/g,"/");if(p==="home")return "Home";return DB[p]?nm(p):p};
  const plink=p=>DB[p]||/^grind-\d+$/.test(p)?`<a href="#${esc(p)}">${esc(pname(p))}</a>`:esc(pname(p));
  const dt=t=>t?new Date(t).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",year:"2-digit",hour:"2-digit",minute:"2-digit"}):"—";
  const sum=(a,k)=>a.reduce((n,r)=>n+(r[k]||0),0);
  v.innerHTML=`<h2>Site stats</h2>
  <div class="acts">${[1,7,30,90,365].map(n=>`<button class="${n===statDays?"pri":""}" data-sdays="${n}">${n===1?"Today":"Last "+n+" days"}</button>`).join("")}</div>
  <div class="stcards">
    <div><b>${fmt(T.visitors||0)}</b><span>visitors</span></div><div><b>${fmt(T.views||0)}</b><span>page views</span></div>
    <div><b>${fmt(d.returning||0)}</b><span>came back on another day</span></div><div><b>${fmt(T.members||0)}</b><span>logged-in members</span></div>
    ${d.src.map(r=>`<div><b>${fmt(r.visitors)}</b><span>${r.src==="app"?"in the app":"on the website"}</span></div>`).join("")}
    ${d.dev.map(r=>`<div><b>${fmt(r.visitors)}</b><span>${r.dev==="mobile"?"on phones":"on computers"}</span></div>`).join("")}
  </div>
  <h3>Visitors per day</h3>${d.daily.length?`<div class="stbars">${d.daily.map(r=>`<div title="${r.day}: ${r.visitors} visitors, ${r.views} views, ${r.app} in the app, ${r.members} members"><i style="height:${(r.visitors/mx*100).toFixed(1)}%"></i><span>${r.day.slice(8)}/${r.day.slice(5,7)}</span></div>`).join("")}</div>`:`<p class="note">No visits yet in this period.</p>`}
  ${d.daily.length?`<table class="ntab"><tr><th>Day</th><th>Visitors</th><th>Views</th><th>App</th><th>Phone</th><th>Members</th></tr>${d.daily.slice().reverse().map(r=>`<tr><td>${r.day.split("-").reverse().join("/")}</td><td class="n">${r.visitors}</td><td class="n">${r.views}</td><td class="n">${r.app}</td><td class="n">${r.mobile}</td><td class="n">${r.members}</td></tr>`).join("")}</table>`:""}
  <h3>Countries</h3><table class="ntab"><tr><th>Country</th><th>Visitors</th><th>Views</th></tr>${d.countries.map(r=>`<tr><td>${flag(r.cc)} ${esc(r.cc)}</td><td class="n">${r.visitors}</td><td class="n">${r.views}</td></tr>`).join("")}</table>
  <h3>Most opened pages</h3><table class="ntab"><tr><th>#</th><th>Page</th><th>Views</th></tr>${d.pages.map((r,i)=>`<tr><td>${i+1}</td><td>${plink(r.page)}</td><td class="n">${r.views}</td></tr>`).join("")}</table>
  ${d.donations?`<p class="note">Donations: <b>${d.donations.n}</b> · <b>$${(d.donations.cents/100).toFixed(2)}</b> total (before Stripe fees)</p>`:""}<h3>Members (${d.users.length})</h3><table class="ntab"><tr><th>Nickname</th><th>Created</th><th>Last seen</th><th>Days active</th><th>Views</th><th>Donated</th></tr>${d.users.map(u=>`<tr><td>${esc(u.name)}${u.active?"":" <span class=\"note\">(not confirmed)</span>"}</td><td>${dt(u.created)}</td><td>${dt(u.last_seen)}</td><td class="n">${u.days||0}</td><td class="n">${u.views||0}</td><td>${u.donated?"$"+(u.donated/100).toFixed(2):""}</td></tr>`).join("")}</table>
  <h3>Ancient Adventurer — shared questions</h3><div id="aiShared"><p class="note">Loading…</p></div>
  <h3>Ancient Adventurer — questions it couldn't answer</h3><div id="aiLogs"><p class="note">Loading…</p></div>
  <p class="note">Counted since this report was added. Visitors are told apart by a random id their browser keeps, so one person on two devices counts twice; no IP or personal data is stored. Days are Brasília time.</p>`;
  v.querySelectorAll("[data-sdays]").forEach(b=>b.onclick=()=>{statDays=+b.dataset.sdays;renderStats()});aiSharedView();aiLogsView()}
/* the questions players agreed to share, to train the assistant (20b3-ai-share.js) */
async function aiSharedView(){const box=$("#aiShared");if(!box)return;let d;try{d=await fetch("/api/ai-share",{credentials:"same-origin"}).then(r=>r.json())}catch(e){box.innerHTML=`<p class="note">${esc(e.message)}</p>`;return}
  const T=d.total||{};if(!T.n){box.innerHTML=`<p class="note">None yet. They come from players who chose to share in the app.</p>`;return}
  const look=r=>{if(r.src==="rules")return [r.kind,r.ent].filter(Boolean).join(": ");try{return JSON.parse(r.tools||"[]").map(t=>t.name+" "+Object.values(t.args||{}).join(" ")).join(", ")}catch{return ""}};
  box.innerHTML=`<p class="note"><b>${fmt(T.n)}</b> questions · answered by the app ${fmt(T.rules||0)} · by the free AI ${fmt(T.ai||0)} · not answered ${fmt(T.none||0)} · 👍 ${fmt(T.up||0)} · 👎 ${fmt(T.down||0)}</p>
  <div class="acts"><button id="aiShDl">Download all</button></div><div style="overflow-x:auto"><table class="ntab"><tr><th>Question</th><th>Lang</th><th>Answered by</th><th>Looked up</th><th>Helped</th><th>Day</th></tr>${d.rows.map(r=>`<tr><td>${esc(r.q)}</td><td>${esc(r.lang)}</td><td>${r.src==="rules"?"App":r.src==="ai"?"Free AI":"—"}</td><td>${esc(look(r)||"—")}</td><td>${r.vote===1?"👍":r.vote===-1?"👎":""}</td><td>${r.day.split("-").reverse().join("/")}</td></tr>`).join("")}</table></div>`;
  $("#aiShDl").onclick=async()=>{const b=await fetch("/api/ai-share?all=1",{credentials:"same-origin"}).then(r=>r.blob()),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="ancient-adventurer-questions.jsonl";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}}
/* the AI's "Send log" questions, the same question counted once (most asked first) */
async function aiLogsView(){const box=$("#aiLogs");if(!box)return;let d;try{d=await fetch("/api/ai-logs",{credentials:"same-origin"}).then(r=>r.json())}catch(e){box.innerHTML=`<p class="note">${esc(e.message)}</p>`;return}
  const rows=d.rows||[];if(!rows.length){box.innerHTML=`<p class="note">No logs yet.</p>`;return}
  const G=new Map();rows.forEach(r=>{const k=r.q.toLowerCase().replace(/\s+/g," ").trim();const g=G.get(k)||{q:r.q,n:0,last:0,tools:new Set(),lang:r.lang,ids:[]};g.n++;g.last=Math.max(g.last,r.created);g.ids.push(r.id);
    try{JSON.parse(r.tools||"[]").forEach(t=>g.tools.add(t.name))}catch{}G.set(k,g)});
  const L=[...G.values()].sort((a,b)=>b.n-a.n||b.last-a.last);
  box.innerHTML=`<div class="acts"><button id="aiLogsCopy">Copy all</button><button id="aiLogsClr">Delete all</button></div><table class="ntab"><tr><th>Asked</th><th>Question</th><th>Lang</th><th>Tools it tried</th><th>Last</th></tr>${L.map(g=>`<tr><td class="n">${g.n}</td><td>${esc(g.q)}</td><td>${esc(g.lang||"")}</td><td>${esc([...g.tools].join(", ")||"—")}</td><td>${new Date(g.last).toLocaleDateString("pt-BR")}</td></tr>`).join("")}</table>`;
  $("#aiLogsCopy").onclick=()=>navigator.clipboard.writeText(L.map(g=>`${g.n}× ${g.q}  [${[...g.tools].join(", ")}]`).join("\n"));
  $("#aiLogsClr").onclick=async e=>{if(e.target.dataset.sure!=="1"){e.target.dataset.sure="1";e.target.textContent="Sure? Delete all";return}await fetch("/api/ai-logs",{method:"DELETE",credentials:"same-origin"});aiLogsView()}}
const when=t=>new Date(t).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});
async function loadSug(){const box=$("#sugList");box.innerHTML="";if(!ME)return;
  try{const d=await api("suggestions");if(!d.list.length)return;
    window.__sugList=d.list;
    box.innerHTML=`<h3>${d.admin?"All suggestions":"Your suggestions"} (${d.list.length})</h3>${d.admin?`<div class="acts"><button id="sugCopy">Copy open suggestions</button><span class="note" id="sugCopyMsg"></span></div>`:""}`+d.list.map(x=>`<div class="sug ${x.status}"><div class="sh"><b>${esc(x.name)}</b>${x.donor?" "+donTag():""}${x.guest?' <small class="gst">guest</small>':""}${x.item?` · <a href="#${esc(x.item)}" data-close-sug>${esc(nm(x.item))}</a>`:""}<small>${when(x.created)} · ${esc(x.status)}</small>${d.admin?`<span class="sa"><button data-st="done" data-id="${x.id}" title="Handled — removes it">Done</button><button data-st="rejected" data-id="${x.id}" title="Rejected — removes it">Reject</button></span>`:""}${x.mine?`<span class="sa"><button data-sedit="${x.id}">Edit</button><button data-sdel="${x.id}">Delete</button></span>`:""}</div><p data-stext="${x.id}">${esc(x.text)}</p></div>`).join("")}catch(e){}}
function openSug(){$("#sugDlg").classList.add("open");$("#sugGuest").hidden=!!ME;$("#sugName").value=LS.get("bdoct-guestname","");
$("#sugMsg").textContent="";loadSug();(ME||$("#sugName").value?$("#sugText"):$("#sugName")).focus()}
$("#sugBtn").addEventListener("click",openSug);
$("#sugX").addEventListener("click",()=>$("#sugDlg").classList.remove("open"));
$("#sugLogin").addEventListener("click",e=>{e.preventDefault();$("#sugDlg").classList.remove("open");openAuth()});
$("#sugSend").addEventListener("click",async()=>{const t=$("#sugText").value.trim();
  const body={text:t},pg=location.hash.slice(1);if(DB[pg])body.item=pg;if(!ME){body.name=$("#sugName").value.trim();body.website=$("#sugWeb").value;LS.set("bdoct-guestname",body.name)}
  try{await api("suggestions",body);$("#sugText").value="";$("#sugMsg").textContent="Thanks! Sent.";loadSug()}catch(e){$("#sugMsg").textContent=e.message}});
$("#sugList").addEventListener("click",async e=>{if(e.target.id==="sugCopy"){const L=(window.__sugList||[]).filter(x=>x.status==="new");
    const txt=L.map(x=>`#${x.id} ${x.name}${x.guest?" (guest)":""}${x.item?" — item: "+nm(x.item):""} — ${when(x.created)}\n${x.text}`).join("\n\n")||"(no open suggestions)";
    try{await navigator.clipboard.writeText(txt);$("#sugCopyMsg").textContent=`Copied ${L.length}.`}catch(err){$("#sugCopyMsg").textContent="Couldn't copy."}return}const b=e.target.closest("[data-st]");if(b){await api("suggestions/"+b.dataset.id,{status:b.dataset.st}).catch(()=>{});loadSug()}
  /* your own suggestion: fix it or take it back */
  const ed=e.target.closest("[data-sedit]");if(ed){const id=ed.dataset.sedit,p=$(`[data-stext="${id}"]`),x=(window.__sugList||[]).find(s=>String(s.id)===id);if(!p||!x)return;
    p.outerHTML=`<div class="sed" data-sbox="${id}"><textarea maxlength="2000" rows="4">${esc(x.text)}</textarea><div class="acts"><button data-ssave="${id}">Save</button><button data-scancel="1">Cancel</button><span class="note"></span></div></div>`;$(`[data-sbox="${id}"] textarea`).focus();return}
  const sv=e.target.closest("[data-ssave]");if(sv){const id=sv.dataset.ssave,box=$(`[data-sbox="${id}"]`);try{await api("suggestions/"+id,{text:box.querySelector("textarea").value});loadSug()}catch(err){box.querySelector(".note").textContent=err.message}return}
  if(e.target.closest("[data-scancel]")){loadSug();return}
  const dl=e.target.closest("[data-sdel]");if(dl){if(dl.dataset.sure){await api("suggestions/"+dl.dataset.sdel,{delete:1}).catch(()=>{});loadSug()}else{dl.dataset.sure=1;dl.textContent="Sure? Delete"}return}
  if(e.target.closest("[data-close-sug]"))$("#sugDlg").classList.remove("open")});

/* back / forward (the app has no browser buttons) — also mouse side buttons and Alt+arrows */
$("#navBack").addEventListener("click",()=>history.back());$("#navFwd").addEventListener("click",()=>history.forward());
addEventListener("mouseup",e=>{if(e.button===3){e.preventDefault();history.back()}if(e.button===4){e.preventDefault();history.forward()}});
addEventListener("keydown",e=>{if(e.altKey&&e.key==="ArrowLeft"){e.preventDefault();history.back()}if(e.altKey&&e.key==="ArrowRight"){e.preventDefault();history.forward()}});
