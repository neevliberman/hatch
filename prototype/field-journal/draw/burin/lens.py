"""python lens.py out [keys]: the round close-ups (eggs, bee nest, winter clusters), drawn from their anatomy instead of traced from a photo.
An egg is a solid of revolution: its ribs, hoops and pits are worked out on the surface, and each line swells where the light leaves it."""
import sys; sys.path[:0]=['/tmp/burin','/tmp/ink','/tmp/young']
from pages import *
import pages as G_
S=2; M=N*S; yy,xx=np.mgrid[0:M,0:M].astype(np.float32); C3=lambda *c:np.array(c,np.float32)
def big(a): return cv2.resize(a,(M,M),interpolation=cv2.INTER_CUBIC)
def nz(seed,s): return big(noise(seed,s))
def line(f,w,per):
    """Lines where the phase f crosses whole numbers, w (0-1) of the spacing wide; `per` = px between lines, for a clean edge."""
    d=np.abs(((f+.5)%1)-.5)*per; return np.clip(w*per/2-d+.5,0,1)
def grad(f): gy,gx=np.gradient(f); return 1/np.maximum(np.hypot(gx,gy),1e-4)
class Page:
    def __init__(s,paper=(246,240,222)): s.c=np.broadcast_to(C3(*paper),(M,M,3)).copy()
    def wash(s,m,col): m=np.clip(m,0,1)[...,None]; s.c=s.c*(1-m)+np.asarray(col,np.float32)*m
    def pen(s,m,k=.85): s.wash(m*k,INK)
    def shadow(s,m,dx=10,dy=14,k=.55,r=7): t=cv2.GaussianBlur(cv2.warpAffine(m,np.float32([[1,0,dx],[0,1,dy]]),(M,M)),(0,0),r)*(1-m); s.wash(t*.35,INK); f=(xx*.8+yy*.6)/9; s.pen(line(f,np.clip(t*k*1.2,0,.7),9)*(t>.06),.8)
    def out(s):
        a=cv2.resize(s.c,(N,N),interpolation=cv2.INTER_AREA); d=np.hypot(XX-N/2+.5,YY-N/2+.5); m=np.clip(.488*N-d+.5,0,1); a=flat(a.clip(0,255),m); q=np.maximum(np.clip(2.6-np.abs(d-.488*N),0,1),.7*np.clip(1.1-np.abs(d-.498*N),0,1)); return over(a,flat(np.broadcast_to(INK,(N,N,3)),q))
def surface(pg,seed=1,col=((214,222,178),(196,208,154),(228,232,200)),t=-25,mid=(.2,.75),deep=1.):
    """A leaf seen very close: pale, ruled along its veins."""
    r=np.random.RandomState(seed); a=np.deg2rad(t); u=(xx*np.cos(a)+yy*np.sin(a))/M; v=(-xx*np.sin(a)+yy*np.cos(a))/M; w=v+.03*np.sin(u*5+seed); pg.wash(np.ones((M,M)),col[0]); n=nz(seed,90); pg.wash(ss(.3,.5,n)*.7,col[1]); pg.wash(ss(.4,.7,-n)*.6,col[2])
    # side veins lean out from the midrib; between them a net of small cells
    q=np.where(w>mid[1]-.5,1,-1); h=np.abs(w-(mid[1]-.5)); f=(u*1.-h*.75)*4.6+.06*nz(seed+4,120); per=grad(f); vein=line(f,16/np.maximum(per,1),per); T=ss(.0,.35,((f+.5)%1))*ss(1.,.5,((f+.5)%1)); g=(h*1.1+u*.35)*M/11+.8*nz(seed+5,60); pg.pen(line(g,.05+.20*T*deep+.05*np.clip(n,0,1),11),.34)
    pg.pen(line(f+.018,7/np.maximum(per,1),per),.55); pg.wash(vein,C3(*col[2])*1.02); p=np.abs(w-(mid[1]-.5))*M; pg.pen(np.clip(26-np.abs(p-8),0,1)*.6,.7); pg.wash(np.clip(20-p,0,1),C3(*col[2])*1.02)
