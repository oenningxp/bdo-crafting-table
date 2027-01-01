/* ================= MINIMAP TRACKER (desktop app 1.17+, Windows) =================
   Finds where the player is from a grey picture of the game's minimap (north up), by comparing it with our own map squares (public/map/6).
   Runs in the see-through window over the minimap (desktop/track-over.html); build.py copies this file to public/track-<hash>.js, so a fix
   here reaches installed apps with the site. Rules asked by the user (01/01/2027): it only searches around where the player is (the place
   names on the minimap, or the last place), never the whole map, and when the minimap isn't there it waits longer and longer.
   Units: "map pixels" of zoom 6 (200 game units each), y down. s = map pixels per screen pixel; it changes with the minimap's zoom. */
(function(root){
const S=51200,P=256,TOP=.085,BOT=.135,SIDE=.015,WAIT=[700,1000,2000,5000,10000];
const plain=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’'`´]/g,"").replace(/[^a-z0-9]+/g," ").trim();
function lev(a,b){const m=a.length,n=b.length;if(!m||!n)return m||n;let p=Array.from({length:n+1},(_,i)=>i);for(let i=1;i<=m;i++){const q=[i];for(let j=1;j<=n;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[n]}
/* a picture is {w,h,d:Float32Array} */
function half(a){const w=a.w>>1,h=a.h>>1,o=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0,i=y*2*a.w,j=y*w;x<w;x++,i+=2,j++)o[j]=(a.d[i]+a.d[i+1]+a.d[i+a.w]+a.d[i+a.w+1])/4;return{w,h,d:o}}
function soft(a){const {w,h}=a,t=new Float32Array(w*h),o=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;t[i]=(a.d[x?i-1:i]+2*a.d[i]+a.d[x<w-1?i+1:i])/4}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;o[i]=(t[y?i-w:i]+2*t[i]+t[y<h-1?i+w:i])/4}return{w,h,d:o}}
/* the middle of the minimap (without the names), drawn at k times its size by averaging; ax,ay: the player in it */
function shrink(f,k){const x0=f.w*SIDE,y0=f.h*TOP,W=Math.floor(f.w*(1-2*SIDE)*k),H=Math.floor(f.h*(1-TOP-BOT)*k),o=new Float32Array(W*H),q=1/k,n=Math.max(1,Math.min(4,Math.round(q)));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=0;for(let b=0;b<n;b++)for(let a=0;a<n;a++){const X=x0+(x+(a+.5)/n)*q-.5,Y=y0+(y+(b+.5)/n)*q-.5,xi=Math.max(0,Math.min(f.w-2,Math.floor(X))),yi=Math.max(0,Math.min(f.h-2,Math.floor(Y))),fx=X-xi,fy=Y-yi,i=yi*f.w+xi;
    v+=(f.d[i]*(1-fx)+f.d[i+1]*fx)*(1-fy)+(f.d[i+f.w]*(1-fx)+f.d[i+f.w+1]*fx)*fy}o[y*W+x]=v/n/n}
  return{w:W,h:H,d:o,ax:(f.px-x0)*k,ay:(f.py-y0)*k}}
/* how alike the small picture t is at every place of m: -1..1 */
function match(m,t,st=1){const W=m.w-t.w+1,H=m.h-t.h+1;if(W<1||H<1)return null;const n=t.w*t.h,T=new Float32Array(n);let a=0;for(let i=0;i<n;i++)a+=t.d[i];a/=n;let tt=0;for(let i=0;i<n;i++){T[i]=t.d[i]-a;tt+=T[i]*T[i]}
  const w1=m.w+1,I=new Float64Array(w1*(m.h+1)),Q=new Float64Array(w1*(m.h+1));for(let y=0;y<m.h;y++){let r=0,q=0;for(let x=0;x<m.w;x++){const v=m.d[y*m.w+x];r+=v;q+=v*v;I[(y+1)*w1+x+1]=I[y*w1+x+1]+r;Q[(y+1)*w1+x+1]=Q[y*w1+x+1]+q}}
  const o=new Float32Array(W*H),box=(A,x,y)=>A[(y+t.h)*w1+x+t.w]-A[y*w1+x+t.w]-A[(y+t.h)*w1+x]+A[y*w1+x];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const s=box(I,x,y),v=box(Q,x,y)-s*s/n;if(v<n*4){o[y*W+x]=-1;continue}let c=0;for(let j=0;j<t.h;j+=st){let p=(y+j)*m.w+x,k=j*t.w;const e=k+t.w,e4=e-3;let c0=0,c1=0,c2=0,c3=0;for(;k<e4;k+=4,p+=4){c0+=m.d[p]*T[k];c1+=m.d[p+1]*T[k+1];c2+=m.d[p+2]*T[k+2];c3+=m.d[p+3]*T[k+3]}for(;k<e;k++,p++)c0+=m.d[p]*T[k];c+=c0+c1+c2+c3}o[y*W+x]=c*(st>1?t.h/Math.ceil(t.h/st):1)/Math.sqrt(v*tt||1)}
  return{w:W,h:H,d:o}}
