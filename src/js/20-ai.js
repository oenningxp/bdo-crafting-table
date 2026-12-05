/* ================= ANCIENT ADVENTURER — the local AI (desktop app only) =================
   The model runs on the user's PC (desktop/ai.js). It never answers from memory: it calls the tools below,
   which read this page's own data (recipes, prices, grindspots, bosses, coupons, events…), and its answer is
   checked against what the tools returned — any number or item name that isn't there means
   "I haven't unlocked this Knowledge yet", with a button to send the question to us. */
const AIAPP=window.BDOCT_APP&&window.BDOCT_APP.ai&&!window.BDOCT_APP.overlay?window.BDOCT_APP:null;
const AI_NAME="Ancient Adventurer";
const AIPTW=new Set("o a os as um uma de do da dos das no na nos nas em com sem por para pra que qual quais quanto quantos quanta como onde quando porque por quê é são tem têm dá dão faz fazer fazendo eu você vc meu minha seu sua isso isto esse essa algo alguém melhor pior mais menos muito pouco não sim oi olá obrigado valeu preciso quero posso pode lucro dropa farmar upar vale compensa hoje agora ainda já também inventa".split(" "));
const AIENW=new Set("the a an of to in on for with what which how where when why is are do does can could should my your i you it this that best most more less profit drop farm need want get make worth today now still also".split(" "));
const aiPT=s=>{if(/[ãõçâêôà]|[áéíóú]/i.test(s))return true;let p=0,e=0;String(s).toLowerCase().split(/[^a-zà-ú]+/).forEach(w=>{if(AIPTW.has(w))p++;if(AIENW.has(w))e++});return p>e};
const AIT={en:{think:"Cooking",none:"I haven't unlocked this Knowledge yet.",noneSub:"It isn't in the app's data, so I won't guess.",log:"Send log",logged:"Log sent — thanks! It helps the next update.",err:"Something went wrong",ph:"Ask anything · Pergunte qualquer coisa",hello:"Greetings, adventurer. Ask me about recipes, profit, drops, grindspots, bosses, coupons or events — I answer only with what this app knows."},
  pt:{think:"Digitando",none:"Ainda não desbloqueei esse Conhecimento.",noneSub:"Isso não está nos dados do app, então não vou chutar.",log:"Enviar log",logged:"Log enviado — obrigado! Ajuda na próxima atualização.",err:"Algo deu errado",ph:"",hello:""}};

/* ---------- tools: everything comes from this page's data ---------- */
const aiNum=n=>n==null?null:Math.round(n);
const aiRec=r=>({skill:r.sk,level:r.lv||undefined,type:r.pt||r.t||undefined,makes:r.o||1,materials:r.i.map(x=>({item:nm(x[0]),qty:x[1],or:(x[2]||[]).slice(0,4).map(nm)}))});
function aiFind(q){const R=search(String(q||"").slice(0,80)).slice(0,8);return R.length?R.map(([k])=>({id:k,name:nm(k),category:DB[k].c,grade:DB[k].gr||0})):{result:"nothing found"}}
function aiId(x){x=String(x||"");if(DB[x])return x;const k=Object.keys(DB).find(k=>nm(k).toLowerCase()===x.toLowerCase());if(k)return k;const s=search(x);return s[0]?s[0][0]:null}
function aiItem(a){const k=aiId(a.id||a.name);if(!k)return {result:"no such item"};const it=DB[k],m=mkt(k),u=usedIn(k);
  return {id:k,name:nm(k),category:it.c,grade:it.gr||0,
    market_price:m?m[0]:null,market_stock:m?m[1]:null,npc_sell_price:it.gm&&it.gm.sv||null,vendor_buy_price:vendorPrice(k)||null,
    how_to_get:(it.ob||[]).slice(0,6),recipes:(it.r||[]).slice(0,3).map(aiRec),
    used_in:{count:u.length,examples:u.slice(0,12).map(nm)},
    grindspots:(it.grind||[]).slice(0,8).map(g=>({name:String(g.n).replace(/^Lv\. ?\d+ /,""),ap:g.ap,dp:g.dp})),
    page:"#"+k}}
