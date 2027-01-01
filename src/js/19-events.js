/* ================= EVENTS ================= */
/* expand / collapse every group of the current tab */
const setAllGroups=open=>{document.querySelectorAll("#list details[data-g]").forEach(d=>openG[d.dataset.g]=open);LS.set("bdoct-open",openG);renderList()};
$("#gOpenAll").addEventListener("click",()=>setAllGroups(true));$("#gCloseAll").addEventListener("click",()=>setAllGroups(false));
$("#list").addEventListener("toggle",e=>{const d=e.target;if(d.dataset&&d.dataset.g){openG[d.dataset.g]=d.open;LS.set("bdoct-open",openG);if(d.open&&!d.querySelector(".row")){listDirty();renderList()}}},true);
window.addEventListener("hashchange",route);
/* typing: wait for a short pause before searching */
let qT=0;$("#q").addEventListener("input",()=>{clearTimeout(qT);qT=setTimeout(renderList,90)});
/* phone: the search box hides behind the magnifier; results show as a list in the middle of the page */
const openQ=()=>{$(".bar").classList.add("qopen");setTimeout(()=>$("#q").focus(),0)};
const closeQ=()=>{$(".bar").classList.remove("qopen");if($("#q").value){$("#q").value="";renderList();(listDirty(),render())}};
/* opened from the phone's home screen there is no browser bar and pulling down does nothing: a refresh button of our own */
if(navigator.standalone||matchMedia("(display-mode:standalone)").matches)document.body.classList.add("homeapp");
$("#rBtn").addEventListener("click",()=>{$("#rBtn").classList.add("spin");location.reload()});
$("#qBtn").addEventListener("click",openQ);$("#qClr").addEventListener("click",()=>{const q=$("#q");q.value="";renderList();(listDirty(),render());q.focus()});$("#qClose").addEventListener("click",closeQ);
$("#q").addEventListener("blur",()=>{if(mobile()&&!$("#q").value)$(".bar").classList.remove("qopen")});
function searchView(){const q=$("#q").value.trim();if(!mobile()||!q)return;
  $("#view").innerHTML=`<h2>Search: “${esc(q)}”</h2><div class="sres list">${$("#list").innerHTML.replace(/ · ↑↓ Enter/,"")}</div>`}
$("#view").addEventListener("click",e=>{const r=e.target.closest(".sres [data-go]");if(!r)return;const k=r.dataset.go;
  $("#q").value="";$(".bar").classList.remove("qopen");$("#q").blur();renderList();if("#"+k===location.hash)route();else location.hash=k;scrollTo(0,0)});
$("#fGr").value=LS.get("bdoct-fgr","");$("#fGr").addEventListener("change",e=>LS.set("bdoct-fgr",e.target.value));
["#fMode","#fLvl","#fGr"].forEach(s=>$(s).addEventListener("change",renderList));
$("#tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(b)openTab(b.dataset.tab)});
document.addEventListener("click",e=>{const g=e.target.closest("[data-go]");if(g&&!e.target.closest("a")){location.hash=g.dataset.go}});
$("#q").addEventListener("keydown",e=>{if(qT&&/^(Enter|ArrowUp|ArrowDown)$/.test(e.key)){clearTimeout(qT);qT=0;renderList()}const rows=[...document.querySelectorAll("#list .row")];if(!rows.length)return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();kbIndex=Math.max(0,Math.min(rows.length-1,kbIndex+(e.key==="ArrowDown"?1:-1)));rows.forEach((r,i)=>r.classList.toggle("kb",i===kbIndex));rows[kbIndex].scrollIntoView({block:"nearest"})}
  else if(e.key==="Enter"){location.hash=(rows[kbIndex]||rows[0]).dataset.go}
  else if(e.key==="Escape"){$("#q").value="";renderList()}});
document.addEventListener("keydown",e=>{if(SKEY&&keyCombo(e)===SKEY&&!document.querySelector(".dlg.open")&&!(!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.key.length===1&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))){e.preventDefault();$("#q").focus();$("#q").select()}
  if(e.key==="Escape")document.querySelectorAll(".dlg.open,.swappop").forEach(d=>d.classList.contains("swappop")?d.remove():d.classList.remove("open"))});
