/* ================= LIFE SKILLS: gear, buffs → mastery and EXP bonus (data from the game files + garmoth.com) ================= */
let LDB=null,LIFEP=null;
const loadLife=()=>LIFEP||(LIFEP=lazyJson("%%LIFEFILE%%").then(d=>{LDB=d;const e=(MYGEAR&&MYGEAR.life&&MYGEAR.life.eq)||{};if(e.armor||e.tool||e.gtool)lifeLoad();return d}).catch(()=>{LIFEP=null;return null}));
/* skill → [mastery stat, EXP stat] suffixes (garmoth stat ids) */
const LSK={gathering:["gath","gat"],fishing:["fish","fis"],hunting:["hunt","hun"],cooking:["cook","coo"],alchemy:["alch","alc"],processing:["proc","pro"],training:["trai","trai"],trading:["","trad"],farming:["","far"],sailing:["sail","sai"],barter:["","bar"]};
/* every life skill has its own clothes and life tool, every gathering tool its own slot — all worn at once */
const LSKN={gathering:"Gathering",fishing:"Fishing",hunting:"Hunting",cooking:"Cooking",alchemy:"Alchemy",processing:"Processing",training:"Training",trading:"Trading",farming:"Farming",sailing:"Sailing",barter:"Barter"};
const GTOOLS=[[100,"Lumbering axe"],[101,"Fluid collector"],[102,"Hoe"],[103,"Pickaxe"],[104,"Tanning knife"],[105,"Butcher knife"]];
/* one gear board per life skill (picked with "Activity"), laid out like the game's Equipment window: the ring, a row with the orb and the
   tool under it and, for gathering, the six tools in a row at the bottom (fishing: rod, float and harpoon). Places are % of the board's width (both axes) */
const LPOS={helmet:[36.4,9.5],armor:[63.4,9.5],ear1:[22.9,18.3],ring1:[76.8,18.3],ear2:[14.6,32],ring2:[85.4,32],art1:[12,46],art2:[87.8,46],alch:[49.9,46],shoes:[14.6,60],gloves:[85.4,60],belt:[22.9,74.5],neck:[76.8,74.5],knot:[49.9,84],
  orb:[12,102],book:[31,102],carrier:[49.9,102],tool:[87.8,102]},LTOOLX={100:12,101:27.2,104:42.4,105:57.4,103:72.6,102:87.8},lBoardH=sk=>sk==="gathering"||sk==="fishing"?130:112;
function lBoard(sk){const b=[["armor",LSKN[sk]+" clothes",[2],sk,LPOS.armor]];
  if(sk==="gathering")GTOOLS.forEach(([t,n],i)=>b.push([["main","awak","sub","helmet","gloves","shoes"][i],n,[t],"",[LTOOLX[t],120]]));
  else if(["fishing","hunting","cooking","alchemy","processing","training","sailing"].includes(sk))b.push(["main",LSKN[sk]+" tool",[14],sk,LPOS.tool]);
  if(sk==="fishing")b.push(["awak","Fishing rod",[200],"",[LTOOLX[100],120]],["sub","Float",[201],"",[LTOOLX[101],120]],["helmet","Harpoon",[202],"",[LTOOLX[104],120]]);
  return [...b,...[["neck","Necklace",[9]],["ear1","Earring",[11]],["ear2","Earring",[11]],["ring1","Ring",[8]],["ring2","Ring",[8]],["belt","Belt",[10]],["art1","Artifact",[17]],["art2","Artifact",[17]],["alch","Alchemy stone",[12]],["book","Book",[13]],["knot","Knot",[600]],["orb","Orb",[601]],["carrier","Carrier",[19]]].map(([k,n,t])=>[k,n,t,"",LPOS[k]])]}
