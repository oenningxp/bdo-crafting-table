/* ================= CALCULATOR ================= */
const DEF_BUY=["salt","cooking-honey"];const vendorPrice=id=>{const x=DB[id]&&DB[id].gm;return x&&x.v&&x.bp?x.bp:0};
const GEAR=new Set(["MainWeapon","SubWeapon","Armor","Accessory"]);
const gearRecipe=id=>{const r=recipe(id);return !!r&&r.i.some(x=>{const g=DB[x[0]]&&DB[x[0]].gm;return g&&GEAR.has(g.c)})};
/* Central Market prices (via our Worker, the whole market every 30 min; newer only with a button: mktLive) */
let MARKET=null;const mkt=id=>{const g=DB[id]&&DB[id].gid,x=MARKET&&g&&MARKET.p[g];return x&&x[0]?x:null};
/* grind loot that isn't on the market (Inner Edania junk…) is worth what an NPC pays for it */
const lootValue=id=>{const it=DB[id],x=it&&it.gm;return x&&x.sv&&!mkt(id)&&(it.gg||it.oz||x.gs)?x.sv:0};
const autoPrice=id=>vendorPrice(id)||(mkt(id)?mkt(id)[0]:0)||lootValue(id);
/* prices: the server refreshes them every 30 min; this browser keeps its copy until the prices in it are 30 min old (shared by its tabs) */
/* a redraw that nobody asked for (prices arrived, another window or device changed something) waits while a field of the page is being
   typed in: it would replace the field and take the cursor away (29/12/2026) */
let calmT=null;function calm(fn){const a=document.activeElement;if(a&&a.matches("input:not([type=checkbox]):not([type=radio]),textarea")&&$("#view").contains(a)){clearTimeout(calmT);calmT=setTimeout(()=>calm(fn),700);return}fn()}
let mktAt=0;function loadMarket(){const c=LS.get("bdoct-mkt",null);if(c&&c.d&&Date.now()-c.at<30*60000){mktAt=c.at;MARKET=c.d;watchCheck();calm(()=>{listDirty();render()});return}
  mktAt=Date.now();getPart("p","/api/prices").then(d=>{const was=MARKET;MARKET=d;/* an entry read live after this sweep stays */if(was)for(const g in LIVE)if(LIVE[g]>d.t&&was.p[g])d.p[g]=was.p[g];mktAt=Math.max(d.t||0,Date.now()-25*60000);LS.set("bdoct-mkt",{at:mktAt,d});watchCheck();calm(()=>{listDirty();render()})}).catch(()=>{mktAt=Date.now()-28*60000})} // failed: keep what we have, try again in 2 min
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?"just now":m<60?m+" min ago":Math.round(m/60)+" h ago"};
/* ---- the market is read by itself once every 30 min only; anything newer is asked for with a button (his rules, 01/01/2027).
   Recipe and Shopping List: reads what that page needs, once every 2 min. AFK Planner: reads the whole market for everybody, and after
   somebody presses it nobody can for 15 min. LIVE: game id → when it was read. CD: button → until when it waits */
const LIVE={},CD={},LVM={};let liveBusy="";
const mktOf=ids=>[...new Set([...ids].map(k=>DB[k]&&DB[k].gid).filter(g=>g&&MARKET&&MARKET.p[g]))];
function matsOf(id,out=new Set(),d=0){if(out.has(id)||d>4)return out;out.add(id);const r=recipe(id);if(r)for(const x of r.i){matsOf(x[0],out,d+1);for(const a of x[2]||[])out.add(a)}return out}
const liveIds=k=>k==="list"?new Set(slKeys().flatMap(x=>[...matsOf(x)])):matsOf(k);
/* when the oldest of these was read */
const mktAgo=ids=>{const t=mktOf(ids).map(g=>Math.max(LIVE[g]||0,MARKET.t));return ago(t.length?Math.min(...t):MARKET.t)};
const liveBtn=k=>{const w=Math.ceil(((CD[k]||0)-Date.now())/1000),T=k==="afk"?"Update the whole market":"Update market";
  return `<span class="lvs" data-lv="${esc(k)}"><button class="lvb" data-live="${esc(k)}"${liveBusy===k||w>0?" disabled":""}>${liveBusy===k?"Updating…":w>0?`Update again in ${Math.floor(w/60)}:${String(w%60).padStart(2,"0")}`:T}</button>${LVM[k]?`<small>${esc(LVM[k])}</small>`:""}</span>`};
