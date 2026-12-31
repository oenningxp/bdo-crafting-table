import struct,sys,os,re
from sync3 import chain
from resync import n as N,o as O
u=lambda b,p:struct.unpack_from('<I',b,p)[0]
ml=open(f'{N}/itemmaxlevel.bss','rb').read();c=(len(ml)-8)//5
ids=set();
for i in range(u(ml,4)): ids.add(u(ml,8+i*5))
print('item ids',len(ids),u(ml,4),len(ml))
sp=open(f'{N}/characterspawntype.bss','rb').read();chars=[u(sp,4+51*i) for i in range(u(sp,0))]
skills=set()
def sig(t,b,q,e):
    if t=='itemenchant': return b[q+13]==0 and 0<b[q+12]<48 and b[q+14:q+61].count(0x2f)>=30 and b[q+58:q+61]==b'///' and 0<(u(b,q)&0xffffff)<2000000 and b[q+3]<30 and b[q+4]<40 and b[q+5]<60
    if t=='characterspawntype': return (q-4)%51==0
    if t=='characterstatic': return u(b,q) in newc and q+20<e and b[q+4]<3 and b[q+5:q+8]==b'\0\0\0'
    if t=='skill': return b[q:q+4]==b[q+4:q+8]==b[q+8:q+12] and b[q:q+2]==b'\1\0'
    if t=='skilltype': return u(b,q) in skills and u(b,q+8 if b[q:q+4]==b[q+4:q+8] else q+4)<200 and (b[q:q+4]==b[q+4:q+8] or True) and u(b,q+12 if b[q:q+4]==b[q+4:q+8] else q+8)==0
    if t=='mentalcard': return 0<u(b,q)<70000 and u(b,q+4)<70000 and all(0<struct.unpack_from('<f',b,q+8+4*k)[0]<=500 and struct.unpack_from('<f',b,q+8+4*k)[0]%1==0 for k in range(3)) and 0<u(b,q+20)<80 and u(b,q+24)==0
    if t=='buff': return 1000<u(b,q)<2**24 and u(b,q) not in (0x300000,1000000) and all(b[x:x+2]!=b'\0\0' for x in range(q+12,q+12+2*u(b,q+4),2)) and u(b,q+4)<=90 and 2<=u(b,q+4)<=90 and u(b,q+8)==0 and all(x<0xd8 for x in b[q+13:q+13+2*u(b,q+4)-1:2]) and q+12+2*u(b,q+4)<e
    return None
def go(t):
    global newc
    a,b,R,K,g,stride,out,gaps=chain(t);cn=u(b,0);newc=set(chars)-{int.from_bytes(r[0],'little') for r in R}|{int.from_bytes(R[k][0],'little') for x in gaps for k in range(x[0],x[1])}
    recs=[(k,p,s) for k,p,s in out];L=len(R[0][0]);add=[]
    for i,j,p,e in gaps:
        olds=[R[k][0] for k in range(i,j)]
        if p==e: print('  removed',[x.hex() for x in olds]);continue
        P=[p];
        if t=='itemsubgroup':
            q=p
            while q+20+135*u(b,q+16)<e: q+=20+135*u(b,q+16);P.append(q)
            assert q+20+135*u(b,q+16)==e
        elif sig(t,b,p,e) is None:
            q=p
            for k in olds[1:]:
                z=b.find(k,q+1,e)
                if z<0: print('   missing',k.hex());continue
                P.append(z);q=z
        else:
            q=p+20
            while q<e-20:
                if sig(t,b,q,e):
                    if t=='itemenchant': q=max(range(q,q+18),key=lambda z:(bool(sig(t,b,z,e)),b[z+14:z+61].count(0x2f),-z))
                    P.append(q);q+=20
                else: q+=1
        P=[x for i_,x in enumerate(P) if i_==0 or b[x:x+L]!=b[P[i_-1]:P[i_-1]+L]]
        for x,y in zip(P,P[1:]+[e]): add.append((b[x:x+L],x,y-x))
        if len(P)!=len(olds): print('   gap',len(olds),'->',len(P),[b[x:x+L].hex() for x in P][:12],[y-x for x,y in zip(P,P[1:]+[e])][:12])
    recs+=add;recs.sort(key=lambda r:r[1]);print('==',t,'total',len(recs),'want',cn,'dups',len(recs)-len({r[0] for r in recs}))
    return b,recs,g
def write(t,b,recs,g,D):
    off=open(f'{O}/{t}offset.dbss','rb').read();from_=dict
    if t in('skill','skilltype'):
        fx=0
        for i,(k,p,z) in enumerate(recs):
            if b[p+4:p+8]!=k and b[p-4:p]==k: recs[i]=(k,p-4,z+4);kk,pp,zz=recs[i-1];recs[i-1]=(kk,pp,zz-4);fx+=1
        print('fixed',fx,'bad',sum(b[p:p+4]!=k or b[p+4:p+8]!=k for k,p,z in recs))
    h=8 if off[:4]==b'PABR' else 4;L=len(recs[0][0])
    body=b''.join(k+struct.pack('<II',p+g,s-g) for k,p,s in recs)
    if h==8: z=b'PABR'+struct.pack('<I',len(recs))+body;z+=struct.pack('<III',0,len(z),0)
    else: z=struct.pack('<I',len(recs))+body
    open(f'{D}/{t}offset.dbss','wb').write(z)
if __name__=='__main__':
    for t in sys.argv[1:]:
        b,recs,g=go(t)
        write(t,b,recs,g,N)
        if t=='skill': skills|={u(k,0) for k,_,_ in recs}