def ruled(pg,k=.10,sep=13): pg.pen(line((yy+6*nz(77,400))/sep,k+.05*nz(78,300),sep),.30)
def egg(pg,x,y,a,c,t=0,col=(240,228,180),kind='plain',n=20,shape=1.,low=1.,seed=1,sh=1,dark=1.,hoop=11,cut=None):
    """x,y centre, a half width, c half height (shares of the picture), t lean in degrees. shape>1: narrower towards the top. kind: plain, rib, pit, mottle."""
    b=int(max(a,c)*M*1.35)+30; x0,x1,y0,y1=[int(np.clip(z,0,M)) for z in(x*M-b,x*M+b,y*M-b,y*M+b)]; B=np.s_[y0:y1,x0:x1]; X_,Y_=xx[B]-x*M,yy[B]-y*M; r=np.deg2rad(t); u=(X_*np.cos(r)+Y_*np.sin(r))/(a*M); v=(-X_*np.sin(r)+Y_*np.cos(r))/(c*M)       # v=-1 top, 1 foot
    vv=np.clip(v,-1,1); w=np.sqrt(np.maximum(1-vv**2,0))*(1+(shape-1)*.55*vv) if low==1. else np.where(vv<0,np.sqrt(np.maximum(1-np.abs(vv)**(2/shape),0)),np.maximum(1-np.abs(vv)**6*(1-low),0)); w=np.maximum(w,1e-3); m=np.clip((w-np.abs(u))*a*M+.5,0,1)*(np.abs(v)<=1); 
    if cut is not None: m*=cut[B]
    s=np.clip(u/w,-1,1); zf=np.sqrt(1-s*s); hv=vv*.75; wv=np.sqrt(np.maximum(1-vv**2*.9,0)) if kind in('plain','mottle') else 1.; L=-s*wv*.52-(vv if kind in('plain','mottle') else hv)*.50+zf*wv*.62; T=np.clip(.62-L*.92,0,1)*dark; ph=np.arcsin(s*.995)/np.pi; ns=nz(seed+9,14)[B]*.5
    pg_=np.zeros((M,M),np.float32); pg_[B]=m; 
    if sh: pg.shadow(pg_,*( (10,14) if a>.1 else (5,7)),k=.62,r=8 if a>.1 else 4)
    base=C3(*col); C=base*(1.06-.30*T[...,None]); C=C+(255-C)*(.80*ss(.955,.99,L/.955)*(kind in('plain',)))[...,None]
    ink=np.zeros_like(u); hp=lambda sep,k0,k1:(lambda f:line(f,np.clip(k0+k1*T**1.4+.05*ns,0,.85),sep))((vv+.20*zf*(1 if t<90 else 1))*c*M/sep)
    if kind=='rib':
        f=ph*n*1.0+.5; per=np.maximum(np.pi*a*M*w*zf/n,1.2); q=((f+.5)%1); val=np.clip(q-.5,0,.5)*2; fade=ss(-1.0,-.80,vv); C=C*(1-.16*val[...,None])+(255-C)*(.30*ss(.35,.10,np.abs(q-.36)))[...,None]*(1-T[...,None]); ink=np.maximum(line(f-.14,np.clip(.07+.44*T**1.2,0,.7),per)*fade,hp(hoop,.0,.20)*(.35+.65*val)*(T>.12))
    elif kind=='pit':
        # six-sided pits packed on the surface; a bristle stands where the walls meet
        A=ph*np.pi*1.0; B2=np.arcsin(vv*.98); g=n/np.pi; X6=A*g*np.cos(B2*.0); Y6=B2*g/0.866; row=np.round(Y6); o=(row%2)*.5; cx=np.round(X6-o)+o; best=np.full_like(u,9.); 
        for dr in(-1,0,1):
            rr=np.round(Y6)+dr; oo=(rr%2)*.5; cc=np.round(X6-oo)+oo
            for dc in(-1,0,1): dd=np.hypot(X6-(cc+dc),(Y6-rr)*.866); best=np.minimum(best,dd)
        pit=ss(.44,.34,best); C=C*(1-pit[...,None]*(.24+.34*T[...,None])); lo=ss(.46,.40,best)*ss(.26,.36,best); ink=np.maximum(lo*(.22+.75*T),hp(8,.0,.42)*pit); 
    elif kind=='mottle':
        bl=ss(.25,.7,.8*nz(seed+3,11)[B]+.7*nz(seed+4,4.5)[B]+.5*T); C=C*(1-bl[...,None]*.55)+C3(118,70,44)*bl[...,None]*.55; ink=hp(hoop,.03,.55)
    else: ink=hp(hoop,.0 if col[0]>200 else .05,.50)
    e=np.clip(w-np.abs(u),0,9)*a*M; rim=np.clip((2.2+3.2*np.clip(T,0,1))-e*.95,0,1)*(np.abs(v)<=1); top=np.clip(3.-(1-np.abs(v))*c*M,0,1); ink=np.maximum(ink*.92,np.maximum(rim,top*(w>.02)*.9))
    C=C*(1-(ink*.88)[...,None])+INK*(ink*.88)[...,None]; pg.c[B]=pg.c[B]*(1-m[...,None])+C.clip(0,255)*m[...,None]; return pg_