/* mastery your life skill level gives by itself (Beginner 1 = 1 … Guru 100 = 180) */
const lvMast=n=>{if(!n)return 0;let e=0;if(n>=2)e+=10;e+=n>10?40:5*(n-1);if(n>=40)e+=300;else if(n>10)e+=10*(n-10);if(n>40){e+=5*(n-40);if(n>130)e-=5*(n-130)}return e};
const lEnh=n=>n>=21?[...Array(16).keys()].map(i=>"+"+i).concat(ROM.slice(0,5).map((r,i)=>`${r} (${PRIS[i]})`)).slice(0,n):n===6?["Base",...ROM.slice(0,5).map((r,i)=>`${r} (${PRIS[i]})`)]:n===11?["Base",...ROM.map((r,i)=>`${r} (${PRIS[i]})`)]:[...Array(n).keys()].map(i=>"+"+i);
const lEnhOf=it=>it[1]>=200&&it[1]<=202?it[3].map((_,i)=>"+"+i):lEnh(it[3].length); // rods and floats go +1 to +10
let LIFE={pct:{},act:"cooking",sets:{},cons:[],gb:[]};
const lSet=(sk,L)=>{L=L||LIFE;sk=sk||L.act;return (L.sets||{})[sk]||(L.sets[sk]={eq:{},cr:[],ls:[0,0,0,0],cons:[],gb:[]})};
/* which life skill a clothes / life tool item is for (its own mastery or EXP stat) */
function lSkillOf(it){const E=it[3][it[3].length-1]||{};for(const k in LSKN){const c=LSK[k];if((c[0]&&E["mast"+c[0]])||(E["exp"+c[1]]))return k}return ""}
const lFits=(it,sk)=>{const E=it[3][it[3].length-1]||{},c=LSK[sk];return !!((c[0]&&E["mast"+c[0]])||E["exp"+c[1]])&&(it[1]!==2||!/Fisher|Sailor|Trainer|Hunter|Cook|Alchemist|Craftsman|Gatherer|Farmer|Trader/.test(it[0])||new RegExp({gathering:"Gatherer",fishing:"Fisher",hunting:"Hunter",cooking:"Cook",alchemy:"Alchemist",processing:"Craftsman",training:"Trainer",trading:"Trader",farming:"Farmer",sailing:"Sailor"}[sk]||"^$").test(it[0]))};
function lifeLoad(){const L=(MYGEAR&&MYGEAR.life)||{};const C=o=>JSON.parse(JSON.stringify(o));
  let sets=L.sets?C(L.sets):null;
  if(!sets){/* older saves: one shared list of slots — give every skill its own board with the parts that fit it */
    const eq=C(L.eq||{});sets={};
    for(const [o,pre] of [["armor","cl_"],["tool","tl_"]])if(eq[o]){const it=LDB&&LDB.it[eq[o][0]],k=it&&lSkillOf(it);if(k&&!eq[pre+k])eq[pre+k]=eq[o]}
    if(eq.gtool){const it=LDB&&LDB.it[eq.gtool[0]];if(it&&!eq["g"+it[1]])eq["g"+it[1]]=eq.gtool}
    const shared=["neck","ear1","ear2","ring1","ring2","belt","alch","art1","art2","book","knot","orb","carrier"];
    for(const sk of Object.keys(LSKN)){const e={};for(const k of shared)if(eq[k])e[k]=eq[k];if(eq["cl_"+sk])e.armor=eq["cl_"+sk];if(eq["tl_"+sk])e.main=eq["tl_"+sk];
      if(sk==="gathering")GTOOLS.forEach(([t],i)=>{if(eq["g"+t])e[["main","awak","sub","helmet","gloves","shoes"][i]]=eq["g"+t]});if(sk==="fishing"&&eq.rod)e.awak=eq.rod;
      sets[sk]={eq:e,cr:[...(L.cr||[])],ls:[...(L.ls||[0,0,0,0])].concat([0,0,0,0]).slice(0,4)}}}
  for(const k in sets){sets[k].cons=sets[k].cons||[...(L.cons||[])];sets[k].gb=sets[k].gb||[...(L.gb||[])]}
  const prev=LIFE&&LIFE.act;LIFE={pct:Object.assign({},L.pct||{}),act:L.act||prev||"cooking",sets,cons:[...(L.cons||[])],gb:[...(L.gb||[])]}}
