"""python buck.py out: a low prairie willow in winter, with a buck moth's egg ring on one stem, and two round close-ups (the ring; a tent caterpillar's eggs, which look like it).
Same page and coordinates as plan.py. The willow is drawn from how it grows: many slender wands from one crown, buds alternate and pressed to the stem."""
import sys; sys.path[:0]=['/home/user/hatch/prototype/field-journal/draw/burin','/tmp/plan']

from plan import *
import plan as Q
LN_=LN; M=LN.M
LEAFY=False
BARK=[(170,128,84),(156,108,76),(182,146,92),(146,112,78)]
def wand(s,x,y,a,L,w,col,seed,depth=1,sway=.35,marks=None):
    """One stem: leaves the ground at a, straightens upward, thins to a point; side twigs at the buds."""
    r=np.random.RandomState(seed); n=70; t=np.linspace(0,1,n); up=np.deg2rad(90); a0=np.deg2rad(a); th=a0+(up-a0)*(.62*t**.8)+sway*.30*np.sin(t*4.2+seed)*t+np.cumsum(r.randn(n))*.013
    X=x+np.r_[0,np.cumsum(np.cos(th[1:]))]*L/n; Y=y+np.r_[0,np.cumsum(np.sin(th[1:]))]*L/n; W_=w*(1-t)**.62*(1-.0*t)+.0032; c=np.array([PX(p,q) for p,q in zip(X,Y)])
    kids=[]
    k=int(L/.105); side=1 if seed%2 else -1
    for i in range(1,k):
        u=(i+r.uniform(-.2,.2))/k
        if u<.16: continue
        j=min(n-2,int(u*n)); side=-side; kids.append((X[j],Y[j],np.rad2deg(th[j]),side,u,j))
    for (px_,py_,ang,sd,u,j) in kids:      # twigs go behind the stem
        if depth>0 and .30<u<.88 and r.rand()<(.42 if depth>1 else .26): wand(s,px_,py_,ang+sd*r.uniform(24,38),L*(1-u)*r.uniform(.62,.95),w*(1-u)**.62*.62,col,seed*7+j,depth-1,sway)
    ww=W_*P; ww=ww*1.
    if not LEAFY: s.strip(c,ww,ww,np.array(col,np.float32),sep=2.7,dark=.80,shade=1.05,edge=1.25 if w>.012 else 1.0)
    for (px_,py_,ang,sd,u,j) in kids:      # buds, one scale each, lying close to the stem; a scar under each
        hw=W_[j]; b=np.deg2rad(ang+sd*90); bx,by=px_+np.cos(b)*hw*.75,py_+np.sin(b)*hw*.75; L_=r.uniform(.034,.050)
        if LEAFY: leaf(s,bx,by,ang+sd*(34+L_*300),L_*4.6,seed*97+j,sd); continue
        s.blade(bx,by,ang+sd*11,L_,.0026,(176,96,60),form='lance',sep=2.2,edge=.9)
    if marks is not None: marks.append((c,W_))
    return c,W_
def leaf(s,x,y,a,L,seed,sd):
    """Prairie willow leaf: long, widest past the middle, grey-green with a pale midrib."""
    r=np.random.RandomState(seed%2**31); col=np.array([(124,146,88),(142,160,98),(112,136,86),(156,168,108)][r.randint(4)],float); b=-sd*r.uniform(.2,.7)
    s.blade(x,y,a,L,L*.034,col,bend=b,form='lance',sep=2.5,edge=1.); s.blade(x,y,a,L*.9,.0006,(206,212,160),bend=b*.9,form='lance',sep=9,edge=.3)
def shrub():
    far=Pg(11); near=Pg(12); marks=[]
    for i,(x,a,L,w) in enumerate(((-.10,122,1.45,.012),(.09,64,1.5,.012),(-.03,98,1.75,.013),(.12,52,1.2,.011),(-.13,134,1.1,.010),(.03,80,1.7,.012))): wand(far,x,.0,a,L,w,BARK[(i+1)%4],31+i,1)
    for i,(x,a,L,w) in enumerate(((-.07,112,1.95,.016),(.10,58,1.62,.014),(.015,88,2.16,.018),(-.12,128,1.55,.013),(.065,72,2.0,.016))): wand(near,x,-.03,a,L,w,BARK[i%4],51+i,2,marks=marks)
    return over(pale(far.b,.46),near.b),marks
