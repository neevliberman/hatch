"""The burin: a picture made of separate pen strokes over a wash, the way the wings of the 3D insects are made.
Each stroke follows the real grain (veins, silk, the turn of a body) and swells where the subject is dark, so the detail of the specimen is in the lines themselves.
There is no drawn outline: an edge is where strokes end, with a thin contour that thickens only on the side away from the light."""
import cv2,numpy as np,subprocess,os
from scipy import ndimage as nd
from scipy.ndimage import map_coordinates as mc
INK=np.array([30,24,26],np.float32); HERE=os.path.dirname(os.path.abspath(__file__)); TMP='/tmp/burin/t/'; os.makedirs(TMP,exist_ok=True)
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
G=lambda a,s: cv2.GaussianBlur(a,(0,0),s)
def lab(c): return cv2.cvtColor((c/255).astype(np.float32),cv2.COLOR_RGB2LAB)
def rgb(l): return cv2.cvtColor(l.astype(np.float32),cv2.COLOR_LAB2RGB)*255
def fill(c,m,it=2):
    """Carries the colours past the edge, so that nothing of the background shows in blurs."""
    e=nd.binary_erosion(m,iterations=it); i=nd.distance_transform_edt(~e,return_indices=True)[1]; return c[i[0],i[1]]
def mb(a,m,s):
    """Blur that knows where the subject ends."""
    w=G(m.astype(np.float32),s); w=np.maximum(w,1e-3); return G(a*(m if a.ndim==2 else m[...,None]).astype(np.float32),s)/(w if a.ndim==2 else w[...,None])
def grain(l,m,s,big):
    """Direction of the lines in the picture (radians) and how clear it is, smoothed as double angles."""
    g=G(l,s); gx=cv2.Scharr(g,cv2.CV_32F,1,0); gy=cv2.Scharr(g,cv2.CV_32F,0,1); e=nd.binary_erosion(m,iterations=int(3*s+3)); gx=gx*e; gy=gy*e
    c2=G(gy*gy-gx*gx,big); s2=G(-2*gx*gy,big); n=G(gx*gx+gy*gy,big)+1e-6; return np.arctan2(s2,c2)/2,np.hypot(c2,s2)/n
def field(t): return np.dstack([np.cos(t),np.sin(t)]).astype(np.float32)
def strokes(t,tone,sep,m,mt=.05,seed=1,ml=14,wander=.02):
    H,W=m.shape; k=f'{TMP}{os.getpid()}'; field(t).tofile(k+'d'); tone.astype(np.float32).tofile(k+'t'); (sep if np.ndim(sep) else np.full((H,W),sep)).astype(np.float32).tofile(k+'s'); (m*255).astype(np.uint8).tofile(k+'m')
    r=subprocess.run([HERE+'/trace',str(W),str(H),k+'d',k+'t',k+'s',k+'m',k+'o',str(mt),str(seed),str(ml),str(wander)],capture_output=True,text=True); out=[np.array(l.split()[1:],np.float32).reshape(-1,2) for l in open(k+'o')]
    for e in 'dtsmo': os.remove(k+e)
    return out
def lay(shape,L,width,seed=1,taper=14,S=3,rough=.12):
    """Draws the strokes: polygons whose two sides are the pen's pressure, pointed at both ends."""
    H,W=shape; im=np.zeros((H*S,W*S),np.uint8); r=np.random.RandomState(seed)
    for p in L:
        n=len(p)
        if n<3: continue
        w=mc(width,[p[:,1],p[:,0]],order=1,mode='nearest'); d=np.gradient(p,axis=0); l=np.maximum(np.hypot(d[:,0],d[:,1]),1e-3); nx,ny=-d[:,1]/l,d[:,0]/l; s=np.cumsum(l); e=np.minimum(s,s[-1]-s)
        q=np.interp(np.arange(n),np.arange(0,n+12,12),1+rough*r.randn(len(np.arange(0,n+12,12)))); w=w*q*np.clip(e/taper,0,1)**.7; w=np.convolve(np.pad(w,2,'edge'),np.ones(5)/5,'valid')/2
        a=np.stack([p[:,0]+nx*w,p[:,1]+ny*w],1); b=np.stack([p[:,0]-nx*w,p[:,1]-ny*w],1); P=np.concatenate([a,b[::-1]]); cv2.fillPoly(im,[((P+.5)*S*16).astype(np.int32)],255,cv2.LINE_AA,4)
    return cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def ridges(l,m,ss_,sign=1):
    """How much a thin line, lighter (1) or darker (-1) than its surroundings, runs through each point."""
    o=np.zeros_like(l)
    for s in ss_:
        g=G(l,s); xx=cv2.Sobel(g,cv2.CV_32F,2,0,ksize=5)/16; yy=cv2.Sobel(g,cv2.CV_32F,0,2,ksize=5)/16; xy=cv2.Sobel(g,cv2.CV_32F,1,1,ksize=5)/16; d=np.sqrt(((xx-yy)/2)**2+xy**2); e=-(xx+yy)/2*sign+d; f=np.abs(-(xx+yy)/2*sign-d); o=np.maximum(o,np.clip(e-f*.6,0,None)*s**1.6)
    return o*m
