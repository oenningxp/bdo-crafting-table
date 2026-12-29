/* ================= Ancient Adventurer: what to craft with the weight you have =================
   "tenho 3000lt, quero deixar fazendo alchemy pra ir dormir, so com o que da pra comprar agora, purified water eu tenho"
   "how many beers can i make with 2400 LT" */
const APL_LT=/\b(\d[\d.,]*)\s*(k|mil)?\s*(?:de\s+)?(?:lt|lts|peso|weight)\b/,APL_AFK=/\b(dormir|afk|sleep\w*|overnight|a noite toda|noite inteira|deixar (fazendo|craftando|cozinhando|processando|rodando)|leave (it )?(crafting|cooking|running)|while i (sleep|m away|am away))\b/,
  APL_HAVE=/\b(tenho|temos|ja tenho|sobrando|sobra|abundan\w*|de sobra|estocad\w*|i have|i ve got|have|got|plenty|stocked)\b/;
function aplLt(q){const t=String(q).toLowerCase(),m=APL_LT.exec(t);if(m){const s=m[1].replace(/[.,](?=\d{3}\b)/g,"").replace(",","."),n=+s*(m[2]?1000:1);return n>0?n:0}return 0}
/* items the player says they already have: looked for only in the sentence (or bracket) that says so */
function aplHave(q,uses){const S=new Set();for(const part of String(q).split(/[();!?\n]+|\.(?!\d)/)){const bits=part.split(/,(?!\d)|\s(?:mas|but)\s/i);
  bits.forEach((bit,i)=>{const t=aiFix(bit);if(!APL_HAVE.test(t)||APL_LT.test(bit.toLowerCase()))return;const back=/\b(isso|essa|esse|essas|esses|that|it|those|them)\b/.test(t)&&i?bits[i-1]:null; // "purified water ..., isso eu tenho"
    for(const b of back?[back]:bit.split(/\s(?:e|and)\s/i)){const k=aiItemIn(b);if(k&&uses.has(k))S.add(k)}})}return S}
/* where an ingredient comes from right now: {c: unit cost, n: how many there are, from, own: how many the player has}, or null.
   have: a Set (has plenty) or a Map item → amount; mk: the market only, no NPC */
function aplGet(id,have,mk){const own=have.has(id)?have.get?have.get(id):Infinity:0;if(own===Infinity)return {c:0,n:Infinity,from:"have",own};
  const v=mk?0:vendorPrice(id),m=mkt(id);if(v)return {c:prices[id]||v,n:Infinity,from:"npc",own};if(m&&m[1]>0)return {c:prices[id]||m[0],n:m[1]+own,from:"market",own};return own?{c:0,n:own,from:"have",own}:null}
/* the best way to get one ingredient slot among its alternatives: many of them first, then the cheapest */
function aplPick(x,have,mk,used){let b=null;for(const k of [x[0],...(x[2]||[])]){if(used&&used.has(k))continue;const g=aplGet(k,have,mk),kw=wtOf(k);if(!g||!kw)continue;const n=Math.floor(g.n/x[1]);if(!b||n>=1&&(b.n<1||Math.min(n,3000)*1e9-g.c>Math.min(b.n,3000)*1e9-b.c))b={k,q:x[1],c:g.c,from:g.from,own:g.own,s:g.n,n,w:kw}}return b&&b.n>=1?b:null}
/* an ingredient made first, from things that can all be got now (one step, no deeper): {k, r, out, subs, n: how many can be made} or {miss} */
function aplMake(id,have,mk){let best=null,miss=null;for(const r of DB[id].r||[]){if(!/^(Cooking|Alchemy|Processing)$/.test(r.sk)||r.self||r.fx||r.pt==="Guild Processing"||/^Imperial/.test(r.pt||"")||r.i.some(x=>x.en))continue;const lv=SKILLS[r.sk.toLowerCase()];if(lv&&r.lv&&lvToN(r.lv)>lv)continue;
    const out=outPer(r),subs=[];let n=Infinity,c=0,bad=null;for(const x of r.i){const b=aplPick(x,have,mk);if(!b){bad=x[0];break}subs.push(b);n=Math.min(n,b.n*out);c+=b.c*b.q/out}
    if(bad){miss=miss||bad;continue}if(!best||n>best.n&&best.n<3000||n>=3000&&c<best.c)best={k:id,r,out,subs,n,c}}
  return best||(miss?{miss}:null)}
/* the most crafts of one recipe that fit the weight, the stock and the time. {miss} = an ingredient nobody sells now.
   o: mk = market only, deep = make first what is missing or scarce, time = seconds there are, secs = seconds per craft of each skill */
