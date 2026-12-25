/* ================= the free AI behind Ancient Adventurer =================
   When the rules have no answer, /api/ai-chat (worker/chat.js) asks an open model on Cloudflare Workers AI, which looks things up in our data. */
const aiTalk=[],aiPlain=h=>{const d=document.createElement("div");d.innerHTML=h.replace(/<\/(p|li|div|tr)>/g," $&");return d.textContent.replace(/\s+/g," ").trim().slice(0,400)};
const AIWHY={day:"The free AI has used up today's quota. It's back at midnight UTC.",you:"You've used your free AI questions for today.",slow:"Too many questions at once. Wait a minute.",ai:"The free AI didn't answer. Try again in a moment.",net:"The free AI needs an internet connection."},
  AIWHYP={day:"A IA grátis já usou a cota de hoje. Ela volta à meia-noite UTC.",you:"Você já usou suas perguntas grátis de hoje.",slow:"Muitas perguntas de uma vez. Espere um minuto.",ai:"A IA grátis não respondeu. Tente de novo em instantes.",net:"A IA grátis precisa de internet."};
async function aiFree(q){let r,d={};try{r=await fetch("/api/ai-chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({messages:[...aiTalk.slice(-6),{role:"user",content:q}],tz:Intl.DateTimeFormat().resolvedOptions().timeZone})});d=await r.json()}catch(e){return{why:"net"}}
  if(!r.ok||!d.text)return{why:AIWHY[d.why]?d.why:r.status===502&&!d.why?"net":"ai"};
  aiTalk.push({role:"user",content:q},{role:"assistant",content:d.text.slice(0,600)});
  return{html:clMd(d.text)+`<small class="clcost">${aiPT(q)?"Resposta da IA grátis, pode conter erros":"Answer from the free AI, may contain mistakes"}</small>`}}