$("#menuBtn").addEventListener("click",()=>$("#aside").classList.toggle("show"));
/* ---- phone layout: a narrow drawer with the tabs (a tab closes the drawer and opens its page) and a bottom icon bar */
const mobile=()=>matchMedia("(max-width:800px)").matches&&!document.body.classList.contains("electron");
function renderMCats(){const box=$("#mcats"),inn=$("#asideIn");if(inn.parentElement!==$("#aside"))$("#aside").appendChild(inn);
  const st=$('#mnav [data-mn="fav"]');if(st)st.classList.toggle("on",tab===MYR);
  if(!mobile()){inn.hidden=false;box.innerHTML="";return}
  inn.hidden=true; // the item list still feeds the search results page, it just isn't shown in the drawer
  const mb=t=>`<button class="mc${t===tab?" on":""}" data-mc="${esc(t)}">${esc(t)}</button>`,gs=Object.keys(TGROUP);
  box.innerHTML=TABS.map(t=>{const g=gs.find(g=>TGROUP[g].includes(t));return !g?mb(t):TGROUP[g][0]===t?`<details class="mcg"${TGROUP[g].includes(tab)?" open":""}><summary class="mc">${esc(g)}</summary>${TGROUP[g].map(mb).join("")}</details>`:""}).join("")+`<a class="mc mdon" href="#donate">♥ Support the site</a>`}
$("#mcats").addEventListener("click",e=>{const b=e.target.closest("[data-mc]");if(!b)return;
  $("#aside").classList.remove("show");openTab(b.dataset.mc);renderMCats()});
/* every map popup gets a close button */
new MutationObserver(()=>{const p=$("#mapPop");if(!p.hidden&&p.firstElementChild&&!p.querySelector(":scope>.mpx")){const b=document.createElement("button");b.className="mpx";b.type="button";b.setAttribute("aria-label","Close");b.textContent="✕";b.onclick=e=>{e.stopPropagation();p.hidden=true};p.prepend(b);p.scrollTop=0}}).observe($("#mapPop"),{childList:true,attributes:true,attributeFilter:["hidden"]});
$("#mapLayBtn").addEventListener("click",e=>{e.stopPropagation();const o=$("#mapLay").classList.toggle("open");$("#mapLayBtn").classList.toggle("on",o)});
document.addEventListener("click",e=>{if(!e.target.closest("#mapLay,#mapLayBtn")){$("#mapLay").classList.remove("open");$("#mapLayBtn").classList.remove("on")}});
$("#mshade").addEventListener("click",()=>$("#aside").classList.remove("show"));
$("#mnav").addEventListener("click",e=>{const b=e.target.closest("[data-mn]");if(!b)return;const k=b.dataset.mn;
  if(k==="cats"){$("#aside").classList.toggle("show");return}
  $("#aside").classList.remove("show");
  if(k==="map")$("#mapBtn").click();else if(k==="sug")$("#sugBtn").click();else if(k==="me")$("#authBtn").click();
  else if(k==="fav"){openTab(MYR);renderMCats()}}); // the star opens My Recipes
