/* ================= ARTIFACTS & BEST COMBOS (#lightstones/artifacts, #lightstones/combos) =================
   asked 01/01/2027: who wears a Fishing EXP lightstone set wants Fishing EXP artifacts under it. Data: 12a-artifacts-data.js */
const AR_NOT=[735353,735354]; /* drop rate and success rate: not in the profile's life gear (life.json) */
const arUnit=k=>ARTP.includes(k)?"%":"",arFx=a=>Object.entries(a[3]).map(([k,v])=>`${k} +${v}${arUnit(k)}`);
const MIXSK=["Gathering","Fishing","Hunting","Cooking","Alchemy","Processing","Training","Trading","Farming","Sailing","Bartering"];
/* the same filters the lightstone sets have */
function arGroups(a){const t=Object.keys(a[3]).join(";"),o=MIXSK.filter(k=>t.includes(k));if(a[4]){if(/Mount/.test(t)&&!o.includes("Training"))o.push("Training");return /Life (EXP|Skill)/.test(t)?["All life skills"]:o}
  if(/Monster/.test(t))o.push("Monsters");if(/AP$|AP;|Accuracy/.test(t))o.push("AP & Accuracy");if(/All Damage|(Melee|Ranged|Magic) (Damage|Evasion)|All Evasion|Max HP|Monster Damage R/.test(t))o.push("Defense & HP");if(/Stamina|Rage/.test(t)&&!/;/.test(t))o.push("Utility");return o}
const arIc=(a,n)=>{const id=GID2[a[0]],q=n>1?`<b>${n}</b>`:"",i=`<span class="slot g${Math.min(4,a[2])} hasimg" style="width:44px;height:44px"><img src="icons/${a[0]}.webp" alt="" loading="lazy" data-oe="rm">${q}</span>`;return id&&DB[id]?`<a href="#${esc(id)}" title="${esc(a[1])}">${i}</a>`:`<span title="${esc(a[1])}">${i}</span>`};
/* where it comes from: the official wiki (250), blackdesertfoundry.com and the item descriptions */
function arHow(a){const n=a[1];if(/Heralding/.test(n))return `${n.replace("Heralding ","").replace(/ - .*/,"")} reformed with a Flawless Herald's Crystal`;if(/^Kabua/.test(n))return "Manufacture: Kabua's Fragment ×100 + Magical Lightstone Crystal ×100";
  if(/^Dehkia/.test(n))return `Manufacture: Dehkia's Fragment ×100 + Magical Lightstone Crystal ×1,000 + Lightstone of Earth: ${/Evasion/.test(n)?"Waves + Powder of Rifts":"Iron Wall + Powder of Earth"} ×10`;if(/^Margahan/.test(n))return "Manufacture: Margahan's Fragment, Pure Magnetite Crystal and Pure Marble, ×100 each";
  if(a[4]){const k=MIXSK.find(k=>n.includes(k.slice(0,6)));return `Comes up while doing ${k||(/Mount/.test(n)?"Training":"any life skill")}`}
  return a[5].length?`Drops in ${a[5].length} monster zones, listed on its page`:"Drops from monsters and bosses"}
function arCard(a){return `<section class="lsc"><h3>${esc(a[1])}</h3><div class="lss">${arIc(a)}</div><ul>${Object.entries(a[3]).map(([k,v])=>`<li><span>${esc(lsFx(k))}</span><b>+${v}${arUnit(k)}</b></li>`).join("")}</ul><p class="lsn">${esc(arHow(a))}</p>
  <div class="lsf"><span>${GID2[a[0]]&&mkt(GID2[a[0]])?`<b>${short(mkt(GID2[a[0]])[0])}</b><small>Market EU</small>`:""}</span>${ME&&!AR_NOT.includes(a[0])?`<button data-aruse="${a[0]}" title="Put two of them in my profile">Use two</button>`:""}</div></section>`}

/* ---- best combos */
const mixNum=e=>{const m=/^(.*?) ?([+-][\d.]+)(%| LT| sec)?$/.exec(e);return m?[m[1],+m[2],m[3]||""]:null};
const mixAdd=(T,k,v,u)=>{const t=T[k]||(T[k]=[0,u]);t[0]=Math.round((t[0]+v)*100)/100};
function mixKind(){const c=!lsF.k&&GDB&&GDB.st&&GDB.st.cls[myClsId()];return lsF.k||(c?{range:"Ranged",magic:"Magic"}[c[2]]:"")||"Melee"}
/* how much of the wanted effect is in there: Life EXP counts for every life skill, Melee AP for a melee class, monster AP for each kind of monster */
function mixVal(T,g){const n=k=>T[k]?T[k][0]:0,K=mixKind(),s=MIXSK.find(k=>g.startsWith(k));let v=n(g);
  if(s&&/ EXP$/.test(g))v+=n("Life EXP");if(s&&/ Mastery$/.test(g))v+=n("Life Skill Mastery");
  const m=/^All (AP|Accuracy|Evasion|Damage Reduction)$/.exec(g);if(m&&/AP|Acc/.test(m[1]))v+=n(K+" "+m[1]);if(/Against (Demi|Kama|Edan)/.test(g))v+=n("Extra AP Against Monsters");return v}
