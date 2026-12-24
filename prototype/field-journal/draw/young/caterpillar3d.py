"""The caterpillars that have a 3D body, as flat drawings (from shots.cjs in folder SHOTS): python caterpillar3d.py SHOTS"""
import cv2,json,sys,numpy as np
from PIL import Image
O='/home/user/hatch/prototype/field-journal/young/'; j=json.load(open(O+'young.json')); c=json.load(open(O+'credits.json')); P=lambda who,lic,n,of:dict(who=who,lic=lic,link=f'https://www.inaturalist.org/observations/{n}',of=of)
for name,i,photos in (('monarch-caterpillar',0,[P('Christine Young','CC BY',68558388,'Danaus plexippus')]),('black-swallowtail-caterpillar',6,[P('Ansel Oommen','CC BY-NC',7966260,'Papilio polyxenes'),P('cassi saari','CC BY-NC',14400380,'Papilio polyxenes')]),('woolly-bear-caterpillar',16,[P('Patrick Coin','CC BY-NC',188811075,'Pyrrharctia isabella')])):
    if len(sys.argv)>2 and name not in sys.argv[2:]: continue
    R=lambda n:(lambda a: cv2.resize(np.dstack([a[...,2::-1]*(a[...,3:]/255),a[...,3]]),(1000,1000),interpolation=cv2.INTER_AREA))(cv2.imread(f'{sys.argv[1]}/{name}-{n}-body.png',-1).astype(np.float32)); ink,pen=R('ink'),R('pen'); a=ink[...,3]>8; ys=np.nonzero(a.any(1))[0]; xs=np.nonzero(a.any(0))[0]; x0,y0,x1,y1=xs[0]-2,ys[0]-2,xs[-1]+3,ys[-1]+3
    al=np.clip((pen[...,3]/255*241-pen[...,:3]@np.array([.3,.59,.11],np.float32))/174*255,0,255); k=ink[y0:y1,x0:x1]; h,w=k.shape[:2]; im=np.zeros((2*h,w,4),np.float32); im[:h]=np.dstack([k[...,:3]/np.maximum(k[...,3:]/255,1/255),k[...,3]]); im[h:,:,:3]=al[y0:y1,x0:x1,None]; im[h:,:,3]=255
    Image.fromarray(im.clip(0,255).round().astype(np.uint8)).save(f'{O}{i}-young2.webp',quality=82,method=5); j[f'{i}-young2']=[h,[round(float(v),4) for v in((x0-500)/400,(500-y1)/400,w/400,h/400)]]; c[f'{i}-young2']=dict(photos=photos); print(name,j[f'{i}-young2'])
json.dump(j,open(O+'young.json','w'),separators=(',',':')); json.dump(c,open(O+'credits.json','w'),separators=(',',':'),ensure_ascii=False)
