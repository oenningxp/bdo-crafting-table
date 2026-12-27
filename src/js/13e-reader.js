/* ================= the floating reader (app 1.12+) =================
   Official Black Desert pages (events, patch notes) open in a window over the app instead of the browser. The site runs in
   desktop/reader.js; here is the frame: title, back, reload, open in browser, close. */
const RD=(A=>A&&A.reader&&(!A.overlay||A.reader.overlay)?A.reader:null)(window.BDOCT_APP);
let rdOpen=null;
if(RD){let box=null,url0="",last=null;const isOff=u=>/^https:\/\/([\w-]+\.)*playblackdesert\.com\//i.test(u);
  const rect=()=>{const r=box.querySelector(".rdv").getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}};
  const shut=()=>{if(!box)return;box.remove();box=null;RD.do("close");if(last&&last.isConnected)last.focus({preventScroll:true})};
  const fit=()=>{if(!box)return;const b=document.querySelector(".bar");box.style.top=Math.max(0,b?b.getBoundingClientRect().bottom:0)+"px";RD.place(rect())};
  const open=rdOpen=(u,t,code)=>{shut();url0=u;box=document.createElement("div");box.className="rdwrap";
    box.innerHTML=`<div class="rd" role="dialog" aria-modal="true" aria-label="Official page"><div class="rdh"><button data-rd="back" disabled aria-label="Back" title="Back">←</button><button data-rd="reload" aria-label="Reload" title="Reload">⟳</button><b>${esc(t||"Black Desert Online")}</b><small class="rdu"></small><button data-rd="forget" title="Log out of the official site in this window and delete its cookies">Forget login</button><button data-rd="browser" class="rdb">Open in browser ↗</button><button data-rd="close" class="x" aria-label="Close" title="Close (Esc)">✕</button></div><div class="rdv"><p>Loading the official page…</p></div></div>`;
    document.body.append(box);fit();box.querySelector("[data-rd=close]").focus({preventScroll:true});
    box.addEventListener("click",e=>{if(e.target===box)return shut();const b=e.target.closest("[data-rd]");if(!b)return;const d=b.dataset.rd;if(d==="close")shut();else if(d==="again")open(url0,t,code);else if(d==="ext"){window.BDOCT_APP.open(url0);shut()}else if(d==="forget"){b.disabled=true;RD.do(d).then(()=>{b.textContent="Forgotten";setTimeout(()=>{if(b.isConnected){b.disabled=false;b.textContent="Forget login"}},2000)})}else{RD.do(d);if(d==="browser")shut()}});
    RD.open(u,rect(),code||"").then(ok=>{if(!ok){shut();window.BDOCT_APP.open(u)}})};
  RD.on(m=>{if(!box)return;if(m.close)return shut();
    box.querySelector("[data-rd=back]").disabled=!m.back;box.classList.toggle("busy",!!m.loading);try{box.querySelector(".rdu").textContent=m.url?"🔒 "+new URL(m.url).host:""}catch(e){}if(m.title&&!/^https?:/.test(m.title))box.querySelector(".rdh b").textContent=m.title;
    if(m.error)box.querySelector(".rdv").innerHTML=`<p>The official page didn't open. Check your internet and try again.</p><p><button data-rd="again" class="pri">Try again</button> <button data-rd="ext">Open in browser</button></p>`});
  document.addEventListener("click",e=>{if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey)return;const a=e.target.closest&&e.target.closest("a[href]");if(!a||!isOff(a.href))return;
    e.preventDefault();e.stopImmediatePropagation();last=a;const t=a.querySelector("b,h3,h2,strong");open(a.href,t?t.textContent.trim():/patch|note/i.test(a.textContent)?a.textContent.replace("↗","").trim().slice(0,90):"")},true); // before the handler in 19-events.js that sends every link to the browser
  addEventListener("keydown",e=>{if(box&&e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();shut()}},true);
  addEventListener("resize",fit);addEventListener("hashchange",shut)}
