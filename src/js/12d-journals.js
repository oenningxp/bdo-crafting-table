/* ================= JOURNALS =================
   The game's Adventure Log (tools/make_journals.py → public/journal/<version>): shelves on the left, a bookshelf, and an open book.
   #journals · #journals/<shelf> · #journals/<shelf>/<book>/<page> (book and page count from 1). What you mark goes to the account. */
const JLIB="%%JLIB%%",jD={};let JX=null,jPg=0,jQ="",jT=0,jFind=null,JDONE=new Set(LS.get("bdoct-jdone",[])),JM=LS.get("bdoct-jmeta",{m:0}),jnT=0;
const jIs=()=>tab===JNL&&!DB[location.hash.slice(1)],jRe=()=>{if(jIs())renderJournals(jSub())};
const jSub=()=>{const m=/^#journals\/(.+)$/.exec(location.hash);return m?m[1]:""};
const jFail=()=>{const p=$("#view .libload");if(p)p.textContent="Couldn't load the journals. Try again in a moment."};
const jGet=k=>{if(jD[k])return jD[k];lazyJson(JLIB+k+".json").then(d=>{jD[k]=d;jRe()}).catch(jFail);return null};
/* ---- progress: device + account */
const jPack=()=>{const d={};for(const i of JDONE){const [g,n]=i.split("-");(d[g]??=[]).push(+n)}return{d,m:JM.m||0}};
const jUnpack=j=>{const s=[];for(const g in (j&&j.d)||{})for(const n of j.d[g])s.push(g+"-"+n);return s};
const jnStore=()=>{LS.set("bdoct-jdone",[...JDONE]);LS.set("bdoct-jmeta",JM)};
function jnPush(){if(!ME)return;clearTimeout(jnT);jnT=setTimeout(()=>{jnT=0;api("journals",{journals:jPack()}).catch(()=>{})},900)}
function jnSave(){JM.m=Date.now();if(ME)JM.u=ME.key;jnStore();jnPush()}
addEventListener("pagehide",()=>{if(jnT&&ME){clearTimeout(jnT);jnT=0;try{fetch("/api/journals",{method:"POST",keepalive:true,credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({journals:jPack()})})}catch(e){}}});
/* login: what was marked before logging in is added to the account; later the newest copy wins. Logout: this device forgets the account's marks */
function jnUser(u,off){if(!u){if(JM.u&&!off){JDONE=new Set();JM={m:0};jnStore();jRe()}return}
  const S=u.journals||{d:{},m:0},L=jUnpack(S);
  if(JM.u!==u.key){const n=L.length;JDONE=new Set(JM.u?L:[...L,...JDONE]);JM={u:u.key,m:S.m||0};if(JDONE.size>n)jnSave();else jnStore()}
  else if((S.m||0)>(JM.m||0)){JDONE=new Set(L);JM.m=S.m;jnStore()}else{if((JM.m||0)>(S.m||0))jnPush();return}
  jRe()}
addEventListener("storage",e=>{if(e.key==="bdoct-jdone"){JDONE=new Set(LS.get("bdoct-jdone",[]));JM=LS.get("bdoct-jmeta",{m:0});jRe()}});
/* ---- small parts */
const jId=p=>typeof p==="string"?p:p[0],jIds=s=>s[3].flatMap(b=>b[3]),jN=P=>P.reduce((n,p)=>n+JDONE.has(jId(p)),0);
const jPct=P=>{const n=jN(P);return n===P.length?100:Math.min(99,Math.floor(n/P.length*100))};
const jBar=p=>`<span class="jbar"><i style="width:${p}%"></i></span>`;
function jImg([n,x,y,w,h],k,c){const z=JX.z[k][n];return `<svg class="${c}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><svg x="0" y="0" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><image href="/${JLIB}${k}${n}.webp" width="${z[0]}" height="${z[1]}"/></svg></svg>`}
let jBy=null;const jLink=n=>{if(!jBy){jBy={};for(const i in DB)jBy[DB[i].n]??=i}const i=jBy[n];return i?`<a href="#${esc(i)}">${esc(n)}</a>`:esc(n)};
const jTxt=t=>t.split(/(\{\d+\|[^}]*\})/).map((x,i)=>i%2?jLink(x.slice(x.indexOf("|")+1,-1)):esc(x)).join("");
const jSum=P=>{const m={};for(const p of P)if(p[1]&&typeof p!=="string"){const x=/^(.*) \+([\d,]+)( LT|%)?$/.exec(p[1]);if(x){const k=x[1]+"|"+(x[3]||"");m[k]=(m[k]||0)+ +x[2].replace(",","")}}return m};
/* permanent rewards: what they give, most wanted first; short names for the covers */
const JPR=["All AP","All DP","Enhancement Chance","Max Valks' Cry","All Accuracy","All Evasion","Inventory","Weight Limit","Agris Fever Junk Loot","Max Agris Fever","Daily Agris Fever","Max HP","Max Stamina"];
const jPm=P=>P.filter(p=>typeof p!=="string"),jRk=k=>{const i=JPR.indexOf(k.split("|")[0]);return i<0?99:i};
const jBon=P=>Object.entries(jSum(P)).sort((a,b)=>jRk(a[0])-jRk(b[0])).map(([k,n])=>{const [a,u]=k.split("|");return `${a.replace(/^All /,"").replace("Agris Fever Junk Loot","Junk Loot").replace("Max Agris Fever","Agris Fever")} +${fmt(n)}${u}`});
const jTop=P=>Math.min(...Object.keys(jSum(P)).map(jRk),99);
const jTag=(P,n,c)=>{const M=jPm(P);if(!M.length)return "";const L=M.filter(p=>!JDONE.has(p[0]));if(!L.length)return `<em class="jpt d ${c||""}">Permanent rewards done</em>`;const b=jBon(L);return `<em class="jpt ${c||""}">${esc(b.slice(0,n).join(", "))}${b.length>n?` and ${b.length-n} more`:""}</em>`};
const JGR=["Main Story","Journal"];
function jSide(k){const q=norm(jQ);
  return `<div class="jside"><div class="jsr"><input id="jQ" type="search" placeholder="Search a book, page or goal" aria-label="Search the journals" value="${esc(jQ)}"><a class="jhome" href="#journals" aria-label="All shelves" title="All shelves"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 11.2 12 4l8 7.2V20h-5.4v-5.6H9.4V20H4z" fill="currentColor"/></svg></a></div>
  <div class="jlist">${JGR.map((g,t)=>{const L=JX.s.filter(s=>s[2]===t),o=q||(libQ.jg&&libQ.jg[t]!=null?libQ.jg[t]:innerWidth>800||!k);return `<details data-jg="${t}"${o?" open":""}><summary>${g}</summary>${L.map(s=>{const p=jPct(jIds(s));return `<a href="#journals/${s[0]}" class="${s[0]===k?"on":""}${jPm(jIds(s)).length?" pm":""}"${s[0]===k?' aria-current="page"':""}><span>${esc(s[1])}</span><small>${p}%</small>${jBar(p)}</a>`}).join("")}</details>`}).join("")}</div>
  ${jImpBtn()}<button class="jtot" data-jtot="1">Total Family Bonus</button></div>`}
