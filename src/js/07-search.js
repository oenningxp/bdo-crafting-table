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

/* nothing found: the closest names, for a typo (a letter wrong, missing, doubled or swapped with its neighbour, a space forgotten) */
function near(a,b,max){if(Math.abs(a.length-b.length)>max)return 9;let p2=null,p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=b.length;j++){let v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(p2&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);c.push(v);if(v<lo)lo=v}if(lo>max)return 9;p2=p;p=c}return p[b.length]}
const typos=w=>w.length>6?2:w.length>2?1:0;
function searchNear(qRaw){const q=norm(qRaw),W=q.split(" "),Q=q.replace(/ /g,"");if(Q.length<3)return[];const out=[];
  const cost=name=>{const n=norm(name),T=n.split(" ");let c=0;for(const w of W){let b=9;const m=typos(w);for(const t of T){if(t.startsWith(w)){b=0;break}const d=near(w,t,m),e=w.length>3&&t.length>w.length?near(w,t.slice(0,w.length),m)+.5:9;b=Math.min(b,d<=m?d:9,e<=m+.5?e:9)}c+=b}
    const J=n.replace(/ /g,""),d=near(Q,J,typos(Q));return Math.min(c,d<=typos(Q)?d+.2:9)};
  for(const k in DB){const it=DB[k];let c=cost(it.n);for(const a of it.a||[])c=Math.min(c,cost(a)+.4);if(c<=Math.max(1.5,W.length*1.2))out.push([k,c+(norm(it.n)[0]===q[0]?0:.6)+(recipe(k)?0:.3)+Math.min(.4,norm(it.n).length/100)])}
  out.sort((a,b)=>a[1]-b[1]);return out.slice(0,12)}