function peaks(m,n,gap){const L=[];for(let i=0;i<m.d.length;i++){const v=m.d[i];if(v<.15||L.length>=n&&v<=L[L.length-1].v)continue;const x=i%m.w,y=i/m.w|0,k=L.findIndex(p=>Math.abs(p.x-x)<gap&&Math.abs(p.y-y)<gap);if(k>=0){if(L[k].v>=v)continue;L.splice(k,1)}L.push({x,y,v});L.sort((a,b)=>b.v-a.v);if(L.length>n)L.pop()}return L}

/* env: {tile(x,y) → Promise<Uint8Array 256×256 grey, or null>, names(frame) → Promise<[text]>, now()} · nodes: [[key,name,kind,_,x,z,[linked keys]]] · emit(message) */
function Tracker(env,nodes,emit,mem){
  const tiles=new Map(),N=nodes.map(n=>({k:n[0],n:plain(n[1]),x:n[4]/S*P,y:-n[5]/S*P,l:n[6]||[]})),byK=new Map(N.map(n=>[n.k,n]));
  let pos=mem&&mem.x!=null?{x:mem.x,y:mem.y}:null,s=mem&&mem.s||.525,sure=false,on=false,miss=0,tries=0,next=0,vel={x:0,y:0},at=0,busy=false,near=[],still=0;
  async function tile(x,y){const k=x+","+y;let t=tiles.get(k);if(t===undefined){t=await env.tile(x,y).catch(()=>undefined);if(t===undefined)return null;tiles.set(k,t);if(tiles.size>150)for(const q of [...tiles.keys()].slice(0,40))tiles.delete(q)}else if(tiles.size>110){tiles.delete(k);tiles.set(k,t)}return t}
  async function area(x0,y0,w,h){const o=new Float32Array(w*h).fill(60),a=Math.floor(x0/P),b=Math.floor((x0+w-1)/P),c=Math.floor(y0/P),d=Math.floor((y0+h-1)/P),L=[];for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)L.push(tile(i,-j-1).then(t=>[i,j,t]));
    for(const [i,j,t] of await Promise.all(L)){if(!t)continue;const X0=Math.max(x0,i*P),X1=Math.min(x0+w,i*P+P),Y0=Math.max(y0,j*P),Y1=Math.min(y0+h,j*P+P);for(let y=Y0;y<Y1;y++)for(let x=X0,p=(y-j*P)*P+X0-i*P,q=(y-y0)*w+X0-x0;x<X1;x++)o[q++]=t[p++]}return{w,h,d:o}}
  const flat=t=>{let a=0,b=0;for(const v of t.d){a+=v;b+=v*v}a/=t.d.length;return Math.sqrt(Math.max(0,b/t.d.length-a*a))};
  /* exact place around c (within r): half size first, then full size and between pixels */
  async function fine(f,k,c,r){const t=shrink(f,k);if(flat(t)<5)return{v:-1,flat:true};const t2=half(t),R=Math.ceil(r/2)*2+2,x0=Math.round(c.x-t.ax)-R-2,y0=Math.round(c.y-t.ay)-R-2,m=await area(x0,y0,t.w+2*R+4,t.h+2*R+4),q=match(half(m),t2);if(!q)return{v:-1};const p=peaks(q,1,3)[0];if(!p)return{v:-1};
    const bx=Math.max(0,p.x*2-2),by=Math.max(0,p.y*2-2),cw=Math.min(m.w-bx,t.w+5),ch=Math.min(m.h-by,t.h+5),sub={w:cw,h:ch,d:new Float32Array(cw*ch)};for(let y=0;y<ch;y++)sub.d.set(m.d.subarray((by+y)*m.w+bx,(by+y)*m.w+bx+cw),y*cw);
    const z=match(soft(sub),soft(t),2);if(!z)return{v:-1};const u=peaks(z,1,9)[0];if(!u)return{v:-1};const g=(a,b,c)=>{const d=a-2*b+c;return d?Math.max(-.5,Math.min(.5,(a-c)/2/d)):0},V=(x,y)=>z.d[y*z.w+x];
    const dx=u.x>0&&u.x<z.w-1?g(V(u.x-1,u.y),u.v,V(u.x+1,u.y)):0,dy=u.y>0&&u.y<z.h-1?g(V(u.x,u.y-1),u.v,V(u.x,u.y+1)):0;return{v:u.v,x:x0+bx+u.x+dx+t.ax,y:y0+by+u.y+dy+t.ay,s:k}}
  /* a wide look around c at a quarter of the size → the best places */
  async function wide(f,k,c,r){const t=shrink(f,k);if(flat(t)<5)return[];const t4=half(half(t)),x0=Math.round(c.x-t.ax-r),y0=Math.round(c.y-t.ay-r),m=half(half(await area(x0,y0,t.w+2*r,t.h+2*r))),q=match(m,t4);return q?peaks(q,5,5).map(p=>({x:x0+p.x*4+t.ax,y:y0+p.y*4+t.ay,v:p.v,s:k})):[]}
  /* the best place wins only when it is clearly better than the next one */
  async function settle(f,L){L.sort((a,b)=>b.v-a.v);const R=[];for(const p of L.slice(0,5)){let b=await fine(f,p.s,p,6);R.push(b)}R.sort((a,b)=>b.v-a.v);let b=R[0];if(!b||b.v<.45)return null;
    for(const d of [.03,.015,.007])for(;;){const A=await fine(f,b.s*(1+d),b,4),B=await fine(f,b.s*(1-d),b,4),c=A.v>B.v?A:B;if(c.v>b.v+.002)b=c;else break}
    const two=R.find(x=>Math.hypot(x.x-b.x,x.y-b.y)>10);return b.v>.62&&(!two||b.v-two.v>.12)?b:null}
  const ladder=(a,b,n)=>Array.from({length:n},(_,i)=>a*(b/a)**(i/(n-1)));
  function places(T){const O=[];for(const t0 of T){const aff=/affil|node\s*[:;.]/i.test(t0),t=plain(t0.replace(/^.*?node\s*[:;.]?\s*/i,"")).replace(/\s+\w$/,"");if(t.length<4)continue;const cutd=aff&&/[.…]{2,}|…/.test(t0);let bs=.72,B=[];
      for(const n of N){const m=(cutd||t.length>=8&&n.n.length>t.length+3)&&n.n.length>t.length?n.n.slice(0,t.length):n.n,v=1-lev(t,m)/Math.max(t.length,m.length)-(m===n.n?0:.03);if(v>bs+.02){bs=v;B=[n]}else if(v>bs-.02)B.push(n)}
      /* a badly read line: a place name at its end is enough ("...Hadas. Heidel") */
      if(!B.length){const w=plain(t0).split(" ");for(let k=Math.min(4,w.length);k>0&&!B.length;k--){const z=w.slice(-k).join(" ");if(z.length>4)B=N.filter(n=>n.n===z)}}
      for(const n of B.slice(0,8))if(!O.includes(n))O.push(n)}return O}
  /* cheapest first: where it was; then the names. No names to read means there is no minimap there: it stops, whatever else is on the screen */
  async function search(f){
    if(pos){const b=await settle(f,await wide(f,s,pos,60));if(b)return b}
    const T=await env.names(f).catch(()=>[]),L1=places(T);if(L1.length)near=L1;emit({t:"log",msg:"names "+JSON.stringify(T).slice(0,160)+" → "+L1.map(n=>n.n).join(", ")});if(!L1.length&&!T.some(t=>plain(t).length>5))return null;
    if(near.length){const seen=new Set();for(const ring of [near,tries<3?near.flatMap(n=>n.l.map(k=>byK.get(k)).filter(Boolean)):[]]){const L=[];for(const n of ring.slice(0,8)){if(seen.has(n))continue;seen.add(n);for(const p of await wide(f,s,n,L1.length?420:200))if(!L.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<10))L.push(p)}const b=await settle(f,L);if(b)return b;if(!L1.length)break}}
    /* the minimap's zoom may have changed */
    if(tries>2&&tries%3)return null;const L=[];for(const c of [pos&&[pos,60],L1[0]&&[L1[0],280]])if(c)for(const k of ladder(c[1]>60?.22:s*.45,c[1]>60?1.4:s*2.2,c[1]>60?15:18))L.push(...await wide(f,k,...c));return settle(f,L)}
  function found(b,t){const dt=(t-at)/1000;if(sure&&dt>0&&dt<1){const q=Math.min(1,dt*6);vel={x:vel.x+((b.x-pos.x)/dt-vel.x)*q,y:vel.y+((b.y-pos.y)/dt-vel.y)*q}}else vel={x:0,y:0};
    still=Math.hypot(b.x-(pos?pos.x:0),b.y-(pos?pos.y:0))<.15?still+1:0;if(still>6)vel={x:0,y:0};pos={x:b.x,y:b.y};s=b.s;at=t;miss=0;tries=0;sure=true;on=true;
    emit({t:"at",x:b.x,y:b.y,vx:vel.x,vy:vel.y,s,v:b.v,pace:still>40?250:80})}
  function lost(why){if(on||why)emit({t:"lost",why:why||"",wait:WAIT[Math.min(WAIT.length-1,tries)]});on=false;sure=false;vel={x:0,y:0}}
  /* f: {w,h,d: grey bytes, px,py: the player in it}. One at a time; pictures that come while it thinks are dropped */
  return{get at(){return pos&&{x:pos.x,y:pos.y,s}},
    /* the minimap can't be there now (another window in front, the game minimized) */
    hide(){lost()},retry(){tries=0;next=0},
    async look(f){if(busy)return;busy=true;try{const t=env.now();
      if(sure){const dt=Math.min(.5,(t-at)/1000),b=await fine(f,s,{x:pos.x+vel.x*dt,y:pos.y+vel.y*dt},Math.min(40,6+dt*60));if(b.v>.55){found(b,t);return}if(++miss<3)return;lost("moved");next=0}
      if(t<next)return;const b=await search(f);if(b){emit({t:"log",msg:`found ${b.x.toFixed(1)},${b.y.toFixed(1)} scale ${b.s.toFixed(3)} alike ${b.v.toFixed(2)} in ${Math.round(env.now()-t)} ms`});found(b,env.now())}else{tries++;next=env.now()+WAIT[Math.min(WAIT.length-1,tries)];lost("search")}
    }finally{busy=false}}}}
