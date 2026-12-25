"""python grounds.py out [name...]: what lies round a winter sleeper seen close: soil, bark, wood, litter, the bed of a pond. Each repeats without a seam, both ways,
and is paler and quieter than any animal. SIZE px stand for about 2.2 lengths of the animal's own drawing."""
import sys,os,re
sys.path.insert(0,'/tmp/burin'); src=open('/tmp/burin/pages.py').read(); exec(compile(re.sub(r'^N=1040;','N=1400;',src.split("if __name__")[0],flags=re.M),'pages','exec'))
S3=3; PAPER=np.float32([246,240,226])
def periodic(seed,s): g=nd.gaussian_filter(np.random.RandomState(seed).randn(N,N).astype(np.float32),s,mode='wrap'); return g/g.std()
class Sheet:
    """Drawn three times too large; whatever leaves one side comes in on the other."""
    def __init__(s,base): s.im=cv2.resize(base.clip(0,255).astype(np.uint8),(N*S3,N*S3),interpolation=cv2.INTER_LINEAR)
    def poly(s,p,col):
        p=np.asarray(p,float); lo,hi=p.min(0),p.max(0)
        for ox in(-N,0,N):
            for oy in(-N,0,N):
                if hi[0]+ox<0 or lo[0]+ox>N or hi[1]+oy<0 or lo[1]+oy>N: continue
                cv2.fillPoly(s.im,[((p+[ox,oy])*S3*16).astype(np.int32)],tuple(float(c) for c in col),cv2.LINE_AA,4)
    def line(s,p,w,col):
        """A burin line: `w` widths along it."""
        p=np.asarray(p,float); d=np.gradient(p,axis=0); L=np.hypot(*d.T)+1e-6; n=np.stack([-d[:,1]/L,d[:,0]/L],1)*np.asarray(w,float)[:,None]/2; s.poly(np.concatenate([p+n,(p-n)[::-1]]),col)
    def done(s): return cv2.resize(s.im,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)
def swell(n,w): return w*np.sin(np.linspace(.04,np.pi-.04,n))**.7
def stone(sh,r,x,y,s,col,ink,squash=.72,hatch=1.,lw=1.):
    t=np.linspace(0,2*np.pi,30,endpoint=False); a=r.uniform(0,np.pi); q=1+.13*np.sin(2*t+r.uniform(0,6))+.08*np.sin(3*t+r.uniform(0,6))+.04*np.sin(5*t+r.uniform(0,6)); k=np.stack([np.cos(t)*q,np.sin(t)*q*squash],1)@np.array([[np.cos(a),np.sin(a)],[-np.sin(a),np.cos(a)]])*s; p=k+[x,y]
    sh.poly(p+[s*.10,s*.16],np.array(ink)*.55+np.array(col)*.45); sh.poly(p,col); f=(k[:,0]*.5+k[:,1]*.86)/s
    # its outline swells on the side away from the light
    o=np.argsort((np.arctan2(k[:,1],k[:,0])-np.arctan2(.86,.5)+np.pi)%(2*np.pi)); c=p[o]; sh.line(c,(.35+2.1*ss(-.2,1.,f[o]))*lw*min(1.4,(s/16)**.5)*np.r_[0,np.ones(28),0],ink)
    m=int(s*.42*hatch)
    for j in range(m):      # curved strokes that follow the round of it
        u=(j+.6)/m; g=.30+.62*u; w0,w1=np.arctan2(.86,.5)-1.15+.4*u,np.arctan2(.86,.5)+1.15-.4*u; th=np.linspace(w0,w1,12)+r.uniform(-.1,.1); R=np.interp(th%(2*np.pi),np.sort(np.arctan2(k[:,1],k[:,0])%(2*np.pi)),np.hypot(*k.T)[np.argsort(np.arctan2(k[:,1],k[:,0])%(2*np.pi))]); sh.line(np.stack([x+R*g*np.cos(th),y+R*g*np.sin(th)],1),swell(12,(.35+.95*u)*lw),ink)