def contour(m,light,w0,w1,S=3,seed=3):
    """The edge: broken and fine toward the light, firm on the far side. light: unit vector toward the light, on the page."""
    g=G(m.astype(np.float32),1.4); C,_=cv2.findContours((cv2.resize(g,None,fx=2,fy=2,interpolation=cv2.INTER_LINEAR)>.5).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); H,W=m.shape; im=np.zeros((H*S,W*S),np.uint8); r=np.random.RandomState(seed)
    for c in C:
        p=c[:,0].astype(np.float32)/2-.25
        if len(p)<60: continue
        k=np.exp(-np.linspace(-2,2,9)**2); k/=k.sum(); p=np.stack([np.convolve(np.pad(p[:,j],4,'wrap'),k,'valid') for j in(0,1)],1); d=np.roll(p,-3,0)-np.roll(p,3,0); l=np.maximum(np.hypot(*d.T),1e-3); n=np.stack([d[:,1],-d[:,0]],1)/l[:,None]
        i=(p-n*3).round().astype(int).clip(0,[W-1,H-1]); s=np.where(m[i[:,1],i[:,0]]>0,1,-1); s=np.sign(nd.uniform_filter1d(s.astype(float),41,mode='wrap')+1e-3); n=n*s[:,None]; f=-(n@np.array(light,np.float32)); f=nd.uniform_filter1d(f,15,mode='wrap')
        q=nd.gaussian_filter1d(r.randn(len(p)),14,mode='wrap')*3; w=(w0+(w1-w0)*ss(-.5,.9,f))*(1+.28*q); w=np.clip(w,.0,None); a=p+n*.3; b=p-n*w[:,None]
        for k in range(0,len(p),1): j=(k+1)%len(p); cv2.fillConvexPoly(im,(np.array([a[k],a[j],b[j],b[k]])*S*16+8*S).astype(np.int32),255,cv2.LINE_8,4)
    return cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def finish(wash,ink,m,edge=.8,inkc=INK):
    a=np.clip(G(m.astype(np.float32),edge)*1.0,0,1); K=np.clip(ink,0,1)[...,None]; c=wash*(1-K)+inkc*K; return np.dstack([c.clip(0,255),np.maximum(a,0)*255]).astype(np.uint8)
def show(im,out,bg=(251,243,228),box=None,z=1):
    x=im.astype(np.float32); a=x[...,3:]/255; c=(x[...,:3]*a+np.array(bg)*(1-a)).clip(0,255).astype(np.uint8); 
    if box: c=c[box[1]:box[3],box[0]:box[2]]
    if z!=1: c=cv2.resize(c,None,fx=z,fy=z,interpolation=cv2.INTER_AREA if z<1 else cv2.INTER_CUBIC)
    cv2.imwrite(out,c[...,::-1],[1,94])
def read(n,z=1.):
    a=cv2.imread(f'/tmp/burin/{n}.png',-1); c=a[...,2::-1].astype(np.float32); m=a[...,3]
    if z!=1: c=cv2.resize(c,None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC if z>1 else cv2.INTER_AREA); m=cv2.resize(m,(c.shape[1],c.shape[0]),interpolation=cv2.INTER_LINEAR)
    return c.clip(0,255),G(m.astype(np.float32),1.2)>127
