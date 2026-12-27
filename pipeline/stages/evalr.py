import json,numpy as np,sys
from collections import Counter
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold
rows=json.load(open('train.json'));z=np.load('train.npz');X=dict(zip(z['id'].tolist(),z['x']))
bad=set()  # tags seen by eye to be wrong are left in the test: tags are the judge
rows=[r for r in rows if r['id'] in X];x=np.array([X[r['id']] for r in rows],dtype=np.float32)
C=['adult','egg','pupa','young'];y=np.array([C.index(r['st']) for r in rows]);u=np.array([r['user'] for r in rows]);k=np.array([r['kind'] for r in rows])
mk=lambda:LogisticRegression(C=30,max_iter=500,class_weight='balanced')
rng=np.random.default_rng(0);us=np.unique(u);te=np.isin(u,rng.choice(us,len(us)//4,replace=False));tr=~te
print('train',tr.sum(),'test',te.sum())
# cut chosen on training observers: 3-fold out-of-fold
oof=np.zeros((tr.sum(),4))
for a,b in GroupKFold(3).split(x[tr],y[tr],u[tr]):oof[b]=mk().fit(x[tr][a],y[tr][a]).predict_proba(x[tr][b])
def stats(p,y,c,cut,share):
    call=(p.argmax(1)==c)&(p.max(1)>=cut);tp=(call&(y==c)).sum()/max(1,(y==c).sum());fp=(call&(y==0)).sum()/max(1,(y==0).sum())
    oth=(call&(y!=c)&(y!=0)).sum()
    return tp,fp,share*tp/max(1e-9,share*tp+(1-share)*fp),oth
for cut in(.5,.7,.8,.9,.95,.98):
    print(cut,[(C[c],*np.round(stats(oof,y[tr],c,cut,.05),3)) for c in(1,2,3)])
m=mk().fit(x[tr],y[tr]);p=m.predict_proba(x[te])
print('TEST by unseen observers')
for cut in(.8,.9,.95):
    print(cut,[(C[c],int((y[te]==c).sum()),*np.round(stats(p,y[te],c,cut,.05),3)) for c in(1,2,3)])
print('LEFT OUT KIND, young')
for kk in np.unique(k[y==3]):
    n=((k==kk)&(y==3)).sum()
    if n<25:continue
    a=k!=kk;q=mk().fit(x[a],y[a]).predict_proba(x[~a]);print(kk,n,[(cut,*np.round(stats(q,y[~a],3,cut,.05),3)) for cut in(.5,.8,.9)])