const jWin=(k,h)=>{const o=$(".jlist"),st=o?o.scrollTop:0;const hd=k||norm(jQ).length>1;$("#view").innerHTML=`<div class="${hd?"jin":"home"}">${hd?"":`<h2>${JNL}</h2><p class="note lnote">The Adventure Log of the game (Esc, Adventure, F5), with what to do on every page. ${ME?"Your progress is saved to your account.":"Log in to keep your progress in your account."}</p>`}<div id="jImp" class="jimpw">${jImpBox()}</div><div class="jwin">${jSide(k)}<section class="jmain">${h}</section></div></div>`;const n=$(".jlist");if(n){n.scrollTop=st;const a=n.querySelector(".on");if(a){const y=a.getBoundingClientRect(),z=n.getBoundingClientRect();if(y.top<z.top+4)n.scrollTop-=z.top-y.top+50;else if(y.bottom>z.bottom)n.scrollTop+=y.bottom-z.bottom+50}}};
addEventListener("hashchange",()=>libClose());
/* the plain covers carry the book's number inside an ornament, like in the game */
const jRing=(r,a)=>{let p="";for(let i=0;i<=96;i++){const t=i/96*2*Math.PI,q=r+a*Math.abs(Math.cos(4*t));p+=(i?"L":"M")+(95+q*Math.sin(t)).toFixed(1)+" "+(122-q*1.08*Math.cos(t)).toFixed(1)}return p+"Z"};
let jMed="";
function jCov(c,n,k){const brown=c[1]===1330&&c[2]===1048,plain=brown||c[2]===1310;if(!plain)return jImg(c,"c",k);
  jMed||=`<path class="a" d="${jRing(35,8)}"/><path class="b" d="${jRing(29,7)}"/><path class="c" d="M95 69l5 7-5 7-5-7zM95 161l5 7-5 7-5-7zM46 122l6-5 6 5-6 5zM132 122l6-5 6 5-6 5z"/>`;
  return jImg(c,"c",k+(brown?" jbr":" jor")).replace(/<\/svg>$/,`<g class="jmed">${jMed}<text x="95" y="122" dy=".35em">${esc(String(n))}</text></g></svg>`)}