addEventListener("resize",()=>renderMCats());
$("#view").addEventListener("input",e=>{if(e.target.id!=="cLt"&&e.target.id!=="cLtc")return;ltSet(e.target);useLt(location.hash.slice(1));paintBuffs(location.hash.slice(1))}); // as you type
$("#view").addEventListener("click",e=>{const id=location.hash.slice(1);
  const bl=e.target.closest("[data-bell]");if(bl){toggleBell(bl.dataset.bell);return}
  const bm=e.target.closest("[data-bossmap]");if(bm){openBossMap(bm.dataset.bossmap);return}
  const bd=e.target.closest("[data-bday]");if(bd){BDAY=+bd.dataset.bday;const w=document.querySelector(".bwk");if(w)w.outerHTML=bossWeek();return}
  if(e.target.closest("#favBtn")){const was=[...fav],put=()=>{LS.set("bdoct-fav",fav);saveFavs();listDirty();render()};if(fav.includes(id))undoBar(`${nm(id)} left My Recipes`,()=>{fav=[...new Set([...was,...fav])];put()});fav=fav.includes(id)?fav.filter(x=>x!==id):[id,...fav];LS.set("bdoct-fav",fav);saveFavs();listDirty();renderItem(id);renderTabs();renderList()}
  const tw=e.target.closest("[data-tw]");if(tw){const k=tw.dataset.tw;treeOpen.has(k)?treeOpen.delete(k):treeOpen.add(k);renderCalc(id);pinSync(id);return}
  if(e.target.closest("[data-uselt]")){useLt(id);return}
  const ta=e.target.closest("[data-tall]");if(ta){if(ta.dataset.tall==="1"&&CUR_TREE)allPaths(CUR_TREE,"",[]).forEach(p=>treeOpen.add(p));else treeOpen.clear();renderCalc(id);pinSync(id);return}
  const sw=e.target.closest("[data-swap]");if(sw){e.preventDefault();e.stopPropagation();openSwap(sw);return}
  const rs=e.target.closest("[data-rswap]");if(rs){e.preventDefault();e.stopPropagation();openRSwap(rs);return}
  const rp=e.target.closest("[data-rpick]");if(rp){e.preventDefault();e.stopPropagation();rsel[rp.dataset.rid]=+rp.dataset.rpick;LS.set("bdoct-rsel",rsel);const v=$("#view"),y=v.scrollTop;renderItem(id);v.scrollTop=y;pinSync(id);return}
  const so=e.target.closest("[data-pick]");if(so){e.preventDefault();e.stopPropagation();GROUP_PICK[so.dataset.grp]=so.dataset.pick;LS.set("bdoct-grp",GROUP_PICK);applyGroups();rebuild();renderItem(id);pinSync(id);return}
  const fb=e.target.closest("[data-fish]");if(fb){const it=DB[fb.dataset.fish];openMap([],it.n,it.fish);return}
  const gb=e.target.closest("[data-grind]");if(gb){const it=DB[gb.dataset.grind];openMap([],it.n+" — grindspots",it.grind.map(sp=>[sp.x,sp.z,sp.n,"⚔"]));return}
  if(e.target.closest("[data-qpin]")){const k=location.hash.slice(1),o=DB[k].ob[+e.target.closest("[data-qpin]").dataset.qpin],P=(QPIN[k]||{})[o];
    if(P)openMap([],o.replace(/^Quest reward: /,"").replace(/ — .*/,""),[[P[0],P[1],P[2],"❗",""]]);return}
  if(e.target.closest("[data-bmap]")){const it=DB[location.hash.slice(1)];const S=new Set([...(it.bt||[]),...(it.bg||[])].map(t=>t[0]));openMap([],nm(location.hash.slice(1))+" — barter islands",[...S].map(k=>BISL[k]).filter(Boolean).map(i=>[i[1],i[2],i[0],"⇄",npcIcon("<Trade>")]));return}
  if(e.target.closest("[data-ozmap]")){const it=DB[location.hash.slice(1)];const pts=[];const seen=new Set();(it.oz||[]).forEach(o=>{const P=o.sp?gPos(o.sp):o.x?{x:o.x,z:o.z}:null;if(P&&!seen.has(o.n+o.ap)){seen.add(o.n+o.ap);pts.push([P.x,P.z,o.n,"⚔",apCls(o),o.sp?o.sp.id:0])}});openMap([],nm(location.hash.slice(1))+" — where it drops",pts);return}
  if(e.target.closest("[data-gather]")){openGather(location.hash.slice(1));return}
  const vm=e.target.closest("[data-vmap]");if(vm){const it=DB[location.hash.slice(1)];if(it)openMap([],nm(location.hash.slice(1))+" — NPC vendors",(it.vd||[]).map(k=>VNPC[k]).filter(Boolean).map(n=>[n[2],n[3],n[0]+(n[1]?" · "+n[1]:""),"🛒",npcIcon(n[1])]));return}
  const gm=e.target.closest("[data-gmap]");if(gm){if(gm.dataset.gmap==="all"){openMap([],"Grindspots",grindPts(GG.spots));return}const sp=GG.spots.find(x=>x.id===+gm.dataset.gmap);openMap([],sp.n,grindPts([sp]));return}
  const fz=e.target.closest("[data-fzone]");if(fz){openFishZones(fz.dataset.fzone);return}
  const n1=e.target.closest("[data-node1]");if(n1){const it=DB[n1.dataset.for];openMap([+n1.dataset.node1],it.n);return}
  const mb=e.target.closest("[data-map]");if(mb){const it=DB[mb.dataset.map];openMap(it.nodes||[],it.n);return}
  const b=e.target.closest("[data-rsel]");if(b){rsel[id]=+b.dataset.rsel;LS.set("bdoct-rsel",rsel);renderItem(id);pinSync(id)}});