def eggring(pg,x,y,hw,h,t,rows,seed=3,col=((232,200,146),(218,182,126),(206,186,136),(224,190,140))):
    """A sleeve of eggs glued on end round a twig, each row climbing a little, ragged at both ends (centre x,y; twig half width hw; sleeve height h; lean t degrees)."""
    r=np.random.RandomState(seed); R_=hw*1.70; dv=h/rows; a=dv*.60; c_=np.deg2rad(t); per=int(round(2*np.pi*R_/(a*1.86))); E=[]
    for i in range(-3,rows+4):
        for j in range(per):
            ph=(j+.5*(i%2)+r.uniform(-.09,.09))/per*2*np.pi-np.pi; v=(i-(rows-1)/2)*dv+.16*R_*ph+r.uniform(-.07,.07)*a
            if abs(ph)>1.60: continue
            top=.5+.07*np.sin(ph*1.9+1.)-.10*ss(.5,1.6,ph); foot=-.5-.06*np.sin(ph*1.6+.4)+.14*ss(.3,1.5,-ph)
            if not foot<v/h<top: continue
            E.append((np.cos(ph)+.02*(v/h),R_*np.sin(ph),v,ph,r.randint(4)))
    body=np.zeros((M,M),np.float32)
    for z,u,v,ph,k in E: X_,Y_=x+u*np.cos(c_)-v*np.sin(c_)*0+v*np.sin(c_),y+u*np.sin(c_)-v*np.cos(c_); body=np.maximum(body,np.clip((a*1.02-np.hypot(LN.xx/M-X_,LN.yy/M-Y_))*M+.5,0,1))
    pg.shadow(body,12,12,k=.7,r=9); pg.wash(cv2.erode(body,np.ones((9,9),np.uint8)),(92,64,44))      # dark between the eggs
    for z,u,v,ph,k in sorted(E):
        X_,Y_=x+u*np.cos(c_)+v*np.sin(c_),y+u*np.sin(c_)-v*np.cos(c_); zz=max(z,0); wide=a*(.62+.40*zz)
        shade=.70+.34*zz-.10*np.sin(ph); LN.egg(pg,X_,Y_,wide,a*1.02,t+r.uniform(-14,14),np.array(col[k],float)*shade*r.uniform(.96,1.04),'plain',seed=seed+abs(int(1000*z))+k,hoop=8,sh=0,dark=1.0+.35*(1-zz))
        q=np.hypot((LN.xx/M-X_-u*.05)/(wide*.13),(LN.yy/M-Y_-a*.10)/(a*.11)); pg.pen(np.clip((1-q)*a*M*.11+.5,0,1)*(z>.3),.42)       # the dimple in the free end
def glasspage(): pg=LN.Page((238,236,222)); LN.ruled(pg,.08,13); return pg
def twigband(pg,P_,hw,col,seed=4):
    keep=(PL.N,PL.px); n=M; PL.N=n; PL.px=lambda x,y:(x*n,y*n); s=Plant(seed); s.b=np.zeros((n,n,4),np.float32); c=s.cv(P_,200); w=np.full(200,hw*n)*(1+.03*np.sin(np.linspace(0,9,200))); s.strip(c,w,w,col,sep=8.,dark=.86,edge=4.4)
    r=s.r
    for _ in range(26):      # breathing pores
        i=r.randint(6,194); u=r.uniform(-.8,.8); d=c[i+1]-c[i-1]; d=d/np.hypot(*d); q=c[i]+np.array([-d[1],d[0]])*u*hw*n; L=r.uniform(6,13); s.strip(np.stack([q-d*L+0*q,q,q+d*L]),np.array([1.,3.6,1.]),np.array([1.,3.6,1.]),(222,192,150),sep=9,edge=1.2)
    PL.N,PL.px=keep; b=s.b; pg.c=pg.c*(1-b[...,3:])+b[...,:3]; return c