function lifeStats(L,sk){L=L||LIFE;sk=sk||L.act;const S={},add=(k,v)=>{v=+v;if(v)S[k]=(S[k]||0)+v};if(!LDB)return S;const B=lSet(sk,L);
  for(const [k] of lBoard(sk)){const e=B.eq[k],it=e&&LDB.it[e[0]];if(!it)continue;const E=it[3][Math.min(it[3].length-1,+e[1]||0)]||{};for(const x in E)add(x,E[x])}
  for(const c of B.cr||[]){const x=LDB.cr[c];if(x)for(const k in x[3])add(k,x[3][k])}
  const pool0=[];for(const c of B.ls||[]){if(!c)continue;pool0.push(+c);const x=LDB.cr[c];if(x)for(const k in x[3])add(k,x[3][k])}
  const best=bestCombo(pool0,LDB.ls);
  if(best)for(const k in best[2])add(k,best[2][k]);
  addCons(B.cons,LDB.cons,add,["food"]);
  for(const k of B.gb||[]){const g=LDB.gb.find(x=>x[0]===k);if(g)for(const s in g[2])add(s,g[2][s])}
  S.combo=best&&best[0];return S}
/* {lv, mast, exp%} for one skill (lower-case name) */
function lifeSkill(sk,L,levels){const S=lifeStats(L,sk),c=LSK[sk]||["",""],n=(levels||SKILLS)[sk]||0;return {lv:n,mast:Math.min(3000,lvMast(n)+(c[0]?(S["mast"+c[0]]||0):0)+(S.mastall||0)),exp:(S["exp"+c[1]]||0)+(S.explifeall||0),combo:S.combo}}
/* level n + pct% plus some EXP → new level and % (game EXP table) */
/* the game table's row 0 is Beginner 1, so level n needs t[n-1] EXP to reach n+1 */
function lifeProgress(sk,gain){const t=LDB&&LDB.exp[sk];let n=SKILLS[sk]||0;if(!t||!n)return null;const top=t.length,need=k=>t[k-1];const p0=Math.max(0,Math.min(99.999,+((LIFE.pct||{})[sk])||0));let have=need(n)*p0/100+gain;const n0=n;while(n<top&&have>=need(n)){have-=need(n);n++}return {n0,p0,n,p:n>=top?100:have/need(n)*100}}
const DIM=id=>`<img class="dim" src="icons/${id}.webp" alt="" data-oe="rm">`,LSKI={gathering:16105,fishing:16141,hunting:16157,cooking:3717,alchemy:3701,processing:768086,training:705156,trading:5901,farming:16113,sailing:760943,barter:800002};
const fmtPct=p=>(Math.floor(p*100)/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})+"%";
function paintLife(){const box=$("#lGear");if(!box)return;if(!LDB){box.innerHTML=`<p class="note">Loading…</p>`;loadLife().then(()=>paintLife());return}
  const sk=LIFE.act,B=lSet(sk),x=lifeSkill(sk),ic=id=>`<img src="icons/${id}.webp" alt="" data-oe="rm">`,ls=B.ls.filter(Boolean),S=lifeStats();
  box.innerHTML=`<div class="gcard"><div class="ghead"><span class="ghcls">${ic(LSKI[sk])}</span><select id="lAct" class="lact">${Object.entries(LSKN).map(([k,n])=>`<option value="${k}"${k===sk?" selected":""}>${n}</option>`).join("")}</select></div><div class="gboard" style="aspect-ratio:100/${lBoardH(sk)}"><div class="gring" style="top:${4600/lBoardH(sk)}%"></div>${["helmet","shoes","gloves"].map(k=>`<i class="gslot gout${B.eq.armor?" gsame":""}" title="The clothes cover this slot too" style="left:${LPOS[k][0]}%;top:${LPOS[k][1]*100/lBoardH(sk)}%">${B.eq.armor?ic(B.eq.armor[0]):""}</i>`).join("")}${lBoard(sk).map(([k,n,t,f,ps])=>{const e=B.eq[k],it=e&&LDB.it[e[0]],lv=it&&it[3].length>1?lEnhOf(it)[Math.min(it[3].length-1,+e[1]||0)].split(" ")[0]:"";
    return `<button class="gslot${k==="alch"?" galch":""}${it?" on g"+Math.min(4,it[2]||0):""}" style="left:${ps[0]}%;top:${ps[1]*100/lBoardH(sk)}%" data-ls="${k}" title="${esc(it?it[0]+(lv&&lv!=="Base"&&lv!=="+0"?" "+lv:"")+" — "+stTxtL(it[3][Math.min(it[3].length-1,+e[1]||0)]):"Pick "+n.toLowerCase())}">${it?`<img src="icons/${e[0]}.webp" alt="" data-oe="rm">`:`<small>${esc(n)}</small>`}${lv&&lv!=="Base"&&lv!=="+0"?`<b>${esc(lv)}</b>`:""}</button>`}).join("")}</div>
    <div class="gstats"><div><small>LEVEL</small><b>${x.lv?esc(nToLv(x.lv)):"—"}</b></div><div><small>MASTERY</small><b>${LSK[sk][0]?fmt(x.mast):"—"}</b></div><div><small>EXP BONUS</small><b>+${fmt(x.exp)}%</b></div></div></div>
    ${S.combo?`<p class="note">Lightstone set: <b>${esc(S.combo)}</b></p>`:""}`;
  $("#lXs").innerHTML=`<button class="gx" data-lx="lcr"><span class="gxi">${B.cr.slice(0,4).map(ic).join("")||DIM(15851)}</span><span>Crystals<small>${B.cr.length} slotted · ${esc(LSKN[sk])}</small></span></button><button class="gx" data-lx="lls"><span class="gxi">${ls.map(ic).join("")||DIM(766001)}</span><span>Lightstones<small>${ls.length}/4${S.combo?" · "+esc(S.combo):""}</small></span></button><button class="gx" data-lx="lcons"><span class="gxi">${lSet().cons.slice(0,4).map(ic).join("")||DIM(9359)}</span><span>Buffs &amp; food<small>${lSet().cons.length} active</small></span></button><button class="gx" data-lx="lgb"><span class="gxi">${ic(9901)}</span><span>Guild buffs<small>${lSet().gb.length} active</small></span></button><button class="gx" data-lx="lsum"><span class="gxi">${ic(1155)}</span><span>All skills<small>Level, mastery &amp; EXP of each</small></span></button>`;
  paintLifeSum()}