def hairs(pg,P,col=(250,246,232),w=3.2):
    """Fine bristles: a dark stroke under a pale one."""
    for k,(ww,cc,al) in enumerate(((w+3.4,None,.75),(w,col,1.))):
        im=np.zeros((M,M),np.uint8)
        for q in P:
            q=np.array(q,float)*M; t=np.linspace(1,.25,len(q)); n=np.gradient(q,axis=0); n/=np.hypot(*n.T)[:,None]+1e-6; o=np.stack([-n[:,1],n[:,0]],1)*(ww*t/2)[:,None]; cv2.fillPoly(im,[(np.concatenate([q+o,(q-o)[::-1]])*16).astype(np.int32)],255,cv2.LINE_AA,4)
        z=im.astype(np.float32)/255; pg.wash(z*al,INK if cc is None else cc)
def sill(pg,f,col=((206,216,170),(184,198,142)),seed=2,down=True):
    """The edge of a leaf the egg stands on, seen from the side. f(x) = height of its upper edge."""
    e=np.array([f(q/M) for q in range(M)],np.float32)[None]*M; m=np.clip(yy-e+.5,0,1); d=(yy-e)/M; pg.wash(m,col[0]); n=nz(seed,70); pg.wash(m*ss(.2,.5,n+d*4),col[1]); fz=(yy-e)/10+.9*nz(seed+2,130); pg.pen(m*line(fz,np.clip(.08+.9*d+.10*n,0,.6),10),.55); pg.pen(np.clip(4-np.abs(yy-e),0,1),.9); return m
def grassnest(pg,seed=3,hole=.27,cols=((236,218,174),(222,198,148),(246,234,202),(204,176,128)),n=560,dark=(158,130,94)):
    """A bumble bee's nest: a ball of dry grass and moss with a hollow."""
    r=np.random.RandomState(seed); pg.wash(np.ones((M,M)),dark); d=np.hypot(xx-M/2,yy-M*.52)/M; pg.pen(line((xx+yy)/9,.40*ss(.5,.2,d),9),.55); 
    for k in range(n):
        q=hole+.02+(.5-hole)*(1-k/n)**.8+r.normal(0,.02); a=r.uniform(0,2*np.pi); L=r.uniform(.35,1.1); t=np.linspace(0,1,16); th=a+L*t; rr=q+r.normal(0,.03)*(t-.5)*2+.02*np.sin(t*4+k); P=np.stack([M*(.5+rr*np.cos(th)),M*(.52+rr*np.sin(th))],1); w=r.uniform(5,12)*np.sin(np.pi*np.clip(t*.9+.08,0,1)); c=C3(*cols[r.randint(len(cols))])*r.uniform(.9,1.05)
        g=np.gradient(P,axis=0); g/=np.hypot(*g.T)[:,None]; o=np.stack([-g[:,1],g[:,0]],1); x0,y0=np.maximum(P.min(0)-20,0).astype(int); x1,y1=np.minimum(P.max(0)+20,M).astype(int)
        if x1<=x0 or y1<=y0: continue
        def st(wd,off=0): im=np.zeros((y1-y0,x1-x0),np.uint8); z=P-[x0,y0]+o*off; cv2.fillPoly(im,[(np.concatenate([z+o*(wd/2)[:,None],(z-o*(wd/2)[:,None])[::-1]])*16).astype(np.int32)],255,cv2.LINE_AA,4); return (im.astype(np.float32)/255)[...,None]
        s=pg.c[y0:y1,x0:x1]; e=st(w+4.6,1.); s=s*(1-e*.62)+INK*e*.62; f=st(w); s=s*(1-f)+c*f; h=st(w*.35,1.6); s=s*(1-h*.30)+INK*h*.30; pg.c[y0:y1,x0:x1]=s
def pot(pg,x,y,a,c,honey=(224,160,58),col=(196,150,96),seed=5):
    """A wax cup, open at the top."""
    egg(pg,x,y,a,c,0,col,'plain',shape=1.1,seed=seed,hoop=10); X_,Y_=(xx-x*M)/(a*M),(yy-(y-c*.55)*M)/(c*M); d=np.hypot(X_/.74,Y_/.34); pg.wash(ss(1.1,1.06,d),C3(*col)*1.12); pg.pen(np.clip(4-np.abs(d-1.1)*a*M*.6,0,1),.8); pg.wash(ss(.94,.90,d),honey); pg.pen(ss(.94,.90,d)*line(Y_*c*M/9,.12+.55*ss(.1,-.8,Y_/.34),9),.75); pg.pen(np.clip(3-np.abs(d-.93)*a*M*.6,0,1),.8)
def grub(pg,x,y,s,t,flip=1,col=(246,236,210)):
    """A larva curled into a C, made of rings, tail first."""
    a=np.linspace(-.2,1.45*np.pi,12); 
    for k,q in enumerate(a): w=s*(.36+.10*np.sin(np.pi*k/11)); egg(pg,x+s*.62*np.cos(q*flip+t),y+s*.62*np.sin(q*flip+t),w,w*.92,0,col,'plain',seed=k,sh=k==0,hoop=9)
    q=a[-1]; hx,hy=x+s*.62*np.cos(q*flip+t),y+s*.62*np.sin(q*flip+t); egg(pg,hx+.0*s,hy,s*.20,s*.17,0,(222,180,120),'plain',sh=0,hoop=8)
