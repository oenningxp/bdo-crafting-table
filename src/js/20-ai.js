/* ================= ANCIENT ADVENTURER — the app's assistant (desktop app only) =================
   No AI model: it reads the question (Portuguese or English), recognises what is asked (recipe, profit,
   price, where to get, what uses it, grindspots, bosses, coupons, events, patch notes, your profile) and the
   item / grindspot / boss / region in it, and answers on the spot from this page's own data.
   Anything it doesn't recognise gets "I haven't unlocked this Knowledge yet" and a "Send log" button. */
const AIAPP=window.BDOCT_APP&&window.BDOCT_APP.engine==="electron"&&!window.BDOCT_APP.overlay?window.BDOCT_APP:null;
const AI_NAME="Ancient Adventurer";
const AIPTW=new Set("o a os as um uma de do da dos das no na nos nas em com sem por para pra que qual quais quanto quantos quanta como onde quando porque é são tem têm dá dão faz fazer eu você vc meu minha seu sua isso isto esse essa algo melhor pior mais menos muito não sim oi olá obrigado valeu preciso quero posso pode lucro dropa farmar upar vale compensa hoje agora ainda já também serve próximo proximo cupom cupons evento eventos receita preço preco taxa taxas imposto mercado quantos pra pro preciso hoje cerveja nivel ola opa eai ai salve bom boa dia tarde noite oii obrigada vlw brigado ajuda comandos ultimo minhas meus ingredientes quem codigo novo nova criou reseta noite horas quantas peixe peixes comida comidas efeito buff trocar pesco pescar vende compro nivel semana quinta sexta sabado domingo segunda terca acaba fico recebo vendendo criador preciso adianta gastar gasto sobra entre qnt qto cade fica precisa custa ta tá vale dropa nasce quando".split(" "));
const AIENW=new Set("the a an of to in on for with what which how where when why is are do does can could should my your i you it this that best most more less profit drop farm need want get make worth today now still also next coupon coupons event events recipe price uses me tell joke thanks lot please where much many".split(" "));
const aiPT=s=>{if(/[ãõçâêôà]|[áéíóú]|\bk{3,}\b/i.test(s))return true;let p=0,e=0;String(s).toLowerCase().split(/[^a-zà-ú]+/).forEach(w=>{if(AIPTW.has(w))p++;if(AIENW.has(w))e++});return p>e||(p>0&&p===e)}; // a tie goes to Portuguese (English item names inside Portuguese questions)
const AIT={en:{think:"Cooking",none:"I haven't unlocked this Knowledge yet.",noneSub:"I didn't understand that one — send it to us and I'll learn it.",log:"Send log",logged:"Log sent — thanks! It helps the next update.",
    hello:"Greetings, adventurer. Ask me about recipes, profit, prices, drops, grindspots, bosses, coupons or events. What I don't know by heart, a free AI looks up in this app's data.",ph:"Ask anything · Pergunte qualquer coisa"},
  pt:{think:"Matutando",none:"Ainda não desbloqueei esse Conhecimento.",noneSub:"Não entendi essa — mande pra gente que eu aprendo.",log:"Enviar log",logged:"Log enviado — obrigado! Ajuda na próxima atualização."}};

/* ---------- reading the question ---------- */
const AISTOP=new Set(("o a os as um uma de do da dos das no na nos nas em com sem por para pra pro que qual quais quanto quantos quanta quantas como onde quando porque eu voce vc meu minha me mim seu sua isso isto esse essa ele ela e eh sao ta esta estao tem ter dar da dao faz fazer faco fazendo consigo conseguir pego pegar acho achar encontro encontrar compro comprar dropa dropar drop drops farmar farmo farm vale compensa custa custo preco valor lucro lucra rentavel ganho receita receitas ingredientes ingrediente materiais material serve usado usada usa uso usos item itens agora hoje sobre diz diga mostra mostre favor ai la craftar craft cozinhar cozinho produzir fabricar obter saber " +
  "the an of to in on for with what which how where when why is are do does can could should my your i you it this that get find buy make craft cook made recipe recipes ingredients materials material price prices cost costs much many profit profitable worth used uses use item items about tell me show please sell sells selling drop drops dropped farm obtain obtained want know").split(" "));
const AIFIX={fasso:"faco",faso:"faco",facu:"faco",recita:"receita",reseita:"receita",receta:"receita",prco:"preco",presso:"preco",preso:"preco",mak:"make",maek:"make",mkae:"make",wher:"where",whre:"where",wehre:"where",bos:"boss",bosss:"boss",blackstone:"black stone",qnd:"quando",qdo:"quando",qndo:"quando",cupon:"cupom",cupons:"cupom",
  pq:"porque",vc:"voce",tbm:"tambem",oq:"o que",oque:"o que",qual:"qual",lucrativo:"lucrativo",prof:"profit",recipie:"recipe",recipy:"recipe",ingridients:"ingredients",locate:"where"};
