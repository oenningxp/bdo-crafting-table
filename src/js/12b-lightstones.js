/* ================= LIGHTSTONES (#lightstones/<life|combat>) =================
   The 165 lightstone sets of the game (public/lib/<version>/lightstones.json, tools/make_library.py): [name, [stones], [effects], [filters], life] */
const LIB="%%LIB%%";let LSETS=null,lsF=LS.get("bdoct-lsf",{life:1,f:""}),lsQ="";
const lsAmp=g=>g>=766000?null:Math.floor(g/1000)*1000+200+g%1000; /* 758001 → 758201, the amplified version */
/* the cheaper of the normal and the amplified stone; null when the market sells neither */
function lsPrice(g){const p=[g,lsAmp(g)].map(x=>x&&GID2[x]&&mkt(GID2[x])).filter(Boolean).map(m=>m[0]);return p.length?Math.min(...p):null}
const lsCost=s=>s[1].reduce((a,g)=>{const p=lsPrice(g);if(p==null)a.no++;else a.sum+=p;return a},{sum:0,no:0});
const lsShort=n=>n.replace(/^Lightstone of \w+: /,"");
const lsFx=t=>t.replace("Extra AP Against","AP vs").replace("Kamasylvian Monsters","Kamasylvian").replace("Damage Reduction Rate","DR Rate").replace("Damage Reduction","DR").replace("Extra Damage","Damage"); /* as the cards write it */
function lsCard(s,i){const c=lsCost(s),m={};s[1].forEach(g=>m[g]=(m[g]||0)+1);
  return `<section class="lsc"><h3>${esc(s[0])}</h3><div class="lss">${s[1].map(g=>{const id=GID2[g];return id?`<a href="#${esc(id)}" title="${esc(nm(id))}">${slot(id,44)}</a>`:""}).join("")}</div>
  <p class="lsn">${Object.entries(m).map(([g,n])=>`${GID2[g]?esc(lsShort(nm(GID2[g]))):g}${n>1?" ×"+n:""}`).join(", ")}</p><ul>${s[2].map(e=>{const m=/^(.*) ([+-]\S+(?: LT)?)$/.exec(e)||[0,e,""];return `<li><span>${esc(lsFx(m[1]))}</span><b>${esc(m[2])}</b></li>`}).join("")}</ul>
  <div class="lsf"><span>${MARKET?`<b>${c.sum?short(c.sum):"—"}</b><small>${c.no?`${c.no} not sold`:"Market EU"}</small>`:""}</span>${ME?`<button data-lsuse="${i}" title="Put this set in my profile's artifacts">Use</button>`:""}</div></section>`}
/* the search: what a card shows can be typed or pasted ("Wildlife, Forest, Plains", "Bite ×4", "4x bite"). Every part between commas has to be
   there, its words in any order; a number with × asks for that many of the stone */
function lsFind(text){const P=text.split(/[,;+]\s*(?!\d)/).map(t=>{let n=0;t=t.replace(/(?:^|\s)[x×]\s?([1-4])(?=\s|$)|(?:^|\s)([1-4])\s?[x×](?=\s|$)/i,(_m,a,b)=>{n=+(a||b);return " "});return {n,w:norm(t).split(" ").filter(Boolean)}}).filter(p=>p.w.length);
  return s=>{const st=s[1].map(g=>GID2[g]?norm(nm(GID2[g])):""),all=norm([s[0],...s[2],...s[2].map(lsFx),...s[3]].join(" "))+" "+st.join(" ");
    return P.every(({n,w})=>n?st.filter(x=>w.every(y=>x.includes(y))).length>=n:w.every(y=>all.includes(y)))}}
