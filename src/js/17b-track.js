/* ================= TRACK ON THE GAME'S MINIMAP (desktop app 1.17+, Windows) =================
   "Track" on a gathering item puts its spots over the minimap of the game while the player walks. The app reads only that square of the
   screen (desktop/track.js, src/track). Here: the buttons, the bar that shows what is followed, and "Adjust minimap".
   Where the minimap is goes to the account, one place per screen size (key "mmap"). */
const TRA=window.BDOCT_APP||null,TRK=TRA&&TRA.track&&TRA.track.ok?TRA.track:null;
let MMAP=LS.get("bdoct-mmap",{}),TR={on:false,items:[],st:"",hidden:false};
const TRW={looking:"Looking for the minimap…",on:"On your minimap",lost:"Can't read the minimap. Is it in sight, with north up?",behind:"Waiting for the game to be in front",nogame:"Open Black Desert to start",min:"The game is minimized",hidden:"Dots hidden",error:"The tracker stopped. Turn it on again."};
function trBtn(){if(!TRA)return `<a class="btnl" href="#download">Track on the minimap <small>in the Windows app</small></a>`;if(!TRK)return TRA.platform&&TRA.platform!=="windows"?"":`<button disabled>Track on the minimap <small>${TRA.track?"Windows only":"update the app"}</small></button>`;
  const on=TR.items.some(i=>i.k===location.hash.slice(1));return `<button data-track class="${on?"on":""}" aria-pressed="${on}">${on?"Tracking on the minimap":"Track on the minimap"}</button>`}
/* the chosen items, each with its own colour */
async function trSet(L){if(!TRK)return;const items=L.map(k=>{const it=DB[k];if(!it)return null;const old=TR.items.find(i=>i.k===k);return{k,n:nm(k),c:old?old.c:"",f:gSources(it).map(n=>GSRC[n][0]).slice(0,24)}}).filter(i=>i&&i.f.length);
  for(const i of items)if(!i.c)i.c=GCOL.find(c=>!items.some(x=>x.c===c))||GCOL[0];const r=await TRK.set({js:"%%TRACKFILE%%",game:"game.json",items,boxes:MMAP}).catch(()=>null);
  if(!r||!r.ok)trSay(r&&r.why==="old"?"This needs Windows 10 version 2004 or newer.":"The tracker didn't start. Restart the app and try again.")}
let trMsg="";function trSay(t){trMsg=t;trPaint();setTimeout(()=>{if(trMsg===t){trMsg="";trPaint()}},9000)}
function trPaint(){for(const b of document.querySelectorAll("[data-track]"))b.outerHTML=trBtn();let d=$("#trBar");if(!TR.on&&!trMsg){if(d)d.remove();return}
  if(!d){d=document.createElement("div");d.id="trBar";d.setAttribute("role","status");document.body.appendChild(d)}
  const h=`<div class="tri">${TR.items.map(i=>`<span><i class="gdot" style="background:${i.c}"></i><a href="#${esc(i.k)}">${esc(i.n)}</a><button data-trx="${esc(i.k)}" aria-label="Stop tracking ${esc(i.n)}">✕</button></span>`).join("")}</div><small class="${TR.st==="lost"||TR.st==="error"||trMsg?"bad":TR.st==="on"?"ok":""}">${esc(trMsg||TRW[TR.st]||"Starting…")}</small>
  ${TR.on?`<div class="tra"><button data-tra="adjust">Adjust minimap</button><button data-tra="hide">${TR.hidden?"Show dots":"Hide dots"}</button><button data-tra="stop">Stop</button></div>`:""}`;if(d.dataset.h!==h){d.dataset.h=h;d.innerHTML=h}}
if(TRK){TRK.on(s=>{TR=s;trPaint()});TRK.get().then(s=>{if(s){TR=s;trPaint()}}).catch(()=>{})}
document.addEventListener("click",e=>{const t=e.target.closest("[data-track],[data-trx],[data-tra]");if(!t||!TRK)return;const L=TR.items.map(i=>i.k);
  if("track"in t.dataset){const k=location.hash.slice(1);if(L.includes(k))trSet(L.filter(x=>x!==k));else if(L.length>=GCOL.length)trSay(`Up to ${GCOL.length} items at a time.`);else trSet([...L,k]);return}
  if(t.dataset.trx){trSet(L.filter(x=>x!==t.dataset.trx));return}
  const a=t.dataset.tra;if(a==="stop")trSet([]);else if(a==="hide")TRK.hide();else if(a==="adjust")mmOpen()});

