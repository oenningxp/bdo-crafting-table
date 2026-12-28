/* ================= START: one request instead of three =================
   What a page needs when it opens (prices, news, grind rates) comes together from /api/start: a free Cloudflare
   Worker answers 100,000 requests a day. Only what this browser's own copy is too old for is asked. take(letter) gives that part once;
   null when it wasn't asked for, or the server left it out, and then the caller asks its own address. */
const START_OLD={p:()=>{const c=LS.get("bdoct-mkt",null);return !(c&&c.d&&Date.now()-c.at<30*60000)},n:()=>newsStale(),
  g:()=>{const c=LS.get("bdoct-gr",null);return !(c&&c.L&&Date.now()-c.at<6*36e5)}};
let startP=null,startW="";
function startAsk(){if(startP)return;startW=Object.keys(START_OLD).filter(k=>START_OLD[k]()).join("");const me=LS.get("bdoct-in",null)===null;
  startP=startW||me?fetch("/api/start?w="+startW,{credentials:"same-origin"}).then(r=>{if(r.ok)return r.json();if(r.status===404||r.status===500)return {};throw new Error("start "+r.status)}):Promise.resolve({})}
/* → a promise of the part, or null (ask for it on its own) */
function take(k){startAsk();if(!startW.includes(k))return null;startW=startW.replace(k,"");return startP.then(d=>d[k]||null)}
const getPart=(k,url)=>{const own=()=>fetch(url).then(r=>{if(!r.ok)throw new Error(url+" "+r.status);return r.json()}),t=take(k);return t?t.then(d=>d||own()):own()};
/* first visit of this browser: does it have a login? ("in" of /api/start) */
const startIn=()=>{startAsk();return startP.then(d=>d.in)};
