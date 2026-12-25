/* ================= CLAUDINHO — the other assistant of the panel =================
   Claude, reading our data through the connector at bdocraft.com/mcp (worker/mcp.js). Two ways:
   - inside the app, with the player's own API key (desktop 1.11+; the key stays in desktop/claude.js and never comes back here);
   - in the player's own Claude account, in the browser (Anthropic doesn't allow signing in to Claude inside other apps). */
const CLMCP="https://bdocraft.com/mcp",CLADD="https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName="+encodeURIComponent("BDO Crafting Table")+"&connectorUrl="+encodeURIComponent(CLMCP);
let AIWHO=LS.get("bdoct-ai","aa")==="cl"?"cl":"aa";
const clEx=["Is Beer worth crafting or selling today?","I have 1800 AP, plan 2 hours of grinding for me","What should I cook at Skilled 5 for EXP without losing silver?"];
function clWeb(){const on=LS.get("bdoct-claude",0);
  return `<div class="aim ai"><p>Here you talk to <b>Claude</b>, on <b>your own account</b>, and it looks things up in BDO Crafting Table: recipes, EU prices, grindspots, bosses, nodes, events.</p></div>
  <div class="aim ai clstep"><b>${on?"✓":"1"}</b><div><p><b>Connect once</b></p><p>Claude opens with the name and address filled in. For the sign-in method choose <b>No sign-in</b>, then add it.</p>
    <div class="aichips"><button class="pri" data-cladd>${on?"Connect again":"Connect to Claude"}</button><button data-clcopy>Copy address</button></div><small>${CLMCP}</small></div></div>
  <div class="aim ai clstep"><b>2</b><div><p><b>Ask</b></p><p>Type below or tap an example. The question is copied and Claude opens: if it isn't there already, paste it.</p><div class="aichips">${clEx.map(x=>`<button data-clask="${esc(x)}">${esc(x)}</button>`).join("")}</div></div></div>
  <p class="note clnote">Works even on Claude's free plan, which allows one connector. Usage counts towards your own account's limit. Your questions go to Claude, by Anthropic, not to us. Fan-made, not affiliated with Anthropic.</p>`}
const CLK=AIAPP&&AIAPP.claude||null; // null in app versions before 1.11
// price per million tokens in US$: input, cache write, cache read, output (platform.claude.com/docs pricing, 25 Dec 2026)
const CLM={"claude-haiku-5-5":["Haiku 5.5","cheapest",.1,.125,.01,.5],"claude-sonnet-5-6":["Sonnet 5.6","balanced",2,2.5,.1,10],"claude-opus-5-6":["Opus 5.6","smartest",4,5,.2,20]};
let clKey=false,clMode="",clMod=LS.get("bdoct-clmodel","claude-haiku-5-5"),clHist=[],clRun=null,clSpent=0;if(!CLM[clMod])clMod="claude-haiku-5-5";
function clKeyHtml(){return `<div class="aim ai"><p>Talk to <b>Claude</b> right here, with <b>your own API key</b>. It looks things up in our recipes, EU prices, grindspots, bosses and nodes.</p></div>
  <div class="aim ai clstep"><b>1</b><div><p><b>Create a key</b></p><p>On Anthropic's developer site. The API is paid per use, separate from a Claude subscription, and the smallest purchase is US$ 5.</p><div class="aichips"><button data-clurl="https://platform.claude.com/settings/keys">Open API keys</button><button data-clurl="https://platform.claude.com/spending/billing">Add credit</button></div></div></div>
  <div class="aim ai clstep"><b>2</b><div><p><b>Paste it here</b></p><form id="clKF" class="clkey"><input id="clK" type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-…" aria-label="API key"><button class="pri">Save</button></form><small id="clKE">Kept only on this computer, encrypted, and only sent to Anthropic.</small></div></div>
  <p class="note clnote">Don't want to use a key? <a href="#" data-clmode="web">Use Claudinho on Claude's website, even on the free plan</a>.</p>`}
