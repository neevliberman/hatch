from solid import *
from leaf import leaf
Z=.2
def twig_photo(L=2300,wide=400):
    """The end of a red oak twig with its buds, and the twig carried on backwards from its own bark."""
    c=cv2.imread('/tmp/ref/rubra13.jpg')[...,::-1].astype(np.float32); k=1536/1500
    P=np.array([(1085,0),(1040,60),(970,180),(890,285),(790,335),(600,350),(430,310),(250,220),(120,165),(0,130),(0,325),(90,350),(180,440),(250,545),(370,630),(500,650),(520,680),(480,780),(485,890),(470,820),(330,900),(190,1050),(0,1195),(0,1400),(180,1270),(330,1230),(500,1165),(560,1165),(610,1120),(650,1165),(740,1150),(800,1110),(770,1290),(810,1355),(890,1310),(980,1250),(1010,1430),(1080,1640),(1180,1790),(1260,2000),(1450,2000),(1400,1700),(1350,1400),(1310,1080),(1250,950),(1235,860),(1210,700),(1240,520),(1300,350),(1400,110),(1470,0)],float)*k
    m=np.zeros(c.shape[:2],np.uint8); cv2.fillPoly(m,[P.astype(np.int32)],1); m=G(m.astype(np.float32),4)>.5; return c,m
def bark(L,w,seed=3):
    """A long strip of the twig's own bark: its one clear stretch, turned over again and again at uneven places."""
    c,_=twig_photo(); a,b=np.array((1235.,175.)),np.array((1075.,480.)); ax=(b-a)/np.hypot(*(b-a)); n=np.array((-ax[1],ax[0])); ln=np.hypot(*(b-a)); u=np.linspace(-1,1,w); r=np.random.RandomState(seed); out=[]; tot=0; f=1; sc=w/370.
    while tot<L:
        q=int(ln*sc); s=np.linspace(0,q/sc,q); s=s if f>0 else s[::-1]; v=u; X=a[0]+ax[0]*s[:,None]+n[0]*v[None]*158; Y=a[1]+ax[1]*s[:,None]+n[1]*v[None]*158; out.append(cv2.remap(c,X.astype(np.float32),Y.astype(np.float32),cv2.INTER_AREA)); tot+=q; f=-f
    s=np.concatenate(out)[:L]; l=lab(s); m=l[...,0].mean(0,keepdims=True); l[...,0]=l[...,0]-G(np.repeat(m,L,0),4)+52; return rgb(l).clip(0,255)
def warm(c):
    l=lab(c); w=np.clip((12-l[...,2])/16,0,1); l[...,1]+=4*w; l[...,2]+=13*w; return rgb(l).clip(0,255)
def twig():
    """Drawn at four times the size it is used, then laid along its curve."""
    c,m=twig_photo(); c,m,b=crop(c,m); z=.5; c=cv2.resize(c,None,fx=z,fy=z,interpolation=cv2.INTER_AREA); m=cv2.resize(m.astype(np.float32),(c.shape[1],c.shape[0]))>.5; c=fill(c,m,3); l=lab(c)[...,0]
    t,co=grain(l,m,3,26); t2,_=grain(m.astype(np.float32)*90,m|~m,8,60); k=ss(.3,.65,co); t=np.arctan2(np.sin(2*t)*k+np.sin(2*t2)*(1-k),np.cos(2*t)*k+np.cos(2*t2)*(1-k))/2
    return solid(warm(c),m,t,sep=10,det=.9,fine=.02,lo=16,hi=92,sat=1.25,gain=.8,base=.02,struct=(1.6,2.8),sk=.75,ew=(1.2,5),ml=16,wander=.02)