def finishglass(pg,n=640):
    a=cv2.resize(pg.c,(n,n),interpolation=cv2.INTER_AREA).clip(0,255); Y,X=np.mgrid[0:n,0:n].astype(np.float32); d=np.hypot(X-n/2+.5,Y-n/2+.5); m=np.clip(.488*n-d+.5,0,1); a=np.dstack([a*m[...,None],m]); q=np.maximum(np.clip(5-np.abs(d-.484*n),0,1),.7*np.clip(1.6-np.abs(d-.497*n),0,1)); return over(a.astype(np.float32),flat(np.broadcast_to(INK,(n,n,3)),q))
def lensring():
    pg=glasspage(); twigband(pg,[(.40,-.05),(.47,.3),(.52,.65),(.60,1.05)],.078,(150,104,76)); eggring(pg,.497,.50,.078,.56,-9,12); return finishglass(pg)
def lenstent():
    pg=glasspage(); twigband(pg,[(.36,-.05),(.45,.3),(.52,.65),(.62,1.05)],.066,(146,122,104)); tentmass(pg); return finishglass(pg)
def tentmass(pg,x=.492,y=.50,t=-10):
    """A tent caterpillar's eggs: a spindle round the twig under a dark, shining, bubbled varnish. No single egg shows."""
    from scipy.spatial import cKDTree
    r=np.random.RandomState(8); c_=np.deg2rad(t); X=LN.xx/M-x; Y=LN.yy/M-y; u=X*np.cos(c_)+Y*np.sin(c_); v=-X*np.sin(c_)+Y*np.cos(c_); q=np.clip(v/.345,-1,1)
    w=(.064+.092*np.clip(1-np.abs(q)**2.,0,1)**.8)*(1+.05*np.sin(v*23+1)+.03*np.sin(v*51)); m=np.clip((w-np.abs(u))*M+.5,0,1)*np.clip((.345+.012*np.sin(u*90)-np.abs(v))*M+.5,0,1)
    pg.shadow(m,12,12,k=.8,r=10); s=np.clip(u/w,-1,1); zf=np.sqrt(1-s*s); ph=np.arcsin(s*.995)*.15
    n=1500; A=r.uniform(-.27,.27,n); B=r.uniform(-.37,.37,n)      # bubbles, spread evenly by pushing each to the middle of its own cell
    S_=np.stack([A,B],1); g=np.stack(np.meshgrid(np.linspace(-.27,.27,300),np.linspace(-.37,.37,400)),-1).reshape(-1,2)
    for _ in range(4): i=cKDTree(S_).query(g)[1]; k=np.bincount(i,minlength=n).clip(1); S_=np.stack([np.bincount(i,g[:,d],n)/k for d in(0,1)],1)
    b=m>0; p=np.stack([ph[b]*1.0+.004*np.sin(v[b]*70),v[b]],1); D,I=cKDTree(S_).query(p,k=2); d1=np.zeros((M,M),np.float32); d2=d1.copy(); tone=d1.copy(); d1[b]=D[:,0]; d2[b]=D[:,1]; tone[b]=r.rand(n)[I[:,0]]; wall=(d2-d1)*M
    L=-s*.50-q*.30+zf*.62; C=LN.C3(112,82,62)*(.62+.62*np.clip(L,0,1))[...,None]*(.84+.30*tone)[...,None]; lump=.6*nz_(5,60)+.4*nz_(6,26); C=C*(1+.16*lump)[...,None]; pg.wash(m,C.clip(0,255))
    T=np.clip(.70-L*.72,0,1); pg.pen(m*np.clip(5.5+3*T-wall,0,1)*np.clip(.5+.8*T,0,1),.95); f=(LN.yy*.96+LN.xx*.25+18*zf)/9; pg.pen(m*LN.line(f,np.clip(.06+.62*T**1.3,0,.75),9),.8)
    gl=np.clip((ss(.42,.78,L+.16*lump))*1.3,0,1)*(wall>9)*(((d1*M)>5)&((d1*M)<9)); pg.wash(m*gl*.85,LN.C3(250,238,214)); big_=ss(.93,1.02,L+.16*nz_(9,34)); pg.wash(m*big_*(wall>8)*.62,LN.C3(252,244,226))
    e=(w-np.abs(u))*M; pg.pen(m*np.clip(5-e,0,1),.95); pg.pen(m*np.clip(5-(.345-np.abs(v))*M,0,1),.8)