function livePaint(){document.querySelectorAll("[data-lv]").forEach(b=>{const h=liveBtn(b.dataset.lv);if(b.outerHTML!==h)b.outerHTML=h})}
setInterval(()=>{if(document.visibilityState==="visible"&&document.querySelector("[data-live]:disabled"))livePaint()},1000);
const mktLine=id=>MARKET&&mktOf(matsOf(id)).length?`<p class="note lvl">Central Market updated ${mktAgo(matsOf(id))} ${liveBtn(id)}</p>`:"";
async function mktLive(k){if(!MARKET||liveBusy||(CD[k]||0)>Date.now())return;liveBusy=k;LVM[k]="";livePaint();
  try{
    if(k==="afk"){const r=await fetch("/api/market-update",{method:"POST"});if(!r.ok)throw 0;const d=await r.json();CD.afk=Date.now()+d.wait;
      if(d.t>MARKET.t){for(const g in LIVE)if(LIVE[g]>d.t&&MARKET.p[g])d.p[g]=MARKET.p[g];MARKET={t:d.t,p:d.p}}
      if(!d.now)LVM.afk=`Another player updated it ${ago(d.t)}.`}
    else{const L=mktOf(liveIds(k)).sort((a,b)=>a-b).slice(0,600),C=[];for(let i=0;i<L.length;i+=120)C.push(L.slice(i,i+120));
      const A=await Promise.all(C.map(c=>fetch("/api/stock?ids="+c.join(",")).then(r=>{if(!r.ok)throw 0;return r.json()})));
      A.forEach((d,i)=>{for(const g of C[i]){LIVE[g]=d.t;if(d.p[g])MARKET.p[g]=d.p[g]}});CD[k]=Math.max(Date.now()+5000,Math.min(Date.now(),...A.map(d=>d.t))+120000)}
    LS.set("bdoct-mkt",{at:mktAt,d:MARKET});watchCheck()
  }catch(e){LVM[k]="The market didn't answer. Try again in a moment.";CD[k]=Date.now()+10000}
  liveBusy="";const h=location.hash.slice(1),v=$("#view"),y=v.scrollTop;if(DB[h]){render();v.scrollTop=y}else if(tab===AFT)afPaint();else if(tab===SLT)slRe();livePaint()}
document.addEventListener("click",e=>{const b=e.target.closest("[data-live]");if(b){e.preventDefault();mktLive(b.dataset.live)}});
/* Buy or craft? Unless the user ticks it, each sub-material is bought when the market price is
   lower than crafting it (or when its recipe can't be priced), crafted otherwise. */
const unitPrice=id=>prices[id]||autoPrice(id)||0;
let COST={};
/* fixed exchanges (e.g. Heating Apeiron Ring → 10 Twilight) ignore the mastery yield */
/* procs: cooking / alchemy / processing make 1–4 per craft (≈2.5). Mastery raises the chance of the max (4):
   average = 2.5 + 1.5 × max-chance (game mastery tables, 50-mastery steps). Cooking can also give the higher-grade dish
   (e.g. Steaming Hot …) on top: chance × 1–2 of them. "Avg. output per craft" typed by hand overrides all this. */
