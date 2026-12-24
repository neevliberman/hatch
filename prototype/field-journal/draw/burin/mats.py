"""Leaves, stems, bark, wood and soil from open photos, engraved once and kept (/tmp/an/m-*.png) for pages.py."""
from animals import *
def cutout(n): z=np.load(f'/tmp/mat/{n}.npz'); return z['c'][...,::-1].astype(np.float32),z['m']>127
def straight(c,m,ax,size):
    """Turned so that the stalk end lies left and the tip right, `size` long. ax: stalk and tip as shares of the picture."""
    H,W=m.shape; (x0,y0),(x1,y1)=[(a*W,b*H) for a,b in ax]; L=np.hypot(x1-x0,y1-y0); k=size/L; A=cv2.getRotationMatrix2D((x0,y0),np.rad2deg(np.arctan2(y1-y0,x1-x0)),k); w,h=int(size*1.16),int(size*.95); A[:,2]+=[size*.08-x0,h/2-y0]
    return cv2.warpAffine(c,A,(w,h),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255),cv2.warpAffine(m.astype(np.float32),A,(w,h))>.5
def leafy(c,m,sep=5.,sat=1.15,lo=30,hi=80,seed=1,green=0,dark=0):
    c=fill(c,m,3); L=lab(c); l=L[...,0]; size=np.sqrt(m.sum()); s=-1 if dark else 1; v=(l+.5*L[...,2]*(1-dark))
    big=ridges(v,m,(3.,5.),s); vein=ss(.25,1.,big/np.percentile(big[m],98.2)); t,co=grain(vein*60+v*.35,m,2.,size*.035); t2,_=grain(vein*60+v*.35,m,2.,size*.09); k=ss(.25,.6,co); t=np.arctan2(np.sin(2*t)*k+np.sin(2*t2)*(1-k),np.cos(2*t)*k+np.cos(2*t2)*(1-k))/2
    f=None
    if green:
        def f(F): h=np.arctan2(F[...,2],F[...,1]); q=np.hypot(F[...,1],F[...,2]).clip(18,52); h=2.12+(h-2.12)*.35*(np.abs(h-2.12)<1.2); F[...,1]=q*np.cos(h); F[...,2]=q*np.sin(h); return F
    return solid(c,m,t,sep=sep,det=.75,fine=.016,lo=lo,hi=hi,sat=sat,gain=.5,base=.10,struct=(1.4,2.4) if dark else (.8,1.2),sk=.75 if dark else .15,ml=22,wander=.012,ew=(.6,2.4),seed=seed,hue=f)
def sheetm(c,m,sep,t=None,**k): 
    c=fill(c,m,2); g,co=grain(lab(c)[...,0],m,2.,k.pop('big',9)); o=dict(det=.8,fine=.02,lo=26,hi=78,sat=1.05,gain=.55,base=.08,struct=(1.6,2.8),sk=.8,ml=18,wander=.02,ew=(.7,2.6)); o.update(k); return solid(c,m,g if t is None else t,sep=sep,**o)