function jBook(s,b,i){const p=jPct(b[3]);return `<a class="jb${p===100?" d":""}${jPm(b[3]).length?" pm":""}" href="#journals/${s[0]}/${i+1}"><span class="jcov">${jCov(b[2],i+1,"")}${jTag(b[3],2,"jrb")}<span class="jpl">${esc(b[0])}</span></span>${jBar(p)}<small>${p===100?"Complete":`${jN(b[3])} / ${b[3].length}`}</small></a>`}
function renderJournals(sub){if(!JX){if(!libWaitJ())return}
  const [a,b,c]=sub.split("/"),s=JX.s.find(x=>String(x[0])===a);
  if(norm(jQ).length>1)return jSearch();
  if(a==="permanent")return jPerm();
  if(!s){const A=JX.s.flatMap(jIds);jWin(0,`<header class="jh"><h3>All shelves</h3><small>${fmt(jN(A))} of ${fmt(A.length)} pages done</small></header>
    ${[["Permanent rewards","Start with these: they give bonuses your family keeps forever.",JX.s.filter(x=>jPm(jIds(x)).length).sort((x,y)=>jTop(jIds(x))-jTop(jIds(y))||jPm(jIds(y)).length-jPm(jIds(x)).length)],["Items and furniture","Rewards you use up or place. Leave these for later.",JX.s.filter(x=>x[2]&&!jPm(jIds(x)).length)],["Main Story","These complete themselves as you play the story.",JX.s.filter(x=>!x[2])]].map(([g,n,L],q)=>`<div class="jgh"><h4 class="jgt">${q?"":`<i class="jst"></i>`}${g}</h4><p>${n}</p>${q?"":`<a class="jpa" href="#journals/permanent">See every page left</a>`}</div><div class="jsh${q?"":" pm"}">${L.map(x=>{const P=jIds(x),p=jPct(P);return `<a href="#journals/${x[0]}">${jCov(x[3][0][2],x[1].replace(/^The /,"")[0],"jcs")}<span><b>${esc(x[1])}</b><small>${x[3].length} book${x[3].length>1?"s":""} · ${fmt(P.length)} pages · ${p}%</small>${jBar(p)}${q?"":jTag(P,4)}</span></a>`}).join("")}</div>`).join("")}`);return}
  const B=s[3][+b-1];
  if(!B){const N=8,M=Math.ceil(s[3].length/N);if(libQ.jk!==s[0]){libQ.jk=s[0];jPg=0}jPg=Math.max(0,Math.min(M-1,jPg));const P=jIds(s);
    jWin(s[0],`<header class="jh"><h3>${esc(s[1])}</h3><small>${fmt(jN(P))} of ${fmt(P.length)} pages done</small></header>
    <div class="jshelf">${s[3].slice(jPg*N,jPg*N+N).map((x,i)=>jBook(s,x,jPg*N+i)).join("")}</div>
    ${M>1?`<nav class="jnav" aria-label="Shelf pages"><button data-jsp="-1"${jPg?"":" disabled"} aria-label="Previous shelf">‹</button>${Array.from({length:M},(_,i)=>`<button data-jsg="${i}" class="${i===jPg?"on":""}">${i+1}</button>`).join("")}<button data-jsp="1"${jPg<M-1?"":" disabled"} aria-label="Next shelf">›</button></nav>`:""}`);return}
  const D=jGet(s[0]);if(!D){jWin(s[0],`<p class="note libload">Opening the book…</p>`);return}
  const n=B[3].length,first=B[3].findIndex(p=>!JDONE.has(jId(p))),i=Math.max(0,Math.min(n-1,c?+c-1||0:Math.max(0,first))),p=D[+b-1][i],done=JDONE.has(p[0]),bon=typeof B[3][i]==="string"?"":B[3][i][1],go=x=>`#journals/${s[0]}/${b}/${x+1}`;
  const S=p[3],prev=i&&!s[2]?D[+b-1][i-1]:null;
  jWin(s[0],`<header class="jh"><h3><a href="#journals/${s[0]}">${esc(s[1])}</a> › ${esc(B[0])}</h3><small>${jN(B[3])} of ${n} pages done</small></header>
  <div class="jopen${done?" d":""}"><div class="jl"><h4>${esc(p[1])}</h4>${!s[2]||S.length?`<h5>How to complete it</h5><ol>${p[4]?`<li>Take the quest from ${esc(p[4])}.</li>`:""}${(S.length?S:p[2]).map(x=>`<li>${jTxt(/[.!?:]$/.test(x)?x:x+".")}</li>`).join("")}</ol>`:`<h5>How to complete it</h5><ol>${p[2].map(x=>`<li>${esc(x)}.</li>`).join("")}</ol>`}
    ${p[7].map(l=>`<h5>${esc(l[0])}</h5><ul class="jll${l[1].some(x=>x[1])?"":" w"}">${l[1].map(x=>`<li>${jTxt(x[0])}${x[1]?`<small>${esc(x[1])}</small>`:""}</li>`).join("")}</ul>`).join("")}
    ${prev?`<p class="jreq">Comes after: ${esc(prev[1])}</p>`:!i&&B[1]?`<p class="jreq">To open this book: ${esc(B[1])}</p>`:B[4]&&i?`<p class="jreq">The pages of this book go in order. Claim the reward of the page before to open this one.</p>`:""}</div>
   <div class="jr">${p[6]?jImg(p[6].slice(1),p[6][0],"jpic "+p[6][0]):`<div class="jpic no"></div>`}
    <div class="jgoal${done?" d":""}"><b>Goal</b>${p[2].map(x=>`<span>${done?`<i aria-hidden="true">✓</i>`:""}${esc(x)}</span>`).join("")}</div>
    <div class="jrew${bon?" pm":""}"><b>${bon?"Permanent reward":"Upon completion"}</b>${bon?`<span class="jbn">${esc(bon)} <small>(Family-wide)</small></span>`:""}${p[5].map(r=>`<span>${jLink(r[2])}${r[1]>1?" x"+fmt(r[1]):""}</span>`).join("")}${!bon&&!p[5].length?`<span class="mu">${s[2]?"No item or stat listed in the game files":"The story goes on"}</span>`:""}</div>
    <button class="jstamp${done?" on":""}" data-jd="${p[0]}" aria-pressed="${done}">${done?"Done":"Mark as done"}</button></div></div>
  <nav class="jnav" aria-label="Pages"><a href="${go(i-1)}"${i?"":' aria-disabled="true" tabindex="-1"'} aria-label="Previous page">‹</a><select id="jSel" aria-label="Go to page">${D[+b-1].map((x,y)=>`<option value="${y}"${y===i?" selected":""}>${JDONE.has(x[0])?"✓ ":typeof B[3][y]==="string"?"":"★ "}${y+1}. ${esc(x[1])}</option>`).join("")}</select><span class="jno">${i+1} / ${n}</span><a href="${go(i+1)}"${i<n-1?"":' aria-disabled="true" tabindex="-1"'} aria-label="Next page">›</a></nav>
  <div class="acts jacts">${i?`<button data-jall="${i+1}">Mark pages 1 to ${i+1}</button>`:""}<button data-jall="${jN(B[3])===n?0:n}">${jN(B[3])===n?"Clear this book":"Mark the whole book"}</button></div>`)}