function renderLs(sub){const v=$("#view");if(sub==="life"||sub==="combat")lsF={life:sub==="life"?1:0,f:""};
  if(!LSETS){v.innerHTML=`<div class="home"><h2>${LST}</h2><p class="note">Loading…</p></div>`;lazyJson(LIB+"lightstones.json").then(d=>{LSETS=d.s;if(tab===LST&&!DB[location.hash.slice(1)])renderLs()}).catch(()=>{v.innerHTML=`<div class="home"><h2>${LST}</h2><p class="note">Couldn't load the lightstone sets. Try again in a moment.</p></div>`});return}
  const L=LSETS.map((s,i)=>[s,i]).filter(([s])=>s[4]===lsF.life),F=[...new Set(L.flatMap(([s])=>s[3]))].sort((a,b)=>/^All/.test(b)-/^All/.test(a)||a.localeCompare(b)),hit=lsFind(lsQ);
  const R=L.filter(([s])=>(!lsF.f||s[3].includes(lsF.f)||lsF.life&&s[3].includes("All life skills"))&&hit(s));
  const seg=(l,t)=>`<button data-lsl="${l}" class="${lsF.life===l?"on":""}">${t}</button>`;
  v.innerHTML=`<div class="home"><h2>${LST}</h2><p class="note lnote">Two artifacts hold four lightstones, and the right combination adds a set bonus on top of what each stone gives. Amplified lightstones count the same as normal ones. All ${LSETS.length} sets of the game are here.</p>
  <div class="lbar"><div class="seg">${seg(1,"Life skills")}${seg(0,"Combat")}</div><div class="lchips"><button data-lsf="" class="${lsF.f?"":"on"}">All</button>${F.map(f=>`<button data-lsf="${esc(f)}" class="${f===lsF.f?"on":""}">${esc(f)}</button>`).join("")}</div><input id="lsQ" type="search" placeholder="Search a set, stone or effect…" aria-label="Search lightstone sets" value="${esc(lsQ)}"></div>
  <div class="lsg">${R.map(([s,i])=>lsCard(s,i)).join("")||`<p class="note">No set matches.</p>`}</div></div>`}
document.addEventListener("click",e=>{const x=e.target.closest("[data-lsl],[data-lsf],[data-lsuse]");if(!x||tab!==LST)return;const D=x.dataset;
  if("lsuse"in D){lsUse(LSETS[+D.lsuse]);return}
  if("lsl"in D)lsF={life:+D.lsl,f:""};else lsF.f=D.lsf;LS.set("bdoct-lsf",lsF);const st=$("#view").scrollTop;renderLs();$("#view").scrollTop=st});
/* puts the set in the profile's artifacts; saving stays with the user */
async function lsUse(s){openAuth();const go=k=>{const b=document.querySelector(`button[data-pt="${k}"]`);if(b)b.click()};
  if(s[4]){await loadLife();go("lgear");lSet().ls=[0,1,2,3].map(i=>s[1][i]||0);gSetK="lls";lDirty();$("#lMsg").textContent=`${s[0]} is in your life artifacts. Press Save to keep it.`}
  else{await loadGear();go("gear");LSS={art1:[s[1][0]||0,s[1][1]||0],art2:[s[1][2]||0,s[1][3]||0]};gDirty();$("#gEqMsg").textContent=`${s[0]} is in your artifacts. Press Save to keep it.`}}

/* in the profile: the way from an artifact to its lightstones, and a list to pick a whole set from (life: the open skill's sets first) */
const lsGo=()=>`<div class="lsgo"><span>Lightstones go inside your artifacts.</span><button data-lsgo class="pri">Choose your lightstone set here</button></div>`;
function lsPick(life){if(!LSETS){lazyJson(LIB+"lightstones.json").then(d=>{LSETS=d.s;if(!$("#gSet").hidden&&gSetK===(life?"lls":"ls"))life?paintLifeSet():paintSet()}).catch(()=>{});return ""}
  const now=(life?lSet().ls:[...LSS.art1,...LSS.art2]).filter(Boolean).slice().sort().join(),L=LSETS.map((s,i)=>[s,i]).filter(([s])=>!!s[4]===!!life).sort((a,b)=>a[0][0].localeCompare(b[0][0])),mine=([s])=>life&&(s[3].includes(LSKN[LIFE.act])||s[3].includes("All life skills"));
  const opt=([s,i])=>`<option value="${i}"${now&&s[1].slice().sort().join()===now?" selected":""}>${esc(s[0])}: ${esc(s[2].join(", "))}</option>`,A=L.filter(mine),B=L.filter(x=>!mine(x));
  return `<label class="lsetp">Whole set<select data-lsset="${life?1:0}"><option value="">Pick a set…</option>${A.length?`<optgroup label="For ${esc(LSKN[LIFE.act])}">${A.map(opt).join("")}</optgroup><optgroup label="Other life skills">${B.map(opt).join("")}</optgroup>`:B.map(opt).join("")}</select></label>`}
document.addEventListener("change",e=>{const x=e.target.closest("[data-lsset]"),s=x&&x.value!==""&&LSETS[+x.value];if(!s)return;const g=i=>s[1][i]||0;
  if(x.dataset.lsset==="1"){lSet().ls=[0,1,2,3].map(g);lDirty()}else{LSS={art1:[g(0),g(1)],art2:[g(2),g(3)]};gDirty()}});
