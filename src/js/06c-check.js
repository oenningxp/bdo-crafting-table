/* ================= TOO MANY REQUESTS =================
   The server's front door (Cloudflare) can ask for a check, or for a pause, when one address asks for too much. The page's own requests
   can't show that check, so it is opened in a tab (/api/check); the desktop app, or a plain pause, only needs a few seconds. */
const ckFetch=window.fetch.bind(window);let ckT=0;
window.fetch=async(u,o)=>{const r=await ckFetch(u,o);
  if((r.status===403||r.status===429)&&/^\/api\//.test(String(u&&u.url||u))&&/text\/html/.test(r.headers.get("content-type")||""))ckShow(r.headers.get("cf-mitigated")==="challenge"&&!window.BDOCT_APP);
  return r};
function ckShow(ask){if(document.getElementById("ckBox"))return;
  document.body.insertAdjacentHTML("beforeend",`<div id="ckBox" role="alertdialog" aria-labelledby="ckH"><b id="ckH">${ask?"Quick check":"One moment"}</b><p>${ask?"There were a lot of requests from your connection. Confirm you're a person and carry on.":"There were a lot of requests from your connection. You can carry on in a few seconds."}</p>${ask?`<a class="btn pri" id="ckGo" href="/api/check" target="_blank">I'm a person</a>`:`<button class="pri" id="ckGo" disabled>Try again in 12</button>`}</div>`);
  const b=document.getElementById("ckGo"),again=()=>location.reload();
  if(ask){try{new BroadcastChannel("bdoct-check").onmessage=again}catch(e){}return}
  let n=12;clearInterval(ckT);ckT=setInterval(()=>{if(--n>0){b.textContent=`Try again in ${n}`;return}clearInterval(ckT);b.disabled=false;b.textContent="Try again"},1000);b.onclick=again}