root.MinimapTracker={Tracker,S,P,places:(nodes,T)=>null,_:{match,shrink,half,peaks}};
})(typeof window!=="undefined"?window:globalThis);

/* the two place names on the minimap (top middle, and "Affiliated Node" bottom right): light letters with a dark edge, turned into dark on white for the text reader */
window.NAMES=async(f,ocr)=>{const cut=(x0,y0,x1,y1,mode)=>{const X=Math.round(f.w*x0),Y=Math.round(f.h*y0),w=Math.round(f.w*(x1-x0)),h=Math.round(f.h*(y1-y0)),a=document.createElement("canvas");a.width=w;a.height=h;const q=a.getContext("2d",{willReadFrequently:true}),I=q.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=f.d[(Y+y)*f.w+X+x],i=(y*w+x)*4;I.data[i]=I.data[i+1]=I.data[i+2]=255-Math.max(0,Math.min(255,(v-130)*3.2));I.data[i+3]=255}q.putImageData(I,0,0);
    const k=Math.max(1,Math.min(5,3*420/f.w)),c=document.createElement("canvas");c.width=Math.round(w*k)+30;c.height=Math.round(h*k)+30;const z=c.getContext("2d");z.fillStyle="#fff";z.fillRect(0,0,c.width,c.height);z.imageSmoothingQuality="high";z.drawImage(a,15,15,w*k,h*k);return ocr(c,mode)};
  const A=await cut(.14,.012,.86,.085,"7"),B=await cut(.35,.87,.995,.985,"6");return[A,...B.split("\n")].map(x=>x.trim()).filter(x=>x.length>3)};

