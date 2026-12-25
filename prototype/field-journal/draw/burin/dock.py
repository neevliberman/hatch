"""A prairie dock leaf, drawn as it grows: heart-shaped foot, coarse teeth, pale midrib, side veins that branch before the edge. dock(seed, dry) -> RGBA, foot at the left."""
import sys; sys.path.insert(0,'/tmp/burin')
from burin import *
def dock(seed,dry=0,L=900,wide=.29):
    r=np.random.RandomState(seed+40); H,W=int(L*.86),int(L*1.12); x0=int(L*.10); mid0=H/2; y,x=np.mgrid[0:H,0:W].astype(np.float32); U=(np.arange(W)-x0)/L
    bow=(.035+.02*r.randn())*L; mid=mid0+bow*np.sin(U.clip(0,1)*np.pi)-bow*.5
    # outline as polar-ish curve: two lobes behind the stalk, broad below the middle, blunt tip
    T=np.linspace(0,1,1500); ha=(np.sin(np.pi*T**.62)**.72)*(1-.18*ss(.55,1,T)); xs=x0+L*(-.105*np.sin(np.pi*np.clip(T/.17,0,1))+T*1.0)
    side=[]
    for s in(-1,1):
        k=1+.05*r.randn(); nT=38+r.randint(5); ph=T**.9*nT; saw=(ph%1); amp=(.009+.005*np.sin(np.arange(1500)/90.+seed+s))*L*ss(.05,.16,T)*ss(1,.95,T); wav=1+.035*np.sin(T*14+seed*2+s)+.02*np.sin(T*31+seed); h=wide*L*k*ha*wav+amp*(saw-.45)
        side.append(np.stack([xs-amp*saw*.2,np.interp(xs,np.arange(W),mid)+s*h],1))
    P=np.concatenate([side[0],side[1][::-1]]); S=3; m=np.zeros((H*S,W*S),np.uint8); cv2.fillPoly(m,[(P*S*16).astype(np.int32)],255,cv2.LINE_AA,4); M=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)>127
    up,dn=[np.interp(np.arange(W),side[i][:,0],np.abs(side[i][:,1]-np.interp(side[i][:,0],np.arange(W),mid))) for i in(0,1)]
    half=np.where(y<mid[None],up[None],dn[None]); half=np.maximum(half,8); sg=np.sign(y-mid[None]); d=(np.abs(y-mid[None])/half).clip(0,1.2)
    V=[];V2=[];n=9
    for s in(-1,1):
        hh=up if s<0 else dn
        for k in range(n):
            q=.01+.86*(k/n)**1.08+.012*r.randn(); b=x0+q*L; h=np.interp(b+.08*L,np.arange(W),hh); t=np.linspace(0,1,60); lean=(.62-.18*q) if k else -.12; px=b+t*h*lean+t**2.6*h*.42; py=np.interp(px,np.arange(W),mid)+s*h*(1.03*t-.10*t**3); c=np.stack([px,py],1).astype(np.float32); V.append(c)
            for f in(.50,.72):                    # a branch toward the tip, sometimes one back
                if r.rand()<.25: continue
                i=int(60*(f+.05*r.randn())); i=min(max(i,8),54); a=c[i]; g=c[i+2]-c[i-2]; g/=np.hypot(*g); w=-s*.5; g2=np.array([g[0]*np.cos(w)-g[1]*np.sin(w),g[0]*np.sin(w)+g[1]*np.cos(w)]); e=h*(.34-.2*f+.05*r.rand()); u=np.linspace(0,1,26)[:,None]; V2.append((a+g2*u*e+np.array([1,0])*u**2*e*.15).astype(np.float32))
    sh=(H,W); inn=ss(1.02,.86,d); A1=lay(sh,V,np.full(sh,1.,np.float32)*(5.2-3.3*d.clip(0,1)),1,3,rough=.05)*inn; A2=lay(sh,V2,np.full(sh,1.6,np.float32),2,18,rough=.08)*inn
    mx=np.linspace(4,x0+L*.985,220); wr=np.interp(mx,[0,x0,x0+L],[15,13,2.2]); rib=lay(sh,[np.stack([mx,np.interp(mx,np.arange(W),mid)],1).astype(np.float32)],np.interp(x,[0,x0,x0+L],[15,13,2.2]).astype(np.float32),3,10,rough=.03)
    net=np.zeros(sh,np.float32)                       # the fine net between the veins
    from scipy.spatial import Voronoi
    pt=r.rand(1500,2)*[W,H]; vo=Voronoi(pt); im=np.zeros((H*2,W*2),np.uint8)
    for a,b in vo.ridge_vertices:
        if a>=0 and b>=0: cv2.line(im,tuple((vo.vertices[a]*32).clip(-1e5,1e5).astype(int).tolist()),tuple((vo.vertices[b]*32).clip(-1e5,1e5).astype(int).tolist()),255,2,cv2.LINE_AA,4)
    net=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    big=np.maximum(np.maximum(A1,A2*.5),rib)
    # each panel between two veins bulges: dark just below a vein, light before the next
    e=G(A1,L*.010)*3.6; below=np.roll(e,(int(L*.008),int(L*.006)),(0,1)); lift=np.roll(e,(-int(L*.012),-int(L*.008)),(0,1)); w1=G(r.randn(*sh).astype(np.float32),L*.07)*L*.07*2
    t=sg*(.98-.42*d.clip(0,1)**1.4)*(1-.35*ss(.0,1.,U)[None]); fold=ss(0,.30,d)
    dark=.22+.40*below-.16*lift+.20*(sg*fold>0)*1.0*(1-.4*d)+.20*ss(.80,1.02,d)+.09*w1+.10*np.exp(-(d/.07)**2)
    if dry: dark+=.06+.24*np.abs(np.sin(d*5+w1*1.5+U[None]*9))**6
    Tn=np.clip(dark,0,1.05)*(1-.96*np.clip(big*1.4,0,1)); sep=4.6
    a=lay(sh,strokes(t,np.clip(Tn,.09,1)*M,sep,M,.05,seed,20,.012),sep*(.05+.64*Tn**1.25),seed,18); T2=ss(.5,1.,Tn); b=lay(sh,strokes(t+1.05,T2,sep,M,.10,seed+1,12),sep*.42*T2,seed+1,8)
    if dry: c0=np.array([168,128,90],np.float32); c1=np.array([208,174,128],np.float32); c2=np.array([132,92,64],np.float32); ve=np.array([206,172,126],np.float32)
    else: c0=np.array([[126,154,100],[136,162,98],[116,146,102],[146,168,104]][seed%4],np.float32); c1=np.array([178,198,140],np.float32); c2=np.array([84,116,76],np.float32); ve=np.array([214,220,164],np.float32)
    k=np.clip(.30*lift+.10*w1+.18*(sg<0),0,1)[...,None]; q=np.clip(.35*below+.25*(sg>0)*fold*(1-d*.5)-.06*w1,0,1)[...,None]; w=c0*(1-k)+c1*k; w=w*(1-q)+c2*q
    if not dry: rust=ss(1.1,2.2,G(r.randn(*sh).astype(np.float32),26)*26*2+d*.6-.2)[...,None]*.35; w=w*(1-rust)+np.array([176,164,92],np.float32)*rust
    w=w*(1-net[...,None]*.10)+ve*net[...,None]*.10; bg=np.clip(big,0,1)[...,None]*.88; w=w*(1-bg)+ve*bg
    st=(rib>.4); M2=M|(st&(x<x0+L*.2)); e=contour(M2,(-.5,-.85),1.,3.); edg=np.clip(np.roll(rib,(4,2),(0,1))-rib,0,1)*.7+np.clip(np.roll(A1,(3,2),(0,1))-A1,0,1)*.42
    return finish(w,1-(1-a*.88)*(1-b*.72)*(1-e*.95)*(1-edg*M2),M2)
if __name__=='__main__':
    R=[dock(0),dock(1),dock(2),dock(3,1)]; from PIL import Image
    W=Image.new('RGB',(2*R[0].shape[1],2*R[0].shape[0]),(250,243,228))
    for i,a in enumerate(R): b=Image.fromarray(a); W.paste(b,(i%2*b.width,i//2*b.height),b)
    W.save('/tmp/v.jpg',quality=90)
