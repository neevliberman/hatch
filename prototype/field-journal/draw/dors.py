import sys,json,urllib.parse
from concurrent.futures import ThreadPoolExecutor
from find import get,view,OPEN,G
def one(s):
    t=get(G+'species/match?class=Insecta&name='+urllib.parse.quote(s['latin'])); key=t.get('acceptedUsageKey') or t.get('usageKey'); out=[]
    for off in (0,300):
        r=get(G+f'occurrence/search?taxonKey={key}&basisOfRecord=PRESERVED_SPECIMEN&mediaType=StillImage&limit=300&offset={off}')
        for o in r['results']:
            for n,m in enumerate(o.get('media',[])):
                L=m.get('license') or o.get('license')
                if m.get('identifier') and OPEN(L): out.append(dict(gbif=o['key'],inst=o.get('institutionCode') or '',cat=o.get('catalogNumber'),sex=o.get('sex'),view=view(m),n=n,licence=L,holder=m.get('rightsHolder') or o.get('rightsHolder') or o.get('institutionCode'),url=m['identifier'],title=str(m.get('title'))[:60]))
        if r['endOfRecords']: break
    return s['latin'],out
res={}
with ThreadPoolExecutor(3) as p:
    for l,o in p.map(one,json.load(open('flat.json'))): 
        res[l]=o; from collections import Counter; print(l,len(o),Counter(x['view'] for x in o).most_common(4),Counter(x['inst'][:6] for x in o).most_common(4))
json.dump(res,open('dors.json','w'))
