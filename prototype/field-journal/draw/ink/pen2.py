"""The engraver's second recipe, for animals cut from a photo of a living one: the photo's own light and grain are taken out, what is left is a few flat washes, and pen lines carry the form. Same ink, hatch and outline as the grown insects."""
import cv2,numpy as np
from scipy import ndimage as nd
from engrave import INK,ss,lum,lab,rgb,height,shade,hatch
def fill(c,M):
    idx=nd.distance_transform_edt(~M,return_indices=True)[1]; return c[idx[0],idx[1]]
def lines(g,M,s,lo,hi):
    """Crisp pen lines where the picture is darker than its surroundings."""
    a=cv2.GaussianBlur(g,(0,0),s); b=cv2.GaussianBlur(g,(0,0),s*2.2); return ss(lo,hi,(b-a)/255.)*M
def clean(m,size):
    """One firm outline: wisps and the cut's own raggedness go, legs and spines stay."""
    k=max(1.2,size*.0045); b=cv2.GaussianBlur((m>.5).astype(np.float32),(0,0),k); q=(b>.46).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(q); 
    if n>2:
        for i in range(1,n):
            if st[i,4]<st[1:,4].max()*.012: q[l==i]=0
    return np.clip(cv2.GaussianBlur(cv2.GaussianBlur(q.astype(np.float32),(0,0),k*.8),(0,0),.8)*3-1,0,1)
def strokes(e,least):
    """Keeps lines and leaves out specks."""
    n,l,st,_=cv2.connectedComponentsWithStats((e>.35).astype(np.uint8),connectivity=8); ok=np.maximum(st[:,2],st[:,3])>=least; ok[0]=False; return e*cv2.GaussianBlur(ok[l].astype(np.float32),(0,0),.8)
def fur(i,f,A,pa,M,size,hair,seed):
    """Hairs, one pen stroke each, standing out from the middle and past the edge."""
    d=cv2.GaussianBlur(cv2.distanceTransform(M.astype(np.uint8),cv2.DIST_L2,5),(0,0),size*.05); gy,gx=np.gradient(d); r=np.random.RandomState(seed+4); ys,xs=np.nonzero(M); n=int(1700*hair); o=i.clip(0,255).astype(np.uint8).copy(); a=(A*255).astype(np.uint8).copy(); p=(pa*255).clip(0,255).astype(np.uint8).copy(); D=d[ys,xs]; w=np.exp(-D/max(D.max()*.45,1)); pick=r.choice(len(ys),n,p=w/w.sum()); pick=pick[np.argsort(-D[pick])]
    for q in pick:
        x,y=float(xs[q]),float(ys[q]); v=-np.array([gx[ys[q],xs[q]],gy[ys[q],xs[q]]]); l=np.hypot(*v); v=v/l if l>1e-3 else r.randn(2)*.7; t=np.arctan2(v[1],v[0])+r.randn()*.45; L=size*r.uniform(.05,.115)*(.7+.3*hair); c=f[ys[q],xs[q]]*r.uniform(.35,.8) if r.rand()<.62 else f[ys[q],xs[q]]*.6+np.array((255,246,226))*.4; m=(x+np.cos(t)*L*.55,y+np.sin(t)*L*.55); e=(x+np.cos(t+.25*r.randn())*L,y+np.sin(t+.25*r.randn())*L); P=np.array([(x,y),m,e],np.float32)*8
        for im,cc in ((o,tuple(int(u) for u in c.clip(0,255))),(a,255),(p,150 if c.mean()<150 else 60)): cv2.polylines(im,[P.astype(np.int32)],False,cc,2 if size>260 else 1,cv2.LINE_AA,3)
    return o.astype(np.float32),a.astype(np.float32)/255,p.astype(np.float32)/255
def washes(f,M,size,smooth=1.,steps=4):
    """A painter's few flat washes, each with a clean edge: steps of light, no mottling, and never so dark that the pen can't be seen on it."""
    L=lab(f.astype(np.float32)); k=max(1.5,size*.02*smooth); w=np.maximum(cv2.GaussianBlur(M.astype(np.float32),(0,0),k),1e-3); B=np.dstack([cv2.GaussianBlur(L[...,j]*M,(0,0),k)/w for j in range(3)]); a,b=np.percentile(B[...,0][M],(3,97)); r=max(b-a,1); q=(B[...,0]-a)/r*steps; i=np.floor(q); t=q-i
    l=a+(i+ss(.38,.62,t))/steps*r; mid=np.median(l[M]); up=max(0,FLOOR-mid)*.75; l=l+up*(1-(l/100).clip(0,1))**.5; l=mid+up+(l-mid-up)*.9; c=B[...,1:]*(1+.3*np.exp(-np.hypot(B[...,1],B[...,2])/22))[...,None]; c[...,1]=np.where(c[...,1]<0,c[...,1]*.35,c[...,1]); return rgb(np.dstack([l.clip(12,96),c])).clip(0,255)*.86+f*.14
