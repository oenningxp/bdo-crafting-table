/* ================= UNDO =================
   undoBar("Removed Beer", fn): a bar at the bottom for 7 seconds. Undo calls fn. Everything is saved in the account, so a slip on one device would
   otherwise be gone on all of them. */
let undoT=0,undoF=null;
const undoOff=()=>{clearTimeout(undoT);undoF=null;const b=document.getElementById("undoBar");if(b)b.remove()};
function undoBar(text,fn){undoOff();undoF=fn;const d=document.createElement("div");d.id="undoBar";d.setAttribute("role","status");d.innerHTML=`<span></span><button type="button" class="pri">Undo</button>`;d.firstChild.textContent=text;document.body.appendChild(d);
  d.lastChild.onclick=()=>{const f=undoF;undoOff();if(f)f()};const go=()=>{clearTimeout(undoT);undoT=setTimeout(undoOff,7000)};d.onmouseenter=()=>clearTimeout(undoT);d.onmouseleave=go;go()}
