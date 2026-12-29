/* ================= SECTIONS OF AN ITEM PAGE (phone) =================
   The page is up to 9 screens long on a phone: a bar under the header jumps to each part and marks the one on screen. */
const JUMP=[[/^Acquisition/,"Recipe"],[/^Calculator/,"Calculator"],[/^Base materials/,"Materials"],[/^How to obtain|^Where to buy|^Vendors/,"Where to get"],[/^Recommended buffs/,"Buffs"],[/^Used in/,"Used in"],[/^Grindspots|^Drop rates/,"Grind"],[/^Fishing|^Where to fish/,"Fishing"],[/node/i,"Nodes"],[/^Barter/,"Barter"],[/^Byproduct/,"Byproduct"]];
const jumpH=()=>{const o=[];for(const [re,n] of JUMP){const h=[...document.querySelectorAll("#view .cols h3")].find(x=>x.offsetParent&&re.test(x.textContent.trim()));if(h)o.push([n,h])}return o};
const jumpTop=()=>document.querySelector(".bar").offsetHeight;
function jumpBar(){const v=$("#view"),old=$("#jump"),L=mobile()&&DB[location.hash.slice(1)]?jumpH():[];if(L.length<3){if(old)old.remove();return}
  const names=L.map(x=>x[0]).join();if(old&&old.dataset.n===names){jumpMark();return}if(old)old.remove();
  const n=document.createElement("nav");n.id="jump";n.dataset.n=names;n.setAttribute("aria-label","Sections of this page");n.style.top=jumpTop()+"px";n.innerHTML=L.map(([t])=>`<button type="button" data-jump="${t}">${t}</button>`).join("");
  const c=v.querySelector(".cols");if(c)c.before(n);jumpMark()}
let jumpLock=0;
function jumpMark(on){const n=$("#jump");if(!n)return;if(!on){if(Date.now()<jumpLock)return;const y=jumpTop()+n.offsetHeight+30;let best=null,t0=-1e9;for(const [t,h] of jumpH()){const r=h.getBoundingClientRect().top;if(r<=y&&r>t0){t0=r;best=t}}on=best}
  n.querySelectorAll("button").forEach(b=>{const o=b.dataset.jump===on;if(o&&!b.classList.contains("on")){const l=b.offsetLeft-(n.clientWidth-b.offsetWidth)/2;n.scrollTo({left:l,behavior:"smooth"})}b.classList.toggle("on",o);b.setAttribute("aria-current",o)})}
document.addEventListener("click",e=>{const b=e.target.closest("[data-jump]");if(!b)return;const h=(jumpH().find(x=>x[0]===b.dataset.jump)||[])[1];if(!h)return;jumpLock=Date.now()+900;jumpMark(b.dataset.jump);
  scrollTo({top:scrollY+h.getBoundingClientRect().top-jumpTop()-$("#jump").offsetHeight-10,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})});
let jumpR=0;addEventListener("scroll",()=>{if(!jumpR&&$("#jump"))jumpR=requestAnimationFrame(()=>{jumpR=0;jumpMark()})},{passive:true});
/* sections come and go (materials and buffs arrive after the page): one look after the page settles */
let jumpW=0;new MutationObserver(()=>{if(!mobile()){const j=$("#jump");if(j)j.remove();return}clearTimeout(jumpW);jumpW=setTimeout(jumpBar,60)}).observe($("#view"),{childList:true,subtree:true});
addEventListener("resize",()=>{clearTimeout(jumpW);jumpW=setTimeout(()=>{const j=$("#jump");if(j&&!mobile())j.remove();else jumpBar();if($("#jump"))$("#jump").style.top=jumpTop()+"px"},150)});
