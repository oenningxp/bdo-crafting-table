/* ================= GEAR READER (desktop app only) =================
   The same hidden window as the journal import, started with "@gear" in its list: reads the game's Equipment (combat and life skill),
   Transfusion (crystals) and My Information (life skill levels) windows and says what it saw. The page decides what to do with it
   (src/js/12f-gear-import.js). Icons are compared with public/scan-icons-*.webp; the enhancement (I…X) with drawn numerals.
   Places are in "base" pixels: 1920x1080 with the UI at 100%. Artifacts and lightstones are left out on purpose. */
(function(root){
const FILES={img:"%%SCANIMG%%",data:"%%SCANDATA%%"};
const J=root.JournalReader,plain=J.plain;
/* where the slots are, from the middle of the word "Equipment" in the title */
const EQ_AT={helmet:[33,71],armor:[149,71],ear1:[-15,114],ear2:[-48,169],ring1:[197,114],ring2:[230,169],alch:[91,216],shoes:[-48,275],gloves:[230,275],belt:[-15,328],neck:[197,328],main:[33,369],awak:[91,379],sub:[149,369]};
/* the life skill board sits lower and has its own circle; the two artifacts are skipped, the bottom row holds the orb and the skill's tool */
const LF_AT={helmet:[55,116],armor:[126,116],ear1:[-7,150],ear2:[-49,204],ring1:[188,150],ring2:[229,204],alch:[91,257],shoes:[-49,311],gloves:[229,311],belt:[-7,365],neck:[188,365],knot:[91,399],orb:[-45,466],tool:[235,466]},GT_AT={t100:[-45,536],t101:[9,536],t104:[63,536],t105:[117,536],t103:[171,536],t102:[225,536]}; // gathering tools, the row under the board
const FI_AT={t200:[-45,536],t201:[9,536],t202:[63,536]}; // fishing: rod, float, harpoon
const ART={eq:{art1:[-59,221],art2:[239,221]},life:{art1:[-59,257],art2:[240,257]}};
const EQ_T={helmet:[1],armor:[2],gloves:[3],shoes:[4],main:[5],awak:[6],sub:[7],neck:[9],ear1:[11],ear2:[11],ring1:[8],ring2:[8],belt:[10],alch:[12]};
/* crystal slots, from the middle of "Preset List": the site's slot number → place. 15 is the one in the middle, 1 and 2 the two an awakening weapon opens, 30–35 the row of the accessories */
const CR_AT={3:[184,69],4:[415,69],5:[645,69],6:[300,185],7:[415,185],8:[530,185],9:[185,291],10:[300,291],15:[415,291],11:[530,291],12:[645,291],13:[300,406],14:[415,406],16:[530,406],17:[415,510],1:[184,510],2:[645,510],30:[184,610],31:[277,610],32:[370,610],33:[460,610],34:[553,610],35:[645,610]};
const SK=["gathering","fishing","hunting","cooking","alchemy","processing","training","trading","farming","sailing","barter"];
const ROMAN=["I","II","III","IV","V","VI","VII","VIII","IX","X"],GW={I:4.65,V:9.3,X:9},GH=11.4,GL=2.2;
const STROKES=[];
/* ---- the numerals, drawn: a light core with a red edge, tried at small shifts. Each is a list of pixels [place, cover, r, g, b] */
function numerals(){const T=[];ROMAN.forEach((t,ti)=>{const w=[...t].reduce((a,c)=>a+GW[c],0),S=[];let x=20-w/2;const y0=14-GH/2,y1=14+GH/2,m=1.6;
  for(const c of t){const cw=GW[c];if(c==="I")S.push([x+cw/2,y0,x+cw/2,y1]);if(c==="V")S.push([x+m,y0,x+cw/2,y1],[x+cw-m,y0,x+cw/2,y1]);if(c==="X")S.push([x+m,y0,x+cw-m,y1],[x+cw-m,y0,x+m,y1]);x+=cw}
  const dist=STROKES[ti]=(px,py)=>{let d=99;for(const [a,b,c,e] of S){const vx=c-a,vy=e-b,k=Math.max(0,Math.min(1,((px-a)*vx+(py-b)*vy)/(vx*vx+vy*vy)));d=Math.min(d,Math.hypot(px-a-vx*k,py-b-vy*k))}return d};
  for(let dx=-1.5;dx<=1.5;dx+=.5)for(let dy=-2;dy<=2;dy+=.5){const P=[];for(let y=5;y<24;y++)for(let X=5;X<35;X++){let f=0,o=0;for(let a=0;a<4;a++)for(let b=0;b<4;b++){const u=X+(a+.5)/4-dx,v=y+(b+.5)/4-dy;if(v<y0-1||v>y1+1)continue;const d=dist(u,v);if(d<GL/2+.95){o++;if(d<GL/2&&v>=y0&&v<=y1)f++}}
      if(o){const k=f/o;P.push(y*40+X,o/16,228*k+188*(1-k),196*k+48*(1-k),192*k+40*(1-k))}}T.push([ti+1,Float32Array.from(P)])}});return T}
function readNumeral(T,p){/* p: 40x28 rgba → [level, points, lead over the next numeral] */const B=new Float64Array(11).fill(-1e9);
  for(const [n,P] of T){let s=0;for(let i=0;i<P.length;i+=5){const q=P[i]*4,e=Math.min(150,Math.hypot(p[q]-P[i+2],p[q+1]-P[i+3],p[q+2]-P[i+4]));s+=P[i+1]*(80-e)}if(s>B[n])B[n]=s}
  let b=1;for(let i=2;i<11;i++)if(B[i]>B[b])b=i;let c=-1e9;for(let i=1;i<11;i++)if(i!==b)c=Math.max(c,B[i]);return[b,B[b],B[b]-c]}
/* ---- comparing pictures: 28x28 inside of an icon, colour by colour, only where the mask says. Masks: the corner badges; and also the numeral */
/* masks: 0 all, 1 without the corner badges, 1+n also without the strokes of numeral n */
const N=28,MASKS=[],SMALL=[];
function masks(){for(let k=0;k<12;k++){const o=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(k&&y<10&&x<11||k&&y>=19&&x>=17)continue;if(k>1&&STROKES[k-2](20+(x-13.5)*1.19,14+(y-13.5)*1.19)<GL/2+1.9)continue;o.push(y*N+x)}MASKS[k]=o;
  const c=new Uint8Array(196);for(const i of o)c[(i/N>>1)*14+(i%N>>1)]++;const q=[];c.forEach((v,i)=>{if(v>=3)q.push(i)});SMALL[k]=q}
  /* 13: without the band where +10 is written */{const o=[],c=new Uint8Array(196);for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(y<9||y>18){o.push(y*N+x);c[(y>>1)*14+(x>>1)]++}MASKS[13]=o;SMALL[13]=[];c.forEach((v,i)=>{if(v>=3)SMALL[13].push(i)})}
  /* 12: only the corner where a Sethra's or Marsh's artifact says what it is for */MASKS[12]=[];SMALL[12]=[];for(let y=0;y<11;y++)for(let x=0;x<12;x++)MASKS[12].push(y*N+x);for(let y=0;y<6;y++)for(let x=0;x<6;x++)SMALL[12].push(y*14+x)}
function normed(a,M){const n=M.length,o=new Float32Array(n*3);let q=0;for(let c=0;c<3;c++){let m=0;for(let i=0;i<n;i++)m+=a[M[i]*3+c];m/=n;for(let i=0;i<n;i++){const v=a[M[i]*3+c]-m;o[c*n+i]=v;q+=v*v}}q=1/Math.sqrt(q+1e-6);for(let i=0;i<o.length;i++)o[i]*=q;return o}
const half=a=>{const o=new Float32Array(588);for(let y=0;y<14;y++)for(let x=0;x<14;x++)for(let c=0;c<3;c++){const i=(y*2*N+x*2)*3+c;o[(y*14+x)*3+c]=(a[i]+a[i+3]+a[i+N*3]+a[i+N*3+3])/4}return o};
const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s};
function Sheet(d,w,n){const raw=[],memo=new Map();const get=c=>raw[c]??=(()=>{const o=new Float32Array(N*N*3),X=c%w*32,Y=(c/w|0)*32;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=((Y+y+2)*w*32+X+x+2)*4,j=(y*N+x)*3;o[j]=d[i];o[j+1]=d[i+1];o[j+2]=d[i+2]}return o})();
  return{full:(c,m)=>{const k=c*32+m;let v=memo.get(k);if(!v)memo.set(k,v=normed(get(c),MASKS[m]));return v},small:(c,m)=>{const k=c*32+16+m;let v=memo.get(k);if(!v)memo.set(k,v=normed(half(get(c)),SMALL[m]));return v}}}
