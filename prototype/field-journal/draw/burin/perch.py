"""python perch.py <folder>: the common milkweed leaf an insect rests on in its close view, green and dry. Drawn as it grows: broad, blunt,
without teeth, a thick pale midrib, side veins that meet in loops before the edge, a fine net between them. Paler than any animal. Its stalk runs off the
picture, and the page draws it on."""
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from burin import *
from scipy.spatial import Voronoi
def leaf(seed=3,dry=0,L=1560):
    r=np.random.RandomState(seed); H,W=int(L*.66),int(L*1.20); x0=int(L*.15); y,x=np.mgrid[0:H,0:W].astype(np.float32); X=np.arange(W,dtype=np.float32); u=((X-x0)/L)
    mid=H/2+L*(.030*np.sin(u.clip(0,1)*np.pi*1.05)*ss(-.02,.12,u)-.012); T=np.linspace(0,1,1600); xs=x0+L*(T-.030*np.sin(np.pi*np.clip(T/.12,0,1)))
    # outline: widest below the middle, a round foot, a blunt tip with a small point
    ha=.262*L*np.sin(np.pi*T**.86)**.60*(1-.10*ss(.6,1,T)); side=[]
    for s in(-1,1):
        w=1+.030*np.sin(T*17+seed+s*1.3)+.016*np.sin(T*39+2*s)+(.05 if s>0 else -.02); h=ha*w; side.append(np.stack([xs,np.interp(xs,X,mid)+s*h],1))
    P=np.concatenate([side[0],side[1][::-1]]); S=3; m=np.zeros((H*S,W*S),np.uint8); cv2.fillPoly(m,[(P*S*16).astype(np.int32)],255,cv2.LINE_AA,4); M=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)>127
    up,dn=[np.interp(X,side[i][:,0],np.abs(side[i][:,1]-np.interp(side[i][:,0],X,mid))) for i in(0,1)]; half=np.maximum(np.where(y<mid[None],up[None],dn[None]),8); sg=np.sign(y-mid[None]); d=(np.abs(y-mid[None])/half).clip(0,1.2)
    # side veins, each bending forward at the edge to meet the next one
    V=[];V2=[];n=13
    for s in(-1,1):
        hh=up if s<0 else dn; C=[]
        for k in range(n):
            q=.015+.90*(k+.35*(s>0))/n+.006*r.randn(); b=x0+q*L; h=np.interp(b+.03*L,X,hh); t=np.linspace(0,1,80); lean=.34+.32*q; px=b+h*(lean*t+.34*t**4); py=np.interp(px,X,mid)+s*h*(.93*t-.06*t**5); C.append(np.stack([px,py],1).astype(np.float32))
        for k,c in enumerate(C):
            V.append(c)
            if k+1<n:           # the loop
                a=c[-1]; g=C[k+1][58]; v=np.linspace(0,1,30)[:,None]; ctl=(a+g)/2+[L*.012,s*L*.012]; V2.append(((1-v)**2*a+2*v*(1-v)*ctl+v*v*g).astype(np.float32))
                for f,e in((26,18),(44,40)):          # rungs between two veins
                    a=c[f]; g=C[k+1][e]; j=(a+g)/2+[L*.004*r.randn(),L*.010*r.randn()]; V2.append(((1-v)**2*a+2*v*(1-v)*j+v*v*g).astype(np.float32))
    sh=(H,W); inn=ss(1.0,.90,d); taper=(L/900)*(5.4-3.6*d.clip(0,1))*(1-.35*u.clip(0,1)[None]); A1=lay(sh,V,taper.astype(np.float32),1,4,rough=.04)*inn; A2=lay(sh,V2,np.full(sh,2.1,np.float32),2,10,rough=.08)*inn
    mx=np.linspace(-40,x0+L*.985,300); rw=np.interp(X,[0,x0,x0+.5*L,x0+L],[34,31,17,3]).astype(np.float32); rib=lay(sh,[np.stack([mx,np.interp(mx,X,mid)],1).astype(np.float32)],np.broadcast_to(rw,sh).copy(),3,12,rough=.02)
    net=np.zeros((H*2,W*2),np.uint8); vo=Voronoi(r.rand(3400,2)*[W,H])
    for a,b in vo.ridge_vertices:
        if a>=0 and b>=0: cv2.line(net,tuple((vo.vertices[a]*32).clip(-1e5,1e5).astype(int).tolist()),tuple((vo.vertices[b]*32).clip(-1e5,1e5).astype(int).tolist()),255,2,cv2.LINE_AA,4)
    net=cv2.resize(net,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; big=np.maximum(np.maximum(A1,A2*.55),rib)
    e=G(A1,L*.010)*3.4; below=np.roll(e,(int(L*.007),int(L*.008)),(0,1)); lift=np.roll(e,(-int(L*.010),-int(L*.012)),(0,1)); w1=G(r.randn(*sh).astype(np.float32),L*.07)*L*.14
    t=sg*(1.02-.50*d.clip(0,1)**1.6)*(1-.30*u.clip(0,1)[None]); ribs=G(rib,L*.012); cup=np.where(sg>0,.10,.0)
    dark=.13+.36*below-.16*lift+cup*(1-.5*d)+.24*ss(.78,1.02,d)*(sg>0)+.08*ss(.86,1.02,d)+.08*w1+.24*np.roll(ribs,(int(L*.012),0),(0,1))*(1-rib)
    if dry: dark+=.05+.16*np.abs(np.sin(d*4+w1*1.6+u[None]*8))**6
    Tn=np.clip(dark,0,1)*(1-.97*np.clip(big*1.4,0,1)); sep=5.4
    a=lay(sh,strokes(t,np.clip(Tn,.10,1)*M,sep,M,.05,seed,26,.010),sep*(.05+.60*Tn**1.2),seed,24); T2=ss(.45,1.,Tn); b=lay(sh,strokes(t+1.05,T2,sep,M,.10,seed+1,14),sep*.40*T2,seed+1,9)
    f=lambda *c:np.array(c,np.float32); c0,c1,c2,ve=(f(206,178,132),f(226,204,162),f(176,142,98),f(234,214,174)) if dry else (f(166,190,132),f(196,212,162),f(126,158,104),f(228,230,190))
    k=np.clip(.30*lift+.10*w1+.16*(sg<0),0,1)[...,None]; q=np.clip(.34*below+.30*(sg>0)*(1-.6*d)+.25*ss(.8,1,d)*(sg>0)-.06*w1,0,1)[...,None]; w=c0*(1-k)+c1*k; w=w*(1-q)+c2*q; w=w*(1-net[...,None]*.16)+ve*net[...,None]*.16
    bg=np.clip(big,0,1)[...,None]*.92; pink=f(232,206,186); w=w*(1-bg)+ve*bg; w=w*(1-rib[...,None]*.45)+pink*rib[...,None]*.45
    if dry: spot=ss(1.5,2.3,G(r.randn(*sh).astype(np.float32),13)*26)[...,None]*.5; w=w*(1-spot)+f(128,96,70)*spot
    M2=M|((rib>.4)&(x<x0+L*.3)); c=contour(M2,(-.5,-.85),1.0,3.6); edg=np.clip(np.roll(rib,(5,1),(0,1))-rib,0,1)*.62+np.clip(np.roll(A1,(3,2),(0,1))-A1,0,1)*.34
    return finish(w,1-(1-a*.62)*(1-b*.5)*(1-c*.85)*(1-edg*M2),M2)
if __name__=='__main__':
    from PIL import Image; o=sys.argv[1]; os.makedirs(o,exist_ok=True)
    for n,dry in(('leaf',0),('leaf-dry',1)):
        a=np.rot90(leaf(dry=dry)); ys,xs=np.nonzero(a[...,3]>3); a=a[ys.min():a.shape[0]-8,xs.min():xs.max()+1]; Image.fromarray(a.copy()).save(f'{o}/{n}.webp',quality=80,method=6); print(n,a.shape)
