/* stand-alone pages: the visit count (the same random visitor number as the calculator, see src/js/18-accounts.js) */
(function(){
  setTimeout(function(){try{
    var v=null;try{v=JSON.parse(localStorage.getItem("bdoct-vid"))}catch(e){}
    if(!v){v=Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)),function(b){return ("0"+b.toString(16)).slice(-2)}).join("");try{localStorage.setItem("bdoct-vid",JSON.stringify(v))}catch(e){}}
    var p="page:"+location.pathname.replace(/^\/|\/$|\.html$/g,"").replace(/\//g,":");
    fetch("/api/hit",{method:"POST",headers:{"content-type":"application/json"},keepalive:true,body:JSON.stringify({v:v,ps:[p]})}).catch(function(){})}catch(e){}},1500)})();
/* stand-alone pages: Google ads, only here (pages with real content) and never for donors */
(function(){
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)||document.documentElement.dataset.ads!=="1")return;
  function ads(){var s=document.createElement("script");s.async=true;s.crossOrigin="anonymous";
    s.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6137772746593463";document.head.appendChild(s)}
  fetch("/api/me").then(function(r){return r.json()}).then(function(d){if(!(d&&d.user&&d.user.donor))ads()}).catch(ads);
})();