/* p: 56x56 rgba around the slot → the pictures that look most like it: [[cell, 0…1]…] */
function look1(sheet,p,cells,m){const V=[],at=(x,y,c)=>{const x0=x|0,y0=y|0,fx=x-x0,fy=y-y0,i=(y0*56+x0)*4+c;return(p[i]*(1-fx)+p[i+4]*fx)*(1-fy)+(p[i+224]*(1-fx)+p[i+228]*fx)*fy};
  const cut=(dx,dy,r)=>{const o=new Float32Array(N*N*3);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=27.5+dx+(x-13.5)/16*r,Y=27.5+dy+(y-13.5)/16*r;for(let c=0;c<3;c++)o[(y*N+x)*3+c]=at(X,Y,c)}return o};
  for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)for(const r of [17.5,19,20.5]){const a=cut(dx,dy,r);V.push({dx,dy,r,s:normed(half(a),SMALL[m])})}
  const R=cells.map(c=>{const t=sheet.small(c,m);let b=-1,at=null;for(const v of V){const s=dot(v.s,t);if(s>b){b=s;at=v}}return[c,b,at]}).sort((a,b)=>b[1]-a[1]).slice(0,14);
  return R.map(([c,,v])=>{const t=sheet.full(c,m);let b=-1;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const r of [-1,0,1]){const s=dot(normed(cut(v.dx+dx*.7,v.dy+dy*.7,v.r+r*.8),MASKS[m]),t);if(s>b)b=s}return[c,b]}).sort((a,b)=>b[1]-a[1])}
/* the middle of the slot's frame (a square of 41, brighter than what is around it) near the middle of a picture d of W pixels a side → [points, dx, dy] */
function frame(d,W,R){const v=(X,Y)=>{X=Math.max(0,Math.min(W-1,X|0));Y=Math.max(0,Math.min(W-1,Y|0));const i=(Y*W+X)*4;return Math.max(d[i],d[i+1],d[i+2])},m=W/2,L=[];let top=-1;
  /* each side alone: where the line is, across */const side=(ax,ay)=>{const o=[];for(let k=-R-1;k<=R+1;k++){let t=0;for(let n=-14;n<=14;n+=2){const X=m+(ax?ax*20+k:n),Y=m+(ay?ay*20+k:n);t+=Math.min(70,v(X,Y)-(v(X-(ax&&3),Y-(ay&&3))+v(X+(ax&&3),Y+(ay&&3)))/2)}o.push(t/15)}return o},l=side(-1,0),r=side(1,0),t=side(0,-1),b=side(0,1);
  const pair=(a,z)=>{let best=[-1,0];for(let i=0;i<a.length;i++)for(let e=-1;e<=1;e++){const j=i+e;if(j<0||j>=z.length)continue;const q=Math.min(a[i],z[j])+(a[i]+z[j])/8;if(q>best[0])best=[q,(i+j)/2-R-1+.5]}return best},h=pair(l,r),w=pair(t,b);return[Math.min(h[0],w[0]),h[1],w[1]]}
/* the colour of the slot's frame → the item's grade (6 purple, 5 red, 4 gold, 3 blue, 2 green), 0 when it can't tell */
function grade(p){let best=null;for(let r=17;r<=23;r+=.5){const C=[];for(let t=-12;t<=12;t+=3)for(const [x,y] of [[t,-r],[t,r],[-r,t],[r,t]]){const i=(Math.round(27.5+y)*56+Math.round(27.5+x))*4;C.push([p[i],p[i+1],p[i+2]])}
    const m=[0,1,2].map(c=>C.map(q=>q[c]).sort((a,b)=>a-b)[C.length>>1]),sat=Math.max(...m)-Math.min(...m),near=C.filter(q=>Math.abs(q[0]-m[0])+Math.abs(q[1]-m[1])+Math.abs(q[2]-m[2])<70).length/C.length;if(!best||sat*near>best.v)best={v:sat*near,m,near}}
  const [r,g,b]=best.m;if(best.v<28||best.near<.5)return 0;if(b>r&&r>g+15)return 6;if(b>g&&b>r+20)return 3;if(g>r&&g>b)return 2;if(r>g+45&&g-b<35)return 5;if(r>=g&&g>b+25)return 4;return 0}
