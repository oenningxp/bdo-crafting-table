/* ================= TREASURE CODEX (#codex, #codex/<treasure>) =================
   The game's Treasure Codex, filled in by hand: a click on a material marks it as owned. Saved on the device and, with an
   account, on the server. Treasures: shared/treasures.json. Pictures: tools/make_codex.py. Guides: tools/treasure_guides.py. */
const CDT=%%TREASURES%%;
const CDL=CDT.list,cdT=k=>CDL.find(t=>t.k===k);
/* t: {treasure:{o:{piece:how many},c:{material:gathered},d:"2026-12-27",m:last change}}, _u: the account it belongs to */
let CDX=LS.get("bdoct-codex",{t:{}}),cdSend=0;if(!CDX||!CDX.t)CDX={t:{}};
const cdS=k=>CDX.t[k]||{},cdN=(k,i)=>(cdS(k).o||{})[i]||0,cdC=(k,i)=>(cdS(k).c||{})[i]||0;
const cdKey=(t,i)=>t.keys.find(x=>String(x.i)===String(i)),cdNeed=(t,i)=>(cdKey(t,i)||{}).need||1;
const cdHas=t=>t.keys.every(x=>cdN(t.k,x.i)>=(x.need||1));
const cdName=x=>x.t||CDT.names[x.i]||x.i,cdPic=i=>typeof i==="number"||/^\d+$/.test(i)?`/icons/${i}.webp`:`/codex/${i}.webp`;
/* like the game: the share of key materials owned. What was gathered towards a piece counts too */
function cdPct(t){if(cdHas(t))return 100;let a=0,n=0;for(const x of t.keys){const q=x.need||1,h=Math.min(q,cdN(t.k,x.i));n+=q;a+=h;if(h<q&&x.raw)a+=Math.min(1,cdC(t.k,x.raw[0])/x.raw[1])}return Math.min(99,Math.floor(a/n*100))}
const cdDay=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
function cdWrite(k,f){const t=cdT(k),s=CDX.t[k]=Object.assign({o:{},c:{}},CDX.t[k]);f(s,t);for(const m of [s.o,s.c])for(const i in m)if(!(m[i]>0))delete m[i];
  if(cdHas(t)){if(!s.d)s.d=cdDay()}else delete s.d;s.m=Date.now();if(ME)CDX._u=ME.key;LS.set("bdoct-codex",CDX);cdPush()}
function cdPush(){if(!ME)return;clearTimeout(cdSend);cdSend=setTimeout(()=>{cdSend=0;api("codex",{codex:CDX}).catch(()=>{})},900)}
addEventListener("pagehide",()=>{if(cdSend&&ME){clearTimeout(cdSend);cdSend=0;try{fetch("/api/codex",{method:"POST",keepalive:true,credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({codex:CDX})})}catch(e){}}});
/* login: per treasure, the newest change wins (this device or the account); logout: an account's codex leaves the device */
function cdUser(u,off){if(!u){if(CDX._u&&!off)/* off: the server didn't answer, nobody logged out */{CDX={t:{}};LS.set("bdoct-codex",CDX)}return}
  if(CDX._u&&CDX._u!==u.key)CDX={t:{}};const S=(u.codex||{}).t||{};let more=0;for(const k in S)if(!CDX.t[k]||(S[k].m||0)>(CDX.t[k].m||0))CDX.t[k]=S[k];
  for(const k in CDX.t)if(!S[k]||(CDX.t[k].m||0)>(S[k].m||0))more=1;CDX._u=u.key;LS.set("bdoct-codex",CDX);if(more)cdPush()}
