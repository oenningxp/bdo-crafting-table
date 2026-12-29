/* ================= SHARE A RECIPE OR A SHOPPING LIST BY LINK (#share/…) =================
   #share/beer_100.meat-pie_50~g.dough-any_barley-dough~r.beer_1~b.wheat-flour_1
   items with their amounts, then the choices that count in them: swapped ingredients (g), recipe variants (r), buy (1) or craft (0) (b).
   Whoever opens it sees it with those choices, without touching their own until they press a button. */
const SHU=location.protocol.startsWith("http")&&!window.BDOCT_APP?location.origin+"/":"https://bdocraft.com/";
function shMake(I){const g={},r={},b={},see=(n,top)=>{if(rsel[n.id]>0)r[n.id]=rsel[n.id];if(!top&&n.id in buy&&recipe(n.id))b[n.id]=buy[n.id]?1:0;if(!n.kids)return;for(const x of recipe(n.id).i)if(x.grp&&GROUP_PICK[x.grp])g[x.grp]=GROUP_PICK[x.grp];n.kids.forEach(k=>see(k))};
  for(const k in I)see(calc(k,I[k],new Set()),1);const s=o=>Object.entries(o).map(([k,v])=>k+"_"+v).join(".");
  return SHU+"#share/"+[s(I),...[["g",g],["r",r],["b",b]].filter(x=>Object.keys(x[1]).length).map(([n,o])=>n+"."+s(o))].join("~")}
function shRead(t){const S={i:{},g:{},r:{},b:{}},P=String(t).split("~"),pairs=x=>x.split(".").map(y=>{const j=y.lastIndexOf("_");return [y.slice(0,j),y.slice(j+1)]}).filter(([k,v])=>/^[a-z0-9-]+$/.test(k)&&v);
  for(const [k,v] of pairs(P[0]).slice(0,100))if(DB[k]&&recipe(k)&&+v>0)S.i[k]=Math.min(1e8,Math.floor(+v));
  for(const x of P.slice(1)){const n=x[0],L=pairs(x.slice(2)).slice(0,200);for(const [k,v] of L){if(n==="g"){const G=(window.GMEM||{})[k];if(G&&DB[v]&&G.mem.includes(v))S.g[k]=v}else if(n==="r"){if(DB[k]&&(DB[k].r||[])[+v])S.r[k]=+v}else if(n==="b"&&DB[k])S.b[k]=v==="1"}}
  return S}
/* counts something as if S were the player's own list and choices */
function shWith(S,f){const o=[SL,have,GROUP_PICK,rsel,buy];SL={i:S.i,town:o[0].town};have={};GROUP_PICK=S.g;rsel=S.r;buy=S.b;applyGroups();try{return f()}finally{[SL,have,GROUP_PICK,rsel,buy]=o;applyGroups()}}
const shTake=S=>{Object.assign(GROUP_PICK,S.g);Object.assign(rsel,S.r);Object.assign(buy,S.b);for(const [k,v] of [["grp",GROUP_PICK],["rsel",rsel],["buy",buy]])LS.set("bdoct-"+k,v);applyGroups();rebuild()};
function renderShare(t){const v=$("#view"),S=shRead(t),K=Object.keys(S.i);
  if(!K.length){v.innerHTML=`<div class="home"><h2>Shared list</h2><p class="note">${GAME?"This link has no recipe we know. It may have been cut when it was copied.":"Loading…"}</p></div>`;return}
  const R=shWith(S,slRun),one=K.length===1,n=Object.keys(R.tot).length,row=([k,q])=>`<div class="shr">${slot(k,36)}<span><a href="#${esc(k)}" class="n${(DB[k]||{}).gr||0}">${esc(nm(k))}</a></span><b>${fmt(q)}</b></div>`,sec=(t,s,L)=>L.length?`<h3>${esc(t)}</h3>${s?`<p class="note">${esc(s)}</p>`:""}<div class="slb">${L.map(row).join("")}</div>`:"";
  const ch=[...Object.entries(S.g).map(([g,k])=>`${GMEM[g].label}: ${nm(k)}`),...Object.entries(S.b).map(([k,b])=>`${b?"buy":"craft"} ${nm(k)}`)];
  v.innerHTML=`<div class="home"><h2>${one?esc(nm(K[0])):"Shared list"}</h2><p class="note lnote">Someone shared this with you. Nothing of yours changes until you press a button.</p>
  <div class="afq"><b>To craft</b><div class="afx">${K.map(k=>`<div>${slot(k,30)}<a href="#${esc(k)}" class="n${DB[k].gr||0}">${esc(nm(k))}</a><b>${fmt(S.i[k])}×</b></div>`).join("")}</div>
  <p class="cltout">${fmt(n)} material${n>1?"s":""}: <b>${short(Math.round(R.silver.m))}</b> on the market and <b>${short(Math.round(R.silver.n))}</b> at NPCs, <b>${fmtLT(R.lt)}</b> in weight.</p>
  ${ch.length?`<p class="note">Choices that come with it: ${esc(ch.join(" · "))}.</p>`:""}
  <div class="acts"><button class="pri" data-shuse="list">Add to my shopping list</button>${one?`<button data-shuse="${esc(K[0])}">Open in the calculator</button>`:""}</div></div>
  ${sec("Central Market","",R.market)}${sec("NPCs","",R.stops.flatMap(s=>s.L))}${sec("Not sold","Gather, farm or craft these.",R.other)}</div>`}
async function shSend(b,url){const was=b.textContent,say=t=>{b.textContent=t;setTimeout(()=>{if(b.isConnected)b.textContent=was},2500)};
  if(mobile()&&navigator.share){try{await navigator.share({title:"BDO Crafting Table",url});return}catch(e){if(e&&e.name==="AbortError")return}}
  try{await navigator.clipboard.writeText(url);say("✓ Link copied")}catch(e){libPop(`${libHead("","Copy this link","")}<input readonly value="${esc(url)}" style="width:100%" onfocus="this.select()">`,"Copy this link")}}
$("#view").addEventListener("click",e=>{const x=e.target.closest("[data-share],[data-shuse]");if(!x)return;const D=x.dataset;
  if(D.share){shSend(x,shMake(D.share==="list"?Object.fromEntries(slKeys().map(k=>[k,SL.i[k]])):{[D.share]:settings.qty}));return}
  const S=shRead(libSub());shTake(S);if(D.shuse==="list"){for(const k in S.i)SL.i[k]=(SL.i[k]||0)+S.i[k];slSave();location.hash="list"}else{const k=D.shuse;settings.qty=S.i[k];qtyFor=k;LS.set("bdoct-set",settings);location.hash=k}});