def hexcomb(pg,z=.062):
    pg.wash(np.ones((M,M)),(222,178,96)); r=z*M; X6=xx/(r*1.732); Y6=yy/(r*1.5); best=np.full((M,M),9.,np.float32); b2=best.copy(); bx=best.copy(); by=best.copy()
    for dr in(-1,0,1):
        rr=np.round(Y6)+dr; oo=(rr%2)*.5; cc=np.round(X6-oo)+oo
        for dc in(-1,0,1): px_,py_=(X6-(cc+dc))*1.732,(Y6-rr)*1.5; h=np.maximum(np.abs(px_)/.866,np.abs(px_*.5774+0)+np.abs(py_)); n=h<best; best=np.where(n,h,best); bx=np.where(n,px_,bx); by=np.where(n,py_,by)
    inn=ss(.86,.82,best); sh=np.clip(.62-(bx*.5+by*.65)*.9,0,1); pg.wash(inn,(150,100,48)); pg.wash(inn*ss(.75,.35,sh)*.8,(206,150,72)); pg.pen(inn*line((yy+nz(4,60)*3)/9,np.clip(sh*.75,0,.75),9),.8); pg.pen(np.clip(3.4-np.abs(best-.84)*r,0,1),.85); pg.pen(line((xx*.7+yy*.7)/8,.18,8)*(1-inn),.4)
def tex(pg,k,x=.5,y=.5,z=1.,t=0,veil=.35):
    a=warp(pic(k),x,y,z*N/max(pic(k).shape[:2]),t); a=big(a); al=a[...,3:]; pg.c=pg.c*(1-al)+a[...,:3]; pg.c=pg.c*(1-veil)+C3(246,240,222)*veil
def bee(w):
    """In a crowd the clear wings only muddy the bee below them; and the eyes are near black, not blue."""
    a=w[...,3:]; c=w[...,:3]/np.maximum(a,1/255); b=ss(1.02,1.2,(c[...,2]+4)/(c[...,0]+4))[...,None]*(a>.3); g=c.mean(-1,keepdims=True); c=c*(1-b)+g*np.array([.62,.50,.42],np.float32)*b; k=ss(.45,.95,a); return np.dstack([c*a*k,(a*k)[...,0]])
def put(pg,i,x,y,s,t=0,fold=None,k=.6,mend=None):
    w=own(i,x,y,s,t,fold=fold) if fold else own(i,x,y,s,t); w=mend(w) if mend else w; w=big(w); m=np.clip(w[...,3],0,1); sh=cv2.GaussianBlur(cv2.warpAffine(m,np.float32([[1,0,8],[0,1,12]]),(M,M)),(0,0),6)*k*(1-m); pg.wash(sh,INK); pg.c=pg.c*(1-m[...,None])+w[...,:3].clip(0,255)
K={}
def lens(key):
    def d(f): K[key]=f; return f
    return d
def clump(pg,x,y,s,n,a,c,seed,**k):
    r=np.random.RandomState(seed); P=[(x+s*np.sqrt((j+.5)/n)*np.cos(j*2.4),y+s*.8*np.sqrt((j+.5)/n)*np.sin(j*2.4)) for j in range(n)]
    for j,(p,q) in enumerate(sorted(P,key=lambda z:z[1])): egg(pg,p,q,a*r.uniform(.92,1.08),c*r.uniform(.92,1.08),r.uniform(-14,14),seed=seed+j,**k)
@lens('0-egg')
def f():        # Monarch: a blunt cone with about 23 ribs, on the underside of a milkweed leaf
    pg=Page(); ruled(pg); sill(pg,lambda q:.80-.10*np.sin(q*2.2+.4)); egg(pg,.5,.47,.225,.315,4,(246,234,196),'rib',n=13,shape=1.32,low=.66,hoop=12); return pg.out()
@lens('13-egg')
def f():        # Cabbage White: a tall bottle, about 12 ribs joined by fine cross lines
    pg=Page(); ruled(pg); sill(pg,lambda q:.83-.05*np.sin(q*2.6)); egg(pg,.5,.46,.135,.375,-3,(240,212,128),'rib',n=7,shape=1.45,low=.62,hoop=11); return pg.out()
