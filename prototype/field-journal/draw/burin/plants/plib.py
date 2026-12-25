"""Pieces for building a plant on a page: N px square, ground at the bottom, x and y in plant units (ground y=0, x from -.5 to .5)."""
import sys; sys.path[:0]=['/tmp/burin','/tmp/ink']
from pages import *
import pages as PG
U=.94; SS=2
px=lambda x,y:((.5+x*U)*N,(1-y*U)*N)
_e={}
def art(n):
    if n not in _e:
        a=cv2.cvtColor(cv2.imread(n if n[0]=='/' else f'/tmp/fl/e/{n}.png',-1),cv2.COLOR_BGRA2RGBA).astype(np.float32); a[...,3]/=255; a[...,:3]*=a[...,3:]; _e[n]=a
    return _e[n]
def tone(a,c):
    """c: three factors on the colour, or a number for lighter and darker."""
    a=a.copy(); a[...,:3]=np.minimum(a[...,:3]*np.array(c,np.float32),a[...,3:]*255); return a
class Plant:
    def __init__(s,seed): s.b=blank(); s.r=np.random.RandomState(seed)
    def u(s,a,b): return s.r.uniform(a,b)
    def j(s,a): return s.r.uniform(-a,a)
    def pick(s,l): return l[s.r.randint(len(l))]
    def put(s,t,box=None,k=.4):
        k*=getattr(s,'sh',1); B=box or np.s_[0:N,0:N]; b=s.b[B]; q=cv2.GaussianBlur(cv2.warpAffine(t[...,3],np.float32([[1,0,2.2],[0,1,3.2]]),(t.shape[1],t.shape[0])),(0,0),2.6)*k; b[...,:3]*=(1-q)[...,None]; s.b[B]=over(b,t)
    def cv(s,P,n=60):
        """A smooth line through points, evenly spaced, in px."""
        from scipy.interpolate import PchipInterpolator as CS, CubicSpline
        p=np.array([px(*q) for q in P],float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; t=np.linspace(0,d[-1],n)
        return CubicSpline(d,p,bc_type='natural')(t) if len(p)>2 else np.stack([np.interp(t,d,p[:,i]) for i in(0,1)],1)
    def strip(s,c,wl,wr,col,sep=3.6,dark=.62,shade=1,edge=None):
        """Any long shape round a middle line c with half-widths wl, wr (px): colour, thin outline, strokes along the shadow side."""
        edge=min(1.7,.35+.16*(wl+wr).max()) if edge is None else edge; n=len(c); d=np.gradient(c,axis=0); L=np.hypot(*d.T)+1e-6; nx,ny=-d[:,1]/L,d[:,0]/L; W=max(wl.max(),wr.max())+6; x0,y0=np.maximum(np.floor(c.min(0)-W),0).astype(int); x1,y1=np.minimum(np.ceil(c.max(0)+W),N).astype(int)
        if x1-x0<2 or y1-y0<2: return
        q=c-[x0,y0]; a=np.stack([q[:,0]-nx*wl,q[:,1]-ny*wl],1); b=np.stack([q[:,0]+nx*wr,q[:,1]+ny*wr],1); H,Z=(y1-y0),(x1-x0); S=3; F=16
        poly=lambda P:(P*S*F).astype(np.int32); m=np.zeros((H*S,Z*S),np.uint8); cv2.fillPoly(m,[poly(np.concatenate([a,b[::-1]]))],255,cv2.LINE_AA,4); k=np.zeros_like(m); r=s.r
        side=np.sign((nx*.6+ny*.8).mean()) or 1        # which edge looks away from the light
        def stroke(P,w): 
            w=np.asarray(w); g=np.gradient(P,axis=0); l=np.hypot(*g.T)+1e-6; o=np.stack([-g[:,1]/l,g[:,0]/l],1)*w[:,None]/2; cv2.fillPoly(k,[poly(np.concatenate([P+o,(P-o)[::-1]]))],255,cv2.LINE_AA,4)
        t=np.linspace(0,1,n); swell=.55+.45*np.sin(np.pi*np.clip(t,.02,.98)); stroke(a,edge*swell*(1.35 if side<0 else .75)); stroke(b,edge*swell*(1.35 if side>0 else .75))
        w=(wl+wr).max(); K=int(w/sep)
        for j in range(1,K+1):
            u=j/(K+1); z=(u if side>0 else 1-u); D=np.clip(dark*(.10+.95*z**1.3),0,1)*shade; i=r.randint(0,max(1,n//8))
            while i<n-4:
                e=min(n,i+int(n*r.uniform(.25,.7)*(.4+D))); f=u; 
                P=a[i:e]*(1-f)+b[i:e]*f
                if len(P)>3: tt=np.linspace(0,1,len(P)); stroke(P,sep*(.10+.62*D)*(.3+.7*np.sin(np.pi*np.clip(tt*.9+.08,0,1))))
                i=e+r.randint(1,max(2,int(n*.12)))
        f=lambda z: cv2.resize(z,(Z,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
        m,k=f(m),f(k); m=np.maximum(m,k*.9); C=np.array(col,np.float32)*r.uniform(.95,1.05); C=np.broadcast_to(C,(H,Z,3)); i=(k*.80)[...,None]; s.put(np.dstack([(C*(1-i)+INK*i)*m[...,None],m]),np.s_[y0:y1,x0:x1])
    def stem(s,P,w0,w1,col,**k):
        c=s.cv(P,70); w=np.linspace(w0,w1,70)*N/2; s.strip(c,w,w,col,**k); return c
    def blade(s,x,y,ang,L,w,col,bend=0.,form='blade',**k):
        n=44; t=np.linspace(0,1,n); a=np.deg2rad(ang)+bend*t**1.3; X=x+np.cumsum(np.cos(a))*L/n; Y=y+np.cumsum(np.sin(a))*L/n; c=np.array([px(p,q) for p,q in zip(X,Y)])
        f=dict(blade=np.minimum(1,.55+t*3)*(1-t)**.6,lance=np.sin(np.pi*t**.72)**.9,spoon=np.where(t<.66,.28+.72*np.sin(np.pi/2*t/.66),np.sqrt(np.clip(1-((t-.66)/.34)**2,0,1))))[form]*w*N/2; s.strip(c,f,f,col,**k); return X[-1],Y[-1]
    def leaf(s,x,y,ang,L,w,bend=0.,src='cherry',col=1.,flip=None,trim=(.0,1.)):
        """An engraved leaf laid along a curve: L long, w wide (plant units)."""
        a=pic('m-'+src); al=a[...,3]>.4; xs=np.nonzero(al.any(0))[0]; x0,x1=xs[0]+(105 if src=='cherry' else 0),xs[-1]; ys=np.nonzero(al.any(1))[0]; yc=(ys[0]+ys[-1])/2; hw=(ys[-1]-ys[0])/2
        n=50; t=np.linspace(0,1,n); q=np.deg2rad(ang)+bend*(t**1.2-.0); X=x+np.r_[0,np.cumsum(np.cos(q[1:]))]*L/(n-1); Y=y+np.r_[0,np.cumsum(np.sin(q[1:]))]*L/(n-1); c=np.array([px(p,r) for p,r in zip(X,Y)],np.float32); W=w*U*N/2*1.15+4; b0=np.maximum(np.floor(c.min(0)-W),0).astype(int); b1=np.minimum(np.ceil(c.max(0)+W),N).astype(int)
        if (b1-b0).min()<3: return
        gx,gy=np.meshgrid(np.arange(b0[0],b1[0]),np.arange(b0[1],b1[1])); P=np.stack([gx,gy],-1).reshape(-1,2).astype(np.float32); best=np.full(len(P),1e9,np.float32); T=np.zeros(len(P),np.float32); O=np.zeros(len(P),np.float32)
        for i in range(n-1):
            d=c[i+1]-c[i]; l=np.hypot(*d); e=P-c[i]; v=(e@d)/l/l; lo=-9 if i==0 else 0; hi=9 if i==n-2 else 1; v2=v.clip(lo,hi); r=e-v2[:,None]*d; D=np.hypot(r[:,0],r[:,1]); k=D<best; best[k]=D[k]; T[k]=(i+v2[k])/(n-1); O[k]=(d[0]*e[k,1]-d[1]*e[k,0])/l
        if flip is None: flip=s.r.rand()<.5
        z=(b1[1]-b0[1],b1[0]-b0[0]); u=(T-trim[0])/(trim[1]-trim[0]); mx=(x0+u*(x1-x0)).reshape(z); my=(yc+(-O if flip else O)*hw/(w*U*N/2)).reshape(z); sc=(x1-x0)/(L*U*N); g=a if sc<1.3 else cv2.GaussianBlur(a,(0,0),sc*.38)
        o=cv2.remap(g,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT); s.put(tone(o,col) if not np.isscalar(col) or col!=1 else o,np.s_[b0[1]:b1[1],b0[0]:b1[0]]); return X[-1],Y[-1]
    def head(s,n,x,y,size,rot=0,neck=(.5,1.),flip=False,col=1.,k=.4):
        """A flower from a photo: `neck` (share of the picture) is set on x,y; size is its longer side in plant units."""
        a=art(n); H,W=a.shape[:2]; at=(neck[0]*W,neck[1]*H)
        if flip: a=a[:,::-1]; at=(W-at[0],at[1])
        X,Y=px(x,y); z=size*U*N/max(H,W); t=warp(np.ascontiguousarray(a),X/N,Y/N,z,rot,at=at); s.put(tone(t,col) if not np.isscalar(col) or col!=1 else t,k=k)
    def ground(s,x0=-.2,x1=.2,n=9,cols=((140,172,92),(122,158,80)),h=.10):
        for _ in range(n): x=s.u(x0,x1); s.blade(x,-.01,90-x*150+s.j(16),h*s.u(.5,1.2),.009,s.pick(cols),bend=-x*2+s.j(.3))
def shot(P,out,q=62,Z=560):
    """Cuts the page to the plants' box: x -.42..42, y -.02..1.04."""
    b=P.b if hasattr(P,'b') else P; cx=np.nonzero((b[...,3]>.2).sum(0)>3)[0]; cy=np.nonzero((b[...,3]>.2).any(1))[0][0]; z=min(1,.405*U*N/max(N/2-cx[0],cx[-1]-N/2),1.0 if cy>N*(1-1.03*U) else .97); b=cv2.warpAffine(b,np.float32([[z,0,N/2*(1-z)],[0,z,N*(1-z)]]),(N,N),flags=cv2.INTER_AREA) if z<1 else b     # nothing runs off the paper
    x0,x1=int((.5-.42*U)*N),int((.5+.42*U)*N); b=np.pad(b,((60,22),(0,0),(0,0))); g=60+N; b=b[int(g-1.04*U*N):int(g+.02*U*N),x0:x1]; f=np.clip(np.minimum(np.arange(b.shape[1]),np.arange(b.shape[1])[::-1])/(.04*b.shape[1]),0,1)[None,:,None]; b=b*f; b=cv2.resize(b,(Z,int(Z*b.shape[0]/b.shape[1])),interpolation=cv2.INTER_AREA); a=b[...,3:]; c=b[...,:3]/np.maximum(a,1/255)
    from PIL import Image; Image.fromarray(np.dstack([c,a*255]).clip(0,255).round().astype(np.uint8)).save(out,quality=q,method=5,alpha_quality=80)
