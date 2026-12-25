"""The trademarks a pinned specimen has lost, drawn from living animals: the Japanese beetle's white tufts, the stag beetle's jaws, the wheel bug's wheel, the cucumber beetle's twelve spots.
Units as in specs.py: half a body, x out from the midline, y 1 at the head."""
import cv2,numpy as np
from scipy.interpolate import splprep,splev
INK=(30,26,29); Q=3
class Pad:
    def __init__(s,shape,X): s.h,s.w=shape; s.X=X; s.im=np.zeros((s.h*Q,s.w*Q,3),np.uint8); s.im[:]=INK; s.al=np.zeros((s.h*Q,s.w*Q),np.uint8); s.u=(X((1,0))[0]-X((0,0))[0])*Q
    def at(s,p): return np.round(np.array([s.X(q) for q in np.asarray(p,float)])*Q*16).astype(np.int32)
    def poly(s,p,c,mask=None): cv2.fillPoly(s.im,[s.at(p)],tuple(map(float,c)),cv2.LINE_AA,4); cv2.fillPoly(s.al,[s.at(p)],255,cv2.LINE_AA,4)
    def line(s,p,w,c=INK,shut=False): cv2.polylines(s.im,[s.at(p)],shut,tuple(map(float,c)),max(1,round(w*Q)),cv2.LINE_AA,4); cv2.polylines(s.al,[s.at(p)],shut,255,max(1,round(w*Q)),cv2.LINE_AA,4)
    def done(s): r=np.dstack([s.im,s.al]); return cv2.resize(r,(s.w,s.h),interpolation=cv2.INTER_AREA).astype(np.float32)
def curve(p,n=60,shut=False): p=np.array(list(p)+([p[0]] if shut else []),float); t,_=splprep(p.T,s=0,k=min(3,len(p)-1),per=shut); return np.array(splev(np.linspace(0,1,n),t)).T
def tufts(d,hw,**k):       # five along each side, peeping out from under the wing cases: short white hair combed outwards
    R=np.random.RandomState(5)
    for sd in (-1,1):
        for y,g in((-.03,.05),(-.20,-.12),(-.37,-.28),(-.53,-.50),(-.67,-.85)):
            x=sd*(hw(y)-.012); t=np.array([np.cos(g)*sd,np.sin(g)]); n=np.array([-t[1],t[0]])
            hair=[]
            for _ in range(46):
                q=R.uniform(-1,1); o=np.array([x,y])+n*q*.040-t*.012; L=.062*np.sqrt(1-.72*q*q)*R.uniform(.82,1.1); e=o+t*L+n*(q*.012+R.normal(0,.003)); hair.append((o,e))
            for w,c in((3.6,INK),(2.2,(244,239,224))):
                for o,e in hair: d.line([o,e],w,c)
            for o,e in hair[::3]: d.line([o+(e-o)*.15,o+(e-o)*.8],.5,(168,156,134))
def brush(d,hw,**k):       # and two on the tail plate
    R=np.random.RandomState(6)
    for sd in (-1,1):
        for _ in range(70):
            q,r=R.uniform(-1,1),R.rand(); o=np.array([sd*(.135+.055*q),-.875+.02*q*q-.035*r]); e=o+np.array([sd*.012*q,-.042]); d.line([o,e],1.5,(240,235,220) if R.rand()<.7 else (190,180,160))
def jaws(d,hw,c=(104,32,25),**k):   # the male's: a smooth sickle with one tooth inside
    for sd in (-1,1):
        o=curve([(.05,.84),(.185,.95),(.255,1.07),(.262,1.20),(.20,1.325),(.075,1.40)],80); i=curve([(.075,1.40),(.145,1.30),(.172,1.215),(.166,1.175)],24); tooth=curve([(.166,1.175),(.135,1.165),(.098,1.172)],10); t2=curve([(.098,1.172),(.128,1.135),(.146,1.10)],10); j=curve([(.146,1.10),(.115,1.00),(.02,.90)],24); inn=np.concatenate([i,tooth,t2,j]); p=np.concatenate([o,inn])*[sd,1]
        d.line(p,2.6,INK,True); d.poly(p,c); f=np.linspace(0,1,80)[:,None]; core=np.array([inn[::-1][np.argmin(((inn[::-1]-q)**2).sum(1))] for q in o])
        d.poly(np.concatenate([o,(o+(core-o)*(.42 if sd>0 else .28))[::-1]])*[sd,1],(66,20,18))
        for q in np.linspace(.12,.95,34):
            n=int(q*79); d.line(np.array([o[n],o[n]+(core[n]-o[n])*(.62+.12*np.sin(n))])*[sd,1],.65,(40,14,15))
        z=o+(core-o)*.60; d.line(z[14:62]*[sd,1],1.9,(188,98,78)); d.line(z[24:44]*[sd,1],1.2,(238,190,168))
