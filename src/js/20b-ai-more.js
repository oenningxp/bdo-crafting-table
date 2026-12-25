/* ================= ANCIENT ADVENTURER, second book =================
   What the first set of answers didn't cover: quantities, sums, "can I grind there", best spot for a drop, bosses by day,
   game time, food and elixir effects, nodes, vendors, substitutes, EXP, fish, barter, how to use the app, small talk.
   aiMore(q,P) → {kind,ent,h} or null; everything comes from the app's data, nothing is made up. */
const AIM=(kind,ent,h)=>({kind,ent:ent||null,h});
const aiUL=L=>`<ul>${L.filter(Boolean).map(x=>`<li>${x}</li>`).join("")}</ul>`;
const aiOL=L=>`<ol>${L.map(x=>`<li>${x}</li>`).join("")}</ol>`;
const aiSmall=s=>`<p><small>${s}</small></p>`;
const aiOpen=(k,P)=>`<p><a href="#${esc(k)}">${P?"Abrir a página ›":"Open the page ›"}</a></p>`;
/* "1,5b" "500m" "10k" "1.000.000" → number */
function aiNum(s){const m=/^(\d[\d.,]*)\s*(kk|k|mi|mil|milhao|milhoes|million|m|bi|bilhao|bilhoes|billion|b)?$/i.exec(String(s).trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,""));if(!m)return NaN;
  const x={k:1e3,mil:1e3,kk:1e6,m:1e6,mi:1e6,milhao:1e6,milhoes:1e6,million:1e6,b:1e9,bi:1e9,bilhao:1e9,bilhoes:1e9,billion:1e9}[m[2]]||1;let n=m[1].replace(/[.,]$/,"");
  if(x===1)n=/^[1-9]\d{0,2}([.,]\d{3})+$/.test(n)?n.replace(/[.,]/g,""):n.replace(",",".");else n=n.replace(",",".");return +n*x}
const AINUMRE="(\\d[\\d.,]*\\s*(?:kk|k|mil|milhao|milhoes|million|mi|m|bilhao|bilhoes|billion|bi|b)?(?![a-z]))";
const aiRaw=q=>String(q).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[?!;:]+/g," ").replace(/\s+/g," ").trim();
/* text without the words that never belong to an item's name here */
const aiCut=(s,re)=>s.replace(re," ").replace(/\s+/g," ").trim();
const aiPickItem=s=>{if(!s||!/[a-z]{3}/.test(s))return null;const k=aiItemIn(s,false),one=s.replace(/ies\b/g,"y").replace(/([a-z]{3,}[^s])oes\b/g,"$1o").replace(/([a-z]{3,}o)es\b/g,"$1").replace(/([a-z]{2,}[^s\W])s\b/g,"$1");if(one===s)return k;const k2=aiItemIn(one,false),full=k2&&norm(nm(k2)).split(" ").every(w=>norm(one).split(" ").includes(w));return full?k2:k||k2}; // "potatoes" → potato

/* ---- grindspots named in the question (one distinctive word is enough: "gavinya", "hystria") ---- */
let AISPW=null;const AISPGEN=new Set("temple ruins castle forest valley den camp mine cave cliff coastal sanctuary island base settlement area zone village upper lower inner outer jail land floodlands great dark night day herd lair retreat highlands swamp habitat ancient end cyclops fortune desert shrine monastery post pig golden energy".split(" "));
function aiSpotsIn(q){if(!GG)return [];if(!AISPW){AISPW={};for(const sp of GG.spots)for(const w of new Set(norm(sp.n).split(" ")))if(w.length>=4&&!AISPGEN.has(w)&&!GREG.some(r=>r&&norm(r).split(" ").includes(w)))(AISPW[w]??=[]).push(sp)}
  const t=" "+norm(q)+" ",out=[];const add=sp=>{if(sp&&!out.includes(sp))out.push(sp)};
  for(const sp of [...GG.spots].sort((a,b)=>b.n.length-a.n.length)){const n=norm(sp.n.replace(/^\[[^\]]*\]\s*/,"")),tag=norm((/^\[([^\]]*)\]/.exec(sp.n)||[])[1]||"");if(n.length>4&&t.includes(" "+n+" ")&&(!tag||t.includes(" "+tag.split(" ")[0]))&&!out.some(o=>norm(o.n).includes(n)))add(sp)}
  const used=new Set(out.flatMap(o=>norm(o.n).split(" ")));
  for(const w of norm(q).split(" ")){const L=AISPW[w];if(!L||used.has(w))continue;const dk=/\bdehkia\b/.test(t);const S=L.filter(sp=>/dehkia/i.test(sp.n)===dk);
    if(w==="dehkia")continue;const c=(S.length?S:L).slice().sort((a,b)=>norm(b.n).split(" ").filter(x=>t.includes(" "+x+" ")).length-norm(a.n).split(" ").filter(x=>t.includes(" "+x+" ")).length);add(c[0])}
  return out}
const aiSpLine=(sp,P)=>{const b=gBs(sp);return `${aiSpotA(sp)} — <b>${short(Math.round(gSilver(sp)))}/h</b>${b?` <small>(AP ${b.ap}${b.apl&&b.apl!==b.ap?"–"+b.apl:""}${b.dp?` · DP ${b.dp}`:""})</small>`:""}`};
function aiCompare(S,P){const L=S.slice(0,4).sort((a,b)=>gSilver(b)-gSilver(a)),ap=MYGEAR.ap||0,ok=ap?L.filter(s=>{const b=gBs(s);return b&&b.ap<=ap}):[];
  const best=L[0],mine=ok[0];
  return `<p>${P?"Prata por hora com seus buffs:":"Silver per hour with your buffs:"}</p>${aiOL(L.map(s=>aiSpLine(s,P)))}<p>${P?"Dá mais prata":"More silver"}: <b>${esc(best.n)}</b>.${ap?` ${mine?(mine===best?(P?`Seu AP (${ap}) dá conta.`:`Your AP (${ap}) is enough.`):(P?`Com seu AP (${ap}), vá de <b>${esc(mine.n)}</b>.`:`With your AP (${ap}), go for <b>${esc(mine.n)}</b>.`)):(P?`Seu AP (${ap}) está abaixo do recomendado em todos.`:`Your AP (${ap}) is below the recommendation for all of them.`)}`:""}</p>`}
function aiApCheck(sp,ap,dp,P){const b=gBs(sp);if(!b)return aSpot(sp,P);const L=[`${P?"AP recomendado":"Recommended AP"}: <b>${b.ap}</b>${b.apl&&b.apl!==b.ap?` · ${P?"teto que ainda conta":"cap that still counts"}: <b>${b.apl}</b>`:""}`,b.dp?`${P?"DP recomendado":"Recommended DP"}: <b>${b.dp}</b>`:"",`${P?"Prata por hora com seus buffs":"Silver per hour with your buffs"}: <b>${short(Math.round(gSilver(sp)))}</b>`];
  let v="";if(ap)v=ap<b.ap?(P?`<b class="aino">Ainda não</b>: faltam ${b.ap-ap} de AP.`:`<b class="aino">Not yet</b>: you're ${b.ap-ap} AP short.`):b.apl&&ap>b.apl?(P?`<b class="aiok">Dá sim</b>, e sobra: acima de ${b.apl} o AP extra já não rende.`:`<b class="aiok">Yes</b>, with room to spare: AP above ${b.apl} no longer adds anything.`):(P?`<b class="aiok">Dá sim</b> com ${ap} de AP.`:`<b class="aiok">Yes</b>, ${ap} AP is enough.`);
  if(dp&&b.dp&&dp<b.dp)v+=` ${P?`Seu DP está ${b.dp-dp} abaixo do recomendado.`:`Your DP is ${b.dp-dp} below the recommendation.`}`;
  return `<p><b>${aiSpotA(sp)}</b>${v?" — "+v:""}</p>${aiUL(L)}`}
