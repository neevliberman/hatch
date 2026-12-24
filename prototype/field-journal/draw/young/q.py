"""Open photos of young stages on iNaturalist, 20 of each, as contact sheets. python q.py sheetname 'Latin name:stage' ..."""
import urllib.request as u,urllib.parse as P,json,sys,time,os,cv2,numpy as np
from concurrent.futures import ThreadPoolExecutor as T
UA={'User-Agent':'Mozilla/5.0 (compatible; research-script)'}; V=dict(egg=7,larva=6,pupa=4,nymph=5,teneral=3,adult=2)
def get(url,b=False):
    for k in range(3):
        try: r=u.urlopen(u.Request(url,headers=UA),timeout=30).read(); return r if b else json.loads(r)
        except Exception as e: time.sleep(2+3*k)
def find(q,n=20):
    name,st,*pg=q.split(':'); f=f's/{q.replace(" ","_").replace(":","-")}.json'
    if os.path.exists(f): return json.load(open(f))
    a=dict(taxon_name=name,photo_license='cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa',per_page=n*2,order_by='votes',page=pg[0] if pg else 1)
    if st in V: a.update(term_id=1,term_value_id=V[st])
    if st=='molt': a.update(term_id=22,term_value_id=28)
    if st.startswith('~'): a['q']=st[1:]
    if st not in('any',): a['quality_grade']='research,needs_id'
    j=get('https://api.inaturalist.org/v1/observations?'+P.urlencode(a)); out=[]
    for o in (j or {}).get('results',[]):
        for p in o['photos'][:1]:
            if p.get('license_code'): out.append(dict(id=p['id'],url=p['url'].replace('square','{}'),lic=p['license_code'],by=p['attribution'],obs=o['uri'],taxon=o['taxon']['name'],q=q))
    out=out[:n]; json.dump(out,open(f,'w')); return out
def img(p):
    f=f's/{p["id"]}.jpg'
    if not os.path.exists(f): open(f,'wb').write(get(p['url'].format('small'),True) or b'')
    return cv2.imread(f)
def sheet(name,qs):
    R=[]; S=190
    for q in qs:
        l=find(q); I=list(T(8).map(img,l)); c=[]
        for k in range(20):
            t=np.full((S,S,3),255,np.uint8)
            if k<len(l) and I[k] is not None: i=I[k]; z=min(S/i.shape[0],S/i.shape[1]); i=cv2.resize(i,None,fx=z,fy=z,interpolation=cv2.INTER_AREA); t[:i.shape[0],:i.shape[1]]=i; cv2.putText(t,str(k),(3,16),0,.55,(255,255,255),4,cv2.LINE_AA); cv2.putText(t,str(k),(3,16),0,.55,(0,0,220),1,cv2.LINE_AA)
            c.append(t)
        h=np.full((20,S*10,3),235,np.uint8); cv2.putText(h,q+f'  ({len(l)})',(4,15),0,.5,(0,0,0),1,cv2.LINE_AA); R+=[h,np.hstack(c[:10]),np.hstack(c[10:])]
    cv2.imwrite(name,np.vstack(R)); print(name,[len(find(q)) for q in qs])
if __name__=='__main__': sheet(sys.argv[1],sys.argv[2:])
