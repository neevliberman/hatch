import requests,time,json,sys,os
from sp import *
S=requests.Session();S.headers['User-Agent']='insect-stage-research/1.0'
last=0
def get(p,**k):
    global last
    for i in range(10):
        time.sleep(max(0,1.15-(time.time()-last)));last=time.time()
        try:
            r=S.get('https://api.inaturalist.org/v2/'+p,params=k,timeout=60)
            if r.status_code==200:return r.json()
            print(r.status_code,r.text[:150] if r.status_code!=429 else '',flush=True)
        except Exception as e:print(e,flush=True)
        time.sleep(8*(i+1))
    raise SystemExit('gave up')
ids={}
if os.path.exists('ids.json'):ids=json.load(open('ids.json'))
for k,n in SP.items():
    if k in ids:continue
    t=get('taxa',q=n,rank='species',fields='(id:!t,name:!t,rank:!t)')['results']
    if not t:t=get('taxa',q=n,fields='(id:!t,name:!t,rank:!t)')['results']
    m=[x for x in t if x['name']==n] or t[:1]
    print(k,m[:1],flush=True);ids[k]=m[0]['id'] if m else None
json.dump(ids,open('ids.json','w'))
F='(id:!t,observed_on:!t,location:!t,quality_grade:!t,obscured:!t,description:!t,taxon:(id:!t,ancestor_ids:!t),user:(id:!t),annotations:(controlled_attribute_id:!t,controlled_value_id:!t,vote_score:!t),photos:(id:!t,url:!t,license_code:!t))'
base=dict(**MID,quality_grade='research,needs_id',photos='true',per_page=200,fields=F)
allids=','.join(str(v) for v in ids.values() if v)
def run(name,**q):
    fn=name+'.jsonl'
    if os.path.exists(fn+'.done'):return
    above=0;n=0
    with open(fn,'w') as f:
        while True:
            j=get('observations',**base,**q,order_by='id',order='asc',id_above=above)
            if n==0:print(name,'total',j['total_results'],flush=True)
            for o in j['results']:f.write(json.dumps(o)+'\n')
            n+=len(j['results'])
            if len(j['results'])<200:break
            above=j['results'][-1]['id']
    open(fn+'.done','w');print(name,n,flush=True)
print('pull2',flush=True)
hy=['brownbelted','impatiens','digger','cicadakiller','paperwasp']
I=lambda ks:','.join(str(ids[k]) for k in ks)
with open('hymen.jsonl','w') as f:
    for k in hy:
        for bn,b in(('chi',CHI),('band',MID)):
            r=get('observations',**{**base,**b},taxon_id=ids[k],without_term_id=1,order_by='random');print('untagged',k,bn,r['total_results'],flush=True)
            if bn=='chi':
                for o in r['results']:f.write(json.dumps(o)+'\n')
run('untag_band',taxon_id=I(['viceroy','woodnymph','peck','tailedblue','crescent','fritillary','cycnia','grasshopper','firefly','tussock','borer','leafhopper']),without_term_id=1)
base.update(CHI)
run('untag_big',taxon_id=I(['monarch','swallowtail','isabella']),without_term_id=1)
