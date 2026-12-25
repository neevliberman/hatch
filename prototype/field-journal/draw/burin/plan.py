"""python planb.py out: the prairie dock behind a search plan, cut open from flowers to taproot, engraved (see README of draw/burin). Same layers and names as the first version, drawn at 500 px a unit."""
import sys,os,json; sys.path[:0]=['/tmp/plan','/tmp/fl','/tmp/burin','/tmp/ink']
import cv2,numpy as np
from PIL import Image
from plib import *
import plib as PL
from dock import dock
import animals as A_,lens as LN
P=500; X0,X1,Y0,Y1=-3.5,3.5,-1.55,2.75; W,H=3500,2150
PL.N=3500; PL.px=lambda x,y:((x-X0)*P,(Y1-y)*P); PX=PL.px
g=lambda x:.03*np.sin(np.asarray(x)*1.3+.4)+.012*np.sin(np.asarray(x)*3.7+1)
class Pg(Plant):
    def __init__(s,seed): s.b=np.zeros((3500,3500,4),np.float32); s.r=np.random.RandomState(seed)
    def img(s,a,x,y,k,ang,at,sq=1.,bend=0.,k2=.5):
        """Pastes a picture: its point `at` on x,y, k times its size, turned, narrowed across (sq), bent along its length."""
        a=a.astype(np.float32).copy()
        if a[...,3].max()>1.5: a[...,3]/=255; a[...,:3]*=a[...,3:]
        h,w=a.shape[:2]; 
        if k<.8: a=G(a,.36/k)
        R=int(np.hypot(h,w)*k)+20; X,Y=PX(x,y); x0,y0=int(X)-R,int(Y)-R; gy,gx=np.mgrid[0:2*R,0:2*R].astype(np.float32); u=(gx+x0-X)/k; v=(gy+y0-Y)/k; c,q=np.cos(np.deg2rad(ang)),np.sin(np.deg2rad(ang)); p=u*c-v*q; o=u*q+v*c     # ang: anticlockwise from east
        if bend: o=o-bend*w*(np.clip(p/w,0,2)**2)
        t=cv2.remap(a,(p+at[0]).astype(np.float32),(o/sq+at[1]).astype(np.float32),cv2.INTER_LINEAR if k<.8 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT).clip(0,255); t[...,3]=t[...,3].clip(0,1); t[...,:3]=np.minimum(t[...,:3],t[...,3:]*255); a0,b0=max(0,x0),max(0,y0); a1,b1=min(3500,x0+2*R),min(3500,y0+2*R); s.put(t[b0-y0:b1-y0,a0-x0:a1-x0],np.s_[b0:b1,a0:a1],k2)
def pale(b,k,to=(246,238,214)): b=b.copy(); b[...,:3]=b[...,:3]*(1-k)+b[...,3:]*np.array(to,np.float32)*k; return b
LV=[((.34,.44),.86,37,1,.80,.34),((-.30,.50),.92,-27,0,.72,.30),((-.10,.56),1.04,-9,0,.80,.22),((.18,.52),1.00,14,1,.86,.18),((.40,.27),.90,52,1,.74,.10),((-.42,.30),.92,-44,1,.70,.08),((.05,.40),1.08,3,0,.86,0)]
STALK=[(.03,0),(.0,.8),(.07,1.5),(.05,2.0),(.10,2.32)]; TW=[([(.06,1.72),(.2,1.92),(.33,2.02)],.075),([(.05,1.95),(-.1,2.12),(-.23,2.2)],.08),([(.08,2.15),(.2,2.3),(.27,2.42)],.07),([(.10,2.32),(.06,2.45),(.04,2.55)],.08)]
FL=[(t[0][-1],t[1]*2.2) for t in TW]
def tube(s,pts,w0,w1,col,**k): c=s.cv(pts,90); w=np.linspace(w0,w1,90)*P; s.strip(c,w,w,col,**k)
def ball(s,x,y,rad,col,dry):
    n=64; t=np.linspace(0,2*np.pi,n,endpoint=False)
    for ring,(m,q) in enumerate(((9,1.),(7,.62),(1,.34))):      # overlapping bracts
        for i in range(m): a=2*np.pi*(i+.5*(ring%2))/m+.3; d=rad*(.55 if ring==0 else .28 if ring==1 else 0); s.blade(x+np.cos(a)*d*.35,y+np.sin(a)*d*.35,np.rad2deg(a),rad*(.72 if ring<2 else .5),rad*(.8 if not dry else .55)/3.5,np.array(col)*(1.04-.08*ring),form='lance',sep=3.)
