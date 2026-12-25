"""python kin_make.py <branch> ...: engraves branches of the family tree, o-<branch>.png with leaves and b-<branch>.png without. Four to nine minutes each on one core."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
WORK=__import__('os').environ.get('KIN_WORK','/tmp/ft')
import os; os.environ['OMP_NUM_THREADS']='1'
import numpy as np, cv2; cv2.setNumThreads(1)
import tree as R
from kin_lay import plan,nodes
W0=R.wood; held={}
def wood(l,**k):
    if held.get('l') is not l: held.clear(); held.update(l=l,o=W0(l,**k))
    a,b,c=held['o']; return a.copy(),b,c
R.wood=wood
for d in nodes():
    k=d['key']
    if k not in sys.argv[1:]: continue
    if k=='root': X,K,sd=R.TREE,R.KT,11
    else: X,K,_=plan(d); sd=sum(map(ord,k))%97+3
    T,V=R.twigs(X,K,seed=sd,every=34); r=np.random.RandomState(2)
    L=X+T; R.build(L,[v+(1,) if r.rand()<.5 else v for v in V],f'{WORK}/o-{k}.png',seed=sd%7+2); R.build(L,[],f'{WORK}/b-{k}.png',seed=sd%7+2); print(k,len(V),flush=True)