/* every page with a permanent reward, by what it gives */
function jPerm(){const G=JPR.map(()=>[]);for(const s of JX.s)s[3].forEach((b,i)=>b[3].forEach((p,n)=>{if(typeof p!=="string")G[jRk(p[1].replace(/ \+.*$/,""))].push([s,b,i,n,p])}));const A=G.flat(),d=A.filter(x=>JDONE.has(x[4][0])).length;let F=jFind;if(!F){const f=jGet("find");if(f)F=jFind=f.map(x=>[x,norm(x[3]+" "+x[4])])}
  const N={};if(F)for(const [x] of F)N[x[0]+"|"+x[1]+"|"+x[2]]=x;
  jWin(-1,`<header class="jh"><h3>Permanent rewards</h3><small>${d} of ${A.length} pages done</small></header><p class="note">Bonuses your family keeps forever, the most wanted first. Finished pages leave the list.</p>
  ${G.map((L,i)=>{const R=L.filter(x=>!JDONE.has(x[4][0]));if(!L.length)return "";const t=jBon(R.map(x=>x[4]))[0];return `<details class="jpd"${R.length&&i<4?" open":""}><summary><b>${esc(JPR[i])}</b><span>${R.length?`${esc(t.slice(t.lastIndexOf("+")))} left in ${R.length} page${R.length>1?"s":""}`:"✓ All done"}</span></summary>${R.length?`<div class="jres">${R.map(([s,b,k,n,p])=>{const f=N[s[0]+"|"+k+"|"+n];return `<a href="#journals/${s[0]}/${k+1}/${n+1}"><b>${esc(p[1])}</b><span>${f?esc(f[4]):""}</span><small>${esc(s[1])}, ${esc(b[0])}, page ${n+1}</small></a>`}).join("")}</div>`:""}</details>`}).join("")}`)}
