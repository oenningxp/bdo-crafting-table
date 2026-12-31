import struct,sys
from sync2 import run,T
def chain(t):
    a,b,R,kl,h,w,sz=run(t,0)
    R=[(r[0],r[1],r[2]) for r in R];g=(R[1][1]-R[0][1]-R[0][2]) if len(R)>1 else 0
    klen=len(R[0][0]) if t!='detail_dialog' else None
    if t=='itemmaxlevel': return
    keypos=lambda r:r[1]-g            # where the key sits
    st=lambda i:R[i][0]
    n=len(R);old=lambda i:keypos(R[i])
    # confirm the key is really there
    K=[a[old(i):old(i)+(old(i+1)-old(i) if i+1<n else 4)][:len(R[i][0])] for i in range(n)]
    ok=sum(K[i]==R[i][0] for i in range(n))
    stride=[old(i+1)-old(i) for i in range(n-1)]+[len(a)-old(n-1)]
    p=old(0);i=0;out=[];gaps=[]
    L=len(R[0][0])
    def good(i,p,d=3):
        for _ in range(d):
            if i>=n: return p==len(b)
            if b[p:p+L]!=K[i]: return False
            p+=stride[i];i+=1
        return i>=n and p==len(b) or i<n and b[p:p+L]==K[i]
    while i<n:
        if b[p:p+L]==K[i] and (i+1>=n and p+stride[i]==len(b) or i+1<n and b[p+stride[i]:p+stride[i]+L]==K[i+1]): out.append((R[i][0],p,stride[i]));p+=stride[i];i+=1;continue
        best=None
        for j in range(i,min(n,i+300)):
            q=p
            while True:
                q=b.find(K[j],q,p+(3000000 if t=='itemsubgroup' else 400000))
                if q<0 or best and q-p>=best[1]-p: break
                if good(j,q): break
                q+=1
            if q>=0 and (not best or q<best[1]): best=(j,q)
            if best and j>best[0]+10: break
        if not best: gaps.append((i,n,p,len(b)));break
        gaps.append((i,best[0],p,best[1]));i,p=best
    print(t,'g',g,'key ok',ok,'/',n,'cnt new',struct.unpack_from('<I',b)[0],'kept',len(out),'gaps',len(gaps))
    for x in gaps[:14]: print('   old',[R[k][0].hex() for k in range(x[0],min(x[1],x[0]+4))],x[1]-x[0],'bytes',x[3]-x[2],b[x[2]:x[2]+20].hex(' ',4))
    return a,b,R,K,g,stride,out,gaps
if __name__=='__main__':
    for t in (sys.argv[1:] or T): chain(t)
