"""Turn a museum photo of an insect, seen from above, into one of Hatch's drawings: pen outline, hatching that follows the form, flat paint; and the same in pencil.
Everything below works in 'drawing' pixels: head up, the insect's midline at the middle column."""
import cv2, numpy as np
from scipy import ndimage as nd
INK=np.array([30,26,29],np.float32)                                   # rgb
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def lum(c): return c@np.array([.3,.59,.11],np.float32)
def lab(c): return cv2.cvtColor((np.clip(c,0,255)/255).astype(np.float32),cv2.COLOR_RGB2LAB)
def rgb(l): return np.clip(cv2.cvtColor(l.astype(np.float32),cv2.COLOR_LAB2RGB),0,1)*255
def height(m):
    d=nd.distance_transform_edt(m); d=cv2.GaussianBlur(d.astype(np.float32),(0,0),max(2,d.max()*.10)); R=np.maximum(nd.maximum_filter(d[::4,::4],size=max(3,int(d.max()/2))),1); R=cv2.GaussianBlur(cv2.resize(R.astype(np.float32),m.shape[::-1]),(0,0),max(2,d.max()*.3)); t=np.clip(d/np.maximum(R,1),0,1); return np.sqrt(np.clip(1-(1-t)**2,0,1))*R
def shade(m,h):
    gy,gx=np.gradient(cv2.GaussianBlur(h,(0,0),3)); n=np.stack([-gx,-gy,np.full_like(gx,.75)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); L=np.array([-.5,-.55,.67],np.float32); L/=np.linalg.norm(L)
    return np.clip(1-(n@L),0,1.4), n
def xdog(g,s=1.1,k=1.7,p=22,e=.52):
    g=g/255; a=cv2.GaussianBlur(g,(0,0),s); b=cv2.GaussianBlur(g,(0,0),s*k); d=(a-b)*p; return np.clip(-d,0,1)
def hatch(m,h,tone,per=6.5,bow=.55,tilt=.22,seed=0):
    """Lines across the body that bow over its height, thicker where it is darker."""
    H,W=m.shape; y,x=np.mgrid[0:H,0:W].astype(np.float32); r=np.random.RandomState(seed); wob=cv2.resize(r.randn(H//40+2,W//40+2).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*1.1
    u=(y+tilt*x+bow*h+wob)/per; f=np.abs(u-np.round(u))*2; w=np.clip(tone,0,.92); return np.clip((w-f)*per/2/1.1+.5,0,1)*(w>.03)
def draw(c,m,wing=None,per=6.5,flat=.55,line=1.,gloss=.3,seed=1,edges=1.,relief=1.):
    """c: colour picture, m: its outline (0 to 1). Gives (ink rgba, pencil rgba)."""
    M=m>.5; h=height(M)*relief; s,n=shade(M,h); idx=nd.distance_transform_edt(~nd.binary_erosion(M,iterations=2),return_indices=True)[1]; c=c[idx[0],idx[1]].astype(np.float32)
    f=c.astype(np.uint8)
    for _ in range(3): f=cv2.bilateralFilter(f,9,26,7)
    f=f.astype(np.float32); f=f*flat+cv2.GaussianBlur(c,(0,0),.8)*(1-flat); g=lum(cv2.GaussianBlur(c,(0,0),.7))
    fine=xdog(g,1.2)*edges; coarse=xdog(g,2.6,1.7,16)*edges; e=np.clip(np.maximum(fine*.55,coarse*.85),0,1)*M
    tone=np.clip((s-.34)*.95,0,.8); hh=hatch(M,h,tone,per,seed=seed); hh=np.maximum(hh,hatch(M,-h,np.clip((s-.82)*1.3,0,.5),per,.4,-.5,seed+1)*.8)
    paint=f*(1.06-.30*ss(.25,1.05,s))[...,None]; spec=np.clip(n@(np.array([-.32,-.4,.86],np.float32)/1.0),0,1)**24*gloss; paint=paint+(255-paint)*spec[...,None]
    d=nd.distance_transform_edt(np.pad(M,2))[2:-2,2:-2]; lw=(1.5+1.7*ss(.3,1.,cv2.GaussianBlur(s.astype(np.float32),(0,0),5)))*line; out=np.clip(lw-d+.5,0,1)*M
    k=1-(1-hh*.62)*(1-e*.8)*(1-out*.93); ink=paint*(1-k[...,None])+INK*k[...,None]; A=np.clip(cv2.GaussianBlur(m.astype(np.float32),(0,0),.7),0,1)
    # pencil: the same lines, plus hatching for the colour's own darkness
    r=np.random.RandomState(seed+9); grain=.72+.28*cv2.GaussianBlur(r.rand(*M.shape).astype(np.float32),(0,0),.9)*2; dk=1-lum(f)/255; t2=np.clip(.75*(dk-.22)+.45*(s-.4),0,.72); ph=hatch(M,h,t2,per*1.12,.35,.75,seed+3); pa=1-(1-ph*.50)*(1-e*.62)*(1-out*.8)
    pen=np.concatenate([np.full(c.shape,68,np.float32)+[0,-3,2],(pa*grain*A*255)[...,None]],-1)
    return np.concatenate([ink,A[...,None]*255],-1), np.clip(pen,0,255)
def limb(shape,pts,w,colour,seed=0,hair=0):
    """A jointed leg or feeler: tapering segments with a dark edge and a lit side. pts: joints in pixels; w: half widths at the joints."""
    H,W=shape; Q=4; a=np.zeros((H*2,W*2),np.uint8); 
    return a