N=1040
def cherry(L=1000):
    """A black cherry leaf: outline and colour from the photo; midrib, side veins and the fine teeth drawn as they grow."""
    c,m=straight(*cutout('cherry'),[(.055,.075),(.93,.915)],L); c=fill(c,m,4); H,W=m.shape; r=np.random.RandomState(3); y,x=np.mgrid[0:H,0:W].astype(np.float32); X=np.arange(W); a=m.argmax(0).astype(float); b=H-1-m[::-1].argmax(0).astype(float); on=m.any(0); x0,x1=np.nonzero(on)[0][[0,-1]]
    u=((X-x0)/(x1-x0)).clip(0,1); mid=H/2+18*np.sin(u*np.pi*1.05); half=.185*L*np.sin(np.pi*u**.86)**.80*(1-.30*ss(.80,1.,u)); half=half*(1+.012*np.sin(X/57.)); tp=X/15.; saw=(tp-np.floor(tp)); up=mid-half*(1.)-4.6*saw*ss(0,.12,u)*ss(1,.93,u); dn=mid+half*.97+4.6*saw*ss(0,.12,u)*ss(1,.93,u); M=np.clip(y-up[None]+.5,0,1)*np.clip(dn[None]-y+.5,0,1)*((X>=x0)&(X<=x1)); M=M>.5
    vein=np.zeros((H,W),np.float32); P_=[]
    for k in range(26):
        s=1 if k%2 else -1; q=.035+.93*(k/26)**.93; xs=x0+q*(x1-x0); T=np.linspace(0,1,40); h=np.interp(xs,X,half); px=xs+T*h*.92+T**3*h*.42; py=np.interp(xs,X,mid)+s*(T**.92)*np.minimum(h*.99,np.interp(px,X,half)*.94); P_.append(np.stack([px,py],1).astype(np.float32))
    vein=lay((H,W),P_,np.full((H,W),2.7,np.float32),1,200,rough=.08); mr=np.stack([np.linspace(x0-26,x1-6,200),np.interp(np.linspace(x0-26,x1-6,200),X,mid)],1).astype(np.float32); rib=lay((H,W),[mr],np.interp(x,[x0,x1],[10,2.4]).astype(np.float32),2,30,rough=.03); big=np.maximum(vein*.8,rib)
    # the lines run with the side veins, on both sides of the midrib
    s=np.sign(y-mid[None]); d=np.abs(y-mid[None])/np.maximum(half[None],1); t=s*(np.pi*.265-.30*d.clip(0,1)**1.5)
    ph=np.zeros((H,W),np.float32); e=G(vein,7); sh=np.clip(np.roll(e,(5,4),(0,1))*3.2-.35*vein*4,0,1); l=lab(c)[...,0]; l=G(l,8); T=.20+.42*sh+.24*ss(-.2,1.,s*d)+.20*ss(.75,1.,d)+.10*r.randn(1)[0]*0+.012*(mb(l,M,40)-l); T=np.clip(T,0,1)*(1-.95*np.clip(big*1.5,0,1))
    A=lay((H,W),strokes(t,T,4.7,M,.06,4,20,.012),4.7*(.06+.66*T**1.25),4,18); B=lay((H,W),strokes(t+1.0,ss(.5,.95,T),4.7,M,.12,5,12),4.7*.4*ss(.5,.95,T),5,10); w=np.array([112,146,74],np.float32)*(1+.16*(G(r.randn(H,W).astype(np.float32),40)*40).clip(-1,1)[...,None])*(1-.16*(s*d)[...,None]); w=w*(1-big[...,None]*.75)+np.array([188,204,134],np.float32)*big[...,None]*.75
    stalk=lay((H,W),[np.stack([np.linspace(4,x0+8,60),np.interp(x0,X,mid)+8*(1-np.linspace(0,1,60))**2],1).astype(np.float32)],np.full((H,W),13,np.float32),3,6)>.4; M2=M|stalk; w=np.where((stalk&~M)[...,None],np.array([150,120,84],np.float32),w); e=contour(M2,(-.6,-.8),.9,3.2); return finish(w,1-(1-A*.9)*(1-B*.75)*(1-e*.95),M2)
def tile(p,box,turn=0,size=(1200,1200)):
    im=cv2.imread(p)[...,::-1]; H,W=im.shape[:2]; a,b,c,d=box; im=im[int(b*H):int(d*H),int(a*W):int(c*W)]; im=np.rot90(im,turn).copy(); h,w=im.shape[:2]; z=max(size[0]/w,size[1]/h); im=cv2.resize(im,None,fx=z,fy=z,interpolation=cv2.INTER_AREA if z<1 else cv2.INTER_CUBIC)[:size[1],:size[0]].astype(np.float32); return im
def even(im,to=None,keep=1.):
    """Takes out the photo's slow light so one side is not darker than the other."""
    s=max(im.shape)*.12; b=G(im,s); r=im-b+im.mean((0,1)); 
    if to is not None: r=(r-r.mean((0,1)))*keep+np.array(to,np.float32)
    return r.clip(0,255)
