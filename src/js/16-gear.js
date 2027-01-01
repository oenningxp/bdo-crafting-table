/* ================= GDB BOARD (profile → Gear) =================
   Slots hold [game item id, enhancement level]. Level 0 = base, 1–15 = +1…+15, 16–25 = I…X (PRI, DUO, TRI, TET, PEN, HEX, SEP, OCT, NOV, DEC). */
/* gear data: public/gear.json (garmoth.com gear planner data) — item id → [name, slot type, grade, classes, [[ap,dp] per level]] */
let GDB=null,GEARP=null;
const loadGear=()=>GEARP||(GEARP=lazyJson("%%GEARFILE%%").then(d=>{GDB=d;return d}).catch(()=>{GEARP=null;return null}));
const GSLOTS=[["helmet","Helmet",[1]],["armor","Armor",[2]],["gloves","Gloves",[3]],["shoes","Shoes",[4]],["main","Main weapon",[5]],["awak","Awak. weapon",[6]],["sub","Sub-weapon",[7]],
  ["neck","Necklace",[9]],["ear1","Earring",[11]],["ear2","Earring",[11]],["ring1","Ring",[8]],["ring2","Ring",[8]],["belt","Belt",[10]],["art1","Artifact",[17]],["art2","Artifact",[17]],["alch","Alchemy stone",[12]],["book","Tome / insignia",[13]]];
/* adventure logs and quests that add permanent AP/DP  */
const JOURNALS=[["igor2","Igor Bartali's Adventure Log — Book 2",1,1],["igor3","Igor Bartali's Adventure Log — Book 3",0,3],["igor5","Igor Bartali's Adventure Log — Book 5",1,0],["igor6","Igor Bartali's Adventure Log — Book 6",1,0],
  ["igor7","Igor Bartali's Adventure Log — Book 7",0,1],["igor12","Igor Bartali's Adventure Log — Book 12",1,1],["igor14","Igor Bartali's Adventure Log — Book 14",2,0],
  ["barrier","Barrier of Infestation (Elvia Kzarka quest)",1,1],["papu","A Gift for Papu (Kamasylvia quest)",0,1],["mother","Mother's Oracle (O'dyllita quest)",1,0],
  ["taebaek","[LoML] Ruler of Taebaek",1,0],["dokkebi","[LoML] Dokkebi's Gift",0,1],["anniv10","10th Anniversary Event Log",1,1]];
/* Land of the Morning Light server buffs (toggle like Garmoth); stored in JR */
const SBUFF=[["sb-sun","Server buff — All AP +1",1,0],["sb-moon","Server buff — All DP +1",0,1],["sb-earth","Server buff — Item Drop Rate +20%",0,0]];
const GPOS={helmet:[36.4,9.9],armor:[63.4,9.9],ear1:[22.9,19.1],ring1:[76.8,19.1],ear2:[14.6,34],ring2:[85.4,34],art1:[12,48.8],art2:[87.8,48.8],
  shoes:[14.6,63.9],gloves:[85.4,63.9],belt:[22.9,78.6],neck:[76.8,78.6],main:[36.4,88],sub:[63.5,88],awak:[49.8,90.6],alch:[49.8,45.3],book:[11.1,92.5]}; /* same spots as the Garmoth / in-game gear view */
const gIt=id=>GDB&&GDB.it[id];
const isAccLen=n=>n>0&&n<=11; /* accessories go base, I…X; weapons and armor base, +1…+15, I…X */
const lvIdx=(it,lv)=>{const E=it&&it[4];if(!E)return -1;const i=isAccLen(E.length)?(lv>15?lv-15:0):lv;return Math.max(0,Math.min(E.length-1,i))};
/* the names the game uses for I…X */
const PRIS=["PRI","DUO","TRI","TET","PEN","HEX","SEP","OCT","NOV","DEC"];
const ROM=["I","II","III","IV","V","VI","VII","VIII","IX","X"];
const lvTxt=lv=>!lv?"":lv<=15?"+"+lv:ROM[lv-16];
const lvOpts=it=>{const n=it&&it[4]?it[4].length:1;const L=isAccLen(n)?[0,...Array.from({length:n-1},(_,i)=>16+i)]:Array.from({length:n},(_,i)=>i);
  return L.map(v=>[v,v?(v<=15?"+"+v:ROM[v-16]+" ("+PRIS[v-16]+")"):"Base"])};
/*CALC*/
/* shared by combat gear and life gear */
/* the biggest lightstone set the stones complete; a required stone may be listed with alternatives */
function bestCombo(stones,combos){let best=null;for(const c of combos){const pool=[...stones];if(c[1].every(q=>{for(const r of Array.isArray(q)?q:[q]){const j=pool.indexOf(r);if(j>=0){pool.splice(j,1);return true}}return false})&&(!best||best[1].length<c[1].length))best=c}return best}
/* buffs: within each "best of" type (e.g. food) only the highest value of a stat counts; the rest add up */
function addCons(ids,table,add,bestOf){const best={};for(const t of bestOf)best[t]={};
  for(const id of ids||[]){const x=table[id];if(!x)continue;const B=best[x[1]];if(B){for(const k in x[2])if(!(k in B)||x[2][k]>B[k])B[k]=x[2][k]}else for(const k in x[2])add(k,x[2][k])}
  for(const t in best)for(const k in best[t])add(k,best[t][k])}
/* All AP like garmoth.com's "monster AP" view: gear (every stat per level), caphras, item/crystal sets, crystals, lightstones + their
   combo, adventure logs, server buffs, class base stats, level bonuses, AP brackets and the monster-AP bracket (310+). */
const GPROP={dr:["mldr","radr","madr","memdr","ramdr","mamdr"],hdr:["mldr","radr","madr","memdr","ramdr","mamdr"],hmedr:["mldr","memdr"],hradr:["radr","ramdr"],hmadr:["madr","mamdr"],
  mdr:["memdr","ramdr","mamdr"],ap:["totalap"],aap:["totalaap"],hap:["totalap","totalaap"],bap:["totalap"],baap:["totalaap"],
  eaam:["monsterap","kamaap","humanap","demiap","normalap","monsteraap","kamaaap","humanaap","demiaap","normalaap","edaniaap","edaniaaap"],
  beaam:["monsterap","kamaap","humanap","demiap","normalap","edaniaap"],beaaam:["monsteraap","kamaaap","humanaap","demiaap","normalaap","edaniaaap"],
  edtas:["edtkm","edth","edtd","edta","edtae"],edtad:["adventureap","adventureaap"],edtkm:["kamaap","kamaaap"],edth:["humanap","humanaap"],edtd:["demiap","demiaap"],edta:["normalap","normalaap"],edtae:["edaniaap","edaniaaap"],
  mlap:["totalap","totalaap"],rap:["totalap","totalaap"],map:["totalap","totalaap"],
  totalap:["monsterap","adventureap","kamaap","humanap","demiap","normalap","edaniaap"],totalaap:["monsteraap","adventureaap","kamaaap","humanaap","demiaap","normalaap","edaniaaap"]};