const MAST_COOK=[[0,0,0],[0.0064,0.0025,0.0064],[0.009604,0.0036,0.009604],[0.013456,0.0049,0.013456],[0.017956,0.0064,0.017956],[0.023104,0.0081,0.023104],[0.0289,0.01,0.0289],[0.035344,0.0121,0.035344],[0.042436,0.0144,0.042436],[0.050176,0.0169,0.050176],[0.058564,0.0196,0.058564],[0.0676,0.0225,0.0676],[0.077284,0.0256,0.077284],[0.087616,0.0289,0.087616],[0.098596,0.0324,0.098596],[0.110224,0.0361,0.110224],[0.1225,0.04,0.1225],[0.135424,0.0441,0.135424],[0.148996,0.0484,0.148996],[0.163216,0.0529,0.163216],[0.178084,0.0576,0.178084],[0.1936,0.0625,0.1936],[0.209764,0.0676,0.209764],[0.226576,0.0729,0.226576],[0.244036,0.0784,0.244036],[0.262144,0.0841,0.262144],[0.2809,0.09,0.2809],[0.300304,0.0961,0.300304],[0.320356,0.1024,0.320356],[0.341056,0.1089,0.341056],[0.362404,0.1156,0.362404],[0.3844,0.1225,0.3844],[0.407044,0.1296,0.407044],[0.430336,0.1369,0.430336],[0.454276,0.1444,0.454276],[0.478864,0.1521,0.478864],[0.5041,0.16,0.5041],[0.529984,0.1681,0.529984],[0.556516,0.1764,0.556516],[0.583696,0.1849,0.583696],[0.611524,0.1936,0.611524],[0.619172,0.19602,0.619172],[0.62682,0.19844,0.62682],[0.634468,0.20086,0.634468],[0.642116,0.20328,0.642116],[0.649764,0.2057,0.649764],[0.657412,0.20812,0.657412],[0.66506,0.21054,0.66506],[0.672708,0.21296,0.672708],[0.680356,0.21538,0.680356],[0.688004,0.2178,0.688004],[0.695652,0.22022,0.695652],[0.7033,0.22264,0.7033],[0.710948,0.22506,0.710948],[0.718596,0.22748,0.718596],[0.726244,0.2299,0.726244],[0.733892,0.23232,0.733892],[0.74154,0.23474,0.74154],[0.749188,0.23716,0.749188],[0.756836,0.23958,0.756836],[0.7645,0.242,0.7645]];
/* alchemy: product-increase chance per 300 mastery (same 2.5 + 1.5 × chance rule) */
const MAST_ALC=[0,0.121104,0.219024,0.345744,0.5,0.5625,0.625,0.625,0.625,0.625,0.625];
const procSk=r=>!r||r.fx||r.self||r.i.some(x=>x.en)?"":r.sk===SK_COOK&&!r.pt?SK_COOK:r.sk===SK_ALC&&!r.pt?SK_ALC:r.sk===SK_PRO?SK_PRO:"";
function procOf(r){const sk=procSk(r);if(!sk)return {n:1,rare:0,sk};const m=sk===SK_PRO?0:skillNow(sk.toLowerCase()).mast;
  if(sk===SK_PRO)return {n:r.av||2.5,rare:0,sk,m};
  if(sk===SK_ALC){const i=Math.min(10,m/300),a=MAST_ALC[Math.floor(i)],b=MAST_ALC[Math.min(10,Math.floor(i)+1)],c=a+(b-a)*(i-Math.floor(i));return {n:2.5+1.5*c,rare:0,sk,m,c}}
  const t=MAST_COOK[Math.min(60,Math.floor(m/50))];return {n:2.5+1.5*t[0],rare:t[1]*(1.5+0.5*t[2]),sk,m,c:t[0],rc:t[1]}}
/* the higher-grade dish a cooking recipe can give on top (listed byproduct, else the next game id of the same kind, e.g. Steaming Hot …) */
function rareOf(id){const r=recipe(id);if(r&&r.by&&r.by[0])return r.by[0];const it=DB[id];if(!it||!it.gid)return null;
  const k=GID2[String(+it.gid+1)];return k&&DB[k]&&nm(k)!==nm(id)&&nm(k).toLowerCase().includes(nm(id).toLowerCase())?k:null}
const r2=x=>(Math.round(x*100)/100).toLocaleString("en-US");
function procNote(id){const r=recipe(id),P=procOf(r),rid=P.rare?rareOf(id):null;
  return (P.sk===SK_COOK?`Each craft makes 1–4 (≈${r2(P.n)} with ${P.m?"your":"no"} mastery)${rid?` plus ~${r2(P.rare)} ${esc(nm(rid))}`:""} — ${P.m?`your Cooking mastery is ${fmt(P.m)}`:"set your level and life gear in Profile › Life skills for your mastery"}.`:P.sk===SK_ALC?`Each craft makes 1–4 (≈${r2(P.n)} with ${P.m?"your":"no"} mastery) — ${P.m?`your Alchemy mastery is ${fmt(P.m)}`:"set your level and life gear in Profile › Life skills for your mastery"}.`:P.sk===SK_PRO?`Processing makes ${r.av?"1–2":"1–4"} per craft (≈${r.av||2.5} on average; mastery doesn’t change it).`:"Crafting makes the listed amount per craft.")+" Each sub-material is bought or crafted automatically — whichever is cheaper at market prices. Tick or untick “buy instead” to choose yourself."}
