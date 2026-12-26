"""python mend_install.py /tmp/mend [key...]: puts the pictures of mend.py into the app: young/, beds/, the small sheet of the winter scene, and who took the photos."""
import sys,os,json,glob,shutil
from PIL import Image
O=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'))+'/'; F=sys.argv[1]; Y=O+'young/'; B=O+'beds/'
cr=json.load(open(Y+'credits.json')); box=json.load(open(Y+'young.json')); bj=json.load(open(B+'beds.json'))
def shot(who,lic,obs,of,kin=0):
    right='no rights reserved (CC0)' if lic=='CC0' else f'some rights reserved ({lic})'
    return dict(who=f'(c) {who}, {right}',lic=lic,link=f'https://www.inaturalist.org/observations/{obs}',of=of,**({'kin':1} if kin else {}))
N='CC BY-NC'
SHOT={'0-emerging':('no name given','CC0',134744838,'Danaus plexippus'),'6-emerging':('Steven J. Røste','CC BY',380038261,'Papilio polyxenes'),'4-emerging':('Ilana Rubin',N,316163907,'Papilio glaucus'),
 '82-emerging':('Z','CC BY',377971663,'Nymphalis antiopa'),'36-emerging':('Paul Pratt',N,30903710,'Limenitis archippus'),'13-emerging':('Helen Macky',N,192858889,'Pieris rapae'),'201-emerging':('travelforwildlife',N,26689270,'Hyalophora cecropia'),
 '60-emerging':('Gary L. Spicer',N,205154937,'Actias luna'),'9-emerging':('Scott King',N,6296905,'Plathemis lydia'),'3-emerging':('Jerry Finlayson',N,287724351,'Harmonia axyridis'),'201-young1':('ehilley',N,292642162,'Hyalophora cecropia'),
 '134-winter':('Paweł Pieluszyński',N,325380252,'Sphecius speciosus'),'162-winter':('Paweł Pieluszyński',N,325380252,'Sphecius speciosus',1),'116-winter':('berrecacascuda',N,369294054,'Sphecidae',1),'107-winter':('ebo2112',N,72026442,'Megachilidae',1),
 '67-winter':('Micah Shively',N,246723599,'Plathemis lydia',1),'30-winter':('Makynzie Cler',N,318494100,'Perithemis tenera'),'79-winter':('larvalfishguy',N,202012386,'Celithemis fasciata',1),'122-winter':('maitran4',N,316764779,'Celithemis',1),
 '33-winter':('Luna (Lou) Malloy',N,261777791,'Asterocampa celtis'),'135-winter':('Tyler Fishman',N,417802429,'Cercyonis pegala'),'201-young3':('Sean Fraser',N,389436782,'Hyalophora cecropia'),'118-winter':('jamie bee','CC BY',146415919,'Malacosoma americana')}
SET={'bark':cr['111-winter']['set'],'leaf':cr['82-emerging']['set'],'soil':cr['1-winter']['set'],'litter':cr['60-winter']['set'],'milk':cr.get('0-young1',{}).get('set',[])}
IN={'0-emerging':'milk','36-emerging':'leaf','82-emerging':'leaf','3-emerging':'leaf','201-young1':'leaf','4-emerging':'bark','240-winter':'bark','240-egg':'bark','29-winter':'litter','33-winter':'litter',**{f'{i}-winter':'soil' for i in(134,162,116,107,30,79,122,67)}}
keys=sys.argv[2:] or [os.path.basename(f)[:-5] for f in sorted(glob.glob(F+'/*.webp'))]
A=Image.open(B+'beds.webp').convert('RGBA'); P=Image.open(B+'beds-pen.webp').convert('L')
for k in keys:
    shutil.copy(f'{F}/{k}.webp',Y); box[k]=json.load(open(f'{F}/{k}.json')); s=SHOT.get(k)
    if k not in('4-pupa','4-winter'): cr[k]={'photos':[shot(*s)] if s else [],**({} if s else {'words':1}),**({'set':SET[IN[k]]} if SET.get(IN.get(k)) else {}),'place':1}
    if not k.endswith('winter'): continue
    i=k.split('-')[0]; f=f'{F}/beds/{i}-bed.webp'; shutil.copy(f,B); im=Image.open(f).convert('RGBA'); H,b=json.load(open(f[:-5]+'.json')); W=im.width; assert im.height==2*H,(k,im.size,H)
    o=bj['of'][i]; x,y=o[1]//224*224+4,o[2]//224*224+4; q=216/max(W,H); w,h=max(2,round(W*q/2)*2),max(2,round(H*q/2)*2)
    A.paste((0,0,0,0),(x-3,y-3,x+219,y+219)); A.paste(im.crop((0,0,W,H)).convert('RGBa').resize((w,h),Image.LANCZOS).convert('RGBA'),(x,y))
    P.paste(0,(x//2-1,y//2-1,x//2+109,y//2+109)); P.paste(im.crop((0,H,W,2*H)).convert('L').resize((w//2,h//2),Image.LANCZOS),(x//2,y//2)); print(k,o[5:10],b,H); bj['of'][i]=[o[0],x,y,w,h,*b,H,*o[10:]]
A.save(B+'beds.webp',quality=80,method=6,alpha_quality=85); P.convert('RGB').save(B+'beds-pen.webp',quality=64,method=6)
json.dump(box,open(Y+'young.json','w'),separators=(',',':')); json.dump(cr,open(Y+'credits.json','w'),separators=(',',':'),ensure_ascii=False); json.dump(bj,open(B+'beds.json','w'),separators=(',',':'))
