"""Every drawing, packed for the page: one WebP each (ink above, pencil as grey on black below; body left, right wing beside it) and draw.json (boxes in the units of insects.js, credits)."""
import sys,json,glob,cv2,numpy as np
from PIL import Image
from build import draw,PK,S
import engrave as E
PX=400
F={x['latin'].replace(' ','_'):x for x in json.load(open('flat.json'))}; OLD=json.load(open('old.json'))
def one(n,out):
    x=F[n]; o=OLD[str(x['i'])]; r=draw(n); parts=[(r['ink'],r['pen'],r['cx'])]
    if 'wing' in r: parts.append((r['wing'][0],r['wing'][1],r['cx']))
    ext=[]
    for ink,pen,cx in parts:
        a=np.maximum(ink[...,3],pen[...,3])>10; ys=np.nonzero(a.sum(1)>1)[0]; xs=np.nonzero(a.sum(0)>1)[0]; ext.append((xs[0]-2,ys[0]-2,xs[-1]+3,ys[-1]+3))
    top=min(e[1] for e in ext); bot=max(e[3] for e in ext); wide=max(max(abs(e[0]-r['cx']),abs(e[2]-r['cx'])) for e in ext); b,w=o['body'],o['wing'] or o['body']; X=max(b[2],-b[0],w[2],-w[0]); Y=max(b[3],w[3])-min(b[1],w[1]); my=(max(b[3],w[3])+min(b[1],w[1]))/2
    if x['k'] in('hopper','mantis'): X,Y,my=.95,1.62,0
    if x['k']=='cicada': X,Y,my=.8,1.5,0
    k=min(X/wide,Y*1.04/(bot-top)); mid=(top+bot)/2; cells=[]
    for (ink,pen,cx),(x0,y0,x1,y1) in zip(parts,ext):
        H,W=ink.shape[:2]; x0,y0,x1,y1=[int(v) for v in(max(0,x0),max(0,y0),min(W,x1),min(H,y1))]; z=k*PX; tw,th=max(2,round((x1-x0)*z)),max(2,round((y1-y0)*z)); q=lambda a: cv2.resize(np.dstack([a[...,:3]*(a[...,3:]/255),a[...,3]])[y0:y1,x0:x1].astype(np.float32),(tw,th),interpolation=cv2.INTER_AREA)
        cells.append((q(ink),q(pen)[...,3],[round(float(v),4) for v in((x0-cx)*k,(mid-y1)*k+my,(x1-x0)*k,(y1-y0)*k)]))
    g=4; H=max(c[0].shape[0] for c in cells)+g; W=sum(c[0].shape[1]+g for c in cells); im=np.zeros((2*H,W,4),np.float32); im[H:,:,3]=255; at=[]; q=0
    for ink,pen,box in cells: h,w_=ink.shape[:2]; im[:h,q:q+w_]=np.dstack([ink[...,:3]/np.maximum(ink[...,3:]/255,1/255),ink[...,3]]); im[H:H+h,q:q+w_,:3]=pen[...,None]; at.append([q,0,w_,h]+box); q+=w_+g
    Image.fromarray(im.clip(0,255).round().astype(np.uint8)).save(f'{out}/{x["i"]}.webp',quality=80,method=6,alpha_quality=80)
    c={}
    if n in PK and 'paint' not in S[n]:
        for j in glob.glob(f'raw/{n}_{PK[n][0]}*.json'): c=json.load(open(j))
    json.dump(dict(i=x['i'],n=n,h=H,at=at,src=c),open(f'{out}/{x["i"]}.part.json','w'))
if __name__=='__main__':
    for n in sys.argv[2:]:
        try: one(n,sys.argv[1])
        except Exception as e: print(n,'FAIL',repr(e)[:200],flush=True)