/* AP vs each kind of monster (garmoth's mob_type on grind spots; spots without one use plain monster AP) */
const GSPEC=[["monster","Monsters"],["kama","Kamasylvian"],["demi","Demihuman"],["human","Human"],["edania","Edania"],["normal","No species"],["adventure","Adventure"]];
/* garmoth's crystal preset: one slot per gear piece (1–17) plus six Kharazad slots (30–35) */
const CRS=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,30,31,32,33,34,35];
const CRSOCK=["helmet","armor","gloves","shoes","main","awak","sub","art1","art2"]; /* gear that takes its own crystals */
function crLocked(eq){const r=[];let i=35;for(const k of ["ring1","ring2","ear1","ear2","neck","belt"]){const e=eq[k],it=e&&GDB.it[e[0]];if(!it||it[2]!==6){r.push(i);i--}}
  const a=eq.awak&&GDB.it[eq.awak[0]];if(a){const pw=a[0].includes("Pocket Watch");if(!(a[0].includes("Fiery")||pw&&a[2]===5)){if(!(a[0].includes("Storm Devoured")||pw&&a[2]===4))r.push(1);r.push(2)}}else r.push(1,2);return r}
const gTt=e=>e<310?0:(Math.min(e,400)-309)*8+Math.max(0,e-400)*16;
function calcGear(o){const st=GDB&&GDB.st;if(!st)return {ap:0,aap:0,dp:0,gap:0,gaap:0,gdp:0,combo:null};const S={};
  const C=o.cls!=null&&st.cls[o.cls],dmg=C&&C[2];
  const add=(k,v)=>{v=+v;if(!v)return;if((k==="mlap"&&dmg!=="melee")||(k==="rap"&&dmg!=="range")||(k==="map"&&dmg!=="magic"))return;S[k]=(S[k]||0)+v;const c=GPROP[k];if(c)for(const x of c)add(x,v)};
  const AP6=v=>{for(const k of ["ap","aap","apmin","apmax","aapmin","aapmax"])add(k,v)},DPR=v=>{add("dp",v);add("dr",v)};
  const Et=(k,v)=>{add(k,v);if(k==="ap")for(const x of ["aapmax","aap","aapmin","apmax","apmin"])add(x,v)};
  const sets=()=>{const c={};return L=>{for(const [s,n] of L||[]){c[s]=(c[s]||0)+n;const b=st.sets[s]&&st.sets[s][c[s]];if(b)for(const k in b)add(k,b[k])}}};
  const jr=new Set(o.jr||[]),lv=+o.lv||0,eq=o.eq||{},lsx=o.ls||{};
  if(jr.has("sb-sun"))AP6(1);if(jr.has("sb-moon"))DPR(1);
  AP6(1);DPR(1); /* Happy Black Spirit */
  if(C){for(const k in C[0])add(k,C[0][k]);if(lv)for(const k in C[1]){const v=C[1][k][lv-1];if(v)add(k,v)}}
  if(lv>=60)AP6(1);if(lv>=56)DPR(1);if(lv>=70){const t=3*(Math.min(lv,75)-69);add("eaam",t);add("mdr",t)}
  for(const [k,,a,d] of JOURNALS)if(jr.has(k)){if(a)AP6(a);if(d)DPR(d)}
  for(const k in o.gp||{}){const n=+o.gp[k];if(n>0&&st.gp[k])add(k,st.gp[k][Math.min(5,n)-1])}
  for(const [f,x] of st.gf)if((+o.gf||0)>=f)for(const k in x)add(k,x[k]);
  for(const id in o.pas||{}){const P=st.pas[id];if(!P||(P[3]==="succ"&&o.spec!=="succ"))continue;for(const L of P[2].slice(0,+o.pas[id]||0))for(const k in L)add(k,L[k])}
  const gset=sets(),lsAll=[];
  const wAP=(k,v,mn,mx)=>{if(k==="main"){add("ap",v);add("apmin",mn);add("apmax",mx)}else if(k==="awak"){add("aap",v);add("aapmin",mn);add("aapmax",mx)}else{add("ap",v);add("aap",v);add("apmin",mn);add("apmax",mx);add("aapmin",mn);add("aapmax",mx)}};
  for(const [k] of GSLOTS){const e=eq[k],it=e&&GDB.it[e[0]];if(!it)continue;const i=lvIdx(it,e[1]),E=(i>=0&&it[4]&&it[4][i])||{};
    for(const r in E){const v=E[r];if(r==="ap")wAP(k,v,E.apmin!=null?E.apmin:v,E.apmax!=null?E.apmax:v);else if(r!=="apmin"&&r!=="apmax")add(r,v)}
    if(CRSOCK.includes(k))for(const c of (k==="art1"||k==="art2"?lsx[k]:(o.gcr||{})[k])||[]){if(!c)continue;if(k==="art1"||k==="art2")lsAll.push(+c);const x=st.cr[c];if(x){for(const s in x[3])Et(s,x[3][s]);gset(x[4])}}
    const cp=i>=18&&it[5]&&st.cap[i]&&st.cap[i][it[5]],cs=cp&&cp[+e[2]||0];if(cs)for(const r in cs){const v=cs[r];if(r==="ap")wAP(k,v,v,v);else add(r,v)}
    gset(it[6])}
  if(!o.cof)addCons(o.cons,st.cons,add,["food","offensive"]); // cof: buffs switched off on the card (to compare)
  const cset=sets(),lk=crLocked(eq),crs=o.crs||{};for(const n of CRS){const c=crs[n];if(!c||lk.includes(n))continue;const x=st.cr[c];if(!x)continue;for(const s in x[3])Et(s,x[3][s]);cset(x[4])}
  const g=Math.floor(((S.apmin||0)+(S.apmax||0))/2),h=Math.floor(((S.aapmin||0)+(S.aapmax||0))/2),dp=S.dp||0;
  for(const b of st.br.ap){if(g>=b.low&&g<=b.high)add("bap",b.bonus);if(h>=b.low&&h<=b.high)add("baap",b.bonus)}
  for(const b of st.br.dr)if(dp>=b.low&&dp<=b.high){add("dr",b.bonus);break}
  if(h>=310)add("beaaam",gTt(h));if(g>=310)add("beaam",gTt(g));
  const best=bestCombo(lsAll,st.ls);
  if(best)for(const k in best[2])add(k,best[2][k]);
  const sp={};for(const [k] of GSPEC)sp[k]=[Math.floor(S[k+"ap"]||0),Math.floor(S[k+"aap"]||0)];
  return {sp,ap:Math.floor(S.monsterap||0),aap:Math.floor(S.monsteraap||0),dp:Math.floor(Math.min(S.memdr||0,S.ramdr||0,S.mamdr||0)),gap:g,gaap:h,gdp:Math.floor(dp),combo:best&&best[0]}}