function libWaitJ(){const d=jGet("index");if(d){JX=d;return true}libWait(JNL);return false}
function jSearch(){if(!jFind){const d=jGet("find");if(!d){jWin(0,`<p class="note libload">Searching…</p>`);return}jFind=d.map(x=>[x,norm(x[3]+" "+x[4])])}
  const q=norm(jQ),w=q.split(/\s+/),hit=t=>w.every(x=>t.includes(x)),BK=[],R=[];
  for(const s of JX.s)s[3].forEach((b,i)=>{if(hit(norm(s[1]+" "+b[0])))BK.push([s,b,i])});for(const [x,t] of jFind)if(hit(t)){R.push(x);if(R.length>60)break}
  jWin(0,`<header class="jh"><h3>Results</h3><small>${BK.length} book${BK.length===1?"":"s"}, ${R.length>60?"more than 60":R.length} page${R.length===1?"":"s"}</small></header>${BK.length?`<div class="jshelf fl">${BK.slice(0,8).map(x=>jBook(...x)).join("")}</div>`:""}
  <div class="jres">${R.slice(0,60).map(x=>{const s=JX.s.find(y=>y[0]===x[0]);return `<a href="#journals/${x[0]}/${x[1]+1}/${x[2]+1}"><b>${JDONE.has(jId(s[3][x[1]][3][x[2]]))?"✓ ":""}${esc(x[3])}</b><span>${esc(x[4])}</span><small>${esc(s[1])}, ${esc(s[3][x[1]][0])}, page ${x[2]+1}</small></a>`}).join("")||(BK.length?"":`<p class="note">Nothing found. Try fewer letters.</p>`)}</div>`)}