/* ---- Adjust minimap: a picture of the game; press on the player's arrow, drag to the edge */
let MM=null;   // {im, game:[w,h], x,y,r, whole, sel}
const mmUsual=([w,h])=>{const k=h/1080;return[w-231*k,244*k,209*k]};
async function mmOpen(){const d=$("#mmDlg");d.classList.add("open");mmDraw("Go back to the game with the minimap in sight and north up. The picture is taken by itself after a second, then this window comes back.");const p=await TRK.shot().catch(()=>null);if(!d.classList.contains("open"))return;
  if(!p||!p.png||!p.png.length){MM=null;mmDraw("No picture was taken. Is the game open, in windowed or borderless mode?");return}
  const im=await createImageBitmap(new Blob([p.png],{type:"image/png"})).catch(()=>null);if(!im){MM=null;mmDraw("The picture didn't open. Try again.");return}
  const g=[im.width,im.height],b=MMAP[g.join("x")]||mmUsual(g);MM={im,game:g,x:b[0],y:b[1],r:b[2],whole:false};mmDraw("Press on your arrow, in the middle of the minimap, and drag to its edge.")}
const mmView=()=>{const [w,h]=MM.game;if(MM.whole)return[0,0,w,h];const s=Math.min(h,Math.max(h*.5,MM.r*2.7)),W=s*1.5,x=Math.max(0,Math.min(w-W,MM.x-W*.6)),y=Math.max(0,Math.min(h-s,MM.y-s/2));return MM.v||(MM.v=[x,y,Math.min(W,w),s])};
function mmDraw(t){if(t)$("#mmTxt").textContent=t;const c=$("#mmPic"),on=!!MM;c.hidden=!on;for(const b of document.querySelectorAll("#mmDlg [data-mm]"))if(!["again","close"].includes(b.dataset.mm))b.disabled=!on;$("#mmDlg [data-mm=whole]").textContent=MM&&MM.whole?"Closer":"Whole screen";if(!on)return;
  const [x,y,w,h]=mmView(),W=900,H=Math.round(W*h/w);c.width=W;c.height=H;const g=c.getContext("2d"),k=W/w;g.imageSmoothingQuality="high";g.filter="grayscale(1) brightness(.75)";g.drawImage(MM.im,x,y,w,h,0,0,W,H);g.filter="none";
  const a=(MM.x-MM.r-x)*k,b=(MM.y-MM.r-y)*k,s=MM.r*2*k;g.drawImage(MM.im,MM.x-MM.r,MM.y-MM.r,MM.r*2,MM.r*2,a,b,s,s);g.strokeStyle="#6fe07a";g.lineWidth=2;g.strokeRect(a,b,s,s);g.beginPath();g.moveTo((MM.x-x)*k-9,(MM.y-y)*k);g.lineTo((MM.x-x)*k+9,(MM.y-y)*k);g.moveTo((MM.x-x)*k,(MM.y-y)*k-9);g.lineTo((MM.x-x)*k,(MM.y-y)*k+9);g.stroke()}
function mmClose(){$("#mmDlg").classList.remove("open");if(MM&&MM.im.close)MM.im.close();MM=null;if(TRK)TRK.shotOff()}
{const c=$("#mmPic"),at=e=>{const r=c.getBoundingClientRect(),[x,y,w,h]=mmView();return[x+(e.clientX-r.left)/r.width*w,y+(e.clientY-r.top)/r.height*h]};
  c.addEventListener("pointerdown",e=>{if(!MM)return;e.preventDefault();c.setPointerCapture(e.pointerId);const [x,y]=at(e);MM.was=[MM.x,MM.y,MM.r];MM.x=x;MM.y=y;MM.r=4;MM.drag=1;mmDraw()});
  c.addEventListener("pointermove",e=>{if(!MM||!MM.drag)return;const [x,y]=at(e),[w,h]=MM.game;MM.r=Math.max(4,Math.min(Math.max(Math.abs(x-MM.x),Math.abs(y-MM.y)),MM.x,MM.y,w-MM.x,h-MM.y));mmDraw()});
  const up=()=>{if(!MM||!MM.drag)return;MM.drag=0;if(MM.r<31){[MM.x,MM.y,MM.r]=MM.was;mmDraw("That was too small. Press on your arrow and drag all the way to the edge.")}else mmDraw("Good? Press Save. To do it again, press on the arrow once more.")};c.addEventListener("pointerup",up);c.addEventListener("pointercancel",up);
  $("#mmDlg").addEventListener("click",e=>{const b=e.target.closest("[data-mm]");if(!b){return}const a=b.dataset.mm;if(a==="close")mmClose();else if(a==="again"){if(MM&&MM.im.close)MM.im.close();MM=null;mmOpen()}else if(a==="whole"){MM.whole=!MM.whole;MM.v=null;mmDraw()}
    else if(a==="usual"){[MM.x,MM.y,MM.r]=mmUsual(MM.game);MM.v=null;mmDraw("This is where the game puts it at 100% interface size.")}
    else if(a==="save"){MMAP={...MMAP,[MM.game.join("x")]:[MM.x,MM.y,MM.r].map(v=>Math.round(v*10)/10)};LS.set("bdoct-mmap",MMAP);mmClose();if(TR.on)trSet(TR.items.map(i=>i.k))}})}