function aplPlan(id,lt,have,o={}){const r=recipe(id);if(!r||r.i.some(x=>x.en))return null;const m=mkt(id),sell=prices[id]||(m?m[0]:0);if(!sell)return null;
  const out=outPer(r),L=[],used=new Set(),need={},S={},secs=o.secs||{},s1=+secs[r.sk.toLowerCase()]||0;let w=0,per=s1,cap=Infinity,by=null;
  const add=(b,q)=>{need[b.k]=(need[b.k]||0)+q;S[b.k]=b};
  for(const x of r.i){let b=aplPick(x,have,o.mk,used),why=x[0];
    if(o.deep&&(!b||b.n<1000)){for(const k of [x[0],...(x[2]||[])]){if(used.has(k)||!wtOf(k)||k===id)continue;const M=aplMake(k,have,o.mk);if(!M)continue;if(M.miss){if(k===x[0])why=M.miss;continue}if(M.subs.some(z=>z.k===id))continue;const n=Math.floor(M.n/x[1]);if(n>=1&&(!b||n>b.n))b={k,q:x[1],c:M.c,from:"make",own:0,n,w:wtOf(k),mk:M}}}
    if(!b)return {miss:why};w+=b.w*b.q;used.add(b.k);L.push(b);
    if(b.mk){for(const z of b.mk.subs)add(z,z.q*b.q/b.mk.out);per+=b.q/b.mk.out*(+secs[b.mk.r.sk.toLowerCase()]||0)}else add(b,b.q)}
  for(const k in need){const n=Math.floor(S[k].s/need[k]+1e-9);if(n<cap){cap=n;by=k}}
  let fit=Math.floor(lt/Math.max(w,wtOf(id)*out)+1e-9),lim=null;if(o.time&&s1){const t=Math.floor(o.time/per);if(t<fit){fit=t;lim="time"}}const c=Math.min(fit,cap);if(c<1)return null;
  let cost=0,exp=(r.exp||0)*c;for(const k in need)cost+=Math.max(0,need[k]*c-(S[k].own||0))*S[k].c;
  const steps=L.filter(b=>b.mk).map(b=>{const n=Math.ceil(b.q*c/b.mk.out);if(b.mk.r.sk===r.sk)exp+=(b.mk.r.exp||0)*n;return {k:b.k,n,want:b.q*c,r:b.mk.r,subs:b.mk.subs,w:b.mk.subs.reduce((a,z)=>a+z.w*z.q,0)*n}});
  const total=out*sell*(settings.vp?.845:.65)*c-cost;return {id,c,out,L,w,steps,net:total/c,cost,total,by:cap<fit?by:lim,sec:s1?per*c:0,xp:exp,exp:r.exp||0,stock:m?m[1]:0}}
