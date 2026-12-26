"""python cherryleaf.py <folder>: the black cherry leaf an insect rests on in its close view, drawn as it grows: narrow, long-pointed, glossy, small teeth
that curl in toward the tip, many thin side veins that loop together before the edge, two glands where the stalk begins. Paler than any animal."""
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from burin import *
from scipy.spatial import Voronoi
def leaf(seed=5,L=2300):
    r=np.random.RandomState(seed); H,W=int(L*.50),int(L*1.16); x0=int(L*.12); y,x=np.mgrid[0:H,0:W].astype(np.float32); X=np.arange(W,dtype=np.float32); u=(X-x0)/L; K=L/1560
    mid=H/2+L*(.022*np.sin(u.clip(0,1)*np.pi*1.1)*ss(-.02,.12,u)-.008); T=np.linspace(0,1,6000); xs=x0+L*T
    ha=.198*L*(np.sin(np.pi*T**.88).clip(0)**.86)*(1-.30*ss(.70,.97,T)); side=[]; plain=[]
    for s in(-1,1):
        w=1+.020*np.sin(T*11+seed+s*1.3)+.010*np.sin(T*29+2*s)+(.03 if s>0 else -.02); n=104; ph=(T*n+.3*(s>0)+.10*np.sin(T*40+s))%1
        saw=np.where(ph<.80,np.sin(np.minimum(ph,.80)/.80*np.pi/2),1-(np.maximum(ph-.80,0)/.20)**1.5); teeth=L*.0046*saw*np.clip(ha/(L*.05),0,1); h=ha*w; plain.append(h); side.append(np.stack([xs+teeth*.55,np.interp(xs,X,mid)+s*(h+teeth)],1))
    P=np.concatenate([side[0],side[1][::-1]]); S=3; m=np.zeros((H*S,W*S),np.uint8); cv2.fillPoly(m,[(P*S*16).astype(np.int32)],255,cv2.LINE_AA,4); M=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)>127
    up,dn=[np.interp(X,xs,plain[i],left=0,right=0) for i in(0,1)]; half=np.maximum(np.where(y<mid[None],up[None],dn[None]),8); sg=np.sign(y-mid[None]); d=(np.abs(y-mid[None])/half).clip(0,1.2)
    V=[];V2=[];n=21
    for s in(-1,1):
        hh=up if s<0 else dn; C=[]
        for k in range(n):
            q=.02+.90*(k+.4*(s>0))/n+.007*r.randn(); b=x0+q*L; h=np.interp(b+.03*L,X,hh); t=np.linspace(0,1,80); lean=.52+.30*q; px=b+h*(lean*t+.42*t**4); py=np.interp(px,X,mid)+s*h*(.90*t-.05*t**5); C.append(np.stack([px,py],1).astype(np.float32))
        for k,c in enumerate(C):
            V.append(c)
            if k+1<n:
                a=c[-1]; g=C[k+1][62]; v=np.linspace(0,1,30)[:,None]; ctl=(a+g)/2+[L*.006,s*L*.007]; V2.append(((1-v)**2*a+2*v*(1-v)*ctl+v*v*g).astype(np.float32))
                f=int(24+r.rand()*30); a=c[0]; e=C[k+1][0]; a=(a+e)/2; g=(c[f]+C[k+1][f-6])/2; V2.append(((1-v)*a+v*g+np.sin(v*np.pi)*[L*.003*r.randn(),0]).astype(np.float32))      # a short vein between two long ones
    sh=(H,W); inn=ss(1.0,.90,d); taper=K*(5.2-3.2*d.clip(0,1))*(1-.35*u.clip(0,1)[None]); A1=lay(sh,V,taper.astype(np.float32),1,4,rough=.04)*inn; A2=lay(sh,V2,np.full(sh,1.9*K,np.float32),2,10,rough=.08)*inn
    mx=np.linspace(-40,x0+L*.99,300); rw=np.interp(X,[0,x0,x0+.5*L,x0+L],[21*K,19*K,10*K,2]).astype(np.float32); rib=lay(sh,[np.stack([mx,np.interp(mx,X,mid)],1).astype(np.float32)],np.broadcast_to(rw,sh).copy(),3,12,rough=.02)
    net=np.zeros((H*2,W*2),np.uint8); vo=Voronoi(r.rand(9000,2)*[W,H])
    for a,b in vo.ridge_vertices:
        if a>=0 and b>=0: cv2.line(net,tuple((vo.vertices[a]*32).clip(-1e5,1e5).astype(int).tolist()),tuple((vo.vertices[b]*32).clip(-1e5,1e5).astype(int).tolist()),255,2,cv2.LINE_AA,4)
    net=cv2.resize(net,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; big=np.maximum(np.maximum(A1,A2*.5),rib)
    e=G(A1,L*.007)*3.2; below=np.roll(e,(int(L*.005),int(L*.006)),(0,1)); lift=np.roll(e,(-int(L*.007),-int(L*.008)),(0,1)); w1=G(r.randn(*sh).astype(np.float32),L*.05)*L*.10
    gloss=np.exp(-((d-.50-.10*np.sin(u[None]*9))/.17)**2)*(sg<0)*(.65+.35*np.sin(u[None]*21+w1))          # the light lies along the upper half
    t=sg*(1.02-.42*d.clip(0,1)**1.6)*(1-.30*u.clip(0,1)[None]); ribs=G(rib,L*.009); cup=np.where(sg>0,.12,.0)
    dark=.17+.34*below-.15*lift-.20*gloss+cup*(1-.5*d)+.24*ss(.78,1.02,d)*(sg>0)+.09*ss(.86,1.02,d)+.09*w1+.24*np.roll(ribs,(int(L*.008),0),(0,1))*(1-rib)
    Tn=np.clip(dark,0,1)*(1-.97*np.clip(big*1.4,0,1)); sep=5.4
    a=lay(sh,strokes(t,np.clip(Tn,.08,1)*M,sep,M,.05,seed,26,.010),sep*(.05+.60*Tn**1.2),seed,24); T2=ss(.45,1.,Tn); b=lay(sh,strokes(t+1.05,T2,sep,M,.10,seed+1,14),sep*.40*T2,seed+1,9)
    f=lambda *c:np.array(c,np.float32); c0,c1,c2,ve=f(138,176,104),f(190,212,156),f(98,142,80),f(214,224,170)
    k=np.clip(.30*lift+.10*w1+.14*(sg<0)+.62*gloss,0,1)[...,None]; q=np.clip(.34*below+.30*(sg>0)*(1-.6*d)+.25*ss(.8,1,d)*(sg>0)-.06*w1,0,1)[...,None]; w=c0*(1-k)+c1*k; w=w*(1-q)+c2*q; w=w*(1-net[...,None]*.13)+ve*net[...,None]*.13
    bg=np.clip(big,0,1)[...,None]*.88; w=w*(1-bg)+ve*bg; st=(ss(x0+L*.02,x0-L*.02,x)*rib)[...,None]; w=w*(1-st)+f(176,120,92)*st
    M2=M|((rib>.4)&(x<x0+L*.3))
    for s in(-1,1):                 # the two glands
        gx,gy=x0-L*.012,mid[int(x0-L*.012)]+s*L*.0062; o=np.hypot(x-gx,(y-gy)*1.2)<L*.0048; M2|=o; w[o]=f(150,84,66)
    c=contour(M2,(-.5,-.85),1.0,3.4); edg=np.clip(np.roll(rib,(5,1),(0,1))-rib,0,1)*.62+np.clip(np.roll(A1,(3,2),(0,1))-A1,0,1)*.34
    return finish(w,1-(1-a*.62)*(1-b*.5)*(1-c*.85)*(1-edg*M2),M2)
if __name__=='__main__':
    from PIL import Image; o=sys.argv[1]; a=np.rot90(leaf()); ys,xs=np.nonzero(a[...,3]>3); a=a[ys.min():a.shape[0]-8,xs.min():xs.max()+1]; Image.fromarray(a.copy()).save(f'{o}/cherry.webp',quality=78,method=6); print(a.shape)