function clChatHtml(){return `<div class="clbar"><select id="clMod" aria-label="Model">${Object.entries(CLM).map(([id,m])=>`<option value="${id}"${id===clMod?" selected":""}>${m[0]} · ${m[1]}</option>`).join("")}</select><button data-clnew>New chat</button><button data-cldel>Remove key</button></div>
  <div class="aim ai"><p>Hey! What are we crafting, hunting or selling today?</p><div class="aichips">${clEx.map(x=>`<button data-clask="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>`}
function clDraw(){const C=$("#aiC");clMode=!CLK?"web":clKey?"chat":clMode==="web"?"web":"key";
  C.innerHTML=clMode==="chat"?clChatHtml():clMode==="key"?clKeyHtml():(CLK?`<p class="note clnote"><a href="#" data-clmode="key">← Talk inside the app, with an API key</a></p>`:"")+clWeb();
  const s=$("#aiPanel .aih small");if(AIWHO==="cl")s.textContent=clMode==="web"?"Claude with our data · on your own account":"Claude with our data · with your own key"}
function aiWho(w){AIWHO=w;LS.set("bdoct-ai",w);const P=$("#aiPanel"),cl=w==="cl";P.classList.toggle("cl",cl);P.querySelectorAll("[data-aiwho]").forEach(b=>{b.classList.toggle("on",b.dataset.aiwho===w);b.setAttribute("aria-selected",b.dataset.aiwho===w)});
  $("#aiB").hidden=cl;$("#aiC").hidden=!cl;P.querySelector(".aih b").textContent=cl?"Claudinho":AI_NAME;if(!cl)P.querySelector(".aih small").textContent="Answers from the app's data · Português / English";
  if(cl&&!(clMode==="chat"&&clKey))clDraw();else if(cl)P.querySelector(".aih small").textContent="Claude with our data · with your own key";
  $("#aiQ").placeholder=cl?"Ask Claudinho":AIT.en.ph;$("#aiQ").maxLength=cl?4000:300}
/* Claude's markdown → safe HTML (everything is escaped first; only http(s) links, and ours open in the app) */
function clMd(t){const inl=s=>esc(s).replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g,"$1<i>$2</i>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(m,n,u)=>{const o=/^https:\/\/bdocraft\.com\/(#[\w%'.-]+)$/.exec(u);return o?`<a href="${o[1]}">${n}</a>`:`<a href="${u}" target="_blank" rel="noopener">${n}</a>`});
  const L=t.split("\n"),out=[];let ul="",para=[];const flush=()=>{if(para.length){out.push(`<p>${para.join("<br>")}</p>`);para=[]}},end=()=>{flush();if(ul){out.push(`</${ul}>`);ul=""}};
  for(let i=0;i<L.length;i++){const l=L[i].trim();let m;
    if(!l){flush();if(!/^\s*([-*]|\d+[.)])\s/.test(L[i+1]||""))end();continue}
    if(l.startsWith("|")&&/^\|?[\s:|-]+\|?$/.test((L[i+1]||"").trim())&&(L[i+1]||"").includes("-")){end();const row=(x,c)=>`<tr>${x.trim().replace(/^\||\|$/g,"").split("|").map(y=>`<${c}>${inl(y.trim())}</${c}>`).join("")}</tr>`;let h=row(l,"th");i+=2;while(i<L.length&&L[i].trim().startsWith("|"))h+=row(L[i++],"td");i--;out.push(`<div class="cltab"><table>${h}</table></div>`);continue}
    if(m=/^#{1,6}\s+(.*)/.exec(l)){end();out.push(`<p><b>${inl(m[1])}</b></p>`);continue}
    if(/^(-{3,}|\*{3,})$/.test(l)){end();continue}
    if(m=/^(?:[-*]|(\d+)[.)])\s+(.*)/.exec(l)){flush();const k=m[1]?"ol":"ul";if(ul!==k){end();out.push(k==="ol"?`<ol start="${m[1]}">`:"<ul>");ul=k}out.push(`<li>${inl(m[2])}</li>`);continue}
    if(ul)end();para.push(inl(l))}
  end();return out.join("")}