function aiPlan(q,P){const t=aiFix(q),sk=(AISKILL.find(([,re])=>re.test(t))||[])[0],afk=APL_AFK.test(t),asked=aplLt(q);if(!asked&&!(afk&&sk))return null;
  const say=(e,h)=>AIM("plan",e,h),lt=asked||ltFree()||2000,ltT=fmtLT(lt),uses=new Set();for(const k in DB){const r=recipe(k);if(r&&(!sk||r.sk===sk))for(const x of r.i){uses.add(x[0]);for(const a of x[2]||[])uses.add(a)}}
  const have=aplHave(q,uses);
  /* one item: how many fit */
  if(!sk||!afk){const k=aiItemIn(q)||aiItemIn(q.replace(/(\w{3,})s\b/g,"$1"));if(k&&recipe(k)&&!have.has(k)&&/\b(quant\w*|how many|cabe\w*|fits?|maximo|max|carreg\w*|carry|da pra fazer|consigo fazer|can i (make|craft|cook))\b/.test(t)){const f=fitLt(k,lt);if(f&&f.q)
      return say(nm(k),`${aiI(k)}<p>${P?`Com <b>${ltT}</b> livres você carrega os ingredientes de <b>${fmt(f.crafts)} crafts</b> (≈${fmt(f.q)} feitos).`:`With <b>${ltT}</b> free you can carry the ingredients for <b>${fmt(f.crafts)} crafts</b> (≈${fmt(f.q)} made).`}</p>${aiUL(calc(k,f.q,new Set()).kids.map(x=>`${fmt(x.qty)}× ${aiI(x.id)}`))}${aiSmall(P?"Na página do item, preencha \"Weight limit (LT)\" para mudar os números.":"On the item's page, fill in \"Weight limit (LT)\" to change the numbers.")}`)}
    if(!sk)return null}
  if(!MARKET)return say(null,`<p>${P?"Os preços do market ainda estão carregando. Pergunte de novo daqui a pouco.":"Market prices are still loading. Ask again in a moment."}</p>`);
  const all=[],long=[],gone={};
  for(const k in DB){const r=recipe(k);if(!r||r.sk!==sk||(sk!==SK_PRO&&r.pt)||r.fx||/lightstone/.test(k))continue;const x=aplPlan(k,lt,have,{deep:1});if(!x)continue;if(x.miss){gone[x.miss]=(gone[x.miss]||0)+1;continue}if(x.total>0)all.push(x);if(x.c>=500&&x.total>-.2*x.cost)long.push(x)}
  /* a batch to leave running has to be a real batch: a handful of rare crafts is over in a minute */
  const big=all.filter(x=>x.c>=500),L=big.length?big:all;L.sort((a,b)=>b.total-a.total);const T=L.slice(0,5),fill=T.length&&T[0].c<1000&&T[0].by?long.filter(x=>!T.includes(x)).sort((a,b)=>b.total-a.total).slice(0,3):[],dry=Object.entries(gone).sort((a,b)=>b[1]-a[1]).slice(0,3),haveT=[...have].map(nm).join(", ");
  if(!T.length)return say(null,`<p>${P?`Com ${ltT} e o que há agora no market e nos NPCs, nada de ${sk} dá lucro.`:`With ${ltT} and what the market and NPCs have right now, nothing in ${sk} makes a profit.`}</p>`);
  const a=T[0],from={have:P?"você tem":"you have it",npc:"NPC",market:"market",make:P?"faça antes":"make it first"};
  return say(nm(a.id),`<p>${P?`Com <b>${ltT}</b>${asked?"":" (não vi seu peso na pergunta)"}, só com ingredientes disponíveis agora${haveT?` e contando a <b>${esc(haveT)}</b> que você tem`:""}, o melhor de <b>${esc(sk)}</b> é:`:`With <b>${ltT}</b>${asked?"":" (your question didn't say how much)"}, using only ingredients available now${haveT?` and the <b>${esc(haveT)}</b> you have`:""}, the best in <b>${esc(sk)}</b> is:`}</p>
  ${aiI(a.id)}<p><b>${fmt(a.c)} crafts</b> (≈${fmt(Math.floor(a.c*a.out))} ${P?"feitos":"made"}) · ${P?"lucro":"profit"} ≈ <b class="aiok">+${short(Math.round(a.total))}</b></p>
  <p>${P?"Leve":"Bring"} (${fmtLT(a.w*a.c)}):</p>${aiUL(a.L.map(b=>`${fmt(b.q*a.c)}× ${aiI(b.k)} <small>${from[b.from]}${b.from==="market"?` (${fmt(b.n===Infinity?0:mkt(b.k)[1])} ${P?"à venda":"for sale"})`:""}</small>`))}${a.steps.map(z=>`<p>${P?"Antes, faça":"First make"} <b>${fmt(z.want)}× ${esc(nm(z.k))}</b> (${fmt(z.n)} crafts, ${esc(z.r.pt||z.r.sk)}): ${z.subs.map(y=>`${fmt(y.q*z.n)}× ${esc(nm(y.k))}`).join(", ")}</p>`).join("")}${a.by?aiSmall(`${P?"O que limita é o estoque de":"The limit is the stock of"} ${esc(nm(a.by))}, ${P?"não o peso.":"not the weight."}`):""}
  ${T.length>1?`<p>${P?"Outras opções:":"Other options:"}</p>${aiUL(T.slice(1).map(x=>`${aiI(x.id)} ${fmt(x.c)} crafts, <b class="aiok">+${short(Math.round(x.total))}</b>${x.steps.length?` <small>(${P?"faça antes":"make first"}: ${x.steps.map(z=>esc(nm(z.k))).join(", ")})</small>`:""}${x.by?` <small>(${P?"limitado por":"limited by"} ${esc(nm(x.by))})</small>`:""}`))}`:""}
  ${T[0].c<1000&&T[0].by?`<p>${fill.length?(P?"Isso acaba rápido. Para a noite toda, estes enchem mais o peso:":"That is over quickly. For the whole night, these fill more of the weight:"):(P?`Isso acaba rápido, e agora nada de ${sk} com tudo disponível enche os ${ltT} sem prejuízo.`:`That is over quickly, and right now nothing in ${sk} with everything available fills ${ltT} without a loss.`)}</p>${fill.length?aiUL(fill.map(x=>`${aiI(x.id)} ${fmt(x.c)} crafts (${fmtLT(x.w*x.c)}), <b class="${x.total>0?"aiok":"aino"}">${x.total>0?"+":"−"}${short(Math.round(Math.abs(x.total)))}</b>: ${x.L.map(b=>`${fmt(b.q*x.c)}× ${esc(nm(b.k))}`).join(", ")}`)):""}${dry.length?`<p>${P?"O que mais está faltando no market:":"What the market is missing most:"} ${dry.map(([k,n])=>`${aiI(k)} <small>(${n} ${P?"receitas":"recipes"})</small>`).join(" ")}</p>`:""}`:""}
  <p><a href="#afk">${P?"Comparar tudo no AFK Planner ›":"Compare them all in the AFK Planner ›"}</a></p>
  ${aiSmall(P?`Preços e estoque do market EU, atualizados ${ago(MARKET.t).replace("just now","agora").replace(/(\d+) min ago/,"há $1 min").replace(/(\d+) h ago/,"há $1 h")}. O lucro supõe vender tudo pelo preço base; vender muito pode demorar.`:`EU market prices and stock, updated ${ago(MARKET.t)}. The profit assumes everything sells at base price; a big batch can take a while.`)}`)}
