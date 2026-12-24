/* stand-alone pages: Google ads, only here (pages with real content) and never for donors */
(function(){
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)||document.documentElement.dataset.ads!=="1")return;
  function ads(){var s=document.createElement("script");s.async=true;s.crossOrigin="anonymous";
    s.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6137772746593463";document.head.appendChild(s)}
  fetch("/api/me").then(function(r){return r.json()}).then(function(d){if(!(d&&d.user&&d.user.donor))ads()}).catch(ads);
})();