def limb(path,w0,w1,seed=5):
    """A twig along a curve. Returns a picture the size of the page box and its place."""
    p=np.array(path,float); n=400; from scipy.interpolate import CubicSpline as S; d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; f=S(d,p); s=np.linspace(0,d[-1],int(d[-1]*2)); q=f(s); L=len(s); W=2*int(max(w0,w1)*1.3)+8
    r=np.random.RandomState(seed); wd=np.linspace(w0,w1,L)*(1+.035*nd.gaussian_filter1d(r.randn(L),60)*20); 
    z=2; B=bark(L,W*z//2*2,seed); H=B.shape[1]; v=np.linspace(-1,1,H); sh=np.sqrt(np.clip(1-v**2,0,1)); m=np.ones((L,H),bool); m[:, :4]=False; m[:,-4:]=False; m[:4]=False; m[-4:]=False
    t=np.full((L,H),np.pi/2,np.float32)+jitter((L,H),.05,26,seed); shade=np.repeat((.55*ss(.1,1.,v)**1.4+.12*ss(.7,1.,-v))[None],L,0).astype(np.float32); im=solid(warm(B),m,t,sep=7.5,det=1.,fine=.02,lo=18,hi=90,sat=1.2,gain=.6,base=.05,shade=shade,struct=(1.4,2.4),sk=.6,ew=(0,0),ml=18,wander=.03)
    x0,y0=np.floor(q.min(0)-W).astype(int); x1,y1=np.ceil(q.max(0)+W).astype(int); from scipy.spatial import cKDTree; yy,xx=np.mgrid[y0:y1,x0:x1]; D,i=cKDTree(q).query(np.stack([xx.ravel(),yy.ravel()],1),distance_upper_bound=W); ok=np.isfinite(D)&(i>1)&(i<L-2); i=np.where(ok,i,0); tg=np.gradient(q,axis=0); tg/=np.hypot(*tg.T)[:,None]; g=np.stack([xx.ravel(),yy.ravel()],1)-q[i]; side=g[:,0]*-tg[i,1]+g[:,1]*tg[i,0]; side=-side if (tg[:,0].mean()<0) else side; u=side/(wd[i]/2)
    X=((u+1)/2*(H-9)+4).reshape(xx.shape).astype(np.float32); Y=i.reshape(xx.shape).astype(np.float32); o=cv2.remap(im,X,Y,cv2.INTER_LINEAR); a=np.clip((1-np.abs(u))*wd[i]/2+.5,0,1)*ok; o[...,3]=(a.reshape(xx.shape)*255).astype(np.uint8); e=np.clip(1-((1-np.abs(u))*wd[i]/2)/np.where(u>0,2.6,1.2),0,1).reshape(xx.shape)[...,None]*.9; o[...,:3]=(o[...,:3]*(1-e)+INK*e).astype(np.uint8); return o,(x0,y0)
def put(page,im,base,at,ang,k,flip=False,shadow=(10,16,.5),seed=1):
    """Lays a drawing on the page: its point `base` comes to `at`, turned by ang degrees. What lies under it gets a hatched shadow."""
    H,W=page.shape[:2]; 
    if flip: im=im[:,::-1]; base=(im.shape[1]-base[0],base[1])
    M=cv2.getRotationMatrix2D(base,ang,k); M[:,2]+=np.array(at)-base; f=im.astype(np.float32); a=f[...,3:]/255; p=np.dstack([f[...,:3]*a,a]); q=cv2.warpAffine(p,M,(W,H),flags=cv2.INTER_AREA if k<.6 else cv2.INTER_CUBIC).clip(0,255); al=q[...,3:].clip(0,1)
    if shadow:
        s=G(cv2.warpAffine(al[...,0],np.float32([[1,0,shadow[0]],[0,1,shadow[1]]]),(W,H)),5)*shadow[2]*(page[...,3]/255)*(1-al[...,0]); y,x=np.mgrid[0:H,0:W]; h=np.clip(1.6-np.abs(((x*.62+y*.78)/5.2)%1-.5)*5.2/(.35+s*1.5),0,1)*(s>.04); page[...,:3]=page[...,:3]*(1-.30*s[...,None]); page[...,:3]=page[...,:3]*(1-.8*h[...,None]*s[...,None])+INK*(.8*h[...,None]*s[...,None])
    A=page[...,3:]/255; o=al+A*(1-al); page[...,:3]=(q[...,:3]+page[...,:3]*A*(1-al))/np.maximum(o,1e-3); page[...,3:]=o*255
def tipbase(im,which):
    y,x=np.nonzero(im[...,3]>200); i=np.argmax(dict(se=x+y,e=x,s=y)[which]); j=np.argmin(dict(se=x,e=x,s=y)[which]); return (float(x[i]),float(y[i])),(float(x[j]),float(y[j]))
def stalk(page,pts,w,c0,c1,seed=1):
    """A leaf stalk from its swollen foot to the thin part: pts in page pixels, w the width at each, colour running from c0 to c1."""
    from scipy.interpolate import PchipInterpolator as PI; from scipy.interpolate import CubicSpline as S; from scipy.spatial import cKDTree
    p=np.array(pts,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; s=np.arange(0,d[-1],.5); q=S(d,p)(s); wd=PI(d,w)(s); x0,y0=(q.min(0)-40).astype(int); x1,y1=(q.max(0)+40).astype(int); yy,xx=np.mgrid[y0:y1,x0:x1]
    D,i=cKDTree(q).query(np.stack([xx.ravel(),yy.ravel()],1)); g=np.stack([xx.ravel(),yy.ravel()],1)-q[i]; tg=np.gradient(q,axis=0); tg/=np.hypot(*tg.T)[:,None]; nv=np.stack([-tg[:,1],tg[:,0]],1); nv*=np.where(nv@np.array([.5,.86])>0,1,-1)[:,None]; u=(g*nv[i]).sum(1)/(wd[i]/2); f=s[i]/d[-1]
    r=np.random.RandomState(seed); L=len(s); K=9; n=nd.gaussian_filter1d(r.randn(K,L),14,axis=1); n/=n.std(); col=np.array(c0,float)*(1-f[:,None])+np.array(c1,float)*f[:,None]; lt=np.exp(-((u+.35)/.4)**2)[:,None]; col=col*(1-.0)+(255-col)*.22*lt-34*np.clip(u,0,1)[:,None]
    ln=np.clip((u+1)/2*K,0,K-.01); j=ln.astype(int); tone=.10+.62*np.clip(u,0,1)**1.2+.14*(1-f)+.22*n[j,i]; px=wd[i]/K; k=np.clip((tone*px*1.05-np.abs(ln-j-.5)*px)/.7+.5,0,1)*np.clip((px-.55)/.5,0,1); e=np.clip((np.where(u>0,2.4,1.1)-(1-np.abs(u))*wd[i]/2)/.9+.3,0,1); ink=np.maximum(k*.92,e*.92)[:,None]; col=col*(1-ink)+INK*ink
    a=np.clip((1-np.abs(u))*wd[i]/2+.5,0,1)*((s[i]>0)&(s[i]<s[-1])); foot=np.clip(s[i]/16,0,1)*np.clip((s[-1]-s[i])/18,0,1); a=(a*foot)[:,None]; o=page[y0:y1,x0:x1].reshape(-1,4); A=o[:,3:]/255; Z=a+A*(1-a); o[:,:3]=(col*a+o[:,:3]*A*(1-a))/np.maximum(Z,1e-3); o[:,3:]=Z*255; page[y0:y1,x0:x1]=o.reshape(y1-y0,x1-x0,4)
def branch():
    z=.62; A=leaf('leafA',z,seed=1); B=leaf('leafB',z,seed=2); C=leaf('leafC',z,seed=3); T=twig(); AC=solid_acorn(); page=np.zeros((2300,1900,4),np.float32); LV=dict(A=(A,)+tipbase(A,'se'),B=(B,)+tipbase(B,'e'),C=(C,)+tipbase(C,'s'))
    im,bb,tt=LV['C']; yy,xx=np.mgrid[0:im.shape[0],0:im.shape[1]]; im=im.copy(); im[...,3]=(im[...,3]*ss(84,100,np.hypot(xx-bb[0],yy-bb[1]))).astype(np.uint8); LV['C']=(im,bb,tt)      # its stalk is drawn below
    def lf(n,at,to,k,flip=False,seed=1,shadow=(9,14,.55)):
        im,b,t=LV[n]; b2,t2=(b,t) if not flip else ((im.shape[1]-b[0],b[1]),(im.shape[1]-t[0],t[1])); a0=np.degrees(np.arctan2(-(t2[1]-b2[1]),t2[0]-b2[0])); put(page,im,b,at,to-a0,k,flip,shadow,seed)
    X,Y=985,1030; kt=.20       # the buds; T is 758 x 1024, its twig leaves at the top at about (640,0)
    at=lambda u,v:(X+(u-420)*kt,Y+(v-420)*kt)
    yy,xx=np.mgrid[0:T.shape[0],0:T.shape[1]]; fade=ss(0,90,xx)*ss(0,110,T.shape[0]-yy)*ss(0,26,yy); T=T.copy(); T[...,3]=(T[...,3]*fade).astype(np.uint8)      # the cut ends run out into the leaf stalks
    lf('B',at(60,640),222,.84,True); lf('C',at(700,960),262,.88); 
    o,(x0,y0)=limb([at(622,60),at(800,-330),(1200,700),(1470,470),(1960,300)],38,50); P=np.zeros_like(page); h,w=o.shape[:2]; ys,xs=max(0,y0),max(0,x0); ye,xe=min(2300,y0+h),min(1900,x0+w); P[ys:ye,xs:xe]=o[ys-y0:ye-y0,xs-x0:xe-x0]
    lf('A',(1335,572),66,.60,False); 
    put(page,P.astype(np.uint8),(0.,0.),(0,0),0,1); put(page,T,(420.,420.),(X,Y),0,kt); stalk(page,[(1283,640),(1290,662),(1302,684)],[13,9,10],(132,120,62),(120,92,48),7); put(page,AC,(63.5,207.),(1290,668),-62,.64,False,(7,10,.5))
    v=lambda *P:[(700+a/2,850+b/2) for a,b in P]; CL=page[850+292:850+336,700+340:700+364]; G0,YG,BR=(126,158,62),(176,178,62),(120,74,26)
    AF=lambda:(stalk(page,v((548,292),(488,282),(432,250),(350,259),(230,263)),[30,27,14,7,5.5],G0,BR,1),stalk(page,v((520,385),(470,412),(420,452),(350,474),(258,516)),[27,24,13,7,6],G0,(150,120,34),2),stalk(page,v((650,420),(664,520),(684,600),(706,690),(700,812)),[30,27,17,10,8.5],G0,YG,3),stalk(page,v((640,352),(672,392),(716,520),(766,726),(822,800)),[30,27,16,10,8.5],G0,YG,4))
    lf('A',at(70,120),163,.84,True); lf('C',at(735,1010),312,.82,True); AF()
    return page.clip(0,255).astype(np.uint8)
def solid_acorn(): return acorn()
if __name__=='__main__':
    im=branch(); cv2.imwrite('branch-ink.png',cv2.cvtColor(im,cv2.COLOR_RGBA2BGRA)); show(im,'/tmp/v.jpg',z=.55); show(im,'/tmp/v2.jpg',box=(600,350,1500,1150))