function jTotal(){const A=JX.s.flatMap(jIds),T=jSum(A),H=jSum(A.filter(p=>JDONE.has(jId(p))));
  libPop(`<div class="lph"><span><b>Total Family Bonus</b><small>From the pages you marked, for every character of your family</small></span><button data-lpx="1" aria-label="Close" title="Close (Esc)">✕</button></div><table class="jtt"><tr><th>Bonus</th><th>You have</th><th>In all journals</th></tr>${Object.keys(T).map(k=>{const [n,u]=k.split("|");return `<tr><td>${esc(n)}</td><td${H[k]?' class="on"':""}>+${fmt(H[k]||0)}${u}</td><td>+${fmt(T[k])}${u}</td></tr>`}).join("")}</table>`,"Total Family Bonus")}
document.addEventListener("click",e=>{if(tab!==JNL)return;const x=e.target.closest("[data-jd],[data-jall],[data-jsp],[data-jsg],[data-jtot]");
  if(e.target.closest(".jside a,.jres a,.jshelf a")&&jQ){jQ=""}
  const no=e.target.closest(".jnav a[aria-disabled]");if(no){e.preventDefault();return}if(!x)return;const d=x.dataset,st=$("#view").scrollTop;
  if(d.jtot){jTotal();return}
  if(d.jsp)jPg+=+d.jsp;else if(d.jsg)jPg=+d.jsg;
  else{if(d.jd)JDONE.has(d.jd)?JDONE.delete(d.jd):JDONE.add(d.jd);
    else{const [a,b]=jSub().split("/"),P=JX.s.find(y=>String(y[0])===a)[3][+b-1][3].map(jId);if(+d.jall)P.slice(0,+d.jall).forEach(p=>JDONE.add(p));else P.forEach(p=>JDONE.delete(p))}
    jnSave();if(d.jd&&jSub().split("/").length<3){/* a book opened at its first missing page stays on that page */const o=$("#jSel");if(o){history.replaceState(null,"","#journals/"+jSub().split("/").slice(0,2).join("/")+"/"+(+o.value+1))}}}
  const f=d.jd?"[data-jd]":d.jall?"[data-jall]":d.jsp?`[data-jsp="${d.jsp}"]`:`[data-jsg="${d.jsg}"]`;jRe();$("#view").scrollTop=st;const n=$("#view "+f);if(n)n.focus({preventScroll:true})});
document.addEventListener("toggle",e=>{const d=e.target;if(d.dataset&&d.dataset.jg)(libQ.jg??={})[d.dataset.jg]=d.open},true);
document.addEventListener("change",e=>{if(e.target.id==="jSel")location.hash="journals/"+jSub().split("/").slice(0,2).join("/")+"/"+(+e.target.value+1)});
document.addEventListener("input",e=>{const x=e.target;if(x.id!=="jQ")return;clearTimeout(jT);jT=setTimeout(()=>{jQ=x.value;const a=x.selectionStart;renderJournals(jSub());const n=$("#jQ");if(n){n.focus({preventScroll:true});try{n.setSelectionRange(a,a)}catch(er){}}},200)});
addEventListener("keydown",e=>{if(!jIs()||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector(".lpop"))return;const k={ArrowLeft:0,ArrowRight:1}[e.key];if(k==null)return;const a=document.querySelectorAll(".jopen~.jnav a")[k];if(a&&!a.hasAttribute("aria-disabled")){e.preventDefault();location.hash=a.getAttribute("href").slice(1)}});