/* map squares that are copies of another one: picture → zoom,column,first row,last row (written by tools/dedupe_map.py) */
const MSAME={"6/-32/-16":"6,-32,-15,11;6,-31,-16,11;6,-30,-16,11;6,-29,-16,11;6,-28,-16,13;6,-27,-16,13;6,-26,-16,14;6,-25,-16,15;6,-24,-16,16;6,-23,-16,16;6,-22,-16,17;6,-21,-16,17;6,-20,-16,17;6,-19,-16,-11;6,-19,0,17;6,-18,-16,-11;6,-18,6,17;6,-17,-16,-11;6,-17,6,17;6,-16,-16,-11;6,-16,6,18;6,-15,-16,-14;6,-15,9,10;6,-15,19,23;6,-14,19,23;6,-13,19,23;6,-12,19,25;6,-11,19,25;6,-10,19,27;6,-9,19,28;6,-8,19,28;6,-7,19,28;6,-6,19,30;6,-5,19,24;6,-5,26,30;6,-4,19,30;6,-3,-16,-16;6,-3,19,30;6,-2,-16,-16;6,-2,19,30;6,-1,-16,-16;6,-1,19,30;6,0,19,30;6,1,19,30;6,2,19,30;6,3,19,30;6,4,19,30;6,5,19,30;6,6,19,30;6,7,19,30;6,8,19,30;6,9,18,30;6,10,18,30;6,11,-12,-11;6,11,19,30;6,12,18,30;6,13,18,30;6,14,18,30;6,15,18,30;6,16,18,30;6,17,18,30;6,18,18,30;6,19,18,30;6,20,18,30;6,21,18,30;6,22,18,30;6,23,18,30;6,24,18,30;6,25,18,30;6,26,-16,-6;6,26,14,15;6,26,19,30;6,27,-16,-7;6,27,13,15;6,27,19,30","2/-2/-1":"2,-2,0,0;2,-1,1,1;3,-4,-2,1;3,-3,-2,1;3,-2,2,3;3,-1,2,3;3,0,2,3;3,1,3,3;3,2,3,3;3,3,2,3;4,-8,-4,4;4,-7,-4,3;4,-6,-4,4;4,-5,-4,4;4,-5,7,7;4,-4,1,2;4,-4,4,7;4,-3,3,6;4,-2,3,7;4,-1,4,7;4,0,4,7;4,1,4,7;4,2,4,7;4,3,5,7;4,4,5,7;4,5,5,7;4,6,4,7;5,-16,-8,5;5,-15,-8,5;5,-14,-8,6;5,-13,-8,6;5,-12,-8,7;5,-11,-8,8;5,-10,-8,-6;5,-10,0,8;5,-9,-8,-6;5,-9,3,8;5,-8,-8,-8;5,-7,10,11;5,-6,10,12;5,-5,10,13;5,-4,10,13;5,-3,10,11;5,-3,13,14;5,-2,10,15;5,-1,10,15;5,0,10,15;5,1,10,15;5,2,10,15;5,3,10,15;5,4,10,15;5,5,10,15;5,6,9,15;5,7,9,15;5,8,9,15;5,9,9,15;5,10,9,15;5,11,9,15;5,12,9,15;5,13,-8,-4;5,13,7,7;5,13,10,15","6/-32/31":"6,-4,31,31;6,-3,31,31;6,-2,31,31;6,-1,31,31;6,0,31,31;6,1,31,31;6,2,31,31;6,3,31,31;6,4,31,31;6,5,31,31;6,6,31,31;6,7,31,31;6,8,31,31;6,9,31,31;6,10,31,31;6,11,31,31;6,12,31,31;6,13,31,31;6,14,31,31;6,15,31,31;6,16,31,31;6,17,31,31;6,18,31,31;6,19,31,31;6,20,31,31;6,21,31,31;6,22,31,31;6,23,31,31;6,24,31,31;6,25,31,31;6,26,31,31;6,27,31,31"};
const MSQ=new Map();for(const [p,R] of Object.entries(MSAME))for(const r of R.split(";")){const [z,x,a,b]=r.split(",").map(Number);for(let y=a;y<=b;y++)MSQ.set(`${z}/${x}/${y}`,p)}

