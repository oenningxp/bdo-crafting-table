/* ================= ADS & DONATIONS =================
   Ads: Google AdSense, filled in once the AdSense account for bdocraft.com is approved (ADS.client / ADS.slot).
   Never shown to donors, in the desktop app, or before the account is known. */
const ADS={client:"ca-pub-6137772746593463",slot:""};
let adsDone=false; /* the AdSense script loads only when an ad is shown (never on menus, login or empty screens: AdSense policy) */
function paintAds(){const bar=$("#adBar");const on=!!(ADS.client&&ADS.slot)&&!!DB[location.hash.slice(1)]&&!window.BDOCT_APP&&!(ME&&ME.donor)&&location.hostname!=="localhost";
  bar.hidden=!on;if(!on){bar.innerHTML="";return}
  if(!bar.firstChild){bar.innerHTML=`<small>Ad · <a href="#donate">remove ads</a></small><ins class="adsbygoogle" style="display:block;width:100%;height:90px" data-ad-client="${esc(ADS.client)}" data-ad-slot="${esc(ADS.slot)}" data-full-width-responsive="false"></ins>`;
    if(!adsDone){adsDone=true;const sc=document.createElement("script");sc.async=true;sc.crossOrigin="anonymous";sc.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+encodeURIComponent(ADS.client);document.head.appendChild(sc)}
    try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch(e){}}}
const donTag=()=>`<span class="dtag" title="Supports BDO Crafting Table">♥ Donator</span>`;
let donAmt=LS.get("bdoct-donamt",5);
function renderDonate(thanks){const v=$("#view");
  v.innerHTML=`<div class="home don"><h2>♥ Support BDO Crafting Table</h2>
    ${thanks?`<div class="bnext"><b>Thank you!</b> <span id="donWait">${ME&&ME.donor?"Your account now has the Donator tag and no ads.":"Confirming your payment…"}</span></div>`:""}
    <p>The site and the app are free and made in spare time. A donation helps pay for the server and the domain, and keeps new features coming.</p>
    <ul class="dperks"><li>No ads, forever, on your account</li><li>The ${donTag()} tag next to your name</li><li>Any amount from <b>$1</b></li></ul>
    ${ME&&ME.donor?`<p class="note">You're already a Donator — thank you! You can donate again any time.</p>`:""}
    ${ME?`<div class="damts">${[1,3,5,10,20].map(a=>`<button data-damt="${a}" class="${+donAmt===a?"on":""}">$${a}</button>`).join("")}<label>$ <input type="number" id="donIn" min="1" max="1000" step="1" value="${esc(String(donAmt))}"></label></div>
      <div class="acts"><button class="pri" id="donGo">♥ Donate $<span id="donShow">${esc(String(donAmt))}</span></button><span class="note" id="donMsg"></span></div>
      <p class="note">Payment by card, Apple Pay or Google Pay on Stripe's secure page. We never see your card. Linked to your account <b>${esc(ME.nick||"")}</b>.</p>`
    :`<p class="note">Log in first, so the donation is linked to your account and the perks stay with you on every device.</p><div class="acts"><button class="pri" id="donLogin">Log in / Register</button></div>`}</div>`;
  if(thanks&&!(ME&&ME.donor)){let n=0;const poll=()=>api("me").then(d=>{ME=d.user;paintMe();paintAds();if(ME&&ME.donor){const w=$("#donWait");if(w)w.textContent="Your account now has the Donator tag and no ads."}else if(++n<12)setTimeout(poll,4000);else{const w=$("#donWait");if(w)w.textContent="Payment received — the perks can take a minute to show. Reload the page in a little while."}}).catch(()=>{});setTimeout(poll,1500)}}
function setDonAmt(a){a=Math.max(1,Math.min(1000,Math.round(+a||0)));donAmt=a;LS.set("bdoct-donamt",a);const sh=$("#donShow");if(sh)sh.textContent=a;document.querySelectorAll("[data-damt]").forEach(b=>b.classList.toggle("on",+b.dataset.damt===a));const i=$("#donIn");if(i&&+i.value!==a)i.value=a}
$("#view").addEventListener("click",e=>{
  const b=e.target.closest("[data-damt]");if(b){setDonAmt(b.dataset.damt);return}
  if(e.target.closest("#donLogin")){$("#authBtn").click();return}
  if(e.target.closest("#donGo")){const m=$("#donMsg"),a=Math.round(+($("#donIn").value||donAmt));if(!(a>=1)){m.textContent="Minimum is $1.";return}setDonAmt(a);m.textContent="Opening the payment page…";
    api("donate",{amount:a}).then(d=>{if(window.BDOCT_APP){window.open(d.url,"_blank");m.textContent="The payment page opened in your browser. Come back here when you're done.";addEventListener("focus",()=>api("me").then(x=>{ME=x.user;paintMe();paintAds()}).catch(()=>{}),{once:true})}else location.href=d.url}).catch(err=>{m.textContent=err.message||"Couldn't open the payment page."})}});
$("#view").addEventListener("input",e=>{if(e.target.id==="donIn"&&+e.target.value>=1)setDonAmt(e.target.value)});