@lens('36-egg')
def f():        # Viceroy: a dome of six-sided pits with bristles, on the tip of a willow leaf
    pg=Page(); ruled(pg); sill(pg,lambda q:.70+.10*(q-.5)-.06*np.sin(q*3)); m=egg(pg,.5,.47,.27,.27,0,(226,224,196),'pit',n=15,shape=1.05,low=.80); r=np.random.RandomState(2); P=[]
    for a in np.linspace(-np.pi*1.08,.08*np.pi,46): P.append([(.5+.268*np.cos(a)*q,.47+.268*np.sin(a)*q) for q in np.linspace(.97,1.16+r.uniform(0,.05),6)])
    for _ in range(150):
        a=r.uniform(-np.pi*1.05,.05*np.pi); q=np.sqrt(r.uniform(0,.86)); P.append([(.5+.268*np.cos(a)*(q+e),.47+.268*np.sin(a)*(q+e)-e*.05) for e in np.linspace(0,.09+.05*q,5)])
    hairs(pg,P); return pg.out()
@lens('6-egg')
def f():        # Black Swallowtail: a smooth ball on a thread of dill or carrot leaf
    pg=Page(); ruled(pg)
    for p in([(-.05,.80),(.3,.735),(.6,.75),(1.05,.62)],[(.62,.75),(.8,.90),(.9,1.05)],[(.2,.75),(.12,.55),(.02,.38)],[(.80,.70),(.90,.52),(1.05,.40)]): a=big(ribbon([(x,y) for x,y in p],.034,.022,(176,196,128),seed=len(p),sep=4)); pg.shadow(a[...,3],6,9); pg.c=pg.c*(1-a[...,3:])+a[...,:3]
    egg(pg,.47,.47,.265,.262,0,(248,226,142),'plain',hoop=14); return pg.out()
@lens('4-egg')
def f():        # Tiger Swallowtail: a smooth green ball on the upper side of a leaf
    pg=Page(); surface(pg,4); egg(pg,.49,.48,.265,.25,0,(182,204,112),'plain',hoop=14); return pg.out()
@lens('201-egg')
def f():        # Cecropia: flattened ovals in a short row, cream stained with brown glue
    pg=Page(); surface(pg,6,t=-35)
    for j in range(4): egg(pg,.23+.175*j,.44+.035*np.sin(j*1.7)+.03*j,.083,.105,[-8,6,-4,9][j],(232,204,168),'mottle',seed=20+j*3,hoop=9)
    return pg.out()
@lens('60-egg')
def f():        # Luna: white ovals under a coat of brown glue, laid a few together
    pg=Page(); surface(pg,9,t=-20)
    for j,(x,y,t) in enumerate(((.36,.36,-20),(.55,.34,12),(.29,.55,18),(.48,.55,-10),(.67,.53,25))): egg(pg,x,y,.088,.105,t,(236,222,200),'mottle',seed=50+j*3,hoop=9)
    return pg.out()
@lens('16-egg')
def f():        # Isabella Tiger Moth: pearly balls side by side in one layer
    pg=Page(); surface(pg,12,t=-30); r=np.random.RandomState(3)
    for y in range(9):
        for x in range(9):
            X_,Y_=.17+.078*x+.039*(y%2),.20+.068*y
            if np.hypot((X_-.48)/.33,(Y_-.48)/.27)<1+.12*np.sin(x*2.1+y): egg(pg,X_+r.normal(0,.003),Y_+r.normal(0,.003),.0375,.0365,0,(244,236,206),'plain',seed=x+9*y,hoop=8)
    return pg.out()
@lens('104-egg')
def linden(pg=None):    # a clutch of small upright eggs, each with a pale ring round its flat top
    pg=Page(); barkbed(pg); r=np.random.RandomState(5)
    for y in range(8):
        for x in range(9):
            X_,Y_=.17+.080*x+.040*(y%2),.22+.074*y
            if np.hypot((X_-.50)/.35,(Y_-.48)/.27)<1+.10*np.sin(x*1.9+y*1.3):
                egg(pg,X_,Y_,.031,.037,r.uniform(-8,8),(170,152,132),'plain',seed=x+9*y,hoop=7); d=np.hypot((xx/M-X_)/.0185,(yy/M-Y_+.016)/.0125); pg.wash(ss(1.05,.95,d),(240,234,216)); pg.wash(ss(.66,.56,d),(134,116,100))
    return pg.out()
