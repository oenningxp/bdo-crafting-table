/* ================= PIN A RECIPE OVER THE GAME (desktop app 1.15+) =================
   The button on a recipe sends its materials to a small window the app keeps on top of the game (desktop/pin.js).
   That window shows exactly this html and css, so its look can change without a new app version. */
const PINAPP=window.BDOCT_APP&&window.BDOCT_APP.pin||null;let PIN=null;
const pinHtml=on=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>${on?"Unpin":"Pin"}`;
function pinBtn(id){const on=!!PIN&&PIN.k===String(id);return `<button class="pinb${on?" on":""}" id="pinBtn" data-pin="${esc(id)}" aria-pressed="${on}" title="${on?"Take it off the screen":"Keep the materials on your screen while you play"}">${pinHtml(on)}</button>`}
const PINCSS=`*{box-sizing:border-box}
@font-face{font-family:"Strong Sword";src:local("Strong Sword"),local("StrongSword-Regular")}
#pin{width:210px;min-height:120px;padding:8px 10px 9px;border:1px solid #4a5263;background:#15181f;color:#e6eaf2;font:12.5px/1.25 "Strong Sword","Noto Sans",system-ui,sans-serif}
#pin.two{width:400px}#pin.two .l{display:grid;grid-template-columns:1fr 1fr;column-gap:14px}
.h{display:flex;gap:8px;align-items:center;padding-bottom:7px;margin-bottom:3px;border-bottom:1px solid #d2ad5e}
.h div{min-width:0;flex:1}.h b{display:block;font-size:13.5px;font-weight:600;overflow-wrap:anywhere}small{color:#a9b1c1;font-size:11px}.w{display:block;color:#f0d48f}
.r{display:flex;gap:7px;align-items:center;padding:4px 0;border-bottom:1px solid #262b36}.r:last-child{border-bottom:0}
.r span{flex:1;min-width:0;overflow-wrap:anywhere}.r p{margin:0;text-align:right;white-space:nowrap}.r p b{display:block;color:#f0d48f;font-size:14px;font-weight:600}
img,i{width:24px;height:24px;flex:none;border:1px solid #3d4453;background:#0f1218}.h img,.h i{width:30px;height:30px}
.x{display:none;flex:none;align-self:flex-start;width:26px;height:26px;padding:0;border:1px solid #6d5c33;background:#20242e;color:#f0d48f;font:700 17px/1 system-ui,sans-serif;cursor:pointer}.x:hover{background:#7c2f2a;color:#fff}.edit .x{display:block}
.n0{color:#d9d9d9}.n1{color:#79c35a}.n2{color:#6aaef0}.n3{color:#e6c14e}.n4{color:#ee8450}`;
/* the × of the box: seen and clicked only while the overlay is open (app 1.16.3+) */
const PINX=`<button class="x" data-unpin="1" title="Unpin" aria-label="Unpin">×</button>`;
/* where it is made: the same materials in the wrong window just fail */
const pinWhere=r=>r.pt&&/^Processing/.test(r.t||"")?`Processing (L): ${r.pt}`:!r.pt&&r.sk==="Cooking"?"Cooking Utensil":!r.pt&&r.sk==="Alchemy"?"Alchemy Tool":"";
const pinHow=r=>{const h=pinWhere(r);return h?`<small class="w">${esc(h)}</small>`:""};
/* with a tree: wider, each level moved in, and two columns read from top to bottom */
const PINDEEP=`#pin{width:260px}#pin.two{width:500px}#pin.two .l{display:block;columns:2;column-gap:14px}.r{break-inside:avoid}.r.d{margin-left:calc(var(--d)*13px);padding-left:7px;border-left:1px solid #6d5c33}.r.o{border-bottom-color:#6d5c33}`;
function pinData(id){const r=recipe(id);if(!r)return null;const t=calc(id,settings.qty,new Set()),n=t.crafts||1;
  const ic=k=>{const s=iconSrcs(DB[k]||{})[0];return s?`<img src="${/^icons\//.test(s)?"/"+s:esc(s)}" alt="">`:"<i></i>"},gr=k=>"n"+((DB[k]||{}).gr||0),ex=r.sk==="Exchange"?"exchange":"craft";
  /* the rows follow the calculator's tree: a material opened there (▾) lists its own ingredients, a closed or bought one is a single line */
  let deep=0;const rows=(n,path,d)=>{const R=recipe(n.id);return n.kids.map((x,i)=>{const k=x.id,y=R.i[i],p=path+"/"+k,open=!!x.kids&&treeOpen.has(p);if(open)deep=1;
    const how=open?pinWhere(recipe(k)):"";
    return `<div class="r${d?" d":""}${open?" o":""}" style="--d:${Math.min(d,4)}">${ic(k)}<span class="${gr(k)}">${y.en?`+${y.en} `:""}${esc(nm(k))}${open?`<small class="w">${fmt(x.crafts)} craft${x.crafts>1?"s":""}${how?" · "+esc(how):""}</small>`:""}</span><p><b>${fmt(x.qty)}</b>${n.crafts>1?`<small>${fmt(y[1])} / craft</small>`:""}</p></div>`+(open?rows(x,p,d+1):"")}).join("")};
  const body=rows(t,"/"+id,0);
  return {k:String(id),q:settings.qty,css:PINCSS+(deep?PINDEEP:""),html:`<div class="h">${ic(id)}<div><b class="${gr(id)}">${esc(nm(id))}</b><small>${fmt(settings.qty)}× · ${fmt(n)} ${ex}${n>1?"s":""}</small>${pinHow(r)}</div>${PINX}</div><div class="l">${body}</div>`}}
/* the quantity, the recipe variant or the tree changed on the page of the pinned item: the window follows */
function pinSync(id){if(PINAPP&&PIN&&PIN.k===String(id)){const d=pinData(id);if(d)PINAPP.set(d).then(pinLog)}}
function pinDraw(){const b=$("#pinBtn");if(b)b.outerHTML=pinBtn(b.dataset.pin)}
/* the button in the top bar: what is pinned, with its ×, and the recipes pinned before (in the account) */
let PINS=LS.get("bdoct-pins",[]);
const pinIc=k=>{const s=iconSrcs(DB[k]||{})[0];return s?`<img src="${/^icons\//.test(s)?"/"+s:esc(s)}" alt="" data-oe="none">`:""};
const pinNm=k=>k==="list"?"Shopping list":nm(k);
function pinLog(s){if(!s||!s.k||s.k==="list"||(PINS[0]&&PINS[0].k===s.k&&PINS[0].q===s.q))return;PINS=[{k:s.k,q:s.q},...PINS.filter(x=>x.k!==s.k)].slice(0,12);LS.set("bdoct-pins",PINS)}
/* pins a recipe for the amount it had */
function pinAgain(k,q){const o=settings.qty;settings.qty=q;let d;try{d=pinData(k)}finally{settings.qty=o}return d?PINAPP.set(d):Promise.resolve(PIN)}
function pinMenu(){const m=$("#pinM");if(!m)return;const L=PINS.filter(x=>recipe(x.k)&&!(PIN&&PIN.k===x.k));
  $("#pinTop").classList.toggle("on",!!PIN);
  m.innerHTML=`<h4>On your screen</h4>${PIN?`<div class="pmr">${pinIc(PIN.k)}<a href="#${esc(PIN.k)}">${esc(pinNm(PIN.k))}${PIN.k==="list"?"":`<small>${fmt(PIN.q)}×</small>`}</a><button data-pmx="now" title="Unpin" aria-label="Unpin ${esc(pinNm(PIN.k))}">×</button></div>`:`<p>Nothing pinned.</p>`}
    <h4>Pinned before</h4>${L.length?L.map(x=>`<div class="pmr">${pinIc(x.k)}<a href="#${esc(x.k)}">${esc(nm(x.k))}<small>${fmt(x.q)}×</small></a><button class="pmp" data-pmk="${esc(x.k)}" data-pmq="${+x.q||1}">Pin</button><button data-pmx="${esc(x.k)}" title="Remove from this list" aria-label="Remove ${esc(nm(x.k))} from this list">×</button></div>`).join(""):`<p>Recipes you pin will be listed here.</p>`}`}
if(PINAPP){/* only the window that pinned it writes the history: two windows writing it redrew each other */const seen=s=>{PIN=s;pinDraw();pinMenu();if(tab===SLT&&$("#slPinB"))slRe()},got=s=>{pinLog(s);seen(s)};PINAPP.get().then(seen);PINAPP.on(seen);
  $("#mapBtn").insertAdjacentHTML("beforebegin",`<button id="pinTop" title="Pinned recipes" aria-label="Pinned recipes" aria-expanded="false" aria-controls="pinM">${pinHtml(0).replace(/<\/svg>.*/,"</svg>")}</button>`);
  document.body.insertAdjacentHTML("beforeend",`<div id="pinM" hidden></div>`);
  const shut=()=>{$("#pinM").hidden=true;$("#pinTop").setAttribute("aria-expanded","false")};
  addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#pinM").hidden){e.preventDefault();e.stopImmediatePropagation();shut()}},true);addEventListener("resize",shut);
  document.addEventListener("click",e=>{const m=$("#pinM"),t=e.target.closest("#pinTop,[data-pmx],[data-pmk]");
    if(!t){if(!m.hidden&&(!e.target.closest("#pinM")||e.target.closest("a")))shut();return}
    if(t.id==="pinTop"){if(!m.hidden)return shut();pinMenu();const r=t.getBoundingClientRect();m.hidden=false;m.style.top=r.bottom+6+"px";m.style.left=Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))+"px";m.style.maxHeight=innerHeight-r.bottom-18+"px";t.setAttribute("aria-expanded","true");return}
    if(t.dataset.pmk)return void pinAgain(t.dataset.pmk,+t.dataset.pmq).then(got);
    if(t.dataset.pmx==="now")return void PINAPP.set(null).then(got);
    const pw=PINS;PINS=PINS.filter(x=>x.k!==t.dataset.pmx);LS.set("bdoct-pins",PINS);pinMenu();undoBar(`${nm(t.dataset.pmx)} removed`,()=>{PINS=pw;LS.set("bdoct-pins",PINS);pinMenu()})});
  document.addEventListener("click",e=>{const b=e.target.closest("#pinBtn");if(b){const k=b.dataset.pin;PINAPP.set(PIN&&PIN.k===k?null:pinData(k)).then(got)}
    const p=e.target.closest("[data-pinpos]");if(p){window.BDOCT_APP.setSettings({pinPos:p.dataset.pinpos});pinPos(p.dataset.pinpos)}})}
/* a small drawing of the screen: each little window is a place the recipe can go */
const pinPos=v=>{$("#pinPos").innerHTML=[["tl","Top left"],["t","Top"],["tr","Top right"],["l","Left"],["r","Right"],["bl","Bottom left"],["b","Bottom"],["br","Bottom right"]]
  .map(([k,n])=>`<button type="button" class="pp-${k}" data-pinpos="${k}" aria-pressed="${k===v}" aria-label="${n}" title="${n}"><i></i><i></i><i></i><i></i></button>`).join("")};
/* App settings opened: position and shortcut, only in app versions that can pin */
function pinSet(st){if(!PINAPP)return;document.querySelector('.stabs [data-st="pin"]').hidden=$("#scPinL").hidden=false;$("#scPin").value=st.shortcuts.pin||"";pinPos(st.pinPos||"r")}
