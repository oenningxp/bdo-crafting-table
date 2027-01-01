/* ================= CLASS SKILLS =================
   Read from the game files (public/lib/<version>, tools/make_library.py). #skills/<class>. Journals: 12d-journals.js */
const libD={};let libQ={},libT=0;
const libGet=(f,then)=>{if(libD[f])return libD[f];lazyJson(LIB+f+".json").then(d=>{libD[f]=d;then()}).catch(()=>{const p=$("#view .libload");if(p)p.textContent="Couldn't load this page. Try again in a moment."});return null};
const libWait=t=>{$("#view").innerHTML=`<div class="home"><h2>${t}</h2><p class="note libload">Loading…</p></div>`};
const libCrumb=(t,h,x)=>`<div class="crumb"><a href="#${h}">${t}</a> › <b>${esc(x)}</b></div>`;
function renderLib(sub){const s=sub||"";({[LST]:renderLs,[STN]:renderStones,[FTT]:renderFit,[RWK]:renderRw,[KRT]:renderCar,[TCX]:()=>{history.replaceState(null,"","#codex");renderCodex()} /* the tab without an address */,[SKL]:renderSkills,[JNL]:renderJournals,[AFT]:renderAfk,[SLT]:renderList2})[tab](s)}
const libSub=()=>{const m=/^#\w+\/(.+)$/.exec(location.hash);return m?decodeURIComponent(m[1]):""};
const libRe=()=>{if(LIBTABS.includes(tab)&&!DB[location.hash.slice(1)])renderLib(libSub())};
/* ---- class skills */
/* the land behind each class: a place tied to it. First from its official lore, then corrected by a friend of his who knows the story well
   (01/01/2027: Guardian, Scholar, Sorceress in Tenebraum, Valkyrie at the Holy College, Shai in Florin, Witch and Wizard nowhere known) (Adventurer's Guide, "<class> Lore", read 01/01/2027). Classes of the
   "Far East" stand in the Land of the Morning Light, the closest place the game has. 1 = the lore names no place, this is the best fit */
const CHOME={warrior:["Calpheon"],ranger:["Kamasylvia"],sorceress:["Inner Edania"],berserker:["Calpheon"],tamer:["Land of the Morning Light"],musa:["Land of the Morning Light"],maehwa:["Land of the Morning Light"],valkyrie:["Calpheon"],kunoichi:["Land of the Morning Light"],ninja:["Land of the Morning Light"],wizard:["Calpheon",1],witch:["Calpheon",1],"dark-knight":["O'dyllita"],striker:["Land of the Morning Light"],mystic:["Land of the Morning Light"],lahn:["Land of the Morning Light"],archer:["Kamasylvia"],shai:["Calpheon"],guardian:["Drieghan"],hashashin:["Valencia"],nova:["Calpheon"],sage:["Inner Edania"],corsair:["Balenos"],drakania:["Mountain of Eternal Winter"],woosa:["Land of the Morning Light"],maegu:["Land of the Morning Light"],scholar:["Ulukita"],dosa:["Land of the Morning Light"],deadeye:["Valencia"],wukong:["Land of the Morning Light",1],seraph:["Calpheon"],agent:["Calpheon",1]},CHY={"Land of the Morning Light":100,"O'dyllita":30,"Inner Edania":35,"Ulukita":20,"Drieghan":30};
/* own pictures (public/hero/c-*.webp): [file, height shown in %, 1 = the class is already in the picture]. Valkyrie, Shai, Witch, Wizard: the
   official art of their lore pages; Tenebraum: the backdrop of the Edania quest windows of the game */
const CPIC={valkyrie:["valkyrie",4,1],shai:["shai",22,1],witch:["witch",18,1],wizard:["wizard",2,1],sorceress:["tenebraum",52]};
const SKK=["Main weapon","Awakening","Succession","Passive"];
function skPic([a,n]){return a?`<i class="skp" style="background-image:url(/${LIB}sk-${a}.webp);background-position:${-(n%12)*44}px ${-Math.floor(n/12)*44}px"></i>`:`<i class="skp"></i>`}
function renderSkills(sub){let part="";[sub,part=""]=(sub||"").split("/");const v=$("#view"),ix=libGet("skills",libRe);if(!ix){libWait(SKL);return}const C=ix.c;
  if(!C[sub]){libQ.hero="";v.innerHTML=`<div class="home"><h2>${SKL}</h2><p class="note lnote">Every skill with all its levels and the recommended skill add-ons of the ${Object.keys(C).length} classes. Pick one.</p>
    <div class="ccls">${Object.entries(C).map(([k,[n,c]])=>`<a href="#skills/${k}"><span><img src="/classes/${k}.webp" alt="" loading="lazy" data-oe="rm"><b>${esc(n)}</b><small>${c} skills</small></span><img class="cart" src="/classes/art-${k}.webp" alt="" loading="lazy" data-oe="rm"></a>`).join("")}</div></div>`;return}
  const L=libGet("skills-"+sub,libRe);if(!L){libWait(C[sub][0]);return}
  const Q=libQ.sk=libQ.sk&&libQ.sk.c===sub?libQ.sk:{c:sub,k:0,q:""},q=norm(Q.q),K=[0,1,2,3].filter(k=>L.some(s=>s[1]===k));if(!K.includes(Q.k))Q.k=K[0];
  const R=L.filter(s=>q?norm(s[0]+" "+s[3].map(r=>r[1]+" "+(r[2]||[]).join(" ")).join(" ")).includes(q):s[1]===Q.k);
  libQ.skL=L;const E=r=>r[2]&&r[2].length?r[2]:[];
  const H=CHOME[sub]||["Calpheon"],CP=CPIC[sub]||["",CHY[H[0]]||45],hn=!libQ.hero||libQ.hero!==sub;libQ.hero=sub; /* the entrance plays once per visit, not when a skill tab or the search redraws the page */
  v.innerHTML=`${libCrumb(SKL,"skills",C[sub][0])}<div class="home clsp${hn?" in":""}" style="--hero:url(/hero/${CP[0]?"c-"+CP[0]:"r-"+regSlug(H[0])}.webp);--heroY:${CP[1]}%">${CP[2]?"":`<div class="clsa" aria-hidden="true"><img src="/classes/art-${sub}.webp" alt="" data-oe="rm"></div>`}<h2>${esc(C[sub][0])}</h2><p class="note lnote${part==="addons"?" cacr":""}">${part==="addons"?CACR:`${L.length} skills. Click one to see every level and what it needs.`}</p>
  <div class="lbar clst"><div class="seg">${[["","Skills"],["addons","Add-ons"]].map(([k,t])=>`<button data-go="skills/${sub}${k?"/"+k:""}" class="${part===k?"on":""}" aria-pressed="${part===k}">${t}</button>`).join("")}</div></div>
  ${part==="addons"?caHtml(sub,L)+"</div>":`  <div class="lbar"><div class="seg">${K.map(k=>`<button data-skk="${k}" class="${!q&&k===Q.k?"on":""}">${SKK[k]} <small>${L.filter(s=>s[1]===k).length}</small></button>`).join("")}</div><input id="libQ" data-lq="sk" type="search" placeholder="Search the skills of ${esc(C[sub][0])}…" aria-label="Search skills" value="${esc(Q.q)}"></div>
  <div class="skl">${R.map(s=>{const n=s[3].length,top=E(s[3][n-1]);return `<button class="skc" data-sko="${L.indexOf(s)}">${skPic(s[2])}<span class="skt"><b>${esc(s[0])}</b><small>${q?SKK[s[1]]+" · ":""}${n>1?n+" levels":"1 level"}</small>${top.length?`<em>${esc(cut(top.join(" · "),s[0].length>26?48:70))}</em>`:`<span>${esc(cut(s[3][0][1],s[0].length>26?60:92))}</span>`}</span></button>`}).join("")||`<p class="note">No skill matches.</p>`}</div></div>`}`}
const cut=(t,n)=>t.length<=n?t:t.slice(0,n).replace(/\s+\S*$/,"").replace(/[,.;:·]$/,"")+"…";
/* the window with the whole text of a skill */
function libPop(h,label){libClose();const d=document.createElement("div");d.className="gpick lpop";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-label",label);d.innerHTML=`<div class="gpin">${h}</div>`;d._f=document.activeElement;document.body.appendChild(d);d.querySelector("[data-lpx]").focus()}
function libClose(){const d=document.querySelector(".lpop");if(!d)return false;d.remove();if(d._f&&d._f.isConnected)d._f.focus({preventScroll:true});return true}
const libHead=(pic,t,sub)=>`<div class="lph">${pic}<span><b>${esc(t)}</b><small>${esc(sub)}</small></span><button data-lpx="1" aria-label="Close" title="Close (Esc)">✕</button></div>`;
function skPop(s){const n=s[3].length;libPop(`${libHead(skPic(s[2]),s[0],SKK[s[1]]+" · "+(n>1?n+" levels":"1 level"))}<ol class="lpl">${s[3].map(x=>`<li>${n>1?`<b>${esc(x[0])}</b>`:""}${x[1]?`<span>${esc(x[1])}</span>`:""}${x[2]&&x[2].length?`<em>${x[2].map(esc).join(" · ")}</em>`:""}${(x[3]||[]).map(r=>`<small>${esc(r)}</small>`).join("")}</li>`).join("")}</ol>`,s[0])}
document.addEventListener("click",e=>{if(e.target.closest("[data-lpx]")||e.target.classList.contains("lpop")||e.target.closest(".lpop a")){libClose();return}
  const k=e.target.closest("[data-sko]");if(k)skPop(libQ.skL[+k.dataset.sko])});
addEventListener("keydown",e=>{if(e.key==="Escape"&&libClose()){e.preventDefault();e.stopImmediatePropagation()}},true);
/* ---- skill add-ons (12c2-addons-data.js) */
/* his words (01/01/2027), in English like the rest of the site */
const CACR=`We collected the class add-ons from <a href="https://bdoclasshub.com/" target="_blank" rel="noopener">BDO Class Hub</a>, where you can find everything about the classes: strategies, combos, guides, add-ons and much more. If you want to know more about your class, please use their official link and support their work.`;
let CAQ={};const CAN={"":"All",awakening:"Awakening",succession:"Succession",purgatum:"Purgatum",sacramentum:"Sacramentum"};
function caHtml(c,L){const D=CADD.c[c];if(!D)return `<p class="note">No add-ons for this class yet.</p>`;const S=Object.keys(D);if(CAQ.c!==c)CAQ={c,s:S.includes("awakening")?"awakening":S[0],m:0};
  if(!S.includes(CAQ.s))CAQ.s=S[0];const s=CAQ.s;const any=((CADD.p[c]||{})[s]||[]).length;if(!D[s][CAQ.m].length&&!any)CAQ.m=D[s][0].length?0:1;const m=CAQ.m,src=`https://bdoclasshub.com/classes/${c}/${s?s+"/":""}${m?"pvp/":""}index.html`,own=((CADD.p[c]||{})[s]||[]),cards=K=>`<div class="cadd">${K.map(([n,r,...e])=>{const i=L.findIndex(x=>x[0]===n),x=L[i];if(!x)return "";return `<button class="skc" data-sko="${i}">${skPic(x[2])}<span class="skt"><b>${esc((x[3][r]||x[3][0])[0])}</b>${e.map(k=>`<em>${esc(CADD.e[k]).replace(/([+-]\d+%?|\b\d+ (?=HP|MP|damage)|^\d+%)/,"<i>$1</i>")}</em>`).join("")}</span></button>`}).join("")}</div>`,
  b=(at,v,t,on,off)=>`<button ${at}="${v}" class="${on?"on":""}" aria-pressed="${on}"${off?" disabled title=\"None yet\"":""}>${t}</button>`;
  return `<div class="lbar">${S.length>1?`<div class="seg" role="group" aria-label="Spec">${S.map(k=>b("data-cas",k,CAN[k]||k,k===s)).join("")}</div>`:""}<div class="seg" role="group" aria-label="PvE or PvP">${b("data-cam",0,"PvE",!m,!D[s][0].length&&!any)}${b("data-cam",1,"PvP",m,!D[s][1].length&&!any)}</div></div>
  ${own.map(([n,K])=>`<h3>${esc(n)}'s add-ons</h3>${cards(K)}`).join("")}${D[s][m].map(([t,K])=>`${t||own.length?`<h3>${esc(t||"BDO Class Hub")}</h3>`:""}${cards(K)}`).join("")}
  ${D[s][m].length?"":`<p class="note">BDO Class Hub has no ${m?"PvP":"PvE"} set for this one yet.</p>`}<p class="note"${D[s][m].length?"":" hidden"}><a href="${src}" target="_blank" rel="noopener">Open the full guide for this set on BDO Class Hub</a>. Imported on January 1, 2027.</p>`}
document.addEventListener("click",e=>{const x=e.target.closest("[data-cas],[data-cam]");if(!x||tab!==SKL)return;if(x.dataset.cas)CAQ.s=x.dataset.cas;else CAQ.m=+x.dataset.cam;const y=$("#view").scrollTop;libRe();$("#view").scrollTop=y});
/* ---- clicks and search boxes */
document.addEventListener("click",e=>{const x=e.target.closest("[data-skk]");if(!x||tab!==SKL)return;const st=$("#view").scrollTop;libQ.sk.k=+x.dataset.skk;libQ.sk.q="";libRe();$("#view").scrollTop=st});
document.addEventListener("input",e=>{const x=e.target;if(x.id!=="libQ"&&x.id!=="lsQ")return;clearTimeout(libT);libT=setTimeout(()=>{if(x.id==="lsQ")lsQ=x.value;else libQ.sk.q=x.value;
  const a=x.selectionStart;x.id==="lsQ"?renderLs():libRe();const n=document.getElementById(x.id);if(n){n.focus({preventScroll:true});try{n.setSelectionRange(a,a)}catch(er){}}},180)});