def crumbs(seed,base,tones,ink,big=26,n=2600):
    r=np.random.RandomState(seed); sh=Sheet(np.zeros((N,N,3),np.float32)+np.float32(base)); q=periodic(seed+1,34); w=periodic(seed+2,60)
    for y0 in np.arange(0,N,4.375):      # fine level strokes, closer to touching where the earth is dense
        x=r.uniform(0,60)
        while x<N: L=r.uniform(24,90); xs=np.linspace(x,x+L,14); d=q[int(y0)%N,int(x+L/2)%N]; sh.line(np.stack([xs,y0+2.2*w[int(y0)%N,(xs.astype(int))%N]],1),swell(14,1.0+.75*np.clip(d,-1,1.6)),np.float32(ink)*.6+np.float32(base)*.4); x+=L+r.uniform(2,10)
    sz=np.sort(np.exp(r.normal(2.05,.48,n)).clip(3.5,big))[::-1]
    for s in sz: x,y=r.uniform(0,N,2); stone(sh,r,x,y,s,np.float32(tones[r.randint(len(tones))])*r.uniform(.95,1.05),ink,r.uniform(.62,.9),.9,.8)
    return sh,r
def rootlet(sh,r,col,ink,L,w):
    x,y=r.uniform(0,N,2); a=r.uniform(.2,2.9); p=[]; 
    for _ in range(int(L/7)): p.append((x,y)); a+=r.normal(0,.13)+(1.5-a)*.02; x+=7*np.cos(a); y+=7*np.sin(a)
    p=np.array(p); W=np.linspace(w,w*.25,len(p)); sh.line(p+[1,2.4],W+1.6,np.array(ink)*.6+np.array(col)*.4); sh.line(p,W+1.2,ink); sh.line(p-[.2,.3],W,col)
    for j in range(5,len(p)-4,r.randint(7,13)): b=a+(-1)**j*.9; q=[p[j]]; [q.append(q[-1]+6*np.array([np.cos(b+i*.05),np.sin(b+i*.05)])) for i in range(r.randint(4,10))]; sh.line(q,np.linspace(w*.45,.5,len(q))+.8,ink); sh.line(q,np.linspace(w*.45,.3,len(q)),col)
def soil_():
    ink=(138,112,86); sh,r=crumbs(5,(214,192,160),[(226,207,178),(219,198,168),(232,215,189),(213,190,158)],ink)
    for _ in range(20): x,y=r.uniform(0,N,2); stone(sh,r,x,y,r.uniform(13,30),np.float32((222,217,206))*r.uniform(.96,1.04),(118,108,98),r.uniform(.6,.85),1.,1.)
    for _ in range(9): rootlet(sh,r,(238,222,192),ink,r.uniform(160,420),r.uniform(2.,4.6))
    return sh.done()
def seamless(a,ov=170,axes=(0,1)):
    """Cuts the sheet so that it meets itself, along the path where the two sides differ least."""
    for ax in axes:
        a=a if ax else a.transpose(1,0,2); H,W=a.shape[:2]; L,R=a[:,:ov],a[:,W-ov:]; e=((L-R)**2).sum(2); e=G(e.astype(np.float32),1.); e=np.concatenate([e]*3); C=e.copy()
        for y in range(1,len(C)): q=C[y-1]; C[y]+=np.minimum(q,np.minimum(np.r_[q[1:],1e12],np.r_[1e12,q[:-1]]))
        x=np.zeros(len(C),int); x[-1]=C[-1].argmin()
        for y in range(len(C)-2,-1,-1): j=x[y+1]; lo=max(0,j-1); x[y]=lo+C[y,lo:j+2].argmin()
        x=x[H:2*H]; m=ss(-1.5,1.5,np.arange(ov)[None]-x[:,None])[...,None]; a=np.concatenate([R*(1-m)+L*m,a[:,ov:W-ov]],1); a=a if ax else a.transpose(1,0,2)
    return a
def pale(a,light,ink,g=.75,lo=30,hi=150,keep=.3):
    l=a@np.float32([.3,.59,.11]); k=(np.clip((l-lo)/(hi-lo),0,1)**g)[...,None]; c=np.float32(ink)*(1-k)+np.float32(light)*k; return c+(a-l[...,None])*keep
