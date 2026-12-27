/* ================= our own pages inside the app =================
   Recipe pages, Guides, About, Contact, "Use with Claude" are separate pages of the site. In the app a new tab doesn't exist, so
   they open in a floating window like the official pages (13e-reader.js): the text of the page, without its header and scripts. */
/* the packed page can be older than the site, or missing: /pa holds the current ones as data the app can download (build.py) */
const PAGEV=%%PAGEV%%;
if(window.BDOCT_APP){let box=null,hist=[],css=null,last=null;const PG=/^\/(recipes|guides|about|contact|claude|privacy|recipe\/[\w%'.-]+|guide\/[\w-]+)$/;
  const shut=()=>{if(!box)return;box.remove();box=null;hist=[];if(last&&last.isConnected)last.focus({preventScroll:true})};
  const top=()=>{if(!box)return;const b=document.querySelector(".bar");box.style.top=Math.max(0,b?b.getBoundingClientRect().bottom:0)+"px"};
  async function load(P){const [p,at]=P.split("#");const v=box.querySelector(".pgv"),me=box;try{
      const pj=async k=>{if(!PAGEV[k])return null;try{const r=await fetch("/pa/"+PAGEV[k]);return r.ok?await r.json():null}catch(e){return null}};
      if(!css)css=((await pj("css"))||{css:await (await fetch("/pages.css")).text()}).css.replace(/@font-face\{[^}]*\}/g,"").replace(/:root/g,":host").replace(/(^|[},\s])(?:html|body)(?=[\s{.,:>])/g,"$1.pgb");
      const j=await pj(p.replace(/\.html$/,"")),d=new DOMParser().parseFromString(j?`<title>${j.t}</title>${j.m}`:await (await fetch(p.replace(/\.html$/,"")+".html")).text(),"text/html"),m=d.querySelector("main");if(box!==me)return;if(!m||d.querySelector("#view"))throw 0;
      d.querySelectorAll("script").forEach(x=>x.remove());if(box!==me)return;
      if(!v.shadowRoot)v.attachShadow({mode:"open"}).addEventListener("click",go);
      v.shadowRoot.innerHTML=`<style>${css}\n:host{display:block}.pgb{min-height:100%;margin:0}</style><div class="pgb">${m.outerHTML}</div>`;v.scrollTop=0;tcalc(v.shadowRoot);if(at){const t=v.shadowRoot.getElementById(at);if(t)t.scrollIntoView()}
      box.querySelector(".rdh b").textContent=(d.title||"").split("|")[0].trim()||"BDO Crafting Table";box.querySelector("[data-pg=back]").disabled=hist.length<2}
    catch(e){if(box===me){const u="https://bdocraft.com"+p;shut();window.BDOCT_APP.open(u)}}}
  function to(p){hist.push(p);load(p)}
  function openPage(p){shut();box=document.createElement("div");box.className="rdwrap";
    box.innerHTML=`<div class="rd" role="dialog" aria-modal="true" aria-label="Page"><div class="rdh"><button data-pg="back" disabled aria-label="Back" title="Back">←</button><b>BDO Crafting Table</b><button data-pg="browser">Open in browser ↗</button><button data-pg="close" class="x" aria-label="Close" title="Close (Esc)">✕</button></div><div class="pgv" tabindex="0"></div></div>`;
    document.body.append(box);top();box.querySelector(".pgv").focus({preventScroll:true});
    box.addEventListener("click",e=>{if(e.target===box)return shut();const b=e.target.closest("[data-pg]");if(!b)return;const d=b.dataset.pg;
      if(d==="close")shut();else if(d==="back"){hist.pop();load(hist[hist.length-1])}else{window.BDOCT_APP.open("https://bdocraft.com"+hist[hist.length-1]);shut()}});to(p)}
  /* links: our pages stay here, "/#item" goes to the app, the rest to the browser */
  function go(e){const a=e.target.closest&&e.target.closest("a[href]");if(!a||e.defaultPrevented)return;const h=a.getAttribute("href");
    const p=h.replace(/^https:\/\/(www\.)?bdocraft\.com(?=\/|$)/,"")||"/";e.stopPropagation();
    if(/^(mailto|https?):/.test(p)){e.preventDefault();if(/^http/.test(p))window.BDOCT_APP.open(p);else location.href=p;return}
    if(p.startsWith("#")){e.preventDefault();const t=e.currentTarget.getElementById&&e.currentTarget.getElementById(p.slice(1));if(t)t.scrollIntoView();return}
    e.preventDefault();const q=p.split(/[?#]/)[0].replace(/\.html$/,""),it=/^\/recipe\/(.+)$/.exec(q);
    if(it&&DB[decodeURIComponent(it[1])]){shut();location.hash=it[1];return} /* an item in a guide opens its own page in the app */
    if(PG.test(q)){if(box)to(q+(p.includes("#")?p.slice(p.indexOf("#")):""));else openPage(q);return}
    shut();location.hash=p.includes("#")?p.slice(p.indexOf("#")+1):""}
  document.addEventListener("click",e=>{if(e.button||e.ctrlKey||e.metaKey)return;const a=e.target.closest&&e.target.closest("a[href]");if(!a)return;const h=a.getAttribute("href");if(!PG.test(h.split(/[?#]/)[0]))return;e.preventDefault();e.stopImmediatePropagation();last=a;openPage(h.split(/[?#]/)[0])},true);
  addEventListener("keydown",e=>{if(box&&e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();shut()}},true);
  addEventListener("resize",top);addEventListener("hashchange",shut)}