function aiProfit(a){const k=aiId(a.id||a.name);if(!k)return {result:"no such item"};const r=recipe(k);if(!r)return {result:nm(k)+" has no recipe in the app"};
  COST={};const cost=craftCost(k,new Set([k])),m=mkt(k),sell=prices[k]||(m?m[0]:0),tax=settings.vp?.845:.65;
  const miss=r.i.filter(x=>bestCost(pickAlt(x,new Set([k])),new Set([k]))==null).map(x=>nm(x[0]));
  return {item:nm(k),skill:r.sk,made_per_craft:Math.round(outPer(r)*100)/100,material_cost_per_item:aiNum(cost),market_price:sell||null,
    value_pack:!!settings.vp,net_sale_per_item:sell?aiNum(sell*tax):null,profit_per_item:cost!=null&&sell?aiNum(sell*tax-cost):null,
    missing_prices:miss,note:"costs use the cheaper of buying or crafting each material; your own prices count"}}
function aiGrinds(a){if(!GG)return {result:"grindspot data not loaded"};const lim=Math.min(15,+a.limit||8);
  let L=GG.spots.map(sp=>{const b=gBs(sp);return {id:sp.id,name:sp.n,region:sp.r,recommended_ap:b?b.ap:null,silver_per_hour:aiNum(gSilver(sp)),trash_per_hour:aiNum(sp.trash*gKills(sp)*gM(GSET.amt))}});
  if(a.region)L=L.filter(x=>norm(x.region).includes(norm(a.region)));if(+a.max_ap)L=L.filter(x=>x.recommended_ap&&x.recommended_ap<=+a.max_ap);
  if(a.name)L=L.filter(x=>norm(x.name).includes(norm(a.name)));
  return {your_ap:MYGEAR.ap||null,your_dp:MYGEAR.dp||null,drop_rate_bonus:GSET.dr,list:L.sort((x,y)=>y.silver_per_hour-x.silver_per_hour).slice(0,lim)}}
function aiGrind(a){if(!GG)return {result:"grindspot data not loaded"};const q=norm(String(a.name||a.id||""));
  const sp=GG.spots.find(s=>String(s.id)===String(a.id))||GG.spots.find(s=>norm(s.n)===q)||GG.spots.find(s=>norm(s.n).includes(q));if(!sp)return {result:"no such grindspot"};
  const b=gBs(sp);return {name:sp.n,region:sp.r,recommended_ap:b?b.ap:null,dp:b?b.dp:null,ap_cap:b?b.apl:null,silver_per_hour:aiNum(gSilver(sp)),
    drops:sp.d.slice().sort((x,y)=>gRate(sp,y[1],y[2])*gPrice(y)-gRate(sp,x[1],x[2])*gPrice(x)).slice(0,14).map(d=>({item:gName(d),per_hour:Math.round(gRate(sp,d[1],d[2])*10)/10,price:aiNum(gPrice(d))})),page:"#grind-"+sp.id}}
function aiBoss(){const L=bossSpawns().slice(0,10),now=Date.now();return {now:new Date(now).toString(),server:"EU",next:L.map(({b,t})=>({boss:b.n,time:new Date(t).toLocaleString(),in_minutes:Math.round((t-now)/6e4)}))}}
function aiCoupons(){if(!NEWS)return {result:"coupons not loaded (needs internet once)"};return {active:activeCoupons().map(c=>({code:c.code,expires:c.exp?new Date(c.exp).toDateString():null,rewards:c.items.map(x=>x[1]+"x "+x[2])}))}}
function aiEvents(){if(!NEWS)return {result:"events not loaded (needs internet once)"};const n=Date.now();
  return {events_now:activeEvents().map(({s})=>({event:s.title,ends:new Date(s.end).toDateString(),days_left:Math.round((s.end-n)/864e5)})),
    patch_notes:(NEWS.patches||[]).slice(0,5).map(p=>({date:p.date,title:p.title,summary:p.line}))}}
function aiMe(){return {logged_in:!!ME,ap:MYGEAR.ap||null,aap:MYGEAR.aap||null,dp:MYGEAR.dp||null,life_skills:SKILLS||{},value_pack:!!settings.vp}}
const AITOOLS=[
  ["find_items","Search items by name (also old names). Use it first to get an item's id.",{query:{type:"string"}},["query"],a=>aiFind(a.query)],
  ["item_details","Everything the app knows about one item: recipes and materials, how to get it, what uses it, market and NPC prices, grindspots.",{id:{type:"string",description:"id from find_items, or the exact name"}},["id"],aiItem],
  ["craft_profit","Material cost, net sale and profit per item for something you craft (cooking, alchemy, processing…), with the user's settings.",{id:{type:"string"}},["id"],aiProfit],
  ["grindspots","List grindspots with recommended AP and silver per hour (user's drop buffs), best first. Filters are optional.",{region:{type:"string"},max_ap:{type:"number"},name:{type:"string"},limit:{type:"number"}},[],aiGrinds],
  ["grindspot_details","Drops of one grindspot: items per hour and price.",{name:{type:"string"}},["name"],aiGrind],
  ["boss_schedule","Next world boss spawns (EU) in the user's time zone.",{},[],aiBoss],
  ["coupons","Active coupon codes and their rewards.",{},[],aiCoupons],
  ["events_and_patches","Game events going on now and the latest patch notes.",{},[],aiEvents],
  ["my_profile","The user's own AP/DP, life skill levels and Value Pack setting.",{},[],aiMe]];