/*ENDCALC*/
let JR=[];
let SPEC="awak",EQ={},CRSV={},GCR={},GP={},GF=0,PAS={},CONS=[],COF=false,LSS={art1:[0,0],art2:[0,0]},LVL=0,GVIEW=LS.get("bdoct-gview")||"monster";
const gSap=T=>{const o={};for(const [k] of GSPEC)o[k]=Math.max(...T.sp[k]);return o};
/* the gear being edited, in the shape the server stores; calcGear reads that same shape */
const draftGear=()=>({spec:SPEC,eq:EQ,jr:JR,crs:CRSV,gcr:GCR,gp:GP,gf:GF,pas:PAS,cons:CONS,cof:COF?1:0,ls:LSS,lv:LVL});
const gearCalc=g=>calcGear({spec:g.spec,eq:g.eq||{},jr:g.jr||[],crs:g.crs||{},gcr:g.gcr||{},gp:g.gp||{},gf:g.gf||0,pas:g.pas||{},cons:g.cons||[],cof:g.cof?1:0,ls:g.ls||{},lv:+g.lv||0,cls:myClsId()});
const gearTotals=()=>gearCalc(draftGear());
/* short stat ids (garmoth) → labels for the crystal / lightstone lists */
const STL={asp:"Attack Speed %",csp:"Casting Speed %",abad:"Back Attack Dmg",chrp:"Crit Dmg",asaed:"All Special Attack Dmg",dfm:"Dmg vs monsters",mlap:"Melee AP",rap:"Ranged AP",map:"Magic AP",ap:"AP",aap:"AAP",hap:"All AP",eaam:"Extra AP vs monsters",dp:"DP",dr:"Damage Reduction",hdr:"All DR",mdr:"Monster DR",acc:"Accuracy",ev:"Evasion",hev:"Hidden Evasion",hp:"Max HP",hpr:"HP Recovery",stam:"Max Stamina",wl:"Weight Limit",as:"Attack Speed",cs:"Casting Speed",ms:"Movement Speed",chr:"Critical Hit",chc:"Crit Chance",mpwpsp:"Max MP/WP/SP",edtad:"Extra Dmg to Adventurers",edth:"Extra Dmg to Humans",edtd:"Extra Dmg to Demihumans",edtkm:"Extra Dmg to Kama",edtae:"Extra Dmg to Edania",expcom:"Combat EXP %",expski:"Skill EXP %",kfr:"Knockback Res.",kbr:"Knockdown Res.",gr:"Grapple Res.",ssfr:"Stun Res.",ar:"All Resistance",lk:"Luck",idc:"Item Drop %",explifeall:"Life EXP %"};
const stTxt=o=>Object.entries(o||{}).slice(0,4).map(([k,v])=>`${STL[k]||k} ${v>0?"+":""}${v}`).join(" · ");
/* the profile board: a true circle like the Life gear one, the 15 pieces at the same distance from each other */
const GTALL={helmet:[42.0,9.1],ear1:[27.6,15.7],ear2:[17.0,27.8],art1:[12.1,43.3],shoes:[13.8,59.5],belt:[21.7,73.6],main:[34.4,83.2],armor:[57.8,9.1],ring1:[72.2,15.7],ring2:[82.8,27.8],art2:[87.7,43.3],gloves:[86.0,59.5],neck:[78.1,73.6],sub:[65.4,83.2],awak:[49.9,86.6],alch:[49.9,47.4],book:[11.0,90.7]};
function paintBoard(){const b=$("#gBoard");if(!b)return;
  const c=(ME&&ME.cls)||"",T=gearTotals(),has=Object.keys(EQ).length>0;
  const hd=$("#gHead");if(hd)hd.innerHTML=`<span class="ghcls">${c?`<img src="/classes/${clsSlug(c)}.webp" alt="" data-oe="rm">`:"👤"}</span><b>${esc((ME&&ME.nick)||"")}</b><span class="gsb">${SBUFF.map(([k,n])=>`<button type="button" data-sb="${k}" class="${JR.includes(k)?"on":""}" aria-label="${esc(n)}" data-tip="${esc(n)} — ${JR.includes(k)?"on":"off"}"><img src="/buffs/${k.slice(3)}.png" alt=""></button>`).join("")}${CONS.length?`<button type="button" data-cof="1" class="${COF?"":"on"}" aria-label="Buffs and food" data-tip="Your buffs &amp; food (${CONS.length}) — ${COF?"off: tap to count them again":"on: tap to see your totals without them"}"><img src="icons/${CONS[0]}.webp" alt="" data-oe="rm"></button>`:""}</span>`;
  b.innerHTML=`<div class="gring"></div>`+GSLOTS.map(([k,lab])=>{const e=EQ[k],it=e&&gIt(e[0]),ps=GTALL[k];
    return `<button class="gslot${k==="alch"?" galch":""}${it?" on g"+(it[2]||0):""}" style="left:${ps[0]}%;top:${ps[1]}%" data-gs="${k}" title="${esc(it?it[0]+(e[1]?" "+lvTxt(e[1]):""):lab)}">${it?`<img src="icons/${e[0]}.webp" alt="" data-oe="rm">`:`<small>${esc(lab)}</small>`}${it&&e[1]?`<b>${lvTxt(e[1])}</b>`:""}</button>`}).join("");
  const sv=(T.sp&&T.sp[GVIEW])||[T.ap,T.aap];const st=$("#gStats");if(st)st.innerHTML=has||JR.length||LVL?`<div><small>AP</small><b>${sv[0]}</b></div><div><small>AAP</small><b>${sv[1]}</b></div><div><small>DP</small><b>${Math.round(T.dp)}</b></div>`:`<div style="grid-column:1/-1"><small>Pick your gear to see AP, AAP and DP</small></div>`;
  const sub=$("#gSub");if(sub)sub.innerHTML=!GDB?"":myClsId()===null?"Pick your main class in Life skills — class base stats count toward All AP.":!LVL?"Set your character level below — it adds class AP and level bonuses.":`Gear AP ${T.gap} · AAP ${T.gaap} · DP ${T.gdp}${T.combo?` · Lightstone set: <b>${esc(T.combo)}</b>`:""}`;
  const lv=$("#gLv");if(lv&&document.activeElement!==lv)lv.value=LVL||"";
  const gv=$("#gView");if(gv){gv.innerHTML=GSPEC.map(([k,n])=>`<option value="${k}">AP vs ${n}${T.sp?` — ${Math.max(...T.sp[k])}`:""}</option>`).join("");gv.value=GVIEW}
  const jn=JOURNALS.filter(([k])=>JR.includes(k)).length,lsn=[...LSS.art1,...LSS.art2].filter(Boolean),ic=id=>`<img src="icons/${id}.webp" alt="" data-oe="rm">`;
  const crn=Object.values(CRSV).filter(Boolean),pasn=Object.entries(PAS).filter(([id,v])=>v>0&&(SPEC==="succ"||((GDB&&GDB.st.pas[id])||[])[3]!=="succ")).length,gpn=Object.values(GP).filter(v=>v>0).length;
  const xs=$("#gXs");if(xs)xs.innerHTML=`<button class="gx" data-gx="jr"><span class="gxi"><img src="icons/12801.webp" alt="" data-oe="rm"></span><span>Adventure logs &amp; quests<small>${jn}/${JOURNALS.length} done</small></span></button><button class="gx" data-gx="cr"><span class="gxi">${crn.slice(0,4).map(ic).join("")||DIM(15851)}</span><span>Crystals<small>${crn.length}/23 slotted</small></span></button><button class="gx" data-gx="ls"><span class="gxi">${lsn.map(ic).join("")||DIM(766001)}</span><span>Lightstones<small>${lsn.length}/4${T.combo?" · "+esc(T.combo):""}</small></span></button><button class="gx" data-gx="pas"><span class="gxi">${ME&&ME.cls?`<img src="/classes/${clsSlug(ME.cls)}.webp" alt="" data-oe="rm">`:ic(1155)}</span><span>Class passives<small>${SPEC==="succ"?"Succession":"Awakening"} · ${pasn} learned</small></span></button><button class="gx" data-gx="guild"><span class="gxi">${ic(9901)}</span><span>Guild<small>${gpn}/5 passives${GF>=900000?" · 900K fame":""}</small></span></button>${gRfSlots().length?`<button class="gx" data-gx="rf"><span class="gxi">${gRfSlots().flatMap(k=>(GCR[k]||[]).filter(Boolean)).slice(0,4).map(ic).join("")||DIM(4906)}</span><span>Reforge stones<small>${gRfSlots().reduce((n,k)=>n+(GCR[k]||[]).filter(Boolean).length,0)}/${gRfSlots().reduce((n,k)=>n+gIt(EQ[k][0])[7],0)} slotted</small></span></button>`:""}<button class="gx" data-gx="cons"><span class="gxi">${CONS.slice(0,4).map(ic).join("")||DIM(9359)}</span><span>Buffs &amp; food<small>${CONS.length} ${COF?"set · switched off":"active"}</small></span></button>`}
