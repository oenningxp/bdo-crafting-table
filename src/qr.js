/* Minimal QR Code encoder (byte mode, error correction M, versions 1-10).
   qrMatrix(text) -> array of rows of booleans (true = dark). qrSVG(text) -> SVG string. */
const QR=(()=>{
  // [ec codewords per block, [blocks, data codewords], [blocks, data codewords]] for level M
  const TAB=[null,[10,[1,16]],[16,[1,28]],[26,[1,44]],[18,[2,32]],[24,[2,43]],[16,[4,27]],[18,[4,31]],[22,[2,38],[2,39]],[22,[3,36],[2,37]],[26,[4,43],[1,44]]];
  const ALIGN=[null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
  const REM=[0,0,7,7,7,7,7,0,0,0,0];
  // GF(256) with 0x11d
  const EXP=new Array(512),LOG=new Array(256);let x=1;
  for(let i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d}
  for(let i=255;i<512;i++)EXP[i]=EXP[i-255];
  const mul=(a,b)=>a&&b?EXP[LOG[a]+LOG[b]]:0;
  function genPoly(n){let p=[1];for(let i=0;i<n;i++){const q=new Array(p.length+1).fill(0);for(let j=0;j<p.length;j++){q[j]^=p[j];q[j+1]^=mul(p[j],EXP[i])}p=q}return p}
  function ecc(data,n){const g=genPoly(n),r=data.concat(new Array(n).fill(0));
    for(let i=0;i<data.length;i++){const c=r[i];if(c)for(let j=0;j<g.length;j++)r[i+j]^=mul(g[j],c)}return r.slice(data.length)}
  const dataCap=v=>{const t=TAB[v];return t[1][0]*t[1][1]+(t[2]?t[2][0]*t[2][1]:0)};
  function encode(text){
    const bytes=[...new TextEncoder().encode(text)];
    let v=1;for(;v<=10;v++){const cc=v<10?8:16;if(4+cc+bytes.length*8<=dataCap(v)*8)break}
    if(v>10)throw new Error("QR: text too long");
    const cc=v<10?8:16,cap=dataCap(v)*8;const bits=[];
    const put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>>i)&1)};
    put(4,4);put(bytes.length,cc);bytes.forEach(b=>put(b,8));
    put(0,Math.min(4,cap-bits.length));while(bits.length%8)bits.push(0);
    for(let pad=0xec;bits.length<cap;pad^=0xec^0x11)put(pad,8);
    const cw=[];for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=b<<1|bits[i+j];cw.push(b)}
    // split into blocks, add ECC, interleave
    const t=TAB[v],blocks=[];let k=0;
    for(const g of [t[1],t[2]].filter(Boolean))for(let b=0;b<g[0];b++){const d=cw.slice(k,k+g[1]);k+=g[1];blocks.push([d,ecc(d,t[0])])}
    const out=[];const maxD=Math.max(...blocks.map(b=>b[0].length));
    for(let i=0;i<maxD;i++)blocks.forEach(b=>{if(i<b[0].length)out.push(b[0][i])});
    for(let i=0;i<t[0];i++)blocks.forEach(b=>out.push(b[1][i]));
    return {v,cw:out};
  }
  function matrix(text){
    const {v,cw}=encode(text);const N=17+4*v;
    const M=Array.from({length:N},()=>new Array(N).fill(false)),F=Array.from({length:N},()=>new Array(N).fill(false));
    const set=(r,c,d)=>{M[r][c]=d;F[r][c]=true};
    const finder=(r,c)=>{for(let i=-1;i<=7;i++)for(let j=-1;j<=7;j++){const y=r+i,x=c+j;if(y<0||x<0||y>=N||x>=N)continue;
      const d=i>=0&&i<=6&&j>=0&&j<=6&&(i===0||i===6||j===0||j===6||(i>=2&&i<=4&&j>=2&&j<=4));set(y,x,d)}};
    finder(0,0);finder(0,N-7);finder(N-7,0);
    for(let i=8;i<N-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
    const al=ALIGN[v],L=al.length-1;al.forEach((r,ri)=>al.forEach((c,ci)=>{if((ri===0&&ci===0)||(ri===0&&ci===L)||(ri===L&&ci===0))return;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)set(r+i,c+j,Math.max(Math.abs(i),Math.abs(j))!==1)}))
    // reserve format + version areas
    for(let i=0;i<9;i++){if(!F[8][i])set(8,i,false);if(!F[i][8])set(i,8,false)}
    for(let i=0;i<8;i++){set(8,N-1-i,false);set(N-1-i,8,false)}
    set(N-8,8,true); // dark module
    if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>11)*0x1f25);const vb=v<<12|r;
      for(let i=0;i<18;i++){const b=(vb>>i&1)===1,a=Math.floor(i/3),c=N-11+i%3;set(a,c,b);set(c,a,b)}}
    // data
    const bits=[];cw.forEach(b=>{for(let i=7;i>=0;i--)bits.push((b>>i)&1)});for(let i=0;i<REM[v];i++)bits.push(0);
    let bi=0;
    for(let right=N-1;right>=1;right-=2){if(right===6)right=5;
      for(let vert=0;vert<N;vert++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?N-1-vert:vert;
        if(!F[y][x]&&bi<bits.length){M[y][x]=bits[bi]===1;bi++}}}
    const MASKS=[(y,x)=>(x+y)%2===0,(y)=>y%2===0,(y,x)=>x%3===0,(y,x)=>(x+y)%3===0,(y,x)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(y,x)=>x*y%2+x*y%3===0,(y,x)=>(x*y%2+x*y%3)%2===0,(y,x)=>((x+y)%2+x*y%3)%2===0];
    const applyMask=(m,mask)=>m.map((row,y)=>row.map((d,x)=>F[y][x]?d:d!==MASKS[mask](y,x)));
    const format=(m,mask)=>{const data=0<<3|mask;let r=data;for(let i=0;i<10;i++)r=(r<<1)^((r>>9)*0x537);const b=(data<<10|r)^0x5412;
      const g=i=>(b>>i&1)===1;
      for(let i=0;i<=5;i++)m[i][8]=g(i);m[7][8]=g(6);m[8][8]=g(7);m[8][7]=g(8);for(let i=9;i<15;i++)m[8][14-i]=g(i);
      for(let i=0;i<8;i++)m[8][N-1-i]=g(i);for(let i=8;i<15;i++)m[N-15+i][8]=g(i);m[N-8][8]=true;return m};
    const penalty=m=>{let p=0;
      for(let pass=0;pass<2;pass++)for(let a=0;a<N;a++){let run=1;for(let b=1;b<N;b++){const c=pass?m[b][a]:m[a][b],pv=pass?m[b-1][a]:m[a][b-1];if(c===pv){run++;if(run===5)p+=3;else if(run>5)p++}else run=1}}
      for(let y=0;y<N-1;y++)for(let x=0;x<N-1;x++){const c=m[y][x];if(c===m[y][x+1]&&c===m[y+1][x]&&c===m[y+1][x+1])p+=3}
      const pat=[true,false,true,true,true,false,true];
      for(let y=0;y<N;y++)for(let x=0;x+6<N;x++){let h=true,vv=true;for(let k=0;k<7;k++){if(m[y][x+k]!==pat[k])h=false;if(m[x+k][y]!==pat[k])vv=false}if(h)p+=40;if(vv)p+=40}
      let dark=0;m.forEach(r=>r.forEach(d=>{if(d)dark++}));p+=Math.floor(Math.abs(dark*20-N*N*10)/(N*N))*10;return p};
    let best=null,bp=1e9;for(let k=0;k<8;k++){const m=format(applyMask(M,k),k);const p=penalty(m);if(p<bp){bp=p;best=m}}
    return best;
  }
  function svg(text,scale){const m=matrix(text),N=m.length,q=4;let d="";
    m.forEach((row,y)=>row.forEach((on,x)=>{if(on)d+=`M${x+q} ${y+q}h1v1h-1z`}));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N+2*q} ${N+2*q}" width="${(N+2*q)*(scale||5)}" height="${(N+2*q)*(scale||5)}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`}
  return {matrix,svg};
})();
if(typeof module!=="undefined")module.exports=QR;
