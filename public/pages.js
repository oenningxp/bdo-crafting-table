/* stand-alone pages: the visit count (the same random visitor number and waiting list as the calculator, see src/js/18-accounts.js) */
(function(){
  setTimeout(function(){try{
    var G=function(k,d){try{var x=JSON.parse(localStorage.getItem(k));return x==null?d:x}catch(e){return d}},P=function(k,x){try{localStorage.setItem(k,JSON.stringify(x))}catch(e){}};
    var v=G("bdoct-vid",""),q=G("bdoct-hq",[]);
    if(!v){v=Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)),function(b){return ("0"+b.toString(16)).slice(-2)}).join("");P("bdoct-vid",v)}
    q.push("page:"+location.pathname.replace(/^\/|\/$|\.html$/g,"").replace(/\//g,":"));
    if(q.length<40&&Date.now()-G("bdoct-hq-at",0)<6e5){P("bdoct-hq",q);return}
    P("bdoct-hq",q.slice(50));P("bdoct-hq-at",Date.now());
    fetch("/api/hit",{method:"POST",headers:{"content-type":"application/json"},keepalive:true,body:JSON.stringify({v:v,ps:q.slice(0,50)})}).catch(function(){})}catch(e){}},1500)})();
/* stand-alone pages: Google ads, only here (pages with real content) and never for donors */
(function(){
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)||document.documentElement.dataset.ads!=="1")return;
  function ads(){var s=document.createElement("script");s.async=true;s.crossOrigin="anonymous";
    s.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6137772746593463";document.head.appendChild(s)}
  var known=null;try{known=localStorage.getItem("bdoct-in")}catch(e){}
  if(known!=="1"){ads();return} /* nobody logged in on this browser: no need to ask the server */
  fetch("/api/me").then(function(r){return r.json()}).then(function(d){if(!(d&&d.user&&d.user.donor))ads()}).catch(ads);
})();
/* ================= drop chance calculator of the treasure guides =================
   Runs on the stand-alone page (added to pages.js by make_pages.py) and in the app's window for guides (13f-pages.js).
   data-tcalc: [[name, rate, "k"|"h", monsters per hour]] - rate per kill, or per hour with no drop bonus */
function tcalc(root){for(const box of root.querySelectorAll("[data-tcalc]")){if(box.dataset.on)continue;box.dataset.on=1;
  const S=JSON.parse(box.dataset.tcalc);let dr=100;try{const g=JSON.parse(localStorage.getItem("bdoct-grind")||"{}");if(g.dr>=0)dr=+g.dr}catch(e){}
  const f=(l,k,v,max,u)=>`<label><span>${l}</span><span class="tin"><input type="number" inputmode="numeric" min="0" max="${max}" data-tc="${k}" value="${v}">${u?`<i>${u}</i>`:""}</span></label>`;
  box.innerHTML=`<div class="tcin"><label class="tcw"><span>Piece</span><select data-tc="s">${S.map((x,i)=>`<option value="${i}">${x[0]}</option>`).join("")}</select></label>${f("Item drop rate bonus","dr",dr,2000,"%")}${f("Kills per hour","kh",S[0][3]||300,99999)}${f("Hours you plan to grind","h",50,99999)}</div><div class="tcout" aria-live="polite"></div>`;
  const q=k=>box.querySelector(`[data-tc="${k}"]`),out=box.querySelector(".tcout"),num=(k,m)=>Math.max(0,Math.min(m,+q(k).value||0));
  const pc=p=>p>=.9995?"over 99.9%":(p*100).toFixed(p<.01?2:1)+"%",hr=h=>!isFinite(h)?"—":h<1?Math.round(h*60)+" min":(h<20?h.toFixed(1):Math.round(h).toLocaleString("en-US"))+" h";
  function draw(){const [n,r,u]=S[+q("s").value],perKill=u==="k";q("kh").closest("label").hidden=!perKill;const p=Math.min(1,r*(1+num("dr",2000)/100)),kh=num("kh",99999),H=num("h",99999);
    /* chance of at least one in H hours; hours needed for a given chance */
    const L=perKill?-Math.log1p(-Math.min(p,.999999))*kh:p,at=c=>L>0?-Math.log(1-c)/L:Infinity;
    out.innerHTML=`<div class="big"><small>Chance in ${H.toLocaleString("en-US")} hours</small><b>${pc(1-Math.exp(-L*H))}</b></div><div><small>One on average every</small><b>${hr(1/L)}</b></div><div><small>50% of players have it by</small><b>${hr(at(.5))}</b></div><div><small>90% of players have it by</small><b>${hr(at(.9))}</b></div>`}
  box.addEventListener("input",e=>{if(e.target.dataset.tc==="s"&&S[+e.target.value][3])q("kh").value=S[+e.target.value][3];draw()});draw()}}
tcalc(document);
