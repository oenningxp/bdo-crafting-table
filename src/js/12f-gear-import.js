/* ================= IMPORT GEAR, CRYSTALS AND LIFE SKILL LEVELS FROM THE GAME (desktop app 1.16+, Windows) =================
   The app's reader (src/scan/gear.js) says what is in the game's Equipment, Transfusion and My Information windows. Here the player checks
   it, picks where there is a doubt and applies: nothing is saved before that. A Sovereign weapon comes in as the plain one, and whoever has Garmoth's Heart switches it. Undo puts everything back. */
let GI=null; // {on, st, why, combat:{slot:row}, cr:{o,name}, life:{skill:[row]}, lv:{skill:{lv,pct}}, ch:{row key:{id,lv,off}}, use:{c,l}, done, back}
const giBtn=()=>!JIA?`<a class="gimpb" href="#download">Import from the game<small>Only in the Windows app</small></a>`:!JIS?`<button type="button" class="gimpb" disabled>Import from the game<small>${JIA.platform&&JIA.platform!=="windows"?"Only in the Windows app":"Update the app to 1.16"}</small></button>`:`<button type="button" class="gimpb" data-gi="open">Import from the game</button>`;
const giPut=()=>document.querySelectorAll(".gimps").forEach(e=>{e.innerHTML=giBtn()});
const GIW={ready:"Getting ready…",nogame:"Open Black Desert to start.",minimized:"The game is minimized.",game:"Looking for the windows…",seeing:"Looking for the windows…",lost:"Looking for the windows…",found:"Reading…",unsure:"Couldn't read this window yet. Keep it still for a second, with nothing over it.",screen:"Couldn't see the screen. Start again.",window:"Couldn't find the game's window. Start again.",reader:"The reader didn't open. Restart the app and try again.",look:"Something went wrong while reading. Start again."};
/* the plain version of a weapon: "Fiery Sovereign X", "Storm Devoured Blackstar X" → "Sovereign X", "Blackstar X" */
const giPlain=n=>String(n).replace(/^(Fiery|Storm Devoured|Earthshaking|Ultimate)\s+/,"");
const giBest=(r,nameOf)=>{const L=r.ids.slice(0,Math.max(1,r.n||1)).filter(nameOf);return L.sort((a,b)=>nameOf(a).length-nameOf(b).length)[0]};
/* what a piece's description said: its name and level, "HEX: Fiery Sovereign Kriegsmesser" → {id, lv: roman number, pl: +number} */
const giNorm=t=>norm(String(t)).replace(/['’`´]/g,"").replace(/[^a-z0-9]+/g," ").trim();
function giSim(a,b){const m=a.length,n=b.length;if(!m||!n)return 0;let p=Array.from({length:n+1},(_,i)=>i);for(let i=1;i<=m;i++){const q=[i];for(let j=1;j<=n;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return 1-p[n]/Math.max(m,n)}
function giTitle(L,items){let best=null;for(const l of L){const t=giNorm(l),m=/^(?:\S{1,2} )?(pri|duo|tri|tet|pen|hex|sep|oct|nov|dec|\d{1,2}) (.+)$/.exec(t),T=[[t,null],...(m?[[m[2],m[1]]]:[])];for(const [id,name] of items){const n=giNorm(name);for(const [x,pre] of T){if(Math.abs(x.length-n.length)>6)continue;const v=giSim(x,n);if(v>.84&&(!best||v>best.v)){const k=pre?PRIS.indexOf(pre.toUpperCase()):-1;best={v,id:+id,lv:k>=0?k+1:0,pl:pre&&k<0?+pre:0}}}}}return best}
function giTipIn(m){const T=GI.tip=GI.tip||{},on=T[m.on]=T[m.on]||{};let at=m.at,hit=null;
  if(m.on==="combat"){const c=myClsId(),L=GDB?Object.entries(GDB.it).filter(([id,it])=>+id<1e9&&(!it[3]||c===null||it[3].includes(c))):[],slot=GSLOTS.find(x=>x[0]===at);
    hit=giTitle(m.L,L.filter(([,it])=>!slot||slot[2].includes(it[1])).map(([id,it])=>[id,it[0]]));if(hit&&!at){const S=GSLOTS.filter(x=>x[2].includes(GDB.it[hit.id][1]));at=S.length===1?S[0][0]:null}}
  else if(LDB){hit=giTitle(m.L,Object.entries(LDB.it).map(([id,it])=>[id,it[0]]));if(hit&&!at){const R=(GI.life[m.on]||[]).filter(r=>r.ids.includes(hit.id));at=R.length===1?R[0].at||R[0].slot:null}}
  if(hit&&at)on[at]=hit}
/* lightstones whose artifact didn't show its glow: when the two artifacts are different items, the name in the description says which it is */
function giArtOf(m){const life=m.on!=="combat",B=life?LDB:GDB;if(!B||!m.L)return m.art;const own=a=>life?((GI.life[m.on]||[]).find(r=>r.slot===a)||{}).ids:((GI.combat||{})[a]||{}).ids,A=own("art1")||[],Z=own("art2")||[],h=giTitle(m.L,[...new Set([...A,...Z])].filter(i=>B.it[i]).map(i=>[i,B.it[i][0]]));
  return h&&A.includes(h.id)!==Z.includes(h.id)?A.includes(h.id)?"art1":"art2":m.art}
const giTipped=(r,t)=>t?{...(r||{}),ids:[t.id],n:1,sure:true,v:1,lv:t.lv||(r&&!t.pl?r.lv:0)||0,pl:t.pl,ls:1}:r;
/* ---- what was read, as rows: {k, lab, ids, id, lvs, lv, old:[id,lv], doubt} */
function giCombat(){const o=[];if(!GDB||!GI.combat)return o;const E=giGear().eq||{},name=i=>(GDB.it[i]||[])[0];
  for(const [k,lab] of GSLOTS){const r=giTipped(GI.combat[k],((GI.tip||{}).combat||{})[k]);if(!r)continue;const ids=r.ids.filter(name),c=GI.ch["c:"+k]||{},old=E[k];if(!ids.length){if(r.nocls)o.push({k:"c:"+k,slot:k,lab,none:"Pick your main class in Life skills, then import again."});continue}
    let id=c.id||giBest({...r,ids},name);if(!c.id&&old&&GDB.it[old[0]]&&giPlain(name(old[0]))===giPlain(name(id)))id=old[0]; // it already says Fiery: stays Fiery
    const all=[...new Set([id,...ids])],lvs=lvOpts(GDB.it[id]),has=v=>lvs.some(x=>x[0]===v),read=r.lv?15+r.lv:r.pl||null,lv=c.lv!=null&&has(c.lv)?c.lv:read!=null&&has(read)?read:old&&old[0]===id&&has(old[1])?old[1]:0;
    o.push({k:"c:"+k,slot:k,lab,ids:all,id,name,lvs,lv,old,off:c.off,doubt:c.id?0:ids.length>1&&giPlain(name(ids[0]))!==giPlain(name(ids[ids.length-1]))||!r.sure&&r.v<.6,lvd:c.lv==null&&lvs.length>1&&(r.pl?r.pl<2:!r.lv||!r.ls)})}
  return o}
function giLife(sk){const o=[];if(!LDB)return o;const S=lSet(sk),used=new Set(),name=i=>(LDB.it[i]||[])[0];(GI.life[sk]||[]).forEach(r0=>{const r=giTipped(r0,((GI.tip||{})[sk]||{})[r0.at||r0.slot]);
    for(const [k,lab,t,f] of lBoard(sk)){if(used.has(k)||(r.slot||"")!==(k.slice(0,3)==="art"?k:""))continue;const ids=r.ids.filter(i=>LDB.it[i]&&t.includes(LDB.it[i][1])&&(!f||lFits(LDB.it[i],f)));if(!ids.length)continue;used.add(k);
      const c=GI.ch[`l:${sk}:${k}`]||{},id=c.id||ids[0],N=LDB.it[id][3].length,lvs=N>1?lEnhOf(LDB.it[id]).map((x,i)=>[i,x]):[[0,"Base"]],read=r.lv?(N>=21?15+r.lv:r.lv):r.pl||null,old=S.eq[k],lv=c.lv!=null&&c.lv<N?c.lv:read!=null&&read<N?read:old&&old[0]===id&&old[1]<N?+old[1]||0:0;
      o.push({k:`l:${sk}:${k}`,slot:k,lab,ids,id,name,lvs,lv,old,off:c.off,doubt:!c.id&&ids.length>1,lvd:c.lv==null&&N>1&&(r.pl?r.pl<2:!r.lv||!r.ls)});break}});
  return o}
function giCrystals(){const o=[];if(!GI.cr||!GDB||!LDB)return o;const name=i=>(GDB.st.cr[i]||LDB.cr[i]||[])[0];for(const n of CRS){const r=GI.cr.o[n];if(!r)continue;const ids=r.ids.filter(name),c=GI.ch["r:"+n]||{};if(ids.length)o.push({k:"r:"+n,n,ids,id:c.id||giBest({...r,n:1,ids},name),name,doubt:!c.id&&ids.length>1})}return o}
/* lightstones, read from the description of each artifact: [{k, on, art, lab, ids}] */
const giStoneDb=on=>on==="combat"?GDB&&GDB.st.cr:LDB&&LDB.cr;
const giStoneName=(on,i)=>((giStoneDb(on)||{})[i]||(GDB&&GDB.st.cr[i])||[])[0];
/* the set's name says which stones the other artifact holds, when only one was read */
function giStones(on){const o=[],S=(GI.ls||{})[on]||{},arts=["art1","art2"],set=(GI.lset||{})[on],own=on==="combat"?(GI.combat||{}):Object.fromEntries((GI.life[on]||[]).filter(r=>r.slot).map(r=>[r.slot,r]));if(!giStoneDb(on))return o;const V={};for(const a of arts)V[a]=(S[a]||[]).filter(i=>giStoneName(on,i));
  const miss=arts.filter(a=>!V[a].length),C=set&&((on==="combat"?GDB.st.ls:LDB.ls).find(x=>x[0]===set)||[])[1];if(C&&miss.length===1&&own[miss[0]]){const have=arts.flatMap(a=>V[a]),amp=have.some(i=>/^Amplified/.test(giStoneName(on,i))),rest=C.map(q=>Array.isArray(q)?q:[q]);for(const i of have){const n=rest.findIndex(q=>q.includes(i));if(n>=0)rest.splice(n,1)}
    const L=rest.map(q=>(amp&&q[1]&&giStoneName(on,q[1])?q[1]:q.find(i=>giStoneName(on,i)))).filter(Boolean);if(L.length&&L.length<=2){V[miss[0]]=L;o.fill1=miss[0]}}
  for(const art of arts)if(V[art].length)o.push({k:`s:${on}:${art}`,art,lab:`Artifact ${art.slice(3)}`,ids:V[art],set:o.fill1===art,off:(GI.ch[`s:${on}:${art}`]||{}).off,name:i=>giStoneName(on,i)});return o}
const giStoneRows=on=>{const L=giStones(on),set=(GI.lset||{})[on];return L.map(r=>`<div class="gir gist2${r.off?" off":""}${r.set&&!r.off?" ask":""}"><label class="gic"><input type="checkbox" data-gk="${r.k}" data-gf="off"${r.off?"":" checked"} aria-label="Import the lightstones of ${r.lab.toLowerCase()}"></label><span></span><span class="gis">${r.lab}<small>lightstones</small></span><div class="gils">${r.ids.map(i=>`<span>${crIcon(i)}${esc(r.name(i))}</span>`).join("")}${r.set?`<small class="giq">Filled in from the set. Point at this artifact in the game to be sure.</small>`:r.ids.length<2?`<small class="giq">Only one was read. If it has two, point at it again.</small>`:""}</div></div>`).join("")+(L.length&&set?`<p class="note giset">Lightstone set in the game: <b>${esc(set)}</b></p>`:"")};
const giIsLife=i=>!!(LDB.cr[i]&&!LDB.cr[i][1]);
function giLevels(){return LS_NAMES.map(n=>{const k=n.toLowerCase(),r=GI.lv&&GI.lv[k];if(!r)return null;const c=GI.ch["v:"+k]||{};return{k:"v:"+k,sk:k,lab:n,n:lvToN(r.lv),pct:r.pct,old:SKILLS[k]||0,op:+((LIFE.pct||{})[k])||0,off:c.off}}).filter(Boolean)}
/* the gear as it is now, with what was changed on the Gear tab and not saved yet */
const giTab=t=>{const s=document.querySelector(`section.ptab[data-pt="${t}"]`);return !!s&&!s.hidden&&!$("#auIn").hidden};
const giGear=()=>giTab("gear")?Object.assign({},MYGEAR,draftGear()):(MYGEAR||{});
/* ---- the dialog */
function giRow(r){if(r.none)return `<div class="gir"><span class="gis">${esc(r.lab)}</span><p class="note">${esc(r.none)}</p></div>`;const same=r.old&&r.old[0]===r.id&&(+r.old[1]||0)===r.lv;
  return `<div class="gir${r.off?" off":""}${(r.doubt||r.lvd)&&!r.off?" ask":""}"><label class="gic"><input type="checkbox" data-gk="${r.k}" data-gf="off"${r.off?"":" checked"} aria-label="Import ${esc(r.lab)}"></label>${crIcon(r.id)}<span class="gis">${esc(r.lab)}${same?`<small>no change</small>`:r.old&&r.name(r.old[0])?`<small>was ${esc(r.name(r.old[0]))}</small>`:""}</span>
    ${r.ids.length>1?`<select data-gk="${r.k}" data-gf="id" aria-label="${esc(r.lab)}">${r.ids.map(i=>`<option value="${i}"${i===r.id?" selected":""}>${esc(r.name(i))}</option>`).join("")}</select>`:`<b>${esc(r.name(r.id))}</b>`}
    ${r.lvs.length>1?`<select class="gil" data-gk="${r.k}" data-gf="lv" aria-label="${esc(r.lab)} level">${r.lvs.map(([v,t])=>`<option value="${v}"${v===r.lv?" selected":""}>${esc(t)}</option>`).join("")}</select>`:"<i></i>"}
    ${!r.off&&(r.doubt||r.lvd)?`<small class="giq">${r.doubt&&r.lvd?"Check the item and the level":r.doubt?"These look almost the same: pick yours":"Check the level"}</small>`:""}</div>`}
function giHtml(){const C=giCombat(),V=giLevels(),R=giCrystals(),LK=Object.keys(GI.life||{}),any=C.length||V.length||R.length||LK.length,sec=(t,h,n)=>h?`<section class="gisec"><h4>${t}</h4>${n?`<p class="note">${n}</p>`:""}${h}</section>`:"";
  const crs=()=>{const U=GI.use||(GI.use=R.filter(x=>giIsLife(x.id)).length>=4?{c:0,l:LIFE.act}:{c:1,l:""}),lk=crLocked(giEq(C)),lost=R.filter(x=>lk.includes(x.n)&&GDB.st.cr[x.id]).length,nl=R.filter(x=>giIsLife(x.id)).length;
    return `<div class="gicr">${R.map(x=>`<span title="${esc(x.name(x.id))}">${crIcon(x.id)}</span>`).join("")}</div>${R.filter(x=>x.doubt).map(x=>`<div class="gir ask">${crIcon(x.id)}<span class="gis">Crystal</span><select data-gk="${x.k}" data-gf="id" aria-label="Crystal">${x.ids.map(i=>`<option value="${i}"${i===x.id?" selected":""}>${esc(x.name(i))}</option>`).join("")}</select><i></i><small class="giq">These look almost the same: pick yours</small></div>`).join("")}
      <label class="chk"><input type="checkbox" data-gu="c"${U.c?" checked":""}> Use as my combat crystals</label>${U.c&&lost?`<p class="note">${lost} of them only count with the gear that opens their slot (a Fiery or Storm Devoured awakening weapon, purple accessories).</p>`:""}
      ${nl?`<label class="giul">Use the ${nl} life crystals for <select data-gu="l"><option value="">nothing</option><option value="*"${U.l==="*"?" selected":""}>every life skill</option>${Object.entries(LSKN).map(([k,n])=>`<option value="${k}"${U.l===k?" selected":""}>${n}</option>`).join("")}</select></label>`:""}`};
  return `<div class="gist" aria-live="polite"><span class="${GI.on?"live":""}">${esc(GI.done?"Applied and saved.":GI.err||(GI.on?GIW[GI.st]||GIW.ready:GI.why&&GIW[GI.why]||(any?"Stopped. Check what was read and apply.":"Stopped.")))}</span>${GI.on?`<button type="button" data-gi="stop">Stop reading</button>`:GI.done?"":`<button type="button" data-gi="start">${any?"Read more":"Start"}</button>`}</div>
  ${any?"":`<ol class="jihow"><li>In the game, use windowed or borderless mode and English text.</li><li><b>Combat gear:</b> open your Inventory (I), with the Equipment window beside it.</li><li><b>Life gear:</b> in the same window, click the sickle and pick a life skill. Go through as many as you want.</li><li><b>Crystals:</b> open Transfusion and choose the preset you want.</li><li><b>Life skill levels:</b> open My Information (P) and click the sickle.</li><li><b>Lightstones:</b> with the gear or life gear open, keep the mouse on an artifact for two or three seconds. It also works on any piece that wasn't read right.</li><li>For the rest, move the mouse off the window. What was read gets a check over the game. Then come back here.</li></ol>`}
  ${sec("Combat gear",C.map(giRow).join("")+giStoneRows("combat"),"Sovereign weapons come in as the normal version. If yours has Garmoth's Heart, switch it here or later on the Gear tab.")}
  ${LK.map(sk=>sec(`Life gear · ${esc(LSKN[sk])}`,giLife(sk).map(giRow).join("")+giStoneRows(sk))).join("")}
  ${R.length?sec(`Crystals${GI.cr.name?` · ${esc(GI.cr.name)}`:""} (${R.length})`,crs()):""}
  ${sec("Life skill levels",V.length?`<div class="gilv">${V.map(v=>`<label class="chk${v.off?" off":""}"><input type="checkbox" data-gk="${v.k}" data-gf="off"${v.off?"":" checked"}> <span>${esc(v.lab)}</span> <b>${esc(nToLv(v.n))}${v.pct!=null?` ${fmtPct(v.pct)}`:""}</b><small>${v.old?v.old===v.n?"same level":"was "+esc(nToLv(v.old)):""}</small></label>`).join("")}</div>${V.length<11?`<p class="note giq">Couldn't read ${esc(LS_NAMES.filter(n=>!V.some(v=>v.lab===n)).join(", "))}. Keep the game window open and read again, or set it by hand.</p>`:""}`:"")}
  ${any?`<p class="note">Anything that isn't listed here stays as you have it.</p><div class="acts">${GI.done?`<button type="button" data-gi="undo">Undo</button><button type="button" class="pri" data-gi="close">Done</button>`:`<button type="button" class="pri" data-gi="apply"${GI.busy?" disabled":""}>Apply and save</button><button type="button" data-gi="close">Cancel</button>`}</div>`:""}`}
function giPaint(){const b=$("#gImpB");if(!b||!GI)return;const a=document.activeElement;if(a&&a.tagName==="SELECT"&&b.contains(a)&&GI.on){GI.late=1;return}GI.late=0;const y=b.scrollTop,f=a&&b.contains(a)&&a.dataset?[a.dataset.gk,a.dataset.gf]:null;b.innerHTML=giHtml();b.scrollTop=y;if(f&&f[0]){const e=b.querySelector(`[data-gk="${f[0]}"][data-gf="${f[1]}"]`);if(e)e.focus()}}
/* ---- applying */
function giEq(C){const eq=Object.assign({},giGear().eq||{});for(const r of C){if(r.none||r.off)continue;const o=eq[r.slot];eq[r.slot]=o&&o[0]===r.id?[r.id,r.lv,...o.slice(2)]:[r.id,r.lv]}return eq}
async function giSave(gear,skills){if(skills){const d=await api("skills",{skills});ME.skills=d.skills;setSkills(d.skills)}const g=await api("gear",{gear});ME.gear=g.gear;setGear(g.gear);paintSkills();paintLife();const t=document.querySelector('button[data-pt="gear"]');if(giTab("gear")&&t)t.click()}
async function giApply(){const C=giCombat(),R=giCrystals(),V=giLevels().filter(v=>!v.off&&v.n),U=GI.use||{},copy=o=>JSON.parse(JSON.stringify(o)),G=copy(giGear()),life=copy(LIFE);
  G.eq=giEq(C);if(U.c&&R.length){G.crs={};for(const x of R)if(GDB.st.cr[x.id])G.crs[x.n]=x.id}
  for(const sk of Object.keys(GI.life))for(const r of giLife(sk))if(!r.off)lSet(sk,life).eq[r.slot]=[r.id,r.lv];
  const two=ids=>[ids[0]||0,ids[1]||0];for(const r of giStones("combat"))if(!r.off){G.ls=G.ls||{};G.ls[r.art]=two(r.ids)}
  for(const sk of Object.keys(GI.ls||{}))if(sk!=="combat")for(const r of giStones(sk))if(!r.off){const S=lSet(sk,life),n=r.art==="art1"?0:2;S.ls=S.ls&&S.ls.length===4?S.ls:[0,0,0,0];[S.ls[n],S.ls[n+1]]=two(r.ids)}
  if(U.l){const L=R.map(x=>x.id).filter(giIsLife).slice(0,24);for(const sk of U.l==="*"?Object.keys(LSKN):[U.l])lSet(sk,life).cr=[...L]}
  for(const v of V)if(v.pct!=null)life.pct[v.sk]=v.pct;G.life=life;const T=gearCalc(G);Object.assign(G,{ap:Math.round(Math.max(T.ap,T.aap)),dp:Math.round(T.dp),sap:gSap(T),gv:"%%GEARFILE%%"});delete G._u;
  GI.back={gear:copy(MYGEAR||{}),skills:V.length?copy(SKILLS):null};delete GI.back.gear._u;await giSave(G,V.length?Object.assign({},SKILLS,Object.fromEntries(V.map(v=>[v.sk,v.n]))):null)}
async function giStart(){GI.on=true;GI.st="ready";GI.why=GI.err="";giPaint();await Promise.all([loadGear(),loadLife()]);const c=myClsId();const r=await JIS.start({js:"%%SCANFILE%%",lib:JLIB,done:["@gear",...(c===null?[]:["@c"+c])]}).catch(()=>null);if(!r||!r.ok){GI.on=false;GI.why="reader"}giPaint()}
if(JIS)JIS.on(m=>{if(!GI||!GI.on)return;
  if(m.t==="g-combat"){GI.combat=Object.assign({},GI.combat,m.o);GI.st="found"}
  else if(m.t==="g-life"){GI.life[m.sk]=m.L;GI.st="found"}
  else if(m.t==="g-crystals"){GI.cr={o:m.o,name:m.name};GI.use=null;for(const k in GI.ch)if(k[0]==="r")delete GI.ch[k];GI.st="found"}
  else if(m.t==="g-tip"){giTipIn(m);GI.st="found"}
  else if(m.t==="g-stones"){if(m.guess)m.art=giArtOf(m);GI.ls=GI.ls||{};GI.ls[m.on]=Object.assign({},GI.ls[m.on],{[m.art]:m.ids});if(m.set){GI.lset=GI.lset||{};GI.lset[m.on]=m.set}GI.st="found"}
  else if(m.t==="g-levels"){GI.lv=Object.assign({},GI.lv,m.o);GI.st="found"}
  else if(m.t==="error"){GI.st=GIW[m.why]?m.why:"screen"}
  else if(m.t==="stopped"){GI.on=false;GI.why=["window","crash"].includes(m.why)?(m.why==="crash"?"reader":"window"):""}
  else if(GIW[m.t])GI.st=m.t;else return;
  giPaint()});
const giClose=()=>{if(GI&&GI.on&&JIS)JIS.stop();GI=null;$("#gImp").hidden=true};
document.addEventListener("click",async e=>{if(e.target.id==="gImp"&&!(GI&&(GI.combat||GI.cr||GI.lv||Object.keys(GI.life).length)&&!GI.done)){giClose();return}const x=e.target.closest("[data-gi]");if(!x||x.disabled||x.closest("#gPickL"))return;const d=x.dataset.gi;
  if(d==="open"){if(JI&&JI.on)await JIS.stop();GI={life:{},ch:{}};$("#gImp").hidden=false;giStart()}
  else if(!GI)return;
  else if(d==="start")giStart();
  else if(d==="stop"){await JIS.stop();GI.on=false;giPaint()}
  else if(d==="close")giClose();
  else if(d==="apply"){if(GI.busy)return;GI.busy=1;GI.err="";giPaint();if(GI.on){await JIS.stop();GI.on=false}try{await giApply();GI.done=1}catch(err){GI.err="Couldn't save: "+err.message}GI.busy=0;giPaint()}
  else if(d==="undo"&&GI.back){try{await giSave(GI.back.gear,GI.back.skills);giClose()}catch(err){GI.err="Couldn't undo: "+err.message;GI.done=0;giPaint()}}});
document.addEventListener("change",e=>{const t=e.target;if(!GI||!t.closest||!t.closest("#gImp"))return;const {gk,gf,gu}=t.dataset;if(gu)GI.use[gu]=gu==="c"?+t.checked:t.value;else if(gk){const c=GI.ch[gk]=GI.ch[gk]||{};if(gf==="off")c.off=!t.checked;else{c[gf]=+t.value}}t.blur();giPaint()});
document.addEventListener("focusout",()=>{if(GI&&GI.late)setTimeout(giPaint,50)});
addEventListener("keydown",e=>{if(e.key==="Escape"&&GI&&!$("#gImp").hidden){e.preventDefault();e.stopImmediatePropagation();giClose()}},true);
giPut();