const outPer=r=>(r.o||1)*(r.fx?1:procOf(r).n);
function craftCost(id,seen){const r=recipe(id);if(!r)return null;let sum=0;
  for(const x of r.i){const c=bestCost(pickAlt(x,seen),seen);if(c==null)return null;sum+=c*x[1]}
  return sum/outPer(r)}
function bestCost(id,seen){if(id in COST)return COST[id];if(seen.has(id))return unitPrice(id)||null;
  const s2=new Set(seen);s2.add(id);const mk=unitPrice(id)||null;let v;
  if(buy[id]===true)v=mk;else if(buy[id]===false)v=craftCost(id,s2);
  else{const cc=(DEF_BUY.includes(id)||vendorPrice(id)||gearRecipe(id))?null:craftCost(id,s2);v=mk!=null&&(cc==null||mk<=cc)?mk:cc}
  return COST[id]=v}
/* "any of" slots: use the cheapest priced option */
function pickAlt(x,seen){if(!x[2]||!x[2].length||(x.grp&&GROUP_PICK[x.grp]))return x[0];let best=x[0],bc=bestCost(x[0],seen||new Set());
  for(const a of x[2]){const c=bestCost(a,seen||new Set());if(c!=null&&(bc==null||c<bc)){bc=c;best=a}}return best}
function isBuy(id){if(id in buy)return buy[id];if(!recipe(id))return true;if(DEF_BUY.includes(id)||vendorPrice(id)||gearRecipe(id))return true;
  const mk=unitPrice(id);if(!mk)return false;const cc=craftCost(id,new Set([id]));return cc==null||mk<=cc}
function calc(id,qty,seen){if(!seen.size)COST={};const r=recipe(id);if(!r||(seen.size&&isBuy(id))||seen.has(id))return{id,qty,leaf:true};const s2=new Set(seen);s2.add(id);
  const crafts=Math.ceil(qty/outPer(r));return{id,qty,crafts,kids:r.i.map(x=>calc(pickAlt(x,s2),crafts*x[1],s2))}}
/* life skill EXP the whole chain gives, per skill (each step's EXP per craft × its crafts) */
function chainExp(n,acc){if(n.leaf)return acc;const r=recipe(n.id);if(r&&r.exp&&n.crafts){const k=r.sk||"Other";acc[k]=(acc[k]||0)+r.exp*n.crafts}n.kids.forEach(k=>chainExp(k,acc));return acc}
function leaves(n,acc){if(n.leaf)acc[n.id]=(acc[n.id]||0)+n.qty;else n.kids.forEach(k=>leaves(k,acc));return acc}
let CUR_TREE=null;
/* sub-recipes start collapsed; open ones are remembered by their path in the tree */
const treeOpen=new Set();
/* grind junk (no market price) shows the spot it comes from: "Branch of Abundance (Aphrodon Temple)" */
function spotTag(k){const it=DB[k];if(!it||mkt(k))return "";const sp=(it.gg&&it.gg[0]&&it.gg[0][0])||(it.grind&&it.grind[0])||(it.oz&&it.oz[0]);
  return sp&&sp.n?`<small class="spot">(${esc(sp.n.replace(/^Lv\. ?\d+ /,""))})</small>`:""}
/* recipes of one item that differ in a single ingredient (Jar of Plenty: Good Feed or Organic Feed): that ingredient gets a swap button.
   → for ingredient j of the chosen recipe: [[recipe number, item, amount]…], the chosen one first */
function recipeSwaps(id,j){const rs=(DB[id]||{}).r||[],r=recipe(id);if(rs.length<2||!r||!r.i[j]||r.i[j].grp)return [];const me=r.i[j],rest=r.i.filter(x=>x!==me).map(x=>x[0]).sort().join(),o=[],seen={[me[0]]:1};
  rs.forEach((y,n)=>{if(y===r||y.sk!==r.sk||(y.pt||"")!==(r.pt||"")||y.i.length!==r.i.length)return;const d=y.i.filter(x=>!r.i.some(z=>z!==me&&z[0]===x[0]));if(d.length!==1||seen[d[0][0]]||y.i.filter(x=>x!==d[0]).map(x=>x[0]).sort().join()!==rest)return;seen[d[0][0]]=1;o.push([n,d[0][0],d[0][1]])});
  return o.length?[[rs.indexOf(r),me[0],me[1]],...o]:[]}
