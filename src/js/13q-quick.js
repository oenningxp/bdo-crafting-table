/* ================= TYPE IT ONCE =================
   What you already have, in one line: "wheat 500, sugar 300" + Enter. One list (have) for the calculator, the shopping list and the AFK Planner;
   an item without an amount means plenty (PLENTY). And the weight as the game shows it: "1200 / 3469". */
const PLENTY=1e9,haveV=k=>have[k]>=PLENTY?"":have[k]||"",havePh=k=>have[k]>=PLENTY?"plenty":"0",saveHave=()=>LS.set("bdoct-have",have);
/* "1,200 / 3,469" → used and limit; one number is the limit; null while the second one is still missing */
const ltNum=s=>+s.replace(/,/g,"").replace(/^(\d{1,3})\.(\d{3})$/,"$1$2")||0;
function ltParse(s){const N=String(s).match(/\d[\d.,]*/g)||[];if(!N.length)return {lt:0,ltc:0};if(N.length===1)return /\d\s*[^\d.,\sLlTt]\s*$/.test(s)?null:{lt:ltNum(N[0]),ltc:0};const a=ltNum(N[0]),b=ltNum(N[1]);return {lt:Math.max(a,b),ltc:Math.min(a,b)}}
const ltVal=()=>settings.lt?(settings.ltc?`${settings.ltc} / ${settings.lt}`:String(settings.lt)):"";
const ltHtml=(id,t)=>`<label title="As the game shows it in your inventory: what you carry now / your limit. The limit alone works too.">${t}<input type="text" id="${id}" autocomplete="off" value="${ltVal()}" placeholder="1200 / 3469"></label>`;
function ltSet(s){const p=ltParse(s);if(!p)return false;settings.lt=p.lt;settings.ltc=p.ltc;LS.set("bdoct-set",settings);return true}
/* the text → [[name, amount or 0]…]. Commas inside a number are thousands, the others separate items */
const qhNum=s=>{const k=/k$/i.test(s),n=k?parseFloat(s):+s.replace(/^(\d{1,3})((?:\.\d{3})+)$/,x=>x.replace(/\./g,""));return Math.min(PLENTY-1,Math.floor((n||0)*(k?1000:1)))};
function qhParse(t){const out=[];for(const g of String(t).replace(/(\d),(?=\d{3}(?!\d))/g,(m,d,i,s)=>/^\d{3}\s*[a-z]/i.test(s.slice(i+2))&&/[a-z]/i.test(s.slice(0,i).split(/[,;\n]/).pop())?m:d).split(/[,;\n\t]+/)){const s=g.trim();if(!s)continue;
    if(/^\d/.test(s))for(const m of s.matchAll(/(\d[\d.]*k?)(?:\s*[×]\s*|\s+x\s+|\s*)([^\d]+)/gi))out.push([m[2].trim(),qhNum(m[1])]);
    else for(const m of s.matchAll(/([^\d]+?)(?:(?:\s*[×:=(]\s*|\s+x?\s*)(\d[\d.]*k?)\)?|$)/gi))if(m[1].trim())out.push([m[1].trim(),m[2]?qhNum(m[2]):0])}
  return out}
const qhCand=()=>tab===AFT?afMats():new Set(slKeys().length?Object.keys(slRun().tot):[]);
/* best items for a name: the exact one first, then the ones of this page, then any ingredient, a typo last */
function qhFind(name,C,max){const q=norm(name),W=q.split(" "),L=[];if(q.length<2)return [];
  for(const k in DB){const c=C.has(k);if(!c&&!USED[k])continue;const n=norm(nm(k)),i=n.indexOf(q),s=n===q?0:i===0?1:i>0?2:W.every(w=>n.includes(w))?3:-1;if(s>=0)L.push([k,s*10+(s&&!c?15:c?0:1)+Math.min(9,n.length/10)])}
  if(!L.length)for(const [k,c] of searchNear(name))if(C.has(k)||USED[k])L.push([k,c+(C.has(k)?0:1)]);
  return L.sort((a,b)=>a[1]-b[1]).slice(0,max).map(x=>x[0])}
