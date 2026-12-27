/* ================= CLASS SKILLS · JOURNALS · KNOWLEDGE =================
   Read from the game files (public/lib/<version>, tools/make_library.py). #skills/<class>, #journals/<shelf>, #knowledge/<category> */
const libD={};let libQ={},libT=0;
const libGet=(f,then)=>{if(libD[f])return libD[f];lazyJson(LIB+f+".json").then(d=>{libD[f]=d;then()}).catch(()=>{const p=$("#view .libload");if(p)p.textContent="Couldn't load this page. Try again in a moment."});return null};
const libWait=t=>{$("#view").innerHTML=`<div class="home"><h2>${t}</h2><p class="note libload">Loading…</p></div>`};
const libCrumb=(t,h,x)=>`<div class="crumb"><a href="#${h}">${t}</a> › <b>${esc(x)}</b></div>`;
function renderLib(sub){const s=sub||"";({[LST]:renderLs,[SKL]:renderSkills,[JNL]:renderJournals,[KNW]:renderKnow})[tab](s)}
const libSub=()=>{const m=/^#\w+\/(.+)$/.exec(location.hash);return m?decodeURIComponent(m[1]):""};
const libRe=()=>{if(LIBTABS.includes(tab)&&!DB[location.hash.slice(1)])renderLib(libSub())};
/* ---- class skills */
const SKK=["Main weapon","Awakening","Succession","Passive"];
function skPic([a,n]){return a?`<i class="skp" style="background-image:url(/${LIB}sk-${a}.webp);background-position:${-(n%12)*44}px ${-Math.floor(n/12)*44}px"></i>`:`<i class="skp"></i>`}
function renderSkills(sub){const v=$("#view"),ix=libGet("skills",libRe);if(!ix){libWait(SKL);return}const C=ix.c;
  if(!C[sub]){v.innerHTML=`<div class="home"><h2>${SKL}</h2><p class="note lnote">Every skill of the ${Object.keys(C).length} classes with all its levels, straight from the game files. Pick a class.</p>
    <div class="ccls">${Object.entries(C).map(([k,[n,c]])=>`<a href="#skills/${k}"><img src="/classes/${k}.webp" alt="" loading="lazy" data-oe="rm"><span><b>${esc(n)}</b><small>${c} skills</small></span></a>`).join("")}</div></div>`;return}
  const L=libGet("skills-"+sub,libRe);if(!L){libWait(C[sub][0]);return}
  const Q=libQ.sk=libQ.sk&&libQ.sk.c===sub?libQ.sk:{c:sub,k:0,q:""},q=norm(Q.q),K=[0,1,2,3].filter(k=>L.some(s=>s[1]===k));if(!K.includes(Q.k))Q.k=K[0];
  const R=L.filter(s=>q?norm(s[0]+" "+s[3].map(r=>r[1]+" "+(r[2]||[]).join(" ")).join(" ")).includes(q):s[1]===Q.k);
  const eff=r=>r[2]?`<em>${r[2].map(esc).join(" · ")}</em>`:"";
  v.innerHTML=`${libCrumb(SKL,"skills",C[sub][0])}<div class="home"><h2>${esc(C[sub][0])}</h2><p class="note lnote">${L.length} skills. Open one to see what each level adds.</p>
  <div class="lbar"><div class="seg">${K.map(k=>`<button data-skk="${k}" class="${!q&&k===Q.k?"on":""}">${SKK[k]} <small>${L.filter(s=>s[1]===k).length}</small></button>`).join("")}</div><input id="libQ" data-lq="sk" type="search" placeholder="Search the skills of ${esc(C[sub][0])}…" aria-label="Search skills" value="${esc(Q.q)}"></div>
  <div class="skl">${R.map(s=>{const n=s[3].length,r=s[3][0],top=s[3][n-1],h=`${skPic(s[2])}<span class="skt"><b>${esc(s[0])}</b><small>${q?SKK[s[1]]+" · ":""}${n>1?n+" levels":"1 level"}</small><span>${esc(r[1])}</span>${eff(top)}</span>`;
    return n>1?`<details class="skc"><summary>${h}</summary><ol>${s[3].map(x=>`<li><b>${esc(x[0])}</b><span>${esc(x[1])}</span>${eff(x)}</li>`).join("")}</ol></details>`:`<div class="skc"><div class="sks">${h}</div></div>`}).join("")||`<p class="note">No skill matches.</p>`}</div></div>`}
/* ---- adventure logs. The chapters you tick stay on this device */
let JDONE=new Set(LS.get("bdoct-jdone",[]));
const jSum=P=>{const m={};for(const p of P)if(p[4]){const x=/^(.*) \+(\d+)( LT)?$/.exec(p[4]);if(x){const k=x[1]+"|"+(x[3]||"");m[k]=(m[k]||0)+ +x[2]}}return Object.entries(m).map(([k,n])=>{const [a,u]=k.split("|");return `${a} +${fmt(n)}${u}`})};
const jAll=j=>j[3].flatMap(b=>b[2]),jN=P=>P.filter(p=>JDONE.has(p[0])).length;
function renderJournals(sub){const v=$("#view"),J=libGet("journals",libRe);if(!J){libWait(JNL);return}const j=J.find(x=>String(x[0])===sub);
  if(!j){const A=J.flatMap(jAll);v.innerHTML=`<div class="home"><h2>${JNL}</h2><p class="note lnote">The Adventure Log Bookshelf (Esc, Adventure, F5). Its rewards count for every character of your family. Tick the chapters you finished to see what is left.</p>
    <div class="msum"><p><b>${fmt(jN(A))}</b> of ${fmt(A.length)} chapters done</p><p class="jbon">${jSum(A).map(x=>`<span class="chip">${esc(x)}</span>`).join("")}</p></div>
    <div class="cpgrid">${J.map(x=>{const P=jAll(x),d=jN(P),b=jSum(P);return `<a class="jc" href="#journals/${x[0]}"><b>${esc(x[1])}</b><small>${x[3].length} book${x[3].length>1?"s":""} · ${P.length} chapters</small><span class="jbar"><i style="width:${d/P.length*100}%"></i></span><em>${d?`${d} of ${P.length} done`:b.length?esc(b.slice(0,3).join(" · ")):"Item rewards and stories"}</em></a>`}).join("")}</div></div>`;return}
  const P=jAll(j),b=jSum(P),open=j[3].findIndex(k=>jN(k[2])<k[2].length);
  v.innerHTML=`${libCrumb(JNL,"journals",j[1])}<div class="home"><h2>${esc(j[1])}</h2><p class="note lnote">${esc(j[2]&&j[2]!=="None"?j[2]:"")}</p><div class="msum"><p><b>${jN(P)}</b> of ${P.length} chapters done</p><p class="jbon">${b.map(x=>`<span class="chip">${esc(x)}</span>`).join("")}</p></div>
  <div class="jbk">${j[3].map((k,i)=>{const d=jN(k[2]);return `<details data-jb="${i}"${(libQ.jo&&libQ.jo.k===j[0]?libQ.jo.o.has(i):i===open)?" open":""}><summary><b>${esc(k[0])}</b><small>${d===k[2].length?"✓ done":`${d}/${k[2].length}`}</small></summary>${k[1]?`<p class="note">To open it: ${esc(k[1])}</p>`:""}
    <div class="acts"><button data-jall="${i}">${d===k[2].length?"Clear this book":"Mark the whole book"}</button></div>
    ${k[2].map((p,n)=>`<label class="jp${JDONE.has(p[0])?" d":""}"><input type="checkbox" data-jp="${esc(p[0])}"${JDONE.has(p[0])?" checked":""}><span><b>${n+1}. ${esc(p[1])}</b><span>${esc(p[2])}</span></span>${p[4]?`<em>${esc(p[4])}</em>`:""}</label>`).join("")}</details>`}).join("")}</div></div>`}
/* ---- knowledge */
const kPic=n=>`<i class="kp" style="background-image:url(/${LIB}k-${Math.floor(n/100)}.webp);background-position:${-(n%10)*44}px ${-Math.floor(n%100/10)*44}px"></i>`;
let KX=null;
function kIdx(D){if(KX)return KX;const kids=D.t.map(()=>[]),ent=D.t.map(()=>[]),cnt=D.t.map(()=>0);D.t.forEach((t,i)=>{if(t[1]>=0)kids[t[1]].push(i)});D.e.forEach((e,i)=>{ent[e[1]].push(i);for(let t=e[1],g=0;t>=0&&g<20;t=D.t[t][1],g++)cnt[t]++});
  const byN={};for(const id in DB)byN[DB[id].n]??=id;return KX={kids,ent,cnt,byN}}
const kPath=(D,t)=>{const r=[];for(let g=0;t>=0&&g<20;t=D.t[t][1],g++)r.unshift(t);return r};
function kRow(D,e,path){const id=KX.byN[e[0]],how=e[2]&&e[2]!==e[0]?e[2]:"";return `<div class="kr">${kPic(e[3])}<span>${id?`<a href="#${esc(id)}"><b>${esc(e[0])}</b></a>`:`<b>${esc(e[0])}</b>`}${path?`<small>${esc(kPath(D,e[1]).map(t=>D.t[t][0]).slice(-2).join(" › "))}</small>`:""}${how?`<span>${esc(how)}</span>`:""}</span></div>`}
function renderKnow(sub){const v=$("#view"),D=libGet("knowledge",libRe);if(!D){libWait(KNW);return}kIdx(D);const q=norm(libQ.kn||""),t=sub!==""&&D.t[+sub]?+sub:-1;
  const box=`<div class="lbar"><input id="libQ" data-lq="kn" type="search" placeholder="Search ${fmt(D.e.length)} knowledge entries…" aria-label="Search knowledge" value="${esc(libQ.kn||"")}"></div>`;
  const cats=L=>`<div class="kcat">${L.map(i=>{const e=KX.ent[i][0]??KX.ent[(function f(x){for(const k of KX.kids[x]){if(KX.ent[k].length)return k;const r=f(k);if(r>=0)return r}return -1})(i)]?.[0];return `<a href="#knowledge/${i}">${e!=null?kPic(D.e[e][3]):""}<span><b>${esc(D.t[i][0]==="None"?"Other":D.t[i][0])}</b><small>${fmt(KX.cnt[i])} entries</small></span></a>`}).join("")}</div>`;
  if(q){const R=[];for(const e of D.e){const n=norm(e[0]);if(n.includes(q)){R.push([n===q?0:n.startsWith(q)?1:2,e]);if(R.length>600)break}}R.sort((a,b)=>a[0]-b[0]);
    v.innerHTML=`<div class="home"><h2>${KNW}</h2><p class="note lnote">${R.length>600?"More than 600":R.length} result${R.length===1?"":"s"}${R.length>120?", the first 120 are shown":""}.</p>${box}<div class="kl">${R.slice(0,120).map(x=>kRow(D,x[1],1)).join("")||`<p class="note">Nothing found. Try fewer letters.</p>`}</div></div>`;return}
  if(t<0){v.innerHTML=`<div class="home"><h2>${KNW}</h2><p class="note lnote">All the knowledge of the game and how to learn it. Finishing categories raises your maximum Energy.</p>${box}${cats(D.t.map((x,i)=>i).filter(i=>D.t[i][1]<0).sort((a,b)=>KX.cnt[b]-KX.cnt[a]))}</div>`;return}
  const P=kPath(D,t);v.innerHTML=`<div class="crumb"><a href="#knowledge">${KNW}</a>${P.map(i=>` › ${i===t?`<b>${esc(D.t[i][0])}</b>`:`<a href="#knowledge/${i}">${esc(D.t[i][0])}</a>`}`).join("")}</div><div class="home"><h2>${esc(D.t[t][0])}</h2><p class="note lnote">${fmt(KX.cnt[t])} entries.</p>${box}
    ${KX.kids[t].length?cats([...KX.kids[t]].sort((a,b)=>D.t[a][0].localeCompare(D.t[b][0],"en",{numeric:true}))):""}${KX.ent[t].length?`<div class="kl">${KX.ent[t].map(i=>kRow(D,D.e[i])).join("")}</div>`:""}</div>`}
/* ---- clicks and search boxes of the four tabs */
document.addEventListener("click",e=>{const x=e.target.closest("[data-skk],[data-jall]");if(!x||!LIBTABS.includes(tab))return;const st=$("#view").scrollTop;
  if(x.dataset.skk){libQ.sk.k=+x.dataset.skk;libQ.sk.q=""}
  else{jOpen();const j=libD.journals.find(y=>String(y[0])===libSub()),P=j[3][+x.dataset.jall][2],all=jN(P)===P.length;P.forEach(p=>all?JDONE.delete(p[0]):JDONE.add(p[0]));LS.set("bdoct-jdone",[...JDONE])}
  libRe();$("#view").scrollTop=st});
const jOpen=()=>{const j=libSub();libQ.jo={k:+j,o:new Set([...document.querySelectorAll("[data-jb]")].filter(d=>d.open).map(d=>+d.dataset.jb))}};
document.addEventListener("change",e=>{const x=e.target;if(!x.dataset||!x.dataset.jp)return;x.checked?JDONE.add(x.dataset.jp):JDONE.delete(x.dataset.jp);LS.set("bdoct-jdone",[...JDONE]);jOpen();const st=$("#view").scrollTop;renderJournals(libSub());$("#view").scrollTop=st;
  const n=document.querySelector(`[data-jp="${CSS.escape(x.dataset.jp)}"]`);if(n)n.focus({preventScroll:true})});
document.addEventListener("input",e=>{const x=e.target;if(x.id!=="libQ"&&x.id!=="lsQ")return;clearTimeout(libT);libT=setTimeout(()=>{if(x.id==="lsQ")lsQ=x.value;else if(x.dataset.lq==="sk")libQ.sk.q=x.value;else libQ.kn=x.value;
  const a=x.selectionStart;x.id==="lsQ"?renderLs():libRe();const n=document.getElementById(x.id);if(n){n.focus({preventScroll:true});try{n.setSelectionRange(a,a)}catch(er){}}},180)});