def plant(dry):
    lv=Pg(4); st=Pg(5); stemc=(158,170,108) if not dry else (168,132,92); L=[dock(i,dry) for i in range(4)]
    for k,(at,size,a,fl,nw,bk) in enumerate(LV):
        one=Pg(k); an=np.deg2rad(a); foot=(at[0],at[1]); tube(one,[(at[0]*.24,-.02),(at[0]*.52,at[1]*.5),foot],.021,.014,stemc,sep=3.4); im=L[k%4][::-1] if fl else L[k%4]; one.img(im,*foot,size*P/900,90-a,(90,im.shape[0]/2),sq=nw*1,bend=(.10 if a>0 else -.10)*(abs(a)/40+.15)); lv.b=over(lv.b*(1-.35*np.minimum(1,cv2.GaussianBlur(cv2.warpAffine(one.b[...,3],np.float32([[1,0,5],[0,1,8]]),(3500,3500)),(0,0),6)))[...,None]*np.array([1,1,1,0],np.float32)+lv.b*np.array([0,0,0,1],np.float32),pale(one.b,bk))
    sc=(166,150,98) if not dry else (150,116,82); tube(st,STALK,.024,.013,sc,sep=3.4)
    for t,w in TW: tube(st,t,.011,.008,sc,sep=3.)
    for (x,y),w in FL+[((.17,1.80),.05),((-.13,2.08),.045)]: ball(st,x,y,.062,(128,156,92) if not dry else (120,92,68),dry)
    return lv.b,st.b
def grass(dry,seed=6):
    s=Pg(seed); r=s.r; C=[(206,176,116),(192,158,98),(220,194,142)] if dry else [(150,172,104),(132,158,92),(170,186,122)]
    for lay_,n,pal in((0,430,.42),(1,380,.14)):
        t=Pg(seed+lay_)
        for x in np.sort(r.uniform(X0,X1,n)):
            far=min(1,max(0,abs(x)-.35)/1.1); h=r.uniform(.06,.17)+far*r.uniform(0,.52 if not dry else .42)*(1 if lay_ else 1.15); t.blade(x,float(g(x))-.03,90+r.uniform(-15,15),h,r.uniform(.0042,.0068),C[r.randint(3)],bend=r.uniform(-.9,.9),sep=2.6,edge=.8)
        s.b=over(s.b,pale(t.b,pal))
    return s.b
