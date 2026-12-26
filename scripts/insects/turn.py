"""An insect built up from its parts as low relief, then lit and engraved: outline, dome, paint, gloss. For animals whose dried specimen has lost its colour or its shape.
Unit: half a body length. y 1 is the head end, -1 the tail end, x out from the midline. Everything is worked at U pixels a unit and shrunk at the end."""
import cv2, numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.interpolate import PchipInterpolator
INK=np.array([30,26,29],np.float32)
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rgb=lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32) if isinstance(h,str) else np.array(h,np.float32)
lin=lambda c: (np.clip(c,0,255)/255)**2.2
out_=lambda c: np.clip(c,0,1)**(1/2.2)*255
def curve(P,n=40,closed=False):
    """a smooth line through the points; a point given as (x,y,1) is a corner"""
    P=[tuple(p) for p in P]
    if closed: P=P+[P[0]]
    cuts=[0]+[i for i in range(1,len(P)-1) if len(P[i])>2]+[len(P)-1]; out=[]
    for a,b in zip(cuts[:-1],cuts[1:]):
        q=np.array([p[:2] for p in P[a:b+1]],float); t=np.concatenate([[0],np.cumsum(np.maximum(np.hypot(*np.diff(q,axis=0).T),1e-6)**.5)])
        if closed and len(cuts)==2: # round and round
            k=3; q=np.concatenate([q[-k-1:-1],q,q[1:k+1]]); t=np.concatenate([[0],np.cumsum(np.maximum(np.hypot(*np.diff(q,axis=0).T),1e-6)**.5)]); lo,hi=t[k],t[-k-1]
        else: lo,hi=t[0],t[-1]
        from scipy.interpolate import Akima1DInterpolator
        f=Akima1DInterpolator(t,q) if len(q)>2 else None; u=np.linspace(lo,hi,n*(b-a)); r=f(u) if f is not None else q[0]+(q[1]-q[0])*((u-lo)/(hi-lo))[:,None]
        out.append(r if a==0 else r[1:])
    return np.concatenate(out)