function paintLifeSum(){if(!LDB)return;if(gSetK==="lsum"&&!$("#gSet").hidden)paintLifeSet()}
function lifeSumHtml(){if(!LDB)return "";
  /* the table follows the levels typed above, saved or not */
  const lv=$("#auSkills .sk")?Object.assign({},SKILLS,readSkills()):SKILLS,pct=$("#auSkills .pct")?readPct():(LIFE.pct||{});
  const rows=LS_NAMES.map(n=>{const k=n.toLowerCase(),x=lifeSkill(k,LIFE,lv);return `<tr><td>${esc(n)}</td><td>${x.lv?esc(nToLv(x.lv))+(pct[k]?" "+fmtPct(+pct[k]):""):"—"}</td><td>${LSK[k][0]?fmt(x.mast):"—"}</td><td>+${fmt(x.exp)}%</td></tr>`}).join("");
  return `<p class="note">Each skill with its own board: gear, crystals, lightstones and buffs.</p><table class="lsum"><thead><tr><th>Skill</th><th>Level</th><th>Mastery</th><th>EXP bonus</th></tr></thead><tbody>${rows}</tbody></table>`}
const LSTN={explifeall:"Life EXP",mastall:"All mastery",expcoo:"Cooking EXP",expalc:"Alchemy EXP",exppro:"Processing EXP",expgat:"Gathering EXP",expfis:"Fishing EXP",exphun:"Hunting EXP",exptrai:"Training EXP",exptrad:"Trading EXP",expfar:"Farming EXP",expsai:"Sailing EXP",expbar:"Barter EXP",expmou:"Mount EXP",expsmou:"Mount EXP",mastcook:"Cooking mastery",mastalch:"Alchemy mastery",mastproc:"Processing mastery",mastgath:"Gathering mastery",mastfish:"Fishing mastery",masthunt:"Hunting mastery",masttrai:"Training mastery",mastsail:"Sailing mastery",fa:"Fishing speed",aft:"Auto-fishing time",ctclf:"Big fish chance",ctcrf:"Rare fish chance"};
const stTxtL=o=>Object.entries(o||{}).filter(([k])=>LSTN[k]).slice(0,3).map(([k,v])=>`${LSTN[k]} ${v<0?"":"+"}${v}${k==="aft"?"s":k.startsWith("exp")||k.startsWith("ctc")?"%":""}`).join(" · ");
let lPickSlot=null;
function lifeList(){const q=norm(($("#gSetQ")||{}).value||"");
  if(gSetK==="lpick"){const def=lBoard(LIFE.act).find(x=>x[0]===lPickSlot);const ok=([id,it])=>def&&def[2].includes(it[1])&&(!q||norm(it[0]).includes(q));let L=Object.entries(LDB.it).filter(e=>ok(e)&&(!def[3]||lFits(e[1],def[3])));if(!L.length&&def&&def[3])L=Object.entries(LDB.it).filter(ok);L=L.sort((a,b)=>(b[1][2]-a[1][2])||a[1][0].localeCompare(b[1][0]));
    return L.map(([id,it])=>`<button class="gpi g${Math.min(4,it[2]||0)}" data-li="${id}"><img src="icons/${id}.webp" alt="" data-oe="hide"><span>${esc(it[0])}</span><small class="note">${esc(stTxtL(it[3][it[3].length-1]))}</small></button>`).join("")||`<p class="note">Nothing found.</p>`}
  if(gSetK==="lcons"){const L=Object.entries(LDB.cons).filter(([id,c])=>!q||norm(c[0]).includes(q)||norm(stTxtL(c[2])).includes(q)).sort((a,b)=>(lSet().cons.includes(+b[0])-lSet().cons.includes(+a[0]))||a[1][0].localeCompare(b[1][0]));
    return L.map(([id,c])=>`<button class="gpi${lSet().cons.includes(+id)?" on":""}" data-li="${id}">${crIcon(id)}<span>${esc(c[0])}</span><small class="note">${lSet().cons.includes(+id)?"✓ ":""}${esc(stTxtL(c[2]))}</small></button>`).join("")}
  const ls=gSetK==="lls"?1:0;const L=Object.entries(LDB.cr).filter(([id,c])=>c[1]===ls&&(!q||norm(c[0]).includes(q)||norm(stTxtL(c[3])).includes(q))).sort((a,b)=>(b[1][2]-a[1][2])||a[1][0].localeCompare(b[1][0]));
  return L.map(([id,c])=>`<button class="gpi g${Math.max(0,c[2]-1)}" data-li="${id}">${crIcon(id)}<span>${esc(c[0])}</span><small class="note">${esc(stTxtL(c[3]))}</small></button>`).join("")||`<p class="note">Nothing found.</p>`}
