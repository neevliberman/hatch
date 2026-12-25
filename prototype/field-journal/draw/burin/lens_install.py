"""python lens_install.py /tmp/lens: puts the round close-ups of lens.py into the app: young/, beds/ and the small sheet of the winter scene; and says in credits.json that they are drawn after a photo, not traced."""
import sys,os,json,glob,shutil
from PIL import Image
O='/home/user/hatch/prototype/field-journal/'; F=sys.argv[1]; Y=O+'young/'; B=O+'beds/'; cr=json.load(open(Y+'credits.json')); box=json.load(open(Y+'young.json')); bj=json.load(open(B+'beds.json'))
BARK=[p for c in cr.values() for p in c.get('set',[])]; SET={k:cr[k]['set'] for k in cr if cr[k].get('set')}
bark=next(cr[k]['set'] for k in('102-winter','111-winter','45-winter',*cr) if k in cr and cr[k].get('set') and any('skrentny' in p['who'].lower() for p in cr[k]['set']))
for f in sorted(glob.glob(F+'/*.webp')):
    k=os.path.basename(f)[:-5]
    if k=='104-egg' or k not in cr: print('skip',k); continue
    shutil.copy(f,Y); box[k]=json.load(open(f[:-5]+'.json')); c=cr[k]; i=k.split('-')[0]
    if k in('3-winter','59-winter','86-winter','189-winter','2-winter'): c=dict(photos=[],own=1)
    elif not k.endswith('young1') or i=='1': c['hand']=1
    if k in('3-winter','59-winter','616-winter','104-winter'): c['set']=bark; c['place']=1
    cr[k]=c
A=Image.open(B+'beds.webp').convert('RGBA'); P=Image.open(B+'beds-pen.webp').convert('L')
for f in glob.glob(F+'/beds/*.webp'):
    n=os.path.basename(f); i=n.split('-')[0]; shutil.copy(f,B); im=Image.open(f).convert('RGBA'); H=im.height//2; _,x,y,w,h=bj['of'][i][:5]; a=im.crop((0,0,im.width,H)).convert('RGBa').resize((w,h),Image.LANCZOS).convert('RGBA'); A.paste(a,(x,y)); P.paste(im.crop((0,H,im.width,2*H)).convert('L').resize((w//2,h//2),Image.LANCZOS),(x//2,y//2)); print(i,bj['of'][i][5:9],json.load(open(f[:-5]+'.json'))[1])
A.save(B+'beds.webp',quality=80,method=6,alpha_quality=85); P.convert('RGB').save(B+'beds-pen.webp',quality=64,method=6)
json.dump(box,open(Y+'young.json','w'),separators=(',',':')); json.dump(cr,open(Y+'credits.json','w'),separators=(',',':'),ensure_ascii=False)