function clSys(){const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC";
  return [{type:"text",text:`You are Claudinho, the assistant inside the BDO Crafting Table app, a fan-made companion for the PC game Black Desert Online (NA/EU client, EU Central Market prices). You are Claude, made by Anthropic; say so if asked.
Use the bdo-crafting-table tools for every fact about the game that they cover: recipes, prices, profit, grindspots, drops, bosses, nodes, buffs, events, coupons. Don't answer those from memory, and say so when the tools have no data. Never invent numbers.
Answer in the player's language, friendly and to the point: the chat window is narrow, so lead with the answer, keep it short, and use at most 3 columns in a table. Item names always stay in English, as in the game. When you mention an item from the tools, link its first mention with its url.
You only talk about Black Desert Online and this app; for anything else, say kindly that it isn't your thing.`,cache_control:{type:"ephemeral"}},{type:"text",text:`Player's time zone: ${tz}. Now: ${new Date().toLocaleString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})}.`}]}
const clBody=(msgs)=>({model:clMod,max_tokens:8000,output_config:{effort:"low"},system:clSys(),messages:msgs,mcp_servers:[{type:"url",url:CLMCP,name:"bdo-crafting-table"}],tools:[{type:"mcp_toolset",mcp_server_name:"bdo-crafting-table"}]});
/* reads the event stream of one request: keeps every content block, reports text and tool calls as they come */
function clReader(on){let buf="";const S={blocks:[],js:{},usage:{},stop:"",err:null};
  S.feed=txt=>{buf+=txt;let i;while((i=buf.search(/\r?\n\r?\n/))>=0){const ev=buf.slice(0,i);buf=buf.slice(i).replace(/^(\r?\n){2}/,"");const d=ev.split(/\r?\n/).filter(l=>l.startsWith("data:")).map(l=>l.slice(5)).join("");if(!d)continue;let e;try{e=JSON.parse(d)}catch{continue}
    if(e.type==="message_start")Object.assign(S.usage,e.message.usage);
    else if(e.type==="content_block_start"){S.blocks[e.index]=e.content_block;S.js[e.index]="";on(S)}
    else if(e.type==="content_block_delta"){const b=S.blocks[e.index],x=e.delta;if(!b)continue;if(x.type==="text_delta"){b.text+=x.text;on(S)}else if(x.type==="input_json_delta")S.js[e.index]+=x.partial_json;else if(x.type==="thinking_delta")b.thinking=(b.thinking||"")+x.thinking;else if(x.type==="signature_delta")b.signature=x.signature}
    else if(e.type==="content_block_stop"){if(S.js[e.index])try{S.blocks[e.index].input=JSON.parse(S.js[e.index])}catch{}}
    else if(e.type==="message_delta"){if(e.delta&&e.delta.stop_reason)S.stop=e.delta.stop_reason;for(const k in e.usage||{})if(e.usage[k]!=null)S.usage[k]=e.usage[k]}
    else if(e.type==="error")S.err=e.error||{type:"error"}}};
  return S}
function clCost(u){const p=CLM[clMod],n=(u.input_tokens||0)+(u.cache_creation_input_tokens||0)+(u.cache_read_input_tokens||0),k=clMod==="claude-haiku-5-5"&&n>1e5?5:1;return k*((u.input_tokens||0)*p[2]+(u.cache_creation_input_tokens||0)*p[3]+(u.cache_read_input_tokens||0)*p[4]+(u.output_tokens||0)*p[5])/1e6}
const CLDO={search_items:"Looking for the item",get_item:"Checking the item",craft_plan:"Working out the materials",most_profitable:"Comparing profits",find_grindspots:"Looking for grindspots",get_grindspot:"Checking the grindspot",boss_schedule:"Checking the bosses",best_consumables:"Comparing foods and elixirs",find_nodes:"Looking for nodes",events_and_coupons:"Checking events and coupons"};
function clErr(st,m){m=String(m||"");
  if(/credit balance|billing/i.test(m)||st===402)return "Your API account is out of credit. Add credit on Anthropic's site and try again."+` <button data-clurl="https://platform.claude.com/spending/billing">Add credit</button>`;
  if(st===401)return "Anthropic didn't accept your key. Remove it and paste a new one.";
  if(st===403)return "Your key isn't allowed to use this model.";
  if(st===429)return "You reached your API account's rate limit. Wait a minute and try again.";
  if(st===529||st>=500)return "Claude is overloaded right now. Try again in a moment.";
  if(st===-1)return "Can't reach Anthropic. Check your internet.";
  return "Claude returned an error: "+esc(m||st)}
