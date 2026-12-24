"""python beds.py out part of [atlas number...]: each winter bed cut free of its slab, to sit in the winter scene (section.py draws the
scene itself). A room keeps its own dark hollow and a soft rim of soil, bark or wood; what lies in the open keeps only its shadow."""
import sys,os,cv2,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import places,young
from places import N,R,poly,over,blank
from scenes import S
OPEN=('litter','pond','','snowcap','twig','twig*'); rooms=[]
_h=places.hollow
def hollow(pic,m,*a): rooms.append(m); return _h(pic,m,*a)
young.hollow=places.hollow=hollow
def pane(ink,pen,*a):
    """In place of the round glass: a hole with an uneven edge, as a knot or a crack leaves it."""
    r=R(int(ink[...,0].sum())%999); t=np.linspace(0,2*np.pi,15,endpoint=False); m=poly([(.5+.42*(1+.09*r.randn())*np.cos(a),.5+.36*(1+.09*r.randn())*np.sin(a)) for a in t],3,3); d=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5); k=np.clip(1-d/70,0,1)[...,None]*.8; i,p=ink.copy(),pen.copy(); i[...,:3]=i[...,:3]*(1-k)+np.array((40,28,24))*k; i[...,3]=m*255; p[...,3]*=m; e=np.clip(3-np.abs(d-2),0,1)*(m>.5); p[...,3]=np.maximum(p[...,3],e*200); rooms.append(None); return i,p
young.window=pane
def bed(i):
    key=f'{i}-winter'; p,A=S[key]; rooms.clear(); q=p.split('+')[0]
    if q in OPEN or (q=='bark' and not A[0][5].get('room')) : S[key]=('',A)
    if p=='stem*': return young.make(key)
    try: ink,pen=young.make(key)
    finally: S[key]=(p,A)
    if rooms and rooms[0] is None: return ink,pen
    if rooms:
        m=np.maximum.reduce(rooms); a=ink[...,3]/255; g=cv2.GaussianBlur(cv2.dilate((m>.4).astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(31,31))),(0,0),11); g[m>.5]=1; g[:int(.2*N)]*=np.linspace(0,1,int(.2*N))[:,None]**.5; ink[...,3]*=g; pen[...,3]*=g; return ink,pen
    a=ink[...,3]/255; s=cv2.GaussianBlur(cv2.warpAffine(a,np.float32([[1,0,10],[0,1,18]]),(N,N)),(0,0),16)*(.3 if q=='pond' else .62); o=a+s*(1-a); col=np.array((30,40,44) if q=='pond' else (36,24,20),np.float32); ink=np.dstack([(ink[...,:3]*a[...,None]+col*(s*(1-a))[...,None])/np.maximum(o,1e-4)[...,None],o*255]); return ink,pen
if __name__=='__main__':
    out,a,n=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); os.makedirs(out,exist_ok=True); ks=[int(k) for k in sys.argv[4:]] or [int(k.split('-')[0]) for k in S if k.endswith('-winter')]; cv2.setNumThreads(1)
    for i in ks[a::n]:
        if os.path.exists(f'{out}/{i}-bed.json') and len(sys.argv)<5: continue
        try: young.save(f'{i}-bed',bed(i),out)
        except Exception: import traceback; print(i,traceback.format_exc()[-300:],flush=True)