const aiFix=q=>norm(q).split(/(\s+)/).map(w=>AIFIX[w]??w).join("");
/* single words that are never short for an item here ("app" is not Apple, "top" is not Topaz) */
const AINO=new Set("app top best food foods cooking cook alchemy processing process imperial energy gear farm fish fishing peixe comida elixir potion accuracy speed level exp reset market tax event events boss patch update life skill mastery class node nodes barter level worker workers day night time game jogo dia noite code shop pearl quest weapon armor ring earring belt necklace buff buffs stock trade".split(" "));
const aiWords=q=>aiFix(q).replace(/[^a-z0-9' -]/g," ").split(/\s+/).filter(Boolean);
/* the item named in the question: the longest run of words that matches an item well */
/* the item named in the question: the longest run of words (not starting or ending with a filler word) that
   matches an item; strict = the whole question minus filler words must be the item (when no intent word was found) */
function aiItemIn(q,strict){const W=aiWords(q),st=x=>AISTOP.has(x)||/^\d+$/.test(x);
  const ok=(s,ws)=>{if(!s.length)return false;const sc=s[0][1],core=ws.filter(x=>!st(x));
    if(core.length<=1){if(AINO.has(core[0]))return false;const w=ws.join(""),n=norm(nm(s[0][0])).replace(/ /g,"");return sc>=100||(sc>=85&&(w.length>=n.length*.5||(w.length>=6&&norm(nm(s[0][0])).startsWith(w))))} // one word: the name, most of it, or its first word
    return sc>=40}; // every word found in the name
  const pick=ws=>{const s=search(ws.join(" "));return ok(s,ws)?s[0][0]:null};
  if(strict){let a=0,b=W.length;while(a<b&&st(W[a]))a++;while(b>a&&st(W[b-1]))b--;if(a>=b)return null;const inner=W.slice(a,b);
    return inner.some(st)&&inner.filter(x=>!st(x)).length>3?null:pick(inner)}
  let best=null;for(let n=Math.min(7,W.length);n>=1;n--)for(let i=0;i+n<=W.length;i++){const ws=W.slice(i,i+n);if(st(ws[0])||st(ws[n-1]))continue;const core=ws.filter(x=>!st(x)),s=search(core.join(" "));if(!ok(s,core))continue; // "carne de frango" → "meat chicken"
    const k=s[0][0],nw=norm(nm(k)).split(" ").filter(x=>!AISTOP.has(x)).length,cw=ws.filter(x=>!st(x)).length,cov=Math.min(1,cw/Math.max(1,nw));
    const sc=cov*10+cw+s[0][1]/100;if(!best||sc>best[1])best=[k,sc]}
  if(best)return best[0];
  return null}
function aiSpotIn(q){if(!GG)return null;const t=" "+norm(q)+" ";let best=null,bs=0;
  for(const sp of GG.spots){const w=norm(sp.n).replace(/^\[[^\]]*\]\s*/,"").split(" ").filter(x=>x.length>2);if(!w.length)continue;const hit=w.filter(x=>t.includes(" "+x)).length,s=hit/w.length;if(hit&&s>bs&&(s>=.6||hit>=2)){bs=s;best=sp}}
  return best}
const aiBossIn=q=>{const t=norm(q);return BOSS.find(b=>(" "+t+" ").includes(" "+norm(b.n)+" "))||(/\bboss\b|nasce|spawn|caixa/.test(t)&&BOSS.find(b=>b.alias&&b.alias.test(t)))||null};
const aiRegionIn=q=>{const t=norm(q);return GREG.filter(Boolean).find(r=>t.includes(norm(r)))||null};
const aiAP=q=>{const m=norm(q).match(/(\d{3,4})\s*(de\s*)?ap\b|\bap\s*(de\s*)?(\d{3,4})/);return m?+(m[1]||m[4]):0};
/* life skill levels: "how many Beer to go from Master 14 to Guru 1" (EXP per craft from the recipe, the user's EXP bonus) */
const AIRANK={beginner:"Beginner",iniciante:"Beginner",apprentice:"Apprentice",aprendiz:"Apprentice",skilled:"Skilled",habilidoso:"Skilled",professional:"Professional",profissional:"Professional",artisan:"Artisan",artesao:"Artisan",master:"Master",mestre:"Master",guru:"Guru"};
function aiLevels(q){const L=[];norm(q).replace(/\b(beginner|iniciante|apprentice|aprendiz|skilled|habilidoso|professional|profissional|artisan|artesao|master|mestre|guru)\s*(\d{1,3})\b/g,(m,r,n)=>{L.push(lvToN(AIRANK[r]+" "+n));return m});return L.filter(Boolean)}
function aLevel(q,P){if(!LDB){loadLife();return `<p>${P?"Carregando os dados de life skill — pergunte de novo em um instante.":"Loading the life skill data — ask again in a moment."}</p>`}
  const lv=aiLevels(q),k=aiItemIn(norm(q).replace(/\b(beginner|iniciante|apprentice|aprendiz|skilled|habilidoso|professional|profissional|artisan|artesao|master|mestre|guru)\s*\d{1,3}\b/g," "));
  const r=k&&recipe(k);if(!r||!r.exp)return k?`${aiI(k)}<p>${P?"Esse item não dá EXP de life skill no app.":"That item gives no life skill EXP in the app."}</p>`:`<p>${P?"Me diga o item e os níveis, ex.: \"quantas Beer de Master 14 pra Guru 1\".":"Tell me the item and the levels, e.g. \"how many Beer from Master 14 to Guru 1\"."}</p>`;
  const sk=String(r.sk||"").toLowerCase(),t=LDB.exp[sk];if(!t)return `${aiI(k)}<p>${P?"Sem tabela de EXP para":"No EXP table for"} ${esc(r.sk)}.</p>`;
  let from=lv.length>=2?lv[0]:(SKILLS[sk]||0),to=lv.length>=2?lv[1]:lv[0];if(!from||!to)return `<p>${P?"Qual o seu nível agora? Ex.: \"de Master 14 pra Guru 1\" — ou preencha suas life skills no perfil.":"What's your level now? E.g. \"from Master 14 to Guru 1\" — or fill in your life skills in your profile."}</p>`;
  if(to<=from)[from,to]=[to,from];to=Math.min(to,t.length);
  let need=0;for(let n=from;n<to;n++)need+=t[n-1];const pct=lv.length<2?Math.max(0,Math.min(99.999,+((LIFE.pct||{})[sk])||0)):0;need-=t[from-1]*pct/100;
  const bonus=LSK[sk]?lifeSkill(sk).exp:0,per=r.exp*(1+bonus/100),crafts=Math.ceil(need/per),made=Math.round(crafts*outPer(r));
  return `${aiI(k)}<p>${esc(nToLv(from))}${pct?` (${fmtPct(pct)})`:""} → <b>${esc(nToLv(to))}</b> ${P?"em":"in"} ${esc(r.sk)}:</p>
    <ul><li>EXP ${P?"necessária":"needed"}: <b>${aiS(need)}</b></li><li>EXP ${P?"por craft":"per craft"}: <b>${aiS(per)}</b>${bonus?` (base ${aiS(r.exp)} +${fmt(bonus)}%)`:` <small>(${P?"sem bônus de EXP no seu perfil":"no EXP bonus in your profile"})</small>`}</li>
    <li>${P?"Crafts":"Crafts"}: <b>${aiS(crafts)}</b> → ~${aiS(made)} ${esc(nm(k))}</li><li>${P?"Materiais":"Materials"}: ${r.i.map(x=>`${aiS(x[1]*crafts)}× ${esc(nm(x[0]))}`).join(", ")}</li></ul>
    <p><small>${P?"Seu bônus de EXP vem do gear de life skill no perfil.":"Your EXP bonus comes from your life skill gear in the profile."}</small></p>`}
/* places: regions (with the usual short names), towns/nodes, grindspots and bosses */
const AIREG={loml:"Land of the Morning Light","morning light":"Land of the Morning Light",moew:"Mountain of Eternal Winter","eternal winter":"Mountain of Eternal Winter",
  kama:"Kamasylvia",odyllita:"O'dyllita",odylitta:"O'dyllita",edania:"Edania","inner edania":"Inner Edania","outer edania":"Outer Edania",calph:"Calpheon",val:"Valencia"};
function aiPlaceIn(q){const t=" "+norm(q).replace(/[?!.,;:]+/g," ")+" ";
  for(const r of GREG.filter(Boolean).sort((a,b)=>b.length-a.length))if(t.includes(" "+norm(r)+" "))return {kind:"region",name:r};
  for(const [a,r] of Object.entries(AIREG).sort((x,y)=>y[0].length-x[0].length))if(t.includes(" "+a+" "))return {kind:"region",name:r};
  const b=aiBossIn(q);if(b)return {kind:"boss",b};
  let best=null;for(const k in NODES){const n=norm(NODES[k].n);if(n.length>=4&&t.includes(" "+n+" ")&&(!best||n.length>norm(best.n).length))best=NODES[k]}
  if(best)return {kind:"node",node:best};
  const sp=aiSpotIn(q);if(sp)return {kind:"spot",sp};
  return null}
function aPlace(pl,P){
  if(pl.kind==="region"){const names=pl.name==="Edania"?["Inner Edania","Outer Edania"]:[pl.name];const L=GG?GG.spots.filter(s=>names.includes(s.r)):[];
    const aps=L.map(gBs).filter(Boolean).map(b=>b.ap);
    return `<p><b>${esc(pl.name)}</b> — ${P?"região do mapa":"a region of the world map"}${names.length>1?` (${names.map(esc).join(" + ")})`:""}.</p>
      ${L.length?`<p>${L.length} grindspot${L.length>1?"s":""}${aps.length?` · AP ${Math.min(...aps)}${Math.max(...aps)>Math.min(...aps)?"–"+Math.max(...aps):""}`:""}: ${L.slice(0,6).map(aiSpotA).join(", ")}${L.length>6?" …":""}</p>`:""}
      <div class="aichips">${L.length?`<button data-aimap="region:${esc(pl.name)}">🗺 ${P?"Mostrar no mapa":"Show on the map"}</button>`:""}${names.map(n=>GG&&GG.spots.some(s=>s.r===n)?`<button data-aigo="grindr/${regSlug(n)}">${P?"Grindspots de":"Grindspots in"} ${esc(n)}</button>`:"").join("")}</div>`}
  if(pl.kind==="node")return aNodeInfo(pl.node,P);
  if(pl.kind==="spot")return aSpot(pl.sp,P)+`<div class="aichips"><button data-aimap="spot:${pl.sp.id}">🗺 ${P?"Mostrar no mapa":"Show on the map"}</button></div>`;
  if(pl.kind==="boss")return `<p><b style="color:${pl.b.c}">${esc(pl.b.n)}</b> — ${esc(pl.b.at||"")}</p><div class="aichips"><button data-aimap="boss:${esc(pl.b.id)}">🗺 ${P?"Mostrar no mapa":"Show on the map"}</button></div>`;
  return null}
/* intents, checked in order (normalized text: lowercase, no accents) */
const AIINT=[
  ["hello",/^(oi+|ola|opa|eai|e ai|salve|hello|hi|hey|yo|bom dia|boa tarde|boa noite|good (morning|afternoon|evening))\b[\s!.?]*$/],
  ["thanks",/\b(obrigad\w*|valeu|vlw|brigad\w*|thanks|thank you|thx|ty)\b/],
  ["help",/\b(ajuda|help|o que (voce|vc) (sabe|faz)|what can you|como (voce|vc) funciona|comandos)\b/],
  ["coupons",/\b(cupo[mn]s?|cupons|coupons?|codigos?|codes?)\b/],
  ["patch",/\b(novidades|news|patch|patches|pearl shop|atualizacao|atualizacoes|notas? de atualizacao|update notes?)\b/],
  ["events",/\b(eventos?|events?)\b/],
  ["boss",/\b(boss|bosses|chefes?|world ?boss|nasce|spawn|spawns)\b/],
  ["level",/\b(beginner|iniciante|apprentice|aprendiz|skilled|habilidoso|professional|profissional|artisan|artesao|master|mestre|guru)\s*\d{1,3}\b/],
  ["tax",/\b(taxa|taxas|imposto|tax|taxes)\b/],
  ["top",/\b(mais lucrativ\w*|mais lucro|da mais lucro|melhor lucro|most profitable|best profit|more profit|best (thing|things|item|items|recipe|recipes)? ?to (cook|craft|make|brew|process)|melhor(es)? (coisa|coisas|receita|receitas|item|itens)? ?(pra|para) (cozinhar|craftar|fazer|processar|alquimia))\b/],
  ["place",/^(where is|where's|wheres|where are|onde (fica|e|eh|esta|ta|estao|ficam)(?! usad)|cade|mostra(r)? no mapa|show (me )?on (the )?map|show me where)\b|\bfica onde\b|\bonde fica\b|\bno mapa\b|\bon (the )?map\b/],
  ["spot",/\b(o que|oque|what)\b.*\b(dropa|drops?|cai|loot)\b.*\b(em|no|na|at|in)\b|\b(drops?|loot) (of|de|do|da|em|no|na|at|in)\b/],
  ["grind",/\b(grind|grinds|grindspots?|spots?|farmar prata|farm silver|silver ?\/?h|prata ?\/?h|melhor lugar)\b/],
  ["me",/\b(meu|minha|meus|minhas|my)\s+(current\s+|atual\s+)?(ap|dp|aap|gear|nivel|niveis|level|levels|life|lifeskills?|life skills?|mastery|perfil|profile|maestria|masteries)\b|\b(ap|dp)\b.*\b(i have|do i have|eu tenho|tenho|atual)\b|\b(quanto|how much)( de)? (ap|dp)\b/],
  ["profit",/\b(lucro|lucra|lucrativo|rentavel|compensa|vale a pena|profit|profitable|worth it|margem)\b/],
  ["usedin",/\b(serve|usad[oa]s?|used (in|for)|what uses|uses of)\b/],
  ["where",/\b(i need|i want|preciso( de)?|onde|where|como (?:eu )?(consigo|conseguir|pego|obter|acho)|how (to|do i|can i) (get|obtain|find)|dropa|drops?|obtain|conseguir)\b/],
  ["recipe",/\b(receitas?|recipes?|ingredientes?|ingredients?|materia(is|l)|como (faz|fazer|faco|crafto|cozinho|fabrico|produzo|asso|frito|preparo|preparar|cozinhar|assar|fritar)|how (to|do i) (make|craft|cook|brew|process)|craft)\b/],
  ["price",/\b(preco|precos|price|prices|custa|cost|quanto (custa|vale|esta|ta)|how much|valor|custam|quanto (sai|tao|estao)|vende por|sells? for|mercado|market)\b/]];
function aiIntent(q){const t=aiFix(q).replace(/[?!.,;:]+/g," ").trim();
  if(((/\bcrons?\b|\bcron stones?\b/.test(t)&&(/\b(enhance|enhancing|level up|upar|subir|aprimorar|next|proximo|my|meu|minha|pen|hex|tet|tri|duo|pri|sep|oct|nov|dec|clothes|roupa|roupas|ring|earring|necklace|belt|helmet|armor|armour|gloves|shoes|weapon|anel|brinco|colar|cinto|capacete|luva|luvas|arma|gear|heavensmite|abyssveil|oathgrip|furystride)\b|\+\d/.test(t)||ENHW.test(t)))||/\b(enhance|enhancing|aprimorar|encantar)\b/.test(t)||/\b(pri|duo|tri|tet|pen|hex)\b.*\b(to|pro|pra|para)\b.*\b(duo|tri|tet|pen|hex|sep)\b/.test(t))&&!/\bcron (meal|spice)\b/.test(t))return "enhance"; // gear enhancement (crons per level)
  if(/\b(chances?|fail ?stacks?|stacks?|fs|agris)\b/.test(t)&&/\b(pri|duo|tri|tet|pen|hex|sep|oct|nov|dec)\b/.test(t))return "enhance";
  if(/\b(need|preciso|precisa|precisam)\b.*\b(make|craft|cook|brew|fazer|cozinhar|craftar|produzir)\b/.test(t))return "recipe"; // "what do I need to make X"
  if(/\b(drops?|loot|dropa|cai)\b/.test(t)&&aiSpotIn(q)&&!/\b(onde|where|how to get|como conseguir)\b/.test(t))return "spot"; // "Gavinya Coastal Cliff drops"
  for(const [k,re] of AIINT)if(re.test(t))return k;return null}

/* ---------- answers (HTML; numbers straight from the app's data) ---------- */
let AICTX={item:null};
const aiI=k=>`<a class="aiit" href="#${esc(k)}">${slot(k,28)}<b class="n${DB[k].gr||0}">${esc(nm(k))}</b></a>`;
const aiS=n=>fmt(Math.round(n));
const aiLinks=(L0,max,L=L0.filter((k,i)=>L0.findIndex(x=>nm(x)===nm(k))===i))=>L.slice(0,max).map(k=>`<a href="#${esc(k)}">${esc(nm(k))}</a>`).join(", ")+(L.length>max?" …":"");
function aRecipe(k,P){const r=recipe(k);if(!r){const u=usedIn(k);
    return `${aiI(k)}<p>${P?"Não tem receita própria no app — veja como conseguir:":"It has no recipe of its own in the app — here is how to get it:"}</p>${aWhere(k,P,1)}${u.length?`<p>${P?"Receitas que usam":"Recipes that use"} ${esc(nm(k))}: ${aiLinks(u.sort((a,b)=>nm(a).localeCompare(nm(b))),12)}</p>`:""}`}
  const mats=r.i.map(x=>`<li>${x[1]}× ${aiI(x[0])}${x[2]&&x[2].length?` <small>${P?"ou":"or"} ${aiLinks(x[2],3)}</small>`:""}</li>`).join("");
  const n=outPer(r);
  return `${aiI(k)}<p>${P?"Feito em":"Made with"} <b>${esc(r.sk)}${r.pt?" · "+esc(r.pt):""}</b>${r.lv?` (${esc(r.lv)})`:""}${n>1.01?` — ${P?"rende ~":"makes ~"}${(Math.round(n*100)/100).toLocaleString(P?"pt-BR":"en-US")} ${P?"por craft":"per craft"}`:""}:</p><ul>${mats}</ul>
    <p><a href="#${esc(k)}">${P?"Abrir a árvore completa e a calculadora ›":"Open the full tree and calculator ›"}</a></p>`}
function aProfit(k,P){const r=recipe(k);if(!r)return `${aiI(k)}<p>${P?"Não tem receita no app, então não dá pra calcular lucro de craft.":"It has no recipe in the app, so there's no craft profit to work out."}</p>${aPrice(k,P,1)}`;
  COST={};const cost=craftCost(k,new Set([k])),m=mkt(k),sell=prices[k]||(m?m[0]:0),tax=settings.vp?.845:.65;
  if(cost==null||!sell)return `${aiI(k)}<p>${P?"Falta preço de algum material ou do item no mercado — abra a página e preencha os preços:":"A material or the item has no market price — open the page and fill in the prices:"} <a href="#${esc(k)}">${esc(nm(k))} ›</a></p>`;
  const net=sell*tax,pr=net-cost;
  return `${aiI(k)}<ul><li>${P?"Custo dos materiais":"Material cost"}: <b>${aiS(cost)}</b> ${P?"por unidade":"each"}</li><li>${P?"Venda líquida":"Net sale"}: <b>${aiS(net)}</b> (${P?"mercado":"market"} ${aiS(sell)}, ${settings.vp?(P?"com Value Pack":"with Value Pack"):(P?"sem Value Pack":"without Value Pack")})</li>
    <li>${P?"Lucro":"Profit"}: <b class="${pr>=0?"aiok":"aino"}">${pr>=0?"+":""}${aiS(pr)}</b> ${P?"por unidade":"each"}</li></ul>
    <p><small>${P?"Compra ou crafta cada material, o que sair mais barato. Seus preços e sua mastery contam.":"Buys or crafts each material, whichever is cheaper. Your own prices and mastery count."}</small> <a href="#${esc(k)}">${P?"Detalhes ›":"Details ›"}</a></p>`}
function aPrice(k,P,noHead,qty){const it=DB[k],m=mkt(k),L=[];
  if(qty>1&&(m||prices[k]))L.push(`${qty.toLocaleString(P?"pt-BR":"en-US")}× = <b>${aiS(qty*(prices[k]||m[0]))}</b>`);
  if(m)L.push(`${P?"Mercado (EU)":"Market (EU)"}: <b>${aiS(m[0])}</b> · ${P?"estoque":"stock"} ${aiS(m[1])}`);
  if(prices[k])L.push(`${P?"Seu preço salvo":"Your saved price"}: <b>${aiS(prices[k])}</b>`);
  const vp=vendorPrice(k);if(it.fish&&it.fish.length&&!m&&it.gm&&it.gm.bp)L.push(`${P?"Preço base do peixe (varia com frescor e distância)":"Base price of the fish (freshness and distance change it)"}: <b>${aiS(it.gm.bp)}</b>`);
  if(vp)L.push(`${P?"O NPC vende por":"An NPC sells it for"} <b>${aiS(vp)}</b>`);
  if(it.gm&&it.gm.sv)L.push(`${P?"O NPC paga":"An NPC pays"} <b>${aiS(it.gm.sv)}</b> ${P?"por unidade":"each"}`);
  return `${noHead?"":aiI(k)}${L.length?`<ul>${L.map(x=>`<li>${x}</li>`).join("")}</ul>`:`<p>${P?"Sem preço no app para esse item.":"No price for this item in the app."}</p>`}`}
function aWhere(k,P,noHead){const it=DB[k],L=[];(it.ob||[]).slice(0,5).forEach(x=>L.push(esc(x.length>170?x.slice(0,x.lastIndexOf(",",165))+" …":x)));
  const g=(it.grind||[]).slice(0,5).map(s=>`${esc(String(s.n).replace(/^Lv\. ?\d+ /,""))}${s.ap?` <small>(AP ${s.ap})</small>`:""}`);
  if(g.length&&!(it.ob||[]).some(x=>/grindspot/i.test(x)&&x.length>40))L.push(`Grindspots: ${g.join(", ")}`);else if(g.length)L.push(`Grindspots: ${g.join(", ")}`);
  const r=recipe(k);if(r&&!L.length)L.push(`${P?"Craft em":"Crafted with"} ${esc(r.sk)} — ${P?"pergunte \"como faço\"":"ask \"how to make\""}`);
  return `${noHead?"":aiI(k)}${L.length?`<ul>${[...new Set(L)].map(x=>`<li>${x}</li>`).join("")}</ul>`:`<p>${P?"O app não tem a origem desse item.":"The app doesn't know where this item comes from."}</p>`}<p><a href="#${esc(k)}">${P?"Abrir a página ›":"Open the page ›"}</a></p>`}
function aUsed(k,P){const u=usedIn(k);if(!u.length)return `${aiI(k)}<p>${P?"Não é usado em nenhuma receita do app.":"It isn't used in any recipe in the app."}</p>`;
  return `${aiI(k)}<p>${P?`Usado em <b>${u.length}</b> receita${u.length>1?"s":""}`:`Used in <b>${u.length}</b> recipe${u.length>1?"s":""}`}:</p><p>${aiLinks(u.sort((a,b)=>nm(a).localeCompare(nm(b))),15)}</p>`}
function aItem(k,P){const r=recipe(k),m=mkt(k),u=usedIn(k);
  return `${aiI(k)}<ul>${r?`<li>${P?"Receita":"Recipe"}: ${esc(r.sk)} — ${r.i.slice(0,5).map(x=>x[1]+"× "+esc(nm(x[0]))).join(", ")}${r.i.length>5?" …":""}</li>`:""}${m?`<li>${P?"Mercado":"Market"}: <b>${aiS(m[0])}</b></li>`:""}${u.length?`<li>${P?"Usado em":"Used in"} ${u.length} ${P?"receitas":"recipes"}</li>`:""}${(DB[k].ob||[]).slice(0,2).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
    <p><small>${P?"Pergunte: como faço / lucro / preço / onde consigo / pra que serve":"Ask: how to make / profit / price / where to get / what uses it"}</small></p>`}
const aiSpotA=sp=>`<a href="#grind-${sp.id}">${esc(sp.n)}</a>`;
function aGrind(q,P){if(!GG)return `<p>${P?"Os grindspots ainda estão carregando — tente de novo em um instante.":"Grindspots are still loading — try again in a moment."}</p>`;
  const ap=aiAP(q),reg=aiRegionIn(q);let L=GG.spots.map(sp=>[sp,gSilver(sp),gBs(sp)]);
  if(reg)L=L.filter(x=>x[0].r===reg);const cap=ap||(MYGEAR.ap||0);if(cap)L=L.filter(x=>x[2]&&x[2].ap<=cap);
  L.sort((a,b)=>b[1]-a[1]);if(!L.length)return `<p>${P?"Nenhum grindspot com esse filtro.":"No grindspot with that filter."}</p>`;
  return `<p>${P?"Melhores grindspots":"Best grindspots"}${reg?` ${P?"em":"in"} <b>${esc(reg)}</b>`:""}${cap?` ${P?"até":"up to"} <b>${cap} AP</b>${!ap&&MYGEAR.ap?` (${P?"seu AP":"your AP"})`:""}`:""} — ${P?"prata por hora com seus buffs":"silver per hour with your buffs"}:</p>
    <ol>${L.slice(0,6).map(([sp,s,b])=>`<li>${aiSpotA(sp)} — <b>${short(Math.round(s))}/h</b>${b?` <small>(AP ${b.ap})</small>`:""}</li>`).join("")}</ol>`}
function aSpot(sp,P){const D=sp.d.slice().sort((x,y)=>gRate(sp,y[1],y[2])*gPrice(y)-gRate(sp,x[1],x[2])*gPrice(x)).slice(0,8),b=gBs(sp);
  return `<p><b>${aiSpotA(sp)}</b> — ${esc(sp.r||"")}${b?` · AP ${b.ap}`:""} · <b>${short(Math.round(gSilver(sp)))}/h</b></p><ul>${D.map(d=>`<li>${esc(gName(d))}: ${num(gRate(sp,d[1],d[2]))}/h × ${short(Math.round(gPrice(d)))}</li>`).join("")}</ul><p><a href="#grind-${sp.id}">${P?"Abrir o grindspot ›":"Open the grindspot ›"}</a></p>`}
function aBoss(q,P){const want=aiBossIn(q),now=Date.now(),L=bossSpawns();
  const row=({b,t})=>`<li><b style="color:${b.c}">${esc(b.n)}</b> — ${esc(aiWhen(t,P))} (${t<=now?(P?"nasceu agora!":"up now!"):(P?"em ":"in ")+dur(t-now)})</li>`;
  const all=BOSS.filter(b=>(" "+norm(q)+" ").includes(" "+norm(b.n)+" "));
  if(want){const M=all.length>1?all.map(b=>L.find(x=>x.b.id===b.id)).filter(Boolean):L.filter(x=>x.b.id===want.id).slice(0,3);if(all.length>1)return `<p>${P?"Próximos":"Next"} (EU, ${P?"seu fuso":"your time zone"}):</p><ul>${M.map(row).join("")}</ul>`;return M.length?`<p>${P?"Próximos":"Next"} <b>${esc(want.n)}</b> (EU, ${P?"seu fuso":"your time zone"}):</p><ul>${M.map(row).join("")}</ul>`:`<p>${P?"Sem horário de":"No schedule for"} ${esc(want.n)}.</p>`}
  if(/\b(hoje|today|tonight|hj)\b/.test(norm(q))){const end=new Date();end.setHours(23,59,59,999);const T=L.filter(x=>x.t<=end.getTime());
    return T.length?`<p>${P?"Bosses de hoje que ainda vão nascer (EU, seu fuso):":"Today's bosses still to come (EU, your time zone):"}</p><ul>${T.map(row).join("")}</ul>`:`<p>${P?"Não nasce mais nenhum boss hoje.":"No more bosses today."}</p>`}
  const t0=L[0]&&L[0].t,first=L.filter(x=>x.t===t0),rest=L.filter(x=>x.t>t0).slice(0,4);
  return `<p>${P?"Próximos bosses (EU, seu fuso):":"Next bosses (EU, your time zone):"}</p><ul>${first.concat(rest).map(row).join("")}</ul><p><a href="#" data-aitab="Boss Timer">${P?"Abrir o Boss Timer ›":"Open the Boss Timer ›"}</a></p>`}
function aCoupons(P){if(!NEWS){loadNews();return `<p>${P?"Carregando os cupons — tente de novo em um instante.":"Loading the coupons — try again in a moment."}</p>`}
  const A=activeCoupons();if(!A.length)return `<p>${P?"Nenhum cupom ativo agora.":"No active coupons right now."}</p>`;
  return `<p>${P?"Cupons ativos (NA/EU) — clique para copiar:":"Active coupons (NA/EU) — click to copy:"}</p><ul>${A.map(c=>`<li><button class="aicode" data-copy="${esc(c.code)}">${esc(c.code)}</button> <small>${c.items.map(x=>esc(x[1]+"× "+x[2])).join(", ")}${c.exp?` · ${P?"vence em":"ends in"} ${dur(c.exp-Date.now())}`:""}</small></li>`).join("")}</ul>`}
function aEvents(P){if(!NEWS){loadNews();return `<p>${P?"Carregando os eventos — tente de novo em um instante.":"Loading the events — try again in a moment."}</p>`}
  const E=activeEvents();if(!E.length)return `<p>${P?"Nenhum evento ativo encontrado.":"No active events found."}</p>`;
  return `<p>${P?"Eventos acontecendo agora:":"Events going on now:"}</p><ul>${E.map(({p,s,i})=>`<li><a href="#ev-${esc(p.id)}-${i}">${esc(s.title)}</a> ${s.end?` — ${P?"acaba em":"ends in"} ${P?evLeft(s).replace("days","dias").replace("day","dia"):evLeft(s)}`:""}</li>`).join("")}</ul>`}
function aPatch(P){if(!NEWS){loadNews();return `<p>${P?"Carregando — tente de novo em um instante.":"Loading — try again in a moment."}</p>`}
  const L=latestNews(),row=x=>`<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>${x.desc||x.line?`<br><small>${esc(x.desc||x.line)}</small>`:""}</li>`;
  const G=L.length?L:(NEWS.patches||[]).slice(0,3);if(!G.length)return `<p>${P?"Sem patch notes no app.":"No patch notes in the app."}</p>`;
  return `<p>${P?"Últimas atualizações:":"Latest updates:"}</p><ul>${G.map(row).join("")}</ul><p><a href="#" data-aitab="Patch & Events">${P?"Abrir Patch & Events ›":"Open Patch & Events ›"}</a></p>`}
function aMe(P){const S=Object.entries(SKILLS||{}).filter(([,v])=>v),L=[];
  if(MYGEAR.ap)L.push(`AP <b>${MYGEAR.ap}</b>${MYGEAR.aap?` · AAP <b>${MYGEAR.aap}</b>`:""}${MYGEAR.dp?` · DP <b>${MYGEAR.dp}</b>`:""}`);
  if(S.length)L.push(S.map(([k,v])=>`${esc(LSKN[k]||k)} ${esc(typeof v==="number"?nToLv(v):v)}`).join(" · "));
  L.push(`Value Pack: <b>${settings.vp?(P?"sim":"yes"):(P?"não":"no")}</b>`);
  return `<p>${P?"Seu perfil no app:":"Your profile in the app:"}</p><ul>${L.map(x=>`<li>${x}</li>`).join("")}</ul>${!MYGEAR.ap&&!S.length?`<p><small>${P?"Preencha seu gear e life skills no perfil (👤).":"Fill in your gear and life skills in your profile (👤)."}</small></p>`:""}`}
/* most profitable things to craft with one skill (per item, the user's prices and Value Pack setting) */
const AISKILL=[["Cooking",/\b(cozinh\w*|culinaria|comida|cook\w*|food|meals?)\b/],["Alchemy",/\b(alquimia|alchemy|elixir\w*|potions?|pocoes?|brew\w*)\b/],["Processing",/\b(process\w*|heating|aquecer|chopping|grinding|drying|filtering)\b/]];
function aTop(q,P){const t=norm(q),sk=(AISKILL.find(([,re])=>re.test(t))||[])[0];
  if(!sk)return `<p>${P?"De qual life skill? Ex.: \"o que dá mais lucro cozinhar\", \"mais lucrativo de alquimia\".":"For which life skill? E.g. \"most profitable to cook\", \"most profitable alchemy\"."}</p>`;
  const tax=settings.vp?.845:.65,L=[];COST={};
  for(const k in DB){const r=recipe(k);if(!r||r.sk!==sk)continue;const m=mkt(k),sell=prices[k]||(m?m[0]:0);if(!sell||(!prices[k]&&(!m||m[1]<5)))continue; // needs some stock on the market
    const c=craftCost(k,new Set([k]));if(c==null)continue;L.push([k,sell*tax-c,c,sell])}
  L.sort((a,b)=>b[1]-a[1]);const best=L.filter(x=>x[1]>0).slice(0,8);
  if(!best.length)return `<p>${P?"Nada de":"Nothing in"} ${esc(sk)} ${P?"dá lucro com os preços de agora.":"makes a profit at today's prices."}</p>`;
  return `<p>${P?"O que mais dá lucro em":"Most profitable in"} <b>${esc(sk)}</b> ${P?"agora (por unidade":"right now (per item"}, ${settings.vp?(P?"com Value Pack":"with Value Pack"):(P?"sem Value Pack":"without Value Pack")}):</p>
    <ol>${best.map(([k,pr,c,sell])=>`<li>${aiI(k)} — <b class="aiok">+${aiS(pr)}</b> <small>(${P?"custo":"cost"} ${short(Math.round(c))} → ${P?"venda":"sells"} ${short(Math.round(sell))})</small></li>`).join("")}</ol>
    <p><small>${P?"Só conta itens com preço no mercado. Volume de venda não entra — confira o estoque antes de produzir muito.":"Only items with a market price. Sales volume isn't counted — check the stock before making a lot."}</small></p>`}
function aTax(P){const n=settings.vp?84.5:65;
  return `<p>${P?"Taxa do Central Market: <b>35%</b> do preço. Com Value Pack você ganha +30% em cima do que sobra, então fica com <b>84,5%</b> do valor; sem, <b>65%</b>.":"Central Market tax: <b>35%</b> of the price. A Value Pack adds 30% on top of what is left, so you keep <b>84.5%</b>; without one, <b>65%</b>."}</p>
    <p>${P?"No app você está":"In the app you're set to"} <b>${settings.vp?(P?"com Value Pack":"with Value Pack"):(P?"sem Value Pack":"without Value Pack")}</b> (${n}%) — ${P?"dá pra trocar no ⚙ / perfil.":"change it in ⚙ / profile."}</p>`}
const AIHELP=P=>(P?["Materiais pra 1000 Simple Cron Meal","Qual comida dá mais AP?","Melhor spot pra farmar Caphras","Dá pra ir em Orbita Castle com 1800 AP?","O que dá mais lucro cozinhar?","Bosses de amanhã","Quanto recebo vendendo 1b?","Tem cupom?"]:["Materials for 1000 Simple Cron Meal","Which food gives the most AP?","Best spot to farm Caphras","Can I grind Orbita Castle with 1800 AP?","Most profitable alchemy","Bosses tomorrow","How much do I get if I sell for 1b?","Any coupon codes?"]);
const aHelp=P=>`<p>${P?"Posso responder sobre:":"I can answer about:"}</p><div class="aichips">${AIHELP(P).map(x=>`<button data-aiask="${esc(x)}">${esc(x)}</button>`).join("")}</div>`;

/* ---- enhancement: cron stones, chances and Agris per level, gear family by gear family (only what we have) ---- */
const ELV=["PRI","DUO","TRI","TET","PEN","HEX","SEP","OCT","NOV","DEC"];
/* Cron Stones per attempt, by the level being attempted (PRI…DEC). Detailed tables (chance/stack/Agris) from the gear guides the
   user sent; the rest is crons only, from garmoth.com/cron-stones-cost (its "Base" column = attempt PRI, …, "NOV" = attempt DEC). */
const ENH=[{n:"Ekleta",kinds:["Ring","Earring","Necklace","Belt"],re:/\bekleta\b/,
  chance:[1.83,1.57,1.33,1.11,.91,.73,.58,.44,.31,.20],stack:[140,155,175,195,205,220,230,265,305,310],
  rate:[27.45,25.905,24.605,22.755,19.565,16.79,13.92,12.1,9.765,6.4],agris:[7,7,8,9,10,12,14,16,20,30],
  cron:[0,290,590,960,1150,1420,1590,1780,2790,3130]},
 {n:"Edana",kinds:["Helmet","Armor","Gloves","Shoes"],re:/\bedana\b|heavensmite|abyssveil|oathgrip|furystride/,
  names:{heavensmite:"Helmet",abyssveil:"Armor",oathgrip:"Gloves",furystride:"Shoes"},
  stack:[120,150,180,210,240,270,300,310,320,350],rate:[68.9,47.2,31.35,24.2,14.87,6.66,5.89,4.99,2.32,1.74],
  agris:[2,3,5,8,11,22,25,30,65,85],cron:[0,890,910,940,970,1320,1760,2250,2760,3280]}];
(()=>{const A=["Helmet","Armor","Gloves","Shoes"],W=["Weapon"],R=["Ring"],N=["Necklace"],B=["Belt"],E=["Earring"],AC=[...R,...N,...B,...E];
 const L=[ // [label, kinds, name regex, crons for PRI…DEC ("" = cron can't be used)]
  ["Apeiron",AC,"apeiron",",2160,2290,2490,2670,2820,2980,3050,3290,3620"],["Kharazad",AC,"kharazad",",120,280,540,840,1090,1480,1880,2850,3650"],
  ["Preonne",AC,"preonne",",360,670,990,1430,1890,2390,2690,2750,2810"],["Deboreka",AC,"deboreka","95,288,865,2405,11548"],
  ["Manos (gem)",R,"manos (ruby|topaz) ring","9,29,107,342,1173"],["Manos (gem)",N,"manos (diamond|emerald|ruby|sapphire|topaz) necklace","12,37,137,436,1497"],
  ["Manos (coral)",B,"manos \\w+ coral belt","37,112,336,934,4484"],["Manos (gem)",E,"manos (ruby|topaz) earring","7,22,82,261,896"],["Manos (gem)",E,"manos sapphire earring","9,29,107,342,1173"],
  ["Manos",AC,"manos","25,80,275,1100,2200"],["Tuvala",AC,"tuvala","10,20,40,60,120"],["Naru",AC,"naru","1,2,3,7"],["Geranoa",AC,"geranoa|loggia-geranoa","1,2,35,135,330"],["Loggia",AC,"loggia","1,1,5,20,65"],
  ["Tungrad",E,"tungrad|ethereal","47,142,427,1187,5699"],["Tungrad",[...R,...N,...B],"tungrad|ominous|asadal|lunar|river necklace|taebaek|turo","62,187,562,1562,7499"],
  ["Dawn / Black Distortion",E,"dawn earring|vaha|black distortion","62,187,562,1562,7499"],["Narc",E,"narc","37,112,337,937,4499"],
  ["Blue Whale / Khalk",E,"blue whale|khalk","22,67,202,562,2699"],["Red Coral",E,"red coral","7,22,82,262,899"],["Blue Coral",E,"blue coral","2,7,27,87,299"],
  ["Witch's",E,"witch","6,18,68,218,499"],["Mesto",E,"mesto|token of friendship","2,7,27,87,199"],["Ridell",E,"ridell","1,1,5,17,39"],
  ["Eye of the Ruins",R,"eye of the ruins","37,112,337,937,4499"],["Forest Ronaros",R,"ronaros","18,56,168,468,2249"],["Ocean Haze",R,"ocean haze","47,142,427,1187,5699"],
  ["Cadry",R,"cadry","24,74,275,874,2999"],["Crescent",R,"crescent guardian","24,74,224,625,2999"],["Rainbow Coral",R,"rainbow coral","13,39,119,331,1059"],
  ["Red Coral",R,"red coral","1,5,19,61,139"],["Blue Coral",R,"blue coral","2,7,27,87,199"],["Mark of Shadow",R,"mark of shadow","6,18,68,218,499"],["Kagtum",R,"kagtum","8,26,98,314,718"],
  ["Laytenn / Ogre",N,"laytenn|ogre","47,142,427,1187,5699"],["Serap's",N,"serap","24,74,224,625,2999"],["Sicil's",N,"sicil","29,89,269,749,3600"],
  ["Ancient Guardian's Seal",N,"ancient guardian","9,29,109,349,799"],["Bensho's",N,"bensho","4,14,54,174,399"],["Good Deeds",N,"good deeds","11,33,123,393,899"],
  ["Shultz",N,"shultz","6,18,68,218,499"],["Scarla",N,"scarla","2,7,27,87,199"],
  ["Basilisk's",B,"basilisk","37,112,337,937,4499"],["Centaurus",B,"centaurus","37,112,412,1312,4499"],["Orkinrad / Valtarra",B,"orkinrad|valtarra","47,142,427,1187,5699"],
  ["Ancient Weapon Core",B,"ancient weapon core","7,22,82,262,599"],["Shultz",B,"shultz","3,11,41,131,299"],["Tree Spirit",B,"tree spirit","18,56,168,468,1499"],
  ["Blackstar",W,"blackstar",",,100,591,3670"],["Blackstar",["Armor"],"blackstar",",,220,680,1350"],["Blackstar",A,"blackstar",",,190,570,980"],
  ["Labreska / Fallen God / Dahn / Ator",A,"labreska|fallen god|dahn|ator's",",1500,2100,2700,4000"],
  ["Giath / Red Nose / Bheg / Muskan",A,"giath|griffon|red nose|bheg|leebur|muskan",",,38,114,429"],["Dim Tree / Urugon",A,"dim tree|urugon",",,43,131,493"],
  ["Akum / Lemoria",A,"akum|lemoria",",,14,42,175"],["Tuvala",A,"tuvala",",,25,75,165"],["Naru",A,"naru",",,1,2,3"],
  ["Green armour",A,"agerian|fortuna|grunil|hercules|heve|rocaba|taritas|talis|zereth",",,10,31,54"],
  ["Manos clothes",["Armor","Clothes"],"manos( \\w+'s)? clothes",",,60,355,1680"],["Loggia clothes",["Armor","Clothes"],"loggia( \\w+'s)? clothes",",,20,120,525"],
  ["Geranoa clothes (Carta, Roroju, Gorgath…)",["Armor","Clothes"],"(carta|crio|gorgath|izaro|robeau|roroju|srulk)( \\w+'s)? clothes",",,35,210,950"],
  ["Sovereign",W,"sovereign",",320,560,780,970,1350,1550,2250,2760,3920"],["Godr-Ayed",W,"godr-ayed",",,620,980,1820"],
  ["Kzarka / Offin / Kutum / Nouver / Dragon Slayer",W,"kzarka|offin|kutum|nouver|dragon slayer",",,34,127,531"],
  ["Dandelion / Artina Sol",W,"dandelion|artina|resolute",",,40,146,611"],["Liverto",W,"liverto",",,37,89,393"],["Tuvala",W,"tuvala",",,25,75,165"],
  ["Green weapon",W,"ain|azwell|bares|elsh|kalis|krea|rosar|seleth|yuria",",,19,37,69"],["Naru",W,"naru",",,1,2,3"],
  ["Green accessory",AC,"bares|elisha|hesus|kalis|talis|yuria","1,1,1,4,9"]];
 /* life skill gear: fixed chances (no failstacks) and gems per attempt — grumpygreen.cricket life mastery guide, garmoth.com Preonne guide */
 const FX={Preonne:{fixed:[25,20,15,13,11,10,9,8.5,8,7.5],gems:[15,16,17,18,19,20,21,22,23,25],gem:"CBG",agris:[6,8,10,12,14,15,17,18,19,20]},
  Manos:{fixed:[75,45,30,15,5],gems:[10,11,13,16,20],gem:"CBG"},Geranoa:{fixed:[70,45,30,18,8],gems:[1,2,3,4,5],gem:"CBG"},Loggia:{fixed:[70,40,30,20,10],gems:[1,2,3,4,5],gem:"BG"},
  "Manos clothes":{fixed:[30,25,20,15,6],gems:[1,1,1,1,1],gem:"CBG"},"Geranoa clothes (Carta, Roroju, Gorgath…)":{fixed:[35,30,25,20,8],gems:[1,1,1,1,1],gem:"CBG"},
  "Loggia clothes":{fixed:[50,40,30,20,10],gems:[1,1,1,1,1],gem:"CBG"}};
 for(const [n,kinds,re,v] of L){const c=v.split(",").map(x=>x===""?null:+x);while(c.length<10)c.push(null);ENH.push(Object.assign({n,kinds,re:new RegExp("\\b("+re+")\\b"),cron:c},FX[n]||{}))}})();
const ACC={ring:"Ring",rings:"Ring",anel:"Ring",earring:"Earring",earing:"Earring",earrings:"Earring",brinco:"Earring",necklace:"Necklace",colar:"Necklace",belt:"Belt",cinto:"Belt",
  helmet:"Helmet",helm:"Helmet",capacete:"Helmet",elmo:"Helmet",armor:"Armor",armour:"Armor",chest:"Armor",armadura:"Armor",peitoral:"Armor",gloves:"Gloves",glove:"Gloves",luva:"Gloves",luvas:"Gloves",
  shoes:"Shoes",boots:"Shoes",bota:"Shoes",botas:"Shoes",sapato:"Shoes",sapatos:"Shoes",weapon:"Weapon",weapons:"Weapon",arma:"Weapon",armas:"Weapon",awakening:"Weapon",awak:"Weapon",
  clothes:"Clothes",roupa:"Clothes",roupas:"Clothes",vestimenta:"Clothes",despertar:"Weapon",sub:"Weapon",subweapon:"Weapon",secundaria:"Weapon",mainhand:"Weapon",main:"Weapon",principal:"Weapon",
  longsword:"Weapon",greatsword:"Weapon",scythe:"Weapon",shield:"Weapon",dagger:"Weapon",kunai:"Weapon",longbow:"Weapon",staff:"Weapon",blade:"Weapon",amulet:"Weapon"};
const ENHW=new RegExp(ENH.map(f=>f.re.source).join("|")); // any gear family we know (aiIntent)
const famFor=(t,kind)=>ENH.find(f=>f.re.test(t)&&(!kind||f.kinds.includes(kind)));
/* the player's saved gear (profile → Gear): slots hold [item id, level]; 16–25 = PRI…DEC */
const ESLOT={Helmet:["helmet"],Armor:["armor"],Gloves:["gloves"],Shoes:["shoes"],Weapon:["main","awak","sub"],Ring:["ring1","ring2"],Earring:["ear1","ear2"],Necklace:["neck"],Belt:["belt"]};
function myEq(kinds){const E=(MYGEAR&&MYGEAR.eq)||{},seen=new Set(),out=[];if(!GDB)return out;
  for(const k of kinds)for(const s of ESLOT[k]){const e=E[s],it=e&&GDB.it[e[0]];if(!it)continue;const key=e[0]+":"+e[1];if(seen.has(key))continue;seen.add(key);
    const nm=it[0];out.push({kind:k,name:nm,lv:+e[1]||0,fam:famFor(nm.toLowerCase(),k)})}return out}
const LSKW={cooking:"cooking",cook:"cooking",culinaria:"cooking",cozinha:"cooking",alchemy:"alchemy",alquimia:"alchemy",gathering:"gathering",coleta:"gathering",
  fishing:"fishing",pesca:"fishing",hunting:"hunting",caca:"hunting",processing:"processing",processamento:"processing",training:"training",treinamento:"training",
  trading:"trading",comercio:"trading",farming:"farming",fazenda:"farming",sailing:"sailing",navegacao:"sailing"};
function myClothes(sk){const S=(MYGEAR&&MYGEAR.life&&MYGEAR.life.sets)||{},out=[],seen=new Set();if(!LDB)return out;
  for(const k of sk?[sk]:Object.keys(S)){const e=S[k]&&S[k].eq&&S[k].eq.armor,it=e&&LDB.it[e[0]];if(!it||seen.has(e[0]+":"+e[1]))continue;seen.add(e[0]+":"+e[1]);
    out.push({kind:"Clothes",name:it[0],lv:+e[1]||0,fam:famFor(it[0].toLowerCase(),"Clothes")})}return out}
function lvLabel(lv){return !lv?"Base":lv<=15?"+"+lv:ELV[lv-16]}
const GEMN={BG:"Black Gem",CBG:"Concentrated Magical Black Gem"};
function fxTxt(f,i,P){if(!f.fixed||f.fixed[i]==null)return "";
  return ` · ${P?"chance fixa":"fixed chance"} <b>${f.fixed[i]}%</b> (${P?"sem failstack":"no failstacks"}) · ${f.gems[i]}× ${GEMN[f.gem]}${f.agris?` · ${f.agris[i]} Agris`:""}`}
/* one level of a family: "1,420 Cron Stones per attempt · base chance … · Agris" */
function enhLine(f,i,P){const c=f.cron[i];
  return `${c?`<b>${fmt(c)}</b> ${P?"Cron Stones por tentativa":"Cron Stones per attempt"}`:c===0?(P?"sem Cron Stones nesse nível":"no Cron Stones at this level"):(P?"não dá pra usar Cron Stones nesse nível":"Cron Stones can't be used at this level")}`+
    fxTxt(f,i,P)+(f.stack?` · ${f.chance?`${P?"chance base":"base chance"} ${f.chance[i]}% · `:""}${f.stack[i]} ${P?"de stack":"stacks"} → ${f.rate[i]}% · ${f.agris[i]} Agris`:"")}
function aEnhMine(e,P,to){const f=e.fam,acc=["Ring","Earring","Necklace","Belt","Clothes"].includes(e.kind);
  const head=`${P?"Seu":"Your"} <b>${esc(e.name)}</b> ${P?"está em":"is at"} <b>${lvLabel(e.lv)}</b>`;
  if(!f)return `<p>${head}. ${P?"Ainda não tenho a tabela de crons dessa peça.":"I don't have the cron table for this piece yet."}</p>`;
  let i=to!=null?to:e.lv>=16?e.lv-15:(acc||e.lv===15)?0:-1;
  if(i<0)return `<p>${head}. ${P?"Cron Stones só contam a partir do PRI (depois do +15).":"Cron Stones only apply from PRI on (after +15)."}</p>`;
  if(i>=ELV.length||(f.cron.slice(i).every(x=>x==null)&&!f.stack))return `<p>${head} — ${P?"já está no máximo.":"already maxed."}</p>`;
  return `<p>${head} → <b>${ELV[i]}</b>: ${enhLine(f,i,P)}.</p>`}
function aEnh(q,P){const t=aiFix(q).toLowerCase(),w=t.split(/[^a-z0-9+'-]+/);
  let kind=w.map(x=>ACC[x]).find(Boolean);const ed=ENH[1];if(!kind)kind=w.map(x=>ed.names[x]).find(Boolean);
  const fam=famFor(t,kind)||(!kind&&famFor(t));
  aEnh.ent=fam?fam.n:null;
  const lv=w.map(x=>ELV.indexOf(x.toUpperCase())).filter(i=>i>=0);
  const lvTo=lv.length>=2?lv[lv.length-1]:lv.length===1&&/\b(to|pra|para|pro)\b/.test(t)?lv[0]:null;
  if(!fam&&kind==="Clothes"){ // life skill clothes: the life gear saved on the profile, else the tables
    const sk=w.map(x=>LSKW[x]).find(Boolean),eq=myClothes(sk);if(eq.length)return eq.map(e=>aEnhMine(e,P,lvTo)).join("");
    const F=ENH.filter(f=>f.kinds.includes("Clothes"));
    return `<p>${P?"Crons por tentativa das roupas de life skill:":"Cron Stones per attempt for life skill clothes:"}</p><div class="tscroll"><table class="aitab"><tr><th></th>${[2,3,4].map(i=>`<th>${ELV[i-1]} → ${ELV[i]}</th>`).join("")}</tr>${F.map(f=>`<tr><td>${esc(f.n)}</td>${[2,3,4].map(i=>`<td><b>${fmt(f.cron[i])}</b></td>`).join("")}</tr>`).join("")}</table></div><p class="note">${P?"Salve seu life gear no perfil (Profile → Life gear) que eu digo o da sua roupa.":"Save your life gear on your profile (Profile → Life gear) and I'll tell you yours."}</p>`}
  if(!fam){ // no gear family named: use the gear saved on the profile
    const all=/\b(gear|equipamento|equipamentos|set)\b/.test(t)&&!kind,eq=myEq(kind?[kind]:all?Object.keys(ESLOT):[]);
    if(eq.length)return eq.map(e=>aEnhMine(e,P,lvTo)).join("");
    if(!kind&&!all)return null;
    return `<p>${P?"Me diga qual peça e o nível, por exemplo: <i>Deboreka Ring TRI pra TET</i> ou <i>Blackstar TET pra PEN</i>. Se você salvar seu gear no perfil (Profile → Gear → Save gear), eu leio de lá — aí é só perguntar \"quantas crons pro meu anel\".":"Tell me which piece and the level, e.g. <i>Deboreka Ring TRI to TET</i> or <i>Blackstar TET to PEN</i>. If you save your gear on your profile (Profile → Gear → Save gear) I'll read it from there — then just ask \"how many crons for my ring\"."}</p>`}
  const name=`${fam.n}${kind&&kind!=="Clothes"&&fam.kinds.length>1?" "+(kind==="Weapon"?(P?"(arma)":"weapon"):kind):""}`;
  // the level being attempted: "pen to hex" → HEX; "to hex" → HEX; "pen" + next/próximo → HEX; a single level otherwise → that level
  let to=null;if(lv.length>=2)to=lv[lv.length-1];else if(lv.length===1)to=/\b(next|proximo|proxima|from|de)\b/.test(t)&&!/\b(to|pra|para|pro|chances?)\b/.test(t)?lv[0]+1:lv[0];
  if(to!=null&&to>=0&&to<ELV.length){const i=to,C=fam.chance&&fam.stack;
    return `<p><b>${esc(name)}</b> ${i?ELV[i-1]+" → ":""}<b>${ELV[i]}</b>: ${enhLine(Object.assign({},fam,{stack:null}),i,P)}.${/\b(chances?|fail ?stacks?|stacks?)\b/.test(t)&&!fam.stack&&!fam.fixed?` ${P?"A chance dessa peça eu ainda não tenho.":"I don't have this piece's success chance yet."}`:""}</p>`+(fam.stack?`
      <p>${C?`${P?"Chance base":"Base chance"} <b>${fam.chance[i]}%</b> · `:""}${P?"com":"with"} <b>${fam.stack[i]}</b> ${P?"de stack":"stacks"}: <b>${fam.rate[i]}%</b> · <b>${fam.agris[i]}</b> Agris Essence.</p>`:"")}
  const C=!!fam.chance,S=!!fam.stack,X=!!fam.fixed,rows=ELV.map((_,i)=>i).filter(i=>S||fam.cron[i]!=null||(X&&fam.fixed[i]!=null));
  const row=i=>`<tr><td>${i?ELV[i-1]:"—"} → <b>${ELV[i]}</b></td><td><b>${fam.cron[i]==null?"—":fmt(fam.cron[i])}</b></td>${C?`<td>${fam.chance[i]}%</td>`:""}${S?`<td>${fam.stack[i]} → ${fam.rate[i]}%</td><td>${fam.agris[i]}</td>`:""}${X?`<td>${fam.fixed[i]}%</td><td>${fam.gems[i]}× ${fam.gem}</td>${fam.agris?`<td>${fam.agris[i]}</td>`:""}`:""}</tr>`;
  const head=`<tr><th>${P?"Nível":"Level"}</th><th>Crons</th>${C?`<th>${P?"Chance base":"Base chance"}</th>`:""}${S?`<th>Stack → chance</th><th>Agris</th>`:""}${X?`<th>${P?"Chance fixa":"Fixed chance"}</th><th>${P?"Gemas":"Gems"}</th>${fam.agris?"<th>Agris</th>":""}`:""}</tr>`;
  return `<p><b>${esc(name)}</b> — ${P?"Cron Stones por tentativa, nível a nível:":"Cron Stones per attempt, level by level:"}</p><div class="tscroll"><table class="aitab">${head}${rows.map(row).join("")}</table></div>${X?`<p class="note">${P?"Gear de life skill: chance fixa, failstack não conta. BG = Black Gem, CBG = Concentrated Magical Black Gem.":"Life skill gear: fixed chance, failstacks don't count. BG = Black Gem, CBG = Concentrated Magical Black Gem."}</p>`:""}`}

/* question → answer HTML (null = not understood); AILAST says what it answered about (tests/ai.mjs checks it) */
let AILAST=null;
function aiLast(){return AILAST}
function aiLang(q){return aiPT(q)?"pt":"en"} // for tests/ai.mjs
/* "upar meu coração do Vell" is about the item, not the boss */
const AIUP=/\b(upar|upo|evoluir|evoluo|melhorar|melhoro|aprimorar|upgrade|upgrading|enhance|grow|heart|coracao)\b/;
function aiAnswer(q){if(AIUP.test(norm(q))&&aiBossIn(q)&&!aiIntent(q)&&!aiItemIn(q,true)){AILAST={kind:"none",ent:null};return null}let h=aiAnswer1(q);const P=aiPT(q);
  if(h==null){const f=aiRespell(q);if(f){const g=aiAnswer1(f+(P?"  ":""));if(g!=null){const L=AILAST;if(P&&!aiPT(f)){const pt=aiAnswer1(f+" né");if(pt!=null)h=pt;else{h=g;AILAST=L}}else h=g;h=`<p><small>${P?"Entendi":"Read as"}: <i>${esc(f)}</i></small></p>`+h}}}
  if(h==null){h=aiList(q,P);if(h!=null)AILAST={kind:"list",ent:null}}
  if(AILAST.kind!=="chat")AICTX.q=q;return h}
function aiAnswer1(q){AILAST={kind:"none",ent:null};const P=aiPT(q),it=aiIntent(q),R=(kind,ent,h)=>{if(h!=null)AILAST={kind,ent};return h};
  if(it==="enhance"){aEnh.ent=null;const h=aEnh(q,P);if(h!=null)return R("enhance",aEnh.ent,h)} // crons per level (Ekleta so far); other gear → "not unlocked"
  {const m=it==="hello"||it==="thanks"?null:aiMore(q,P);if(m&&m.h!=null){if(m.ent){const n=m.ent,k=Object.keys(DB).find(x=>DB[x].n===n);if(k)AICTX.item=k}return R(m.kind,m.ent,m.h)}}
  if(it==="enhance")return null;
  if(it==="hello")return R("hello",null,`<p>${P?"Olá, aventureiro!":"Hello, adventurer!"}</p>${aHelp(P)}`);
  if(it==="thanks")return R("thanks",null,`<p>${P?"Disponha!":"Anytime!"}</p>`);
  if(it==="help")return R("help",null,aHelp(P));
  if(it==="coupons")return R("coupons",null,aCoupons(P));
  if(it==="patch")return R("patch",null,aPatch(P));
  if(it==="events")return R("events",null,aEvents(P));
  if(it==="boss"||(!it&&aiBossIn(q)&&!(aiWords(q).filter(x=>!AISTOP.has(x)).length>=2&&(k=>k&&norm(nm(k)).includes(norm(aiBossIn(q).n)))(aiItemIn(q,true))))){const b=aiBossIn(q);return R("boss",b&&b.n,aBoss(q,P))}
  if(it==="me")return R("me",null,aMe(P));
  if(it==="level"){const k=aiItemIn(norm(q).replace(/\b(beginner|iniciante|apprentice|aprendiz|skilled|habilidoso|professional|profissional|artisan|artesao|master|mestre|guru)\s*\d{1,3}\b/g," "));return R("level",k&&nm(k),aLevel(q,P))}
  if(it==="tax")return R("tax",null,aTax(P));
  if(it==="top")return R("top",null,aTop(q,P));
  if(it==="place"){const pl=aiPlaceIn(q);if(pl)return R("place",pl.name||(pl.node&&pl.node.n)||(pl.b&&pl.b.n)||(pl.sp&&pl.sp.n),aPlace(pl,P));if(/\b(grind|grinds|grindspots?|spots?|farmar|farm)\b/.test(norm(q)))return R("grind",null,aGrind(q,P))} // "where is X" for an item falls through to where-to-get
  const sp=aiSpotIn(q);
  if(it==="spot"&&sp)return R("spot",sp.n,aSpot(sp,P));
  if(it==="grind")return sp&&!aiAP(q)&&!aiRegionIn(q)?R("spot",sp.n,aSpot(sp,P)):R("grind",null,aGrind(q,P));
  let k=aiItemIn(q,!it)||(it?aiPickItem(aiFix(q)):null);
  if(!k&&it&&it!=="place"&&AICTX.item&&!aiWords(q).filter(x=>!AISTOP.has(x)&&!/^(e|and|o|a|isso|it|that)$/.test(x)).length)k=AICTX.item; // "e o lucro?" → the item asked about last
  if(!k){if(sp&&!it)return R("spot",sp.n,aSpot(sp,P));const pl=!it||it==="where"?aiPlaceIn(q):null;return pl?R("place",pl.name||(pl.node&&pl.node.n)||(pl.b&&pl.b.n)||(pl.sp&&pl.sp.n),aPlace(pl,P)):null}
  AICTX.item=k;const e=nm(k);
  if(it==="profit"){const parts=norm(q).split(/\s(?:ou|or|vs|versus|x)\s/);if(parts.length===2){const a=aiItemIn(parts[0]),b=aiItemIn(parts[1]);if(a&&b&&a!==b)return R("profit",nm(a),aProfit(a,P)+"<hr>"+aProfit(b,P))}return R("profit",e,aProfit(k,P))}
  if(it==="price"){const n=norm(q).match(/\b(\d[\d.,]*)\s*(k|x|un|units?|unidades?)?\b/);let qty=0;if(n){qty=+n[1].replace(/[.,]/g,"")*(n[2]==="k"?1000:1)}const lvl=/\b(pri|duo|tri|tet|pen|hex|sep|oct|nov|dec)\b/.exec(norm(q));return R("price",e,aPrice(k,P,0,qty)+(lvl?`<p>${P?`Esse preço é da peça <b>sem aprimorar</b>. O app não tem o preço do ${lvl[1].toUpperCase()}.`:`That is the price of the <b>unenhanced</b> piece. The app doesn't have the ${lvl[1].toUpperCase()} price.`}</p>`:""))}
  if(it==="usedin")return R("usedin",e,aUsed(k,P));
  if(it==="where"||it==="spot"||it==="place")return R("where",e,aWhere(k,P));
  if(it==="recipe")return R("recipe",e,aRecipe(k,P));
  return R("item",e,aItem(k,P))}

/* ---------- UI ---------- */
function aiBubble(who,html){const B=$("#aiB");B.insertAdjacentHTML("beforeend",`<div class="aim ${who}">${html}</div>`);B.scrollTop=B.scrollHeight;return B.lastElementChild}
function aiInit(){if(!AIAPP||document.getElementById("aiFab"))return;
  document.body.insertAdjacentHTML("beforeend",`<button id="aiFab" class="aifab" title="${AI_NAME}" aria-label="${AI_NAME}"><img src="icon-192.png" alt=""></button>
  <div id="aiPanel" class="aipanel" hidden role="dialog" aria-label="${AI_NAME}">
    <div class="aih"><img src="icon-192.png" alt=""><div><b>${AI_NAME}</b><small>The app's data + a free AI · Português / English</small></div><button class="x" id="aiX" aria-label="Close">✕</button></div>
    <div class="aib" id="aiB"></div>
    <form class="aii" id="aiF"><textarea id="aiQ" rows="1" maxlength="300" placeholder="${AIT.en.ph}"></textarea><button class="pri" aria-label="Send">➤</button></form>
  </div>`);
  $("#aiFab").addEventListener("click",()=>{const P=$("#aiPanel");P.hidden=!P.hidden;if(!P.hidden){if(typeof bsState==="function")bsState("open");if(!$("#aiB").children.length)aiBubble("ai",`<p>${esc(AIT.en.hello)}</p>${aHelp(false)}`);setTimeout(()=>$("#aiQ").focus(),30)}});
  $("#aiX").addEventListener("click",()=>{$("#aiPanel").hidden=true});
  $("#aiF").addEventListener("submit",e=>{e.preventDefault();aiSend()});
  $("#aiQ").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();aiSend()}});
  $("#aiB").addEventListener("click",e=>{const b=e.target.closest("[data-ailog]");if(b){aiLog(b);return}
    const a=e.target.closest("[data-aiask]");if(a){$("#aiQ").value=a.dataset.aiask;aiSend();return}
    const m=e.target.closest("[data-aimap]");if(m){const [kind,v]=m.dataset.aimap.split(/:(.*)/);
      if(kind==="region"){const names=v==="Edania"?["Inner Edania","Outer Edania"]:[v];openMap([],v,grindPts(GG.spots.filter(s=>names.includes(s.r))))}
      else if(kind==="node")openMap([+v||v],NODES[v]?NODES[v].n:v);
      else if(kind==="spot"){const sp=GG.spots.find(s=>String(s.id)===v);if(sp)openMap([],sp.n,grindPts([sp]))}
      else if(kind==="nodes")openMap((DB[v]||{}).nodes||[],nm(v));
      else if(kind==="fish")openMap([],nm(v),DB[v].fish||[]);
      else if(kind==="boss")openBossMap(v);return}
    const g=e.target.closest("[data-aigo]");if(g){location.hash=g.dataset.aigo;return}
    const t=e.target.closest("[data-aitab]");if(t){e.preventDefault();openTab(t.dataset.aitab)}})}
let aiBusy=false;
async function aiSend(){const t=$("#aiQ"),q=t.value.trim();if(!q||aiBusy)return;t.value="";aiBusy=true;const P=aiPT(q),L=P?AIT.pt:AIT.en;
  aiBubble("me",esc(q));if(typeof bsState==="function")bsState("think");const w=aiBubble("ai think",`<span>${L.think}</span><i class="dots"><i></i><i></i><i></i></i>`);
  await new Promise(r=>setTimeout(r,3000)); // 3 s of "Cooking…/Matutando…" so the Black Spirit's thinking animation plays out
  let html=null;await aiNeedText();if(aiIntent(q)==="enhance"){if(MYGEAR&&MYGEAR.eq&&!GDB)await loadGear();if(MYGEAR&&MYGEAR.life&&!LDB)await loadLife()}try{html=aiAnswer(q)}catch(e){html=null}
  let why="",src=html?"rules":"none",used=null;if(!html){const r=await aiFree(q);used=r.tools;if(r.html){html=r.html;src="ai"}else why=r.why}else aiTalk.push({role:"user",content:q},{role:"assistant",content:aiPlain(html)});
  if(typeof bsState==="function")bsState(html?"happy":"sad");
  if(html){w.className="aim ai";w.innerHTML=html}
  else{w.className="aim kn";w.innerHTML=`<div class="knh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h6M8 11h6"/></svg><b>${L.none}</b></div>${why?`<small>${(P?AIWHYP:AIWHY)[why]}</small>`:""}<small>${L.noneSub}</small>${aiHints(q,P)}<button data-ailog="${esc(JSON.stringify({q,lang:P?"pt":"en",intent:aiIntent(q)||""}))}">${L.log}</button>`}
  aiShareQ(w,q,src,used);aiBusy=false;$("#aiB").scrollTop=$("#aiB").scrollHeight}
async function aiLog(b){let d={};try{d=JSON.parse(b.dataset.ailog)}catch{}b.disabled=true;
  try{await api("ai-log",{q:d.q,lang:d.lang,tools:[{name:d.intent||"none",args:{}}],why:"unknown",ver:AIAPP.version,model:"rules"});b.outerHTML=`<small class="ok">${(d.lang==="pt"?AIT.pt:AIT.en).logged}</small>`}catch(e){b.disabled=false;b.title=e.message}}
/* App settings › Show Ancient Adventurer: kept on this computer; the main window and the overlay follow each other */
function aiShow(on){document.documentElement.classList.toggle("noai",!on);if(!on){const P=$("#aiPanel");if(P)P.hidden=true}else if(typeof bsInit==="function")bsInit()}
if(AIAPP){aiInit();if(LS.get("bdoct-noai",false))aiShow(false);
  const c=$("#setAi");if(c){c.checked=!LS.get("bdoct-noai",false);c.addEventListener("change",()=>{LS.set("bdoct-noai",!c.checked);aiShow(c.checked)})}
  addEventListener("storage",e=>{if(e.key!=="bdoct-noai")return;const on=!LS.get("bdoct-noai",false);if(c)c.checked=on;aiShow(on)});
  setTimeout(()=>{try{loadLife()}catch{}},3000)} // the life skill EXP tables, for level questions
function aiTestGear(eq,life){MYGEAR=Object.assign({},MYGEAR,{eq},life?{life}:{});return Promise.all([loadGear(),loadLife(),aiNeedText()]).then(()=>1)} // for tests/ai.mjs
