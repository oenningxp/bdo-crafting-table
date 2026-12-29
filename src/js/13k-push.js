/* ================= ALERTS WITH THE SITE CLOSED (Web Push) =================
   Boss, stock and coupon alerts are the account's; a device turns on getting them here. The server (worker/push.js) sends them, sw.js shows
   them. While it is on, this page doesn't show its own copy. The desktop app has no such service: it notifies while it runs, also in the tray.
   bdoct-push = {u: account, ep: address, at: last check}: kept on the device, because the permission is the device's. */
let PON=LS.get("bdoct-push",null),puBusy=0,puMsg="";
const puOk=()=>!window.BDOCT_APP&&"serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window;
const puOn=()=>!!PON&&!window.BDOCT_APP&&"Notification"in window&&Notification.permission==="granted";
const puIos=()=>/iPhone|iPad/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1;
function puText(){if(window.BDOCT_APP)return ["The app notifies you while it runs, also from the tray. For your phone: open bdocraft.com there, log in and turn on alerts on this same page.",""];
  if(!puOk())return [puIos()?"To get alerts on this device with the site closed: tap Share, then Add to Home Screen, and open the site from there.":"This browser can only notify you while the site is open.",""];
  if(puOn())return ["This device gets your alerts even with the site closed.","Turn off on this device"];
  return [ME?"Get your alerts on this device even with the site closed.":"Log in to get your alerts even with the site closed.",ME?"Turn on for this device":"Log in / Register"]}
/* what the account asked to be told about: turning the device on chooses nothing by itself */
function puWhat(){if(!puOn())return "";const b=BOSS.filter(x=>BBELL.has(x.id)).length,w=Object.keys(WATCH).length,c=LS.get("bdoct-cpn-notify",0)===1;
  return `<p class="puw">${[[`${b} boss${b===1?"":"es"}`,b,"tab/Boss%20Timer"],[`${w} item${w===1?"":"s"} in stock alerts`,w,"afk"],[c?"New coupons":"No coupons",c,"tab/Coupons"]].map(([t,on,h])=>`<a href="#${h}" class="${on?"on":""}">${on?"🔔":"🔕"} ${t}</a>`).join("")}</p>`}
const puHtml=()=>{const [t,b]=puText();return `<div class="pushb"><p>${t}</p>${puWhat()}${b?`<button type="button" class="${puOn()?"":"pri"}" data-push="1"${puBusy?" disabled":""}>${puBusy?"One moment…":b}</button>`:""}${puMsg?`<p class="note" role="status">${esc(puMsg)}</p>`:""}</div>`};
const puDraw=()=>document.querySelectorAll(".pushb").forEach(x=>x.outerHTML=puHtml());
const puSet=v=>{PON=v;if(v)LS.set("bdoct-push",v);else try{localStorage.removeItem("bdoct-push")}catch(e){}};
async function puSub(ask){const reg=await navigator.serviceWorker.register("sw.js");await navigator.serviceWorker.ready;let s=await reg.pushManager.getSubscription();
  if(!s){if(!ask)return null;const {key}=await api("push"),k=Uint8Array.from(atob(key.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k})}
  await api("push",{sub:s.toJSON()});puSet({u:ME.key,ep:s.endpoint,at:Date.now()});return s}
async function puToggle(){if(!ME){openAuth();return}if(puBusy)return;puBusy=1;puMsg="";puDraw();
  try{if(puOn()){const ep=PON.ep;puSet(null);await api("push",{off:ep}).catch(()=>{});await puForget()}
    else{const p=Notification.permission==="granted"?"granted":await Notification.requestPermission();if(p!=="granted")puMsg="Notifications are blocked for this site. Allow them in your browser's site settings, then try again.";
      else{wSave();if(pfT){clearTimeout(pfT);pfT=0;const b=JSON.parse(pfBody());PFD.clear();await api("prefs",b).catch(()=>{})}await puSub(1)}}}
  catch(e){puMsg=e&&e.name==="AbortError"?"The browser refused. In Brave, turn on “Use Google services for push messaging” in its settings.":e&&e.message||"Something went wrong. Try again."}
  puBusy=0;puDraw()}
async function puForget(){try{const r=await navigator.serviceWorker.getRegistration(),s=r&&await r.pushManager.getSubscription();if(s)await s.unsubscribe()}catch(e){}}
/* login: another account on this device, or once a day in case the browser changed the address. Logout: this device stops */
function puUser(u,off){if(window.BDOCT_APP)return;if(!u){if(PON&&!off){puSet(null);puForget()}setTimeout(puDraw);return}
  setTimeout(puDraw);if(!PON||!puOk()||Notification.permission!=="granted")return;if(PON.u===u.key&&Date.now()-(PON.at||0)<864e5)return;puSub(0).then(s=>{if(!s){puSet(null);puDraw()}}).catch(()=>{})}
document.addEventListener("click",e=>{if(e.target.closest("[data-push]"))puToggle()});
