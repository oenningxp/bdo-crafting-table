/* ================= GAME DATA (read from the game client with bdo-data-extractor) ================= */
const GT={ALCHEMY:["Alchemy","","Alchemy (Alchemy Tool in a residence)"],SIMPLE_ALCHEMY:["Alchemy","Simple Alchemy","Processing — Simple Alchemy"],ROYALGIFT_ALCHEMY:["Alchemy","Imperial Alchemy Box","Imperial Delivery — Alchemy box"],
  COOK:["Cooking","","Cooking (Cooking Utensil in a residence)"],SIMPLE_COOK:["Cooking","Simple Cooking","Processing — Simple Cooking"],ROYALGIFT_COOK:["Cooking","Imperial Cooking Box","Imperial Delivery — Cooking box"],
  HEAT:["Processing","Heating"],DRY:["Processing","Drying"],GRIND:["Processing","Grinding"],SHAKE:["Processing","Shaking"],FIREWOOD:["Processing","Chopping"],THINNING:["Processing","Filtering"],CRAFT:["Processing","Manufacture"],GUILD:["Processing","Guild Processing"],HOUSE:["Craft House",null],EXCHANGE:["Exchange",null]};
const GCAT={Potion:"Potion",Cook:"Dish",Etc:"Material",Mine:"Ore",Wood:"Wood",Fish:"Fish",Leather:"Hide & Leather",Seed:"Seed",Jewel:"Magic Crystal",SpecialGoods:"Special",Housing:"Furniture",Vehicle:"Mount, Ship & Wagon",Armor:"Armor",MainWeapon:"Weapon",SubWeapon:"Sub-weapon",Accessory:"Accessory",PearlGoods:"Pearl Item",BlackStone:"Black Stone"};
const GEN_IDS=new Set([...Object.values(GENERIC),"Plywood (any)","Coral (any)"].map(slug));
let GAME=null;const NODES={},NODE_ITEMS={};let GG=null,VNPC={},GSRC={},GZ=[],BISL={},QPIN={};
/* keep the "any meat / any cereal" groups from our checked recipes: the game file only names one example item */
function transplant(ins,cur){const used=new Set();
  ins.forEach(m=>{const k=cur.i.findIndex((c,ix)=>!used.has(ix)&&c[0]===m[0]);if(k>=0){used.add(k);m.ok=1}});
  ins.forEach(m=>{if(m.ok){delete m.ok;return}const k=cur.i.findIndex((c,ix)=>!used.has(ix)&&c[1]===m[1]&&GEN_IDS.has(c[0]));
    if(k>=0){used.add(k);const rep=m[0];m[0]=cur.i[k][0];m[2]=[...new Set([rep,...(m[2]||[])])]}})}
const RSK={Alchemy:0,Cooking:0,Processing:1,"Craft House":2};
function sortR(it){if(!it.r)return;const main=it.r[0]&&it.r[0].sk;
  const bad=r=>r.i.reduce((s,x)=>s+((x[2]||[]).length>20?1:0),0);
  it.r.sort((a,b)=>(a.self||0)-(b.self||0)||bad(a)-bad(b)||(a.g?0:1)-(b.g?0:1)||RSK[a.sk]-RSK[b.sk]||a.i.length-b.i.length)}