/* what people look for, and the filter each one is under; life skills: EXP and Mastery of every skill */
const MIXG=[...MIXSK.flatMap(k=>[[k+" EXP",k,1],[k+" Mastery",k,1]]),["Mount EXP","Training",1],["Gathering Item Drop Rate","Gathering",1],["Processing Success Rate","Processing",1],["Life EXP","All life skills",1],["Life Skill Mastery","All life skills",1],
  ["Extra AP Against Monsters","Monsters",0],["Monster Damage Reduction","Monsters",0],["All AP","AP & Accuracy",0],["All Accuracy","AP & Accuracy",0],["All Damage Reduction","Defense & HP",0],["All Evasion","Defense & HP",0],["Max HP","Defense & HP",0],["Max Stamina","Utility",0],
  ["Extra AP Against Humans","Humans & Adventurers",0],["Extra AP Against Demihumans","Monsters",0],["Extra AP Against Kamasylvian Monsters","Monsters",0],["Extra AP Against Edanian Monsters","Monsters",0],["Combat EXP","EXP",0],["Skill EXP","EXP",0],["Item Drop Rate","Utility",0],["Weight Limit","Utility",0]];
/* no artifact gives these: the pair that helps in the same activity */
const MIXNO={"Combat EXP":"Extra AP Against Monsters","Skill EXP":"Extra AP Against Monsters","Item Drop Rate":"Extra AP Against Monsters","Extra AP Against Humans":"All AP","Weight Limit":"Max HP"};
function mixArt(g){const L=ARTS.filter(a=>a[4]===lsF.life&&(lsF.t==="top"||a[2]===3)),of=(a,x)=>{const T={};for(const k in a[3])T[k]=[a[3][k]];return mixVal(T,x)},pick=x=>L.map(a=>[of(a,x),Object.keys(a[3]).length,a]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]||b[1]-a[1])[0];
  const A=pick(g);if(A)return [A[2],0];const B=MIXNO[g]&&pick(MIXNO[g]);return B?[B[2],MIXNO[g]]:null}
function mixSum(s,a){const T={};if(a)for(const k in a[3])mixAdd(T,k,a[3][k]*2,arUnit(k));for(const e of [...s[1].flatMap(g=>LSTE[g]||[]),...s[2]]){const x=mixNum(e);if(x)mixAdd(T,x[0].trim(),x[1],x[2])}return T}
function mixCard(g,s,i,A,all){const a=A[0],T=mixSum(s,a),c=lsCost(s),m={},v=mixVal(T,g),u=(T[g]||Object.values(T)[0]||[0,""])[1],row=([k,x],on)=>`<li${on?' class="on"':""}><span>${esc(lsFx(k))}</span><b${x[0]<0&&!/Time/.test(k)?' class="neg"':""}>${x[0]>0?"+":"−"}${fmt(Math.abs(x[0]))}${x[1]}</b></li>`;s[1].forEach(g=>m[g]=(m[g]||0)+1);
  const own=[g,...(MIXSK.some(k=>g.startsWith(k))?[/EXP$/.test(g)?"Life EXP":"Life Skill Mastery"]:[])],E=Object.entries(T).filter(e=>e[1][0]).sort((x,y)=>own.includes(y[0])-own.includes(x[0]));
  return `<section class="lsc mix"><h3>${esc(all?lsFx(g):s[0])} <b>${v>0?"+":""}${fmt(Math.round(v*100)/100)}${u}</b></h3><div class="lss">${arIc(a)}${arIc(a)}<i></i>${s[1].map(g=>GID2[g]?`<a href="#${esc(GID2[g])}" title="${esc(nm(GID2[g]))}">${slot(GID2[g],44)}</a>`:"").join("")}</div>
  <p class="lsn"><b>${esc(a[1])} ×2</b>${A[1]?`<br>No artifact gives ${esc(g)}; this pair adds ${esc(A[1])}.`:""}<br><b>${esc(s[0])}</b>: ${Object.entries(m).map(([g,n])=>`${GID2[g]?esc(lsShort(nm(GID2[g]))):g}${n>1?" ×"+n:""}`).join(", ")}</p><ul>${E.map(e=>row(e,own.includes(e[0]))).join("")}</ul>
  <div class="lsf"><span>${MARKET?`<b>${c.sum?short(c.sum):"—"}</b><small>${c.no?`lightstones, ${c.no} not sold`:"lightstones, EU"}</small>`:""}</span>${ME?`<button data-mixuse="${i}|${a[0]}|${esc(g)}" title="Put the artifacts and the lightstones in my profile">Use</button>`:""}</div></section>`}
function mixHtml(L,hit){const grid=c=>`<div class="lsg mixg">${c}</div>`,out=[];
  for(const [g,f,life] of MIXG){if(life!==lsF.life||lsF.f&&f!==lsF.f)continue;const A=mixArt(g);if(!A)continue;
    const has=s=>{const T={};for(const e of s[2]){const x=mixNum(e);if(x)mixAdd(T,x[0].trim(),x[1],x[2])}return mixVal(T,g)>0},R=L.filter(([s])=>has(s)&&hit(s,[g,A[0][1]])).map(([s,i])=>{const T=mixSum(s,A[0]);return [mixVal(T,g),Object.values(T).filter(x=>x[0]<0).length,s,i]}).sort((a,b)=>b[0]-a[0]||a[1]-b[1]||b[2][2].length-a[2][2].length);
    if(R.length)out.push([g,R.map(([,,s,i])=>mixCard(g,s,i,A,!lsF.f))])}
  if(!out.length)return `<p class="note">Nothing matches.</p>`;
  return lsF.f?out.map(([g,c])=>`<h3>${esc(g)}</h3>${grid(c.join(""))}`).join(""):grid(out.map(x=>x[1][0]).join(""))}
