/* ================= sharing the questions, only with a yes =================
   The first time the assistant is opened it asks whether the questions may be kept to train Ancient Adventurer. Both answers leave it
   working the same, and the line under the chat changes the choice at any time. Nothing is sent without "Share my questions".
   What goes (worker/index.js, /api/ai-share): the question without e-mails and phone numbers, its language, who answered it and what was looked up, the thumb. */
const AISH=1; // raise it if what is collected changes: everybody is asked again
let aiShare=LS.get("bdoct-aishare",null);if(aiShare&&aiShare.v!==AISH)aiShare=null;
const aiSharing=()=>!!(aiShare&&aiShare.on);
/* e-mails, phone and card numbers and links out; "1.500.000" or "2 000 000" stay, they are amounts */
const aiScrub=q=>q.replace(/https?:\/\/\S+/gi,"[link]").replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g,"[e-mail]").replace(/\+\d[\d ()-]{8,}\d/g,"[number]").replace(/\(?\b\d{2,3}\)?[ -]?\d{4,5}-\d{4}\b/g,"[number]").replace(/\b\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{1,7}\b|\b\d{11,}\b/g,"[number]");
const aiPost=(b,m)=>fetch("/api/ai-share",{method:m||"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)}).then(r=>{if(!r.ok)throw Error();return r.json()});
/* after an answer: sends it (when sharing) and puts the thumbs under it */
function aiShareQ(w,q,src,tools){if(!aiSharing())return;const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,"0")).join(""),L=AILAST||{};
  const go=aiPost({id,q:aiScrub(q),lang:aiPT(q)?"pt":"en",src,kind:src==="rules"?L.kind:"",ent:src==="rules"&&L.ent!=null?String(typeof L.ent==="object"?JSON.stringify(L.ent):L.ent):"",tools:tools||[],ver:AIAPP.version}).then(()=>{const I=LS.get("bdoct-aiids",[]);I.push(id);LS.set("bdoct-aiids",I.slice(-1000));return true}).catch(()=>false);
  if(src==="none")return;
  w.insertAdjacentHTML("beforeend",`<div class="aivote"><span>${aiPT(q)?"Ajudou?":"Did this help?"}</span><button data-aiv="1" aria-label="Yes">👍</button><button data-aiv="-1" aria-label="No">👎</button></div>`);
  w.querySelector(".aivote").addEventListener("click",async e=>{const b=e.target.closest("[data-aiv]");if(!b)return;w.querySelectorAll("[data-aiv]").forEach(x=>x.classList.toggle("on",x===b));if(await go)aiPost({id,vote:+b.dataset.aiv}).catch(()=>{})})}
function aiShareLine(){const l=$("#aiShareL");if(l)l.innerHTML=aiShare?`${aiSharing()?"You're sharing your questions to train Ancient Adventurer.":"Your questions aren't kept."} <button data-aish="open">Change</button>`:""}
function aiAsk(first){const P=$("#aiPanel");if(!P||P.querySelector(".aishare"))return;const n=LS.get("bdoct-aiids",[]).length;
  P.insertAdjacentHTML("beforeend",`<div class="aishare" role="dialog" aria-modal="true" aria-labelledby="aiShT"><div>
    <h3 id="aiShT">Help train Ancient Adventurer?</h3>
    <p>We want to build our own model that understands players' questions better. For that we need real questions, and you decide if yours can be used.</p>
    <p><b>If you share, we keep:</b></p><ul><li>the question you typed, without e-mails and phone numbers</li><li>its language, what was looked up to answer it, and whether it helped</li></ul>
    <p><b>We never keep with it:</b> your account, name or IP address. Please don't type personal information in the chat.</p>
    <p>Ancient Adventurer works the same either way, and you can change this at any time under the chat.</p>
    <div class="aishb"><button data-aish="1"${!first&&aiSharing()?' class="pri"':""}>Share my questions</button><button data-aish="0"${!first&&!aiSharing()?' class="pri"':""}>Don't share</button></div>
    ${!first&&n?`<button class="aishd" data-aish="del">Delete the ${n} question${n===1?"":"s"} I shared from this computer</button>`:""}
    <small>When Ancient Adventurer can't answer by itself, the question goes to a free AI run by Cloudflare either way; without sharing, we don't keep it. <a href="#privacy">Privacy</a></small></div></div>`);
  P.querySelector(".aishare button").focus({preventScroll:true})}
if(AIAPP&&$("#aiPanel")){const P=$("#aiPanel");$("#aiF").insertAdjacentHTML("afterend",`<p class="aishl" id="aiShareL"></p>`);aiShareLine();
  $("#aiFab").addEventListener("click",()=>{if(!P.hidden&&!aiShare)aiAsk(true)});
  P.addEventListener("click",async e=>{if(e.target.closest(".aishare a")){P.hidden=true;return}const b=e.target.closest("[data-aish]");if(!b)return;const k=b.dataset.aish;
    if(k==="open")return aiAsk(false);
    if(k==="del"){b.disabled=true;try{const I=LS.get("bdoct-aiids",[]);for(let i=0;i<I.length;i+=200)await aiPost({ids:I.slice(i,i+200)},"DELETE");LS.set("bdoct-aiids",[]);b.textContent="Deleted."}catch(x){b.disabled=false;b.textContent="Couldn't delete now. Check your internet and try again."}return}
    aiShare={v:AISH,on:k==="1",t:Date.now()};LS.set("bdoct-aishare",aiShare);P.querySelector(".aishare").remove();aiShareLine();$("#aiQ").focus()})}