/* best grindspots for one drop, by how many per hour */
function aiDropSpots(k,q,P){if(!GG)return null;const reg=aiRegionIn(q),L=[];for(const sp of GG.spots){if(reg&&sp.r!==reg)continue;let r=0;for(const d of sp.d)if(d.id===k)r+=gRate(sp,d[1],d[2]);if(r>0)L.push([sp,r])}
  if(!L.length)return null;L.sort((a,b)=>b[1]-a[1]);const f=n=>n>=10?fmt(Math.round(n)):n>=1?n.toFixed(1):n>=.01?n.toFixed(2):n.toPrecision(2),ap=MYGEAR.ap||0;
  const hrs=n=>n>=1?"":` <small>(${P?"1 a cada":"1 every"} ~${fmt(Math.round(1/n))} h)</small>`;
  return `${aiI(k)}<p>${P?"Onde mais dropa, por hora, com seus buffs":"Where it drops most, per hour, with your buffs"}${reg?` (${esc(reg)})`:""}:</p>${aiOL(L.slice(0,6).map(([sp,r])=>{const b=gBs(sp);return `${aiSpotA(sp)} — <b>${f(r)}/h</b>${hrs(r)}${b?` <small>${ap&&b.ap>ap?`<span class="aino">AP ${b.ap}</span>`:"AP "+b.ap}</small>`:""}`}))}${L.length>6?aiSmall(P?`e mais ${L.length-6} spots.`:`and ${L.length-6} more spots.`):""}`}

/* ---- quantities ---- */
function aiMats(k,n,P,hl){const r=recipe(k);if(!r)return null;const per=outPer(r)||1,c=Math.ceil(n/per-1e-9);
  const rows=r.i.map(x=>{const m=mkt(x[0]),pr=prices[x[0]]||(m?m[0]:vendorPrice(x[0]));return {id:x[0],n:x[1]*c,p:pr,alt:x[2]}}),tot=rows.reduce((a,x)=>a+x.n*(x.p||0),0),miss=rows.some(x=>!x.p);
  const h=hl&&rows.find(x=>x.id===hl||(x.alt||[]).includes(hl));
  return `${aiI(k)}<p>${h?`${P?"Você precisa de":"You need"} <b>${aiS(h.n)}× ${esc(nm(hl))}</b> ${P?"pra":"for"} ${aiS(n)}. `:""}${P?"Pra fazer":"To make"} <b>${aiS(n)}</b>${per>1.01?` (${aiS(c)} crafts, ${P?"rende":"at"} ~${(Math.round(per*100)/100).toLocaleString(P?"pt-BR":"en-US")} ${P?"cada":"each"})`:""}:</p>
    ${aiUL(rows.map(x=>`<b>${aiS(x.n)}×</b> ${aiI(x.id)}${x.p?` <small>${short(Math.round(x.p*x.n))}</small>`:""}`))}${tot?`<p>${P?"Comprando tudo":"Buying everything"}: <b>${aiS(tot)}</b>${miss?` <small>(${P?"falta preço de algum":"some have no price"})</small>`:""}</p>`:""}`}
function aiFromMat(k,m,n,P){const r=recipe(k);if(!r)return null;const x=r.i.find(x=>x[0]===m||(x[2]||[]).includes(m));if(!x)return `${aiI(k)}<p>${esc(nm(m))} ${P?"não entra nessa receita.":"isn't in this recipe."}</p>${aRecipe(k,P)}`;
  const c=Math.floor(n/x[1]),out=Math.floor(c*outPer(r));return `${aiI(k)}<p>${P?"Com":"With"} <b>${aiS(n)}× ${esc(nm(m))}</b> ${P?"você faz":"you make"} <b>~${aiS(out)}</b> (${aiS(c)} crafts, ${x[1]} ${P?"por craft":"each"}).</p>${c&&r.i.length>1?`<p>${P?"Também precisa de":"You also need"}: ${r.i.filter(y=>y!==x).map(y=>`${aiS(y[1]*c)}× ${esc(nm(y[0]))}`).join(", ")}</p>`:""}`}
function aiCostQty(k,n,P,profit){const r=recipe(k);if(!r)return null;COST={};const cost=craftCost(k,new Set([k]));if(cost==null)return aProfit(k,P);const m=mkt(k),sell=prices[k]||(m?m[0]:0),net=sell*(settings.vp?.845:.65);
  return `${aiI(k)}${aiUL([`${P?"Custo de":"Cost of"} <b>${aiS(n)}</b>: <b>${aiS(cost*n)}</b> <small>(${aiS(cost)} ${P?"cada":"each"})</small>`,sell?`${P?"Venda líquida":"Net sale"}: <b>${aiS(net*n)}</b> <small>(${settings.vp?(P?"com":"with"):(P?"sem":"without")} Value Pack)</small>`:"",sell?`${P?"Lucro":"Profit"}: <b class="${net>=cost?"aiok":"aino"}">${net>=cost?"+":""}${aiS((net-cost)*n)}</b>`:""])}${aiSmall(P?"Compra ou crafta cada material, o que sair mais barato.":"Buys or crafts each material, whichever is cheaper.")}`}
const aiNet=(n,P)=>aiUL([`${P?"Com Value Pack":"With a Value Pack"} (84${P?",":"."}5%): <b>${aiS(n*.845)}</b>`,`${P?"Sem Value Pack":"Without one"} (65%): <b>${aiS(n*.65)}</b>`]);
/* + - * / ( ) and % on numbers with k / m / b */
function aiMath(raw){let s=raw.replace(/^(quanto (e|eh|da|fica|sao)|calcul[ae]r?|calcule|what is|whats|how much is)\s+/,"").replace(/=\s*$/,"").trim();
  const pc=new RegExp("^"+AINUMRE.replace("(?:kk","(?:%|kk")+"\\s*%?\\s*(?:de|of|do|da)\\s+"+AINUMRE+"$").exec(s);if(pc&&/%/.test(s)){const a=aiNum(pc[1].replace("%","")),b=aiNum(pc[2]);return isFinite(a*b)?a*b/100:null}
  s=s.replace(/\bvezes\b|\btimes\b/g,"*").replace(/\bmais\b|\bplus\b/g,"+").replace(/\bmenos\b|\bminus\b/g,"-").replace(/\bdividido por\b|\bdivided by\b/g,"/").replace(/(\d|[kmb])\s*x\s*(?=\d)/g,"$1*");
  if(!/^[\d\s.,kmbi+\-*/()]+$/.test(s)||!/[+\-*/]/.test(s)||!/\d/.test(s))return null;
  const tk=[];const re=new RegExp(AINUMRE+"|[+\\-*/()]","g");let m,last=0;while((m=re.exec(s))){if(s.slice(last,m.index).trim())return null;last=re.lastIndex;const v=m[1]?aiNum(m[1]):m[0];if(m[1]&&!isFinite(v))return null;tk.push(v)}if(s.slice(last).trim())return null;
  let i=0;const E=()=>{let a=T();while(tk[i]==="+"||tk[i]==="-"){const o=tk[i++],b=T();a=o==="+"?a+b:a-b}return a},T=()=>{let a=F();while(tk[i]==="*"||tk[i]==="/"){const o=tk[i++],b=F();a=o==="*"?a*b:a/b}return a},F=()=>{if(tk[i]==="("){i++;const v=E();i++;return v}if(tk[i]==="-"){i++;return -F()}const v=tk[i++];return typeof v==="number"?v:NaN};
  const v=E();return i===tk.length&&isFinite(v)?v:null}