/* ---- the see-through window over the minimap: feeds the tracker and draws the dots */
window.MinimapOver=(()=>{const cv=document.getElementById("c"),g=cv&&cv.getContext("2d"),send=m=>TRACK.msg(m);let T=null,items=[],at=null,raf=0,busy=false,ocrW=null,ocrT=0,ocrMode="",pace=0,box=[1,1,0,0,1],drawn=0;
  const grey=async(x,y)=>{const k=`6/${x}/${y}`,r=await fetch(`/map/${MSQ.get(k)||k}.webp`);if(!r.ok||!/image/.test(r.headers.get("content-type")||"image"))return null;let im;try{im=await createImageBitmap(await r.blob())}catch{return null}
    const c=new OffscreenCanvas(256,256),q=c.getContext("2d",{willReadFrequently:true});q.drawImage(im,0,0,256,256);im.close();const d=q.getImageData(0,0,256,256).data,o=new Uint8Array(65536);for(let i=0;i<65536;i++)o[i]=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;return o};
  /* the text reader only wakes up to read the place names, and goes away a minute later */
  async function ocr(c,m){if(!ocrW){if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement("script");s.src="/__ocr/tesseract.min.js";s.onload=ok;s.onerror=no;document.head.appendChild(s)});
      ocrW=await Tesseract.createWorker("eng",1,{workerPath:"/__ocr/worker.min.js",corePath:"/__ocr/tesseract-core-simd-lstm.wasm.js",langPath:"/__ocr",workerBlobURL:false,cacheMethod:"none"});ocrMode=""}
    clearTimeout(ocrT);ocrT=setTimeout(()=>{const w=ocrW;ocrW=null;if(w)w.terminate()},60000);if(m!==ocrMode){await ocrW.setParameters({tessedit_pageseg_mode:m});ocrMode=m}return(await ocrW.recognize(c)).data.text.trim()}
  function on(m){if(m.t==="at"){at={...m,t:performance.now()};if(!raf)raf=requestAnimationFrame(draw);setPace(m.pace);if(performance.now()-drawn>1000||!drawn){drawn=performance.now();send({t:"at",x:m.x,y:m.y,s:m.s})}}
    else if(m.t==="lost"){at=null;clear();drawn=0;setPace(m.wait?Math.min(1000,m.wait):300);send({t:"lost",why:m.why})}else if(m.t==="log")send(m)}
  const setPace=p=>{if(p&&p!==pace){pace=p;send({t:"pace",ms:p})}},clear=()=>{if(g)g.clearRect(0,0,cv.width,cv.height)};
  /* between two pictures the dots keep moving at the player's speed, for a moment */
  function draw(){raf=0;if(!at)return;const dt=Math.min(.12,(performance.now()-at.t)/1000),x=at.x+at.vx*dt,y=at.y+at.vy*dt,[w,h,px,py]=box,k=1/at.s,dpr=cv.width/w||1;g.setTransform(1,0,0,1,0,0);clear();g.setTransform(cv.width/w,0,0,cv.height/h,0,0);
    const r=Math.max(2.6,Math.min(5,w/105)),W=w+r,H=h+r;for(const it of items){if(!it.p)continue;const p=it.p,A=[];for(let i=0;i<p.length;i+=2){const a=(p[i]-x)*k+px,b=(p[i+1]-y)*k+py;if(a>-r&&b>-r&&a<W&&b<H)A.push(a,b)}
      for(const [c,q] of [["#000c",r+1.2],[it.c,r]]){g.fillStyle=c;g.beginPath();for(let i=0;i<A.length;i+=2){g.moveTo(A[i]+q,A[i+1]);g.arc(A[i],A[i+1],q,0,6.2832)}g.fill()}}
    if(Math.hypot(at.vx,at.vy)>.5&&dt<.12)raf=requestAnimationFrame(draw)}
  const pts=new Map();async function points(f){if(!pts.has(f))pts.set(f,fetch(`/gather/${f}.json`).then(r=>r.json()).then(a=>{const o=new Float32Array(a.length);for(let i=0;i<a.length;i+=2){o[i]=a[i]/200;o[i+1]=-a[i+1]/200}return o}).catch(()=>{pts.delete(f);return new Float32Array(0)}));return pts.get(f)}
  async function cfg(c){items=await Promise.all(c.items.map(async i=>{const L=await Promise.all(i.f.map(points)),p=new Float32Array(L.reduce((a,x)=>a+x.length,0));let n=0;for(const x of L){p.set(x,n);n+=x.length}return{...i,p}}));
    if(!T){T=1;const G=await fetch("/"+c.game).then(r=>r.json());T=MinimapTracker.Tracker({tile:grey,names:f=>NAMES(f,ocr),now:()=>performance.now()},G.nodes,on,c.mem);send({t:"log",msg:"tracker ready, "+items.map(i=>i.n+" "+i.p.length/2).join(", ")})}if(at&&!raf)raf=requestAnimationFrame(draw)}
  return{cfg,async frame(f){if(!T||T===1||busy)return;busy=true;try{box=[f.w,f.h,f.px,f.py];const dpr=devicePixelRatio||1;if(cv.width!==f.w||cv.height!==f.h){cv.width=f.w;cv.height=f.h;cv.style.width=f.w/dpr+"px";cv.style.height=f.h/dpr+"px"}await T.look(f)}finally{busy=false}},
    away(){at=null;clear();drawn=0;if(T&&T!==1)T.hide()},back(){if(T&&T!==1)T.retry()}}})();

