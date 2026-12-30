/* ================= JOURNAL READER (desktop app only) =================
   Reads the game's Adventure Log window from pictures of the screen and says which journals, books and pages are complete.
   It runs in the app's hidden window (desktop/scan.html); build.py copies this file to public/scan-<hash>.js, so a fix here
   reaches installed apps with the site, without a new app version. Nothing it sees is saved or sent.
   All places are in "base" pixels: the window as it looks at 1920x1080 with the UI at 100%, title text centred at 410,154. */
(function(root){
const BASE={T:[410,154],F:[428,919]};
const NUM=c=>c.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’`´]/g,"'");
const plain=s=>NUM(s).replace(/[^a-z0-9]+/g," ").trim();
const words=s=>plain(s).split(" ").filter(w=>w.length>3||/^\d+$/.test(w));
const hash=w=>{let h=2166136261;for(let i=0;i<w.length;i++){h^=w.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0)%65521};
function lev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(!m||!n)return m||n;let p=Array.from({length:n+1},(_,i)=>i);
  for(let i=1;i<=m;i++){let q=[i];for(let j=1;j<=n;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[n]}
const sim=(a,b)=>1-lev(a,b)/Math.max(a.length,b.length,1);
/* env: {canvas(w,h) → a canvas, ocr(canvas, mode) → [{text, words:[{t,x0,y0,x1,y1}], x0,y0,x1,y1}] lines, now()}
   data: {index: public/journal index.json, shelf(k) → <shelf>.json, scan: scan.json} · emit(message) */
function Reader(env,data,emit,done){
  const S=data.index.s,ALL=S.map(s=>({s,n:plain(s[1])}));
  let fr=null,g=null,loc=null,patch=null,busy=false,lost=0,sel=null,listSig="",shelfSig="",pageSig="",prev={},marks={list:[],books:[],page:[]},cur=null,lastTry=-1e9,tries=0;
  const read=new Map();   // shelf|book → Set of pages read in this session
  const pos=(x,y)=>[loc.x+(x-BASE.T[0])*loc.s,loc.y+(y-BASE.T[1])*loc.s];
  const box=(x0,y0,x1,y1)=>{const a=pos(x0,y0),b=pos(x1,y1),x=Math.max(0,Math.round(a[0])),y=Math.max(0,Math.round(a[1]));return[x,y,Math.max(1,Math.min(fr.width-x,Math.round(b[0]-a[0]))),Math.max(1,Math.min(fr.height-y,Math.round(b[1]-a[1])))]};
  const px=(...b)=>{const r=box(...b),d=g.getImageData(...r);return{d:d.data,w:r[2],h:r[3]}};
  /* a small grey picture of a region: to see if something moved */
  const sigC=env.canvas(48,48),sg=sigC.getContext("2d",{willReadFrequently:true});
  function sig(x0,y0,x1,y1){const r=box(x0,y0,x1,y1);sg.drawImage(fr,...r,0,0,48,48);const d=sg.getImageData(0,0,48,48).data,o=new Uint8Array(2304);for(let i=0;i<2304;i++)o[i]=(d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10;return o}
  const diff=(a,b)=>{if(!a||!b)return 255;let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length};
  function still(k,s){const p=prev[k];prev[k]=s;return diff(p,s)<1.6}
  /* a region, enlarged and with dark text on white, for the text reader */
  function cut(b,light){const r=box(...b),k=Math.max(1,Math.min(4,[2.4,3.1,2][tries]/loc.s)),c=env.canvas(Math.round(r[2]*k)+24,Math.round(r[3]*k)+24),x=c.getContext("2d",{willReadFrequently:true});
    x.imageSmoothingQuality="high";x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(fr,...r,12,12,c.width-24,c.height-24);
    const d=x.getImageData(12,12,c.width-24,c.height-24),q=d.data,H=new Uint32Array(256);for(let i=0;i<q.length;i+=4){let v=(q[i]*3+q[i+1]*6+q[i+2])/10|0;if(light)v=255-v;q[i]=v;H[v]++}
    const n=q.length/4;let lo=0,hi=255,a=0;while((a+=H[lo])<n*.004&&lo<255)lo++;a=0;while((a+=H[hi])<n*.3&&hi>0)hi--;const f=255/Math.max(24,hi-lo);
    for(let i=0;i<q.length;i+=4)q[i]=q[i+1]=q[i+2]=Math.max(0,Math.min(255,(q[i]-lo)*f));x.putImageData(d,12,12);
    return{c,back:(X,Y)=>[(r[0]+(X-12)/k-loc.x)/loc.s+BASE.T[0],(r[1]+(Y-12)/k-loc.y)/loc.s+BASE.T[1]]}}
  /* ---- where the window is: its title bar is a wide strip of one colour; the title and the "Total Family Bonus" button give the exact place and size */
  function strips(){const k=Math.max(1,Math.round(fr.width/480)),W=Math.floor(fr.width/k),H=Math.floor(fr.height/k),c=env.canvas(W,H),x=c.getContext("2d",{willReadFrequently:true});x.imageSmoothingQuality="medium";x.drawImage(fr,0,0,W,H);
    const d=x.getImageData(0,0,W,H).data,B=[];for(let y=0;y<H;y++){let st=0,m=[-99,0,0],n=0;const end=X=>{if(n>=W*.12){const o=B.find(q=>q.y1===y-1&&Math.abs(q.x0-st)<W*.03&&Math.abs(q.m[0]-m[0])+Math.abs(q.m[1]-m[1])+Math.abs(q.m[2]-m[2])<18);if(o){o.y1=y;o.n=Math.max(o.n,n);o.x0=Math.min(o.x0,st)}else B.push({y0:y,y1:y,x0:st,n,m:[...m]})}};
      for(let X=0;X<W;X++){const i=(y*W+X)*4,r=d[i],g2=d[i+1],b=d[i+2];if(Math.abs(r-m[0])<6&&Math.abs(g2-m[1])<6&&Math.abs(b-m[2])<6){n++;m[0]+=(r-m[0])/8;m[1]+=(g2-m[1])/8;m[2]+=(b-m[2])/8}else{end(X);st=X;n=1;m=[r,g2,b]}}end(W)}
    return B.filter(q=>{const h=(q.y1-q.y0+1)*k,w=q.n*k;return h>=14&&h<140&&w/h>7&&q.x0*k>h*2}).map(q=>({y0:q.y0*k,y1:(q.y1+1)*k,x0:q.x0*k,n:q.n*k})).sort((p,q)=>q.n-p.n).slice(0,6)}
  async function find(r,sc,light,mode,want){const x0=Math.max(0,Math.round(r[0])),y0=Math.max(0,Math.round(r[1])),w=Math.min(fr.width-x0,Math.round(r[2])),h=Math.min(fr.height-y0,Math.round(r[3]));if(w<20||h<8)return null;const old=loc;loc={x:0,y:0,s:sc};
    try{const {c,back}=cut([BASE.T[0]+x0/sc,BASE.T[1]+y0/sc,BASE.T[0]+(x0+w)/sc,BASE.T[1]+(y0+h)/sc],light),L=await env.ocr(c,mode);
      for(const l of L){const W=l.words;for(let i=0;i+want.length<=W.length;i++)if(want.every((q,j)=>sim(plain(W[i+j].t),q)>.6)){const A=W[i],Z=W[i+want.length-1],T=Math.min(...W.slice(i,i+want.length).map(z=>z.y0)),D=Math.max(...W.slice(i,i+want.length).map(z=>z.y1));const u=back((A.x0+Z.x1)/2,(T+D)/2);const e=back(A.x0,0),z=back(Z.x1,0);return[(u[0]-BASE.T[0])*sc,(u[1]-BASE.T[1])*sc,(z[0]-e[0])*sc]}}return null}finally{loc=old}}
  async function locate(){for(const q of strips()){const h=q.y1-q.y0,m=(q.y0+q.y1)/2;let t=null,s0=1;for(const g of [Math.max(h,26),h*2.2]){const r=[q.x0-g*5,m-g*.75,g*6.4,g*1.5];t=await find(r,Math.max(.5,g/40),1,"line",["adventure","log"]);if(t)break}if(!t)continue;s0=t[2]/121;if(s0<.4||s0>4)continue;
let f=null;for(const e of [0,.015,-.015,.03,-.03,.045,-.045,.06,-.06]){const z=s0*(1+e);f=await find([t[0]-98*z,t[1]+744*z,232*z,42*z],z,1,"line",["total","family","bonus"]);if(f)break}if(!f)continue;
      const s=(f[1]-t[1])/(BASE.F[1]-BASE.T[1]);if(s>.4&&s<4&&Math.abs((f[0]-t[0])/s-(BASE.F[0]-BASE.T[0]))<14)return{x:t[0],y:t[1],s}}
    return null}
  const patches=()=>[sig(345,140,480,168),sig(340,905,515,933)];
  const here=()=>{const p=patches();return diff(p[0],patch[0])<16&&diff(p[1],patch[1])<16};
  /* ---- which shelf a line of the list is */
  function shelfOf(t){let c=plain(t.replace(/\(.*$/,"").replace(/[.…]+\s*$/,""));if(c.length<4)return null;let best=null,bs=0;
    for(const a of ALL){const n=c.length<a.n.length&&/…|\.\.|\(/.test(t)?a.n.slice(0,c.length):a.n,v=sim(c,n);if(v>bs){bs=v;best=a.s}}return bs>.78?best:null}
  const yellow=(r,g2,b)=>r>200&&g2>140&&r-b>70;
  function line(yc){let best=0;for(let dy=15;dy<=28;dy++){const p=px(308,yc+dy,542,yc+dy+1);let e=0,gap=0;for(let n=0;n<p.w&&gap<5+2*loc.s;n++)if(yellow(p.d[n*4],p.d[n*4+1],p.d[n*4+2])){e=n+1;gap=0}else gap++;best=Math.max(best,Math.min(1,(e+2*loc.s)/p.w)*(e>0))}return best}
  const add=(ids,what)=>{const n=ids.filter(i=>!done.has(i));for(const i of n)done.add(i);if(n.length)emit({t:"add",ids:n,what})};
  const fracs=new Map();   // how full the list's line was, per journal
  async function readList(){const {c,back}=cut([344,222,546,888],1),L=await env.ocr(c,"block"),M=[],R=new Map();let s=null;
    const put=(t,y)=>{const sh=shelfOf(t);if(sh&&!R.has(sh[0]))R.set(sh[0],{sh,y,t});return sh};
    for(const l of L)put(l.text,back(0,(l.y0+l.y1)/2)[1]);
    /* rows are 49.6 apart: the ones the first look missed are read one by one */
    const Y=[...R.values()].map(r=>r.y);if(Y.length){const P=49.6,o=Y.map(y=>((y-Y[0]+P*1.5)%P)-P/2).sort((a,b)=>a-b)[Y.length>>1]+Y[0];
      for(let y=o-Math.floor((o-236)/P)*P;y<880;y+=P){if(Y.some(z=>Math.abs(z-y)<14))continue;const q=cut([344,y-13,546,y+13],1),l=await env.ocr(q.c,"line");if(l[0])put(l.map(z=>z.text).join(" "),y)}}
    for(const {sh,y,t} of R.values()){const f=line(y),m=/(\d+)\s*%/.exec(t),full=f>=.98||(m&&m[1]==="100"&&f>.9);fracs.set(sh[0],full?1:f);
      const b=px(311,y-3,317,y+3);let rb=0;for(let i=0;i<b.d.length;i+=4)rb+=b.d[i]-b.d[i+2];if(rb/(b.d.length/4)>16)s={s:sh,f};
      if(full){add(sh[3].flatMap(k=>k[3]).map(idOf),sh[1]);M.push({t:"ok",x:329,y,r:10})}}
    marks.list=M;return s}
  const idOf=p=>typeof p==="string"?p:p[0];
  /* ---- the covers of one shelf page */
  function pageNo(n){const M=Math.max(1,Math.ceil(n/8));if(M<2)return 0;let best=0,bv=0;for(let i=0;i<M;i++){const x=1087+(i-(M-1)/2)*36,p=px(x-9,912,x+9,937);let v=0;for(let j=0;j<p.d.length;j+=4)if(p.d[j]>170&&p.d[j]-p.d[j+2]>90)v++;if(v>bv){bv=v;best=i}}return bv?best:-1}
  const CX=[581,842,1103,1364],CY=[204,562];
  function bar(x,y){/* → null: no bar · 0…1 how full */const p=px(x+36,y+229,x+210,y+262),at=(X,Y)=>{const i=(Math.min(p.h-1,Math.round((Y-229)*loc.s))*p.w+X)*4;return[p.d[i],p.d[i+1],p.d[i+2]]};let on=0,fill=0,n=0;
    for(let X=2;X<p.w-2;X+=2){n++;const m=at(X,246),u=at(X,232),l=at(X,260),dk=Math.abs(m[0]-m[2])<9&&m[0]<78,ye=yellow(...m);const d=c=>Math.abs(m[0]-c[0])+Math.abs(m[1]-c[1])+Math.abs(m[2]-c[2]);if((dk||ye)&&(d(u)>14||d(l)>14))on++;if(ye)fill++}
    return on/n>.72?fill/n:null}
  async function readShelf(s){const sh=s.s,bk=sh[3],pg=pageNo(bk.length),M=[];if(pg<0)return;const left=bk.length-pg*8,R=left>4?2:1;let okN=0;const got=[];
    for(let r=0;r<R;r++){
      for(let i=0;i<4&&r*4+i<left;i++){const want=pg*8+r*4+i;let b=-1;
        for(const m of [0,5,-4]){/* the name plate, read again a little wider or narrower when it makes no sense */const t=plain((await env.ocr(cut([CX[i]+34-m,CY[r]+267-m,CX[i]+210+m,CY[r]+296+m],1).c,"line")).map(l=>l.text).join(" "));
          if(/^(unlock|preview)/.test(t)||sim(t,"unlock condition")>.6)break;
          if(/^vol/i.test(bk[want][0])){if(/\bv[o0u][l1i]/.test(t)){b=want;break}continue}
          let bs=.72;for(let k=0;k<bk.length;k++){const v=sim(t,plain(bk[k][0]))+(k===want?.05:0);if(v>bs){bs=v;b=k}}if(b>=0)break}
        if(b<0)continue;const f=bar(CX[i],CY[r]);got.push([b,f,CX[i],CY[r]]);if(f===null)okN++}}
    /* the list's line counts complete books: covers that look complete can't be more than that */
    const lim=Math.round(s.f*bk.length);if(okN>lim){emit({t:"doubt",shelf:sh[1],seen:okN,want:lim})}
    for(const [b,f,x,y] of got)if(f===null&&okN<=lim){add(bk[b][3].map(idOf),sh[1]+", "+bk[b][0]);M.push({t:"ok",x:x+194,y:y+38,r:20})}
      else if(f!==null){const P=bk[b][3],n=P.filter(p=>done.has(idOf(p))).length,want=Math.round(f*P.length);emit({t:"book",shelf:sh[1],book:bk[b][0],have:n,want,of:P.length});if(n&&n>=want&&n===P.length)M.push({t:"ok",x:x+194,y:y+38,r:20})}
    marks.books=M;emit({t:"shelf",shelf:sh[1],full:got.filter(x=>x[1]===null).length,of:bk.length})}
  /* ---- the open book */
  function open(){const p=px(370,340,715,750),n=p.d.length/4;let k=0,t=0;for(let i=0;i<n;i+=37){t++;const r=p.d[i*4],b=p.d[i*4+2];if(r>150&&r-b>8&&r-b<75)k++}return k/t>.6}
  function state(){/* done: the red ✓ of the goal or the red frame of the reward; not done: the grey frame */
    const c=px(764,560,792,690);let red=0;for(let i=0;i<c.d.length;i+=4)if(c.d[i]>140&&c.d[i+1]<75&&c.d[i+2]<75)red++;
    const p=px(830,590,985,770);let rr=0,gr=0;for(let y=0;y<p.h;y++){let a=0,b=0;for(let x=0;x<p.w;x++){const i=(y*p.w+x)*4,R=p.d[i],G=p.d[i+1],B=p.d[i+2];if(R-G>38&&R-B>38)a++;else if(Math.abs(R-B)<26&&R<172&&R>90)b++}if(a/p.w>.6)rr++;if(b/p.w>.6)gr++}
    if(red>=10*loc.s*loc.s||rr>=2)return 1;return gr>=2?0:-1}
  const cand=()=>{const k=sel?S.filter(s=>s===sel.s):S;return k};
  async function shelfPages(L){const out=[];for(const s of L){const d=await data.shelf(s[0]);const sc=data.scan[s[0]];d.forEach((b,i)=>b.forEach((p,j)=>out.push({s,b:i,p:j,id:p[0],goal:words(p[2].join(" ")),gt:plain(p[2].join(" ")).split(" "),head:sc[i][j][0],body:sc[i][j][1]})))}return out}
  async function ident(){let P=await shelfPages(cand());
    const a=cut([755,556,1120,706]),G=(await env.ocr(a.c,"block")).map(l=>l.text).join(" "),GT=G.replace(/^.*?goal\s*[:;]?/i,""),gw=new Set(words(GT)),GL=plain(GT.replace(/(^|\s)[|lI!](?=\s|$)/g,"$11")).replace(/(\d)([a-z])/g,"$1 $2").split(" "),
      h=cut([360,330,722,362]),HT=(await env.ocr(h.c,"line")).map(l=>l.text).join(" "),hh=plain(HT);
    const HW=hh.split(" "),hs=q=>{const n=q.split(" ").length;let v=0;for(let i=0;i+n<=HW.length;i++)v=Math.max(v,sim(HW.slice(i,i+n).join(" "),q));return Math.max(v,sim(hh,q))};
    /* a number only counts beside the word it stands beside in the goal: the stamp under it reads as stray numbers ("4 17 2") */
    const isN=w=>/^\d+$/.test(w),gs=p=>{if(!p.goal.length)return 0;return p.goal.filter(w=>{if(!isN(w))return gw.has(w);const i=p.gt.indexOf(w),a=p.gt[i-1],z=p.gt[i+1];return GL.some((x,j)=>x===w&&((a&&GL[j-1]&&sim(GL[j-1],a)>.6)||(z&&GL[j+1]&&sim(GL[j+1],z)>.6)))}).length/p.goal.length},rank=L=>L.map(p=>({p,v:gs(p)*.6+(p.head?hs(p.head)*.4:0),g:gs(p),h:p.head?hs(p.head):0})).sort((x,y)=>y.v-x.v);
    const quick=L=>{const r=rank(L);return r[0]&&r[0].g>.74&&r[0].h>.86&&(!r[1]||r[0].v-r[1].v>.07)?r[0].p:null};
    let q=quick(P);if(q)return q;
    const b=cut([355,362,728,764]),BT=(await env.ocr(b.c,"block")).map(l=>l.text).join(" ").replace(/(calamity)\s+[|lI!]/gi,"$1 1"),W=new Set(words(BT+" "+HT).map(hash));
    const full=L=>{const r=L.map(p=>({p,v:(p.body.length?p.body.filter(x=>W.has(x)).length/p.body.length:0)+gs(p)*.5+(p.head?hs(p.head)*.15:0)})).sort((x,y)=>y.v-x.v);if(!r[0]||r[0].v<=.72)return null;if(!r[1]||r[0].v-r[1].v>.2)return r[0].p;
      /* pages that only differ by a number (Calamity 3, Calamity 4…): the number must be on the left page too */
      const T=r.filter(x=>r[0].v-x.v<=.2).map(x=>x.p),nn=p=>p.goal.filter(isN);if(T.length>9||!T.every(p=>nn(p).length))return null;
      const same=p=>p.goal.filter(w=>!isN(w)).join(" ")+"|"+p.head;if(!T.every(p=>same(p)===same(T[0])))return null;
      let O=T.filter(p=>nn(p).every(w=>W.has(hash(w))));if(!O.length&&cur)O=T.filter(p=>p.s[0]+"|"+p.b===cur.k);   // unreadable number: the book that is still open
      return O.length===1?O[0]:null};
    q=full(P);if(q||!sel)return q;P=await shelfPages(S.filter(s=>s!==sel.s));return quick(P)||full(P)}
  async function readPage(){const st=state();if(st<0){emit({t:"unsure"});return false}const p=await ident();if(!p){emit({t:"unsure"});marks.page=[];return false}
    const B=p.s[3][p.b],k=p.s[0]+"|"+p.b;if(!read.has(k))read.set(k,new Set());read.get(k).add(p.p);cur={k,p};
    if(st)add([p.id],p.s[1]+", "+B[0]);
    const n=read.get(k).size,N=B[3].length,dn=B[3].filter(x=>done.has(idOf(x))).length;
    marks.page=[{t:st?"ok":"no",x:1090,y:300,r:20},{t:"txt",x:738,y:846,s:n<N?`${n} / ${N} pages read`:dn===N?"Book complete":`Book read, ${dn} of ${N} done`}];
    emit({t:"page",id:p.id,done:st,shelf:p.s[1],book:B[0],page:p.p+1,read:n,of:N});return true}
  /* ---- one look at the screen. Returns the marks to draw, in the pixels of the picture */
  const out=()=>{if(!loc)return[];const L=cur==="open"||marks.on==="page"?marks.page:[...marks.list,...marks.books];return L.map(m=>{const [x,y]=pos(m.x,m.y);return{...m,x:x/fr.width,y:y/fr.height,r:(m.r||0)*loc.s/fr.height,k:loc.s/fr.height}})};
  async function look(frame){if(busy)return null;busy=true;try{fr=frame;g=fr.getContext("2d",{willReadFrequently:true});
    if(loc&&!here()){if(++lost<3)return out();loc=null;cur=null;tries=0;prev={};listSig=shelfSig=pageSig="";marks={list:[],books:[],page:[]};emit({t:"lost"})}
    if(!loc){if(env.now()-lastTry<1200)return[];loc=await locate();lastTry=env.now();if(!loc)return[];lost=0;patch=patches();emit({t:"found",s:loc.s});return out()}
    lost=0;
    if(open()){if(marks.on!=="page"){marks.on="page";marks.page=[];pageSig=""}
      const s=sig(355,330,1120,700);if(pageSig&&diff(pageSig,s)>3)marks.page=[];if(!still("page",s))return out();if(pageSig&&diff(pageSig,s)<=3)return out();if(await readPage()||++tries>2){tries=0;pageSig=s}else pageSig="";return out()}
    if(marks.on==="page"){cur=null;tries=0;marks.on="";marks.page=[];shelfSig="";listSig="";prev={}}
    const l=sig(306,222,546,888);if(listSig&&diff(listSig,l)>1.6)marks.list=[];
    if(still("list",l)&&!(listSig&&diff(listSig,l)<=1.6)){const s=await readList();if(s){if(!sel||sel.s!==s.s){shelfSig="";marks.books=[]}sel=s}else if(sel&&!(shelfSig&&diff(shelfSig,sig(570,190,1610,940))<=1.6))sel=null;listSig=l;return out()}
    const b=sig(570,190,1610,940);if(shelfSig&&diff(shelfSig,b)>1.6)marks.books=[];
    if(sel&&listSig&&diff(listSig,l)<=1.6&&still("shelf",b)&&!(shelfSig&&diff(shelfSig,b)<=1.6)){await readShelf(sel);shelfSig=b}
    return out()}finally{busy=false}}
  return{look,get where(){return loc},debug:{state,open,get sel(){return sel}}}}
root.JournalReader={Reader,words,hash,plain,sim};
})(typeof window==="undefined"?globalThis:window);
