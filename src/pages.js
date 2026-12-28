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