class Board:
    def __init__(s,x=1.6,top=1.7,foot=1.5,U=520,seed=3):
        s.U=U; s.cx=int(x*U); s.cy=int(top*U); s.W=2*s.cx; s.H=int((top+foot)*U); s.c=np.zeros((s.H,s.W,3),np.float32); s.a=np.zeros((s.H,s.W),np.float32); s.r=np.random.RandomState(seed); s.pen=np.zeros((s.H,s.W),np.float32)
        s.Y,s.X=np.mgrid[0:s.H,0:s.W].astype(np.float32); s.x=(s.X-s.cx)/U; s.y=(s.cy-s.Y)/U; s.n1=s.noise(26); s.n2=s.noise(7); s.n3=s.noise(90)
    def noise(s,k): return cv2.resize(cv2.GaussianBlur(s.r.randn(s.H//k+3,s.W//k+3).astype(np.float32),(0,0),.8),(s.W,s.H),interpolation=cv2.INTER_CUBIC)*1.7
    def px(s,P): P=np.asarray(P,float); return np.stack([s.cx+P[:,0]*s.U,s.cy-P[:,1]*s.U],1)
    def fill(s,P,soft=.8):
        m=np.zeros((s.H,s.W),np.uint8); cv2.fillPoly(m,[np.round(s.px(P)*16).astype(np.int32)],255,cv2.LINE_AA,4); m=m.astype(np.float32)/255; return cv2.GaussianBlur(m,(0,0),soft) if soft else m
    def sym(s,half,**k):
        """a shape given by its right side, top to bottom"""
        c=curve(half,**k); return np.concatenate([c,(c*[-1,1])[::-1]])
    def balloon(s,m,q=4):
        """how far a skin over this outline would swell: 0 at the rim, 1 at the top"""
        ys,xs=np.nonzero(m>.5); y0,y1,x0,x1=max(ys[0]-q,0),ys[-1]+q+1,max(xs.min()-q,0),xs.max()+q+1; small=cv2.resize(m[y0:y1,x0:x1],None,fx=1/q,fy=1/q,interpolation=cv2.INTER_AREA)>.5
        idx=-np.ones(small.shape,int); p=np.nonzero(small); n=len(p[0])
        if n<4: return m*1.
        idx[p]=np.arange(n); I=[np.arange(n)]; J=[np.arange(n)]; V=[np.full(n,4.)]
        pad=np.pad(idx,1,constant_values=-1)
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)): k=pad[p[0]+1+dy,p[1]+1+dx]; g=k>=0; I.append(np.arange(n)[g]); J.append(k[g]); V.append(np.full(g.sum(),-1.))
        u=spsolve(coo_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J))),shape=(n,n)).tocsc(),np.ones(n)); z=np.zeros(small.shape,np.float32); z[p]=u/u.max(); z=cv2.resize(z,(x1-x0,y1-y0),interpolation=cv2.INTER_CUBIC); o=np.zeros_like(m); o[y0:y1,x0:x1]=z; return np.clip(cv2.GaussianBlur(o,(0,0),1.5),0,1)*(m>.02)
    def light(s,m,h,col,gloss=.35,sharp=26,per=6.2,hat=.55,edge=1.,sheen=None,tilt=.22,bow=.55,amb=.42,shadow=.45,drop=.02,line=1.0,box=None):
        """m: outline 0-1; h: height in pixels; col: paint (rgb picture). Lays it on what is there, with its shadow."""
        ys,xs=np.nonzero(m>.004)
        if len(ys)==0: return
        g=24; y0,y1,x0,x1=max(ys.min()-g,0),min(ys.max()+g,s.H),max(xs.min()-g,0),min(xs.max()+g,s.W); C=(slice(y0,y1),slice(x0,x1)); M=m[C]; h=h[C]; col=np.broadcast_to(col,(s.H,s.W,3))[C] if np.ndim(col)>1 else np.broadcast_to(rgb(col),M.shape+(3,))
        gy,gx=np.gradient(cv2.GaussianBlur(h.astype(np.float32),(0,0),1.6)); n=np.stack([-gx,-gy,np.full_like(gx,.8)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
        L=np.array([-.46,-.56,.69],np.float32); L/=np.linalg.norm(L); d=np.clip(n@L,0,1); Hv=L+np.array([0,0,1.]); Hv/=np.linalg.norm(Hv); sp=np.clip(n@Hv,0,1).astype(np.float32); rim=1-n[...,2]
        c=lin(col); lit=amb+(1.22-amb)*d**.9; lit=lit*(1-.28*ss(.55,1.,rim)); c=c*lit[...,None]
        if sheen is not None: c=c*(1+.9*(cv2.GaussianBlur(sp,(0,0),2)**6)[...,None])
        c=c+(1-c)*(gloss*(.46*ss(.968,.996,sp)+.09*sp**8))[...,None]
        c=out_(c); tone=1-lit/1.22; u=(s.Y[C]+tilt*(s.X[C]-s.cx)*np.where(s.X[C]<s.cx,-1,1)+bow*h+s.n1[C]*1.0)/per; f=np.abs(u-np.round(u))*2; t=np.clip((tone-.20)*1.25,0,.8); hh=np.clip((t-f)*per/2.2+.5,0,1)*(t>.03)
        u2=(s.Y[C]-.8*(s.X[C]-s.cx)-bow*.6*h)/per; f2=np.abs(u2-np.round(u2))*2; t2=np.clip((tone-.42)*1.2,0,.5); hh=np.maximum(hh,np.clip((t2-f2)*per/2.2+.5,0,1)*(t2>.03)*.7)
        D=nd.distance_transform_edt(M>.5); lw=(1.6+2.3*ss(.30,.75,cv2.GaussianBlur(tone.astype(np.float32),(0,0),5)))*line*edge; o=np.clip(lw-D+.6,0,1)*(M>.3)
        k=1-(1-hh*hat)*(1-o*.9); c=c*(1-k[...,None])+INK*k[...,None]
        if shadow:
            w=drop*s.U; T=np.float32([[1,0,w*.8],[0,1,w]]); sh=cv2.GaussianBlur(cv2.warpAffine(M,T,M.shape[::-1]),(0,0),max(1.2,w*.55))*shadow; s.c[C]*=(1-sh*(1-M))[...,None]
        A=M[...,None]; s.c[C]=s.c[C]*(1-A)+c*A; s.a[C]=1-(1-s.a[C])*(1-M)
        lm=(col@np.array([.3,.59,.11],np.float32))/255; dk=np.clip(.75*(1-lm-.22)+.6*(tone-.2),0,.72); fp=np.abs(u/1.12-np.round(u/1.12))*2; ph=np.clip((dk-fp)*per/2.2+.5,0,1)*(dk>.03); pa=1-(1-ph*.5)*(1-o*.8); s.pen[C]=s.pen[C]*(1-M)+pa*M
    def part(s,shape,col,H=.2,e=.5,groove=0,ridges=None,pits=None,grain=None,marks=(),ground=None,mott=.05,soft=.8,flat=0,iris=None,bulge=0,rows=None,blister=None,**k):
        """shape: polygon in body units, or a mask. H: height of the dome; e: .5 round, more is flatter at the rim; marks: painted shapes [(polygon or ('spot',x,y,rx,ry,turn) , colour, soft)] mirrored"""
        m=shape if getattr(shape,'shape',(0,))[-1]!=2 else s.fill(shape,soft); b=s.balloon(m)**e
        if flat: b=1-(1-b)**(1+flat)
        h=b*H*s.U
        if groove: # the seam between two wing cases, each a little domed of its own
            d=np.abs(s.X-s.cx); h=h-groove*s.U*np.exp(-d/(s.U*.008))*(b>.05)-bulge*s.U*np.exp(-d/(s.U*.09))
        w=None
        if ridges or rows or iris: r=(m>.5); w=np.maximum(r.sum(1)/2.,1)[:,None]; t=np.abs(s.X-s.cx)/w
        c=np.zeros((s.H,s.W,3),np.float32)+rgb(col); c*=(1+mott*(.6*s.n1+.4*s.n3)[...,None])
        if ground: c=ground(s,m,h,c)
        for q in marks:
            P,cc=q[:2]; sf=q[2] if len(q)>2 else 1.; op=q[3] if len(q)>3 else 1.
            for sd in ((1,-1) if not (len(q)>4 and q[4]=='one') else (1,)): a=s.mark(P,sd,sf); c=c*(1-a[...,None]*op)+rgb(cc)*a[...,None]*op
        if ridges: nn,dep=ridges; u=t*nn; f=np.abs(u-np.round(u)); h=h-dep*s.U*np.exp(-(f/.16)**2)*(b>.03)*(u>.4); c=c*(1-.22*np.exp(-(f/.12)**2)*(u>.4))[...,None]
        if rows: # rows of pits along the wing cases
            nn,dep,pit=rows; u=t*nn; f=(u-np.floor(u)-.5)*w/nn; v=(s.Y/(pit*s.U)+np.floor(u)*.5); g=(v-np.floor(v)-.5)*pit*s.U; dd=np.exp(-(f*f+g*g)/(2*(pit*s.U*.2)**2)); h=h-dep*s.U*dd; c=c*(1-.3*dd)[...,None]
        if pits: dep,p_=pits; q=p_*s.U; jx,jy=s.n2*.35,s.n1*.3; u=s.X/q+jx; v=s.Y/q+jy+.5*(np.floor(u)%2); f=(u-np.floor(u)-.5); g=(v-np.floor(v)-.5); dd=np.exp(-(f*f+g*g)/.05); h=h-dep*s.U*dd; c=c*(1-.18*dd)[...,None]
        if blister: q=np.abs(s.n1+.6*s.noise(17)); h=h+blister*s.U*np.clip(q,0,1.4); c=c*(.80+.28*np.clip(q,0,1.2))[...,None]
        if grain: h=h+grain*s.U*s.n2
        if iris: # colours that turn with the slope: stops [(0 facing up .. 1 edge-on, colour)]
            gy,gx=np.gradient(cv2.GaussianBlur((b*H*s.U).astype(np.float32),(0,0),4)); sl=np.clip(np.hypot(gx,gy)/1.6+.10*s.n3+.05*s.n1+.10*(gx+gy),0,1); K=[k_ for k_,_ in iris]; V=np.array([rgb(v) for _,v in iris]); ic=np.stack([np.interp(sl,K,V[:,j]) for j in range(3)],-1).astype(np.float32); c=ic*(c/np.maximum(rgb(col),1)) if not marks else ic
        s.light(m,h,c,**k); return m
    def mark(s,P,sd=1,soft=1.):
        if isinstance(P,tuple) and P[0]=='spot':
            _,x,y,rx,ry=P[:5]; a=np.radians(P[5] if len(P)>5 else 0); dx=s.x*sd-x; dy=s.y-y; u=(dx*np.cos(a)+dy*np.sin(a))/rx; v=(-dx*np.sin(a)+dy*np.cos(a))/ry; r=np.sqrt(u*u+v*v)*(1+.035*s.n1); return np.clip((1-r)*min(rx,ry)*s.U/(1.6*soft)+.5,0,1)
        P=(curve(P,14,closed=True) if len(P)>4 else np.asarray(P,float))*[sd,1]; m=s.fill(P,0); k=s.n1*1.4; m=cv2.remap(m,s.X+k,s.Y+s.n2*.9,cv2.INTER_LINEAR); return cv2.GaussianBlur(m,(0,0),soft*1.1)
    def tube(s,pts,w,col,H=1.,n=30,ends=True,marks=None,**k):
        """a limb joint or any rod: a bent line with a width along it. col may be a list of colours along it"""
        c=curve(pts,n) if len(pts)>2 else np.linspace(pts[0],pts[1],n); t=np.linspace(0,1,len(c)); W=np.interp(t,np.linspace(0,1,len(w)),w) if len(w)<4 else PchipInterpolator(np.linspace(0,1,len(w)),w)(t); P=s.px(c); R=W*s.U
        g=int(R.max()+6); x0,y0=np.floor(P.min(0)-g).astype(int).clip(0); x1,y1=np.ceil(P.max(0)+g).astype(int); x1=min(x1,s.W); y1=min(y1,s.H)
        if x1<=x0 or y1<=y0: return
        X=s.X[y0:y1,x0:x1]; Y=s.Y[y0:y1,x0:x1]; best=np.full(X.shape,-1e9,np.float32); T=np.zeros(X.shape,np.float32); hh=np.zeros(X.shape,np.float32)
        for (px,py),r,tt in zip(P,R,t): d=r-np.hypot(X-px,Y-py); u=d>best; best=np.where(u,d,best); T=np.where(u,tt,T); hh=np.maximum(hh,np.sqrt(np.maximum(r*r-(X-px)**2-(Y-py)**2,0)))
        m=np.zeros((s.H,s.W),np.float32); m[y0:y1,x0:x1]=np.clip(best+.5,0,1); h=np.zeros_like(m); h[y0:y1,x0:x1]=hh*H
        if isinstance(col,list): V=np.array([rgb(v) for v in col]); ks=np.linspace(0,1,len(V)); cc=np.zeros((s.H,s.W,3),np.float32); cc[y0:y1,x0:x1]=np.stack([np.interp(T,ks,V[:,j]) for j in range(3)],-1)
        else: cc=col
        k={**dict(per=5.2,hat=.4,gloss=.3,shadow=.35,drop=.012,line=.8),**k}; s.light(m,h,cc,**k)
    def hairs(s,m,n,L,col,down=True,w=1.1,jit=.35,dirf=None,op=.8):
        """short hairs that lie along the body"""
        ys,xs=np.nonzero(m>.5); i=s.r.randint(0,len(ys),n); lay=np.zeros((s.H,s.W),np.uint8)
        for y,x in zip(ys[i],xs[i]):
            if dirf: a=dirf((x-s.cx)/s.U,(s.cy-y)/s.U)
            else: a=np.pi/2-(x-s.cx)/s.U*.9
            a+=s.r.randn()*jit; l=L*s.U*(.6+.6*s.r.rand()); cv2.line(lay,(int(x*8),int(y*8)),(int((x+np.cos(a)*l)*8),int((y+np.sin(a)*l)*8)),255,1 if w<1.6 else 2,cv2.LINE_AA,3)
        a=lay.astype(np.float32)/255*op; s.c=s.c*(1-a[...,None])+rgb(col)*a[...,None]; s.a=np.maximum(s.a,a); s.pen=np.maximum(s.pen,a*.35)
    def leg(s,joints,w,col,feet=5,spines=0,claw=1.,sd=1,foot=None,spur=1,pads=0,gloss=.3,femur=(.7,1.15,1.05,.7),tibia=(.6,.62,.8,.95),tone=1.):
        """hip, knee, ankle, toe; col: thigh, shin, foot"""
        J=np.array(joints,float)*[sd,1]; col=col if isinstance(col,list) else [col]*3; a,b=J[2],J[3]; e=b-a; o=np.array([-e[1],e[0]]); o*=np.sign(o@(J[2]-J[1])+1e-9)
        if foot is None: foot=.42
        T=[a+e*t-o*.13*np.sin(np.pi*t*.95) for t in np.linspace(0,1,feet+1)]; fw=w*foot
        for i in range(feet):
            p,q=T[i],T[i+1]; last=i==feet-1; ww=[fw*.62,fw*.8,fw*(1.18 if not last else .85)]
            if pads and not last: ww=[fw*.8,fw*1.35,fw*1.5]
            s.tube([p,q],ww,col[2],gloss=gloss*.6)
            if last:
                v=(q-p)/np.linalg.norm(q-p); L=w*1.0*claw
                for z in (-1,1): c=np.array([-v[1],v[0]])*z; s.tube([q,q+v*L*.6+c*L*.5,q+v*L*1.05+c*L*.42],[fw*.34,fw*.26,fw*.06],INK if tone else col[2],line=.5)
        v=J[2]-J[1]; l=np.linalg.norm(v); v/=l; c=np.array([-v[1],v[0]]); side=np.sign(c@(J[1]-J[0]))
        for i in range(spines):
            t=.25+.72*(i+1)/spines; p=J[1]+v*l*t; z=side if i%3 else -side; s.tube([p,p+c*z*w*1.25+v*w*.8],[w*.13,w*.03],INK,line=.4,shadow=0)
        if spur:
            for z in (-1,1): p=J[2]-v*w*.2; s.tube([p,p+c*z*w*.75+v*w*1.25],[w*.17,w*.04],INK,line=.4,shadow=0)
        k=(J[1]-J[0]); m1=(J[1]+J[2])/2-c*side*l*-.03
        s.tube([J[1],m1,J[2]],[w*q for q in tibia],col[1],gloss=gloss); s.tube([J[0],(J[0]+J[1])/2,J[1]],[w*q for q in femur],col[0],gloss=gloss)
    def feeler(s,pts,n,w,col,shape=None,sd=1,gloss=.2):
        """n joints along a line; shape(i,n) gives (base, tip) widths"""
        c=curve([(x*sd,y) for x,y in pts],40); L=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(c,axis=0).T))]); at=np.linspace(0,1,n+1)*L[-1]; Q=np.stack([np.interp(at,L,c[:,0]),np.interp(at,L,c[:,1])],1)
        for i in range(n)[::-1]:
            a,b=shape(i,n) if shape else (.8,1.); cc=col(i,n) if callable(col) else col; s.tube([Q[i],Q[i+1]],[w*a,w*(a+b)/2,w*b],cc,gloss=gloss,line=.7)
        return Q
    def eye(s,x,y,rx,ry,col,turn=0,gloss=.8,facet=1,**k):
        for sd in (1,-1):
            t=np.linspace(0,2*np.pi,60); a=np.radians(turn); u,v=rx*np.cos(t),ry*np.sin(t); P=np.stack([sd*(x+u*np.cos(a)-v*np.sin(a)),y+u*np.sin(a)+v*np.cos(a)],1); s.part(P,col,H=min(rx,ry)*.9,gloss=gloss,pits=(.0012,.011) if facet else None,**{**dict(per=5,hat=.3),**k})
    def film(s,m,col,al,line='#3a2c22',lw=1.6):
        """a clear skin over what is there"""
        A=(m*al)[...,None]; pre=s.c; s.c=s.c*(1-A)+rgb(col)*A; s.a=1-(1-s.a)*(1-m*al)
        if lw: D=nd.distance_transform_edt(m>.5); s.ink(np.clip(lw-D+.5,0,1)*(m>.3)*.9,line)
    def ink(s,k,col):
        k=np.clip(k,0,1); s.c=s.c*(1-k[...,None])+rgb(col)*k[...,None]; s.a=1-(1-s.a)*(1-k); s.pen=1-(1-s.pen)*(1-k*.7)
    def veins(s,L,col,m=None,op=.85):
        """L: [(points in body units, width in units)]"""
        Q=2; z=np.zeros((s.H*Q,s.W*Q),np.uint8)
        for p,w in L: cv2.polylines(z,[np.round(s.px(p)*Q*16).astype(np.int32)],False,255,max(1,int(round(w*s.U*Q))),cv2.LINE_AA,4)
        k=cv2.resize(z,(s.W,s.H),interpolation=cv2.INTER_AREA).astype(np.float32)/255*op; s.ink(k if m is None else k*m,col)
    def done(s):
        a=np.clip(s.a,0,1); c=np.where(a[...,None]>0,s.c/np.maximum(a[...,None],1e-3),0) if 0 else s.c/np.maximum(a[...,None],1e-3)
        g=.72+.28*cv2.GaussianBlur(s.r.rand(s.H,s.W).astype(np.float32),(0,0),.9)*2; return np.dstack([c.clip(0,255),a*255]),np.clip(s.pen*g*a*255,0,255)