def wheel(d,hw,**k):       # the crest over the thorax, leaning right so that its teeth can be counted
    cy,r=.60,.30; A=np.linspace(np.pi*.50,-np.pi*.50,10); at=lambda f,t: np.stack([-.045+r*f*np.cos(t),cy+.02*np.cos(t)+r*f*np.sin(t)],-1); R=np.random.RandomState(3); px=d.u/Q
    a=np.linspace(np.pi*.56,-np.pi*.56,160); rim=at(1.,a); base=curve([rim[-1],(-.055,cy-.16),(-.03,cy),(-.055,cy+.16),rim[0]],40); p=np.concatenate([rim,base[1:-1]])
    teeth=[(at(.93,t),at(1.17,t+R.normal(0,.02))) for t in A]
    for o,e in teeth: d.line([o,e],.040*px,INK); d.line([e,e+[.001,0]],.050*px,INK)
    d.line(p,2.8,INK,True); d.poly(p,(121,112,104))
    for o,e in teeth: d.line([o,e],.029*px,(110,101,94)); d.line([e,e+[.001,0]],.038*px,(88,80,76)); q=e+[-.007,.009]; d.line([q,q+[.001,0]],.012*px,(196,188,176))
    for f0,f1,c in((.0,.86,(108,99,92)),(.0,.70,(94,85,80)),(.0,.50,(82,72,69))): q=np.concatenate([at(f1,a[8:-8]),base[3:-3]]); d.poly(q,c)          # hollow towards the foot
    d.line(at(.955,a[14:84]),.012*px,(176,167,155))
    for t in np.linspace(np.pi*.5,-np.pi*.5,64):
        j=.5+.5*np.sin(t*37+np.sin(t*9)); lo=t<.1; q=curve([at(.42+.2*j,t+.05),at(.62+.12*j,t+.02),at((.93 if lo else .80)-.06*j,t)],8); d.line(q,.95 if lo else .7,(52,45,44))
    for _ in range(170): t,f=R.uniform(-1.5,1.5),R.uniform(.35,.93); q=at(f,t); d.line([q,q+[.005,.003]],1.0,(190,182,169))
    d.line(base,1.1,(52,46,45))
def under(d,ink):          # keeps what is drawn inside the animal
    return d
def add(kind,shape,hw,X): d=Pad(shape,X); globals()[kind](d,hw); return d.done()
SPOTS=[(.17,.36,.066,.075),(.40,.27,.060,.080),(.185,-.02,.088,.088),(.43,-.10,.070,.090),(.165,-.46,.085,.095),(.37,-.52,.070,.085)]
def spotted(c,yy,xx,base,spots=SPOTS,y1=.545):     # c: the specimen's colours; its wing cases washed clean, then the living pattern
    import engrave as E
    l=E.lum(c); b=np.array(base,np.float32); w=(E.ss(.785,.765,yy))[...,None]; s=.86+.22*np.clip(1-xx/.55,0,1)-.10*E.ss(.40,.58,xx); q=np.clip(b*s[...,None],0,255); c=c*(1-w)+q*w; seam=E.ss(.014,.006,xx)*E.ss(.5,.48,yy)*.75; c=c*(1-seam[...,None])
    j=np.exp(-((yy-.555-.02*(xx/.3)**2)/.011)**2)*E.ss(.40,.34,xx)*.85; c=c*(1-j[...,None])
    pit=np.random.RandomState(2).rand(*xx.shape)>.965; pit=cv2.GaussianBlur(pit.astype(np.float32),(0,0),.8)[...,None]*w; c=c*(1-np.clip(pit*.9,0,.30))
    for x,y,a,h in spots: r=np.hypot((xx-x)/a,(yy-y)/h); k=(E.ss(1.04,.94,r))[...,None]; c=c*(1-k)+np.array((28,22,22),np.float32)*k
    return c