function GearReader(env,data,emit,flags){
  const cls=+((flags.find(f=>/^@c\d+$/.test(f))||"@c-1").slice(2));
  let D=null,sheet=null,T=null,fr=null,g=null,busy=false,wins={},lastLook=-1e9,prev={},seen={},marks={},total={eq:0,cr:0,life:{},lv:0},arts={},spots={},stones={},tip=null,told=0,known=[],names=[],memo={},best={},lastAll=-1e9;
  const P=env.canvas(56,56),pg=P.getContext("2d",{willReadFrequently:true});
  const ready=(async()=>{D=await(await fetch("/"+FILES.data)).json();const b=await createImageBitmap(await(await fetch("/"+FILES.img)).blob()),c=env.canvas(b.width,b.height),x=c.getContext("2d",{willReadFrequently:true});x.drawImage(b,0,0);
    sheet=Sheet(x.getImageData(0,0,b.width,b.height).data,D.w,D.n);T=numerals();masks()})();
  /* a square of the game around a base place, brought to base size */
  const spot=(w,[x,y])=>{const X=w.x+x*w.s,Y=w.y+y*w.s,h=28*w.s;pg.imageSmoothingQuality="high";pg.fillStyle="#141418";pg.fillRect(0,0,56,56);if(Math.abs(w.s-1)<.012)pg.drawImage(fr,Math.round(X)-28,Math.round(Y)-28,56,56,0,0,56,56);else pg.drawImage(fr,X-h,Y-h,2*h,2*h,0,0,56,56);return pg.getImageData(0,0,56,56).data};
  /* the same square, moved so that its own frame is in the middle */
  const slot=(w,[x,y])=>{const p=spot(w,[x,y]),f=frame(p,56,4);return f[0]>8&&(Math.abs(f[1])>.4||Math.abs(f[2])>.4)?spot(w,[x+f[1],y+f[2]]):p};
  const mid=p=>{const o=new Uint8ClampedArray(40*28*4);for(let y=0;y<28;y++)o.set(p.subarray(((y+14)*56+8)*4,((y+14)*56+48)*4),y*160);return o};
  const crop=(x0,y0,x1,y1,k,f)=>{x0=Math.max(0,Math.round(x0));y0=Math.max(0,Math.round(y0));const w=Math.max(4,Math.min(fr.width,Math.round(x1))-x0),h=Math.max(4,Math.min(fr.height,Math.round(y1))-y0),c=env.canvas(Math.round(w*k)+20,Math.round(h*k)+20),x=c.getContext("2d",{willReadFrequently:true});x.imageSmoothingQuality="high";x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(fr,x0,y0,w,h,10,10,c.width-20,c.height-20);
    const d=x.getImageData(10,10,c.width-20,c.height-20),q=d.data;for(let i=0;i<q.length;i+=4){const v=255-Math.max(q[i],q[i+1],q[i+2]);q[i]=q[i+1]=q[i+2]=f?f(v):v}x.putImageData(d,10,10);return{c,back:(X,Y)=>[x0+(X-10)/k,y0+(Y-10)/k]}};
  /* ---- which of the windows are open, and where: found by their words, which also give the size of the interface */
  async function findAll(B){const k=Math.max(1,Math.min(1.6,2400/fr.width)),[X0,Y0,X1,Y1]=B||[0,0,fr.width,fr.height],q=crop(X0,Y0,X1,Y1,k,v=>v<110?v*.6:255),W=[];for(const l of await env.ocr(q.c,"sparse"))for(const w of l.words){const a=q.back(w.x0,w.y0),b=q.back(w.x1,w.y1);W.push({t:plain(w.t),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,x0:a[0],w:b[0]-a[0]})}
    const all=t=>W.filter(w=>w.t===t),out={},ok=s=>s>.45&&s<3.2;
    for(const a of all("equipment"))for(const b of all("stats")){const s=(b.y-a.y)/666;if(ok(s)&&Math.abs((b.x-a.x)/s-27)<12){const y=Math.abs(a.y-(b.y-666*s))<3?a.y:b.y-666*s;out.eq={x:a.x,y,s,bx:b.x,by:b.y,w:a.w}}}
    for(const a of all("preset"))for(const b of all("applied")){const s=(b.x-a.x)/835.6;if(ok(s)&&Math.abs((b.y-a.y)/s-38)<10)out.cr={x:a.x+13.4*s,y:a.y+.2*s,s}}
    {const R=[];SK.forEach((n,i)=>all(n).forEach(w=>R.push({i,...w})));let best=null;for(const a of R)for(const b of R)if(b.i>a.i+2){const s=(b.y-a.y)/((b.i-a.i)*49.5);if(!ok(s)||Math.abs(a.x0-b.x0)>8*s)continue;const n=R.filter(r=>Math.abs(r.x0-a.x0)<8*s&&Math.abs(r.y-a.y-(r.i-a.i)*49.5*s)<6*s).length;if(!best||n>best.n||n===best.n&&b.i-a.i>best.d)best={n,d:b.i-a.i,x:a.x0,y:a.y-a.i*49.5*s,s}}if(best&&best.n>=4)out.lv=best}
    return out}
  /* the title bars of the game's windows: one flat brown. Found without reading any text, so looking for a new window costs nothing */
  const bC=env.canvas(8,8),bg=bC.getContext("2d",{willReadFrequently:true});
  function bars(){const K=6,W=fr.width/K|0,H=fr.height/K|0;if(bC.width!==W||bC.height!==H){bC.width=W;bC.height=H}bg.imageSmoothingEnabled=false;bg.drawImage(fr,0,0,W*K,H*K,0,0,W,H);const d=bg.getImageData(0,0,W,H).data,ok=new Uint8Array(W*H),L=[];
    for(let i=0;i<ok.length;i++){const q=i*4;ok[i]=Math.abs(d[q]-113)<11&&Math.abs(d[q+1]-69)<9&&Math.abs(d[q+2]-58)<9?1:0}
    for(let y=0;y<H-2;y++)for(let x=0;x<W;x++){const a=y*W+x;if(!(ok[a]&&ok[a+W]&&ok[a+2*W]))continue;let z=x,n=0,q=x;for(;q<W&&q-z<17;q++){const e=y*W+q;if(ok[e]&&ok[e+W]&&ok[e+2*W]){z=q;n++}}if(n>=9&&!L.some(o=>Math.abs(o.x/K-x)<9&&Math.abs(o.y/K-y)<8))L.push({x:x*K,y:y*K,w:(z-x)*K,n});x=q}return L}
  /* a title bar that wasn't there: its name says whether it is one of the three, then only that window is read */
  const under=b=>sig(b.x+340,b.y+90,300,520);
  /* Transfusion: its two words are in the top rows; My Information: the column with the names. Larger the second time, for a bigger interface */
  async function inside(k,b){let F={};for(const z of [1,1.7]){F=await findAll(k==="cr"?[b.x-20,b.y-10,b.x+1000*z,b.y+150*z]:[b.x+300*z,b.y+80*z,b.x+560*z,b.y+640*z]);if(F[k]||k==="lv"&&z===1&&bars1(b))break}return F}
  /* the title bar's height says whether the interface is at its normal size */
  const bars1=b=>{const d=g.getImageData(b.x+10,b.y,1,100).data;let n=0;for(let y=0;y<100;y++)if(Math.abs(d[y*4]-113)<12&&Math.abs(d[y*4+1]-69)<10)n++;return n<52};
  async function newWindows(){const B=bars(),near=(a,b)=>Math.abs(a.x-b.x)<20&&Math.abs(a.y-b.y)<20;known=known.filter(k=>{k.gone=B.some(b=>near(b,k))?0:(k.gone||0)+1;return k.gone<3});
    /* the window was there but not the page we read (My Information opens on combat): tried again as soon as what it shows changes */
    for(const b of known){if(!b.k||wins[b.k]||b.gone)continue;const z=under(b);if(diff(z,b.z)<1.5&&!(b.again&&env.now()-b.t>700))continue;const t0=env.now();b.again=diff(z,b.z)>=1.5;b.z=z;const F=await inside(b.k,b);b.t=env.now();if(F[b.k]){emit({t:"log",msg:`window ${b.k} found later ${Math.round(env.now()-t0)} ms`});add(b.k,F[b.k])}}
    for(const b of B){if(known.some(k=>near(k,b)))continue;known.push(b);const t0=env.now();let W,all,e;for(const [up,down,z] of [[4,52,2],[16,40,3]]){const q=crop(b.x,b.y-up,b.x+230,b.y+down,z,v=>v<110?v*.6:255),L=await env.ocr(q.c,"line");W=L.flatMap(l=>l.words).map(w=>{const a=q.back(w.x0,w.y0),z=q.back(w.x1,w.y1);return{t:plain(w.t),x:(a[0]+z[0])/2,y:(a[1]+z[1])/2,w:z[0]-a[0]}});all=W.map(w=>w.t).join(" ").trim();e=W.find(w=>/equipment$/.test(w.t)||J.sim(w.t,"equipment")>.75);if(e||/[a-z]{5}/.test(all))break}
      let k=e?"eq":/transf/.test(all)?"cr":/informat|my in/.test(all)?"lv":"",F={};if(k&&!wins[k]){if(k==="eq"){const n=e.t.length===9?e.w/90.4:1,s0=n>.45&&n<3.2?n:1;F.eq={x:e.x,y:e.y,s:s0,bx:e.x,by:e.y+666*s0,w:90.4*s0,quick:1}}else{F=await inside(k,b);if(!F[k]){b.k=k;b.z=under(b);b.t=env.now()}}}
      emit({t:"log",msg:`window "${all.slice(0,30)}" ${k||"-"} ${F[k]?"found":""} ${Math.round(env.now()-t0)} ms`});if(F[k])add(k,F[k])}}
  const add=(k,f)=>{wins[k]={...f,lost:0};wins[k].p=part(wins[k],TITLE[k]);seen[k]=null;prev[k]=null;emit({t:"found",k,s:f.s})};
  /* the exact place and size of the Equipment window, from the frames of its slots: squares of 41 around the icons */
  function fit(w,A){const K=Object.keys(A).filter(k=>k!=="alch"&&k!=="knot"&&k!=="tool"&&k!=="orb"),c=env.canvas(88,88),x=c.getContext("2d",{willReadFrequently:true});
    for(let round=0;round<2;round++){const R=round?5:14,H=[];
      for(const k of K){const [bx,by]=A[k],h=44*w.s;x.fillStyle="#141418";x.fillRect(0,0,88,88);x.imageSmoothingQuality="high";x.drawImage(fr,w.x+bx*w.s-h,w.y+by*w.s-h,2*h,2*h,0,0,88,88);const b=frame(x.getImageData(0,0,88,88).data,88,R);
        if(b[0]>9)H.push([bx,by,bx+b[1],by+b[2]])}
      if(H.length<4)return null;
      /* the shift and size most slots agree on */let best=null;for(let i=0;i<H.length;i++)for(let j=i+1;j<H.length;j++){const a=H[i],z=H[j],l=Math.hypot(a[0]-z[0],a[1]-z[1]);if(l<120)continue;const f=((z[2]-a[2])*(z[0]-a[0])+(z[3]-a[3])*(z[1]-a[1]))/(l*l),tx=a[2]-a[0]*f,ty=a[3]-a[1]*f,ok=H.filter(q=>Math.abs(q[2]-q[0]*f-tx)<1.8&&Math.abs(q[3]-q[1]*f-ty)<1.8);if(f>.9&&f<1.1&&(!best||ok.length>best.length))best=ok}
      if(!best||best.length<4)return null;const n=best.length,m=i=>best.reduce((a,q)=>a+q[i],0)/n,m0=m(0),m1=m(1),m2=m(2),m3=m(3);let u=0,o=0;for(const q of best){u+=(q[0]-m0)*(q[2]-m2)+(q[1]-m1)*(q[3]-m3);o+=(q[0]-m0)**2+(q[1]-m1)**2}const f=u/o;w={x:w.x+(m2-m0*f)*w.s,y:w.y+(m3-m1*f)*w.s,s:w.s*f,ok:n}}
    return w}
  const sC=env.canvas(48,48),sg=sC.getContext("2d",{willReadFrequently:true});
  const sig=(x,y,w,h)=>{sg.drawImage(fr,x,y,w,h,0,0,48,48);const d=sg.getImageData(0,0,48,48).data,o=new Uint8Array(2304);for(let i=0;i<2304;i++)o[i]=(d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10;return o};
  const diff=(a,b)=>{if(!a||!b)return 255;let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length};
  const TITLE={eq:[-60,-14,150,28],cr:[-60,-14,130,28],lv:[-4,-12,120,24]},AREA={eq:[-80,40,350,420],cr:[150,40,530,600],lv:[165,-22,100,545]};
  const part=(w,a)=>sig(w.x+a[0]*w.s,w.y+a[1]*w.s,a[2]*w.s,a[3]*w.s);
  /* ---- the readers */
  const byCell=L=>{const M=new Map();for(const x of L){const a=M.get(x[1]);a?a.push(x):M.set(x[1],[x])}return M};
  function pick(p,L,lv,min,G,mk){if(!L.length)return null;const M=byCell(L),C=[...M.keys()];let R=null;R=look1(sheet,p,C,mk!=null?mk:lv?lv+1:1);
    if(R[0][1]<min)return null;let near=R.filter(x=>R[0][1]-x[1]<.035).slice(0,4);if(G){/* almost the same picture: the colour of the frame decides */const q=near.filter(x=>M.get(x[0]).some(i=>i[3]===G));if(q.length)near=q}/* one picture shared by items of different grades: the same */const of=x=>{const a=M.get(x[0]),q=G?a.filter(i=>i[3]===G):[];return q.length?q:a};return{ids:near.flatMap(x=>of(x).map(i=>i[0])).slice(0,12),n:of(near[0]).length,sure:near.length===1&&of(near[0]).length===1,v:+near[0][1].toFixed(3)}}
  const level=(p,q)=>{let [n,v,d]=readNumeral(T,mid(p));if(q){const z=readNumeral(T,mid(q));if(z[1]>v)[n,v,d]=z}return v>-420?[n,d>60?1:0]:[0,1]};
  /* "+7": white digits with a red outline. Only white next to red counts, so a pale icon isn't taken for a number */
  async function plus(w,at){const a=await plus1(w,at,5);if(!a)return a===null?plus1(w,at,7).then(b=>b||0):0;if(a>1)return a;const b=await plus1(w,at,7);return b||a}
  async function plus1(w,[x,y],z0){const k=z0/w.s,X=w.x+x*w.s,Y=w.y+y*w.s,W=Math.round(38*w.s*k),H=Math.round(17*w.s*k),c=env.canvas(W+40,H+40),z=c.getContext("2d",{willReadFrequently:true});z.fillStyle="#fff";z.fillRect(0,0,W+40,H+40);z.imageSmoothingQuality="high";z.drawImage(fr,X-19*w.s,Y-8.5*w.s,38*w.s,17*w.s,20,20,W,H);
    const d=z.getImageData(20,20,W,H),q=d.data,R=new Uint8Array(W*H);let red=0;for(let i=0;i<R.length;i++)if(q[i*4]>125&&q[i*4+1]<118&&q[i*4+2]<115&&q[i*4]-Math.max(q[i*4+1],q[i*4+2])>42){R[i]=1;red++}if(red/R.length<.05)return 0;
    const near=(a,b)=>{for(const m of [4,8,12])if(R[b*W+Math.min(W-1,a+m)]||R[b*W+Math.max(0,a-m)]||R[Math.min(H-1,b+m)*W+a]||R[Math.max(0,b-m)*W+a])return 1;return 0};
    for(let b=0;b<H;b++)for(let a=0;a<W;a++){const i=(b*W+a)*4,v=Math.min(q[i],q[i+1],q[i+2]);q[i]=q[i+1]=q[i+2]=v>105&&near(a,b)?Math.max(0,255-(v-105)*3):255}z.putImageData(d,20,20);
    const t=(await env.ocr(c,"line")).map(l=>l.text).join(" ").replace(/[Oo]/g,"0").replace(/[lI|]/g,"1"),m=/(\d{1,2})\s*$/.exec(t.replace(/[^\d+ ]/g,"").trim());if(!m)emit({t:"log",msg:"plus not read: "+t.slice(0,20)});return m&&+m[1]>0&&+m[1]<=15?+m[1]:null}
  /* same picture in the same slot → what was read then */
  const same=(k,p)=>{const m=memo[k];if(!m)return null;let d=0,n=0;for(let y=8;y<48;y+=2)for(let x=8;x<48;x+=2){const i=(y*56+x)*4;d+=Math.abs(m.p[i]-p[i])+Math.abs(m.p[i+1]-p[i+1])+Math.abs(m.p[i+2]-p[i+2]);n+=3}return d/n<4?m:null};
  async function readCombat(w){const o={},M=[];for(const k in EQ_T){const p=slot(w,EQ_AT[k]),was=same("c"+k,p);if(was){if(was.o){o[k]=was.o;spots[k]={q:EQ_AT[k]};M.push(at(w,EQ_AT[k],was.o.sure&&was.o.ls))}continue}const [lv,ls]=k==="alch"?[0,1]:level(p,spot(w,EQ_AT[k])),G=k==="alch"?0:grade(p),wep=["main","awak","sub"].includes(k),t=EQ_T[k];
      const pl=!lv&&k!=="alch"?await plus(w,EQ_AT[k]):0;let L=D.it.filter(x=>t.includes(x[2])&&(!x[4]||cls<0||x[4].includes(cls)));if(wep&&cls<0)L=[];const LG=G?L.filter(x=>x[3]===G):[];let r=null;
      if(wep&&G===6&&LG.length&&lv)r={ids:LG.map(x=>x[0]),n:LG.length,v:1,sure:false,fam:1};else r=(LG.length&&pick(p,LG,lv,LG.length<4?.3:.5))||pick(p,L,lv,.6,G,pl?13:null);
      if(!grey(p)||r)spots[k]={q:EQ_AT[k]};memo["c"+k]={p};if(r){o[k]=memo["c"+k].o={...r,lv,ls,g:G,pl};M.push(at(w,EQ_AT[k],r.sure&&ls))}else if(wep&&cls<0&&lv)o[k]={ids:[],lv,ls,g:G,nocls:1}}
    return{o,M}}
  /* the two artifacts: by their picture, then by the symbol in its corner (in the combat window a badge covers the symbol: the page asks) */
  function readArts(w,life){const o={},M=[],L=(life?D.life:D.it).filter(x=>x[2]===17),by=byCell(L);for(const k of ["art1","art2"]){const q=ART[life?"life":"eq"][k],p=slot(w,q),mk=(life?"la":"ca")+k,was=same(mk,p);if(was){if(was.o){o[k]=was.o;arts[k]=spots[k]={q,cell:was.cell,life,art:1};M.push({...at(w,q,o[k].sure),art:k})}continue}if(grey(p))continue;memo[mk]={p};const R=look1(sheet,p,[...by.keys()],life?0:1);if(R[0][1]<.6)continue;let C=R.filter(x=>R[0][1]-x[1]<(life?.16:.05)).map(x=>x[0]),v=R[0][1];
      if(life&&C.length>1){const Z=look1(sheet,p,C,12);C=Z.filter(x=>Z[0][1]-x[1]<.035).map(x=>x[0])}
      o[k]={ids:C.flatMap(c=>by.get(c).map(i=>i[0])).slice(0,12),n:1,sure:C.length===1,v:+v.toFixed(3),lv:0,ls:1};const m=by.get(C[0])[0][1];memo[mk].o=o[k];memo[mk].cell=m;arts[k]=spots[k]={q,cell:m,life,art:1};M.push({...at(w,q,o[k].sure),art:k})}return{o,M}}
  const inner=(d,W,a,b)=>{let s=0,n=0;for(let y=a;y<b;y++)for(let x=a;x<b;x++){const i=(y*W+x)*4;s+=d[i]+d[i+1]+d[i+2];n+=3}return s/n};
  /* an item's description is open beside the window: its frame is one coloured line, dark inside, right where the window begins */
  function tipOpen(w){const x0=Math.round(w.x-97*w.s),n=Math.round(10*w.s);if(x0<4)return false;const y0=Math.round(w.y+80*w.s),h=Math.round(150*w.s),d=g.getImageData(x0,y0,n,h).data;let best=0;for(let x=2;x<n;x++){let c=0;for(let y=0;y<h;y+=3){const i=(y*n+x)*4,l=i-8;if(Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])>24/* a still picture comes compressed, which fades a line one pixel wide */&&Math.max(d[l],d[l+1],d[l+2])<100)c++}best=Math.max(best,c)}return best>h/3*.85}
  /* pointing at a piece opens its description, and the piece glows: its name, its level and, in an artifact, the lightstones and the set they
     make are read there. Which piece it is: the one that glows (the glow pulses, so its brightest moment counts) */
  async function readTip(W){const w=W.f||W,K=Object.keys(spots);if(!K.length)return false;const open=tipOpen(w);
    for(const k of K){const a=spots[k];a.b=inner(spot(w,a.q),56,14,42);a.min=Math.min(a.min||1e9,a.b)}
    for(const k of K){const a=spots[k],o=a.art&&spots[k==="art1"?"art2":"art1"];a.now=Math.max(a.b/a.min,o&&o.cell===a.cell?a.b/o.b:1);a.max=open?Math.max(a.max||1,a.now):1}
    if(!open){tip=null;return false}
    const s=sig(w.x-352*w.s,w.y+30*w.s,255*w.s,300*w.s);if(!tip||diff(tip.s,s)>7){tip={s,n:0,t:env.now()};return false}
    tip.n++;const on=W.sk||"combat";
    if(!tip.ids){const life=!!W.sk,q=crop(w.x-400*w.s,w.y+2*w.s,w.x-94*w.s,w.y+345*w.s,2/w.s),ids=[],N=(life?D.lls:D.ls).map(x=>[x[0],plain(x[1])]),S=(life?D.lsets:D.sets).map(x=>[x,plain(x)]);let combo=0;tip.ids=ids;tip.L=[];
      const top=(t,L)=>{let b=null,v=0;for(const [id,n] of L){const z=Math.max(J.sim(t,n),n.length>11&&t.length>n.length+3?J.sim(t.slice(0,n.length),n)-.02:0);if(z>v){v=z;b=id}}return[b,v]};
      for(const l of await env.ocr(q.c,"block")){const c=plain(l.text),i=c.search(/ampl\w* l|l\w{2,4}tst\w+ of|lightst|iridesc/);if(/equipped|ltem eq|item eq/.test(c)){tip.eq=1;continue}if(/combination|bination eff/.test(c)){combo=1;continue}
        if(combo){combo=0;const [b,v]=top(c,S);if(v>.75)tip.set=b;else emit({t:"log",msg:`set ${v.toFixed(2)} ${c.slice(0,50)}`});continue}
        if(i<0){if(c.length>5&&tip.L.length<16)tip.L.push(l.text.slice(0,80));continue}const [b,v]=top(life?c.slice(i).replace(/^ampl\w+ /,""):c.slice(i),N);if(v>.8&&ids.length<2)ids.push(b);else emit({t:"log",msg:`stone ${v.toFixed(2)} ${c.slice(i,i+50)}`})}}
    /* lightstones are only in artifacts: then only those two count. Without a clear glow it is the one not read yet, or, with the same
       stones as the other, after waiting a little longer. The page checks it against the name */
    const AK=Object.keys(arts),st=tip.ids.length,C=st&&AK.length?AK:K,R=C.map(k=>[k,spots[k].max]).sort((a,b)=>b[1]-a[1]);let k=R[0][1]>(st?1.035:1.05)&&(R.length<2||R[0][1]>R[1][1]+(st?.02:.03))?R[0][0]:null;
    if(!tip.said){tip.said=1;emit({t:"log",msg:`tip ${on} ${st} stones ${tip.ids.join()} set ${tip.set||"-"} eq ${tip.eq||0} arts ${AK.join()} glow ${R.slice(0,3).map(x=>x[0]+" "+x[1].toFixed(3)).join()} ${Math.round(env.now()-tip.t)} ms: ${tip.L.slice(0,5).join(" / ").slice(0,90)}`})}
    if(tip.k){/* moved to a piece with the same text, like the other artifact */if(!k||k===tip.k||spots[k].now<1.06||spots[tip.k].now>1.03){tip.o=0;return false}if((tip.o=(tip.o||0)+1)<2)return false}
    else if(tip.told)return false;
    if(!k&&st&&AK.length){const old=AK.filter(x=>stones[on+x]),twin=old.some(x=>stones[on+x].join()===tip.ids.join());k=AK.length===1?AK[0]:tip.n>(twin?7:1)?AK.find(x=>!stones[on+x])||(twin?null:tip.n>5?AK[0]:null):null;if(k)tip.guess=1}
    if(!st&&!tip.L.length)return false;
    if(!k&&(tip.n<8||!tip.eq))return false;
    /* no glow seen: the page looks for the name among what it has */tip.told=1;tip.k=k;for(const x of K)spots[x].max=1;told++;emit({t:"g-tip",on,at:k,L:tip.L});
    if(tip.ids.length&&k&&spots[k].art){spots[k].done=1;stones[on+k]=tip.ids;emit({t:"log",msg:`stones ${on} ${k}${tip.guess?" guessed":""} ${tip.ids.join()}`});emit({t:"g-stones",on,art:k,ids:tip.ids,set:tip.set,L:tip.L,guess:tip.guess||0})}return true}
  const at=(w,[x,y],ok)=>({t:ok?"ok":"no",x:(w.x+(x+15)*w.s)/fr.width,y:(w.y+(y+15)*w.s)/fr.height,r:8*w.s/fr.height,k:w.s/fr.height});
  const grey=p=>{let s=0,n=0;for(let y=14;y<42;y++)for(let x=14;x<42;x++){const i=(y*56+x)*4;s+=Math.max(p[i],p[i+1],p[i+2])-Math.min(p[i],p[i+1],p[i+2]);n++}return s/n<9};
  const NAME=[14,36,136,26],nameSig=w=>sig(w.x+NAME[0]*w.s,w.y+NAME[1]*w.s,NAME[2]*w.s,NAME[3]*w.s);
  async function skillName(w){const z=nameSig(w),old=names.find(n=>diff(n.z,z)<1);if(old)return old.sk;const q=crop(w.x+14*w.s,w.y+36*w.s,w.x+150*w.s,w.y+62*w.s,2.4/w.s),t=plain((await env.ocr(q.c,"line")).map(l=>l.text).join(" ")),sk=SK.find(s=>t.includes(s))||SK.find(s=>t.split(" ").some(w=>w.slice(0,4)===s.slice(0,4)))/* the menu says "Trade" */||SK.map(s=>[s,Math.max(...t.split(" ").map(w=>J.sim(w,s)))]).sort((a,b)=>b[1]-a[1]).filter(x=>x[1]>.7).map(x=>x[0])[0];
    if(sk)names.push({z,sk});else emit({t:"log",msg:"life skill name not read: "+t.slice(0,40)});return sk||null}
  async function readLife(w){const sk=await skillName(w);if(!sk)return null;const L=[],M=[];
    const X=sk==="gathering"?GT_AT:sk==="fishing"?FI_AT:{},AT={...LF_AT,...X},isT=x=>x[2]>=100&&x[2]<=105||x[2]>=200&&x[2]<=202;for(const k in AT){const p=slot(w,AT[k]),mk="l"+k+(X[k]?sk:""),was=same(mk,p);if(was){if(was.r){L.push({...was.r});spots[k]={q:AT[k]};M.push(at(w,AT[k],was.r.sure&&was.r.ls))}continue}memo[mk]={p};const weak=X[k]&&!grade(p);/* a tool whose frame lost its colour in the picture: only with a clear match */if(k!=="alch"&&!X[k]&&grey(p))continue;const n0=k[0]==="t"&&FI_AT[k],[lv,ls]=n0?[0,1]:level(p,spot(w,AT[k])),pl=lv?0:await plus(w,AT[k]),r=pick(p,D.life.filter(x=>x[2]!==17&&isT(x)===!!X[k]&&(!n0||"t"+x[2]===k)),lv,weak?.6:n0?.45:.66,Math.max(0,grade(p)-1),pl?13:n0?0:null);if(!r)continue;L.push(memo[mk].r={...r,lv,ls,pl,at:k});spots[k]={q:AT[k]};M.push(at(w,AT[k],r.sure&&ls))}
    return{sk,L,M}}
  function readCrystals(w){const o={},M=[],in1=new Set(D.cr.map(x=>x[0])),all=[...D.cr,...D.lcr.filter(x=>!in1.has(x[0])).map(x=>[x[0],x[1],"life"])];let free=0;
    for(const n in CR_AT){const p=spot(w,CR_AT[n]),L=all.filter(x=>+n===15?x[2]==="ancient-spirit":+n>=30?x[2]==="kharazad":!["ancient-spirit","kharazad","none","sovereign"].includes(x[2])),C=byCell(L),r=look1(sheet,p,[...C.keys()],0);
      if(r[0][1]<(+n===15?.7:.8)){free++;continue}const near=r.filter(x=>r[0][1]-x[1]<.03);o[n]={ids:near.flatMap(x=>C.get(x[0]).map(i=>i[0])).slice(0,8),v:+r[0][1].toFixed(3),sure:near.length===1&&C.get(r[0][0]).length===1};M.push(at(w,CR_AT[n],o[n].sure))}
    return{o,M,free}}
  async function presetName(w){const q=crop(w.x+134*w.s,w.y-8*w.s,w.x+330*w.s,w.y+22*w.s,2.4/w.s,v=>v<150?v:255);return(await env.ocr(q.c,"line")).map(l=>l.text).join(" ").replace(/[^\w '&+-]/g,"").trim().slice(0,30)}
  async function readLevels(w){const q=crop(w.x+171*w.s,w.y-18*w.s,w.x+259*w.s,w.y+(10*49.5+24)*w.s,4/w.s),o={};
    const pct=t=>{const m=/(\d{1,2})[.,](\d{2})\s*%?/.exec(t);return m?+(m[1]+"."+m[2]):null},rank=t=>{const r=/(beginner|apprentice|skilled|professional|artisan|master|guru)\s*([\dS§OlI|]{1,3})(?![a-z])/i.exec(t);if(!r)return null;const n=+r[2].replace(/[s§]/gi,"5").replace(/o/gi,"0").replace(/[l|]/gi,"1");return n>0?r[1][0].toUpperCase()+r[1].slice(1).toLowerCase()+" "+n:null};
    for(const l of await env.ocr(q.c,"block")){const y=(q.back(0,(l.y0+l.y1)/2)[1]-w.y)/w.s,i=Math.round(y/49.5);if(i<0||i>10)continue;const e=o[SK[i]]||(o[SK[i]]={}),m=pct(l.text),r=rank(l.text);if(m!==null)e.pct=m;if(r)e.lv=r}
    /* what is missing is read again, one line at a time: a nearly full progress bar runs right under the level and spoils it (Cooking at 96.8%, 30/12/2026) */
    const line=async(i,a,b,z)=>{const y=w.y+i*49.5*w.s,c=crop(w.x+171*w.s,y+a*w.s,w.x+259*w.s,y+b*w.s,z/w.s);return(await env.ocr(c.c,"line")).map(l=>l.text).join(" ")};
    for(let i=0;i<11;i++){const e=o[SK[i]]||(o[SK[i]]={});for(const z of [4,3,5]){if(!e.lv){const t=await line(i,2,18,z);e.lv=rank(t)||undefined;if(!e.lv)emit({t:"log",msg:`level ${SK[i]} x${z}: ${t.slice(0,30)}`})}if(e.pct==null){const v=pct(await line(i,-14,3,z));if(v!==null)e.pct=v}if(e.lv&&e.pct!=null)break}}
    for(const k in o)if(!o[k].lv)delete o[k];return o}
  async function read(k,w){
    if(k==="lv"){const o=await readLevels(w),n=Object.keys(o).length;if(n<3)return false;total.lv=n;marks.lv=Object.keys(o).map(s=>({t:"ok",x:(w.x+268*w.s)/fr.width,y:(w.y+SK.indexOf(s)*49.5*w.s)/fr.height,r:8*w.s/fr.height,k:w.s/fr.height}));emit({t:"g-levels",o});return true}
    if(k==="cr"){const {o,M,free}=readCrystals(w),n=Object.keys(o).length;if(!n)return false;total.cr=n;marks.cr=M;emit({t:"g-crystals",o,name:await presetName(w),free});return true}
    const tab=dy=>{const d=g.getImageData(Math.round(w.x-76*w.s),Math.round(w.y+(dy-8)*w.s),Math.max(4,Math.round(16*w.s)),Math.max(4,Math.round(16*w.s))).data;let r=0;for(let i=0;i<d.length;i+=4)r+=d[i]-d[i+2];return r/(d.length/4)},c=tab(46),l=tab(82);
    /* the title is read loosely (its ornament joins the word): the size also comes from the width of the word, then the frames settle it */
    /* combat or life skill: the board whose slots are really there. The colour of the buttons only breaks a tie: since the game's update of 31/12/2026 both can be lit */
    const t0=env.now(),s2=w.w/90.4,W0=w.f&&w.f.ok?[w.f]:w.quick?[w]:[w,{x:w.x,y:w.by-666*s2,s:s2},{x:w.x,y:w.by-666*w.s,s:w.s}],fitOf=A=>W0.map(q=>fit(q,A)).filter(Boolean).sort((a,b)=>b.ok-a.ok)[0],fl=fitOf(LF_AT),fc=fitOf(EQ_AT),nl=fl?fl.ok:0,nc=fc?fc.ok:0,lit=l>c,lifeFirst=nl===nc?lit:nl>nc;
    /* found by its title alone and nothing fits: the whole window is looked for, with both of its words */if(!nl&&!nc&&wins.eq.quick){const F=await findAll();if(F.eq){wins.eq={...F.eq,lost:0};wins.eq.p=part(wins.eq,TITLE.eq)}else wins.eq.quick=0;return false}
    for(const life of [lifeFirst,!lifeFirst]){const f=life?fl:fc;if(!f&&life!==lifeFirst)continue;if(await readBoard(f||w,life)){emit({t:"log",msg:`board ${wins.eq.sk||"combat"} fit ${nl}/${nc} ${Math.round(env.now()-t0)} ms`});return true}}return false}
  async function readBoard(w,life){    wins.eq.f=w;arts={};spots={};
    if(life){const r=await readLife(w);if(!r||!r.L.length)return false;wins.eq.nz=nameSig(w);const A=readArts(w,1);for(const k in A.o){r.L.push({...A.o[k],slot:k});arts[k].sk=r.sk}r.M.push(...A.M);wins.eq.sk=r.sk;if(r.L.length<(best[r.sk]||0)-2)return true;best[r.sk]=Math.max(best[r.sk]||0,r.L.length);total.life[r.sk]=r.L.length;marks.eq=r.M;emit({t:"g-life",sk:r.sk,L:r.L});return true}
    const {o,M}=await readCombat(w),n=Object.keys(o).length;if(n<2)return false;const Q=readArts(w,0);wins.eq.sk="";Object.assign(o,Q.o);M.push(...Q.M);total.eq=n+Object.keys(Q.o).length;marks.eq=M;emit({t:"g-combat",o});return true}
  const out=()=>{const L=[];for(const k in wins)L.push(...(marks[k]||[]));const a=[total.eq&&`${total.eq} gear`,total.cr&&`${total.cr} crystals`,...Object.entries(total.life).map(([k,n])=>`${n} ${k}`),total.lv&&`${total.lv} levels`,Object.keys(stones).length&&`${Object.values(stones).reduce((a,b)=>a+b.length,0)} lightstones`].filter(Boolean);
    L.push({t:"tip",s:a.length?`Read: ${a.join(", ")}. ${Object.keys(arts).some(k=>!stones[(wins.eq&&wins.eq.sk||"combat")+k])&&wins.eq?"Point at each artifact to read its lightstones, and at anything marked in yellow to read its name":"Open another window, or go back to the app to check"}`:"Open Equipment, Crystals (Transfusion) or My Information"});return L};
  let pace=[0,0];
  async function look(frame){if(busy)return null;busy=true;try{await ready;const now=env.now();if(!pace[1])pace=[now,0];if(++pace[1]===40){emit({t:"log",msg:`pace ${Math.round((now-pace[0])/40)} ms a picture`});pace=[now,1]}fr=frame;g=fr.getContext("2d",{willReadFrequently:true});
    for(const k in wins)if(diff(part(wins[k],TITLE[k]),wins[k].p)>14){if(++wins[k].lost>2){delete wins[k];delete marks[k];delete prev[k];delete seen[k]}}else wins[k].lost=0;
    /* another life skill picked: the board is read again at once, and no description is taken for the one before */
    if(wins.eq&&seen.eq&&wins.eq.sk&&wins.eq.nz&&!wins.eq.lost&&diff(nameSig(wins.eq.f||wins.eq),wins.eq.nz)>=1.6){seen.eq=null;prev.eq=part(wins.eq,AREA.eq);tip=null}
    await newWindows();
    /* no title bar known (another look of the interface?): the whole screen is read, now and then */
    if(!Object.keys(wins).length&&env.now()-lastAll>(known.some(b=>b.k&&!b.gone)?60000:known.length?15000:9000)){const F=await findAll();lastAll=env.now();for(const k in F)if(!wins[k])add(k,F[k]);return out()}
    if(wins.eq&&seen.eq&&!wins.eq.lost&&await readTip(wins.eq))return out();
    for(const k in wins){if(wins[k].lost)continue;const s=part(wins[k],AREA[k]),p=prev[k];prev[k]=s;if(seen[k]&&diff(seen[k],s)<1.2)continue;if(diff(p,s)>=1.4&&(wins[k].w=(wins[k].w||0)+1)<4)continue;wins[k].w=0;if(seen[k])marks[k]=[];
      if(await read(k,wins[k]))wins[k].bad=0;else if((wins[k].bad=(wins[k].bad||0)+1)>2){emit({t:"unsure"});wins[k].bad=0}else continue;seen[k]=s;return out()}
    return out()}finally{busy=false}}
  return{look,get where(){return true},debug:{findAll,read,ready,frame:f=>{fr=f;g=f.getContext("2d",{willReadFrequently:true})}}}}
const Old=J.Reader;J.Reader=(env,data,emit,done)=>done.has("@gear")?GearReader(env,data,emit,[...done]):Old(env,data,emit,done);
})(typeof window==="undefined"?globalThis:window);
