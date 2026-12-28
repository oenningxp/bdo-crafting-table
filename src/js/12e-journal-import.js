/* ================= IMPORT THE JOURNALS FROM THE GAME (desktop app 1.16+, Windows) =================
   The app reads the Adventure Log from the screen (desktop/scan.js + src/scan/reader.js) and tells this page what is complete.
   It only adds marks. Undo takes back what the last import added. */
const JIA=window.BDOCT_APP||null,JIS=JIA&&JIA.scan&&JIA.scan.ok?JIA.scan:null;
let JI=null,jiT=0;   // {on, st, checks, add:[ids], log:[what], books:{key:[shelf,book,have,want,of]}, page}
const JIW={ready:"Looking for the Adventure Log…",nogame:"Open Black Desert to start.",minimized:"The game is minimized.",game:"Looking for the Adventure Log…",lost:"Open the Adventure Log in the game (Esc, Adventure, F5).",found:"Reading. Scroll the list on the left, then open each journal.",
  seeing:"Looking for the Adventure Log…",unsure:"Couldn't read this page yet. Keep it still for a second.",screen:"Couldn't see the screen. Start again; if it keeps failing, send us the code on the right.",window:"Couldn't find the game's window. Start again.",reader:"The reader didn't open. Restart the app and try again.",look:"The reader stopped for a moment and is trying again."};
function jImpBtn(){if(!JIA)return `<a class="jimpb" href="#download">Import from the game<small>Only in the Windows app</small></a>`;
  if(!JIS)return `<button class="jimpb" disabled>Import from the game<small>${JIA.scan||(JIA.platform&&JIA.platform!=="windows")?"Only in the Windows app":"Update the app to 1.16"}</small></button>`;
  return `<button class="jimpb${JI&&JI.on?" on":""}" data-ji="${JI&&JI.on?"stop":"start"}">${JI&&JI.on?"Stop importing":"Import from the game"}</button>`}
function jImpBox(){if(!JI)return "";const L=Object.values(JI.books).filter(b=>b[2]<b[3]);
  return `<section class="jimp" aria-live="polite"><div class="jih"><b>${JI.on?"Importing from the game":"Import finished"}</b><span>${esc(JI.on?JIW[JI.st]||JIW.ready:JI.why&&JIW[JI.why]||"")}${JI.on&&JI.msg&&["screen","reader"].includes(JI.st)?` <code>${esc(JI.msg)}</code>`:""}</span><div class="acts">${JI.on?`<button data-ji="stop">Finish</button>`:`${JI.add.length?`<button data-ji="undo">Undo</button>`:""}<button data-ji="start">Import again</button><button data-ji="close">Close</button>`}</div></div>
   <p class="jin1"><b>${fmt(JI.add.length)}</b> page${JI.add.length===1?"":"s"} marked${JI.page?` · last read: ${esc(JI.page)}`:""}</p>
   ${JI.on&&!JI.add.length&&!JI.page?`<ol class="jihow"><li>In the game, use windowed or borderless mode and English text.</li><li>Open the Adventure Log and scroll the list on the left. Journals at 100% get a green check and are marked at once.</li><li>Open every other journal, also the ones at 0%: the game only counts whole books there.</li><li>Books without a bar are complete. Open the ones with a bar and turn the pages, waiting for the mark on each.</li></ol>`:""}
   ${L.length?`<div class="jileft"><b>Still to read in the game</b>${L.map(b=>`<span>${esc(b[0])}, ${esc(b[1])}: ${b[3]-b[2]} finished page${b[3]-b[2]===1?"":"s"} to read</span>`).join("")}</div>`:""}
   ${JI.log.length?`<p class="jilog">${JI.log.slice(-6).reverse().map(x=>`<span>✓ ${esc(x)}</span>`).join("")}</p>`:""}</section>`}
/* repaint without losing the place in the page */
function jiPaint(all){if(!jIs())return;if(all){clearTimeout(jiT);jiT=setTimeout(()=>{if(!jIs()||document.activeElement&&document.activeElement.id==="jQ")return;const y=$("#view").scrollTop;jRe();$("#view").scrollTop=y},400)}
  const b=$("#jImp");if(b)b.innerHTML=jImpBox();const k=document.querySelector(".jimpb");if(k)k.outerHTML=jImpBtn()}
if(JIS)JIS.on(m=>{if(!JI||!JI.on)return;let all=0;
  if(m.t==="add"){const n=m.ids.filter(i=>!JDONE.has(i));n.forEach(i=>JDONE.add(i));JI.add.push(...n);if(n.length){jnSave();JI.log.push(`${m.what}${n.length>1?` (${n.length} pages)`:""}`);all=1}
    for(const k in JI.books){const b=JI.books[k];b[2]=jiHave(b[0],b[1])}}
  else if(m.t==="book")JI.books[m.shelf+"|"+m.book]=[m.shelf,m.book,jiHave(m.shelf,m.book),m.want,m.of];
  else if(m.t==="page"){JI.page=`${m.shelf}, ${m.book}, page ${m.page}${m.done?"":" (not done yet)"}`;JI.st="found"}
  else if(m.t==="error"){JI.st=m.why;JI.msg=m.msg||"";console.warn("import",m.why,m.msg||"")}
  else if(m.t==="stopped"){JI.on=false;JI.why=["user","restart","closed"].includes(m.why)?"":["window","crash"].includes(m.why)?(m.why==="crash"?"reader":"window"):"";all=1}
  else if(JIW[m.t])JI.st=m.t;
  jiPaint(all)});
const jiHave=(s,b)=>{const S=JX&&JX.s.find(x=>x[1]===s),B=S&&S[3].find(x=>x[0]===b);return B?jN(B[3]):0};
document.addEventListener("click",async e=>{const x=e.target.closest("[data-ji]");if(!x)return;const d=x.dataset.ji;
  if(d==="start"&&JIS){JI={on:true,st:"ready",add:[],log:[],books:{},page:"",why:""};jiPaint(1);setTimeout(()=>{const b=document.querySelector(".jimp");if(b)b.scrollIntoView({block:"center"})},450);const r=await JIS.start({js:"%%SCANFILE%%",lib:JLIB,done:[...JDONE]}).catch(()=>null);if(!r||!r.ok){JI.on=false;JI.why="reader";jiPaint()}else JI.checks=r.checks}
  if(d==="stop"&&JIS){await JIS.stop();if(JI)JI.on=false;jiPaint(1)}
  if(d==="undo"&&JI){JI.add.forEach(i=>JDONE.delete(i));JI=null;jnSave();jiPaint(1)}
  if(d==="close"){JI=null;jiPaint()}});