addEventListener("storage",e=>{if(e.key==="bdoct-codex"){CDX=LS.get("bdoct-codex",{t:{}});if(/^#codex/.test(location.hash))renderCodex()}});
const cdGuide=t=>`/guide/${t.k}`;
/* one square. n: which copy of the piece it is (the lamp takes four of the same) */
function cdSlot(t,i,n){if(!i)return `<i class="cdno"></i>`;const x=cdKey(t,i),on=cdN(t.k,i)>=(n||1),nmx=x?cdName(x):CDT.names[i];
  return `<button class="cdsl${on?" on":""}" data-cdi="${esc(i)}" data-cdn="${n||0}" aria-pressed="${on}" title="${esc(nmx)}${x?` — ${esc(x.w)}`:""}\n${on?"Owned. Click to remove":"Click when you have it"}" aria-label="${esc(nmx)}${x?`, ${esc(x.w)}`:""}"><img src="${cdPic(i)}" alt="" data-oe="rm"></button>`}
const cdHead=(a,b)=>`<div class="cdh"><span>${a}</span>${b||""}</div>`;
function cdCard(t,cur){const p=cdPct(t),d=p===100;return `<div class="cdc${d?" d":""}${cur?" on":""}"><button class="cdpick" data-cdt="${t.k}" aria-current="${cur}" aria-label="${esc(t.n)}, ${p}%"></button>
  <span class="cdr" style="--p:${p}"><i></i><img src="/icons/${t.g}.webp" alt="" data-oe="rm">${d?"":`<b>${p}%</b>`}</span>
  <span class="cdt"><b>${esc(t.n)}</b>${d?`<em>Completion: 100%</em>`:`<a class="cdb" href="${cdGuide(t)}" target="_blank" rel="noopener">How to Obtain</a>`}</span></div>`}
function cdMain(t){const s=cdS(t.k),done=cdHas(t),raw=t.keys.filter(x=>x.raw),seen={};
  const grid=t.grid.length?`<div class="cdg" style="--c:${Math.max(...t.grid.map(r=>r.length))}">${t.grid.map(r=>r.map(i=>cdSlot(t,i,i?(seen[i]=(seen[i]||0)+1):0)).join("")).join("")}</div>`:`<p class="cdp">${esc(t.how||"")}</p>`;
  return `<div class="cdn"><span class="cdf"><img src="/icons/${t.g}.webp" alt="" data-oe="rm"></span><div><h2>${esc(t.n)}</h2><p>${esc(t.d)}</p></div></div>
  <div class="cdart${done?" d":""}"><img src="/codex/${t.k}.webp" alt="${esc(t.n)}"></div>
  <div class="cdi">${cdHead("First Completion Date")}${done?`<label class="cdd"><span class="sr">First completion date</span><input type="date" id="cdDate" max="${cdDay()}" value="${esc(s.d||"")}"></label>`:`<p class="cdd">Incomplete</p>`}
  ${cdHead("Key Crafting Materials")}<div class="cdk">${t.keys.map(x=>{const q=x.need||1,h=cdN(t.k,x.i);return `<span class="cdkw">${cdSlot(t,x.i,q>1?q:1)}${q>1?`<small>${Math.min(h,q)}/${q}</small>`:""}</span>`}).join("")}</div>
  ${cdHead(t.grid.length?"Yaz's Combinables Pouch Recipe":"How to Complete It")}${grid}
  ${raw.length&&!done?`${cdHead("Gathered So Far")}<div class="cdraw">${raw.map(x=>`<label title="${esc(x.raw[1].toLocaleString("en-US"))} make ${esc(cdName(x))}"><img src="/icons/${x.raw[0]}.webp" alt="" data-oe="rm"><span>${esc(CDT.names[x.raw[0]])}</span><input type="number" inputmode="numeric" min="0" max="99999" data-cdc="${x.raw[0]}" value="${cdC(t.k,x.raw[0])||""}" placeholder="0"><em>/${x.raw[1].toLocaleString("en-US")}</em></label>`).join("")}</div>`:""}
  <div class="cdact"><button data-cdall="${done?0:1}">${done?"Clear":"I already have it"}</button><a class="cdgo" href="${cdGuide(t)}" target="_blank" rel="noopener">Guide</a></div></div>`}
function renderCodex(id){const v=$("#view"),k=(id||location.hash.slice(1)).split("/")[1],t=cdT(k)||cdT(LS.get("bdoct-codex-sel",""))||CDL[0],n=CDL.filter(cdHas).length;LS.set("bdoct-codex-sel",t.k);
  const L=v.querySelector(".cdl"),st=L?[L.scrollTop,L.scrollLeft]:0,f=document.activeElement,fk=f&&v.contains(f)?(f.dataset.cdt?`[data-cdt="${f.dataset.cdt}"]`:f.dataset.cdi?`[data-cdi="${f.dataset.cdi}"][data-cdn="${f.dataset.cdn}"]`:f.dataset.cdall?"[data-cdall]":f.dataset.cdc?`[data-cdc="${f.dataset.cdc}"]`:""):"";
  v.innerHTML=`<div class="cdxw"><div class="cdx"><div class="cdtop"><i class="cdmk"></i><h1>Treasure Codex</h1><span>${n} of ${CDL.length} complete</span><button class="cdxx" data-cdx="1" aria-label="Close the Treasure Codex" title="Close (Esc)">✕</button></div>
  <div class="cdbody"><div class="cdl">${CDL.map(x=>cdCard(x,x===t)).join("")}</div><div class="cdm">${cdMain(t)}</div></div>
  <div class="cdnote"><p>Click a material when you have it, and click again to remove it. <b>Key crafting materials</b> count towards completion.</p><p>${ME?"Saved to your account.":`Saved on this device. <button class="cdlk" data-hlogin="1">Log in</button> to see it on your other devices.`} Drop data and tips from the players of the BDO Rare Treasures Discord.</p></div></div></div>`;
  const N=v.querySelector(".cdl");if(st){N.scrollTop=st[0];N.scrollLeft=st[1]}else{const c=N.querySelector(".cdc.on");if(c&&c.offsetTop+c.offsetHeight>N.clientHeight)N.scrollTop=c.offsetTop-N.offsetTop;if(c&&N.scrollWidth>N.clientWidth+60)N.scrollLeft=c.offsetLeft-N.offsetLeft-20}
  if(fk){const e=v.querySelector(fk);if(e)e.focus({preventScroll:true})}}
/* X or Esc: back to Home */
const cdClose=()=>{setTabVar(HOME);location.hash="";scrollTo(0,0)};
document.addEventListener("click",e=>{if(e.target.closest("[data-cdx]"))cdClose()});
addEventListener("keydown",e=>{if(e.key!=="Escape"||e.defaultPrevented||!document.querySelector(".cdxw")||document.querySelector(".rdwrap,.open[id$=Dlg],#aiPanel:not([hidden])")||/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement||{}).tagName||""))return;cdClose()});
const cdCur=()=>LS.get("bdoct-codex-sel",CDL[0].k);
document.addEventListener("click",e=>{const x=e.target.closest(".cdx [data-cdt],.cdx [data-cdi],.cdx [data-cdall]");if(!x)return;const k=cdCur(),t=cdT(k),D=x.dataset;
  if(D.cdt){history.replaceState(null,"","#codex/"+D.cdt);renderCodex();return}
  if(D.cdi)cdWrite(k,s=>{const q=cdNeed(t,D.cdi),h=s.o[D.cdi]||0;s.o[D.cdi]=q>1&&x.closest(".cdk")?(h+1)%(q+1):h>=+D.cdn?+D.cdn-1:+D.cdn});
  else cdWrite(k,s=>{const all=+D.cdall;s.o={};if(all){t.keys.forEach(y=>s.o[y.i]=y.need||1);t.grid.flat().forEach(i=>{if(i&&!s.o[i])s.o[i]=1})}else s.c={}});
  renderCodex()});
document.addEventListener("change",e=>{/* drawn a moment later: a click on another button right after typing must still find it */
  const x=e.target;if(!x.closest||!x.closest(".cdx"))return;const k=cdCur();
  if(x.dataset.cdc){cdWrite(k,s=>{s.c[x.dataset.cdc]=Math.max(0,Math.min(99999,Math.floor(+x.value||0)))});setTimeout(renderCodex,250)}
  else if(x.id==="cdDate"){cdWrite(k,s=>{if(/^20\d\d-\d\d-\d\d$/.test(x.value))s.d=x.value});setTimeout(renderCodex,250)}});
