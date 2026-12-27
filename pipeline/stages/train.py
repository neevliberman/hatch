import random,csv,json
from collections import defaultdict
from cnt import load
random.seed(1);g=defaultdict(dict)
for fn in('young.jsonl','adults.jsonl'):
    for r in load(fn):
        if r['st']:g[r['kind'],r['st']].setdefault(r['user'],r)   # one photo per observer
rows=[]
for k,d in g.items():
    v=list(d.values());random.shuffle(v);v=v[:{'young':300,'adult':130,'egg':350,'pupa':450}[k[1]]];rows+=v;print(k,len(v))
random.shuffle(rows);print(len(rows))
json.dump(rows,open('train.json','w'))
csv.writer(open('train.csv','w')).writerows([r['id'],r['url'].replace('square','small')] for r in rows)