let lLsSlot=0;
function paintLifeSet(){const B=$("#gSetB"),q=($("#gSetQ")||{}).value||"",search=ph=>`<input id="gSetQ" placeholder="${ph}" autocomplete="off" value="${esc(q)}"><div class="gpl" id="gSetL">${lifeList()}</div>`;
  if(!LDB){B.innerHTML=`<p class="note">Loading…</p>`;loadLife().then(paintLifeSet);return}
  if(gSetK==="lpick"){const e=lSet().eq[lPickSlot],it=e&&LDB.it[e[0]];B.innerHTML=`${it?`<div class="glvr"><div>${crIcon(e[0])}<b>${esc(it[0])}</b><button data-lclr="1">Remove</button></div>${it[3].length>1?`<small>Which level is yours?</small><div class="glvs">${lEnhOf(it).map((t,i)=>`<button data-llv="${i}" class="${i===(+e[1]||0)?"on":""}">${t}</button>`).join("")}</div>`:""}</div>`:""}${lPickSlot.slice(0,3)==="art"?lsGo():""}${search("Search…")}`;return}
  if(gSetK==="lsum"){B.innerHTML=lifeSumHtml();return}
  if(gSetK==="lgb"){B.innerHTML=`<p class="note">Guild skills your guild casts for 2–3 hours. Turn on the ones that are active now.</p><div class="gjr">${LDB.gb.map(([k,n,st,note])=>`<label class="chk"><input type="checkbox" data-lgb="${k}"${lSet().gb.includes(k)?" checked":""}> ${esc(n)} <small class="note">${esc(note)}</small></label>`).join("")}</div>`;return}
  if(gSetK==="lcons"){B.innerHTML=`<p class="note">Food, draughts, elixirs, perfumes, villa and scrolls with life EXP or mastery. Tap to turn on or off (only the best food counts).</p><div class="gsel">${lSet().cons.map(id=>{const c=LDB.cons[id];return `<button data-li="${id}" title="Remove">${crIcon(id)}${esc(c?c[0]:id)} ✕</button>`}).join("")||`<span class="note">No buffs yet.</span>`}</div>${search("Search buffs or stats…")}`;return}
  if(gSetK==="lcr"){B.innerHTML=`<p class="note">Life crystals in your life gear. Tap a crystal to add it, tap an added one to remove it (${lSet().cr.length}/24).</p>${giBtn()}<div class="gsel">${lSet().cr.map((id,i)=>{const c=LDB.cr[id];return `<button data-lcx="${i}" title="Remove">${crIcon(id)}${esc(c?c[0]:id)} ✕</button>`}).join("")||`<span class="note">No crystals yet.</span>`}</div>${search("Search crystals…")}`;return}
  const S=lifeStats();B.innerHTML=`<p class="note">Lightstones of Flora in your life artifacts — four of them can complete a set. Pick a whole set, or tap a slot and then a lightstone.</p>${lsPick(1)}<div class="glsl">${[0,1,2,3].map(i=>{const id=lSet().ls[i],c=id&&(LDB.cr[id]||GDB&&GDB.st.cr[id]);return `<button class="${i===lLsSlot?"on":""}" data-lls="${i}">${id?crIcon(id):"✨"}<span>${c?esc(c[0]):"Slot "+(i+1)}</span>${id?`<small data-llx="${i}" title="Remove">✕</small>`:""}</button>`}).join("")}</div>${S.combo?`<div class="gcombo">Set active: <b>${esc(S.combo)}</b> — ${esc(stTxtL((LDB.ls.find(x=>x[0]===S.combo)||[])[2]))}</div>`:`<div class="note">No lightstone set active.</div>`}${search("Search lightstones…")}`}