def nz_(seed,s): return LN.nz(seed,s)
def soilroots():
    """The ground, with a willow's roots in place of the prairie dock's."""
    keep=Pg.strip; t=Q.tube; ST=[]
    src=open(Q.__file__).read(); i=src.index('def soil():'); j=src.index('TUN=['); body=src[i:j]
    a=body.index('    ro=(190,152,110)'); body=body[:a]+"    return s.b\n"; body=body.replace("if abs(x)<.44+.1*z and z>-1.35: continue","pass"); ns=dict(vars(Q)); exec(body,ns); b=ns['soil'](); s=Pg(21); s.b=b; ro=(176,132,92)
    for q,w in (([(-.03,-.0),(-.10,-.22),(-.30,-.44),(-.62,-.62),(-1.1,-.74),(-1.7,-.70)],.034),([(.05,-.0),(.10,-.26),(.34,-.52),(.74,-.66),(1.15,-.92),(1.6,-1.0)],.034),([(.0,0),(-.02,-.30),(.05,-.66),(-.04,-1.0),(.03,-1.6)],.036),([(-.06,.0),(-.28,-.16),(-.62,-.24),(-1.0,-.20),(-1.5,-.30)],.024),([(.08,.0),(.36,-.17),(.72,-.22),(1.2,-.16),(1.7,-.28)],.024),([(-.16,-.33),(-.22,-.62),(-.44,-.95),(-.5,-1.5)],.018),([(.22,-.42),(.30,-.8),(.56,-1.2),(.6,-1.6)],.018),([(-.7,-.65),(-.86,-.9),(-1.2,-1.05)],.010),([(.8,-.7),(1.1,-.62),(1.5,-.70)],.010)): tube(s,q,w,.004,ro,sep=3.,dark=.85)
    return s.b
def sprite(f,w,h,z):
    """A small thing without its page: drawn on white and on black, the difference is what shows through."""
    a,b=[LN.Page(c) for c in((255,255,255),(0,0,0))]; [f(p) for p in(a,b)]; al=np.clip(1-(a.c-b.c).mean(2)/255,0,1); im=np.dstack([b.c,al]); X_,Y_=int(M*(1-w)/2),int(M*(1-h)/2); im=im[Y_:M-Y_,X_:M-X_]; return cv2.resize(im,None,fx=z,fy=z,interpolation=cv2.INTER_AREA)
if __name__=='__main__':
    out=sys.argv[1]; only=set(sys.argv[2].split(',')) if len(sys.argv)>2 else None; os.makedirs(out,exist_ok=True); f=out+'/buck.json'; J=json.load(open(f)) if os.path.exists(f) else dict(layer={},size={},stems=[]); do=lambda n: not only or n in only
    if do('willow'): b,mk=shrub(); layer(out,'willow',b,J['layer'],1.,80); J['stems']=[[[round(float(c[i][0]/P+X0),3),round(float(Y1-c[i][1]/P),3),round(float(w[i]),4)] for i in range(0,70,6)] for c,w in mk]
    if do('willow-ground'): layer(out,'willow-ground',soilroots(),J['layer'],.8,66)
    if do('willow-leaves'): LEAFY=True; b,_=shrub(); layer(out,'willow-leaves',b,J['layer'],1.,78); LEAFY=False
    if do('ring'): a=sprite(lambda p:eggring(p,.5,.5,.078,.56,0,12),.40,.70,.22); save(out,'ring',a,90); J['size']['ring']=[round(.15*a.shape[1]/a.shape[0],4),.15]
    if do('tent'): a=sprite(lambda p:tentmass(p,.5,.5,0),.42,.78,.20); save(out,'tent',a,90); J['size']['tent']=[round(.12*a.shape[1]/a.shape[0],4),.12]
    J['size']['ring-lens']=J['size']['tent-lens']=[.84,.84]
    if do('ring-lens'): save(out,'ring-lens',lensring(),86)
    if do('tent-lens'): save(out,'tent-lens',lenstent(),86)
    json.dump(J,open(f,'w'),separators=(',',':'))
