import json,sys
from collections import Counter,defaultdict
ids={v:k for k,v in json.load(open('ids.json')).items()}
ST={2:'adult',3:'adult',4:'pupa',5:'young',6:'young',7:'egg',8:'young'}
def load(fn):
    seen=set()
    for l in open(fn):
        try:o=json.loads(l)
        except Exception:continue
        if o['id'] in seen or not o.get('observed_on') or not o['photos'] or not o.get('location'):continue
        seen.add(o['id'])
        k=next((ids[a] for a in (o['taxon'].get('ancestor_ids') or [])+[o['taxon']['id']] if a in ids),None)
        if not k:continue
        la,lo=map(float,o['location'].split(','))
        st=[ST[a['controlled_value_id']] for a in (o.get('annotations') or []) if a['controlled_attribute_id']==1 and a.get('controlled_value_id') in ST and (a.get('vote_score') or 0)>=0]
        yield dict(id=o['id'],kind=k,st=st[0] if st else None,day=o['observed_on'],user=o['user']['id'],chi=40.3<=la<=43.6 and -91.2<=lo<=-86,lat=la,lon=lo,url=o['photos'][0]['url'],desc=o.get('description') or '',q=o['quality_grade'])
if __name__=='__main__':
    import os
    c=Counter();u=defaultdict(set)
    for fn in('young.jsonl','untagged.jsonl'):
        if os.path.exists(fn):
            for r in load(fn):
                for b in(['band','chi'] if r['chi'] else ['band']):c[r['kind'],r['st'],b]+=1;u[r['kind'],r['st'],b].add(r['user'])
    from sp import SP
    for k in SP:print(k.ljust(13),' '.join(f"{s}:{c[k,s,'chi']}/{c[k,s,'band']}({len(u[k,s,'chi'])}/{len(u[k,s,'band'])}obs)" for s in('egg','young','pupa',None)))
