"""Exo's flat pictures (shots.cjs) into the same files export.py writes."""
import sys,json,glob,os,cv2,numpy as np
from PIL import Image
src,out=sys.argv[1:3]
for f in sorted(glob.glob(f'{src}/*.json')):
    k=json.load(open(f)); i=k['atlas']; 
    if os.path.exists(f'{out}/{i}.part.json') and os.path.getmtime(f'{out}/{i}.part.json')>os.path.getmtime(f): continue
    R=lambda n:(lambda a: np.dstack([a[...,2::-1]*(a[...,3:]/255),a[...,3]]))(cv2.imread(f'{src}/{i}-{n}.png',-1).astype(np.float32)); half=lambda a: cv2.resize(a,(1000,1000),interpolation=cv2.INTER_AREA); cells=[]
    for part in('body','wing'):
        if not os.path.exists(f'{src}/{i}-ink-{part}.png'): continue      # a jumper or crawler is one piece
        ink,pen=half(R('ink-'+part)),half(R('pen-'+part))
        if ink[...,3].max()<20: continue
        if part=='wing': ink[:,:500]=0; pen[:,:500]=0
        a=ink[...,3]>8; ys=np.nonzero(a.sum(1)>1)[0]; xs=np.nonzero(a.sum(0)>1)[0]; x0,y0,x1,y1=max(0,xs[0]-2),max(0,ys[0]-2),min(1000,xs[-1]+3),min(1000,ys[-1]+3)
        lum=pen[...,:3]@np.array([.3,.59,.11],np.float32); al=np.clip((pen[...,3]/255*241-lum)/(241-67)*255,0,255)     # what is darker than the paper is lead
        cells.append((ink[y0:y1,x0:x1],al[y0:y1,x0:x1],[round(v,4) for v in((x0-500)/400,(500-y1)/400-k['low'],(x1-x0)/400,(y1-y0)/400)]))
    g=4; H=max(c[0].shape[0] for c in cells)+g; W=sum(c[0].shape[1]+g for c in cells); im=np.zeros((2*H,W,4),np.float32); im[H:,:,3]=255; at=[]; q=0
    for ink,pen,box in cells: h,w=pen.shape; im[:h,q:q+w]=np.dstack([ink[...,:3]/np.maximum(ink[...,3:]/255,1/255),ink[...,3]]); im[H:H+h,q:q+w,:3]=pen[...,None]; at.append([int(q),0,int(w),int(h)]+box); q+=w+g
    Image.fromarray(im.clip(0,255).round().astype(np.uint8)).save(f'{out}/{i}.webp',quality=80,method=4,alpha_quality=80); json.dump(dict(i=i,n=k['latin'].replace(' ','_'),h=int(H),at=at,src={},exo=1),open(f'{out}/{i}.part.json','w')); print(i,k['name'],os.path.getsize(f'{out}/{i}.webp')//1000)