def barkbed(pg,seed=0): tex(pg,'m-bark',z=1.9,veil=.30)
@lens('616-winter')
def f():        # White Underwing: a flat bun with ribs that branch, glued into a crack of poplar bark
    pg=Page(); barkbed(pg); x,y=.5,.5; X_,Y_=(xx/M-x)/.30,(yy/M-y)/.27; d=np.hypot(X_,Y_); th=np.arctan2(Y_,X_)+.05*nz(6,60)*ss(.2,.9,np.hypot(X_,Y_))+.03*nz(7,22); m=ss(1.004,.996,d).astype(np.float32); pg.shadow(m,12,18,k=.8,r=12); T=np.clip(.36+(X_*.40+Y_*.50)*.9+.5*d**4*.6,0,1); pg.wash(m,(206,178,152)); pg.wash(m*ss(.35,.75,T)*.6,(166,130,106))
    for n,r0,r1 in((13,.14,.40),(26,.36,.74),(52,.68,1.)): f=th/2/np.pi*n; per=np.maximum(2*np.pi*d*.285*M/n,2); dj=d+.03*nz(int(n),40); g=ss(r0,r0+.05,dj)*ss(r1+.02,r1-.06,dj); q=(f+.5)%1; pg.wash(m*g*ss(.30,.10,np.abs(q-.35))*.55,(240,222,200)); pg.pen(m*g*line(f,np.clip(.10+.42*T,0,.7),per),.88)
    f=d*.285*M/12; pg.pen(m*line(f,np.clip(.02+.26*T,0,.5),12)*ss(.12,.2,d),.6); pg.pen(m*ss(.135,.12,d)*line(th/2/np.pi*8,.35,np.maximum(2*np.pi*d*.285*M/8,2)),.8); pg.pen(np.clip(4.5-np.abs(d-1)*.285*M,0,1),.9); return pg.out()
@lens('9-egg')
def f():        # Common Whitetail: eggs loose in still water, each in a thin coat of jelly
    pg=Page((226,234,232)); n=nz(5,160); pg.wash(ss(.2,.6,n)*.6,(204,220,222)); pg.pen(line((yy+5*nz(6,200))/15,.05+.13*np.clip(n,0,1.5),15),.45); r=np.random.RandomState(8); P=[]
    while len(P)<22:
        p=r.uniform(.12,.88,2)
        if np.hypot(*(p-.5))<.40 and all(np.hypot(*(p-q))>.115 for q in P): P.append(p)
    for j,(x,y) in enumerate(P):
        d=np.hypot((xx/M-x)/.050,(yy/M-y)/.046); pg.wash(ss(1.03,.97,d)*.55,(242,244,236)); pg.pen(np.clip(1.9-np.abs(d-1)*.048*M,0,1),.55); egg(pg,x,y,.021,.033,r.uniform(0,180),(206,170,108),'plain',seed=j,hoop=7,sh=0)
    return pg.out()
@lens('173-egg')
def f():        # Scissor Grinder Cicada: slits in a twig, the splintered wood lifted, rice-shaped eggs inside
    pg=Page(); ruled(pg); w=big(ribbon([(-.05,.66),(.3,.56),(.65,.50),(1.06,.36)],.17,.15,(166,140,116),seed=3,sep=6,bark=True,dark=.5)); pg.shadow(w[...,3],10,16); pg.c=pg.c*(1-w[...,3:])+w[...,:3]; r=np.random.RandomState(4)
    for j,(x,y,L) in enumerate(((.24,.575,.115),(.50,.515,.13),(.76,.435,.105))):
        a=np.deg2rad(-15-3*j); u=((xx/M-x)*np.cos(a)+(yy/M-y)*np.sin(a))/L; v=(-(xx/M-x)*np.sin(a)+(yy/M-y)*np.cos(a))/.036; d=np.maximum(np.abs(v)/np.maximum(np.sqrt(np.maximum(1-u*u,0)),1e-3),np.abs(u)); m=ss(1.02,.98,d); pg.wash(m,(226,196,146)); pg.pen(m*line(v*.036*M/7,np.clip(.35-.35*v,0,.7),7),.8); pg.pen(np.clip(4-np.abs(d-1)*.036*M,0,1)*(np.abs(u)<1),.9); mm=(m>.5).astype(np.float32)
        for k in range(5): q=-.62+.31*k; egg(pg,x+q*L*np.cos(a)+.004,y+q*L*np.sin(a)+.006,.0135,.034,62-15,(250,244,220),'plain',seed=k,hoop=6,sh=0,cut=mm)
        S_=[]
        for k in range(9): q=-.85+.21*k; px_,py_=x+q*L*np.cos(a),y+q*L*np.sin(a)-.030*np.sqrt(max(0,1-q*q)); h=r.uniform(.03,.07); S_.append([(px_+h*.55*e+.004*np.sin(e*3+k),py_-h*e) for e in np.linspace(0,1,6)])
        hairs(pg,S_,(222,194,150),6.5)
    return pg.out()
WAX=(206,160,104)
@lens('1-egg')
def f():        # Bumble bee: a first clump of wax in a nest of dry grass, opened to show the sausage-shaped eggs
    pg=Page(); grassnest(pg); egg(pg,.44,.55,.20,.165,0,WAX,'plain',seed=2,hoop=11); X_,Y_=(xx/M-.44)/.135,(yy/M-.52)/.095; d=np.hypot(X_,Y_)+.05*nz(3,40); m=ss(1.02,.98,d); pg.wash(m,(150,104,62)); pg.pen(m*line(yy/8,np.clip(.55-.4*Y_,0,.8),8),.7); mm=(m>.5).astype(np.float32); pg.pen(np.clip(4-np.abs(d-1)*.1*M,0,1),.85)
    for j,(x,y,t) in enumerate(((.375,.50,74),(.415,.555,66),(.455,.495,80),(.49,.555,70),(.525,.51,62))): egg(pg,x,y,.0205,.052,t,(252,246,226),'plain',seed=j,hoop=8,cut=mm)
    pot(pg,.68,.50,.082,.105); return pg.out()
