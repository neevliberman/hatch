"""python kin_wide.py <out folder> [branch ...]: the leaves of the family tree on a page 40 px wider on each side, so that none is cut at the edge of the wood's page.
Takes the bare wood kin_make.py drew (b-<branch>.png) and writes <branch>.webp: wood above, leaves below, as kin_pack.py does."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
os.environ['OMP_NUM_THREADS']='1'
import numpy as np, cv2; cv2.setNumThreads(1)
import tree as R
from kin_lay import plan,nodes
from PIL import Image
from multiprocessing import Pool
WORK=os.environ.get('KIN_WORK','/tmp/ft'); M=40; S=R.S
def over(p,q):
    a=q[...,3:]/255; A=p[...,3:]/255; o=a+A*(1-a); return np.dstack([(q[...,:3]*a+p[...,:3]*A*(1-a))/np.maximum(o,1e-3),o*255])
def one(k,out):
    d=next(d for d in nodes() if d['key']==k)
    if k=='root': X,K,sd=R.TREE,R.KT,11
    else: X,K,_=plan(d); sd=sum(map(ord,k))%97+3
    T,V=R.twigs(X,K,seed=sd,every=34); r=np.random.RandomState(2); V=[v+(1,) if r.rand()<.5 else v for v in V]
    bare=cv2.cvtColor(cv2.imread(f'{WORK}/b-{k}.png',-1),cv2.COLOR_BGRA2RGBA).astype(np.float32); h,w=bare.shape[:2]
    # a twig that ran off the page goes on
    st=np.zeros((h,w+2*M*S),np.uint8)
    for p,a,b in T:
        q=R.curve(p)[0]; 
        for i in range(len(q)-1):
            if q[i,0]<3 or q[i,0]>w-3: cv2.line(st,tuple(int(v*16) for v in(q[i,0]+M*S,q[i,1])),tuple(int(v*16) for v in(q[i+1,0]+M*S,q[i+1,1])),255,5,cv2.LINE_AA,4)
    wood=np.zeros((h,w+2*M*S,4),np.float32); wood[:,M*S:-M*S]=bare; wood[...,:3][wood[...,3]==0]=0; tw=np.dstack([np.broadcast_to(np.float32([112,96,78]),st.shape+(3,)),st.astype(np.float32)]); wood=over(tw,wood)
    R.w_=w+2*M*S; R.W=395+2*M; r2=np.random.RandomState(sd); R.LEAF.clear(); at=lambda v:(v[0]+M,v[1],v[2]*r2.uniform(.86,1.2),v[3])
    page=np.zeros_like(wood); 
    for n,lim,sites in((5,.42,[at(v) for v in V if len(v)>4]),(7,.24,[at(v) for v in V if len(v)==4])):
        if n==7: page=over(page,wood)
        half=[s for i,s in enumerate(sites) if i%2]; rest=[s for i,s in enumerate(sites) if not i%2]
        page=R.leaves(page,rest,None,n,lim)
        # every second leaf is turned over
        L0=dict(R.LEAF)
        for a,(im,b,tp) in L0.items(): x=im.shape[1]-1; R.LEAF[a]=(im[:,::-1].copy(),(x-b[0],b[1]),(x-tp[0],tp[1]))
        page=R.leaves(page,half,None,n+20,lim); R.LEAF.update(L0)
    A=wood.clip(0,255).astype(np.uint8); B=page.clip(0,255).astype(np.uint8); L=B.copy(); L[np.abs(A.astype(int)-B).max(-1)<=3]=0; Image.fromarray(np.vstack([A,L])).save(f'{out}/{k}.webp',quality=80,alpha_quality=85,method=5); print(k,len(V),flush=True)
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out,exist_ok=True)
    with Pool(4) as p: p.starmap(one,[(d['key'],out) for d in nodes() if len(sys.argv)<3 or d['key'] in sys.argv[2:]],chunksize=1)
