import os,struct,sys,collections
o='old/gamecommondata/binary';n='new/gamecommondata/binary'
def rows(off,raw):
    c=struct.unpack_from('<I',raw,0)[0]
    h=0
    if off[:4]==b'PABR': h=8;cnt=struct.unpack_from('<I',off,4)[0]
    else: h=4;cnt=struct.unpack_from('<I',off,0)[0]
    w=(len(off)-h)/cnt if cnt else 0
    for ww in range(int(w),5,-1):
        if h+ww*cnt<=len(off) and len(off)-h-ww*cnt<16:
            R=[(off[h+i*ww:h+i*ww+ww-8],)+struct.unpack_from('<II',off,h+i*ww+ww-8) for i in range(cnt)]
            if all(a[1]+a[2]<=len(raw) for a in R): return h,ww,R,off[h+ww*cnt:]
    return None
def align(R,old,new):
    R=sorted(R,key=lambda r:r[1]);p=R[0][1];out=[];i=0;bad=[]
    while i<len(R):
        k,a,s=R[i];b=old[a:a+s]
        if new[p:p+s]==b: out.append((k,p,s,0));p+=s;i+=1;continue
        # find next old record that matches further on
        best=None
        for j in range(i,min(len(R),i+4000)):
            kk,aa,ss=R[j]
            # anchor: this record and the following two
            e=R[min(j+2,len(R)-1)];blob=old[aa:e[1]+e[2]]
            if len(blob)<40 and j<len(R)-3: continue
            q=new.find(blob,p,p+3000000)
            if q>=0: best=(j,q);break
        j,q=best if best else (len(R),len(new)-(len(old)-(R[-1][1]+R[-1][2])))
        bad.append((R[i:j],p,q));p=q;i=j
        out.append(('gap',len(bad)-1))
    tail=len(new)-p-(len(old)-(R[-1][1]+R[-1][2]))
    return out,bad,p,tail
if __name__=='__main__':
    for x in sorted(os.listdir(o)):
        if not x.endswith('.dbss') or x.endswith('offset.dbss'): continue
        t=x[:-5];a=open(f'{o}/{x}','rb').read();b=open(f'{n}/{t}.bss','rb').read()
        if a==b: continue
        op=f'{o}/{t}offset.dbss'
        if not os.path.exists(op): print(t,'NO OFFSET',len(a),len(b));continue
        off=open(op,'rb').read();r=rows(off,a)
        if not r: print(t,'offset?',off[:40].hex(' ',4),len(off));continue
        h,w,R,tl=r
        if len(a)==len(b) and [y for y in R]: 
            pass
        out,bad,p,tail=align(R,a,b)
        c0,c1=struct.unpack_from('<I',a)[0],struct.unpack_from('<I',b)[0]
        print(t,'hdr',h,'row',w,'n',len(R),'cnt',c0,c1,'gaps',len(bad),'oldrecs',sum(len(g[0]) for g in bad),'bytes',sum(g[2]-g[1] for g in bad),'tail',tail)