const swapBtn=(id,j)=>recipeSwaps(id,j).length?`<button class="swap" data-rswap="${esc(id)}|${j}" title="Swap for another ingredient this recipe accepts" aria-label="Swap ingredient">⇄</button>`:"";
function treeHTML(n,root,path,swap){const r=recipe(n.id);path=(path||"")+"/"+n.id;const open=root||treeOpen.has(path);
  const tog=r&&!root?`<label title="${n.id in buy?"Your choice":"Auto: whichever is cheaper at market prices"}"><input type="checkbox" data-buy="${esc(n.id)}" ${isBuy(n.id)?"checked":""}> buy instead${n.id in buy?"":" <i>(auto)</i>"}</label>`:"";
  const ex=r&&r.sk==="Exchange",info=n.leaf?(r?"<small>bought</small>":"<small>base material</small>"):`<small>${fmt(n.crafts)} ${ex?"exchange":"craft"}${n.crafts>1?"s":""}</small>`;
  /* an exchange that takes any one of several items (Divine Coin): the other choices are listed under the one counted */
  const alts=ex&&!n.leaf&&open&&DB[n.id].r.length>1?DB[n.id].r.filter(x=>x!==r&&x.i.length===1).map(x=>{const k=x.i[0][0];
    return `<li class="alt"><span class="tn"><span class="tw0"></span><b class="q"><i>or</i> ${fmt(n.crafts*x.i[0][1])}×</b>${slot(k,26)}<span class="tx"><a href="#${esc(k)}" class="n${(DB[k]||{}).gr||0}">${esc(nm(k))}</a>${spotTag(k)||"<small>base material</small>"}</span></span></li>`}).join(""):"";
  const tw=n.kids&&!root?`<button class="tw${open?" on":""}" data-tw="${esc(path)}" aria-expanded="${open}" aria-label="${open?"Collapse":"Expand"} ${esc(nm(n.id))}">${open?"▾":"▸"}</button>`:`<span class="tw0"></span>`;
  return `<li><span class="tn">${tw}<b class="q">${fmt(n.qty)}×</b>${slot(n.id,26)}<span class="tx"><a href="#${esc(n.id)}" class="n${(DB[n.id]||{}).gr||0}">${esc(nm(n.id))}</a>${n.leaf&&spotTag(n.id)?spotTag(n.id):spotTag(n.id)+info}</span>${swap||""}${tog}</span>${n.kids&&open?`<ul class="tree">${n.kids.map((k,j)=>treeHTML(k,false,path,swapBtn(n.id,j))).join("")}${alts}</ul>`:""}</li>`}
function allPaths(n,path,out){path=(path||"")+"/"+n.id;if(n.kids){out.push(path);n.kids.forEach(k=>allPaths(k,path,out))}return out}
/* item weight in LT (from the game's item table) */
const wtOf=k=>{const g=DB[k]&&DB[k].gm;return g&&g.wt?g.wt:0};
const fmtLT=n=>(Math.round(n*100)/100).toLocaleString("en-US",{maximumFractionDigits:2})+" LT";
/* what is in the bag when crafting starts: the recipe's own ingredients (a Lump of Raw Sugar, not the raw sugar it is made of) */
function bagOf(tree){let w=0,miss=0;for(const k of tree.kids||[]){const x=wtOf(k.id);if(x)w+=x*k.qty;else miss++}return {w,miss}}
/* Feathery Steps, the fairy's skill: no weight penalty up to 105% (I) … 125% (V) of the limit. The limit the game shows doesn't include it */
/* 1% under what the fairy allows (105–125%): right at it the game already slows the character down (his test, 30/12/2026). What is shown stays the fairy's own number */
const fairyOf=n=>n?1.05-.01+.05*(Math.min(5,n)-1):1,fairyP=()=>fairyOf(Math.max(0,+settings.fairy||0)),fairyT=()=>settings.fairy?` with your fairy (${100+5*Math.min(5,+settings.fairy)}%)`:"",FYR=["","I","II","III","IV","V"];
const ltFree=more=>Math.max(0,((settings.lt||0)+(more||0))*fairyP()-(settings.ltc||0));
/* how much fits in a weight limit: the most crafts whose ingredients, and what they make on average, both stay within it */
function loadOf(id,crafts){const r=recipe(id),q=Math.max(1,Math.floor(crafts*outPer(r)+1e-6)),{w:mat,miss}=bagOf(calc(id,q,new Set()));
  const P=procOf(r),rare=!r.fx&&P.rc>0?rareOf(id):null;return {crafts,q,mat,miss,out:wtOf(id)*crafts*outPer(r)+(rare?wtOf(rare)*crafts*P.rare:0)}}
