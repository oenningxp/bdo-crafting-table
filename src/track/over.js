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
