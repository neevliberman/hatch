import json,numpy as np,warnings;warnings.filterwarnings('ignore')
from collections import Counter
from sklearn.linear_model import LogisticRegression
from cnt import load
rows=json.load(open('train.json'));z=np.load('train.npz');X=dict(zip(z['id'].tolist(),z['x']))
rows=[r for r in rows if r['id'] in X];C=['adult','egg','pupa','young']
m=LogisticRegression(C=30,max_iter=500,class_weight='balanced').fit(np.array([X[r['id']] for r in rows],dtype=np.float32),[C.index(r['st']) for r in rows])
z=np.load('ub.npz');P=dict(zip(z['id'].tolist(),m.predict_proba(z['x'].astype(np.float32))))
U=[r for f in('untag_band.jsonl','untag_big.jsonl') for r in load(f) if r['id'] in P]
for r in U:
    p=P[r['id']];r['p']=[round(float(v),3) for v in p];r['read']=C[p.argmax()] if p.max()>=.8 else 'cant tell'
json.dump(U,open('scored.json','w'))
c=Counter((r['kind'],r['read']) for r in U);lo=Counter(r['kind'] for r in U if 1-r['p'][0]>.3);n=Counter(r['kind'] for r in U)
for k in n:print(k,n[k],{s:c[k,s] for s in C+['cant tell']},'possible young (>0.3):',lo[k])