const lDirty=()=>{paintLife();paintLifeSet();$("#lMsg").textContent="Not saved yet."};
function lifeSetClick(e){const c=e.target.closest("[data-li]"),id=c&&+c.dataset.li;
  if(e.target.closest("[data-lclr]")){delete lSet().eq[lPickSlot];paintLife();$("#lMsg").textContent="Not saved yet.";$("#gSet").hidden=true;return}
  const lv=e.target.closest("[data-llv]");if(lv){const x=lSet().eq[lPickSlot];if(x)x[1]=+lv.dataset.llv;paintLife();$("#lMsg").textContent="Not saved yet.";$("#gSet").hidden=true;return}
  if(e.target.closest("[data-lsgo]")){openLifeSet("lls");return}
  const lx=e.target.closest("[data-llx]");if(lx){lSet().ls[+lx.dataset.llx]=0;lDirty();return}
  const sl=e.target.closest("[data-lls]");if(sl){lLsSlot=+sl.dataset.lls;paintLifeSet();return}
  const cx=e.target.closest("[data-lcx]");if(cx){lSet().cr.splice(+cx.dataset.lcx,1);lDirty();return}
  if(!c)return;
  if(gSetK==="lpick"){const it=LDB.it[id],n=it?it[3].length:1,was=lSet().eq[lPickSlot],l=was&&+was[1]<n?+was[1]:n-1; // the level it had, else the highest; the level buttons show up on top
    lSet().eq[lPickSlot]=[id,l];$("#lMsg").textContent="Not saved yet.";if(n<2&&lPickSlot.slice(0,3)!=="art"){paintLife();$("#gSet").hidden=true;return}lDirty();$("#gSetB").scrollTop=0;return}
  if(gSetK==="lcons"){const B=lSet();B.cons=B.cons.includes(id)?B.cons.filter(x=>x!==id):[...B.cons,id];lDirty();return}
  if(gSetK==="lcr"){const B=lSet();if(B.cr.length<24)B.cr.push(id);lDirty();return}
  if(gSetK==="lls"){const B=lSet();B.ls[lLsSlot]=id;const nx=[0,1,2,3].find(i=>i>lLsSlot&&!B.ls[i]);if(nx!=null)lLsSlot=nx;lDirty()}}
async function openLifeSet(k){gSetK=k;$("#gSetT").textContent={lpick:"Life gear",lcr:"Life crystals",lls:"Lightstones of Flora",lcons:"Buffs & food",lgb:"Guild buffs",lsum:"All life skills"}[k];const Q=$("#gSetQ");if(Q)Q.value="";$("#gSet").hidden=false;paintLifeSet();await loadLife();paintLifeSet()}