@lens('1-young1')
def f():        # grubs curled in their wax
    pg=Page(); grassnest(pg,4,.30); egg(pg,.48,.54,.27,.225,0,WAX,'plain',seed=2,hoop=12)
    for j,(x,y,t) in enumerate(((.36,.46,.4),(.57,.45,2.2),(.40,.65,4.),(.61,.63,5.4))):
        d=np.hypot((xx/M-x)/.098,(yy/M-y)/.088)+.03*nz(3+j,40); m=ss(1.02,.98,d); pg.wash(m,(150,104,62)); pg.pen(m*line(yy/8,.45,8),.7); pg.pen(np.clip(4-np.abs(d-1)*.09*M,0,1),.85); grub(pg,x,y,.058,t,1 if j%2 else -1)
    return pg.out()
def cocoons(pg,seed=3,n=13):
    r=np.random.RandomState(seed); P=[(.5+.235*np.sqrt((j+.5)/n)*np.cos(j*2.4+.5),.53+.20*np.sqrt((j+.5)/n)*np.sin(j*2.4+.5)) for j in range(n)]
    for j,(x,y) in enumerate(sorted(P,key=lambda z:z[1])):
        if j in(3,9): pot(pg,x,y,.066,.085,seed=j); continue
        egg(pg,x,y,.064,.082,r.uniform(-16,16),(234,204,142) if j%3 else (226,190,124),'plain',seed=j,hoop=8,dark=1.05)
@lens('1-pupa')
def f():        # upright silk cocoons, packed side by side, with two honey pots
    pg=Page(); grassnest(pg,6,.29); cocoons(pg); return pg.out()
@lens('1-colony')
def f():
    pg=Page(); grassnest(pg,8,.30); cocoons(pg,5)
    for x,y,s,t in((.33,.36,.25,30),(.66,.34,.24,-70),(.27,.66,.25,120),(.66,.70,.25,200),(.50,.52,.24,75)): put(pg,1,x,y,s,t,62)
    return pg.out()
@lens('2-winter')
def f():        # Honey bee: a cluster on the comb
    pg=Page(); hexcomb(pg); pg.c=pg.c*.72+C3(246,240,222)*.28; r=np.random.RandomState(5)
    for j in range(24): q=.33*np.sqrt((23.6-j)/24); put(pg,2,.5+q*np.cos(j*2.4),.5+q*np.sin(j*2.4),.25,(j*137+20)%360,72,mend=bee)
    return pg.out()
def crowd(i,n,s,seed,bed,q0=.36,fold=None,shift=(0,0)):
    pg=Page(); bed(pg); r=np.random.RandomState(seed)
    for j in range(n): q=q0*np.sqrt((n-.5-j)/n); put(pg,i,.5+shift[0]+q*np.cos(j*2.4),.5+shift[1]+q*np.sin(j*2.4),s*r.uniform(.93,1.05),r.uniform(0,360),fold)
    return pg.out()
K['3-winter']=lambda:crowd(3,19,.20,3,barkbed,.29)
K['59-winter']=lambda:crowd(59,15,.29,4,barkbed,.34)
def leafbed(pg): a=big(litter(5,0,60,1.75)); pg.wash(np.ones((M,M)),(150,126,96)); pg.c=pg.c*(1-a[...,3:])+a[...,:3]; pg.c=pg.c*.70+C3(246,240,222)*.30
K['86-winter']=lambda:crowd(86,17,.18,6,leafbed,.28)
def earth(pg): a=big(soil(dict(p='soil0',cold=0,rooms=[]),31)); pg.wash(np.ones((M,M)),(196,176,150)); q=cv2.warpAffine(a,np.float32([[1.5,0,-.25*M],[0,1.5,-.28*M]]),(M,M)); pg.c=pg.c*(1-q[...,3:])+q[...,:3]; pg.c=pg.c*.68+C3(246,240,222)*.32
K['189-winter']=lambda:crowd(189,13,.24,7,earth,.33)
K['104-winter']=K.pop('104-egg')
def cutout(k,P,gain,tint=(1,1,1)):
    """The animal alone, out of an engraved round photo: a hand-drawn outline, tightened to its edge."""
    a=pic(k).copy(); H=a.shape[0]; q=(np.array(P,np.float32)*H/500).astype(np.int32); z=np.zeros((H,H),np.uint8); cv2.fillPoly(z,[q],1); d=nd.distance_transform_edt(z); o=nd.distance_transform_edt(1-z); g=np.where(d>H*.030,cv2.GC_FGD,np.where(z>0,cv2.GC_PR_FGD,np.where(o<H*.012,cv2.GC_PR_BGD,cv2.GC_BGD))).astype(np.uint8); cv2.grabCut(G(a[...,:3],3).clip(0,255).astype(np.uint8),g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); m=((g==1)|(g==3))|(d>H*.018); m=nd.binary_opening(nd.binary_fill_holes(m),iterations=5); l,_=nd.label(m); m=l==1+np.argmax(np.bincount(l.ravel())[1:]); m=G(m.astype(np.float32),1.6)
    c=(255*(a[...,:3].clip(0,255)/255)**gain*np.array(tint,np.float32)).clip(0,255); e=np.clip(m*(1-m)*5,0,1)[...,None]; c=c*(1-e*.7)+INK*e*.7; return np.dstack([c*m[...,None],m]).astype(np.float32)
