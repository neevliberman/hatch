import datetime as D,numpy as np
from collections import defaultdict
doy=lambda s:D.date.fromisoformat(s[:10]).replace(year=2025).timetuple().tm_yday if s[5:10]!='02-29' else 59
md=lambda d:(D.date(2025,1,1)+D.timedelta((int(d)-1)%365)).strftime('%m-%d')
def dedup(rows):
    s={};
    for r in rows:s.setdefault((r['user'],r['day']),r)
    return list(s.values())
def window(rows,n_boot=1000,seed=0):
    rows=dedup(rows);d=np.array([doy(r['day']) for r in rows]);U=[r['user'] for r in rows]
    h=np.bincount((d-1)%365,minlength=365);c=[h[np.arange(i,i+60)%365].sum() for i in range(365)]
    m=min(c);best=[i for i in range(365) if c[i]==m];a=0 if 0 in [ (b+30)%365 for b in best] else (best[len(best)//2]+30)%365
    # keep an ordinary Jan-Dec year when January is as empty as anywhere
    if c[335]<=max(m,0.002*len(d)):a=0
    e=(d-1-a)%365
    q=lambda v:np.quantile(v,[.02,.5,.98],method='lower')
    g=defaultdict(list)
    for v,u in zip(e,U):g[u].append(v)
    g=[np.array(v) for v in g.values()];rng=np.random.default_rng(seed)
    B=np.array([q(np.concatenate([g[i] for i in rng.integers(0,len(g),len(g))])) for _ in range(n_boot)])
    lo,hi=np.quantile(B,[.05,.95],axis=0);w=q(e)
    err=np.maximum(w-lo,hi-w)
    ok=len(d)>=30 and len(g)>=15
    verdict='too few' if not ok else 'dated' if err[0]<=14 and err[2]<=14 else 'roughly' if err[1]<=14 else 'too few'
    return dict(n=len(d),obs=len(g),first=md(w[0]+a+1),mid=md(w[1]+a+1),last=md(w[2]+a+1),err=[int(x) for x in err],verdict=verdict)
if __name__=='__main__':
    from cnt import load
    from sp import SP
    R=list(load('young.jsonl'))
    for k in SP:
        for s in('egg','young','pupa'):
            for b in('chi','band'):
                v=[r for r in R if r['kind']==k and r['st']==s and (b=='band' or r['chi'])]
                if len(v)>=8:print(k,s,b,window(v,300))
