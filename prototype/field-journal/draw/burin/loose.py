"""python loose.py out: the crowds and egg clusters of bark, taken off the round piece of bark they were drawn on, to lie on the trunk itself.
Each is drawn twice, on black and on white; what differs between the two is the ground showing through."""
import sys,os; sys.path.insert(0,'/tmp/burin'); import lens as L, numpy as np, cv2
from pages import save,N
def job(k):
    z=[]
    for v in(0,255):
        def bed(pg,seed=0,v=v): pg.c=np.zeros_like(pg.c)+v
        L.barkbed=bed; L.Page.out=lambda s: s.c
        if k in('3-winter','59-winter'): f=dict(zip(('3-winter','59-winter'),((3,19,.20,3,bed,.29),(59,15,.29,4,bed,.34))))[k]; c=L.crowd(*f)
        else: c=L.K[k]()
        z.append(cv2.resize(c.clip(0,255),(N,N),interpolation=cv2.INTER_AREA))
    a=np.clip(1-(z[1]-z[0]).mean(2)/255,0,1); a[a<.012]=0; save(k.replace('winter','bed'),np.dstack([z[0]*(a>0)[...,None],a]).astype(np.float32),sys.argv[1],600); print(k,a.mean())
if __name__=='__main__':
    os.makedirs(sys.argv[1],exist_ok=True)
    for k in('3-winter','59-winter','616-winter','104-winter'): job(k)
