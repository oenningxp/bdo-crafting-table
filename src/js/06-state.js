/* ================= STATE ================= */
const TABS=["Home","Nodes","Fishing","Alchemy","Cooking","Processing","Gathering","Barter","AFK Planner","Shopping List","Craft House","Vendors","Grind","Artifacts & Lightstones","Alchemy Stones","Fitness","Royal Workshop","Carrack","Treasure Codex","Classes","Journals","Boss Timer","Coupons","Patch & Events","Community Websites","My Recipes"];
/* tabs that share one place in the row; the menu opens under it */
const TGROUP={"Life Skills":["Fishing","Alchemy","Cooking","Processing","Gathering","Barter","AFK Planner"],"Guides":["Alchemy Stones","Fitness","Royal Workshop","Carrack","Treasure Codex"]};
const LST="Artifacts & Lightstones",SKL="Classes",JNL="Journals",AFT="AFK Planner",SLT="Shopping List",STN="Alchemy Stones",FTT="Fitness",RWK="Royal Workshop",KRT="Carrack",TCX="Treasure Codex",CWB="Community Websites",LIBTABS=[CWB,LST,STN,FTT,RWK,KRT,TCX,SKL,JNL,AFT,SLT];
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{const t=JSON.stringify(v),ch=localStorage.getItem(k)!==t;localStorage.setItem(k,t);if(ch)syncMark(k)}catch(e){}}}; // syncMark (13l-list.js): what a player sets goes to the account
let prices=LS.get("bdoct-prices",{}),buy=LS.get("bdoct-buy",{}),rsel=LS.get("bdoct-rsel",{}),fav=LS.get("bdoct-fav",[]),have=LS.get("bdoct-have",{}),recent=LS.get("bdoct-recent",[]),settings=Object.assign({qty:10,vp:true},LS.get("bdoct-set",{}));delete settings.icons;delete settings.yld;
let tab=location.hash.length>1?LS.get("bdoct-tab","Alchemy"):"Home";if(tab==="Class Skills")tab="Classes"; /* renamed 01/01/2027 */ // the app opens on Home; a link to a page keeps its tab
let DB={};
let USED={},TABN={};
const rebuild=()=>{DB=Object.assign({},BASE);
  USED={};TABN={};for(const k in DB){const it=DB[k];(it.r||[]).forEach(r=>r.i.forEach(x=>{(USED[x[0]]??=new Set()).add(k);(x[2]||[]).forEach(a=>(USED[a]??=new Set()).add(k))}));(it.tabs||[]).forEach(t=>TABN[t]=(TABN[t]||0)+1)}};rebuild();
const nm=id=>DB[id]?DB[id].n:id;
const fmt=n=>Math.round(n).toLocaleString("en-US");
const recipe=id=>{const rs=DB[id]&&DB[id].r;if(!rs||!rs.length)return null;return rs[Math.min(rsel[id]||0,rs.length-1)]};
const usedIn=id=>[...(USED[id]||[])].filter(k=>DB[k]);
const $=s=>document.querySelector(s);
let kbIndex=-1;
let openG=LS.get("bdoct-open",{});


/* the search shortcut: chosen in App settings, kept in the account; none until the person picks one */
let SKEY="";try{const v=JSON.parse(localStorage.getItem("bdoct-skey"));if(typeof v==="string")SKEY=v}catch(e){}
const keyName=e=>{const k=e.key;if(/^F\d{1,2}$/.test(k))return k;if(k===" ")return"Space";if(k.length===1)return k.toUpperCase();
  return{ArrowUp:"Up",ArrowDown:"Down",ArrowLeft:"Left",ArrowRight:"Right",Enter:"Return",Tab:"Tab",Insert:"Insert",Delete:"Delete",Home:"Home",End:"End",PageUp:"PageUp",PageDown:"PageDown"}[k]||null};
function keyCombo(e){if(!e.key||["Control","Alt","Shift","Meta"].includes(e.key))return "";const k=keyName(e);return k?[e.ctrlKey&&"Control",e.altKey&&"Alt",e.shiftKey&&"Shift",e.metaKey&&"Super",k].filter(Boolean).join("+"):""}
function skPaint(){for(const k of document.querySelectorAll("[data-skey]")){k.textContent=SKEY.replace("Control","Ctrl");k.hidden=!SKEY;const h=k.closest(".kbdh");if(h)h.hidden=!SKEY}
  const q=document.querySelector("#q"),k=document.querySelector(".srch kbd");if(q)q.style.setProperty("--kw",SKEY&&k?k.offsetWidth+16+"px":"38px");const i=document.querySelector("#scSearch");if(i&&document.activeElement!==i)i.value=SKEY}
skPaint();