const AITOOLDEF=AITOOLS.map(([name,description,props,req])=>({type:"function",function:{name,description,parameters:{type:"object",properties:props,required:req}}}));

/* ---------- the "made nothing up" check ---------- */
function aiNums(s){const out=[];String(s).replace(/(\d[\d.,]*\d|\d)\s*(k|m|b|mil|bi|kk)?\b/gi,(m0,d,suf)=>{const f={k:1e3,m:1e6,b:1e9,mil:1e3,kk:1e6,bi:1e9}[(suf||"").toLowerCase()]||1;
  const a=+d.replace(/,/g,""),b=+d.replace(/\./g,"").replace(",",".");[a,b].forEach(v=>{if(isFinite(v))out.push(v*f)});out.push(NaN);return m0});return out}
function aiCheck(ans,toolText,q){const pool=new Set();aiNums(toolText+" "+q).forEach(v=>{if(isFinite(v))pool.add(v)});const P=[...pool];
  const groups=[];let g=[];aiNums(ans).forEach(v=>{if(isNaN(v)){groups.push(g);g=[]}else g.push(v)});
  for(const G of groups){if(!G.length)continue;if(G.some(v=>v<=60))continue; // small counts, days, levels, minutes
    if(!G.some(v=>P.some(p=>p===v||Math.abs(p-v)/Math.max(1,Math.abs(p))<.02)))return false}
  const low=ans.toLowerCase(),tl=(toolText+" "+q).toLowerCase();
  for(const k in DB){const n=nm(k);if(n.length<8||!/\s/.test(n))continue;const l=n.toLowerCase();if(low.includes(l)&&!tl.includes(l))return false}
  return true}

/* ---------- the conversation ---------- */
const AISYS=()=>`You are ${AI_NAME}, the assistant inside the BDO Crafting Table app for Black Desert Online (NA/EU).
Rules:
- Answer ONLY with facts returned by the tools in this conversation. Never use outside knowledge, never guess, never invent items, numbers or places.
- Always call tools first for anything about items, recipes, prices, profit, drops, grindspots, bosses, coupons, events, patch notes or the user's stats.
- If the tools don't give the answer, reply exactly: NO_KNOWLEDGE
- Reply in the same language as the user's last message (Portuguese or English). Keep item names in English, exactly as the tools write them.
- Be short and clear: a few lines, lists when useful. Write numbers as the tools give them (you may use thousands separators).
Today is ${new Date().toDateString()}.`;
let AIH=[],aiBusy=false;
async function aiAsk(q){const msgs=[{role:"system",content:AISYS()},...AIH.slice(-6),{role:"user",content:q}];let toolText="";const used=[];
  for(let round=0;round<5;round++){const r=await AIAPP.ai.chat({messages:msgs,tools:AITOOLDEF,temperature:.2,max_tokens:700});
    if(!r.ok)throw new Error(r.error||"failed");const m=r.data.choices&&r.data.choices[0]&&r.data.choices[0].message;if(!m)throw new Error("empty answer");
    const calls=m.tool_calls||[];
    if(calls.length){msgs.push({role:"assistant",content:m.content||"",tool_calls:calls});
      for(const c of calls){let args={};try{args=JSON.parse(c.function.arguments||"{}")}catch{}const t=AITOOLS.find(x=>x[0]===c.function.name);
        let res;try{res=t?t[4](args):{error:"unknown tool"}}catch(e){res={error:String(e&&e.message||e)}}
        const txt=JSON.stringify(res).slice(0,6000);toolText+=" "+txt;used.push({name:c.function.name,args});msgs.push({role:"tool",tool_call_id:c.id,content:txt})}
      continue}
    const ans=String(m.content||"").replace(/<think>[\s\S]*?<\/think>/g,"").trim();
    if(!ans||/NO_KNOWLEDGE/.test(ans))return {none:true,used};
    if(!used.length&&/\d{2,}/.test(ans))return {none:true,used}; // numbers without looking anything up
    if(!aiCheck(ans,toolText,q))return {none:true,used,why:"check"};
    return {ans,used}}
  return {none:true,used,why:"rounds"}}