function fitLt(id,free){const r=recipe(id),lt=free||ltFree();if(!r||!(free||settings.lt>0))return null;const one=loadOf(id,1),ok=x=>Math.max(x.mat,x.out)<=lt+1e-6;if(!one.mat)return {none:1};if(!ok(one))return {over:one};
  let lo=1,hi=2;while(hi<1e7&&ok(loadOf(id,hi))){lo=hi;hi*=2}while(hi-lo>1){const m=(lo+hi)>>1;ok(loadOf(id,m))?lo=m:hi=m}return loadOf(id,lo)}
/* a limit was typed: the amount becomes the most that fits */
function useLt(id){const f=fitLt(id);if(f&&f.q){settings.qty=f.q;LS.set("bdoct-set",settings);const i=$("#cQty");if(i)i.value=f.q}renderCalc(id);pinSync(id)}
function ltNote(id){const f=fitLt(id),fr=fmtLT(ltFree());if(!f)return "";if(f.none)return "The game data has no weight for these materials.";
  if(f.over)return `One craft needs ${fmtLT(Math.max(f.over.mat,f.over.out))}: it doesn't fit in ${fr}.`;
  return `<b>${fr}</b>${settings.ltc||settings.fairy?" free":""}${fairyT()} carries the ingredients for <b>${fmt(f.crafts)} craft${f.crafts>1?"s":""}</b> (≈${fmt(f.q)} made): ${fmtLT(f.mat)} of ingredients.${f.out>f.mat+.005?` They get heavier once crafted (${fmtLT(f.out)}), so the final weight is what sets this limit.`:""}${f.miss?` ${f.miss} ingredient${f.miss>1?"s have":" has"} no weight in the game data and ${f.miss>1?"aren't":"isn't"} counted.`:""}${settings.qty!==f.q?` <button data-uselt>Make ${fmt(f.q)}</button>`:""}`}
/* where a material drops while grinding (best community rate first, else the game's own drop list) */
function farmHint(k){const it=DB[k];if(!it)return "";
  if(it.gg&&it.gg.length){const [sp,rate]=[...it.gg].sort((a,b)=>gRate(b[0],b[1],false)-gRate(a[0],a[1],false))[0],r=gRate(sp,rate,false);
    return `<small class="farm">Farm: <a href="#grind-${sp.id}">${esc(sp.n)}</a> · ${num(r)}/h${it.gg.length>1?` · +${it.gg.length-1} more`:""}</small>`}
  if(it.oz&&it.oz.length)return `<small class="farm">Drops at: ${it.oz.slice(0,2).map(z=>z.sp?`<a href="#grind-${z.sp.id}">${esc(z.n)}</a>`:esc(z.n)).join(", ")}${it.oz.length>2?` +${it.oz.length-2}`:""}</small>`;
  return ""}
