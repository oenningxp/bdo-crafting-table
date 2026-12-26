/* ================= the free AI behind Ancient Adventurer =================
   When the rules have no answer, /api/ai-chat (worker/chat.js) asks an open model on Cloudflare Workers AI, which looks things up in our data. */
const aiTalk=[],aiPlain=h=>{const d=document.createElement("div");d.innerHTML=h.replace(/<\/(p|li|div|tr)>/g," $&");return d.textContent.replace(/\s+/g," ").trim().slice(0,400)};
const AIWHY={day:"The free AI has used up today's quota. It's back at midnight UTC.",you:"You've used your free AI questions for today.",slow:"Too many questions at once. Wait a minute.",ai:"The free AI didn't answer. Try again in a moment.",net:"The free AI needs an internet connection."},
  AIWHYP={day:"A IA grátis já usou a cota de hoje. Ela volta à meia-noite UTC.",you:"Você já usou suas perguntas grátis de hoje.",slow:"Muitas perguntas de uma vez. Espere um minuto.",ai:"A IA grátis não respondeu. Tente de novo em instantes.",net:"A IA grátis precisa de internet."};
async function aiFree(q){let r,d={};try{r=await fetch("/api/ai-chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({messages:[...aiTalk.slice(-6),{role:"user",content:q}],tz:Intl.DateTimeFormat().resolvedOptions().timeZone})});d=await r.json()}catch(e){return{why:"net"}}
  if(!r.ok||!d.text)return{why:AIWHY[d.why]?d.why:r.status===502&&!d.why?"net":"ai"};
  aiTalk.push({role:"user",content:q},{role:"assistant",content:d.text.slice(0,600)});
  return{tools:d.tools,html:aiMd(d.text)+`<small class="aicost">${aiPT(d.text)||aiPT(q)?"Resposta da IA grátis, pode conter erros":"Answer from the free AI, may contain mistakes"}</small>`}}
/* the AI's markdown → safe HTML (everything is escaped first; only http(s) links, and ours open in the app) */
function aiMd(t){const inl=s=>esc(s).replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g,"$1<i>$2</i>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(m,n,u)=>{const o=/^https:\/\/bdocraft\.com\/(#[\w%'.-]+)$/.exec(u);return o?`<a href="${o[1]}">${n}</a>`:`<a href="${u}" target="_blank" rel="noopener">${n}</a>`});
  const L=t.split("\n"),out=[];let ul="",para=[];const flush=()=>{if(para.length){out.push(`<p>${para.join("<br>")}</p>`);para=[]}},end=()=>{flush();if(ul){out.push(`</${ul}>`);ul=""}};
  for(let i=0;i<L.length;i++){const l=L[i].trim();let m;
    if(!l){flush();if(!/^\s*([-*]|\d+[.)])\s/.test(L[i+1]||""))end();continue}
    if(l.startsWith("|")&&/^\|?[\s:|-]+\|?$/.test((L[i+1]||"").trim())&&(L[i+1]||"").includes("-")){end();const row=(x,c)=>`<tr>${x.trim().replace(/^\||\|$/g,"").split("|").map(y=>`<${c}>${inl(y.trim())}</${c}>`).join("")}</tr>`;let h=row(l,"th");i+=2;while(i<L.length&&L[i].trim().startsWith("|"))h+=row(L[i++],"td");i--;out.push(`<div class="aitab"><table>${h}</table></div>`);continue}
    if(m=/^#{1,6}\s+(.*)/.exec(l)){end();out.push(`<p><b>${inl(m[1])}</b></p>`);continue}
    if(/^(-{3,}|\*{3,})$/.test(l)){end();continue}
    if(m=/^(?:[-*]|(\d+)[.)])\s+(.*)/.exec(l)){flush();const k=m[1]?"ol":"ul";if(ul!==k){end();out.push(k==="ol"?`<ol start="${m[1]}">`:"<ul>");ul=k}out.push(`<li>${inl(m[2])}</li>`);continue}
    if(ul)end();para.push(inl(l))}
  end();return out.join("")}
