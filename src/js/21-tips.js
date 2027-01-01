/* ================= FIRST VISIT =================
   Three short tips, once, for someone who never used the site: search, swap an ingredient, save the recipe. Each shows when its button is on
   screen; Skip ends all. bdoct-tips = bits already seen (goes to the account like every other choice). */
const TIPS=[["Search anything","Type an item, an ingredient or an old name. A typo is fine.",()=>mobile()?$("#qBtn"):$("#q")],
  ["Swap ingredients","This recipe takes other items here too. The cheapest is picked for you; tap to choose your own.",()=>document.querySelector("#view .mat .swap")],
  ["Keep this recipe","Tap the star to save it in My Recipes. With an account it follows you to every device.",()=>$("#favBtn")]];
let tipOn=-1,tipEl=null;
const tipSeen=()=>+LS.get("bdoct-tips",0)||0;
function tipHide(){const b=$("#tipBox");if(b)b.remove();if(tipEl)tipEl.classList.remove("tipmark");tipEl=null;tipOn=-1}
function tipPlace(){const b=$("#tipBox");if(!b||!tipEl)return;if(!tipEl.isConnected||!tipEl.offsetParent){tipHide();return}const r=tipEl.getBoundingClientRect(),w=b.offsetWidth,h=b.offsetHeight,below=r.bottom+10+h<innerHeight;if(r.bottom<0||r.top>innerHeight){b.style.visibility="hidden";return}
  b.style.visibility="";b.style.left=Math.max(10,Math.min(r.left+r.width/2-w/2,innerWidth-w-10))+"px";b.style.top=(below?r.bottom+10:Math.max(10,r.top-h-10))+"px"}
function tipNext(){const s=tipSeen();if(OVL||s>=7||tipOn>=0||document.querySelector(".open,.lpop,#ckBox"))return;
  const i=TIPS.findIndex((t,j)=>{if(s&(1<<j))return false;const e=t[2]();return e&&e.offsetParent});if(i<0)return;tipOn=i;tipEl=TIPS[i][2]();tipEl.classList.add("tipmark");
  document.body.insertAdjacentHTML("beforeend",`<div id="tipBox" role="dialog" aria-label="${TIPS[i][0]}"><b>${TIPS[i][0]}</b><p>${TIPS[i][1]}</p><div><small>${i+1} of ${TIPS.length}</small>${i<2?`<button type="button" data-tip="7">Skip tips</button>`:""}<button type="button" class="pri" data-tip="${1<<i}">Got it</button></div></div>`);
  if(i){const r=tipEl.getBoundingClientRect();if(r.top<80||r.bottom>innerHeight-160)tipEl.scrollIntoView({block:"center"})}tipPlace()}
function tipDone(bit){LS.set("bdoct-tips",tipSeen()|bit);tipHide();if(bit<7)setTimeout(tipNext,350)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-tip]");if(b){tipDone(+b.dataset.tip);return}if(tipEl&&tipEl.contains(e.target))tipDone(1<<tipOn)},true);
addEventListener("scroll",tipPlace,{passive:true,capture:true});addEventListener("resize",tipPlace);addEventListener("hashchange",()=>{if(tipOn>=0)tipHide();setTimeout(tipNext,700)});
$("#q").addEventListener("input",()=>{if(tipOn===0)tipDone(1)});
/* only someone new: no account here, nothing opened before, not the game overlay */
if(!(window.BDOCT_APP&&BDOCT_APP.overlay)&&!LS.get("bdoct-tips",0)){if(ME||LS.get("bdoct-in",0)||recent.length>1||fav.length)LS.set("bdoct-tips",7);else setTimeout(tipNext,2500)}
