"""The winter beds and other pictures that show grown insects, put together again with the drawings made from living photos (o/<id>.npz).
Uses the page composer of the drawing bench (draw/burin/pages.py) and its engraved bark, leaves, soil and wood.
python3 asleep.py out [key...]"""
import sys,os; HERE_=os.path.dirname(os.path.abspath(__file__)); BENCH='/home/user/hatch/prototype/field-journal/draw/burin'; sys.path[:0]=[BENCH]
A_=sys.argv[1:]; sys.argv=['x']
from pages import *; import pages as PG
O=os.environ.get('NEW',HERE_+'/o/'); REDRAWN=[307,191,350,111,27,98,182,120,61]
for i in REDRAWN+[3,59,86,39]: h,w=np.load(f'{O}{i}.npz')['pen'].shape; P.DR[str(i)]=[h,[[0,0,w,h,0,0,w,h]],0]
was=PG.own
# the ladybird, bees and wasps, body and wings apart, as the app has them (swarm.py)
APP=os.environ.get('APP','/home/user/life'); import json as _j; CUTS=_j.load(open(APP+'/src/journal/art/pictures.json'))['cuts']; BEES=[64,1,5,19,183,92,521,40,72,73,47,2,8]
P.F='/tmp/lv/app/'; os.makedirs(P.F,exist_ok=True)
if not os.path.exists(P.F+'drawn'): os.symlink(APP+'/public/journal/drawn',P.F+'drawn')
for i in BEES: h,*c=CUTS[str(i)]; P.DR[str(i)]=[h,c,0]
def lay_in(i,x,y,s,t=0):
    a=np.load(f'{O}{i}.npz')['ink'].astype(np.float32); al=a[...,3:]/255; return warp(np.dstack([a[...,:3]*al,al]),x,y,s*N/max(a.shape[:2]),t)
PG.own=lambda i,x,y,s,t=0,**k: lay_in(i,x,y,s,t) if i in REDRAWN else was(i,x,y,s,t,**k)
def packed(n,d,seed,cx=.5,cy=.5):   # a round huddle, each turned its own way
    r=np.random.RandomState(seed); q=[(cx+d*.56*np.sqrt(k+.3)*np.cos(k*2.39996)+r.uniform(-.1,.1)*d,cy+d*.56*np.sqrt(k+.3)*np.sin(k*2.39996)+r.uniform(-.1,.1)*d,r.uniform(0,360)) for k in range(n)]; r.shuffle(q); return q
def rim(b): d=np.hypot(XX-N/2+.5,YY-N/2+.5); b=b*np.clip(.488*N-d+.5,0,1)[...,None]; return over(b,flat(np.broadcast_to(INK,(N,N,3)),np.maximum(np.clip(2.6-np.abs(d-.488*N),0,1),.7*np.clip(1.1-np.abs(d-.498*N),0,1))))
def leaves(seed):
    b=flat(np.broadcast_to(np.array([188,162,128],np.float32),(N,N,3)),np.ones((N,N),np.float32)); r=np.random.RandomState(seed)
    for j in range(46):
        k=DRY[r.randint(6)]; l=pic('m-dry'+k); g=l[...,:3]@np.array([.3,.59,.11],np.float32); l=np.dstack([l[...,:3]*(1-MIX[k])+g[...,None]*np.array([1.17,.98,.76],np.float32)*MIX[k],l[...,3]]).clip(0,255)
        w=warp(l,r.uniform(.03,.97),r.uniform(.03,.97),r.uniform(.31,.41)*N/430*(.86 if k in 'df' else 1),r.uniform(0,360),r.rand()<.5); b=over(shade(b,w,.5,6,6),w)
    b[...,:3]=b[...,:3]*.72+np.array([246,236,214],np.float32)*.28; return b
def crowd(i,b,spots,s,bed=0):
    b=blank() if bed else b()
    for x,y,t in spots: w=lay_in(i,x,y,s,t); b=over(shade(b,w,.62,8,8),w)
    return b if bed else rim(b)
trunk=lambda seed: stuff('m-bark',np.ones((N,N),np.float32),seed,.36)
def laying():   # head down, the tip of her body at the froth
    b=ribbon([(.505,-.01),(.5,.3),(.503,.6),(.51,1.02)],.036,.036,ST[0],3,.42,.03); c=pic('ma-egg'); w=fit('ma-egg',.5,.17,.30,0); return b,w
def mantis(): b,w=laying(); b=over(shade(b,w,.5),w); m=lay_in(39,.5,.615,.76,180); return over(shade(b,m,.5,8,8),m)
MADE={'3-winter':lambda bed: crowd(3,lambda: trunk(3),packed(24,.135,3),.165,bed),'86-winter':lambda bed: crowd(86,lambda: leaves(8),packed(22,.132,8),.155,bed),'59-winter':lambda bed: crowd(59,lambda: trunk(5),packed(22,.128,5,.468),.23,bed),'39-laying':lambda bed: mantis()}
def go(a):
    k,out,bed=a; cv2.setNumThreads(1)
    save(k.replace('-winter','-bed') if bed else k,MADE[k](bed) if k in MADE else make(k,Q.bed if bed else Q.place),out+('/beds' if bed else ''),600 if bed else 920); print(k,bed,flush=True)
if __name__=='__main__':
    from multiprocessing import Pool
    out=A_[0]; ks=A_[1:] or [*MADE]+[f'{i}-winter' for i in REDRAWN+BEES]+['1-colony']; os.makedirs(out+'/beds',exist_ok=True)
    with Pool(4) as p: p.map(go,[(k,out,b) for k in ks for b in ((0,1) if k.endswith('winter') else (0,))],chunksize=1)
