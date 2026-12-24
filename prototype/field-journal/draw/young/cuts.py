import sys,os,cv2,numpy as np,json
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import cut; from q import find,get; from picks import P
from scipy import ndimage as nd
def big(p):
    f=f'big/{p["id"]}.jpg'
    if not os.path.exists(f):
        b=get(p['url'].format('original'),True)
        open(f,'wb').write(b)
        im=cv2.imread(f); k=1800/max(im.shape[:2])
        if k<1: cv2.imwrite(f,cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA),[1,92])
    return cv2.imread(f)
def bbox(a,t=.5):
    l,n=nd.label(a>t); 
    if not n: return None
    s=nd.sum(a>t,l,range(1,n+1)); keep=np.isin(l,1+np.flatnonzero(s>.12*s.max())); y,x=np.nonzero(keep); return x.min(),y.min(),x.max()+1,y.max()+1,keep
def make(k):
    q,n,o=P[k]; p=find(q)[n]; im=big(p); H,W=im.shape[:2]
    if 'at' in o: a,b,c,d=o['at']; im=im[int(b*H):int(d*H),int(a*W):int(c*W)]; H,W=im.shape[:2]
    bb=bbox(cut.matte(im)); x0,y0,x1,y1=bb[:4] if bb else (0,0,W,H)
    if o.get('lens'):
        r=max(x1-x0,y1-y0)*o.get('z',.78); r=min(r,min(H,W)/2); cx=np.clip((x0+x1)/2,r,W-r); cy=np.clip((y0+y1)/2,r,H-r); c=im[int(cy-r):int(cy+r),int(cx-r):int(cx+r)]; c=cv2.resize(c,(900,900),interpolation=cv2.INTER_CUBIC if r<450 else cv2.INTER_AREA); m=np.zeros((900,900),np.float32); cv2.circle(m,(450,450),446,1,-1,cv2.LINE_AA)
    else:
        g=int(.12*max(x1-x0,y1-y0)); c=im[max(0,y0-g):y1+g,max(0,x0-g):x1+g]; m=cut.matte(c); b=bbox(m)
        if b: m=m*nd.binary_dilation(b[4],iterations=3); c=c[max(0,b[1]-6):b[3]+6,max(0,b[0]-6):b[2]+6]; m=m[max(0,b[1]-6):b[3]+6,max(0,b[0]-6):b[2]+6]
        z=900/max(m.shape); c=cv2.resize(c,None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC if z>1 else cv2.INTER_AREA); m=cv2.resize(m,None,fx=z,fy=z,interpolation=cv2.INTER_LINEAR)
    if 'oval' in o: cx,cy,a,b=o['oval']; h,w=m.shape; y,x=np.mgrid[0:h,0:w]; m=m*np.clip((1-np.hypot((x/w-cx)/a,(y/h-cy)/b))*30,0,1)
    np.savez_compressed(f'cut/{k}.npz',c=c,m=(m*255).astype(np.uint8)); return c,m
if __name__=='__main__':
    ks=[k for k in P if not os.path.exists(f'cut/{k}.npz')]; a,b=map(int,sys.argv[1:3])
    if len(sys.argv)>3: ks=[int(k) if k.isdigit() else k for k in sys.argv[3:]]
    for k in ks[a::b]:
        try: make(k)
        except Exception as e: print(k,repr(e)[:150],flush=True)
