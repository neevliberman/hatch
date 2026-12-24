"""Animals to lay into the drawn places: cut from an open photo and engraved (pen2.py), or the grown insect's own drawing with its wings folded for sleep."""
import sys,os,json,cv2,numpy as np
from PIL import Image
sys.path.insert(0,'/tmp/young'); sys.path.insert(0,'/tmp/ink'); os.chdir('/tmp/young')
from pen2 import ink
from engrave import INK
N=1040; F='/home/user/hatch/prototype/field-journal/'; DR=json.load(open(F+'drawn/draw.json'))['of']
POLY={'mo-egg':[(82,54),(68,76),(59,120),(63,175),(82,215),(110,240),(140,243),(180,228),(222,205),(237,182),(233,145),(208,108),(165,74),(115,56)],'cw-egg':[(135,59),(122,90),(110,125),(107,150),(115,190),(126,225),(128,243),(188,241),(190,190),(186,130),(172,90),(158,62),(147,57)]}
OVAL={'bs-egg':[(149,149,94,94)],'ts-egg':[(149,149,94,94)],'616':[(126,151,73,84)],'ce-egg':[(80,144,26,33),(127,147,24,32),(174,146,24,32),(220,146,23,31)],'lu-egg':[(80,129,27,33),(127,154,25,34),(172,162,26,33),(218,169,25,34)]}
GRAB={'mo-young1':(48,98,232,226),'bs-young1':(54,106,244,186),'vi-egg':(54,60,242,236),'ce-young1':(148,170,200,298)}
_c={}
def cut(k):
    k=str(k)
    if k in _c: return _c[k]
    z=np.load(f'cut/{k}.npz'); c=z['c'][:,:,::-1].astype(np.float32); m=z['m'].astype(np.float32)/255; h,w=m.shape; q=max(h,w)/296 if k!='x' else 3
    if k in POLY or k in OVAL or k in GRAB:
        M=np.zeros((h,w),np.uint8)
        if k in POLY:
            from numpy import array
            p=np.array(POLY[k],float)*q; n=len(p); t=np.linspace(0,n,400,endpoint=False); i=t.astype(int); u=(t-i)[:,None]; a,b,d,e=(p[(i+j)%n] for j in(-1,0,1,2)); s=.5*(2*b+(d-a)*u+(2*a-5*b+4*d-e)*u*u+(3*b-a-3*d+e)*u**3); cv2.fillPoly(M,[s.astype(np.int32)],255,cv2.LINE_AA)
        elif k in OVAL:
            for x,y,a,b in OVAL[k]: cv2.ellipse(M,(int(x*q),int(y*q)),(int(a*q),int(b*q)),0,0,360,255,-1,cv2.LINE_AA)
        else:
            g=np.full((h,w),2,np.uint8); x0,y0,x1,y1=[int(v*q) for v in GRAB[k]]; B=c[:,:,::-1].clip(0,255).astype(np.uint8).copy(); G=np.zeros((h,w),np.uint8); cv2.grabCut(B,G,(x0,y0,min(x1,w-1)-x0,min(y1,h-1)-y0),np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_RECT); M=((G==1)|(G==3)).astype(np.uint8)*255
        m=M.astype(np.float32)/255; ys,xs=np.nonzero(m>.5); s=np.s_[max(0,ys.min()-6):ys.max()+7,max(0,xs.min()-6):xs.max()+7]; c,m=c[s],m[s]
    if k in GAP: l=cv2.GaussianBlur(c@np.array([.3,.59,.11],np.float32),(0,0),2); m=m*(l>GAP[k])
    _c[k]=(c,m); return c,m
GAP={'22':38,'137':30,'32':30}
LOOK={'mo-egg':dict(tones=(74,97),relief=.55),'cw-egg':dict(tones=(66,94),relief=.6),'bs-egg':dict(tones=(78,96),flatlight=.3,relief=.5),'vi-egg':dict(tones=(66,97),relief=.7),'137':dict(tones=(52,93)),'100':dict(tones=(48,92)),'is-winter':dict(hair=1.6),'95':dict(hair=1.8),'51':dict(hair=1.4),'41':dict(hair=1),'55':dict(hair=1),'is-cocoon':dict(hair=1.2),'108':dict(hair=.8),'83':dict(hair=.7),'is-young1':dict(hair=.8),'56':dict(hair=.4,lift=1.8),'152':dict(grade=(.96,1.05,1.02)),'25':dict(lift=1.6),'cw-young2':dict(grade=(1.25,1.12,.8)),'wt-young2':dict(grade=(1.45,1.4,1.25)),'wt-young1':dict(grade=(1.2,1.2,1.15)),'22':dict(tones=(50,93)),'54':dict(sat=1.2),'97':dict(detail=.4)}
def box(c,m,s,t):
    h,w=m.shape; k=s*N/max(h,w); th=np.deg2rad(t); return (abs(w*np.cos(th))+abs(h*np.sin(th)))*k/N,(abs(w*np.sin(th))+abs(h*np.cos(th)))*k/N