$("#view").addEventListener("change",e=>{const t=e.target,id=location.hash.slice(1);
  if(t.dataset.gset){const v=Math.max(0,+t.value||0);if(t.dataset.gset==="tr"){if(v>0)GSET.tr[t.dataset.sp]=v;else delete GSET.tr[t.dataset.sp]}else GSET[t.dataset.gset]=t.value===""?0:v;LS.set("bdoct-grind",GSET);const y=$("#view").scrollTop;(listDirty(),render());$("#view").scrollTop=y;return}
  if(t.id==="rSel"){rsel[id]=+t.value;LS.set("bdoct-rsel",rsel);renderItem(id);pinSync(id);return}
  if(t.dataset.buy){buy[t.dataset.buy]=t.checked;LS.set("bdoct-buy",buy);renderCalc(id);
    if(!t.checked&&CUR_TREE){const k="/"+t.dataset.buy;allPaths(CUR_TREE,"",[]).filter(p=>p.endsWith(k)).forEach(p=>treeOpen.add(p));renderCalc(id)} /* "I'll craft it": its ingredients open right away */
    pinSync(id)}
  else if(t.dataset.have!==undefined){const v=Math.max(0,Math.floor(+t.value||0));if(v)have[t.dataset.have]=v;else delete have[t.dataset.have];LS.set("bdoct-have",have);renderCalc(id)}
  else if(t.dataset.price!==undefined){const v=+t.value;if(v>0)prices[t.dataset.price]=v;else delete prices[t.dataset.price];LS.set("bdoct-prices",prices);renderCalc(id)}
  else if(t.id==="cQty"){settings.qty=Math.max(1,+t.value||1);LS.set("bdoct-set",settings);renderCalc(id);pinSync(id)}
  else if(t.id==="cVp"){settings.vp=t.checked;LS.set("bdoct-set",settings);renderCalc(id)}});

