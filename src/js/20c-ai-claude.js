/* ================= CLAUDINHO — the other assistant of the panel =================
   Claude itself, on the user's own Claude account: it reads our data through the connector at bdocraft.com/mcp (worker/mcp.js).
   Anthropic doesn't allow signing in to Claude inside other apps, so the talk happens in Claude: this pane connects it once
   and hands over the questions. Nothing typed here is sent to our server. */
const CLMCP="https://bdocraft.com/mcp",CLADD="https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName="+encodeURIComponent("BDO Crafting Table")+"&connectorUrl="+encodeURIComponent(CLMCP);
const clPT=/^pt/i.test(navigator.language||"");let AIWHO=LS.get("bdoct-ai","aa")==="cl"?"cl":"aa";
const clEx=clPT?["Vale mais a pena vender ou craftar Beer hoje?","Tenho 1800 AP, monta um plano de grind pra 2 horas","O que cozinhar no Skilled 5 pra ganhar EXP sem perder prata?"]:["Is Beer worth crafting or selling today?","I have 1800 AP, plan 2 hours of grinding for me","What should I cook at Skilled 5 for EXP without losing silver?"];
function clHtml(){const on=LS.get("bdoct-claude",0),T=(p,e)=>clPT?p:e;
  return `<div class="aim ai"><p>${T("Aqui você conversa com o <b>Claude</b>, na <b>sua própria conta</b>, e ele consulta os dados do BDO Crafting Table: receitas, preços do EU, grindspots, bosses, nodes, eventos.","Here you talk to <b>Claude</b>, on <b>your own account</b>, and it looks things up in BDO Crafting Table: recipes, EU prices, grindspots, bosses, nodes, events.")}</p></div>
  <div class="aim ai clstep"><b>${on?"✓":"1"}</b><div><p><b>${T("Conecte uma vez","Connect once")}</b></p><p>${T("O Claude abre com tudo preenchido. É só conferir e confirmar.","Claude opens with everything filled in. Just check it and confirm.")}</p>
    <div class="aichips"><button class="pri" data-cladd>${on?T("Conectar de novo","Connect again"):T("Conectar ao Claude","Connect to Claude")}</button><button data-clcopy>${T("Copiar endereço","Copy address")}</button></div><small>${CLMCP}</small></div></div>
  <div class="aim ai clstep"><b>2</b><div><p><b>${T("Pergunte","Ask")}</b></p><p>${T("Escreva embaixo ou toque num exemplo. A pergunta é copiada e o Claude abre: se ela não aparecer sozinha, cole.","Type below or tap an example. The question is copied and Claude opens: if it isn't there already, paste it.")}</p><div class="aichips">${clEx.map(x=>`<button data-clask="${esc(x)}">${esc(x)}</button>`).join("")}</div></div></div>
  <p class="note clnote">${T("Funciona até no plano grátis do Claude, que aceita um conector. O uso conta no limite da sua conta. As perguntas vão para o Claude, da Anthropic, não para nós. Projeto de fãs, sem vínculo com a Anthropic.","Works even on Claude's free plan, which allows one connector. Usage counts towards your own account's limit. Your questions go to Claude, by Anthropic, not to us. Fan-made, not affiliated with Anthropic.")}</p>`}
function aiWho(w){AIWHO=w;LS.set("bdoct-ai",w);const P=$("#aiPanel");P.classList.toggle("cl",w==="cl");P.querySelectorAll("[data-aiwho]").forEach(b=>{b.classList.toggle("on",b.dataset.aiwho===w);b.setAttribute("aria-selected",b.dataset.aiwho===w)});
  $("#aiB").hidden=w==="cl";$("#aiC").hidden=w!=="cl";if(w==="cl")$("#aiC").innerHTML=clHtml();
  P.querySelector(".aih b").textContent=w==="cl"?"Claudinho":AI_NAME;P.querySelector(".aih small").textContent=w==="cl"?(clPT?"O Claude com os nossos dados · na sua conta":"Claude with our data · on your own account"):"Answers from the app's data · Português / English";
  $("#aiQ").placeholder=w==="cl"?(clPT?"Pergunte ao Claudinho":"Ask Claudinho"):AIT.en.ph}
function clAsk(q){q=q.trim();if(!q)return;const txt=q+(clPT?"\n\n(Use o conector BDO Crafting Table.)":"\n\n(Use the BDO Crafting Table connector.)");try{navigator.clipboard.writeText(txt)}catch(e){}
  window.open("https://claude.ai/new?q="+encodeURIComponent(txt),"_blank","noopener");$("#aiQ").value=""}
if(AIAPP&&$("#aiC")){$("#aiC").addEventListener("click",e=>{const a=e.target.closest("[data-cladd],[data-clcopy],[data-clask]");if(!a)return;
    if(a.dataset.clask)clAsk(a.dataset.clask);else if(a.hasAttribute("data-clcopy")){try{navigator.clipboard.writeText(CLMCP)}catch(x){}a.textContent=clPT?"Copiado":"Copied"}
    else{LS.set("bdoct-claude",1);window.open(CLADD,"_blank","noopener");setTimeout(()=>{if(AIWHO==="cl")$("#aiC").innerHTML=clHtml()},1500)}});
  $("#aiPanel").addEventListener("click",e=>{const b=e.target.closest("[data-aiwho]");if(b)aiWho(b.dataset.aiwho)});aiWho(AIWHO)}