/* ---------- UI ---------- */
const aiFmtB=b=>b>=1e9?(b/1e9).toFixed(2)+" GB":(b/1e6).toFixed(0)+" MB";
function aiMd(s){return esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/^\s*[-•*]\s+/gm,"• ").replace(/\n/g,"<br>")}
function aiLinkItems(html,used){/* item names the tools returned become links to their pages */
  const names=new Map();for(const k in DB){const n=nm(k);if(n.length>=4)names.set(n,k)}
  return html.replace(/(?<![\w#">])([A-Z][\w'’:()\[\]-]*(?: [\w'’:()\[\]-]+){0,6})/g,(m)=>{for(let n=m;n;n=n.replace(/ ?[^ ]*$/,"")){const k=names.get(n);if(k)return `<a href="#${esc(k)}">${n}</a>${m.slice(n.length)}`}return m})}
function aiInit(){if(!AIAPP||document.getElementById("aiFab"))return;
  document.body.insertAdjacentHTML("beforeend",`<button id="aiFab" class="aifab" title="${AI_NAME}" aria-label="${AI_NAME}"><img src="icon-192.png" alt=""><b>AI</b></button>
  <div id="aiPanel" class="aipanel" hidden role="dialog" aria-label="${AI_NAME}">
    <div class="aih"><img src="icon-192.png" alt=""><div><b>${AI_NAME}</b><small id="aiSub">Offline · answers only from the app's data</small></div><button class="x" id="aiX" aria-label="Close">✕</button></div>
    <div class="aib" id="aiB"></div>
    <form class="aii" id="aiF"><textarea id="aiQ" rows="1" maxlength="500" placeholder="${AIT.en.ph}"></textarea><button class="pri" aria-label="Send">➤</button></form>
  </div>
  <div class="dlg" id="aiDl"><div>
    <div class="atabs"><b style="color:var(--gold)">${AI_NAME}</b><button class="x" id="aiDlX" aria-label="Close">✕</button></div>
    <div id="aiDlB"></div></div></div>`);
  $("#aiFab").addEventListener("click",aiOpen);$("#aiX").addEventListener("click",()=>{$("#aiPanel").hidden=true});
  $("#aiDlX").addEventListener("click",()=>$("#aiDl").classList.remove("open"));
  $("#aiF").addEventListener("submit",e=>{e.preventDefault();aiSend()});
  $("#aiQ").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();aiSend()}});
  $("#aiB").addEventListener("click",e=>{const b=e.target.closest("[data-ailog]");if(b)aiLog(b)});
  AIAPP.ai.onProgress(aiProg)}
let AIST=null;
async function aiOpen(){AIST=await AIAPP.ai.status();if(!AIST.installed){aiDlScreen();return}
  const P=$("#aiPanel");P.hidden=!P.hidden;if(!P.hidden){if(!$("#aiB").children.length)aiBubble("ai",esc(AIT.en.hello));setTimeout(()=>$("#aiQ").focus(),30)}}
function aiDlScreen(){const B=$("#aiDlB"),s=AIST;
  B.innerHTML=!s.available?`<p>${AI_NAME} isn't ready for download yet. Check again after the next update.</p>`:s.downloading?aiProgHTML(s.downloading.done,s.downloading.total):
  `<div class="aidl"><img src="icon-192.png" alt=""><div>
    <p>To use <b>${AI_NAME}</b>, the app downloads a <b>local AI model</b> that runs on your PC — no internet needed after that. It answers using only the BDO Crafting Table data, and it updates with the site.</p>
    <p>Para usar o <b>${AI_NAME}</b>, o app baixa um <b>modelo de IA local</b> que roda no seu PC — depois disso funciona sem internet. Ele responde só com os dados do BDO Crafting Table.</p>
    <ul><li>Download: <b>${aiFmtB(s.size)}</b> (once)</li><li>Free space needed: <b>${aiFmtB(s.size*1.1)}</b></li><li>Works best with a graphics card; without one it is slower.</li></ul></div></div>
    <div class="acts"><button class="pri" id="aiGo">Download</button><button id="aiNo">Cancel</button></div>`;
  $("#aiDl").classList.add("open");const go=$("#aiGo"),no=$("#aiNo");if(no)no.onclick=()=>$("#aiDl").classList.remove("open");
  if(go)go.onclick=async()=>{B.innerHTML=aiProgHTML(0,s.size);const r=await AIAPP.ai.download();if(r.ok){$("#aiDl").classList.remove("open");AIST=await AIAPP.ai.status();aiOpen()}}}
function aiProgHTML(d,t,bps){const p=t?Math.min(100,d/t*100):0,eta=bps?Math.max(0,(t-d)/bps):0;
  return `<p>Downloading ${AI_NAME}…</p><div class="upp"><span id="aiPB" style="width:${p}%"></span></div><p class="note" id="aiPT">${aiFmtB(d)} of ${aiFmtB(t)}${bps?` · ${aiFmtB(bps)}/s · about ${eta>90?Math.round(eta/60)+" min":Math.round(eta)+" s"} left`:""}</p><div class="acts"><button id="aiCancel">Cancel</button></div>`}
function aiProg(p){if(p.note==="cpu"){$("#aiSub").textContent="No compatible graphics card — getting the processor version…";return}
  const B=$("#aiDlB");if(!B)return;
  if(p.error){if($("#aiDl").classList.contains("open"))B.innerHTML=`<p>${p.error==="cancelled"?"Download cancelled. It continues from where it stopped next time.":"Download failed: "+esc(p.error)+". It continues from where it stopped when you try again."}</p><div class="acts"><button class="pri" id="aiRetry">Try again</button></div>`;const r=$("#aiRetry");if(r)r.onclick=()=>aiOpen();return}
  if(p.finished)return;if(!$("#aiPB"))B.innerHTML=aiProgHTML(p.done,p.total,p.bps);else{$("#aiPB").style.width=Math.min(100,p.done/p.total*100)+"%";$("#aiPT").textContent=`${aiFmtB(p.done)} of ${aiFmtB(p.total)} · ${aiFmtB(p.bps||0)}/s`}
  const c=$("#aiCancel");if(c)c.onclick=()=>AIAPP.ai.cancel()}
function aiBubble(who,html){const B=$("#aiB");B.insertAdjacentHTML("beforeend",`<div class="aim ${who}">${html}</div>`);B.scrollTop=B.scrollHeight;return B.lastElementChild}
async function aiSend(){const t=$("#aiQ"),q=t.value.trim();if(!q||aiBusy)return;t.value="";aiBusy=true;const L=aiPT(q)?AIT.pt:AIT.en;
  aiBubble("me",esc(q));const w=aiBubble("ai think",`<span>${L.think}</span><i class="dots"><i></i><i></i><i></i></i>`);
  try{const r=await aiAsk(q);
    if(r.none){w.className="aim kn";w.innerHTML=`<div class="knh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h6M8 11h6"/></svg><b>${L.none}</b></div><small>${L.noneSub}</small><button data-ailog="${esc(JSON.stringify({q,lang:L===AIT.pt?"pt":"en",tools:r.used,why:r.why||"none"}))}">${L.log}</button>`}
    else{w.className="aim ai";w.innerHTML=aiLinkItems(aiMd(r.ans),r.used);AIH.push({role:"user",content:q},{role:"assistant",content:r.ans})}}
  catch(e){w.className="aim kn";w.innerHTML=`<b>${L.err}</b><small>${esc(e.message||String(e))}</small>`}
  finally{aiBusy=false;$("#aiB").scrollTop=$("#aiB").scrollHeight}}
async function aiLog(b){let d={};try{d=JSON.parse(b.dataset.ailog)}catch{}b.disabled=true;
  try{await api("ai-log",Object.assign(d,{ver:AIAPP.version,model:AIST&&AIST.version}));b.outerHTML=`<small class="ok">${(d.lang==="pt"?AIT.pt:AIT.en).logged}</small>`}catch(e){b.disabled=false;b.title=e.message}}
/* settings: remove or update the model */
async function aiSettings(){const box=$("#setAI");if(!box||!AIAPP)return;box.hidden=false;const s=await AIAPP.ai.status();
  $("#setAIMsg").textContent=s.installed?`Installed${s.installedVersion?" · version "+s.installedVersion:""}${s.update?" — a newer version is available":""}.`:"Not downloaded. It downloads the first time you open it (button at the bottom right).";
  $("#setAIRm").hidden=!s.installed;$("#setAIUp").hidden=!s.update}
if(AIAPP){aiInit();
  document.addEventListener("click",async e=>{const id=e.target.id;
    if(id==="setAIRm"){e.target.disabled=true;await AIAPP.ai.remove();e.target.disabled=false;$("#aiPanel").hidden=true;aiSettings()}
    if(id==="setAIUp"){$("#setDlg").classList.remove("open");AIST=await AIAPP.ai.status();AIST.installed=false;aiDlScreen()}})}