def bark_(): return pale(seamless(cv2.resize(pic('m-bark')[...,:3],(1580,1580),interpolation=cv2.INTER_CUBIC),180),(233,225,210),(134,118,104),.55,22,135,.2)
def wood_():     # sawn along the grain: year rings as long lines that sway together and close round a knot; both ends meet
    r=np.random.RandomState(9); sh=Sheet(np.zeros((N,N,3),np.float32)+np.float32([244,229,199])*(1+.018*periodic(2,60)[...,None])); X=np.linspace(0,N,181); w=2*np.pi/N; K=[(330,420,30,150),(1010,980,24,120)]
    def Y(y,x):
        o=y+26*np.sin(w*x+.4+y*.0022)+9*np.sin(2*w*x+y*.006)+3.2*np.sin(5*w*x+y*.017)
        for kx,ky,ka,kb in K:
            dy=(y-ky+N/2)%N-N/2; dx=(x-kx+N/2)%N-N/2; o=o+np.sign(dy+.01)*ka*np.exp(-(dy/70)**2)*np.exp(-(dx/kb)**2)
        return o
    y=0.
    while y<N-6:
        gap=r.uniform(11,40); late=r.uniform(.3,1.)                    # spring wood is open, summer wood dense and dark
        for j in range(int(gap/3.6)):
            q=y+j*3.6; d=(j*3.6/gap)**2.2*late; x=x0=r.uniform(0,N)           # a stroke that runs over the edge comes in again at the other
            while x<x0+N:
                L=r.uniform(60,360)*(.5+d); e=min(x0+N,x+L)
                if r.rand()<.16+.95*d:
                    t=np.linspace(x,e,max(4,int((e-x)/9)))
                    for o in ((0,) if e<=N else (0,-N)): sh.line(np.stack([t+o,Y(q,t)],1),swell(len(t),.7+2.5*d),np.float32([188,152,110])*(1-.18*d))
                x=e+r.uniform(3,50)*(1.2-d)
        y+=gap
    for kx,ky,ka,kb in K:
        for j,s_ in enumerate(np.linspace(1,.16,7)): t=np.linspace(0,2*np.pi,50); g=np.stack([kx+s_*ka*2.3*np.cos(t),Y(ky,np.float64(kx))-0+s_*ka*.92*np.sin(t)],1); sh.poly(g,np.float32([232,206,166])*(1-.05*j)); sh.line(g,1.1+.9*np.sin(t+.9),(168,130,92))
    return sh.done()
def leaves(seed,n,z,wash,tone,b):
    r=np.random.RandomState(seed); g=1.42; sp=int(np.ceil(np.sqrt(n))); at=[((i+.5+r.uniform(-.42,.42))/sp,(j+.5+r.uniform(-.42,.42))/sp) for i in range(sp) for j in range(sp)]; r.shuffle(at)
    for x,y in at:
        k=DRY[r.randint(6)]; l=pic('m-dry'+k); y_=l[...,:3]@np.float32([.3,.59,.11]); m=.72; l=np.dstack([l[...,:3]*(1-m)+y_[...,None]*np.float32(tone)*m,l[...,3]]); l[...,:3]=l[...,:3]*(1-wash)+l[...,3:]*PAPER*np.float32([.985,.95,.88])*wash; q=r.uniform(*z)*N/430; t=r.uniform(0,360); fl=r.rand()<.5; w=blank()
        for ox in(-1,0,1):
            for oy in(-1,0,1):
                if -.25<x+ox<1.25 and -.25<y+oy<1.25: w=over(w,warp(l,x+ox,y+oy,q,t,fl))
        s=cv2.copyMakeBorder(w[...,3],20,20,20,20,cv2.BORDER_WRAP); s=G(cv2.warpAffine(s,np.float32([[1,0,4],[0,1,6]]),(s.shape[1],s.shape[0])),3.2)[20:-20,20:-20]; b=b*(1-(s*.42)[...,None]*np.float32([.8,.9,1.])); b=b*(1-w[...,3:])+w[...,:3]
    return b
def litter_(): b=np.zeros((N,N,3),np.float32)+np.float32([196,172,140]); return leaves(3,64,(.36,.5),.46,(1.22,1.05,.84),b)
def mud_():
    ink=(118,122,112); sh,r=crumbs(8,(196,200,188),[(214,214,200),(206,207,193),(221,220,207),(199,200,186)],ink,20,2300); b=sh.done(); b=leaves(11,9,(.26,.34),.62,(1.02,1.0,.90),b); return b