function mergeGame(g){
  GAME=g;const byName={},byGid={};
  /* the treasures and pieces of the Treasure Codex that the game file pack leaves out get a page too */
  for(const [i,n] of Object.entries(CDT.names))if(!g.items[i]&&/^\d+$/.test(i)){const t=CDT.list.find(t=>String(t.g)===i),k=CDT.list.flatMap(t=>t.keys.map(x=>[t,x])).find(([,x])=>String(x.i)===i);
    g.items[i]={n,g:3,c:"Etc",ic:1,d:t?t.d:"",xs:t?[t.how||"Made from its pieces — see the Treasure Codex on Home"]:k?[k[1].w,`Piece of ${k[0].n} — see the Treasure Codex on Home`].filter(Boolean):[]}}
  const byAlias={};for(const id in BASE){const it=BASE[id];if(it.gid)byGid[it.gid]=id;byName[norm(it.n)]??=id;(it.a||[]).forEach(a=>byAlias[norm(a)]??=id)}
  const outs=new Set(g.recipes.map(r=>r[0]));
  const gids=Object.keys(g.items).map(Number).sort((a,b)=>(outs.has(b)-outs.has(a))||a-b);
  const G2ID={},taken={},pre={};
  /* exact names first, old names (aliases) only for what is left */
  for(const gid of gids){const c=byGid[gid]||byName[norm(g.items[gid].n)];if(c&&!taken[c]&&(byGid[gid]||!BASE[c].gid)){pre[gid]=c;taken[c]=1}}
  for(const gid of gids){if(pre[gid])continue;const c=byAlias[norm(g.items[gid].n)];if(c&&!taken[c]&&!BASE[c].gid){pre[gid]=c;taken[c]=1}}
  const OZS=new Set([...(g.gz||[]).flatMap(z=>z.l),...((g.gg&&g.gg.spots)||[]).flatMap(sp=>sp.ol||[])]);
  for(const gid of gids){const x=g.items[gid];let id=pre[gid];
    if(!id){id=slug(x.n);if(taken[id]||(BASE[id]&&BASE[id].gid&&BASE[id].gid!==gid))id+="-"+gid}
    taken[id]=1;G2ID[gid]=id;GID2[gid]=id;
    const it=BASE[id]??={n:x.n,c:"",s:"v",ob:[]};
    if(it.n!==x.n){it.a=it.a||[];if(!it.a.includes(it.n))it.a.push(it.n);it.n=x.n}
    it.gid=gid;it.gr=Math.min(x.g||0,4);it.s="v";it.gm=x;if(x.d)it.d=x.d;it.noic=!x.ic;
    if(!it.c||it.c==="Material")it.c=x.ms||GCAT[x.c]||"Other"}
  /* recipes */
  /* enhanced gear keeps its level in the top byte of the id; an item missing from the pack still shows, by its id */
  const ref=(a,keep)=>{const b=a%16777216;if(G2ID[a]||G2ID[b])return G2ID[a]||G2ID[b];if(!keep)return null;
    const id="item-"+b;BASE[id]??={n:`Item #${b} (not in the game data yet)`,c:"Other",s:"v",ob:[],gid:b,noic:true,gm:{n:"",c:""}};return G2ID[b]=id};
  const GR={};for(const [o,t,s,ins,q,f] of g.recipes)(GR[o]??=[]).push([t,s,ins,q,f]);
  for(const [gs,list] of Object.entries(GR)){const id=G2ID[gs];if(!id)continue;const it=BASE[id];
    if(list.length>40&&list.every(x=>/^(COOK|ALCHEMY)$/.test(x[0]))){it.fail=1;continue}
    /* e.g. Shining Powder: the game lists the recipes that can drop it — it is a byproduct, not something you craft */
    if(list.every(x=>/^(COOK|ALCHEMY)$/.test(x[0]))&&(g.items[gs]||{}).byp){it.byp=g.items[gs].byp;it.r=(it.r||[]).filter(r=>!/^(Cooking|Alchemy)$/.test(r.sk)||r.pt);continue}
    const old=it.r||[],sks=new Set(),nr=[];
    for(const [t,s,ins,q,f] of list){const [sk,pt0,txt]=GT[t]||["Processing",t];const pt=pt0===null?s:pt0;sks.add(sk);
      const cur=old.find(r=>r.sk===sk&&(r.pt||"")===pt);
      const i=ins.map(([a,q,alts])=>{const m=[ref(a,true),q];if(a>=16777216)m.en=Math.floor(a/16777216);if(alts&&alts.length)m.push(alts.map(x=>ref(x)).filter(Boolean));return m});
      if(cur)transplant(i,cur);
      nr.push({sk,t:txt||(sk+" — "+pt),lv:cur?cur.lv||"":"",pt,exp:cur&&cur.exp||0,o:q||cur&&cur.o||1,fx:!!f,i,g:1,by:cur&&cur.by?cur.by.slice():undefined,self:i.some(m=>m[0]===id)?1:0})}
    const sig=r=>r.i.map(x=>x[0]+":"+x[1]).sort().join(),have=new Set(nr.map(sig));
    it.r=[...nr,...old.filter(r=>!sks.has(r.sk)&&!have.has(sig(r)))];sortR(it)}
  /* byproducts, vendors, gathering, nodes */
  for(const gid of gids){const id=G2ID[gid],it=BASE[id],x=g.items[gid],ob=[];
    if(x.byl)it.byL=x.byl.map(([l,L])=>[l,L.map(b=>G2ID[b]).filter(Boolean)]);
    if(x.by){it.byOf=x.by.map(b=>G2ID[b]).filter(Boolean);it.byOf.forEach(src=>(BASE[src].r||[]).forEach(r=>{if(r.g&&r.sk!=="Craft House"){r.by=r.by||[];if(!r.by.includes(id))r.by.push(id)}}))}
    if(x.gf&&x.gf.length)ob.push("Gathered from: "+x.gf.slice(0,14).join(", ")+(x.gf.length>14?` and ${x.gf.length-14} more`:""));
    if(x.xs)x.xs.forEach(t=>ob.push(t));
    if(x.qr){const L=x.qr.filter(q=>q[0]),more=(x.qr.find(q=>!q[0])||[0,0,0])[2]+Math.max(0,L.length-6);
      L.slice(0,6).forEach(q=>{const t=`Quest reward: ${q[0]}${q[2]>1?` (×${q[2]})`:""}${q[1]?` — ${q[1]}`:""}`;ob.push(t);if(q[3])(QPIN[id]??={})[t]=q[3]});if(more>0)ob.push(`…and ${more} more quest${more>1?"s":""} reward it`)}
    if(x.v)ob.push("Sold by NPC vendors"+(x.bp?` — ${Math.round(x.bp).toLocaleString("en-US")} silver each`:""));
    if(it.fail)ob.push("Result of a failed Cooking/Alchemy attempt");
    if(it.byp&&!(it.ob||[]).some(o=>/byproduct/i.test(o)))ob.push(`Byproduct of ${it.byp} — a chance on every successful ${it.byp.toLowerCase()} craft`);
    if(x.fs&&x.fs.length){it.fish=x.fs;ob.push("Fishing — see the fishing spots below")}
    if(!(x.gs&&x.gs.length)&&OZS.has(+gid))ob.push("Drops while grinding — see below");
    if(x.gs&&x.gs.length&&g.grind){it.grind=x.gs.map(i=>g.grind[i]).filter(Boolean);ob.push("Drops while grinding — see the grindspots below")}
    if(x.gn&&x.gn.length){it.nodes=x.gn;x.gn.forEach(k=>(NODE_ITEMS[k]??=[]).push(id))}
    if(ob.length){it.ob=[...ob,...(it.rule?[]:(it.ob||[]).filter(o=>!ob.includes(o)))];it.rule=false}}
  for(const [k,n,kind,main,x,z,l,cp] of g.nodes)NODES[k]={k,n,kind,main,x,z,l,cp};
  /* NPC vendors from the game files: who sells the item and where they stand */
  if(g.gsrc)GSRC=g.gsrc;
  if(g.barter){BISL=g.barter.islands;for(const t of g.barter.t){const a=G2ID[t[1]],b=G2ID[t[3]];if(!a||!b||!BASE[a]||!BASE[b])continue;const u=[t[0],a,t[2],b,t[4]];(BASE[a].bg??=[]).push(u);(BASE[b].bt??=[]).push(u)}
    for(const it of Object.values(BASE))if(it.bt&&!(it.ob||[]).some(o=>/^Barter/.test(o)))(it.ob??=[]).push("Barter — see the trades below")}
  if(g.vendors){VNPC=g.vendors.npcs;for(const [gid,ids] of Object.entries(g.vendors.items)){const id=G2ID[gid];if(id&&BASE[id])BASE[id].vd=ids}}
  /* garmoth community grind data: items/hour per spot */
  GZ=g.gz||[];
  if(g.gg&&g.gg.spots){GG=g.gg;for(const sp of GG.spots){sp.bs=sp.b>=0&&g.grind?g.grind[sp.b]:null;if(sp.bs&&sp.mt&&!sp.lo)sp.bs.mt=sp.mt;sp.f=GG.from;sp.to=GG.to}GG.g2id=G2ID;linkGG();liveGG()}
  /* "Mining", "Farming"… → "Mining · <nearby town node>" */
  for(const n of Object.values(NODES))if(!n.main){const p=(n.l||[]).map(k=>NODES[k]).find(q=>q&&q.main);if(p)n.n=p.n+" · "+n.n}
  /* "any …" ingredients become real items with a swap button */
  const byN={};for(const id in BASE)if(BASE[id].gm)byN[BASE[id].n]??=id;
  const GMEM={};
  for(const [gname,[label,names]] of Object.entries(GROUPS)){const gid=slug(gname);let mem;
    if(names)mem=names.map(n=>byN[n]).filter(Boolean);
    else if(gname==="Dried Fish (any)")mem=Object.keys(BASE).filter(id=>BASE[id].gm&&/^Dried /.test(BASE[id].n)&&BASE[id].gm.ms==="Seafood").sort((a,b)=>BASE[a].n.localeCompare(BASE[b].n));
    else mem=Object.keys(BASE).filter(id=>BASE[id].fish&&(BASE[id].gr||0)<=1).sort((a,b)=>BASE[a].n.localeCompare(BASE[b].n));
    if(mem.length)GMEM[gid]={label,mem}}
  window.GMEM=GMEM;
  /* in cooking and alchemy the game takes any item of a substitution group (bdocodex "Possible substitution"): a recipe that
     names one cabbage / one blood / one meat… gets the group, keeping the named item as the default. Not for what is made in the
     Processing window (Simple Cooking, Simple Alchemy, boxes): there only the exact item works (Citron Tea fails with Pistachio) */
  const BLG={};for(const g in GMEM)GMEM[g].mem.forEach(m=>BLG[m]??=g);
  for(const id in BASE)(BASE[id].r||[]).forEach(r=>{if(r.pt||!/^(Cooking|Alchemy)$/.test(r.sk))return;
    r.i.forEach(x=>{const g=BLG[x[0]];if(!g||x.grp||GMEM[x[0]])return;x[2]=[x[0],...(x[2]||[])];x[0]=g})});
  for(const id in BASE)(BASE[id].r||[]).forEach(r=>r.i.forEach(x=>{const G=GMEM[x[0]];if(!G)return;
    const hint=(x[2]||[]).find(a=>G.mem.includes(a));x.grp=x[0];x.def=hint||G.mem[0];x[0]=x.def;x[2]=G.mem.filter(m=>m!==x[0])}));
  GROUP_PICK=LS.get("bdoct-grp",{});applyGroups();
  /* anything that is not in the game files (old guesses, removed items) goes away,
     except the "any meat / any cereal" groups; recipes that need a removed item go too */
  const gone=new Set(Object.keys(BASE).filter(id=>!BASE[id].gm&&(!GEN_IDS.has(id)||GMEM[id])));
  gone.forEach(id=>delete BASE[id]);
  for(const id in BASE){const it=BASE[id];if(it.r)it.r=it.r.filter(r=>r.i.every(x=>!gone.has(x[0])));
    if(it.r)it.r.forEach(r=>r.i.forEach(x=>{if(x[2])x[2]=x[2].filter(a=>!gone.has(a))}));
    if(it.byOf)it.byOf=it.byOf.filter(b=>!gone.has(b))}
  for(const id in BASE)setTabs(BASE[id]);
}


