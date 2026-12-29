/* ================= COST, PROFIT AND WEIGHT WHILE SCROLLING (phone) =================
   renderCalc fills #cSum (in the calculator) and, on a phone, #cBar: the same numbers above the bottom menu, shown while #cSum is off screen. */
function cbSee(){const b=$("#cBar"),c=$("#cSum");if(!b||!c)return;const r=c.getBoundingClientRect(),top=document.querySelector(".bar").offsetHeight+($("#jump")?$("#jump").offsetHeight:0),on=r.bottom<top||r.top>innerHeight-76;
  if(b.classList.contains("on")!==on){b.classList.toggle("on",on);document.body.classList.toggle("cbon",on)}}
let cbR=0;addEventListener("scroll",()=>{if(!cbR&&$("#cBar"))cbR=requestAnimationFrame(()=>{cbR=0;cbSee()})},{passive:true});addEventListener("resize",()=>{const b=$("#cBar");if(b&&!mobile()){b.remove();document.body.classList.remove("cbon")}else cbSee()});
addEventListener("hashchange",()=>setTimeout(()=>{if(!$("#cBar"))document.body.classList.remove("cbon")},50));