let gCur=null;
function fillLv(){const e=EQ[gCur],it=e&&gIt(e[0]);$("#gPickLv").innerHTML=lvOpts(it).map(([v,t])=>`<option value="${v}">${t}</option>`).join("");$("#gPickLv").value=String(e?e[1]:0);$("#gPickLv").disabled=!it||!it[4]||it[4].length<2;const g=$("#gPickLs");g.innerHTML=gCur.slice(0,3)==="art"?lsGo():"";fillCap();fillSock()}
function fillSock(){const e=EQ[gCur],it=e&&gIt(e[0]),n=it&&CRSOCK.includes(gCur)&&gCur.slice(0,3)!=="art"&&/Sovereign/.test(it[0])?(it[7]||0):0,b=$("#gPickSock");b.hidden=!n;if(!n){delete GCR[gCur];return}
  const a=GCR[gCur]||[];b.innerHTML=`<small class="note">Reforge stones:</small>`+Array.from({length:n},(_,i)=>{const id=a[i],c=id&&GDB.st.cr[id];return `<button data-sock="${i}" title="${c?esc(c[0]):"Empty socket"}">${id?crIcon(id):"＋"}</button>`}).join("")}
function fillCap(){const e=EQ[gCur],it=e&&gIt(e[0]),i=it?lvIdx(it,e[1]):-1,ok=!!(it&&it[5]&&i>=18&&GDB.st.cap[i]&&GDB.st.cap[i][it[5]]);$("#gPickCapL").hidden=!ok;
  if(!ok){if(e&&e[2])e.length=2;return}const n=GDB.st.cap[i][it[5]].length;$("#gPickCap").innerHTML=Array.from({length:n},(_,v)=>`<option value="${v}">${v?"Lv "+v:"None"}</option>`).join("");$("#gPickCap").value=String(Math.min(n-1,+e[2]||0))}
async function openPick(sl){gCur=sl;const def=GSLOTS.find(x=>x[0]===sl);$("#gPickT").textContent=def[1];$("#gPickQ").value="";$("#gPick").hidden=false;$("#gPickL").innerHTML=`<p class="note">Loading…</p>`;
  await loadGear();fillLv();listPick();setTimeout(()=>$("#gPickQ").focus(),30)}
const myClsId=()=>{const c=(ME&&ME.cls)||"";if(!c||!GDB)return null;const e=Object.entries(GDB.cls).find(([,n])=>n.toLowerCase()===c.toLowerCase());return e?+e[0]:null};
function listPick(){if(!GDB){$("#gPickL").innerHTML=`<p class="note">Couldn't load the gear list. Try again.</p>`;return}
  const def=GSLOTS.find(x=>x[0]===gCur),q=norm($("#gPickQ").value||""),cur=(EQ[gCur]||[])[0],ci=myClsId(),wep=["main","awak","sub"].includes(gCur),own=wep||gCur==="book";
  const top=it=>{const E=it[4],m=E&&E[E.length-1];return m?(m.ap||0)+(m.eaam||0)+(m.dp||0):0};
  const L=Object.entries(GDB.it).filter(([id,it])=>def[2].includes(it[1])&&(!q||norm(it[0]).includes(q))&&(!own||ci===null||!it[3]||it[3].includes(ci))).sort((a,b)=>top(b[1])-top(a[1])||(b[1][2]||0)-(a[1][2]||0)||a[1][0].localeCompare(b[1][0])).slice(0,150);
  $("#gPickL").innerHTML=(wep&&ci!==null?`<p class="note">Showing ${esc(GDB.cls[ci])} weapons — change your main class in Life skills.</p>`:wep?`<p class="note">Pick your main class in Life skills to see only your weapons.</p>`:"")+(L.length?L.map(([id,it])=>{const E=it[4],m=E?E[E.length-1]:null,ma=m&&Math.round(m.ap||0),md=m&&Math.round(m.dp||0);return `<button class="gpi g${it[2]||0}${+id===cur?" on":""}" data-gi="${id}"><img src="icons/${id}.webp" alt="" data-oe="hide"><span>${esc(it[0])}</span>${m&&(ma||md)?`<small class="note">max ${ma?ma+" AP":""}${ma&&md?" · ":""}${md?md+" DP":""}</small>`:""}</button>`}).join(""):`<p class="note">Nothing found.</p>`)}
