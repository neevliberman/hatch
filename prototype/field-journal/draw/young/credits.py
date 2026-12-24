"""python credits.py fin out: packs boxes + who photographed what into young.json and youngcredits.json; copies the pictures."""
import sys,json,os,shutil,importlib
from scenes import S
import picks,q as Q
fin,out=sys.argv[1:]; os.makedirs(out,exist_ok=True); of={}; cr={}; bad=[]
LIC={'cc-by-sa':'CC BY-SA','cc-by-nc-sa':'CC BY-NC-SA','cc0':'CC0','cc-by':'CC BY','cc-by-nc':'CC BY-NC'}
LAT=json.load(open('lat.json'))
def src(k,i):
    s,n,o=picks.P[k]; p=Q.find(s)[n]; l=(p.get('lic') or '').lower(); 
    if l not in LIC: bad.append((k,l))
    return dict(who=p['by'],lic=LIC.get(l,l),link=p['obs'],of=p['taxon'],**({} if p['taxon'].split()[:2]==LAT[i][1].split()[:2] else {'kin':1}))
for key,(p,A) in S.items():
    if not os.path.exists(f'{fin}/{key}.json'): print('no',key); continue
    of[key]=json.load(open(f'{fin}/{key}.json')); i,st=key.split('-'); ks=[a[2] if a[0]=='EMERGE' else a[0] for a in A]; ks=[k for k in dict.fromkeys(ks) if k and k not in('cherry','milkweed')]
    c=dict(photos=[src(k,i) for k in ks])
    if any(a[0]=='EMERGE' for a in A): c['adult']=1
    if p in('eggs','pod'): c['words']=1
    if p not in('','window','eggs'): c['place']=1
    if any(a[0] in('cherry','milkweed') for a in A): c['place']=1
    cr[key]=c; shutil.copy(f'{fin}/{key}.webp',out)
json.dump(of,open(out+'/young.json','w'),separators=(',',':')); json.dump(cr,open(out+'/credits.json','w'),separators=(',',':'),ensure_ascii=False); print(len(of),bad)
from collections import Counter
for k,c in cr.items():
    for p in c['photos']:
        print(k,'|',p['of'],'|',p.get('kin',''))