route();
fetch("game.json").then(r=>{if(!r.ok)throw 0;return r.json()}).then(g=>{mergeGame(g);rebuild();listDirty();render();loadMarket()}).catch(e=>{if(e)console.error("game data:",e)});
/* fresh prices and news only while somebody is looking: a tab left open in the background asks for nothing, unless a stock alert is on */
const freshen=()=>{const see=document.visibilityState==="visible";if((see||watchOn())&&mktAt&&Date.now()-mktAt>15*60000)loadMarket();if(see){loadNews();mktLive()}};
setInterval(freshen,60000);addEventListener("visibilitychange",freshen);
window.BDOCT={db:()=>DB,gen:GEN_IDS,usedIn};
/* ---- running inside the desktop app ---- */
const APP=window.BDOCT_APP||null;
if(APP){document.body.classList.add("inapp");
  const h=document.querySelector(".bar h1");if(h)h.insertAdjacentHTML("beforeend",APP.checkUpdate?` <button class="appchip" id="appVer" title="Check for updates">APP v${esc(APP.version)}</button>`:` <span class="appchip" title="Desktop app">APP v${esc(APP.version)}</span>`);
  if(APP.checkUpdate){const vb=$("#appVer"),base=`APP v${APP.version}`;let busy=false,downloading="";
    const say=(t,ms)=>{vb.textContent=t;if(ms)setTimeout(()=>{if(!busy&&!downloading)vb.textContent=base},ms)};
    if(APP.onProgress)APP.onProgress(p=>{if(downloading)vb.textContent=`Downloading v${downloading} · ${p}%`});
    vb.addEventListener("click",async()=>{if(busy||vb.onclick)return;busy=true;say("Checking for updates…");
      const r=await APP.checkUpdate().catch(e=>({state:"error",msg:e.message}));busy=false;
      if(r.state==="latest")say("✓ Up to date",3500);
      else if(r.state==="downloading"){downloading=r.version;say(`Downloading v${r.version}…`)}
      else if(r.state==="ready"){say(`v${r.version} ready — click to restart`);vb.onclick=()=>APP.win("restart-update")}
      else say(r.state==="dev"?"Dev build":"Couldn't check — try later",3500)});
    if(APP.onUpdate)APP.onUpdate(v=>{downloading="";vb.textContent=`v${v} ready — click to restart`;vb.onclick=()=>upOpen?upOpen():APP.win("restart-update")})}
  /* update card (bottom-right): what's new, download progress, "Restart & update" (installs silently and reopens) */
  let upOpen=null;
  if(APP.onUpdateInfo){let card=null,info=null,ready=false,pct=0,hid=false;
    const draw=()=>{if(!info||hid)return;
      if(!card){document.body.insertAdjacentHTML("beforeend",`<div class="upcard" role="dialog" aria-label="App update"></div>`);card=document.querySelector(".upcard")}
      const notes=(info.notes||[]).map(l=>`<li>${esc(l.replace(/^• ?/,""))}</li>`).join("");
      card.innerHTML=`<button class="upx" data-up="hide" title="Hide" aria-label="Hide">×</button>
        <div class="uph"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M5 20h14"/></svg><div><b>New version v${esc(info.version)}</b><small>You have v${esc(APP.version)}</small></div></div>
        ${notes?`<div class="upn"><i>What's new</i><ul>${notes}</ul></div>`:""}
        <div class="upp"><span style="width:${ready?100:pct}%"></span></div>
        <div class="ups">${ready?"Downloaded — ready to install":`Downloading in the background… ${pct}%`}</div>
        <div class="upb">${ready?`<button class="pri" data-up="go">Restart &amp; update</button><button data-up="hide">Later</button>`:`<button data-up="hide">Hide</button>`}</div>
        ${ready?`<div class="upf">Takes a few seconds — the app reopens by itself. Or it installs the next time you close the app.</div>`:""}`;
      requestAnimationFrame(()=>card.classList.add("on"))};
    upOpen=()=>{hid=false;draw()};
    APP.onUpdateInfo(i=>{if(!info||info.version!==i.version){info=i;ready=false;pct=0;hid=false}else info=i;draw()});
    if(APP.onProgress)APP.onProgress(p=>{pct=p;if(card&&!hid&&!ready){const b=card.querySelector(".upp span"),t=card.querySelector(".ups");if(b)b.style.width=p+"%";if(t)t.textContent=`Downloading in the background… ${p}%`}});
    if(APP.onUpdate)APP.onUpdate(v=>{ready=true;if(!info)info={version:v,notes:[]};hid=false;draw()});
    document.addEventListener("click",e=>{const b=e.target.closest("[data-up]");if(!b)return;
      if(b.dataset.up==="hide"){hid=true;if(card){card.classList.remove("on")}}
      else if(b.dataset.up==="go"){b.disabled=true;b.textContent="Restarting…";APP.win("restart-update")}})}
  /* site-only updates: green "Ctrl+R" next to the version; Ctrl+R (or a click) applies and reloads */
  if(APP.applySite){const go=async b=>{if(b){b.textContent="Updating…";b.disabled=true}const r=await APP.applySite();if(r&&r.ok===false&&b){b.textContent="Retry Ctrl+R";b.disabled=false}};
    const showR=()=>{if($("#siteUp"))return;const h=document.querySelector(".bar h1");if(!h)return;h.insertAdjacentHTML("beforeend",` <button class="siteup" id="siteUp" title="New site data is ready — press Ctrl+R or click to load it">Ctrl+R</button>`);$("#siteUp").addEventListener("click",e=>go(e.currentTarget))};
    if(APP.onSiteUpdate)APP.onSiteUpdate(showR);
    addEventListener("keydown",e=>{if(e.ctrlKey&&!e.shiftKey&&!e.altKey&&(e.key==="r"||e.key==="R")){e.preventDefault();go($("#siteUp"))}})}
  if(APP.update)document.body.insertAdjacentHTML("afterbegin",`<div class="upbar">A new version of the app is ready (v${esc(APP.update.version)}). <a href="#" id="upGo">Download update</a></div>`);
  if(APP.win){document.body.classList.add("frameless");
    const bar=document.querySelector(".bar");
    bar.insertAdjacentHTML("beforeend",`<div class="wctl"><button data-w="min" title="Minimize" aria-label="Minimize"><svg viewBox="0 0 10 10"><path d="M1 5h8"/></svg></button><button data-w="max" title="Maximize" aria-label="Maximize"><svg viewBox="0 0 10 10"><rect x="1.5" y="1.5" width="7" height="7"/></svg></button><button data-w="close" class="wx" title="Close" aria-label="Close"><svg viewBox="0 0 10 10"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg></button></div>`);
    const EL=APP.engine==="electron";if(EL)document.body.classList.add("electron");
    if(!EL)["t","b","l","r","tl","tr","bl","br"].forEach(d=>document.body.insertAdjacentHTML("beforeend",`<div class="rz rz-${d}" data-rz="${d}"></div>`));
    const setMax=m=>{document.body.classList.toggle("maxed",!!m);const b=document.querySelector('[data-w="max"]');if(b){b.title=m?"Restore":"Maximize";b.innerHTML=m?'<svg viewBox="0 0 10 10"><rect x="1.5" y="3" width="5.5" height="5.5"/><path d="M3 3V1.5h5.5V7H7"/></svg>':'<svg viewBox="0 0 10 10"><rect x="1.5" y="1.5" width="7" height="7"/></svg>'}};
    APP.win("state").then(setMax);addEventListener("resize",()=>APP.win("state").then(setMax));if(APP.onState)APP.onState(setMax);
    if(APP.onUpdate&&!APP.onUpdateInfo)APP.onUpdate(v=>{if(document.querySelector(".upbar"))return;document.body.insertAdjacentHTML("afterbegin",`<div class="upbar">Update v${esc(v)} is ready. <a href="#" id="upNow">Restart to install</a> (or it installs next time you close the app)</div>`)});
    const interactive=t=>t.closest("input,button,a,select,textarea,label,.wctl");
    if(!EL){bar.addEventListener("mousedown",e=>{if(e.button===0&&!interactive(e.target)&&e.detail===1)APP.win("drag")});
      bar.addEventListener("dblclick",e=>{if(!interactive(e.target))APP.win("max").then(setMax)})}
    document.addEventListener("click",e=>{const b=e.target.closest("[data-w]");if(b)APP.win(b.dataset.w).then(setMax)});
    document.addEventListener("mousedown",e=>{const r=e.target.closest("[data-rz]");if(r&&e.button===0){e.preventDefault();APP.win("resize-"+r.dataset.rz)}})}
  if(APP.overlay){document.body.classList.add("overlaymode");
    const ttl=document.querySelector(".bar h1");if(ttl)ttl.insertAdjacentHTML("beforeend",` <span class="ovchip">OVERLAY</span>`);
    const wc=document.querySelector(".wctl");if(wc)wc.innerHTML=`<button data-w="open-main" title="Open the full app" aria-label="Open the full app"><svg viewBox="0 0 10 10"><rect x="1.5" y="1.5" width="7" height="7"/></svg></button><button data-w="close" class="wx" title="Hide overlay (Esc)" aria-label="Hide overlay"><svg viewBox="0 0 10 10"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg></button>`;
    const q=()=>{const i=$("#q");if(i){i.focus();i.select()}};
    if(APP.onOverlayShown)APP.onOverlayShown(q);setTimeout(q,300);
    addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(document.querySelector(".dlg.open,.swappop")||!$("#mapWrap").hidden)return;e.preventDefault();APP.win("close")},true)}
  else if(APP.getSettings){const bar=document.querySelector(".bar"),ref=document.querySelector(".wctl");
    if(ref)ref.insertAdjacentHTML("beforebegin",`<button id="setBtn" title="App settings & shortcuts" aria-label="App settings">⚙</button>`);
    const nice=a=>a||"";
    async function openSet(){const st=await APP.getSettings();{const a=$("#setAdmin");if(a&&st.platform&&st.platform!=="win32")a.closest("label").hidden=true}$("#scOverlay").value=nice(st.shortcuts.overlay);$("#scShow").value=nice(st.shortcuts.show);$("#scSearch").value=SKEY;pinSet(st);if(TRK){$("#scTrackL").hidden=false;$("#scTrack").value=nice(st.shortcuts.track)}$("#setTray").checked=st.closeToTray!==false;{const mu=$("#setMute");if(APP.gameRunning){mu.closest("label").hidden=false;mu.checked=!!st.muteInGame}}$("#setAdmin").checked=!!st.admin;$("#setAdminMsg").textContent=st.elevated?"The app is running as administrator.":st.admin?"Restart the app to run it as administrator.":"";$("#scMsg").textContent="";$("#setDlg").classList.add("open")}
    $("#setBtn").addEventListener("click",openSet);$("#setX").addEventListener("click",()=>$("#setDlg").classList.remove("open"));
    $("#setOverlayNow").addEventListener("click",()=>{$("#setDlg").classList.remove("open");APP.win("overlay")});
    $("#setTray").addEventListener("change",e=>APP.setSettings({closeToTray:e.target.checked}));
    $("#setMute").addEventListener("change",e=>APP.setSettings({muteInGame:e.target.checked}));
    $("#setNotiTest").addEventListener("click",async()=>{const m=$("#setNotiMsg");m.textContent="Sending…";
      if(APP.notify){const r=await APP.notify("BDO Crafting Table","Test notification — boss and coupon notices will look like this.");
        m.textContent=r&&r.ok?"Sent. Nothing showed up? Check Windows Settings › System › Notifications (and Do Not Disturb / Focus).":"Windows refused it ("+(r&&r.why||"unknown")+").";return}
      if(!("Notification"in window)){m.textContent="This app version can't show notifications — update the app.";return}
      if(Notification.permission==="default")await Notification.requestPermission();
      if(Notification.permission!=="granted"){m.textContent="Notifications are blocked.";return}
      new Notification("BDO Crafting Table",{body:"Test notification",icon:"icon-192.png"});m.textContent="Sent (update the app for native Windows notifications)."});
    if(APP.onOpenTab)APP.onOpenTab(t=>{if(TABS.includes(t))openTab(t)});
    $("#setAdmin").addEventListener("change",async e=>{const on=e.target.checked;await APP.setSettings({admin:on});
      if(!on){APP.win("admin-off");$("#setAdminMsg").textContent="Turned off. Takes effect next time the app starts.";return}
      const st=await APP.getSettings();if(st.elevated){$("#setAdminMsg").textContent="The app is running as administrator.";return}
      $("#setAdminMsg").textContent="Windows will ask for permission — the app restarts as administrator…";APP.win("relaunch")});
    if(APP.onNotice)APP.onNotice((kind,msg)=>{if(kind!=="admin-failed")return;$("#setAdmin").checked=false;APP.setSettings({admin:false});
      $("#setAdminMsg").textContent="Windows didn't start the app as administrator ("+msg+"). You can also right-click the app's shortcut › Properties › Compatibility › Run this program as an administrator.";$("#setDlg").classList.add("open")});
    /* the four pages of the settings: one at a time, the window keeps its size */
    document.querySelectorAll(".stabs [data-st]").forEach(b=>b.addEventListener("click",()=>{for(const x of document.querySelectorAll("#setDlg [data-st]")){if(x.tagName==="SECTION")x.hidden=x.dataset.st!==b.dataset.st;else x.classList.toggle("on",x===b)}}));
    if(!PINAPP)document.querySelector('.stabs [data-st="pin"]').hidden=true;
    document.querySelectorAll(".sc").forEach(inp=>inp.addEventListener("keydown",async e=>{if(e.key==="Tab"&&!e.ctrlKey&&!e.altKey)return;e.preventDefault();const old=inp.value;
      if(e.key==="Backspace"||e.key==="Delete"&&!e.ctrlKey&&!e.altKey){inp.value="";}
      else{const c=keyCombo(e);if(!c)return;
        if(!c.includes("+")&&!/^F\d/.test(c)){$("#scMsg").textContent="Use Ctrl, Alt or Shift with a key (or an F-key alone).";return}
        const twin=[...document.querySelectorAll(".sc")].find(x=>x!==inp&&x.value===c);if(twin){$("#scMsg").textContent=`“${c}” is already used for “${twin.closest("label").querySelector("b").textContent}”. Pick another.`;return}
        inp.value=c}
      if(inp.dataset.sc==="search"){SKEY=inp.value;LS.set("bdoct-skey",SKEY);skPaint();if(inp.value!==old)$("#scMsg").textContent=inp.value?`Saved: ${inp.value}`:"Shortcut removed.";return}
      const r=await APP.setSettings({shortcuts:{[inp.dataset.sc]:inp.value}});
      $("#scMsg").textContent=r.ok[inp.dataset.sc]===false?(APP.platform==="linux"?`“${inp.value}” couldn't be set — another program uses it, or your desktop doesn't allow global shortcuts (Wayland). Try another, or use your desktop's own shortcut settings.`:`“${inp.value}” is already used by another program — pick another.`):inp.value?`Saved: ${inp.value}`:"Shortcut removed."}))}
  document.addEventListener("click",e=>{const a=e.target.closest("a[href]");if(!a)return;const u=a.getAttribute("href");
    if(/^https?:/.test(u)){e.preventDefault();APP.open(u)}
    if(e.target.id==="upGo"){e.preventDefault();APP.open(APP.update.url)}
    if(e.target.id==="upNow"){e.preventDefault();APP.win("restart-update")}},true)}
/* tests (tests/*.mjs) reach the app's functions through this hook — only on a local dev server */
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname))window.__T={near:searchNear,qhParse,lsUse,get LSETS(){return LSETS},get LSS(){return LSS},lSet,get DB(){return DB},get GG(){return GG},get BOSS(){return BOSS},get NODE_ITEMS(){return NODE_ITEMS},gBs,rankNodes,recipe,usedIn,nearTown,get VNPC(){return VNPC},get NODES(){return NODES},get GMEM(){return window.GMEM},get MYGEAR(){return MYGEAR},get LIFE(){return LIFE},get ME(){return ME},calc,craftCost,isBuy,procOf,outPer,chainExp,search,renderList,renderItem,route,calcGear,lifeStats,lifeSkill,lifeProgress,setGear,setSkills,loadGear,loadLife,lifeLoad,myAP,get SKILLS(){return SKILLS}};
/* boss week on phones: swipe left/right on the day list to change the day */
{let sx=0,sy=0;document.addEventListener("touchstart",e=>{if(!e.target.closest("[data-bswipe]"))return;sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 document.addEventListener("touchend",e=>{if(!sx||!e.target.closest("[data-bswipe]")){sx=0;return}const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;sx=0;
   if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.5)return;const order=[1,2,3,4,5,6,0],i=order.indexOf(BDAY??new Date().getDay());
   BDAY=order[(i+(dx<0?1:6))%7];const w=document.querySelector(".bwk");if(w)w.outerHTML=bossWeek()},{passive:true})}
/* phones: swipe right from the left edge opens the tabs drawer, swipe left closes it (not on the map or in a dialog) */
{let g=null;document.addEventListener("touchstart",e=>{g=null;if(!mobile()||!$("#mapWrap").hidden||document.querySelector(".dlg.open")||e.touches.length>1)return;
   const t=e.touches[0],open=$("#aside").classList.contains("show");if(open||t.clientX<=40)g={x:t.clientX,y:t.clientY,open}},{passive:true});
 document.addEventListener("touchend",e=>{if(!g)return;const t=e.changedTouches[0],dx=t.clientX-g.x,dy=t.clientY-g.y,s=g;g=null;
   if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.5)return;
   if(!s.open&&dx>0){$("#aside").classList.add("show");renderMCats()}else if(s.open&&dx<0)$("#aside").classList.remove("show")},{passive:true})}
heroFor(tab);
