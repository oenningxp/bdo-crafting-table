/* ================= GAME CLOCK (app and site, not in the overlay) =================
   A BDO day lasts 4 real hours, locked to UTC: day 07:00–22:00 takes 200 min (from 00:20 UTC, every 4 h),
   night 22:00–07:00 takes 40 min. Resets are at 00:00 UTC: daily, Thursday (weekly), Sunday (Black Shrine). */
function gameTime(now){const p=(((now/60000-20)%240)+240)%240,day=p<200;
  const m=Math.floor(day?420+p*4.5:1320+(p-200)*13.5)%1440;
  return {p,day,txt:String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0"),left:(day?200:240)-p}}
const gcDur=min=>{const m=Math.max(1,Math.ceil(min)),D=Math.floor(m/1440),H=Math.floor(m%1440/60),M=m%60;
  return D?`${D}d ${H}h`:H?`${H}h ${String(M).padStart(2,"0")}m`:`${M}m`};
/* minutes until the next 00:00 UTC, on a given weekday (0 = Sunday) when asked */
function gcReset(now,wd){const d=new Date(now);let t=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1);
  if(wd!=null)while(new Date(t).getUTCDay()!==wd)t+=864e5;return (t-now)/60000}
(function(){const A=window.BDOCT_APP;if((A&&A.overlay)||location.search.includes("overlay=1"))return;
  const bar=document.querySelector(".bar"),srch=bar&&bar.querySelector(".srch");if(!srch)return;
  const SUN='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/></svg>';
  const MOON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z"/></svg>';
  srch.insertAdjacentHTML("beforebegin",`<button id="gclk" class="gclk" type="button" aria-haspopup="dialog" aria-expanded="false" title="Game time"></button>`);
  document.body.insertAdjacentHTML("beforeend",`<div id="gcpop" class="gcpop" role="dialog" aria-label="Game time" hidden></div>`);
  const btn=$("#gclk"),pop=$("#gcpop"),last={};
  const put=(el,k,html)=>{if(last[k]!==html){last[k]=html;el.innerHTML=html}};
  const nextBoss=now=>{const L=bossSpawns().filter(x=>x.t>now);return L.length?{t:L[0].t,list:L.filter(x=>x.t===L[0].t).map(x=>x.b)}:null};
  function draw(){const now=Date.now(),g=gameTime(now),B=nextBoss(now),ico=g.day?SUN:MOON,next=`${g.day?"Night":"Day"} in ${gcDur(g.left)}`;
    btn.classList.toggle("night",!g.day);pop.classList.toggle("night",!g.day);
    const badges=B?B.list.map(b=>bBadge(b)).join(""):"",names=B?B.list.map(b=>esc(b.n)).join(" + "):"",in_=B?gcDur((B.t-now)/60000):"";
    put(btn,"b",`<span class="gcico">${ico}</span><span class="gct"><b>${g.txt}</b><small>${next}</small></span>${B?`<span class="gcboss"><span class="gcbd">${badges}</span><span class="gct"><b>${names}</b><small>in ${in_}</small></span></span>`:""}`);
    if(pop.hidden)return;
    const tile=(n,m)=>`<div class="gctile"><small>${n}</small><b>${gcDur(m)}</b></div>`;
    put(pop,"p",`<div class="gchead"><span class="gcico">${ico}</span><div><b>${g.txt}</b><small>${g.day?"Day":"Night"} · ${next.toLowerCase()}</small></div></div>
      <div class="gcbar"><i style="left:${(g.p/240*100).toFixed(1)}%"></i></div>
      <div class="gcscale"><span>07:00</span><span style="left:83.33%">22:00</span><span>07:00</span></div>
      <div class="gctiles">${tile("Daily reset",gcReset(now))}${tile("Weekly reset",gcReset(now,4))}${tile("Black Shrine",gcReset(now,0))}</div>
      ${B?`<button type="button" class="gcnext" data-gcboss><span class="gcbd">${badges}</span><span class="gct"><b>${names}</b><small>at ${lTime(B.t)}</small></span><em>in ${in_}</em></button>`:""}`)}
  const open=o=>{pop.hidden=!o;btn.setAttribute("aria-expanded",o);if(!o)return;last.p="";draw();
    const r=btn.getBoundingClientRect(),w=pop.offsetWidth;pop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+"px";pop.style.top=r.bottom+8+"px"};
  btn.addEventListener("click",e=>{e.stopPropagation();open(pop.hidden)});
  pop.addEventListener("click",e=>{e.stopPropagation();if(e.target.closest("[data-gcboss]")){open(false);openTab("Boss Timer")}});
  document.addEventListener("click",()=>{if(!pop.hidden)open(false)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!pop.hidden){open(false);btn.focus()}});
  addEventListener("resize",()=>{if(!pop.hidden)open(false)});
  /* the clock, the account name and the buttons take room from the search box: the longest hint that fits, so it is never cut */
  const q=srch.querySelector("input"),long=q&&q.placeholder,cx=document.createElement("canvas").getContext("2d"),hint=()=>{if(!q||!q.offsetWidth)return;const s=getComputedStyle(q),r=q.getBoundingClientRect(),k=srch.querySelector("kbd"),end=k&&k.offsetWidth?Math.min(r.right-parseFloat(s.paddingRight),k.getBoundingClientRect().left-6):r.right-parseFloat(s.paddingRight),w=end-r.left-parseFloat(s.paddingLeft)-6;
    cx.font=s.fontWeight+" "+s.fontSize+" "+s.fontFamily;const t=[long,"Search any item…","Search…","Search"].find(x=>cx.measureText(x).width<=w)||"";if(q.placeholder!==t)q.placeholder=t};
  if(q){new ResizeObserver(hint).observe(q);document.fonts.ready.then(hint);hint()}
  draw();setInterval(draw,1000);
})();
