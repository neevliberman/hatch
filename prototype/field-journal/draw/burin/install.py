"""python install.py pages: puts the finished pictures into the app's young/ folder with their boxes (young.json) and whose photos they are from (credits.json)."""
import sys,os,json,shutil,glob
sys.path[:0]=['/tmp/burin','/tmp/ink','/tmp/young']; F=os.path.abspath(sys.argv[1]); O='/home/user/hatch/prototype/field-journal/young/'
import pages as G; os.chdir('/tmp/young'); import picks,q as Q; C=G.Q
LIC={'cc0':'CC0','cc-by':'CC BY','cc-by-nc':'CC BY-NC','cc-by-sa':'CC BY-SA','cc-by-nc-sa':'CC BY-NC-SA'}; LAT=json.load(open('lat.json')); cr=json.load(open(O+'credits.json')); box=json.load(open(O+'young.json'))
def src(k,i):
    k=int(k) if str(k).isdigit() else k; s,n,_=picks.P[k]; p=Q.find(s)[n]; return dict(who=p['by'],lic=LIC[(p.get('lic') or '').lower()],link=p['obs'],of=p['taxon'],**({} if p['taxon'].split()[:2]==LAT[i][1].split()[:2] else {'kin':1}))
# the leaves, bark, wood and soil of the settings, by the part of the picture they are in
def mat(f,j): p=json.load(open(f'/tmp/mat/{f}.json'))[j]; b=p['by']; return dict(who=b,lic='CC0' if 'no rights' in b else 'CC BY-NC' if 'BY-NC' in b else 'CC BY',link=f"https://www.inaturalist.org/observations/{p['obs']}")
big=lambda s,n:(lambda p:dict(who=p['by'],lic=LIC[p['lic'].lower()],link=p['obs']))(Q.find(s)[n])
M=dict(leaf=[mat('cherry',41)],milk=[mat('milk',5)],bark=[mat('bark',54)],litter=[mat('bark',j) for j in(53,31,0,62)],soil=[big('Popillia japonica:larva',13),big('Popillia japonica:larva',11)],wood=[big('Cerambycidae:larva',4)])
for f in sorted(glob.glob(F+'/*.webp')):
    key=os.path.basename(f)[:-5]; i,st=key.split('-'); g=G.GLASS.get(key); c=dict(photos=[]); old=cr.get(key,{})
    if key=='3-egg': g='al-egg'
    if key=='1-colony': c=dict(photos=[src('bb-nest',i)],own=1)
    elif g: c['photos']=[src(g,i)]
    else:
        q,a=C.place(key); ks=[]
        if key=='164-egg': c['words']=1; q=dict(p='soil')
        for e in a:
            if e[0]=='EMERGE': c['adult']=1; ks+=[e[2]] if e[2] else []
            elif e[0]=='own39' or (str(e[0]).isdigit() and int(e[0]) in C.ADULT): c['own']=1
            else: ks.append(e[0])
        c['photos']=[src(k,i) for k in dict.fromkeys(ks)]
        if key=='0-pupa': c['photos']=[dict(who='no rights reserved',lic='CC0',link='https://www.inaturalist.org/observations/15459148',of='Danaus plexippus')]; q=dict(p='')
        if key in('201-cocoon','201-winter'): c['photos']=[dict(who='(c) Guy Lemelin, some rights reserved (CC BY-NC)',lic='CC BY-NC',link='https://www.inaturalist.org/observations/146563613',of='Hyalophora cecropia')]; q=dict(p='')
        if q.get('eggs') or q.get('pod'): c['words']=1
        k=q['p'].strip('*').split('+')[0].replace('0',''); s={'soil':['soil'],'bark':['bark'],'wood':['wood','bark'],'litter':['litter'],'pond':['soil'],'hang':['leaf'],'cherry':['leaf']}.get(k,[])+['milk' if l.get('kind')=='milkweed' else 'leaf' for l in q.get('blades',[])]
        if s: c['set']=[p for n in dict.fromkeys(s) for p in M[n]]
        if q.get('p') or s: c['place']=1
    cr[key]=c; shutil.copy(f,O); box[key]=json.load(open(f[:-5]+'.json'))
json.dump(box,open(O+'young.json','w'),separators=(',',':')); json.dump(cr,open(O+'credits.json','w'),separators=(',',':'),ensure_ascii=False); print(len(box),len(cr),[k for k,c in cr.items() if not(c['photos'] or c.get('own') or c.get('words') or c.get('adult'))])