def lay_on(pg,a,x,y,z,t=0):
    w=big(warp(a,x,y,z*N/a.shape[0],t)); m=w[...,3].clip(0,1); pg.shadow(m,10,16,k=.7,r=8); pg.c=pg.c*(1-m[...,None])+w[...,:3].clip(0,255)
@lens('0-young1')
def f():        # Monarch, new: pale, a round black head, short dark bristles, on the downy underside of a milkweed leaf
    pg=Page(); surface(pg,21,t=-20,deep=.6); r=np.random.RandomState(1); P=[]
    for _ in range(330): x,y=r.uniform(.03,.97,2); a=r.uniform(0,6.28); L=r.uniform(.03,.06); P.append([(x+L*e*np.cos(a+e*.9),y+L*e*np.sin(a+e*.9)) for e in np.linspace(0,1,6)])
    hairs(pg,P,(250,248,236),4.); q=np.linspace(0,1,13); X_=.21+.54*q; Y_=.60-.22*q+.035*np.sin(q*np.pi*1.2); W_=.066+.020*np.sin(np.pi*np.clip(q*.9+.12,0,1)); W_[0]=.050; W_[1]=.062
    for k in(9,10,11): legs=[[(X_[k]+d+.004*e,Y_[k]+W_[k]*.75+.052*e-.012*e*e) for e in np.linspace(0,1,6)] for d in(-.012,)]; hairs(pg,legs,(52,46,44),11)
    for k in(3,4,5,6): egg(pg,X_[k]-.004,Y_[k]+W_[k]*.93,.021,.026,-10,(200,206,180),'plain',sh=1,hoop=7)
    for k in range(13):
        egg(pg,X_[k],Y_[k],.036,W_[k],-66+90-10,(226,230,208),'plain',seed=k,sh=1,hoop=8,dark=1.05)
    B=[]
    for k in range(13):
        for u in np.linspace(-.92,.80,7):
            x,y=X_[k]+.010-u*.012,Y_[k]+u*W_[k]*.95; d=np.array([-.10*(u+.2)-.25,-1.]) if u<.3 else np.array([-.2,.6]); d=d/np.hypot(*d); L=.030*r.uniform(.7,1.2); B.append([(x+d[0]*L*e+.004*e*e,y+d[1]*L*e) for e in np.linspace(0,1,5)])
    hairs(pg,B,(58,52,50),4.2)
    egg(pg,.800,.372,.060,.064,0,(74,66,64),'plain',seed=3,hoop=9)
    hairs(pg,[[(.842+.02*e,.398+.026*e) for e in np.linspace(0,1,5)],[(.838+.012*e,.41+.03*e) for e in np.linspace(0,1,5)]],(58,52,50),6); return pg.out()
@lens('6-young1')
def f():        # Black Swallowtail, new: dark with a white saddle
    pg=Page(); surface(pg,24,t=-32); lay_on(pg,cutout('bs-young1',[(95,205),(108,193),(150,192),(220,204),(290,216),(340,224),(397,241),(401,265),(392,287),(340,302),(290,302),(250,311),(200,301),(140,293),(108,270),(96,240)],.85),.5,.49,1.16); return pg.out()
def run(k):
    cv2.setNumThreads(1)
    try: b=K[k](); save(k,b,OUT,920); (save(k.replace('-winter','-bed'),b,OUT+'/beds',600) if k.endswith('winter') else 0); print(k,flush=True)
    except Exception: import traceback; print('ERR',k,traceback.format_exc()[-900:],flush=True)
if __name__=='__main__':
    from multiprocessing import Pool
    OUT=sys.argv[1]; os.makedirs(OUT+'/beds',exist_ok=True)
    with Pool(4) as p: p.map(run,sys.argv[2:] or list(K),chunksize=1)
