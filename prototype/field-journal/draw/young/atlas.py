"""python atlas.py beds section out: every bed small, on one sheet for the scene (beds.webp ink, beds-pen.webp pencil), and beds.json: the scene's box,
its places to sleep, and for each insect its kind of place, its cell on the sheet, its box and the file of the full picture."""
import sys,os,json,re,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from scenes import S
beds,sec,out=sys.argv[1:]; C=224; N=12; at={}; w=json.load(open(sec+'/section.json')); src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../winter.js')).read(); sp=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../species.js')).read()
name={int(i):n for i,n in re.findall(r"\{ i: (\d+), name: '([^']*)'",sp)}; where={n:x for n,x in re.findall(r"'([^']*)': \{ as: .*?where: '([^']*)'",src)}
OWN={2:'bark',3:'bark',59:'bark',616:'bark',104:'twig',86:'leafmead',189:'soil'}
def kind(i,p):
    q=p.split('+')[0].strip('*')
    if i in OWN: return OWN[i]
    if q=='litter': return 'leafmead' if re.search('grass|clover|aster|sunflower|violet|milkweed|field|pea|low plants|base of a plant|chickweed',where[name[i]]) else 'leafwood'
    return {'':'twig','snowcap':'twig','pod':'soil','eggs':'soil'}.get(q,q)
ks=sorted(int(k.split('-')[0]) for k in S if k.endswith('-winter')); I=Image.new('RGBA',(C*N,C*N)); P=Image.new('L',(C*N//2,C*N//2))
for k,i in enumerate(ks):
    H,box=json.load(open(f'{beds}/{i}-bed.json')); im=Image.open(f'{beds}/{i}-bed.webp').convert('RGBA'); a=im.crop((0,0,im.width,H)); p=im.crop((0,H,im.width,2*H)).convert('L'); z=min(1,(C-8)/max(a.size)); n=(round(a.width*z/2)*2,round(a.height*z/2)*2); x,y=k%N*C+4,k//N*C+4
    I.paste(a.convert('RGBa').resize(n,Image.LANCZOS).convert('RGBA'),(x,y)); P.paste(p.resize((n[0]//2,n[1]//2),Image.LANCZOS),(x//2,y//2)); at[i]=[kind(i,S[f'{i}-winter'][0]),x,y,*n,*box,H]
    if at[i][0]=='stem': v=np.asarray(a)[-max(4,H//30):,:,3].astype(float).sum(0); at[i].append(round(float((v*np.arange(len(v))).sum()/v.sum()/len(v)),3))   # where its own stem is cut, to stand on the one in the scene
I.save(out+'/beds.webp',quality=76,method=6,alpha_quality=80); P.convert('RGB').save(out+'/beds-pen.webp',quality=60,method=6); w['sheet']=C*N; w['of']=at; json.dump(w,open(out+'/beds.json','w'),separators=(',',':'))
from collections import Counter; print(Counter(v[0] for v in at.values()),Counter(s[0] for s in w['slots']))