$("#gBoard").addEventListener("click",e=>{const b=e.target.closest("[data-gs]");if(b)openPick(b.dataset.gs)});
$("#gPickQ").addEventListener("input",listPick);
$("#gPickLs").addEventListener("click",e=>{if(e.target.closest("[data-lsgo]")){gLsSlot=[gCur,0];$("#gPick").hidden=true;openSet("ls")}});
$("#gPickX").addEventListener("click",()=>$("#gPick").hidden=true);
$("#gPick").addEventListener("click",e=>{if(e.target.id==="gPick")$("#gPick").hidden=true});
$("#gPickL").addEventListener("click",e=>{const b=e.target.closest("[data-gi]");if(!b)return;const it=gIt(b.dataset.gi),keep=+$("#gPickLv").value||0,o=lvOpts(it).map(x=>x[0]);EQ[gCur]=[+b.dataset.gi,o.includes(keep)?keep:o[o.length-1]];fillLv();listPick();paintBoard();$("#gEqMsg").textContent="Pick the enhancement level above, then close. Not saved yet."});
$("#gPickCap").addEventListener("change",()=>{if(EQ[gCur]){EQ[gCur][2]=+$("#gPickCap").value||0;paintBoard();$("#gEqMsg").textContent="Not saved yet."}});
$("#gPickLv").addEventListener("change",()=>{if(EQ[gCur]){EQ[gCur][1]=+$("#gPickLv").value||0;fillCap();paintBoard();$("#gEqMsg").textContent="Not saved yet."}});
$("#gPickSock").addEventListener("click",e=>{const b=e.target.closest("[data-sock]");if(b){gSock=[gCur,+b.dataset.sock];openSet("sock")}});
$("#gPickClr").addEventListener("click",()=>{delete EQ[gCur];delete GCR[gCur];$("#gPick").hidden=true;paintBoard();$("#gEqMsg").textContent="Not saved yet."});
/* after a tap, show the switch's label for a moment (phones have no hover) */
const tipAfter=sel=>{const b=$("#gHead "+sel);if(!b)return;b.classList.add("tipon");setTimeout(()=>b.classList.remove("tipon"),1800)};
$("#gHead").addEventListener("click",e=>{if(e.target.closest("[data-cof]")){COF=!COF;paintBoard();$("#gEqMsg").textContent="Not saved yet.";tipAfter("[data-cof]");return}const x=e.target.closest("[data-sb]");if(!x)return;const k=x.dataset.sb;JR=JR.includes(k)?JR.filter(j=>j!==k):[...JR,k];paintBoard();$("#gEqMsg").textContent="Not saved yet.";tipAfter(`[data-sb="${k}"]`)});
$("#gView").addEventListener("change",()=>{GVIEW=$("#gView").value;LS.set("bdoct-gview",GVIEW);paintBoard()});
$("#gLv").addEventListener("input",()=>{const v=Math.round(+$("#gLv").value||0);LVL=v>=1&&v<=80?v:0;paintBoard();$("#gEqMsg").textContent="Not saved yet."});
let gSetK=null,gLsSlot=["art1",0],gCrSlot=1,gSock=null,gSockBack=null;
const crIcon=id=>`<img src="icons/${id}.webp" alt="" data-oe="hide">`;
const GPN={hap:"All AP",dr:"All Damage Reduction",hp:"Max HP",hev:"Evasion",acc:"Accuracy"};
const gRfSlots=()=>["main","awak","sub","helmet","armor","gloves","shoes"].filter(k=>{const it=EQ[k]&&gIt(EQ[k][0]);return it&&/Sovereign/.test(it[0])&&it[7]>0});
const SETT={rf:"Reforge stones",jr:"Adventure logs & quests",cr:"Crystals",ls:"Lightstones",pas:"Class passives",guild:"Guild",cons:"Buffs & food",sock:"Reforge stones"};
/* which crystals a slot / list takes (same rules as garmoth's crystal preset) */
function crFit(c){if(gSetK==="ls")return c[1]===1;if(c[1])return false;const g=c[6];if(gSetK==="sock")return g==="sovereign";if(["none","aos","sovereign"].includes(g))return false;
  if(gCrSlot===15)return g==="ancient-spirit";if(gCrSlot>=30)return g==="kharazad";return g!=="ancient-spirit"&&g!=="kharazad"}
function gSetList(){const st=GDB.st,q=norm(($("#gSetQ")||{}).value||"");
  if(gSetK==="cons"){const L=Object.entries(st.cons).filter(([id,c])=>!q||norm(c[0]).includes(q)||norm(stTxt(c[3])).includes(q)).sort((a,b)=>(CONS.includes(+b[0])-CONS.includes(+a[0]))||a[1][0].localeCompare(b[1][0])).slice(0,150);
    return L.map(([id,c])=>`<button class="gpi${CONS.includes(+id)?" on":""}" data-ci="${id}">${crIcon(id)}<span>${esc(c[0])}</span><small class="note">${CONS.includes(+id)?"✓ ":""}${esc(stTxt(c[3]))}</small></button>`).join("")||`<p class="note">Nothing found.</p>`}
  const L=Object.entries(st.cr).filter(([id,c])=>crFit(c)&&(!q||norm(c[0]).includes(q)||norm(stTxt(c[5])).includes(q))).sort((a,b)=>(b[1][2]-a[1][2])||a[1][0].localeCompare(b[1][0])).slice(0,150);
  return L.map(([id,c])=>`<button class="gpi g${Math.max(0,c[2]-1)}" data-ci="${id}">${crIcon(id)}<span>${esc(c[0])}</span><small class="note">${esc(stTxt(c[5]))}</small></button>`).join("")||`<p class="note">Nothing found.</p>`}