def photo(k,x,y,s,t=0,flip=False,**o):
    """Engraved at the size it is seen: s is its longer side as a share of the page, t in degrees."""
    c,m=cut(k)
    if flip: c,m=c[:,::-1],m[:,::-1]
    h,w=m.shape; z=s*N/max(h,w); A=cv2.getRotationMatrix2D((w/2,h/2),t,z); A[:,2]+=[x*N-w/2,y*N-h/2]
    if z<.6: q=max(1,int(round(1/z))); c=cv2.blur(np.ascontiguousarray(c),(q,q))
    C=cv2.warpAffine(np.ascontiguousarray(c),A,(N,N),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); M=np.clip(cv2.warpAffine(np.ascontiguousarray(m).astype(np.float32),A,(N,N),flags=cv2.INTER_LINEAR),0,1)
    kw=dict(LOOK.get(str(k),{})); kw.update(o); kw.setdefault('per',8. if s>.6 else 6.6); return ink(np.clip(C,0,255),M,**kw)
def own(i,x,y,s,t=0,fold=None,closed=False):
    """The grown insect's own drawing. s: length of its body picture as a share of the page. fold: degrees the wings are turned back (bees, wasps); None: as drawn."""
    H,at,_=DR[str(i)]; im=np.asarray(Image.open(F+f'drawn/{i}.webp').convert('RGBA')).astype(np.float32); u=s*N/max(at[0][6],at[0][7]) if len(at)==1 or fold is not None else s*N/2/max(a[4]+a[6] for a in at); I=np.zeros((N,N,4),np.float32),np.zeros((N,N,4),np.float32); bx=at[0][4]+at[0][6]/2; by=at[0][5]+at[0][7]/2; th=np.deg2rad(t)
    P=[(at[0],0,0)] if len(at)==1 else [(at[0],0,0),(at[1],1,fold or 0),(at[1],0,fold or 0)] if fold is not None else [(at[1],1,0),(at[1],0,0),(at[0],0,0)]
    from places import over
    for a,mir,f in P:
        q=im[a[1]:a[1]+a[3],a[0]:a[0]+a[2]]; pe=im[H+a[1]:H+a[1]+a[3],a[0]:a[0]+a[2],0]; e=a[6]/a[2]; g=a[7]/a[3]; T=np.array([[e,0,a[4]],[0,-g,a[5]+a[7]],[0,0,1]])        # pixels to the drawing's own units, y up
        if f: r=np.deg2rad(-f); hx,hy=a[4]+.02,a[5]+a[7]*.75; T=np.array([[1,0,hx],[0,1,hy],[0,0,1]])@np.array([[np.cos(r),-np.sin(r),0],[np.sin(r),np.cos(r),0],[0,0,1]])@np.array([[1,0,-hx],[0,1,-hy],[0,0,1]])@T
        if mir: T=np.diag([-1,1,1])@T
        R=np.array([[np.cos(th),-np.sin(th),0],[np.sin(th),np.cos(th),0],[0,0,1]])@np.array([[1,0,-bx],[0,1,-by],[0,0,1]])@T; A=np.array([[u,0,x*N],[0,-u,y*N],[0,0,1]])@R; z=np.sqrt(abs(np.linalg.det(A[:2,:2]))); k=max(1,int(round(1/z))); w=lambda v: cv2.warpAffine(cv2.blur(np.ascontiguousarray(v),(k,k)),A[:2].astype(np.float32),(N,N),flags=cv2.INTER_LINEAR)
        i_=w(np.dstack([q[...,:3]*(q[...,3:]/255),q[...,3]])); p_=w(pe); al=.8 if f else 1; I=over(I,(np.dstack([i_[...,:3]/np.maximum(i_[...,3:]/255,1/255),i_[...,3]*al]),np.dstack([np.full((N,N,3),68,np.float32),p_])))
    return I