FLOOR=64
def ink(c,m,per=6.5,relief=.95,gloss=.25,keep=.03,lift=1.,sat=1.12,detail=1.,line=1.,seed=1,smooth=1.,grade=None,flatlight=.7,tones=None,hair=0):
    m=clean(m,np.sqrt((m>.5).sum())); M=m>.5; c=fill(c.astype(np.float32),nd.binary_erosion(M,iterations=5) if M.sum()>4000 else M).clip(0,255); size=np.sqrt(M.sum())
    L=lab(c); l=L[...,0]; w=M.astype(np.float32); k=max(8,size*.16); lo=cv2.GaussianBlur(l*w,(0,0),k)/np.maximum(cv2.GaussianBlur(w,(0,0),k),1e-3); mean=l[M].mean(); L[...,0]=l-(lo-mean)*flatlight      # the photo's light goes
    p5,p95=np.percentile(L[...,0][M],(4,97)); span=max(p95-p5,14); mu=L[...,0][M].mean(); tl=max(np.clip(p5*.9,14,60),mu-30 if mu>55 else 0); th=np.clip(p95+10*lift,48,93); tl,th=tones or (tl,th); L[...,0]=np.clip(tl+(L[...,0]-p5)/span*(th-tl),6,96)
    L[...,1:]=L[...,1:]*sat; q=rgb(L)
    if grade is not None: q=q*np.array(grade,np.float32)
    q=q.clip(0,255); u=q.astype(np.uint8); r=max(3,int(size*.018*smooth)); f=cv2.pyrMeanShiftFiltering(u[:,:,::-1].copy(),r,34*smooth)[:,:,::-1]; f=cv2.medianBlur(f.copy(),max(5,int(size*.012)|1)); f=washes(f,M,size,smooth).astype(np.float32)
    g=lum(cv2.GaussianBlur(q,(0,0),.8)); s0=max(1.1,size*.0036); e=np.maximum(lines(g,M,s0*1.7,.035,.085)*.9,lines(g,M,s0*3.4,.032,.085)*.85)*detail; e=strokes(e,size*.055)
    paint=f*(1-keep)+cv2.GaussianBlur(q,(0,0),1.6)*keep
    h=height(M)*relief; s,n=shade(M,h); tone=np.clip((s-.16)*.95,0,.8); hh=hatch(M,h,tone,per,seed=seed); hh=np.maximum(hh,hatch(M,-h,np.clip((s-.8)*1.3,0,.5),per,.4,-.5,seed+1)*.8)
    pale=ss(.15,1.,1-s)[...,None]; paint=paint*(1-.20*ss(.4,1.1,s))[...,None]; paint=paint+(255-paint)*(.10*pale)          # wash runs paler to the light
    spec=np.clip(n@np.array([-.32,-.4,.86],np.float32),0,1)**26*gloss; paint=paint+(255-paint)*spec[...,None]
    d=nd.distance_transform_edt(np.pad(M,2))[2:-2,2:-2]; lw=(4.4+4.4*ss(.3,1.,cv2.GaussianBlur(s.astype(np.float32),(0,0),5)))*line; out=np.clip(lw-d+.5,0,1)*M
    K=1-(1-hh*.60)*(1-e*.85)*(1-out*.95); i=paint*(1-K[...,None])+INK*K[...,None]; A=np.clip(cv2.GaussianBlur(m.astype(np.float32),(0,0),.7),0,1)
    rs=np.random.RandomState(seed+9); grain=.72+.28*cv2.GaussianBlur(rs.rand(*M.shape).astype(np.float32),(0,0),.9)*2; dk=1-lum(f)/255; t2=np.clip(.75*(dk-.22)+.45*(s-.4),0,.72); ph=hatch(M,h,t2,per*1.12,.35,.75,seed+3); pa=1-(1-ph*.50)*(1-e*.62)*(1-out*.8)
    if hair: i,A,pa=fur(i,f,A,pa,M,size,hair,seed)
    return np.concatenate([i.clip(0,255),A[...,None]*255],-1),np.concatenate([np.full(c.shape,68,np.float32)+[0,-3,2],(pa*grain*A*255)[...,None]],-1).clip(0,255)