function paintSet(){const B=$("#gSetB"),st=GDB&&GDB.st;if(!B)return;if(!st){B.innerHTML=`<p class="note">Loading…</p>`;return}const q=($("#gSetQ")||{}).value||"";
  const search=ph=>`<input id="gSetQ" placeholder="${ph}" autocomplete="off" value="${esc(q)}"><div class="gpl" id="gSetL">${gSetList()}</div>`;
  if(gSetK==="jr"){B.innerHTML=`<p class="note">Adventure logs and quests that add permanent AP / DP.</p><div class="gjr">${JOURNALS.map(([k,n,a,d])=>`<label class="chk"><input type="checkbox" data-jr="${k}"${JR.includes(k)?" checked":""}> ${esc(n)} <small class="note">${[a?"+"+a+" AP":"",d?"+"+d+" DP":""].filter(Boolean).join(" ")}</small></label>`).join("")}</div><div class="acts"><button data-jrall="1">Tick all</button><button data-jrall="0">Clear</button></div>`;return}
  if(gSetK==="pas"){const ci=myClsId();if(ci===null){B.innerHTML=`<p class="note">Pick your main class in Life skills first.</p>`;return}const L=Object.entries(st.pas).filter(([id,P])=>P[1].includes(ci));
    B.innerHTML=`<div class="acts gspec"><button data-spec="awak" class="${SPEC!=="succ"?"pri":""}">Awakening</button><button data-spec="succ" class="${SPEC==="succ"?"pri":""}">Succession</button></div><p class="note">Passive skills of your class that add AP, DP or extra AP against monsters. Set how many levels you've learned.${SPEC!=="succ"?" Prime (Succession) passives don't count on Awakening.":""}</p><div class="gjr">${L.filter(([id,P])=>SPEC==="succ"||P[3]!=="succ").map(([id,P])=>`<label class="chk gpas">${esc(P[0])} <select data-pas="${id}">${Array.from({length:P[2].length+1},(_,v)=>`<option value="${v}"${(+PAS[id]||0)===v?" selected":""}>${v}/${P[2].length}</option>`).join("")}</select> <small class="note">${esc(stTxt(P[2].reduce((o,x)=>{for(const k in x)o[k]=(o[k]||0)+x[k];return o},{})))} at max</small></label>`).join("")||`<span class="note">None for this class.</span>`}</div><div class="acts"><button data-pasall="1">Max all</button><button data-pasall="0">Clear</button></div>`;return}
  if(gSetK==="guild"){B.innerHTML=`<p class="note">Your guild's passive skills (0–5 ranks each) and guild fame.</p><div class="gjr">${Object.keys(st.gp).map(k=>`<label class="chk gpas">${esc(GPN[k]||k)} <select data-gp="${k}">${[0,1,2,3,4,5].map(v=>`<option value="${v}"${(+GP[k]||0)===v?" selected":""}>${v}/5${v?` (+${st.gp[k][v-1]})`:""}</option>`).join("")}</select></label>`).join("")}${st.gf.map(([f,x])=>`<label class="chk"><input type="checkbox" data-gf="${f}"${GF>=f?" checked":""}> Guild fame ${f/1000}K or more <small class="note">${esc(stTxt(x))}</small></label>`).join("")}</div><div class="acts"><button data-gpall="1">Max all</button><button data-gpall="0">Clear</button></div>`;return}
  if(gSetK==="cons"){B.innerHTML=`<p class="note">Food, draughts, perfumes, villa and other buffs you keep up while grinding. Tap to turn on or off (food and offensive elixirs don't stack with their own kind — the best one counts).</p><div class="gsel">${CONS.map(id=>{const c=st.cons[id];return `<button data-ci="${id}" title="Remove">${crIcon(id)}${esc(c?c[0]:id)} ✕</button>`}).join("")||`<span class="note">No buffs yet.</span>`}</div>${search("Search buffs or stats…")}`;return}
  if(gSetK==="rf"){const L=gRfSlots();B.innerHTML=`<p class="note">Reforge stones in your Sovereign gear. Tap a socket to choose a stone.</p>${L.map(k=>{const it=gIt(EQ[k][0]),a=GCR[k]||[];return `<div class="grf"><div>${crIcon(EQ[k][0])}<b>${esc(it[0])}</b></div><div class="gsel">${Array.from({length:it[7]},(_,i)=>{const id=a[i],c=id&&st.cr[id];return `<button data-rfs="${k}:${i}" title="${c?esc(c[0]):"Empty socket"}">${id?crIcon(id)+esc(c[0].replace(/^Reforge Stone - /,"")):"＋ empty"}</button>`}).join("")}</div></div>`}).join("")||`<span class="note">Equip a Sovereign weapon first.</span>`}<div class="acts"><button data-rfcopy="1">Copy the first weapon's stones to the others</button></div>`;return}
  if(gSetK==="sock"){const it=gSock&&EQ[gSock[0]]&&gIt(EQ[gSock[0]][0]);B.innerHTML=`<p class="note">${it?esc(it[0]):""} — socket ${gSock?gSock[1]+1:""}.</p><div class="acts"><button data-sockclr="1">Empty socket</button></div>${search("Search reforge stones…")}`;return}
  if(gSetK==="cr"){const lk=crLocked(EQ);B.innerHTML=`<p class="note">Your crystal preset: 17 slots plus 6 Kharazad slots. Tap a slot, then a crystal. Grey slots are locked by your gear (Kharazad slots need Kharazad accessories; slots 1–2 need a Fiery / Storm Devoured awakening).</p>${giBtn()}<div class="gcrs">${CRS.map(n=>{const id=CRSV[n],c=id&&st.cr[id],L=lk.includes(n);return `<button class="${n===gCrSlot?"on":""}${L?" lock":""}" data-crs="${n}" title="${c?esc(c[0]):n>=30?"Kharazad slot":n===15?"Ancient Spirit slot":"Slot "+n}">${id?crIcon(id):`<small>${n>=30?"K":n}</small>`}${id?`<i data-crsx="${n}">✕</i>`:""}</button>`}).join("")}</div><div class="note">${(()=>{const id=CRSV[gCrSlot],c=id&&st.cr[id];return `Slot ${gCrSlot>=30?"K"+(gCrSlot-29):gCrSlot}: ${c?`<b>${esc(c[0])}</b> — ${esc(stTxt(c[5]))}`:"empty"}`})()}</div>${search("Search crystals or stats…")}`;return}
  const T=gearTotals(),art=k=>EQ[k]&&gIt(EQ[k][0]);B.innerHTML=`<p class="note">Two lightstones per artifact. Pick a whole set, or tap a slot and then a lightstone.${!art("art1")||!art("art2")?" Equip both artifacts on the board — lightstones only count in an artifact.":""}</p>${lsPick(0)}<div class="glsl">${["art1","art2"].flatMap(k=>[0,1].map(n=>{const id=LSS[k][n],c=id&&st.cr[id],on=gLsSlot[0]===k&&gLsSlot[1]===n;return `<button class="${on?"on":""}" data-lss="${k}:${n}">${id?crIcon(id):"✨"}<span>${c?esc(c[0]):`Artifact ${k.slice(3)} · slot ${n+1}`}</span>${id?`<small data-lsx="${k}:${n}" title="Remove">✕</small>`:""}</button>`})).join("")}</div>${T.combo?`<div class="gcombo">Set active: <b>${esc(T.combo)}</b> — ${esc(stTxt((st.ls.find(x=>x[0]===T.combo)||[])[3]))}</div>`:`<div class="note">No lightstone set active.</div>`}${search("Search lightstones or stats…")}`}
async function openSet(k){gSetK=k;$("#gSetT").textContent=SETT[k]||k;const Q=$("#gSetQ");if(Q)Q.value="";$("#gSet").hidden=false;paintSet();await loadGear();paintSet()}
const gDirty=()=>{paintBoard();paintSet();$("#gEqMsg").textContent="Not saved yet."};
$("#gXs").addEventListener("click",e=>{const b=e.target.closest("[data-gx]");if(b)openSet(b.dataset.gx)});
/* the picker dialog is shared: life-gear keys are listed here (combat gear uses the others) */
const LIFE_DLG=new Set(["lpick","lcr","lls","lcons","lgb","lsum"]),isLifeDlg=()=>LIFE_DLG.has(gSetK);
$("#gSetX").addEventListener("click",()=>{if(isLifeDlg()){$("#gSet").hidden=true;return}$("#gSet").hidden=true;if(gSetK==="sock"&&!$("#gPick").hidden)fillSock()});
$("#gSet").addEventListener("click",e=>{if(e.target.id==="gSet"){$("#gSet").hidden=true;return}if(isLifeDlg()){lifeSetClick(e);return}const st=GDB&&GDB.st;
  const all=e.target.closest("[data-jrall]");if(all){JR=JR.filter(k=>!JOURNALS.some(j=>j[0]===k));if(all.dataset.jrall==="1")JR.push(...JOURNALS.map(j=>j[0]));gDirty();return}
  const pa=e.target.closest("[data-pasall]");if(pa){const ci=myClsId();PAS={};if(pa.dataset.pasall==="1")for(const [id,P] of Object.entries(st.pas))if(P[1].includes(ci)&&(SPEC==="succ"||P[3]!=="succ"))PAS[id]=P[2].length;gDirty();return}
  const spb=e.target.closest("[data-spec]");if(spb){SPEC=spb.dataset.spec;if(SPEC!=="succ")for(const id in PAS)if((st.pas[id]||[])[3]==="succ")delete PAS[id];gDirty();return}
  const ga=e.target.closest("[data-gpall]");if(ga){GP={};if(ga.dataset.gpall==="1")for(const k in st.gp)GP[k]=5;gDirty();return}
  const sx=e.target.closest("[data-sockclr]");if(sx&&gSock){const a=GCR[gSock[0]]||[];a[gSock[1]]=0;GCR[gSock[0]]=a;if(!$("#gPick").hidden)fillSock();if(gSockBack){gSockBack=null;openSet("rf")}else{gDirty();$("#gSet").hidden=true}return}
  const rs=e.target.closest("[data-rfs]");if(rs){const [k,i]=rs.dataset.rfs.split(":");gSock=[k,+i];gSockBack="rf";openSet("sock");return}
  const rc=e.target.closest("[data-rfcopy]");if(rc){const L=gRfSlots(),a=GCR[L[0]]||[];for(const k of L.slice(1))GCR[k]=a.slice(0,gIt(EQ[k][0])[7]);gDirty();return}
  const cx=e.target.closest("[data-crsx]");if(cx){delete CRSV[+cx.dataset.crsx];gDirty();return}
  const cs=e.target.closest("[data-crs]");if(cs){gCrSlot=+cs.dataset.crs;paintSet();return}
  const lx=e.target.closest("[data-lsx]");if(lx){const [k,n]=lx.dataset.lsx.split(":");LSS[k][+n]=0;gDirty();return}
  const sl=e.target.closest("[data-lss]");if(sl){const [k,n]=sl.dataset.lss.split(":");gLsSlot=[k,+n];paintSet();return}
  const c=e.target.closest("[data-ci]");if(!c)return;const id=+c.dataset.ci;
  if(gSetK==="cons"){CONS=CONS.includes(id)?CONS.filter(x=>x!==id):[...CONS,id];gDirty();return}
  if(gSetK==="sock"&&gSock){const a=GCR[gSock[0]]||[];a[gSock[1]]=id;GCR[gSock[0]]=a;if(!$("#gPick").hidden)fillSock();paintBoard();$("#gEqMsg").textContent="Not saved yet.";if(gSockBack){const n=gIt(EQ[gSock[0]][0])[7];let nx=-1;for(let j=gSock[1]+1;j<n;j++)if(!a[j]){nx=j;break}gSockBack=null;if(nx>=0){gSock=[gSock[0],nx];gSockBack="rf";openSet("sock")}else openSet("rf")}else $("#gSet").hidden=true;return}
  if(gSetK==="cr"){CRSV[gCrSlot]=id;const i=CRS.indexOf(gCrSlot),lk=crLocked(EQ),nx=CRS.slice(i+1).find(n=>!CRSV[n]&&!lk.includes(n));if(nx)gCrSlot=nx;gDirty();return}
  LSS[gLsSlot[0]][gLsSlot[1]]=id;const order=[["art1",0],["art1",1],["art2",0],["art2",1]],i=order.findIndex(([k,n])=>k===gLsSlot[0]&&n===gLsSlot[1]),nx=order.slice(i+1).find(([k,n])=>!LSS[k][n]);if(nx)gLsSlot=nx;gDirty()});