async function clChat(q){q=q.trim();if(!q||clRun)return;const C=$("#aiC"),add=(c,h)=>{C.insertAdjacentHTML("beforeend",`<div class="aim ${c}">${h}</div>`);C.scrollTop=C.scrollHeight;return C.lastElementChild};
  $("#aiQ").value="";add("me",esc(q).replace(/\n/g,"<br>"));const w=add("ai clans","");const id=clRun=Date.now()+"";if(typeof bsState==="function")bsState("think");
  const send=$("#aiF button");send.textContent="■";send.setAttribute("aria-label","Stop");
  let done="",cost=0,res={status:200},R=null,doing="Thinking",stop="",raf=0;
  const paint=()=>{raf=0;const low=C.scrollHeight-C.scrollTop-C.clientHeight<60,t=done+clText(R);w.innerHTML=(t?clMd(t):"")+(clRun===id?`<span class="cldo">${esc(doing)}<i class="dots"><i></i><i></i><i></i></i></span>`:"");if(low)C.scrollTop=C.scrollHeight};
  const on=S=>{const b=S.blocks[S.blocks.length-1];doing=b&&b.type==="mcp_tool_use"?CLDO[b.name]||"Looking it up":b&&b.type==="text"?"Writing":"Thinking";if(!raf)raf=requestAnimationFrame(paint)};
  clHist.push({role:"user",content:q});const msgs=clHist.slice(-20);while(msgs[0].role!=="user")msgs.shift();paint();
  for(let turn=0;turn<5;turn++){R=clReader(on);clFeed=(i,t)=>{if(i===id)R.feed(t)};
    res=await CLK.send(id,clBody(msgs),"mcp-client-2025-11-20");cost+=clCost(R.usage);stop=R.stop;
    if(res.status!==200||res.stopped||R.err||stop!=="pause_turn")break;
    const t=clText(R);if(t)done+=t+"\n\n";msgs.push({role:"assistant",content:R.blocks.filter(Boolean)})} // a long look-up paused: send it back as it is to go on
  if(raf)cancelAnimationFrame(raf);clRun=null;clFeed=null;const text=(done+(done&&stop==="pause_turn"?"":clText(R))).trim();paint();
  const bad=res.status!==200?clErr(res.status,res.error):R.err?clErr(R.err.type==="overloaded_error"?529:R.err.type==="rate_limit_error"?429:0,R.err.message):stop==="refusal"?"Claude chose not to answer that one. Try asking in another way.":"";
  clSpent+=cost;const more=stop==="max_tokens"?"The answer was too long and got cut. Ask it to go on.":res.stopped?"Stopped.":!text&&!bad?"No answer came. Try again.":"";
  w.innerHTML=clMd(text)+(bad?`<p class="aino">${bad}</p>`:"")+(more?`<p><small>${more}</small></p>`:"")+(cost?`<small class="clcost">${CLM[clMod][0]} · ≈ US$ ${clUsd(cost)}${clSpent>cost?` · chat ≈ US$ ${clUsd(clSpent)}`:""}</small>`:"");
  if(text&&!bad)clHist.push({role:"assistant",content:text});else clHist.pop(); // only the text is kept: cheaper, and the tools can always be asked again
  if(typeof bsState==="function")bsState(bad?"sad":"happy");send.textContent="➤";send.setAttribute("aria-label","Send");C.scrollTop=C.scrollHeight}
let clFeed=null;const clText=R=>R?R.blocks.filter(b=>b&&b.type==="text").map(b=>b.text).join(""):"",clUsd=c=>c<.01?c.toFixed(4):c.toFixed(2);
function clAsk(q){q=q.trim();if(!q)return;if(clMode==="chat"&&clKey){clChat(q);return}if(clMode==="key"){$("#clK").focus();return}
  const txt=q+"\n\n(Use the BDO Crafting Table connector.)";try{navigator.clipboard.writeText(txt)}catch(e){}
  window.open("https://claude.ai/new?q="+encodeURIComponent(txt),"_blank","noopener");$("#aiQ").value=""}
if(AIAPP&&$("#aiC")){const C=$("#aiC");
  C.addEventListener("click",async e=>{const a=e.target.closest("[data-cladd],[data-clcopy],[data-clask],[data-clurl],[data-clmode],[data-clnew],[data-cldel]");if(!a)return;const d=a.dataset;
    if(d.clask)clAsk(d.clask);else if(d.clurl)window.open(d.clurl,"_blank","noopener");
    else if(d.clmode){e.preventDefault();clMode=d.clmode;clDraw()}
    else if("clnew" in d){if(clRun)CLK.stop(clRun);clHist=[];clSpent=0;C.innerHTML=clChatHtml()}
    else if("cldel" in d){if(!d.sure){d.sure=1;a.textContent="Really remove?";return}if(clRun)CLK.stop(clRun);await CLK.clear();clKey=false;clHist=[];clMode="key";clDraw()}
    else if("clcopy" in d){try{navigator.clipboard.writeText(CLMCP)}catch(x){}a.textContent="Copied"}
    else{LS.set("bdoct-claude",1);window.open(CLADD,"_blank","noopener");setTimeout(()=>{if(AIWHO==="cl"&&clMode==="web")clDraw()},1500)}});
  C.addEventListener("change",e=>{if(e.target.id==="clMod"){clMod=e.target.value;LS.set("bdoct-clmodel",clMod)}});
  C.addEventListener("submit",async e=>{e.preventDefault();const k=$("#clK").value.trim(),m=$("#clKE"),b=$("#clKF button");if(!k)return;b.disabled=true;m.className="";m.textContent="Checking the key…";
    const r=await CLK.setKey(k);b.disabled=false;if(r.ok){$("#clK").value="";clKey=true;clDraw();$("#aiQ").focus();return}
    m.className="aino";m.textContent=r.status===-1?"Can't reach Anthropic. Check your internet.":"That key didn't work. It starts with sk-ant- and has to be copied whole."});
  $("#aiPanel").addEventListener("click",e=>{const b=e.target.closest("[data-aiwho]");if(b)aiWho(b.dataset.aiwho)});
  if(CLK){CLK.on((id,t)=>{if(clFeed)clFeed(id,t)});CLK.has().then(h=>{clKey=!!h;if(AIWHO==="cl")clDraw()}).catch(()=>{})}
  aiWho(AIWHO)}