def soil():
    r=np.random.RandomState(8); a=pic('m-soil0')[...,:3]; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); wx=xx/P+X0; wy=Y1-yy/P; big=np.zeros((H,W,3),np.float32); w_=np.zeros((H,W,1),np.float32)
    for j in range(2):
        for i in range(5):
            t=np.ascontiguousarray(np.rot90(a,r.randint(4))); m=np.zeros((1200,1200),np.float32); m[110:-110,110:-110]=1; m=(G(m,34)[...,None]+1e-4)**6; ox,oy=i*850-300,1250+j*760; a0,b0=max(0,ox),max(0,oy); a1,b1=min(W,ox+1200),min(H,oy+1200); q=np.s_[b0-oy:b1-oy,a0-ox:a1-ox]; big[b0:b1,a0:a1]+=t[q]*m[q]; w_[b0:b1,a0:a1]+=m[q]
    big/=w_+1e-9; gx=g(wx).astype(np.float32); on=np.clip((gx-wy)*P+.5,0,1); D=np.clip(-wy/1.55,0,1); n=lambda s,k:cv2.resize(G(np.random.RandomState(k).randn(H//8,W//8).astype(np.float32),s/8)*s/8*3.5,(W,H),interpolation=cv2.INTER_CUBIC)
    v=(.80-.20*D+.04*n(110,3))[...,None]; tone=np.array([242,220,182],np.float32)*(1-D[...,None])+np.array([204,166,126],np.float32)*D[...,None]; S=flat(big*(1-v)+tone*v,on)
    e=np.exp(-((wy-gx)*P/2.)**2)[...,None]; dk=(np.exp(-np.clip(gx-wy,0,9)/.05)*.28*on)[...,None]; S[...,:3]=S[...,:3]*(1-dk)+np.array([96,66,46],np.float32)*dk*S[...,3:]; S[...,:3]=S[...,:3]*(1-e)+INK*e; S[...,3]=np.maximum(S[...,3],e[...,0])
    s=Pg(1); s.b[:H]=S
    for k in range(58):
        x,z=r.uniform(X0,X1),r.uniform(Y0+.05,-.2)
        if abs(x)<.44+.1*z and z>-1.35: continue
        a_=r.uniform(.018,.05); n_=int(a_*P*1.5)+8; Y,X=np.mgrid[-n_:n_,-n_:n_].astype(np.float32); th=np.arctan2(Y,X); rr=np.hypot(X,Y*1.35)/(a_*P*(1+.10*np.sin(3*th+x)+.06*np.sin(5*th+z*9))); m=rr<1; f=np.clip((X*.5+Y*1.1)/(a_*P),-1,1); T=ss(-.35,1,f)*m; L=lay(m.shape,strokes(np.full_like(T,.9)+.5*(X/(a_*P)).clip(-1,1),T,3.4,m,.12,k,8),3.6*(.1+.6*T),k,8); e_=contour(m,(-.6,-.8),1,2.4,seed=k); i=(1-(1-L*.8)*(1-e_))[...,None]; c=np.array([(204,190,168),(188,170,146),(210,198,180)][k%3],np.float32)*(1.05-.2*f[...,None]); t=flat((c*(1-i)+INK*i).clip(0,255),np.clip((1-rr)*a_*P+.5,0,1)); X_,Y_=[int(q) for q in PX(x,z)]
        if n_<X_<W-n_ and Y_+n_<H: s.put(t,np.s_[Y_-n_:Y_+n_,X_-n_:X_+n_],.5)
    ro=(190,152,110)
    for i,q in enumerate(([(-.1,-.25),(-.42,-.42),(-.74,-.40),(-1.05,-.62),(-1.5,-.70)],[(.12,-.4),(.44,-.6),(.62,-.95),(.96,-1.1),(1.2,-1.4)],[(-.08,-.75),(-.34,-1.0),(-.42,-1.4),(-.7,-1.65)],[(.1,-.2),(.4,-.25),(.7,-.36),(1.2,-.33),(1.7,-.45)],[(-.70,-.41),(-.85,-.30),(-1.1,-.28)],[(.62,-.95),(.55,-1.2),(.60,-1.5)])): tube(s,q,(.030 if i<4 else .012),.004,ro,sep=3.2,dark=.8)
    # taproot: skin outside, pale fibres where it is cut
    def body(L,R_,col,sep,seed,kw):
        ys=np.linspace(0,1,120); l=s.cv(L,120); q=s.cv(R_,120); c=(l+q)/2; w=np.hypot(*(q-l).T)/2; s.strip(c,w,w,col,sep=sep,**kw)
    o_=[(-.20,.03),(-.215,-.12),(-.20,-.4),(-.165,-.7),(-.12,-1.0),(-.07,-1.3),(-.03,-1.7)]; i_=[(.19,.03),(.21,-.12),(.205,-.4),(.18,-.7),(.14,-1.0),(.09,-1.3),(.05,-1.7)]; body(o_,i_,(176,134,96),4.2,1,dict(dark=.9,edge=2.8))
    c=[(-.13,-.02),(-.15,-.2),(-.145,-.45),(-.115,-.72),(-.07,-.98),(-.015,-1.12)]; d=[(.125,-.02),(.145,-.2),(.135,-.45),(.10,-.75),(.055,-1.0),(-.005,-1.12)]; body(c,d,(238,222,184),4.4,2,dict(dark=.42,edge=1.8))
    for y in np.linspace(-.1,-1.4,26):                          # rings of the bark
        for sd in(-1,1):
            a_=np.interp(-y,[.12,.4,.7,1.0,1.3,1.7],[.215,.2,.17,.13,.08,.03]); b_=np.interp(-y,[.02,.2,.45,.72,.98,1.12],[.128,.15,.142,.11,.065,0]); q=np.array([PX(sd*a_*.98,y),PX(sd*(a_+b_)/2,y-.014),PX(sd*b_*1.03,y-.006)]); im=lay((H,W)[:0] or (60,140),[np.stack([np.interp(np.linspace(0,2,20),[0,1,2],q[:,j]) for j in(0,1)],1).astype(np.float32)-(q.min(0)-[20,20]).astype(int)],np.full((60,140),1.7,np.float32),int(abs(y)*99),6); x_,y_=(q.min(0)-[20,20]).astype(int); z=s.b[y_:y_+60,x_:x_+140]; z[...,:3]=z[...,:3]*(1-im[...,None]*.75)+INK*im[...,None]*.75
    return s.b
TUN=[(-.05,.0),(-.04,-.10),(.0,-.2),(.015,-.3),(.005,-.4),(-.005,-.5),(.005,-.60)]
def tunnel():
    s=Pg(3); c=s.cv(TUN,120); w=np.interp(np.linspace(0,1,120),np.linspace(0,1,7),[.03,.036,.058,.076,.078,.07,.02])*P; s.strip(c,w,w,(150,108,76),sep=4.,dark=1.0,edge=2.4,shade=1.1); return s.b
def animal(n,S=1.6,grade=None,pre=None,**o):
    z=dict(np.load(f'/tmp/sp/cut/{n}.npz')); c,m=z['c'],z['m'].copy()
    if pre: m=pre(m)
    if grade is not None: c=(c.astype(np.float32)*np.array(grade[::-1],np.float32)).clip(0,255).astype(np.uint8)
    os.makedirs('/tmp/cut/cut',exist_ok=True); np.savez('/tmp/cut/cut/pl-x.npz',c=c,m=m); a,_,_=A_.animal('pl-x',S=S,**{**dict(sep=4.4),**o}); os.remove('/tmp/cut/cut/pl-x.npz'); a=np.asarray(a).clip(0,255).astype(np.uint8); y,x=np.nonzero(a[...,3]>8); return a[y.min():y.max()+1,x.min():x.max()+1]
def cat2(m): h,w=m.shape; cv2.fillPoly(m,[(np.array([(.40,.44),(.62,.26),(.72,.08),(.85,-.05),(1.05,-.05),(1.05,.05),(.93,.05),(.82,.16),(.70,.40),(.55,.53),(.45,.55)])*(w,h)).astype(np.int32)],0); return m
def nostem(m):
    """Only petals and disc: the stem in the photo is not this plant's."""
    c=np.load('/tmp/sp/cut/fl2.npz')['c']; h=cv2.cvtColor(c,cv2.COLOR_BGR2HSV); H_,W_=m.shape; Y,X=np.mgrid[0:H_,0:W_]; k=(m>127)&(((h[...,0]>19)&(h[...,0]<33)&(h[...,1]>150)&(h[...,2]>130))|(np.hypot(X-.42*W_,Y-.38*H_)<.17*W_)); k=nd.binary_closing(nd.binary_opening(k,iterations=2),iterations=3); l,n=nd.label(k); k=l==1+np.argmax(np.bincount(l.ravel())[1:]); return (nd.binary_fill_holes(k)*255).astype(np.uint8)
def turned(a,size,ang):
    """Turned to lie as in the scene, `size` units long, three times the pixels it is shown at on a phone."""
    b=a.astype(np.float32); b[...,3]/=255; b[...,:3]*=b[...,3:]; h,w=b.shape[:2]; k=min(1,size*P*1.6/max(h,w)); R=int(np.hypot(h,w)*k)+8; b=G(b,.36/k) if k<.8 else b; M=cv2.getRotationMatrix2D((w/2,h/2),ang,k); M[:,2]+=[R/2-w/2,R/2-h/2]; t=cv2.warpAffine(b,M,(R,R),flags=cv2.INTER_AREA).clip(0,255); y,x=np.nonzero(t[...,3]>.03); t=t[y.min():y.max()+1,x.min():x.max()+1]; return t,[size*t.shape[1]/(k*max(h,w)),size*t.shape[0]/(k*max(h,w))]
def pellets(seed,n,w,h,s0,s1):
    r=np.random.RandomState(seed); b=np.zeros((h,w,4),np.float32); Lp=[]
    for _ in range(n): a=r.randn()*.36; Lp.append((np.clip(w/2+a*w*.5,20,w-20),h-16-r.rand()**1.3*(h-44)*np.exp(-(a/.34)**2)))
    for i,(x,y) in enumerate(sorted(Lp,key=lambda p:p[1])):
        s=r.uniform(s0,s1); n_=int(s*1.4)+4; Y,X=np.mgrid[-n_:n_,-n_:n_].astype(np.float32); t=r.uniform(0,3.14); u=X*np.cos(t)+Y*np.sin(t); v=-X*np.sin(t)+Y*np.cos(t); th=np.arctan2(v,u); rr=np.hypot(u/s,v/(s*r.uniform(.68,.85)))/(1+.07*np.sin(4*th+i)); m=np.clip((1-rr)*s+.5,0,1); f=np.clip((X*.6+Y)/s,-1,1); c=np.array([112,78,52],np.float32)*r.uniform(.74,1.15)*(1.14-.42*f[...,None]); hh=np.clip(.5-np.abs((v/2.6)%1-.5)*2+.30*f,0,1)*(f>-.45); k=np.clip(hh*1.1+(rr>1-2.0/s)*(.45+.5*(f>0)),0,1)[...,None]*.85; im=flat(c*(1-k)+INK*k,m); x_,y_=int(x)-n_,int(y)-n_
        if y_<0 or x_<0 or x_+2*n_>w or y_+2*n_>h: continue
        q=b[y_:y_+2*n_,x_:x_+2*n_]; b[y_:y_+2*n_,x_:x_+2*n_]=over(q,im)
    return b
def lens():
    """Through the glass: the hole at the foot of a leaf stalk, with droppings under it."""
    p=PL; keep=(p.N,p.px); n=1040; p.N=n; p.px=lambda x,y:((.5+x)*n,(.5-y)*n); s=Plant(2); s.b=np.zeros((n,n,4),np.float32); bg=np.broadcast_to(np.array([240,236,210],np.float32),(n,n,3)); s.b=flat(bg,np.ones((n,n),np.float32))
    c=s.cv([(-.36,.6),(-.24,.2),(-.16,-.15),(-.10,-.6)],160); w=np.linspace(118,150,160); s.strip(c,w,w,(166,186,118),sep=7.,dark=.72,edge=4.)
    for j in(-.62,-.3,.05,.4,.7): d=np.gradient(c,axis=0); l=np.hypot(*d.T); c2=c+np.stack([-d[:,1]/l,d[:,0]/l],1)*(w*j)[:,None]; s.strip(c2,np.full(160,2.6),np.full(160,2.6),(208,216,160),sep=9,edge=1.)
    Y,X=np.mgrid[0:n,0:n].astype(np.float32); hx,hy=c[92]; hx+=8; rr=np.hypot((X-hx)/62,(Y-hy)/78)*(1+.03*np.sin(np.arctan2(Y-hy,X-hx)*5+1)); th=np.arctan2(Y-hy,X-hx)
    rim=ss(1.42,1.30,rr); T=(.35+.35*np.cos(th+2.2))*(rr<1.36)*(rr>.98); L_=lay((n,n),strokes(th+np.pi/2,T,6.,(rr<1.36)&(rr>.98),.08,4,12),6*(.1+.6*T),4,10); col=np.array([176,142,92],np.float32); k=L_[...,None]*.85; s.b=over(s.b,flat(col*(1-k)+INK*k,rim)); e=np.clip(3.2-np.abs(rr-1.36)*66,0,1)*.8; s.b[...,:3]=s.b[...,:3]*(1-e[...,None])+INK*e[...,None]
    inn=np.clip((1-rr)*62+.5,0,1); f=np.clip(((X-hx)*.4+(Y-hy)*.9)/78,-1,1); T=np.clip(.80-.45*f,0,1)*(rr<1); L_=lay((n,n),strokes(th+np.pi/2,T,6.,rr<1,.1,5,12),6*(.15+.75*T),5,8); k=L_[...,None]*.95; s.b=over(s.b,flat(np.array([104,70,48],np.float32)*(1-k)+INK*k,inn))
    pl=pellets(7,34,330,240,17,25); y_,x_=int(hy)+92,int(hx)-150; z=s.b[y_:y_+240,x_:x_+330]; s.b[y_:y_+240,x_:x_+330]=over(z,pl)
    p.N,p.px=keep; d=np.hypot(X-n/2+.5,Y-n/2+.5); m=np.clip(.488*n-d+.5,0,1); a=s.b; a=np.dstack([a[...,:3]*m[...,None],m]); q=np.maximum(np.clip(5-np.abs(d-.484*n),0,1),.7*np.clip(1.6-np.abs(d-.497*n),0,1)); a=over(a,flat(np.broadcast_to(INK,(n,n,3)),q)); return cv2.resize(a,(400,400),interpolation=cv2.INTER_AREA)
def save(out,n,a,q=80):
    c=a[...,:3]/np.maximum(a[...,3:],1/255); Image.fromarray(np.dstack([c,a[...,3]*255]).clip(0,255).round().astype(np.uint8)).save(f'{out}/{n}.webp',quality=q,method=5,alpha_quality=80)
def layer(out,n,a,o,z=1.,q=76):
    a=a[:H]; y,x=np.nonzero(a[...,3]>.02); x0,x1,y0,y1=x.min(),x.max()+1,y.min(),y.max()+1; o[n]=[round(float(v),4) for v in (X0+x0/P,Y1-y0/P,(x1-x0)/P,(y1-y0)/P)]; c=a[y0:y1,x0:x1]
    if z<1: c=cv2.resize(c,None,fx=z,fy=z,interpolation=cv2.INTER_AREA)
    save(out,n,c,q)
def main(out,only=None):
    os.makedirs(out,exist_ok=True); f=f'{out}/plan.json'; J=json.load(open(f)) if os.path.exists(f) else dict(box=[X0,Y0,X1,Y1],layer={},size={},flowers=[[*p,s_] for p,s_ in FL]); L,o=J['layer'],J['size']; do=lambda n: not only or n in only
    if do('ground'): layer(out,'ground',soil(),L,.8,66)
    if do('tunnel'): layer(out,'tunnel',tunnel(),L)
    for dry in(0,1):
        t='-dry' if dry else ''
        if do('leaves'): a,b=plant(dry); layer(out,'leaves'+t,a,L); layer(out,'stalk'+t,b,L)
        if do('grass'): layer(out,'grass'+t,grass(dry),L,.8,68)
    if do('deadstalk'): s=Pg(5); tube(s,[(-.04,-.01),(-.24,.10),(-.40,.21),(-.485,.33)],.018,.013,(172,140,98),sep=3.4); layer(out,'deadstalk',s.b,L)
    K=dict(dead=lambda:turned(animal('dead',2.,(1.02,1.02,.92),base=.02,gain=.6,lo=34,sat=.85),.62,0),young=lambda:turned(animal('cat2',1.6,(1.1,1.05,1.),cat2,sat=1.),.42,-88),grub=lambda:turned(animal('grub',1.5,sat=.9),.44,-92),pupa=lambda:turned(animal('pupa',1.5,(1.5,1.2,1.05),lo=20),.34,-70),moth=lambda:turned(animal('moth',1.6,(1.15,1.08,1.)),.50,8),flower=lambda:turned(animal('fl2',2.2,(1.,1.,1.),nostem,lo=40,base=.02,gain=.5),.34,0))
    for k,h in K.items():
        if do(k): a,z=h(); save(out,k,a); o[k]=[round(v,4) for v in z]
    if do('lens'): a=lens(); save(out,'lens',a); o['lens']=[.49,.49]
    if do('crumbs'): a=pellets(3,210,330,170,9,15); save(out,'crumbs',a); o['crumbs']=[.29,.29*170/330]
    json.dump(J,open(f,'w'),separators=(',',':'))
if __name__=='__main__': main('/tmp/plan/'+sys.argv[1],set(sys.argv[2].split(',')) if len(sys.argv)>2 else None)