$("#gSet").addEventListener("change",e=>{const lg=e.target.closest("[data-lgb]");if(lg){lSet().gb=lSet().gb.filter(k=>k!==lg.dataset.lgb);if(lg.checked)lSet().gb.push(lg.dataset.lgb);lDirty();return}const x=e.target.closest("[data-jr]");if(x){JR=JR.filter(k=>k!==x.dataset.jr);if(x.checked)JR.push(x.dataset.jr);gDirty();return}
  const p=e.target.closest("[data-pas]");if(p){PAS[p.dataset.pas]=+p.value;if(!PAS[p.dataset.pas])delete PAS[p.dataset.pas];gDirty();return}
  const g=e.target.closest("[data-gp]");if(g){GP[g.dataset.gp]=+g.value;if(!GP[g.dataset.gp])delete GP[g.dataset.gp];gDirty();return}
  const f=e.target.closest("[data-gf]");if(f){GF=f.checked?+f.dataset.gf:0;gDirty()}});
$("#gSet").addEventListener("input",e=>{if(e.target.id!=="gSetQ")return;if(isLifeDlg()){if(LDB)$("#gSetL").innerHTML=lifeList();return}if(GDB)$("#gSetL").innerHTML=gSetList()});
$("#gEqSave").addEventListener("click",async()=>{const m=$("#gEqMsg");try{await loadGear();const D=draftGear(),T=gearCalc(D);const d=await api("gear",{gear:Object.assign({},MYGEAR,D,{ap:Math.round(Math.max(T.ap,T.aap)),dp:Math.round(T.dp),sap:gSap(T),gv:"%%GEARFILE%%"})});ME.gear=d.gear;MYGEAR=Object.assign({ap:0,dp:0},d.gear,{_u:ME.key});try{lsPut("bdoct-gear",MYGEAR)}catch(e){}m.textContent="Saved.";(listDirty(),render())}catch(e){m.textContent=e.message}});
document.querySelectorAll("button[data-pt]").forEach(b=>b.addEventListener("click",()=>{const t=b.dataset.pt;document.querySelectorAll("button[data-pt]").forEach(x=>x.classList.toggle("on",x.dataset.pt===t));document.querySelectorAll("section.ptab").forEach(x=>x.hidden=x.dataset.pt!==t);if(t==="lgear")paintLife();if(t==="gear"){EQ=JSON.parse(JSON.stringify((MYGEAR&&MYGEAR.eq)||{}));JR=[...((MYGEAR&&MYGEAR.jr)||[])];const MG=MYGEAR||{};SPEC=MG.spec==="succ"?"succ":"awak";CRSV=Object.assign({},MG.crs||{});GCR=JSON.parse(JSON.stringify(MG.gcr||{}));GP=Object.assign({},MG.gp||{});GF=+MG.gf||0;PAS=Object.assign({},MG.pas||{});CONS=[...(MG.cons||[])];COF=!!MG.cof;LSS=JSON.parse(JSON.stringify((MYGEAR&&MYGEAR.ls)||{art1:[0,0],art2:[0,0]}));LSS.art1=LSS.art1||[0,0];LSS.art2=LSS.art2||[0,0];LVL=+(MYGEAR&&MYGEAR.lv)||0;$("#gEqMsg").textContent="";paintBoard();loadGear().then(paintBoard)}}));
function labelTables(root){for(const t of (root||document).querySelectorAll("table.gtab")){const h=[...t.querySelectorAll("thead th")].map(x=>x.textContent.trim());for(const tr of t.querySelectorAll("tbody tr"))[...tr.children].forEach((td,i)=>{if(h[i]&&!td.dataset.l)td.dataset.l=h[i]})}}
new MutationObserver(()=>labelTables($("#view"))).observe(document.getElementById("view")||document.body,{childList:true,subtree:true});
/* route(): a navigation (counts a page view); render(): redraw what is on screen */
function route(){trackHit();render();paintAds()}
const setTabVar=t=>{tab=t;LS.set("bdoct-tab",t);heroFor(t)};
/* pages that aren't items: [test, renderer, scroll to top] */
const PAGES=[[id=>id==="suggest",()=>{history.replaceState(null,"","#");setTimeout(()=>$("#sugBtn").click(),0);renderItem("")}],[id=>id==="stats",()=>renderStats()],[id=>id==="download",()=>renderDownload(),1],[id=>id==="privacy",()=>renderPrivacy(),1],
  [id=>id==="donate"||id==="donate-thanks",id=>renderDonate(id==="donate-thanks"),1],
  [id=>/^boss-/.test(id)&&BBY[id.slice(5)],id=>{setTabVar("Boss Timer");renderBosses(id.slice(5))}],
  [id=>/^cat\//.test(id),id=>{const [,t,g]=id.split("/").map(x=>{try{return decodeURIComponent(x)}catch{return x}});if(TABS.includes(t))setTabVar(t);renderCat(tab,g||"")},1],
  [id=>/^codex(\/|$)/.test(id),id=>{setTabVar(TCX);renderCodex(id)}],
  [id=>/^tab\//.test(id),id=>{const t=decodeURIComponent(id.slice(4));history.replaceState(null,"","#");if(TABS.includes(t))setTabVar(t);renderItem("")},1],
  [id=>/^(lightstones|stones|fitness|workshop|carrack|skills|journals|afk|list|share)(\/|$)/.test(id),id=>{const a=id.split("/")[0],b=id.slice(a.length+1);setTabVar({lightstones:LST,stones:STN,fitness:FTT,workshop:RWK,carrack:KRT,skills:SKL,journals:JNL,afk:AFT,list:SLT,share:SLT}[a]);renderLib(b?decodeURIComponent(b):"")}],
  [id=>/^cpn-./.test(id),id=>{setTabVar(CPN);renderCoupons(id.slice(4))}],
  [id=>/^(ev|pn)-(o-)?\d/.test(id),id=>{setTabVar(PEV);renderPev(id)}],
  [id=>/^grindr\//.test(id),id=>{setTabVar("Grind");renderGrindRegion(id.slice(7))},1],
  [id=>/^grind-\d+$/.test(id),id=>{setTabVar("Grind");renderGrind(+id.slice(6))}]];
function render(){setTimeout(()=>mktLive(),60);{const m=/^#i-(\d+)$/.exec(location.hash),k=m&&GID2[m[1]];if(k&&DB[k])history.replaceState(null,"","#"+k)} /* #i-<game id>: the guides link items by their id */
  const id=location.hash.slice(1),pg=PAGES.find(x=>x[0](id));
  if(pg)pg[1](id);
  else{if(DB[id]&&!inTab(id,tab)&&!$("#q").value){const t=TABS.find(t=>inTab(id,t));if(t)setTabVar(t)}renderItem(id)}
  renderTabs();renderList();$("#aside").classList.remove("show");if(pg&&pg[2])scrollTo(0,0)}
/* the user picks a tab (top tabs or the phone menu) */
function setTab(t){setTabVar(t);$("#q").value="";renderTabs();renderList();if(!inTab(location.hash.slice(1),tab))renderItem(null)}
/* a tab clicked by the user always opens that tab's page (the item that was open stays in the history for Back).
   Clearing the address also means a reload shows this tab, not the item seen before. */
function openTab(t){setTab(t);if(location.hash.length>1)location.hash="";else renderItem(null);scrollTo(0,0)}

/* ---- "How to find": rank worker nodes for an item ----
   cost to unlock = the node's CP + its connection node's CP; workers walk from the nearest town,
   so a closer town is faster. Score = CP + 1 per km. Lower is better. */
const isTown=n=>n.kind===1||n.kind===2;
function nearestTown(n){let best=null,bd=1e18;for(const t of Object.values(NODES)){if(!isTown(t))continue;const d=Math.hypot(t.x-n.x,t.z-n.z);if(d<bd){bd=d;best=t}}return best?{t:best,km:bd/100000}:null}
function rankNodes(keys){return keys.map(k=>NODES[k]).filter(Boolean).map(n=>{const par=(n.l||[]).map(k=>NODES[k]).find(q=>q&&q.main&&q!==n);
  const cp=(n.cp||0)+(par&&!n.main?par.cp||0:0),town=nearestTown(n),others=(NODE_ITEMS[n.k]||[]).length-1;
  return {n,cp,town,others,score:cp+(town?town.km:20)}}).sort((a,b)=>a.score-b.score)}
function nodeAdvice(id,it){const r=rankNodes(it.nodes);if(!r.length)return"";const b=r[0];
  const why=[`${b.cp} CP to unlock`,b.town?`${b.town.km.toFixed(1)} km from ${b.town.t.n}`:"",b.others>0?`also gives ${b.others} other item${b.others>1?"s":""}`:""].filter(Boolean).join(" · ");
  return `<h3>How to find — worker nodes (${r.length})</h3>
  <div class="best"><span class="bp">Best pick</span><b>${esc(b.n.n)}</b><small>${esc(why)}</small><button data-node1="${b.n.k}" data-for="${esc(id)}">📍 Show</button></div>
  <table class="ntab"><thead><tr><th>#</th><th>Node</th><th class="n">CP</th><th>Nearest town</th><th class="n">Other items</th><th></th></tr></thead><tbody>
  ${r.slice(0,25).map((x,i)=>`<tr class="${i?"":"top"}"><td>${i+1}</td><td>${esc(x.n.n)}</td><td class="n">${x.cp}</td><td>${x.town?`${esc(x.town.t.n)} · ${x.town.km.toFixed(1)} km`:"—"}</td><td class="n">${x.others>0?x.others:"—"}</td><td><button class="mini" data-node1="${x.n.k}" data-for="${esc(id)}" title="Show this node">📍</button></td></tr>`).join("")}</tbody></table>
  <p class="note">Ranked by CP to unlock (node + its connection) and the walk from the nearest town. Worker speed, lodging and yield aren't in the game files, so check the node in-game before investing.</p>
  <div class="acts"><button class="pri" data-map="${esc(id)}">📍 Show all on map</button></div>`}
function openSwap(btn){document.querySelectorAll(".swappop").forEach(p=>p.remove());const grp=btn.dataset.swap,G=GMEM[grp];if(!G)return;
  const cur=(GROUP_PICK[grp]&&G.mem.includes(GROUP_PICK[grp]))?GROUP_PICK[grp]:null;
  const html=`<div class="swappop" role="listbox"><div class="sh">Pick ${esc(G.label.replace(/^any /,"a "))}</div>${G.mem.map(m=>{const p=unitPrice(m);return `<button data-pick="${esc(m)}" data-grp="${esc(grp)}" class="${m===cur?"on":""}">${slot(m,26)}<span class="n${(DB[m]||{}).gr||0}">${esc(nm(m))}</span><small>${p?fmt(p):""}</small></button>`}).join("")}</div>`;
  btn.closest(".mat").insertAdjacentHTML("beforeend",html)}
/* the same list for an ingredient that only changes with the recipe: picking one switches the recipe */
function openRSwap(btn){document.querySelectorAll(".swappop").forEach(p=>p.remove());const [k,j]=btn.dataset.rswap.split("|");
  btn.closest(".mat,.tn").insertAdjacentHTML("beforeend",`<div class="swappop" role="listbox"><div class="sh">Use in this recipe</div>${recipeSwaps(k,+j).map(([n,m,q],i)=>{const p=unitPrice(m);return `<button data-rpick="${n}" data-rid="${esc(k)}" class="${i?"":"on"}">${slot(m,26)}<span class="n${(DB[m]||{}).gr||0}">${fmt(q)}× ${esc(nm(m))}</span><small>${p?fmt(p*q):""}</small></button>`}).join("")}</div>`)}
document.addEventListener("click",e=>{if(!e.target.closest(".swappop,[data-swap],[data-rswap],[data-bfslot]"))document.querySelectorAll(".swappop").forEach(p=>p.remove())});
/* nearest town/main node, for naming spots */
function nearTown(x,z){let best=null,bd=1e18;for(const n of Object.values(NODES)){if(!n.main)continue;const d=(n.x-x)**2+(n.z-z)**2;if(d<bd){bd=d;best=n}}return best&&bd<200000**2?best.n:""}
