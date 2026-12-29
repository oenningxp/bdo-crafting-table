/* ================= THIS RECIPE FAILED =================
   What the player put in and what the game refused, sent as a suggestion with everything needed to check it. No account needed. */
function rfOpen(id){const r=recipe(id);if(!r)return;COST={};
  libPop(`${libHead(slot(id,40),"This recipe failed",nm(id)+" · "+(r.pt||r.sk))}<form id="rfForm" data-id="${esc(id)}"><p class="note">Choose what you used and tick what the game didn't accept. We check it and fix the recipe for everyone.</p>
   ${r.i.map((x,j)=>{const c=pickAlt(x,new Set()),O=[...new Set([x[0],...(x[2]||[])])];return `<div class="rfr"><label title="The game didn't accept this one"><input type="checkbox" data-rfx="${j}"> Failed</label><b>${fmt(x[1])}×</b>${O.length>1?`<select data-rfs="${j}" aria-label="Ingredient ${j+1}">${O.map(k=>`<option value="${esc(k)}"${k===c?" selected":""}>${esc(nm(k))}</option>`).join("")}</select>`:`<span data-rfs="${j}" data-v="${esc(x[0])}">${x.en?`+${x.en} `:""}${esc(nm(x[0]))}</span>`}</div>`}).join("")}
   <label class="rfn">Anything else? (optional)<textarea id="rfNote" rows="3" maxlength="600" placeholder="For example: made at the Cooking Utensil, the amount was wrong…"></textarea></label>
   <div class="acts"><button class="pri">Send</button><span class="note" id="rfMsg" role="status"></span></div></form>`,"This recipe failed")}
document.addEventListener("click",e=>{const b=e.target.closest("[data-failed]");if(b)rfOpen(b.dataset.failed)});
document.addEventListener("submit",async e=>{const f=e.target.closest("#rfForm");if(!f)return;e.preventDefault();const id=f.dataset.id,r=recipe(id),used=j=>{const x=f.querySelector(`[data-rfs="${j}"]`);return `${r.i[j][1]}x ${nm(x.value||x.dataset.v)}`},bad=[...f.querySelectorAll("[data-rfx]:checked")].map(x=>used(+x.dataset.rfx)),note=$("#rfNote").value.trim(),m=$("#rfMsg"),b=f.querySelector(".pri");
  if(!bad.length&&!note){m.textContent="Tick what failed or write a few words.";return}b.disabled=true;
  const text=[`[Recipe failed] ${nm(id)} — ${r.pt||r.sk}`,`Used: ${r.i.map((_x,j)=>used(j)).join(", ")}`,bad.length?`Didn't work: ${bad.join(", ")}`:"",note?`Note: ${note}`:""].filter(Boolean).join("\n");
  try{await api("suggestions",{kind:"recipe",item:id,text});f.innerHTML=`<p class="cltout">Thanks! We'll check this recipe.</p>`}catch(x){m.textContent=x.message;b.disabled=false}});
