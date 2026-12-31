import struct,os,collections
from resync import rows,o,n
T='itemenchant characterstatic characterspawntype skill skilltype buff mentalcard mentaltheme detail_dialog fitnesslevel itemsubgroup itemmaxlevel'.split()
def run(t,verbose=1):
    a=open(f'{o}/{t}.dbss','rb').read();b=open(f'{n}/{t}.bss','rb').read();off=open(f'{o}/{t}offset.dbss','rb').read()
    h,w,R,tl=rows(off,a);R=sorted(R,key=lambda r:r[1])
    # does the record start with (some of) its key?
    kl=None
    for L in (len(R[0][0]),8,6,4,2):
        if L<=len(R[0][0]) and sum(a[r[1]:r[1]+L]==r[0][:L] for r in R[:500])>450: kl=L;break
    sz=collections.Counter(r[2] for r in R)
    if verbose: print(t,'rows',len(R),'klen',kl,'keylen',len(R[0][0]),'sizes',len(sz),sz.most_common(3),'contig',sum(R[i][1]+R[i][2]==R[i+1][1] for i in range(len(R)-1)),'start',R[0][1],'end',R[-1][1]+R[-1][2],len(a),'cnt',struct.unpack_from('<I',b)[0],b[:12].hex(' ',4),'offhdr',off[:8].hex(' ',4),'tail',tl.hex())
    return a,b,R,kl,h,w,sz
if __name__=='__main__':
    for t in T: run(t)