def make():
    from multiprocessing import Process
    sys.path.insert(0,'/tmp/young'); from q import find
    big=lambda q,n: f'/tmp/young/big/{find(q)[n]["id"]}.jpg'; os.chdir('/tmp/young')
    J={}
    def add(n): 
        def d(f): J[n]=f; return f
        return d
    J['cherry']=cherry
    J['milk']=lambda:leafy(*straight(*cutout('milk'),[(.62,.10),(.29,.955)],1000),green=1,hi=78)
    J['dill']=lambda:leafy(*straight(*cutout('dill'),[(.36,.86),(.94,.06)],900),green=1,sep=4.2,hi=74)
    for k,(n,a) in dict(a=('dryA',[(.80,.90),(.30,.10)]),b=('dryB',[(.52,.94),(.47,.06)]),c=('dryC',[(.55,.93),(.42,.12)]),d=('dryD',[(.16,.56),(.85,.18)]),e=('dryE',[(.21,.48),(.93,.6)]),f=('dryF',[(.12,.19),(.7,.75)])).items(): J['dry'+k]=lambda n=n,a=a:leafy(*straight(*cutout(n),a,430),sep=4.2,lo=30,hi=78,dark=1)
    full=lambda:np.ones((1200,1200),bool)
    J['bark']=lambda:sheetm(even(tile('/tmp/mat/bark54.png',(.17,.05,.83,.80)),(126,112,100),1.15),full(),5.4,big=7)
    J['rind']=lambda:sheetm(even(tile('/tmp/mat/bark54.png',(.25,.1,.75,.55),1),(112,97,84),1.1),full(),5.,big=7)
    J['wood']=lambda:sheetm(even(tile(big('Cerambycidae:larva',4),(.17,0,.98,.49)),(208,174,126),.7),full(),6.,big=14,hi=84,base=.02,gain=.35)
    def crumble():
        """Fine soil: many small pieces of the two photos laid over each other, so that no clod or root repeats."""
        src=[even(tile(big(q,n),b,0,(560,560)),(140,110,86),.9) for q,n,b in(('Popillia japonica:larva',13,(0,.5,.5,1)),('Popillia japonica:larva',11,(.80,.35,1,.9)))]; src=[(x-G(x,14))*.95+np.array([140,110,86],np.float32) for x in src]; r=np.random.RandomState(4); o=np.full((1320,1320,3),1,np.float32)*np.array([140,110,86],np.float32)
        for _ in range(800):
            a=src[r.randint(2)]; p=150; y,x=r.randint(0,560-p,2); t=np.rot90(a[y:y+p,x:x+p],r.randint(4)); d=np.hypot(*(np.mgrid[0:p,0:p]-p/2)); w=ss(p*.5,p*.40,d+G(r.randn(p,p).astype(np.float32),6)*60)[...,None]; Y,X=r.randint(0,1320-p,2); o[Y:Y+p,X:X+p]=o[Y:Y+p,X:X+p]*(1-w)+t*w*r.uniform(.94,1.06)
        return o[60:1260,60:1260].clip(0,255)
    J['soil0']=lambda:sheetm(crumble(),full(),4.6,t=(.35*G(np.random.RandomState(2).randn(1200,1200).astype(np.float32),18)*36).clip(-.7,.7),ml=6,wander=.03,gain=.46,base=.02,det=.7,sk=.25,struct=(2.,3.),cap=.9)
    def run(n): cv2.setNumThreads(1); a=J[n](); cv2.imwrite(f'/tmp/an/m-{n}.png',cv2.cvtColor(np.asarray(a),cv2.COLOR_RGBA2BGRA)); print(n,a.shape,flush=True)
    only=sys.argv[1].split(',') if len(sys.argv)>1 else list(J); P=[]
    for n in only:
        while sum(p.is_alive() for p in P)>=4: __import__('time').sleep(.2)
        p=Process(target=run,args=(n,)); p.start(); P.append(p)
    [p.join() for p in P]
if __name__=='__main__': make()
