import cv2,json,numpy as np
from PIL import Image
S='/tmp/sjc/monarch-caterpillar-'; O='/home/user/hatch/prototype/field-journal/young/'
R=lambda n:(lambda a: cv2.resize(np.dstack([a[...,2::-1]*(a[...,3:]/255),a[...,3]]),(1000,1000),interpolation=cv2.INTER_AREA))(cv2.imread(S+n+'-body.png',-1).astype(np.float32)); ink,pen=R('ink'),R('pen'); a=ink[...,3]>8; ys=np.nonzero(a.any(1))[0]; xs=np.nonzero(a.any(0))[0]; x0,y0,x1,y1=xs[0]-2,ys[0]-2,xs[-1]+3,ys[-1]+3
al=np.clip((pen[...,3]/255*241-pen[...,:3]@np.array([.3,.59,.11],np.float32))/174*255,0,255); i=ink[y0:y1,x0:x1]; h,w=i.shape[:2]; im=np.zeros((2*h,w,4),np.float32); im[:h]=np.dstack([i[...,:3]/np.maximum(i[...,3:]/255,1/255),i[...,3]]); im[h:,:,:3]=al[y0:y1,x0:x1,None]; im[h:,:,3]=255
Image.fromarray(im.clip(0,255).round().astype(np.uint8)).save(O+'0-young2.webp',quality=82,method=5)
j=json.load(open(O+'young.json')); j['0-young2']=[h,[round(float(v),4) for v in((x0-500)/400,(500-y1)/400,w/400,h/400)]]; json.dump(j,open(O+'young.json','w'),separators=(',',':')); print(j['0-young2'])
c=json.load(open(O+'credits.json')); c['0-young2']=dict(photos=[dict(who='Christine Young',lic='CC BY',link='https://www.inaturalist.org/observations/68558388',of='Danaus plexippus')]); json.dump(c,open(O+'credits.json','w'),separators=(',',':'),ensure_ascii=False)