function renderCalc(id){const box=$("#calcOut");if(!box)return;if(!LDB){loadLife().then(d=>{if(d&&$("#calcOut"))renderCalc(id)})}{const n=$("#cNote");if(n)n.innerHTML=procNote(id);const l=$("#cLtOut");if(l){const h=ltNote(id);l.innerHTML=h;l.hidden=!h}}const tree=calc(id,settings.qty,new Set()),tot=leaves(tree,{});let cost=0,missing=0;
  /* "have": what you already own of a material (e.g. zone loot you are farming) — only the rest is bought */
  const rows=Object.keys(tot).sort((a,b)=>nm(a).localeCompare(nm(b))).map(k=>{const p=prices[k]||autoPrice(k),h=Math.min(+have[k]||0,tot[k]),left=tot[k]-h,sub=p?p*left:0;cost+=sub;if(!p&&left)missing++;
    return `<div class="bcard${left?"":" got"}">${slot(k,40,fmt(tot[k]))}<div class="bt"><a href="#${esc(k)}" class="n${(DB[k]||{}).gr||0}">${esc(nm(k))}</a><span class="bq"><input type="number" min="0" inputmode="numeric" data-price="${esc(k)}" value="${prices[k]||""}" placeholder="${autoPrice(k)?fmt(autoPrice(k)):"price"}" aria-label="Unit price" title="${vendorPrice(k)?"NPC vendor price":mkt(k)?"Central Market price":"No price yet"} — type to use your own"><b>${p?fmt(sub):"—"}</b></span>
      ${left?farmHint(k):""}<span class="bh"><label>Have <input type="number" min="0" inputmode="numeric" data-have="${esc(k)}" value="${haveV(k)}" placeholder="${havePh(k)}" aria-label="How many you have"></label><small>${left?`${fmt(left)} to go`:"✓ enough"}</small><i style="--p:${Math.round(h/tot[k]*100)}%"></i></span></div></div>`}).join("");
  /* a craft can make more than asked (10 Twilight per Apeiron, mass ×10): every item made is sold */
  const made=tree.crafts&&recipe(id)?Math.max(settings.qty,tree.crafts*outPer(recipe(id))):settings.qty;
  const sell=prices[id]||(mkt(id)?mkt(id)[0]:0),tax=settings.vp?.845:.65,rev=sell*made*tax,profit=rev-cost;
  const subs=allPaths(tree,"",[]).length-1;
  const {w:wIn,miss:wMiss}=bagOf(tree);let wRaw=0;for(const k in tot)wRaw+=wtOf(k)*tot[k];
  /* weight after crafting as a range: every craft at the lowest proc (1) … every craft at the highest (4, plus 2 of the higher-grade dish) */
  const R0=recipe(id),P0=procOf(R0),cr0=tree.crafts||0,o0=(R0&&R0.o)||1,fixed=!R0||R0.fx||!P0.sk;
  const mkLo=fixed||!cr0?made:cr0*o0,mx0=R0&&R0.av?2:4,mkHi=fixed||!cr0?made:cr0*o0*mx0,rareId=!fixed&&cr0&&P0.rc>0?rareOf(id):null,rareHi=rareId?cr0*2:0;
  const rareAvg=rareId?cr0*P0.rare:0,wAvg=wtOf(id)*made+(rareId?wtOf(rareId)*rareAvg:0);
  const wLo=wtOf(id)*mkLo,wHi=wtOf(id)*mkHi+(rareId?wtOf(rareId)*rareHi:0),rng=(a,b)=>Math.abs(a-b)<1e-9?fmtLT(a):fmtLT(a).replace(" LT","")+" – "+fmtLT(b),sg=x=>(x>0?"+":"")+fmtLT(x),srng=(a,b)=>Math.abs(a-b)<1e-9?sg(a):sg(a).replace(" LT","")+" – "+sg(b);
  const expHtml=(()=>{const X=chainExp(tree,{}),K=Object.keys(X).sort((a,b)=>X[b]-X[a]);if(!K.length)return "";
    const one=k=>{const key=k.toLowerCase(),L=LSK[key]?skillNow(key):null,b=L?L.exp:0,g=X[k]*(1+b/100),P=LSK[key]?lifeProgress(key,g):null;
      return `<div><small>${esc(k)} EXP${b?` (base ${fmt(Math.round(X[k]))} +${fmt(b)}%)`:""}</small><b>${fmt(Math.round(g))}</b>${P?`<small>${esc(nToLv(P.n0))} ${fmtPct(P.p0)} → <b>${esc(nToLv(P.n))} ${fmtPct(P.p)}</b></small>`:LSK[key]?`<small>Set your ${esc(k)} level in Profile › Life skills to see where you end up.</small>`:""}</div>`};
    return `<div class="sum">${K.map(one).join("")}</div>`})();{const ce=$("#cExp");if(ce){const t=ctBox(id,tree.crafts);ce.innerHTML=t&&expHtml?expHtml.replace(/<\/div>$/,t+"</div>"):t?`<div class="sum">${t}</div>`:expHtml}}
  {const S=(t,v,c)=>`<div><small>${t}</small><b class="${c||""}">${v}</b></div>`,h=S("Cost",short(Math.round(cost)))+S("Profit",sell?(profit<0?"−":"")+short(Math.abs(Math.round(profit))):"—",sell?profit>=0?"pos":"neg":"")+S("Weight",wIn?fmtLT(wIn):"—");/* the same total and % the game shows once the ingredients are in the bag */const bag=wIn+(+settings.ltc||0),bagT=wIn&&(settings.lt>0||settings.ltc>0)?`<small>${settings.ltc>0?`${fmtLT(bag)} with what you carry`:""}${settings.lt>0?`${settings.ltc>0?", ":""}${Math.round(bag/settings.lt*100)}% of your limit`:""}</small>`:"";const c=$("#cSum");if(c)c.innerHTML=h.replace(/<\/div>$/,bagT+"</div>");let bar=$("#cBar");if(!mobile()){if(bar)bar.remove()}else{if(!bar){bar=document.createElement("div");bar.id="cBar";$("#view").prepend(bar)}bar.innerHTML=`<div class="cbi">${slot(id,34)}<b class="n${(DB[id]||{}).gr||0}">${fmt(settings.qty)}× ${esc(nm(id))}</b></div>${h}`;cbSee()}}
  box.innerHTML=(subs>0?`<div class="tacts"><button data-tall="1">Expand all</button><button data-tall="0">Collapse all</button></div>`:"")+`<ul class="tree">${treeHTML(tree,true)}</ul>`;CUR_TREE=tree;const bo=$("#baseOut");if(!bo)return;
  /* the overlay leaves the material cards out (asked 01/01/2027): "What goes in" already lists them */bo.innerHTML=`${OVL?"<h3>Weight, cost and profit</h3>":`<h3>Base materials for ${fmt(settings.qty)}× ${esc(nm(id))}</h3>`}${Math.floor(tree.crafts*outPer(recipe(id))+1e-6)>settings.qty?`<p class="note">${fmt(tree.crafts)} craft${tree.crafts>1?"s":""} make${tree.crafts>1?"":"s"} ${fmt(made)} — the extra ones are counted in the sale.</p>`:""}${OVL?"":`<div class="bcards">${rows}</div>`}
  <div class="prow" style="margin-top:12px"><label>Sell price of ${esc(nm(id))} (each)<input type="number" min="0" inputmode="numeric" data-price="${esc(id)}" value="${prices[id]||""}" placeholder="${mkt(id)?fmt(mkt(id)[0]):"market price"}"></label></div>
  <p class="note">${MARKET?`Prices: Central Market EU (base price), updated ${mktAgo(matsOf(id))}. NPC items use the vendor price. Type a price to use your own.`:"Market prices are loading or unavailable here — type prices by hand."}</p>
  <div class="sum"><div><small>Material cost</small><b>${fmt(cost)}</b></div><div><small>Net sale of ${fmt(made)} (${settings.vp?"with":"without"} Value Pack)</small><b>${sell?fmt(rev):"—"}</b></div><div><small>Estimated profit</small><b class="${profit>=0?"pos":"neg"}">${sell?fmt(profit):"—"}</b></div></div>
  <div class="sum"><div><small>Weight before crafting (ingredients)</small><b>${wIn?fmtLT(wIn):"—"}</b>${wRaw&&Math.abs(wRaw-wIn)>.005?`<small>base materials: ${fmtLT(wRaw)}</small>`:""}</div><div><small>Weight after crafting (≈${fmt(made)}× ${esc(nm(id))}${rareAvg?` + ≈${r2(rareAvg)}× ${esc(nm(rareId))}`:""})</small><b>${wtOf(id)?fmtLT(wAvg):"—"}</b>${wtOf(id)&&mkLo!==mkHi?`<small>range ${rng(wLo,wHi)}</small>`:""}</div><div><small>Difference</small><b>${wIn&&wtOf(id)?sg(wAvg-wIn):"—"}</b>${wIn&&wtOf(id)&&mkLo!==mkHi?`<small>range ${srng(wLo-wIn,wHi-wIn)}</small>`:""}</div></div>
  ${!fixed&&cr0?`<p class="note">${fmt(cr0)} craft${cr0>1?"s":""}: each one gives ${o0>1?o0+"–"+o0*mx0:"1–"+mx0}${rareId?` and may add 1–2 ${esc(nm(rareId))}`:""} — the weight shown is the average for your mastery, the range is the lowest and highest it can be.</p>`:""}
  ${expHtml}

  ${wMiss?`<p class="note">${wMiss} ingredient${wMiss>1?"s have":" has"} no weight in the game data — the total leaves ${wMiss>1?"them":"it"} out.</p>`:""}
  ${missing?`<p class="note">${missing} material${missing>1?"s have":" has"} no price — cost is incomplete.</p>`:""}`}

