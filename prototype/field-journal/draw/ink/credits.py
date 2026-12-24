"""python credits.py out young: the finished pictures into the app's young/ folder, with young.json (their boxes) and credits.json (whose photo each animal is cut from)."""
import os,sys; F,O=map(os.path.abspath,sys.argv[1:]); import json,shutil
import compose as C, picks, q as Q
from scenes import S
LIC={'cc-by-sa':'CC BY-SA','cc-by-nc-sa':'CC BY-NC-SA','cc0':'CC0','cc-by':'CC BY','cc-by-nc':'CC BY-NC'}; LAT=json.load(open('lat.json')); old=json.load(open(O+'/credits.json')); box=json.load(open(O+'/young.json')); cr={}; no=[]
def src(k,i):
    s,n,o=picks.P[k]; p=Q.find(s)[n]; l=(p.get('lic') or '').lower(); assert l in LIC,(k,l)
    return dict(who=p['by'],lic=LIC[l],link=p['obs'],of=p['taxon'],**({} if p['taxon'].split()[:2]==LAT[i][1].split()[:2] else {'kin':1}))
for key in S:
    i,st=key.split('-')
    if key in('0-young2','6-young2','16-young2'): cr[key]=old[key]; continue
    if not os.path.exists(f'{F}/{key}.webp'): no.append(key); continue
    q,a=C.place(key); c=dict(photos=[],place=1); ks=[]
    for e in a:
        if e[0]=='EMERGE': c['adult']=1; ks+=[e[2]] if e[2] else []
        elif e[0]=='own39' or str(e[0]).isdigit(): c['own']=1
        else: ks.append(e[0])
    for k in dict.fromkeys(map(str,ks)): c['photos'].append(src(k,i))
    if q.get('stage') or q.get('eggs') or q.get('pod'): c['words']=1
    if not c['photos'] and not c.get('own') and not c.get('words') and not c.get('adult'): no.append((key,'nothing'))
    cr[key]=c; shutil.copy(f'{F}/{key}.webp',O); box[key]=json.load(open(f'{F}/{key}.json'))
json.dump(box,open(O+'/young.json','w'),separators=(',',':')); json.dump(cr,open(O+'/credits.json','w'),separators=(',',':'),ensure_ascii=False); print(len(box),len(cr),no)
from collections import Counter; print(Counter(tuple(sorted(k for k in c if k!='photos'))+(len(c['photos']),) for c in cr.values()))
