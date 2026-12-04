/* ================= SEARCH (fuzzy, aliases, typos) ================= */
const norm0=s=>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/['’]/g,"").replace(/[^a-z0-9]+/g," ").trim();
/* names are normalised once (search runs over ~9000 names per keystroke) */
const NORMC=new Map();const norm=s=>{let v=NORMC.get(s);if(v===undefined){v=norm0(s);if(NORMC.size<60000)NORMC.set(s,v)}return v};
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]}
function score(q,name){const n=norm(name);if(!q)return 0;if(n===q)return 100;if(n.startsWith(q))return 85;if(n.includes(q))return 70;
  const qt=q.split(" "),nt=n.split(" ");let hit=0;
  for(const w of qt){if(nt.some(t=>t.startsWith(w)))hit+=1;else if(w.length>3&&nt.some(t=>lev(w,t.slice(0,w.length+1))<=(w.length>6?2:1)||lev(w,t)<=(w.length>6?2:1)))hit+=.7;else return 0}
  return 40*hit/qt.length}
function search(qRaw){const q=norm(qRaw);if(!q)return[];const mode=$("#fMode").value;const out=[];
  if(mode==="uses"){const mats=Object.keys(DB).map(k=>[k,Math.max(score(q,DB[k].n),...(DB[k].a||[]).map(a=>score(q,a)*.9))]).filter(x=>x[1]>=35).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]);
    const set=new Set();mats.forEach(m=>usedIn(m).forEach(u=>set.add(u)));return [...set].map(k=>[k,50,mats.find(m=>(DB[k].r||[]).some(r=>r.i.some(x=>x[0]===m||(x[2]||[]).includes(m))))]).sort((a,b)=>nm(a[0]).localeCompare(nm(b[0])))}
  for(const k in DB){const it=DB[k];let s=score(q,it.n),via=null;(it.a||[]).forEach(a=>{const t=score(q,a)*.92;if(t>s){s=t;via=a}});if(s>=30)out.push([k,s,via])}
  return out.sort((a,b)=>b[1]-a[1]||nm(a[0]).length-nm(b[0]).length).slice(0,80)}