/* ---- effects (the game's own item text) ---- */
let AITXT=0;function aiNeedText(){return ITEXT?Promise.resolve():(AITXT||(AITXT=lazyJson("item-text.json").then(t=>{ITEXT=t;for(const k in DB){const x=DB[k];if(x.gid&&!x.d&&t[x.gid])x.d=t[x.gid]}}).catch(()=>{AITXT=0})))}
const aiD=k=>{const x=DB[k];return x?x.d||(ITEXT&&x.gid&&ITEXT[x.gid])||"":""};
function aiEff(k){const d=aiD(k),m=/(?:^|\n)-?\s*Effects?:\s*\n([\s\S]*?)(?:\n\s*\n|$)/.exec(d);return {fx:m?m[1].split("\n").map(s=>s.trim()).filter(s=>s&&!/^\(/.test(s)):[],dur:(/Duration:\s*([^\n]+)/.exec(d)||[])[1]||"",cd:(/Cooldown:\s*([^\n]+)/.exec(d)||[])[1]||"",about:d.split("\n").map(s=>s.trim()).find(s=>s&&!/^[-※]/.test(s))||"",use:(/Usage[^:]*:\s*([^\n]+)/.exec(d)||[])[1]||""}}
function aEffect(k,P){const e=aiEff(k),L=[];if(!e.fx.length&&!e.about)return null;const use=e.use&&!/following effect/i.test(e.use)?e.use:"";
  return `${aiI(k)}${e.about&&!e.fx.length?`<p>${esc(e.about)}</p>`:""}${use?`<p>${P?"Uso":"Usage"}: ${esc(use)}</p>`:""}${e.fx.length?`<p>${P?"Efeitos":"Effects"}:</p>${aiUL(e.fx.map(esc))}`:""}${e.dur?`<p>${P?"Dura":"Lasts"} <b>${esc(e.dur.trim())}</b>${e.cd?` · cooldown ${esc(e.cd.trim())}`:""}</p>`:""}${aiOpen(k,P)}`}
/* what people call a stat → the effect lines that count for it */
const AISTAT=[
  ["Life EXP",/\b(life ?skill|life|xp de life|exp de life|vida exp|profissao)\b/,/^(Life EXP|Life Skill Mastery|All Life Skill Mastery)\b/],
  ["Cooking / Alchemy time",/\b(tempo de (cozinha|cooking|alquimia)|(cooking|alchemy) (time|speed)|cozinhar mais rapido)\b/,/^Alchemy\/Cooking Time/,-1],
  ["Processing",/\bprocess\w*\b/,/^Processing (Success Rate|EXP|Mastery)/],
  ["Fishing",/\b(pesca|pescar|fishing|fish)\b/,/^(Fishing (Speed|EXP|Mastery)|Auto-fishing)/],
  ["Gathering",/\b(coleta|coletar|gather\w*)\b/,/^Gathering (Speed|Item Drop Rate|EXP|Mastery)/],
  ["Item Drop Rate",/\b(drop rate|taxa de drop|drop|item collection)\b/,/^(Item Drop Rate|Item Collection)/],
  ["Knowledge",/\b(knowledge|conhecimento)\b/,/^(Knowledge Gain|Higher Grade Knowledge)/],
  ["Combat EXP",/\b(combat exp|exp de combate|xp|exp|upar|level)\b/,/^(Combat EXP|Skill EXP)/],
  ["Accuracy",/\b(accuracy|precisao|acuracia|acerto)\b/,/^(All )?Accuracy/],
  ["Evasion",/\b(evasion|evasao|esquiva)\b/,/^(All )?Evasion/],
  ["DP / Damage Reduction",/\b(dp|defesa|defense|damage reduction|dr|reducao)\b/,/^(All DP|All Damage Reduction|Monster Damage Reduction Rate)/],
  ["Movement Speed",/\b(movement|velocidade|movimento|correr|speed)\b/,/^Movement/],
  ["Weight Limit",/\b(peso|weight|lt)\b/,/^Weight Limit/],
  ["Critical",/\b(crit|critico|critical)\b/,/^Critical Hit/],
  ["HP",/\b(hp|life max|vida)\b/,/^(Max HP|HP Recovery)/],
  ["AP",/\b(ap|ataque|attack|dano|damage|grind|grindar|grinding|farm|farmar|pve|mob|mobs|boss|combate|combat|pvp)\b/,/^(All AP|Extra AP Against (Monsters|All Species|Humans|Demihumans|Kamasylvian Monsters|Edanian Monsters|Adventurers)|AP)\b/]];
function aBuff(q,P){const t=norm(q),S=AISTAT.find(x=>x[1].test(t));if(!S)return null;
  const type=/\b(comida|comidas|food|foods|meal|prato|refeicao|dish)\b/.test(t)?"food":/\b(draughts?)\b/.test(t)?"draught":/\b(elixir\w*|pocao|pocoes|potion|potions)\b/.test(t)?"elixir":/\bperfumes?\b/.test(t)?"perfume":"";
  const pvp=/\bpvp\b/.test(t),L=[];for(const k in DB){const it=DB[k],g=it.gm||{};if(g.mc!=="Consumables"||/^\[|season|\bevent\b/i.test(it.n)||!(recipe(k)||mkt(k)))continue;const food=/Food/.test(g.ms||""),dr=/Draught/.test(it.n),pf=/Perfume/.test(it.n);
    if(type==="food"&&!food||type==="draught"&&!dr||type==="perfume"&&!pf||type==="elixir"&&(food||dr||pf))continue;
    let v=0;const hit=[];for(const l of aiEff(k).fx){const m=/^(.*?)\s*([+-]\s*\d[\d.]*)\s*(%|LT|sec)?/.exec(l);if(!m||!S[2].test(l))continue;if(S[0]==="AP"&&!pvp&&/Adventurers/.test(l))continue;const w=/Against (Humans|Demihumans|Kamasylvian|Edanian)/.test(l)?.35:/Against Adventurers/.test(l)?.8:/Max HP/.test(l)?.1:1;v+=parseFloat(m[2].replace(/\s/g,""))*(S[3]||1)*w;hit.push(l)}
    if(v>0)L.push([k,v,hit])}
  if(!L.length)return type?aBuff(aiCut(t,/\b(comidas?|foods?|meals?|prato|refeicao|dish|draughts?|elixir\w*|pocao|pocoes|potions?|perfumes?)\b/g),P):null;L.sort((a,b)=>b[1]-a[1]);const seen=new Set(),T=L.filter(x=>!seen.has(nm(x[0]))&&seen.add(nm(x[0]))).slice(0,6);
  const nmT={food:P?"Comidas":"Food",draught:"Draughts",elixir:P?"Elixires":"Elixirs",perfume:"Perfumes","":P?"Consumíveis":"Consumables"}[type];
  return `<p>${nmT} ${P?"com mais":"with the most"} <b>${esc(S[0])}</b>:</p>${aiOL(T.map(([k,,h])=>{const e=aiEff(k),m=mkt(k);return `${aiI(k)} <small>${h.map(esc).join(" · ")}${e.dur?` · ${esc(e.dur.trim())}`:""}${m?` · ${short(m[0])}`:""}</small>`}))}${aiSmall(P?"Efeitos do texto do próprio jogo. Pergunte \"o que faz Beer\", por exemplo, pra ver todos.":"Effects from the game's own text. Ask \"what does Beer do\", for example, for the full list.")}`}

/* ---- nodes, vendors, substitutes, EXP, fish, barter ---- */
function aNodes(k,P){const it=DB[k];if(!it.nodes||!it.nodes.length)return `${aiI(k)}<p>${P?"Nenhum node de worker produz esse item.":"No worker node produces this item."}</p>${aWhere(k,P,1)}`;
  const r=rankNodes(it.nodes);return `${aiI(k)}<p>${P?`${r.length} node${r.length>1?"s":""} de worker, do melhor pro pior (CP + distância da cidade)`:`${r.length} worker node${r.length>1?"s":""}, best first (CP + distance to town)`}:</p>${aiOL(r.slice(0,5).map(x=>`<b>${esc(x.n.n)}</b>${x.town?` ${P?"perto de":"near"} ${esc(x.town.t.n)}`:""} <small>${x.cp} CP${x.town?` · ${x.town.km.toFixed(1)} km`:""}</small>`))}<div class="aichips"><button data-aimap="nodes:${esc(k)}">🗺 ${P?"Mostrar no mapa":"Show on the map"}</button></div>`}
function aNodeInfo(n,P){const kids=Object.values(NODES).filter(x=>!x.main&&(x.l||[]).includes(n.k)),items=[...new Set([n,...kids].flatMap(x=>NODE_ITEMS[x.k]||[]))].filter(id=>DB[id]),own=n.cp||0,tot=own+kids.reduce((a,x)=>a+(x.cp||0),0),near=(n.l||[]).map(k=>NODES[k]).filter(x=>x&&x.main);
  return `<p><b>${esc(n.n)}</b> — ${P?"lugar do mapa (node)":"a place on the world map (node)"}</p>${aiUL([`${P?"Custo pra conectar":"Cost to connect"}: <b>${own} CP</b>${kids.length?` <small>(${P?"com todas as produções":"with every production node"}: ${tot} CP)</small>`:""}`,items.length?`${P?"Workers trazem":"Workers bring"}: ${aiLinks(items,10)}`:"",near.length?`${P?"Liga com":"Links to"}: ${near.slice(0,6).map(x=>esc(x.n)).join(", ")}`:""])}<div class="aichips"><button data-aimap="node:${esc(n.k)}">🗺 ${P?"Mostrar no mapa":"Show on the map"}</button></div>`}
const aiNodeIn=q=>{const t=" "+norm(q)+" ";let b=null;for(const k in NODES){const n=norm(NODES[k].n);if(n.length>=4&&t.includes(" "+n+" ")&&(!b||n.length>norm(b.n).length||(n===norm(b.n)&&NODES[k].main&&!b.main)))b=NODES[k]}return b};
function aVendor(k,P){const V=(DB[k].vd||[]).map(x=>VNPC[x]).filter(Boolean),pr=vendorPrice(k),m=mkt(k);
  if(!V.length&&!pr)return `${aiI(k)}<p>${P?"Nenhum NPC vende esse item.":"No NPC sells this item."}${m?` ${P?"No Central Market sai por":"On the Central Market it goes for"} <b>${aiS(m[0])}</b> (${P?"estoque":"stock"} ${aiS(m[1])}).`:""}</p>${aWhere(k,P,1)}`;
  const by={};V.forEach(n=>(by[n[4]||"—"]??=[]).push(n[0]));const A=Object.entries(by);
  return `${aiI(k)}<p>${pr?`${P?"NPCs vendem por":"NPCs sell it for"} <b>${aiS(pr)}</b>`:(P?"Vendido por NPCs":"Sold by NPCs")}${A.length?` ${P?`em ${A.length} lugar${A.length>1?"es":""}`:`in ${A.length} place${A.length>1?"s":""}`}:`:"."}</p>${aiUL(A.slice(0,8).map(([a,n])=>`<b>${esc(a)}</b> — ${esc([...new Set(n)].slice(0,3).join(", "))}`))}${A.length>8?aiSmall(P?`e mais ${A.length-8} lugares, na página do item.`:`and ${A.length-8} more places, on the item's page.`):""}${aiOpen(k,P)}`}
function aSubs(k,P){const S=new Map();for(const id in DB)for(const r of DB[id].r||[])for(const x of r.i){const G=[x[0],...(x[2]||[])];if(G.length>1&&G.includes(k))G.forEach(y=>{if(y!==k)S.set(y,(S.get(y)||0)+1)})}
  if(!S.size)return `${aiI(k)}<p>${P?"Nenhuma receita do app aceita outro item no lugar dele.":"No recipe in the app takes another item in its place."}</p>`;const L=[...S].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  return `${aiI(k)}<p>${P?"Dá pra trocar por":"You can use instead"} (${L.length}):</p><p>${L.slice(0,16).map(y=>`<a href="#${esc(y)}">${esc(nm(y))}</a>`).join(", ")}${L.length>16?" …":""}</p>${aiSmall(P?"Depende da receita: na página dela, o botão de troca mostra o que vale ali.":"It depends on the recipe: its page has a swap button with what works there.")}`}
function aExpOf(k,P){const r=recipe(k);if(!r||!r.exp)return `${aiI(k)}<p>${P?"Esse item não dá EXP de life skill no app.":"That item gives no life skill EXP in the app."}</p>`;const sk=String(r.sk||"").toLowerCase(),b=LSK[sk]?lifeSkill(sk).exp:0;
  return `${aiI(k)}<p><b>${aiS(r.exp*(1+b/100))} EXP</b> ${P?"de":"of"} ${esc(r.sk)} ${P?"por craft":"per craft"}${b?` <small>(base ${aiS(r.exp)} +${fmt(b)}% ${P?"do seu gear":"from your gear"})</small>`:""}.</p>${aiSmall(P?`Pergunte também: "quantas ${esc(nm(k))} de Master 1 pra Master 10".`:`You can also ask: "how many ${esc(nm(k))} from Master 1 to Master 10".`)}`}
function aBestExp(sk,P){const my=SKILLS[sk.toLowerCase()]||0,L=[];COST={};for(const k in DB){const r=recipe(k);if(!r||r.sk!==sk||!r.exp)continue;const need=r.lv?lvToN(r.lv):0;if(my&&need>my)continue;if(/^\[/.test(nm(k)))continue;const c=craftCost(k,new Set([k])),m=mkt(k),n=outPer(r);if(c==null)continue;const net=((prices[k]||(m?m[0]:0))*(settings.vp?.845:.65)-c)*n;L.push([k,r.exp,net,r.lv])}
  if(!L.length)return null;L.sort((a,b)=>b[1]-a[1]);
  return `<p>${P?"Mais EXP de":"Most EXP in"} <b>${esc(sk)}</b> ${P?"por craft":"per craft"}${my?` ${P?"até o seu nível":"up to your level"} (${esc(nToLv(my))})`:""}:</p>${aiOL(L.slice(0,7).map(([k,x,n,lv])=>`${aiI(k)} — <b>${aiS(x)} EXP</b> <small>${lv&&!my?esc(lv)+" · ":""}${n>=0?"+":""}${short(Math.round(n))} ${P?"por craft":"per craft"}</small>`))}${my?"":aiSmall(P?"Salve suas life skills no perfil que eu mostro só o que dá pra fazer no seu nível.":"Save your life skills on your profile and I'll only show what your level can make.")}`}
function aFishTop(P){const L=[];for(const k in DB){const it=DB[k];if(!it.fish||!it.fish.length)continue;const m=mkt(k),v=m?m[0]:(it.gm&&(it.gm.sv||it.gm.bp))||0;if(v)L.push([k,v,!!m])}L.sort((a,b)=>b[1]-a[1]);
  return L.length?`<p>${P?"Peixes que mais valem (preço base, antes do bônus de frescor e distância)":"Fish worth the most (base price, before freshness and distance bonus)"}:</p>${aiOL(L.slice(0,8).map(([k,v])=>`${aiI(k)} — <b>${aiS(v)}</b>`))}`:null}
function aFishWhere(k,P){const f=DB[k].fish||[];if(!f.length)return null;const T=[...new Set(f.map(p=>nearTown(p[0],p[1])).filter(Boolean))];
  return `${aiI(k)}<p>${P?`${f.length} ponto${f.length>1?"s":""} de pesca conhecido${f.length>1?"s":""}`:`${f.length} known fishing spot${f.length>1?"s":""}`}${T.length?`, ${P?"perto de":"near"}: ${esc(T.slice(0,8).join(", "))}`:""}.</p><div class="aichips"><button data-aimap="fish:${esc(k)}">🎣 ${P?"Mostrar no mapa":"Show on the map"}</button></div>`}
function aBarterLv(n,P){const L=Object.keys(DB).filter(k=>DB[k].n.startsWith(`[Level ${n}]`)).sort((a,b)=>nm(a).localeCompare(nm(b)));return L.length?`<p>${P?`Itens de barter nível ${n}`:`Barter level ${n} items`} (${L.length}):</p><p>${L.slice(0,24).map(k=>`<a href="#${esc(k)}">${esc(nm(k).replace(/^\[Level \d\]\s*/,""))}</a>`).join(", ")}${L.length>24?" …":""}</p>${aiSmall(P?"Abra um item pra ver em que ilhas ele é trocado.":"Open an item to see which islands trade it.")}`:null}

/* ---- time ---- */
const aiWhen=(t,P)=>P?lWhen(t).replace("Today","hoje").replace("Tomorrow","amanhã").replace(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)\b/,m=>({Sun:"dom",Mon:"seg",Tue:"ter",Wed:"qua",Thu:"qui",Fri:"sex",Sat:"sáb"})[m]):lWhen(t);
const aiDays=[/\b(domingo|sunday)\b/,/\b(segunda|monday)\b/,/\b(terca|tuesday)\b/,/\b(quarta|wednesday)\b/,/\b(quinta|thursday)\b/,/\b(sexta|friday)\b/,/\b(sabado|saturday)\b/];
function aiBossDay(t,P){const now=new Date();let d0=null,label="";const day=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
  if(/\b(amanha|tomorrow)\b/.test(t)&&!/\bde amanha\b.*\bhoje\b/.test(t)){d0=day(now,1);label=P?"amanhã":"tomorrow"}else{const w=aiDays.findIndex(r=>r.test(t));if(w>=0){d0=day(now,(w-now.getDay()+7)%7);label=d0.toLocaleDateString(P?"pt-BR":"en-US",{weekday:"long"})}}
  if(!d0&&/\b(hoje|today|hj|tonight)\b/.test(t)&&/\b(manha|tarde|noite|morning|afternoon|evening|night|tonight)\b/.test(t)){d0=day(now,0);label=P?"hoje":"today"}
  if(!d0)return null;let a=d0.getTime(),b=day(d0,1).getTime();if(/\b(de|da|pela|na) manha\b|\bmorning\b/.test(t.replace(/\bamanha\b/,"")))b=a+12*36e5;else if(/\btarde\b|\bafternoon\b/.test(t)){b=a+18*36e5;a+=12*36e5}else if(/\bnoite\b|\b(night|evening|tonight)\b/.test(t))a+=18*36e5;
  const want=aiBossIn(t),L=bossSpawns().filter(x=>x.t>=Math.max(a,Date.now())&&x.t<b&&(!want||x.b.id===want.id)),G=[];for(const x of L){const g=G.find(y=>y.t===x.t);g?g.L.push(x.b):G.push({t:x.t,L:[x.b]})}
  return AIM("bossday",want&&want.n,`<p>${want?esc(want.n):"Bosses"} — <b>${esc(label)}</b> (EU, ${P?"seu fuso":"your time zone"}):</p>${G.length?aiUL(G.map(g=>`<b>${lTime(g.t)}</b> — ${g.L.map(b=>`<b style="color:${b.c}">${esc(b.n)}</b>`).join(" + ")}`)):`<p>${P?"Nenhum nesse horário.":"None at that time."}${want?(n=>n?` ${P?"O próximo é":"The next one is"} <b>${esc(aiWhen(n.t,P))}</b>.`:"")(bNext(want)):""}</p>`}`)}
function aTime(t,P){const now=Date.now(),g=gameTime(now),at=m=>aiWhen(now+m*6e4,P);
  if(/\breset\w*|\breseta\b/.test(t)){const L=[[P?"Diário":"Daily",gcReset(now)],[P?"Semanal (quinta)":"Weekly (Thursday)",gcReset(now,4)],["Black Shrine",gcReset(now,0)]];return AIM("time",null,`<p>${P?"Resets (00:00 UTC, no seu fuso)":"Resets (00:00 UTC, in your time zone)"}:</p>${aiUL(L.map(([n,m])=>`${n}: <b>${esc(at(m))}</b> <small>(${P?"em":"in"} ${gcDur(m)})</small>`))}`)}
  return AIM("time",null,`<p>${P?"No jogo são":"In game it is"} <b>${g.txt}</b>, ${g.day?(P?"de dia":"daytime"):(P?"de noite":"night")}. ${g.day?(P?"Anoitece":"Night falls"):(P?"Amanhece":"Day breaks")} ${P?"em":"in"} <b>${gcDur(g.left)}</b> (${esc(at(g.left))}).</p>${aiSmall(P?"A noite dura 40 minutos reais e o dia, 3 h 20.":"Night lasts 40 real minutes and day 3 h 20.")}`)}

/* ---- the app itself and small talk ---- */
const AIHOW=[
  [/\b(coloc|salv|cadastr|registr|add|save|set|put|preench|fill|import)\w*\b.*\b(gear|equipamento|ap|dp|life ?skills?)\b/,"Clique no seu perfil, no canto de cima. A aba <b>Gear</b> guarda seu equipamento e calcula AP/DP; <b>Life</b> guarda suas life skills. Com isso salvo, eu respondo usando os seus números.","Click your profile in the top corner. <b>Gear</b> keeps your equipment and works out AP/DP; <b>Life</b> keeps your life skills. Once saved, I answer with your numbers."],
  [/\b(favorit\w*|salvar? (uma )?receita|save (a )?recipe|my recipes|minhas receitas|receitas salvas)\b/,"Abra o item e clique na estrela <b>☆</b>. Tudo que você marcar fica na aba <b>My Recipes</b>.","Open the item and click the star <b>☆</b>. Everything you mark is in the <b>My Recipes</b> tab."],
  [/\b(mud|troc|edit|alter|chang|set|coloc)\w*\b.*\b(precos?|prices?)\b/,"Abra a receita e digite o seu preço no material ou no item. Ele fica salvo e passa a valer em todas as contas.","Open the recipe and type your own price on the material or the item. It's saved and used in every calculation."],
  [/\bvalue pack\b.*\b(como|ativ\w*|lig\w*|where|how|turn|enable|desativ\w*)\b|\b(como|ativ\w*|lig\w*|how|turn|enable|desativ\w*)\b.*\bvalue pack\b/,"Ligue ou desligue o Value Pack no ⚙ ou no perfil. Ele muda a taxa do mercado em todas as contas de lucro.","Turn the Value Pack on or off in ⚙ or in your profile. It changes the market tax in every profit calculation."],
  [/\b(notifica\w*|avis\w*|alarm\w*|notif\w*|alert\w*|remind\w*)\b/,"Na aba <b>Boss Timer</b>, clique nos bosses em <b>Notifications</b>: você é avisado 15 minutos antes e na hora. O app precisa estar aberto.","In the <b>Boss Timer</b> tab, click the bosses under <b>Notifications</b>: you're told 15 minutes before and when they spawn. The app has to be open."],
  [/\b(como (uso|usar|funciona)|how (do i|to) use)\b.*\b(app|site|aplicativo|programa)\b/,"Procure qualquer item na busca (tecla <b>/</b>) pra ver receita, custo e lucro. As abas de cima separam por atividade: pesca, alquimia, cozinha, grind, bosses, cupons e eventos. E pode me perguntar o que quiser.","Search any item (press <b>/</b>) for its recipe, cost and profit. The tabs on top split things by activity: fishing, alchemy, cooking, grind, bosses, coupons and events. And you can ask me anything."]];
const AIJOKE=[["Um node custa 1 CP. Já a coragem de tentar PEN sem Cron Stone não tem preço.","Fui coletar trigo e voltei com 3 de energia e muita reflexão.","Meu amigo disse que ia dar \"só mais um tap\". Isso foi em 2016.","O Kzarka nasce no horário. Quem nasce atrasado é o meu loot."],["A node costs 1 CP. The courage to tap PEN without Cron Stones is priceless.","I went out to gather wheat and came back with 3 energy and a lot of regrets.","My friend said \"just one more tap\". That was in 2016.","Kzarka is always on time. My loot is the one running late."]];
function aChat(t,raw,P){
  if(/\b(quem (e|eh) (voce|vc|tu)|quem te (criou|fez)|who are you|who (made|created) you|(voce|vc|tu) (e|eh) (uma? )?(ia|robo|bot|humano)|are you (an? )?(ai|bot|robot|human)|seu nome|your name)\b/.test(t))return AIM("chat",null,`<p>${P?"Sou o <b>Ancient Adventurer</b>, o espírito que cuida dos números do BDO Crafting Table. Leio a sua pergunta e respondo só com o que o app sabe: receitas, preços, drops, bosses, efeitos. Quando não sei, eu digo.":"I'm the <b>Ancient Adventurer</b>, the spirit that looks after BDO Crafting Table's numbers. I read your question and answer only with what the app knows: recipes, prices, drops, bosses, effects. When I don't know, I say so."}</p>${aHelp(P)}`);
  if(/\b(piada|joke)\b/.test(t))return AIM("chat",null,`<p>${AIJOKE[P?0:1][Math.floor(Date.now()/1000)%4]}</p>`);
  if(/^(k{3,}|(ha|he|rs|hue){2,}|lol|lmao|haha\w*|rsrs\w*)$/.test(t.replace(/\s/g,"")))return AIM("chat",null,`<p>${P?"Ri junto, mas continuo de olho no mercado. 😄":"Laughing along, one eye on the market. 😄"}</p>`);
  if(/\b(burro|burra|idiota|inutil|lixo|stupid|dumb|useless|trash bot)\b/.test(t)&&!/\btrash (loot|item)/.test(t)&&t.split(" ").length<=6)return AIM("chat",null,`<p>${P?"Justo, ainda estou aprendendo. Se errei uma pergunta, tente com o nome do item em inglês, ou me mande pelo botão <b>Enviar log</b>.":"Fair, I'm still learning. If I got something wrong, try the item's exact name, or send it with the <b>Send log</b> button."}</p>`);
  if(/^(tchau|ate mais|falou|flw|bye|goodbye|see (you|ya)|cya)\b/.test(t))return AIM("chat",null,`<p>${P?"Até a próxima, aventureiro!":"Until next time, adventurer!"}</p>`);
  if(/\b(tudo bem|como vai|how are you|beleza)\b/.test(t)&&t.split(" ").length<=5)return AIM("chat",null,`<p>${P?"Tudo certo por aqui! Do que você precisa?":"All good here! What do you need?"}</p>`);
  return null}

/* the item asked about last, when the question names nothing else ("onde vende?") */
const aiCtx=q=>AICTX.item&&!aiWords(q).filter(x=>!AISTOP.has(x)&&!/^(e|and|o|a|isso|it|that|does|efeito|buff|effect|dura|last|long|vende|vendem|vender|compra|buy|sells?|quem|who)$/.test(x)).length?AICTX.item:null;
function aiMore(q,P){const raw=aiRaw(aiFix(String(q)).trim()===""?q:q),t=aiFix(q).replace(/[^a-z0-9%' ]+/g," ").replace(/\s+/g," ").trim();
  const has=re=>re.test(t),bN=()=>aiBossIn(q);let k;
  {const c=aChat(t,raw,P);if(c)return c}
  for(const [re,pt,en] of AIHOW)if(has(re)&&(has(/\b(como|onde|how|where|consigo|posso|can i)\b/)||has(/\bativa\b/)))return AIM("howto",null,`<p>${P?pt:en}</p>`);
  /* sums */
  {const v=aiMath(raw);if(v!=null)return AIM("calc",null,`<p>= <b>${v.toLocaleString(P?"pt-BR":"en-US",{maximumFractionDigits:2})}</b>${Math.abs(v)>=1e6?` <small>(${short(Math.round(v))})</small>`:""}</p>`)}
  {const m=new RegExp("\\b"+AINUMRE+"\\b").exec(raw),n=m?aiNum(m[1]):0;
    if(n>=1e5&&has(/\b(taxas?|tax|taxes|imposto|receb\w*|vend\w*|sell|selling|sold|liquido|net|get|cai|fico|sobra)\b/)){const rest=aiCut(t,/\b(\d\S*|kk|k|m|b|mil|mi|bi|quanto|how|much|do|i|if|for|get|sell|selling|recebo|vendendo|vender|vendi|vendo|se|cai|com|taxa|tax|after|depois|da|de|do|por|um|item|no|mercado|market|eu|fico|sobra|dá|dar|cai|liquido|net|value|pack|the|on|with)\b/g);
      if(!/[a-z]{4}/.test(rest))return AIM("calc",null,`<p>${P?"Vendendo por":"Selling for"} <b>${aiS(n)}</b> ${P?"no Central Market, você recebe":"on the Central Market, you get"}:</p>${aiNet(n,P)}`)}}
  /* time */
  if(has(/\breset\w*\b/)&&!has(/\b(imperial|dungeon|shrine boss)\b/))return aTime(t,P);
  if(has(/\b(que horas (sao|e|eh) (no|do) jogo|hora (do|no) jogo|(in )?game time|game clock|time in game)\b/)||(has(/\b(noite|night|anoitece\w*|amanhece\w*|daytime|dia|day)\b/)&&has(/\b(jogo|game|when is it|quando (fica|e|vira)|fica de|anoitece|amanhece|start|starts|is it|vira)\b/)&&!has(/\bboss\w*|evento|event|cupom\b/)))return aTime(t,P);
  /* bosses by day, or after another one */
  if(has(/\b(boss|bosses|chefes?|nasce\w*|spawns?)\b/)||bN()){if(has(/\b(depois|apos|after)\b/)&&bN()){const b=bN(),L=bossSpawns(),i=L.find(x=>x.b.id===b.id);if(i){const n=L.filter(x=>x.t>i.t),t0=n[0]&&n[0].t,G=n.filter(x=>x.t===t0);if(G.length)return AIM("bossday",b.n,`<p>${P?"Depois do":"After"} <b>${esc(b.n)}</b> (${esc(aiWhen(i.t,P))}): ${G.map(x=>`<b style="color:${x.b.c}">${esc(x.b.n)}</b>`).join(" + ")} — <b>${esc(aiWhen(t0,P))}</b></p>`)}}
    const d=aiBossDay(t,P);if(d)return d}
  /* grindspots */
  let S=aiSpotsIn(q);{const m=/\b(?:at|in|em|no|na)\s+(.+)$/.exec(t),A=m&&S.length>1&&!has(/\b(ou|or|vs|versus|entre|between|compar\w*)\b/)?aiSpotsIn(m[1]):[];if(A.length)S=A}
  if(S.length>=2&&has(/\b(ou|or|vs|versus|entre|between|x|compar\w*|melhor|better)\b/))return AIM("compare",S[0].n,aiCompare(S,P));
  if(S.length){const apQ=has(/\b(ap|dp)\b/),ap=aiAP(q);if(apQ&&(ap||has(/\b(precis\w*|need|recomendad\w*|recommended|required|qual|quanto|what|how much|minimo|minimum|aguent\w*|consigo|posso|can i|da pra)\b/))){const d=/(\d{3,4})\s*(?:de\s*)?dp\b/.exec(t);return AIM("apcheck",S[0].n,aiApCheck(S[0],ap||(has(/\b(consigo|posso|can i|da pra|aguento|meu|my)\b/)?MYGEAR.ap||0:0),d?+d[1]:0,P))}
    const itD=has(/\b(quantos?|quantas?|how many|how long|quantas horas|chance)\b/)&&aiPickItem(aiCut(t,new RegExp("\\b("+norm(S[0].n).split(" ").join("|")+"|dropa|drops?|em|no|na|in|at|per|por|hora|hour|horas|hours|quantos?|quantas?|how|many|long)\\b","g")));
    if(itD){const d=S[0].d.filter(d=>d.id===itD),r=d.reduce((a,d)=>a+gRate(S[0],d[1],d[2]),0),m=/\b(\d+)\b/.exec(aiCut(t,/\b\d{3,4} ap\b/g)),n=m?+m[1]:0;return AIM("dropspots",nm(itD),r?`${aiI(itD)}<p>${esc(S[0].n)}: <b>${r>=10?fmt(Math.round(r)):r.toPrecision(3)}/h</b> ${P?"com seus buffs":"with your buffs"}${n>1?` — ${aiS(n)} ${P?"levam":"take"} ~<b>${fmt(Math.round(n/r*10)/10)} h</b>`:r<1?` — ${P?"1 a cada":"1 every"} ~${fmt(Math.round(1/r))} h`:""}</p>`:`<p>${esc(nm(itD))} ${P?"não dropa em":"doesn't drop at"} ${esc(S[0].n)}.</p>${aiDropSpots(itD,"",P)||""}`)}
    if(!has(/\b(drops?|dropa|loot|cai|onde|where|cade|mapa|map|fica)\b/)&&!aiRegionIn(q)&&!bN()&&(has(/\b(prata|silver|hora|hour|grind\w*|farm\w*|spot|vale a pena|worth)\b/)||(t.split(" ").length<=4&&(k=>!k||norm(nm(k)).includes(norm(S[0].n.replace(/^\[[^\]]*\]\s*/,""))))(aiItemIn(q,true)))))return AIM("spot",S[0].n,aSpot(S[0],P))}
  if(S.length&&has(/\b(o que|oque|what)\b.*\b(dropa|drops?|cai|loot)\b|\b(drops?|loot) (of|de|do|da|em|no|na|at|in|from)\b|\b(drops?|loot)$/)&&!has(/\b(onde|where|melhor|best)\b/))return AIM("spot",S[0].n,aSpot(S[0],P));
  if(has(/\b(spot|spots|grindspots?|lugar|onde|where|quem|who|which|qual)\b/)&&has(/\b(farm\w*|grind\w*|drops?|dropa\w*|spots?)\b/)&&!S.length){const reg=aiRegionIn(q);k=aiPickItem(aiCut(aiCut(t,new RegExp("\\b("+(reg?norm(reg):"zzz")+")\\b","g")),/\b(spots?|grindspots?|lugar|melhor|melhores|best|onde|where|quem|who|which|qual|what|is|the|mais|most|to|pra|para|farm\w*|grind\w*|grindar|drops?|dropa\w*|can|i|do|does|eu|posso|consigo|em|in|for|de|place|at|no|na|get|better|silver|prata|money|dinheiro)\b/g));if(k){const h=aiDropSpots(k,q,P);if(h)return AIM(has(/\b(onde|where)\b/)&&!has(/\b(farm\w*|melhor|best)\b/)?"where":"dropspots",nm(k),h+(has(/\bdrops?|dropa\w*\b/)?aiOpen(k,P):""));if(has(/\b(farm\w*|spots?|grindspots?|lugar)\b/)&&GG)return AIM("where",nm(k),`${aiI(k)}<p>${P?"Nos dados de grind da comunidade ele não aparece como drop. O que o app sabe:":"It isn't in the community grind data as a drop. What the app knows:"}</p>${aWhere(k,P,1)}`)}}
  /* most profitable, however it is worded */
  {const sk=(AISKILL.find(([,re])=>re.test(t))||[])[0];if(sk&&has(/\b(lucr\w*|profit\w*|money|dinheiro|prata|silver)\b/)&&(has(/\b(o que|what|mais|most|top|best|melhor\w*|pra lucrar)\b/)&&!aiPickItem(aiCut(t,/\b(o que|what|mais|most|top|best|melhor\w*|lucr\w*|profit\w*|money|dinheiro|prata|silver|cook\w*|alchemy|process\w*|food|meals?|cozinh\w*|alquimia|comidas?|elixir\w*|potions?|make|for|pra|para|da|is|the|to|de|em|in|things?|recipes?|receitas?|coisas?|items?|itens|with|fazer)\b/g))))return AIM("top",null,aTop(q,P))}
  /* nodes */
  if(has(/\b(nodes?|workers?|cp|contribution)\b/)){const n=aiNodeIn(aiCut(t,/\bnodes?\b/g)),big=n&&(n.main||has(/\bcp\b/));k=aiPickItem(aiCut(t,/\b(nodes?|workers?|worker|qual|quais|que|which|what|onde|where|fica|is|the|o|de|do|da|produz\w*|gives?|give|da|dao|tem|has|para|pra|for|of|get|trabalhador\w*|cp|melhor|best|produces?|have|custa|quanto|quantos|cost)\b/g));
    if(n&&has(/\b(cp|contribution|custa|cost|de|of|em|in|quais|nodes)\b/)&&(!k||norm(nm(k))!==norm(n.n)))return AIM("node",n.n,aNodeInfo(n.main?n:n,P));if(k)return AIM("node",nm(k),aNodes(k,P));if(big)return AIM("node",n.n,aNodeInfo(n,P))}
  /* "onde fica hakinza": part of a town's or node's name */
  if(has(/\b(onde (fica|e|eh|esta)|where is|wheres|fica onde|cade|no mapa|on the map)\b/)&&!S.length&&!aiPlaceIn(q)&&!aiItemIn(q,true)){const w=t.split(" ").filter(x=>x.length>=5&&!AISTOP.has(x)&&!/^(where|onde|mapa)$/.test(x));let b=null;for(const id in NODES){const n=NODES[id];if(!n.main)continue;const nt=norm(n.n).split(" ");if(w.some(x=>nt.includes(x))&&(!b||(n.kind===1||n.kind===2)>(b.kind===1||b.kind===2)))b=n}if(b)return AIM("place",b.n,aNodeInfo(b,P))}
  /* barter levels */
  {const m=/\bbarter\b.*\b(?:level|nivel|lv|lvl|tier)?\s*([1-5])\b|\b(?:level|nivel|lv|lvl)\s*([1-5])\b.*\bbarter\b/.exec(t);if(m){const h=aBarterLv(m[1]||m[2],P);if(h)return AIM("barter",null,h)}}
  /* substitutes */
  if(has(/\b(substitu\w*|trocar|troco|replace\w*|instead of|no lugar d[eoa]|alternativ\w*)\b/)&&!has(/\b(barter|gear|preco)\b/)){const m=/(?:substitut\w* (?:for|of|de|do|da)?|substitui\w*|trocar|troco|replaces?|instead of|no lugar d[eoa]|alternativ\w* (?:to|for|a|ao|para|pra|de)?)\s+(?:o |a |the )?(.+?)(?:\s+(?:por|with|in|em|na|no|pra|for|to)\b.*)?$/.exec(t);k=aiPickItem(m?m[1]:"");if(k)return AIM("subs",nm(k),aSubs(k,P))}
  /* EXP */
  if(has(/\b(xp|exp|experiencia|experience|upar|level up|leveling|lvl up)\b/)&&!aiLevels(q).length){const sk=(AISKILL.find(([,re])=>re.test(t))||[])[0];
    if(has(/\b(mais|most|best|melhor|melhores|top|o que|what)\b/)&&sk&&!/\b(buff|elixir de|food for|comida (pra|para|que da|com))\b/.test(t)){const h=aBestExp(sk,P);if(h)return AIM("exp",null,h)}
    k=aiPickItem(aiCut(t,/\b(quanto|quanta|quantos|how|much|many|por|of|from|xp|exp|experiencia|experience|da|does|give|gives|de|a|o|the|life|skill|per|craft|cooking|alchemy|processing)\b/g));if(k&&recipe(k)&&has(/\b(quant\w*|how much|how many|xp d[eao]|(xp|exp) (of|from|per|por))\b/)&&!/\b(buff|efeito|effect)\b/.test(t))return AIM("exp",nm(k),aExpOf(k,P))}
  if(has(/\b(posso|consigo|can i|what can)\b/)&&has(/\bmeu nivel|my level|no nivel\b/)){const sk=(AISKILL.find(([,re])=>re.test(t))||[])[0];if(sk){const h=aBestExp(sk,P);if(h)return AIM("exp",null,h)}}
  /* effects: one item, or the best buff of a kind */
  if(has(/\b(efeitos?|effects?|buffs?|duracao|duration|quanto tempo dura|how long (does|do)|what does|o que (faz|e|eh)|faz o que|o que\b.*\bfaz|what is|whats|para que serve o buff)\b/)&&!has(/\b(como faz|preciso|need|lucro|profit|price|prices|preco|cost|custa|used|usad\w*|serve|recipe|receita|drops?|dropa)\b/)){k=aiPickItem(aiCut(t,/\b(efeitos?|effects?|buffs?|duracao|duration|quanto|tempo|dura|how|long|does|do|did|last|what|o|a|que|faz|eh|e|is|whats|the|of|da|de|qual|quais|um|uma|an|give|gives)\b/g))||aiCtx(q);
    if(k&&aiD(k)){const e=aiEff(k);if(e.fx.length&&!has(/\b(o que (e|eh)|what is|whats)\b/)||has(/\b(efeitos?|effects?|buffs?|duracao|duration|dura|long)\b/)){const h=aEffect(k,P);if(h)return AIM("effect",nm(k),h)}
      if(has(/\b(o que (e|eh)|what is|whats|what does|faz)\b/)){const h=aEffect(k,P);if(h)return AIM("item",nm(k),h+aItem(k,P).replace(aiI(k),""))}}}
  if(has(/\b(what|o que|que) (gives?|increases?|boosts?|da|aumenta)\b/)&&!has(/\b(lucr\w*|profit\w*|node|money|dinheiro)\b/)&&!aiItemIn(q,true)){const h=aBuff(q,P);if(h)return AIM("buff",null,h)}
  if(has(/\b(comidas?|foods?|meals?|elixir\w*|draughts?|perfumes?|pocao|pocoes|potions?|buffs?)\b/)&&(has(/\bque (da|dao|aumenta)|that gives?|with\b/)||!has(/\b(receita|recipe)\b/))&&!has(/\b(lucr\w*|profit\w*|vend\w*|sell|faco|fazer|make|craft|cozinhar|preco|price|cron)\b/)&&!(aiItemIn(q,true)))
    {const h=has(/\b(ap|dp|dano|damage|grind\w*|xp|exp|life|accuracy|precisao|acerto|evasion|evasao|esquiva|peso|weight|speed|velocidade|crit\w*|hp|pesca\w*|fish\w*|coleta\w*|gather\w*|process\w*|drop|knowledge|conhecimento|boss|pve|pvp|combat\w*|farm\w*|defesa|defense|mob|mobs|upar|lt)\b/)&&aBuff(q,P);if(h)return AIM("buff",null,h)}
  /* fish */
  if(has(/\b(peixes?|fish|fishes)\b/)&&has(/\b(mais (val\w*|car\w*|lucrativ\w*)|vale mais|most expensive|worth (the )?most|best|melhor\w*|valuable)\b/)){const h=aFishTop(P);if(h)return AIM("fish",null,h)}
  if(has(/\b(pesc\w*|catch|fishing|fish for)\b/)){k=aiPickItem(aiCut(t,/\b(onde|where|pesc\w*|catch|to|do|i|can|fishing|fish|for|o|a|spot|spots|consigo|posso|se|da|pra)\b/g));if(k&&DB[k].fish){const h=aFishWhere(k,P);if(h)return AIM("where",nm(k),h)}}
  /* vendors */
  if(has(/\b(quem|qual npc|que npc|npc|who|which npc|vendor|vendedor\w*|onde|where)\b/)&&has(/\b(vend\w*|sells?|sold|compr\w*|buy)\b/)&&!has(/\b(preco|price)\b/)){k=aiPickItem(aiCut(t,/\b(quem|qual|que|npcs?|who|which|vendors?|vendedor\w*|onde|where|vend\w*|sells?|sold|compr\w*|buy|to|can|i|do|is|o|a|the|in|em|no|na|eu)\b/g))||aiCtx(q);if(k)return AIM("where",nm(k),aVendor(k,P))}
  /* quantities */
  if(!aiLevels(q).length&&!has(/\b(ap|dp|crons? (pra|para|to|for)|pen|tet|tri|duo|pri)\b/)){const M=new RegExp("(^|.*?\\s)"+AINUMRE+"\\s*(?:x\\s+|un\\w*\\s+|de\\s+|of\\s+)?([a-z\\[].*)$").exec(raw),n=M?Math.round(aiNum(M[2])):0;
    if(n>=1&&n<1e9){const pre=norm(M[1]),post=norm(M[3]);
      const parts=/^(.*?)(?:\s+(?:com|usando|with|from|using|out of))\s*$/.exec(pre+" ");
      if(/\b(com|usando|with|from|using)$/.test(pre)){const mt=aiPickItem(post),it=aiPickItem(aiCut(pre,/\b(quantos?|quantas?|how|many|much|o|que|eu|i|can|consigo|posso|faco|fazer|da|pra|para|make|craft|do|com|usando|with|from|using)\b/g));
        if(mt&&it&&it!==mt){const h=aiFromMat(it,mt,n,P);if(h)return AIM("mats",nm(it),h)}}
      const it=aiPickItem(aiCut(post,/\b(eu|ganho|quanto|lucro|preciso|precisa|cost|custa)\b/g));
      if(it){if(/\b(custa|cost|gasto|gasta|gastar)\b/.test(pre)&&/\b(fazer|faco|craftar|make|craft|cook|cozinhar|produzir)\b/.test(pre)){const h=aiCostQty(it,n,P);if(h)return AIM("profit",nm(it),h)}
        if(/\b(lucro|profit|ganho|ganha|earn|make selling)\b/.test(pre)&&recipe(it)&&!/\bvend\w*\b/.test(pre)){const h=aiCostQty(it,n,P,1);if(h)return AIM("profit",nm(it),h)}
        if(/\b(ganho|receb\w*|get|earn|vend\w*|sell\w*)\b/.test(pre)){const m=mkt(it),pr=prices[it]||(m?m[0]:0);if(pr)return AIM("price",nm(it),`${aiI(it)}<p>${aiS(n)}× = <b>${aiS(pr*n)}</b> ${P?"no mercado; você recebe":"on the market; you get"}:</p>${aiNet(pr*n,P)}`)}
        if(recipe(it)&&(!pre.trim()&&n>1||/\b(receitas?|recipes?)\b/.test(pre))&&!/\b(preco|price)\b/.test(post))return AIM("mats",nm(it),aiMats(it,n,P));
        if(recipe(it)&&/\b(quant\w*|how many|how much|material\w*|materiais|mats|ingredient\w*|preciso|precisa|need|pra|para|for|fazer|make|craft|fizer|cook)\b/.test(pre)&&!/\b(custa\w*|custam|preco|price|vale)\b/.test(pre)){const hl=aiPickItem(aiCut(pre,/\b(quantos?|quantas?|how|many|much|o|que|eu|i|preciso|precisa|do|need|pra|para|for|to|fazer|make|materiais|material|materials|ingredients?|ingredientes|craft|de|of|what|se|e)\b/g));
          return AIM("mats",nm(it),aiMats(it,n,P,hl&&hl!==it?hl:null))}
        if(!recipe(it)&&/\b(o que|what)\b/.test(pre)&&usedIn(it).length)return AIM("usedin",nm(it),aUsed(it,P))}}
    /* "and for 100?" about the last item */
    const F=new RegExp("^(?:e |and )?(?:se |if |what if )?(?:eu |i )?(?:fizer|fazer|pra|para|for|make|quiser|com)?\\s*"+AINUMRE+"\\s*(?:unidades?|un|x|of (?:them|it)|deles|delas)?$").exec(raw);if(F&&AICTX.item&&recipe(AICTX.item)){const n=Math.round(aiNum(F[1]));if(n>=1&&n<1e9)return AIM("mats",nm(AICTX.item),aiMats(AICTX.item,n,P))}}
  if(has(/\b(quanto (custa|gasto|sai)|how much|cost)\b/)&&has(/\b(fazer|craftar|produzir|cozinhar|to make|to craft|to cook|making|crafting)\b/)){k=aiItemIn(q);if(k&&recipe(k))return AIM("profit",nm(k),aProfit(k,P))}
  if(has(/\b(o que (fazer|faco)|what (can i|to) (do|make))\b.*\b(com|with)\b/)){k=aiPickItem(t.replace(/.*\b(com|with)\b/,"").replace(/\b\d+\b/g," "));if(k&&usedIn(k).length)return AIM("usedin",nm(k),aUsed(k,P))}
  if(has(/\b(receitas?|recipes?)\b.*\b(usam?|com|using|with|uses?|use)\b/)){k=aiPickItem(t.replace(/.*\b(usam?|com|using|with|uses?|use)\b/,""));if(k&&usedIn(k).length)return AIM("usedin",nm(k),aUsed(k,P))}
  if(has(/\b(stock|estoque|em estoque|quantos tem)\b/)){k=aiPickItem(aiCut(t,/\b(stock|estoque|em|of|de|do|da|in|the|market|mercado|quantos?|tem|qual|what|is|how|many|there)\b/g));if(k)return AIM("price",nm(k),aPrice(k,P))}
  /* two items side by side: their effects, or a summary of each */
  if(/\s(vs|versus|ou|or)\s/.test(t)&&!has(/\b(lucr\w*|profit\w*|compensa)\b/)&&!S.length){const p=t.split(/\s(?:vs|versus|ou|or)\s/).map(x=>aiPickItem(aiCut(x,/\b(qual|melhor|which|better|is|what|entre|between)\b/g)));if(p.length===2&&p[0]&&p[1]&&p[0]!==p[1]){const F=p.every(x=>aiEff(x).fx.length),one=x=>F?aEffect(x,P):aItem(x,P);return AIM("versus",nm(p[0]),one(p[0])+"<hr>"+one(p[1]))}}
  /* A or B: which one pays more */
  if(has(/\b(lucr\w*|profit\w*|compensa|vale mais|worth|melhor|better)\b/)&&/\s(ou|or|vs|x)\s/.test(" "+t+" ")){const p=t.replace(/^.*?\b(lucrativ\w*|lucro|profitable|profit|melhor|better|entre|between|compensa)\b/,"").split(/\s(?:ou|or|vs|x)\s/);if(p.length===2){const a=aiPickItem(p[0]),b=aiPickItem(p[1]);if(a&&b&&a!==b&&recipe(a)&&recipe(b))return AIM("profit",nm(a),aProfit(a,P)+"<hr>"+aProfit(b,P))}}
  return null}

/* nothing understood: the closest item names, and how to ask */
function aiHints(q,P){const W=aiWords(q).filter(w=>!AISTOP.has(w)&&w.length>=4&&!/^\d/.test(w)),sc=[];if(W.length){const seen=new Set();for(const k in DB){const n=norm(nm(k)),nt=n.split(" ");let s=0;for(const w of W){let b=0;for(const x of nt){if(x===w)b=Math.max(b,1);else if(w.length>=4&&x.startsWith(w.slice(0,5))&&x.length>=4)b=Math.max(b,.7);else if(Math.abs(x.length-w.length)<=2&&x[0]===w[0]&&lev(w,x)<=(w.length>6?2:1))b=Math.max(b,.75)}s+=b}
    if(s>=.7&&!seen.has(n)){seen.add(n);sc.push([k,s-nt.length*.05])}}}
  sc.sort((a,b)=>b[1]-a[1]);const T=sc.slice(0,4).map(x=>x[0]);
  return `${T.length?`<small>${P?"Você quis dizer":"Did you mean"}:</small><div class="aichips">${T.map(k=>`<button data-aiask="${esc(nm(k))}">${esc(nm(k))}</button>`).join("")}</div>`:""}${P&&W.length?`<small>Dica: os nomes dos itens estão em inglês, como no jogo.</small>`:""}`}
