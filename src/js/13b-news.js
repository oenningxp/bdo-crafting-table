/* ================= COUPONS · PATCH & EVENTS =================
   /api/news (the server checks once an hour): coupon codes and patch notes from garmoth.com,
   the weekly event posts Pearl Abyss puts on Steam (already turned into safe HTML by the server) */
const CPN="Coupons",PEV="Patch & Events";
let NEWS=LS.get("bdoct-news",null),newsAt=0,newsBusy=null;
function loadNews(){if(newsBusy)return newsBusy;if(NEWS&&Date.now()-newsAt<30*60000)return Promise.resolve(NEWS);
  newsBusy=fetch("/api/news").then(r=>r.ok?r.json():null).then(j=>{if(j&&(j.coupons||j.events)){NEWS=j;newsAt=Date.now();LS.set("bdoct-news",j);
    renderTabs();if(tab===CPN||tab===PEV){listDirty();render()}}return NEWS}).catch(()=>NEWS).finally(()=>{newsBusy=null});return newsBusy}
setTimeout(loadNews,2500);
const dur=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return d?`${d}d ${h}h`:h?`${h}h ${m}m`:`${m}m`};
const dDate=t=>new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
const dShort=t=>new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short"});
const activeCoupons=()=>((NEWS&&NEWS.coupons)||[]).filter(c=>!c.exp||c.exp>Date.now());
/* events going on now, one per title (the same event shows up in several weekly posts), ending soonest first */
function activeEvents(){const out=[],seen=new Set(),n=Date.now();
  for(const p of (NEWS&&NEWS.events)||[])p.sections.forEach((s,i)=>{if(!s.end||s.end<n||!s.title||seen.has(s.title))return;seen.add(s.title);out.push({p,s,i})});
  return out.sort((a,b)=>a.s.end-b.s.end)}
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
function renderCoupons(code){const v=$("#view");loadNews();if(!NEWS){v.innerHTML=newsWait("Coupons");return}
  const n=Date.now(),act=activeCoupons(),old=(NEWS.coupons||[]).filter(c=>c.exp&&c.exp<=n);
  const card=c=>{const gone=c.exp&&c.exp<=n,left=c.exp-n;
    return `<div class="cpn${gone?" gone":""}${c.code===code?" hl":""}" id="cpn-${esc(c.code)}">
      <div class="cph"><code>${esc(c.code)}</code>${gone?"":`<button class="pri" data-copy="${esc(c.code)}">Copy</button>`}</div>
      <div class="cpm">${!c.exp?"No end date":gone?`Expired ${dDate(c.exp)}`:`<span class="${left<3*864e5?"soon":""}">Expires in ${dur(left)}</span> · ${dDate(c.exp)}`} · ${c.regions?c.regions.map(r=>esc(r.toUpperCase())).join(" / "):"All regions"}</div>
      <div class="cpis">${c.items.map(newsItem).join("")}</div></div>`};
  v.innerHTML=`<div class="home"><h2>Coupons</h2>
    <p class="note">Codes for the NA/EU servers. Redeem in game: <b>ESC › Adventurer Support › Redeem Coupon Code</b>, or on the official website (Shop › Redeem Coupon). The rewards go to your mailbox.</p>
    ${act.length?`<div class="cpgrid">${act.map(card).join("")}</div>`:`<p class="note">No active codes right now.</p>`}
    ${old.length?`<details class="cpold"><summary>Expired recently (${old.length})</summary><div class="cpgrid">${old.map(card).join("")}</div></details>`:""}
    <p class="note">Codes: <a href="https://garmoth.com/coupons" target="_blank" rel="noopener">garmoth.com</a>, checked every hour.</p></div>`;
  if(code){const el=document.getElementById("cpn-"+code);if(el){if(el.closest("details"))el.closest("details").open=true;el.scrollIntoView({block:"center"})}}}
async function copyCode(code,el){let ok=false;try{await navigator.clipboard.writeText(code);ok=true}catch{
    const t=document.createElement("textarea");t.value=code;document.body.appendChild(t);t.select();try{ok=document.execCommand("copy")}catch{}t.remove()}
  if(!el)return;el.classList.add(ok?"copied":"nocopy");if(el.tagName==="BUTTON"){const o=el.textContent;el.textContent=ok?"Copied ✓":"Copy failed";setTimeout(()=>{el.textContent=o},1600)}
  setTimeout(()=>el.classList.remove("copied","nocopy"),1600)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-copy]");if(b)copyCode(b.dataset.copy,b)});