def air(): return np.zeros((N,N,3),np.float32)+np.float32([243,240,232])*(1-.012*periodic(3,120)[...,None].clip(-1.5,1.5))
def stick(sh,p,w0,w1,col,ink):
    """A far twig: pale, its shaded side ruled."""
    p=np.asarray(p,float); W=np.linspace(w0,w1,len(p)); d=np.gradient(p,axis=0); L=np.hypot(*d.T)+1e-6; n=np.stack([-d[:,1]/L,d[:,0]/L],1); n*=np.sign((n@[.5,.86]).mean()+1e-6); sh.line(p,W+1.6,ink); sh.line(p-n*.35,W,col)
    for u in(.12,.27,.40):
        if w0>5*u*2: sh.line(p+n*(W*u)[:,None],np.clip(W*.13,.5,2.2)*(.5+1.2*u),ink)
def twigs_():
    sh=Sheet(air()); r=np.random.RandomState(12)
    def tone(far): return np.float32([238,235,228])*(1-far)+np.float32([222,214,204])*far,np.float32([216,212,206])*(1-far)+np.float32([178,168,160])*far
    def grow(x,y,a,w,L,far,deep):
        p=[(x,y)]; b=[]; n=max(5,int(L/14)); a0=a
        for i in range(n): a+=r.normal(0,.05)+(a0-a)*.1; x+=14*np.cos(a); y+=14*np.sin(a); p.append((x,y)); b.append(a)
        if deep:
            for i in range(4,n-2,r.randint(6,10)): grow(*p[i],b[i]+(-1)**(i//3)*r.uniform(.5,.8),w*(1-.55*i/n)*.6,L*r.uniform(.3,.5),far,deep-1)
        c,k=tone(far); stick(sh,p,w,w*.4,c,k); q=p[-1]; stone(sh,r,q[0]+2*np.cos(a),q[1]+2*np.sin(a),max(2.2,w*.55),c,k,.55,0,.6)
    X=np.linspace(0,N,140)          # each limb runs right across, and so on for ever
    for far,y0,am,w in((.0,260,46,13),(.15,860,60,17),(.0,1180,36,10),(.7,560,54,19)):
        ph=r.uniform(0,6); f=lambda x:y0+am*np.sin(2*np.pi*x/N+ph)+am*.22*np.sin(6*np.pi*x/N+2*ph); at=r.uniform(20,120)
        while at<N-40:
            s=r.choice([-1,1]); d=np.arctan2(f(at+5)-f(at-5),10); grow(at,f(at),d+s*r.uniform(.55,.95)+(np.pi if r.rand()<.0 else 0),w*r.uniform(.4,.55),r.uniform(130,380),far,1); at+=r.uniform(110,240)
        c,k=tone(far); stick(sh,np.stack([X,f(X)],1),w,w,c,k)
    return sh.done()
def stems_():
    sh=Sheet(air()); r=np.random.RandomState(21); y=np.linspace(0,N,120)
    for far,m,w in((.0,11,5),(.3,8,7),(.6,3,9)):
        for _ in range(m):
            x=r.uniform(0,N); a,b=r.uniform(6,30),r.uniform(0,6); f=lambda t:x+a*np.sin(2*np.pi*t/N+b)+5*np.sin(4*np.pi*t/N+b*2); c=np.float32([240,232,212])*(1-far)+np.float32([222,204,172])*far; k=np.float32([212,204,188])*(1-far)+np.float32([164,146,120])*far; W=w*r.uniform(.8,1.2)
            for q in r.uniform(0,N,r.randint(0,3)):       # a dry blade from a joint
                s=r.choice([-1,1]); t=np.linspace(0,1,20); L=r.uniform(160,340); g=np.stack([f(q)+s*L*(.16*t+.42*t**2),q-L*(.95*t-.42*t**2.4)],1); v=W*(1.5*np.sin(np.pi*(.14+.86*t))**.7); sh.line(g,v+1.5,k); sh.line(g,v,c); sh.line(g+[s*.5,.3],v*.16,k)
            stick(sh,np.stack([f(y),y],1),W,W,c,k)
    return sh.done()
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out,exist_ok=True)
    for n in sys.argv[2:] or['soil','bark','wood','litter','mud','twigs','stems']: a=globals()[n+'_']().clip(0,255).astype(np.uint8); from PIL import Image; Image.fromarray(a).save(f'{out}/{n}.png'); print(n,a.shape,a.mean((0,1)).round())