const qhHtml=()=>`<div class="afh"><label>I already have<input id="qhIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="wheat 500, sugar 300"></label><p class="note">Press Enter to add. Several at once with commas; no amount means plenty.</p><div id="qhSug" class="lchips"></div><p class="note" id="qhMsg" role="status"></p><div id="qhChips" class="afx"></div></div>`;
function qhChips(){const b=$("#qhChips");if(!b)return;const K=Object.keys(have).filter(k=>DB[k]&&have[k]>0).sort((a,b)=>nm(a).localeCompare(nm(b)));
  b.innerHTML=K.map(k=>`<div>${slot(k,30)}<span>${esc(nm(k))}</span><input type="number" min="0" inputmode="numeric" data-qhn="${esc(k)}" value="${haveV(k)}" placeholder="plenty" aria-label="How many ${esc(nm(k))}"><button data-qhx="${esc(k)}" aria-label="Remove ${esc(nm(k))}">✕</button></div>`).join("")+(K.length>1?`<button data-qhx="*">Clear all</button>`:"")}
/* the page counts again; the field keeps its text and the cursor */
function qhDone(){saveHave();qhChips();if(tab===AFT){const o=$("#aOut");if(o)afPaint()}else if(tab===SLT){const i=$("#qhIn"),v=i&&i.value,m=$("#qhMsg")&&$("#qhMsg").textContent;slRe();const n=$("#qhIn");if(n&&i){n.value=v;$("#qhMsg").textContent=m;n.focus()}}}
function qhSug(){const i=$("#qhIn"),P=qhParse(i.value),l=P[P.length-1],b=$("#qhSug");b.innerHTML=l&&!/[,;]\s*$/.test(i.value)?qhFind(l[0],qhCand(),6).map((k,j)=>`<button type="button" data-qha="${esc(k)}" class="${j?"":"on"}">${esc(nm(k))}${l[1]?` × ${fmt(l[1])}`:""}</button>`).join(""):""}
function qhAdd(text,pick){const P=qhParse(text),C=qhCand(),ok=[],no=[];P.forEach(([n,q],j)=>{const k=pick&&j===P.length-1?pick:qhFind(n,C,1)[0];if(!k){no.push(q?`${n} ${q}`:n);return}have[k]=q||PLENTY;ok.push(q?`${nm(k)} × ${fmt(q)}`:`${nm(k)} (plenty)`)});
  const i=$("#qhIn");i.value=no.join(", ");$("#qhSug").innerHTML="";$("#qhMsg").textContent=[ok.length?`Added ${ok.join(", ")}.`:"",no.length?`Not found: ${no.join(", ")}.`:""].filter(Boolean).join(" ");if(ok.length)qhDone();const f=$("#qhIn");if(f)f.focus()}
$("#view").addEventListener("input",e=>{if(e.target.id==="qhIn"){$("#qhMsg").textContent="";qhSug()}});
/* a list copied from a sheet or a chat comes with line breaks, which a one-line field would glue together */
$("#view").addEventListener("paste",e=>{if(e.target.id!=="qhIn")return;const t=(e.clipboardData||window.clipboardData).getData("text");if(!/[\r\n]/.test(t))return;e.preventDefault();qhAdd((e.target.value?e.target.value+", ":"")+t.replace(/\t+/g," ").replace(/[\r\n]+/g,", "))});
$("#view").addEventListener("keydown",e=>{if(e.key!=="Enter"||e.isComposing)return;const t=e.target;if(t.id==="qhIn"){e.preventDefault();if(t.value.trim())qhAdd(t.value)}else if(t.id==="aLt"||t.id==="aH"||t.id==="aSec"){const n=$("#qhIn");if(n){e.preventDefault();n.focus()}}});
$("#view").addEventListener("change",e=>{const k=e.target.dataset.qhn;if(k===undefined)return;const v=Math.max(0,Math.floor(+e.target.value||0));have[k]=v||PLENTY;qhDone()});
$("#view").addEventListener("click",e=>{const x=e.target.closest("[data-qha],[data-qhx]");if(!x)return;if(x.dataset.qha){qhAdd($("#qhIn").value,x.dataset.qha);return}
  const was={...have},k=x.dataset.qhx;if(k==="*")have={};else delete have[k];qhDone();undoBar(k==="*"?"What you have was cleared":`${nm(k)} removed`,()=>{have={...was,...have};qhDone()})});
/* the planner had a list of its own (AF.have, 0 = plenty) until 29/12/2026: it joins the common one */
function haveMig(){const o=AF.have||{},K=Object.keys(o);if(!K.length)return;for(const k of K)if(!have[k])have[k]=o[k]>0?o[k]:PLENTY;AF.have={};saveHave();afSave()}
setTimeout(haveMig);