/* ---- Patch & Events ---- */
const evTitle=t=>t.replace(/^\[[^\]]+\]\s*/,"");
function pevList(){if(!NEWS)return `<div class="hint">Loading…</div>`;const cur=location.hash.slice(1),n=Date.now();
  const row=(go,name,sub)=>`<div class="row ${go===cur?"on":""}" data-go="${esc(go)}"><span class="nm">${esc(name)}</span>${sub?`<span class="sub">${esc(sub)}</span>`:""}</div>`;
  const ev=activeEvents();
  return (ev.length?`<div class="hint">Events now · ends in</div>`+ev.map(({p,s,i})=>row(`ev-${p.id}-${i}`,s.title,dur(s.end-n))).join(""):"")+
    `<div class="hint">Weekly event posts</div>`+(NEWS.events||[]).map(p=>row(`ev-${p.id}`,evTitle(p.title),dShort(p.date))).join("")+
    `<div class="hint">Patch notes</div>`+(NEWS.patches||[]).map(x=>row(`pn-${x.no}`,x.title.replace(/^Patch Notes\s*-\s*/i,""),"")).join("")}
function renderPev(id){const v=$("#view");loadNews();if(!NEWS){v.innerHTML=newsWait("Patch &amp; Events");return}
  const n=Date.now(),m=/^ev-(\d+)(?:-(\d+))?$/.exec(id||""),post=m&&(NEWS.events||[]).find(p=>p.id===m[1]);
  const when=s=>s.end?(s.end<n?`Ended ${dDate(s.end)}`:`${s.start>n?`Starts ${dDate(s.start)} · `:""}<b class="${s.end-n<2*864e5?"soon":""}">Ends in ${dur(s.end-n)}</b> · ${dDate(s.end)}`):"";
  if(post){v.innerHTML=`<div class="home evpost"><p class="note"><a href="#">‹ Patch &amp; Events</a> · ${dDate(post.date)}</p><h2>${esc(evTitle(post.title))}</h2>
      <div class="acts"><a class="btn" href="${esc(post.url)}" target="_blank" rel="noopener">Official page ↗</a></div>
      ${post.sections.map((s,i)=>`<section class="evs${m[2]==i?" hl":""}" id="evs-${i}"><h3>${esc(s.title)}</h3>${when(s)?`<p class="evw">${when(s)}</p>`:""}<div class="evbody">${s.html}</div></section>`).join("")}
      <p class="note">From the Black Desert posts on Steam.</p></div>`;
    if(m[2]!=null){const el=document.getElementById("evs-"+m[2]);if(el)el.scrollIntoView({block:"start"})}else scrollTo(0,0);return}
  const pn=/^pn-(\d+)$/.exec(id||""),ev=activeEvents();
  v.innerHTML=`<div class="home"><h2>Patch &amp; Events</h2><p class="note">NA/EU events going on now and the latest patch notes, checked every hour.</p>
    <h3>Events now (${ev.length})</h3>
    ${ev.length?`<div class="evgrid">${ev.map(({p,s,i})=>`<a class="evc" href="#ev-${esc(p.id)}-${i}"><b>${esc(s.title)}</b><small>${when(s)}</small></a>`).join("")}</div>`:`<p class="note">Nothing found right now — see the weekly posts below.</p>`}
    <h3>Patch notes</h3>
    <div class="pnl">${(NEWS.patches||[]).map(x=>`<div class="pn${pn&&+pn[1]===x.no?" hl":""}" id="pn-${x.no}"><div><b>${esc(x.title)}</b><small>${esc(x.line)}</small></div><a class="btn" href="${esc(x.url)}" target="_blank" rel="noopener">Read ↗</a></div>`).join("")}</div>
    <p class="note">Class changes with old and new values: <a href="https://garmoth.com/patch-notes" target="_blank" rel="noopener">garmoth.com/patch-notes</a>.</p>
    <h3>Weekly event posts</h3>
    <div class="pnl">${(NEWS.events||[]).map(p=>`<a class="pn" href="#ev-${esc(p.id)}"><div><b>${esc(evTitle(p.title))}</b><small>${dDate(p.date)} · ${p.sections.length} event${p.sections.length===1?"":"s"}</small></div><span class="btn">Open</span></a>`).join("")}</div>
    <p class="note">Events: Black Desert posts on Steam · patch notes: garmoth.com and the official site.</p></div>`;
  if(pn){const el=document.getElementById("pn-"+pn[1]);if(el)el.scrollIntoView({block:"center"})}}
