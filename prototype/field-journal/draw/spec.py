import json,re
src='/home/user/hatch/prototype/field-journal/'
c=json.load(open(src+'data/cast.json'))['species']; k3={r['atlas'] for r in json.load(open(src+'exo/species/index.json'))}
t=open(src+'species.js').read(); rec={}
for l in t.split('\n'):
    m=re.search(r"\{ i: (\d+), name: '([^']+)', k: '(\w+)'.*?mm: ([\d.]+)",l)
    if m: rec[int(m[1])]=(m[2],m[3],float(m[4]))
json.dump([dict(i=s['i'],latin=s['latin'],taxon=s['taxon'],name=rec[s['i']][0],k=rec[s['i']][1],mm=rec[s['i']][2]) for s in c if s['i'] not in k3],open('flat.json','w'),indent=0)
a=json.load(open('flat.json')); print(len(a)); from collections import Counter; print(Counter(x['k'] for x in a))
