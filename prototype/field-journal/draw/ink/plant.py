"""python plant.py layers out: the prairie dock of a search plan: layers from plant.js, animals engraved, sizes in plan.json as before."""
import sys,os,json; L,out=map(os.path.abspath,sys.argv[1:]); PJ='/home/user/hatch/prototype/field-journal/plan/plan.json'; import sprites as P,numpy as np,cv2
from PIL import Image
o=json.load(open('/tmp/ink/plan0.json')); X0,Y0,X1,Y1=o['box']; os.makedirs(out,exist_ok=True)
rd=lambda n: np.asarray(Image.open(f'{L}/{n}.png').convert('RGBA')); sv=lambda a,n,q=78: Image.fromarray(a).save(f'{out}/{n}.webp',quality=q,method=5,alpha_quality=85)
for n in o['layer']:
    a=rd(n); k=a.shape[1]/(X1-X0); y,x=np.nonzero(a[...,3]>4); x0,x1,y0,y1=x.min(),x.max()+1,y.min(),y.max()+1; o['layer'][n]=[round(float(v),4) for v in (X0+x0/k,Y1-y0/k,(x1-x0)/k,(y1-y0)/k)]; sv(a[y0:y1,x0:x1],n)
for n in('flower','lens','crumbs'): a=rd(n); y,x=np.nonzero(a[...,3]>4); a=a[y.min():y.max()+1,x.min():x.max()+1]; o['size'][n]=[round(a.shape[1]/600,4),round(a.shape[0]/600,4)]; sv(a,n)
def cutc(n):
    z=np.load(f'/tmp/sp/cut/{n}.npz'); c,m=z['c'][:,:,::-1].astype(np.float32),z['m'].astype(np.float32)/(255 if z['m'].max()>1 else 1)
    if n=='cat2': h,w=m.shape; m=m.copy(); cv2.fillPoly(m,[(np.array([(.40,.44),(.62,.26),(.72,.08),(.85,-.05),(1.05,-.05),(1.05,.05),(.93,.05),(.82,.16),(.70,.40),(.55,.53),(.45,.55)])*(w,h)).astype(np.int32)],0)
    return c,m
for n,src,size,ang,kw in(('dead','dead',.62,0,dict(relief=.6,sat=1.25,grade=(1.1,.98,.8))),('young','cat2',.42,-88,{}),('grub','grub',.44,-92,dict(tones=(30,92))),('pupa','pupa',.34,-70,dict(lift=1.6)),('moth','moth',.50,8,dict(relief=.6,lift=1.5))):
    P._c['x']=cutc(src); P.N=1040; i,_=P.photo('x',.5,.5,.86,ang,**kw); y,x=np.nonzero(i[...,3]>8); i=i[y.min():y.max()+1,x.min():x.max()+1]; k=size*600/(.86*1040); v=cv2.resize(np.dstack([i[...,:3]*(i[...,3:]/255),i[...,3]]),None,fx=k,fy=k,interpolation=cv2.INTER_AREA); v=np.dstack([v[...,:3]/np.maximum(v[...,3:]/255,1/255),v[...,3]]).clip(0,255).astype(np.uint8); o['size'][n]=[round(v.shape[1]/600,4),round(v.shape[0]/600,4)]; sv(v,n)
json.dump(o,open(out+'/plan.json','w'),separators=(',',':'))
