from burin import *
import sys
def arcs(m,bow=.5,axis=0.,smooth=40):
    """Lines round a body, as hoops on a barrel: straight across the middle, turning up at both sides."""
    H,W=m.shape; y,x=np.mgrid[0:H,0:W].astype(np.float32); c,s=np.cos(axis),np.sin(axis); R=cv2.getRotationMatrix2D((W/2,H/2),np.rad2deg(axis),1); r=cv2.warpAffine(m.astype(np.uint8),R,(W,H)); o=np.zeros((H,2),np.float32); ok=np.zeros(H,bool)
    for j in range(H):
        i=np.nonzero(r[j])[0]
        if len(i)>8: o[j]=(i[0]+i[-1])/2,(i[-1]-i[0])/2; ok[j]=True
    j=np.arange(H); o=np.stack([nd.gaussian_filter1d(np.interp(j,j[ok],o[ok,k]),smooth) for k in(0,1)],1); u=((j*0+1)[:,None]*np.arange(W)[None]-o[:,:1])/np.maximum(o[:,1:],6); u=np.clip(u,-1,1).astype(np.float32); a=(np.arctan(bow*u/np.sqrt(np.maximum(1-u*u*.93,.05)))).astype(np.float32)
    Ri=cv2.invertAffineTransform(R); return cv2.warpAffine(a,Ri,(W,H),borderMode=cv2.BORDER_REPLICATE)-axis*1.0,cv2.warpAffine(u,Ri,(W,H),borderMode=cv2.BORDER_REPLICATE)
def solid(c,m,t,sep=7.5,light=(-.6,-.8),seed=1,shade=None,lo=26,hi=86,sat=1.15,det=.5,fine=.012,keep=None,struct=(1.6,2.6),sk=.75,tmin=.1,base=.12,gain=.7,cross=.8,crossat=.55,ew=(.7,3.4),wander=.012,cut=.55,hue=None,ml=30,cut2=1.0,mt=.06,over=0.,cap=1.05):
    l=lab(c)[...,0]; size=np.sqrt(m.sum()); a,b=np.percentile(l[m],(2,98)); T=1-(l-a)/(b-a); rel=(mb(l,m,size*fine)-l)/max(b-a,20)*2; T=base+gain*T+det*rel
    if shade is not None: T=T+shade
    k=np.zeros_like(l) if keep is None else keep; T=np.clip(T,0,1.05); T=np.where(T>cap*.75,cap*.75+(cap*.25)*(1-np.exp(-(T-cap*.75)/(cap*.25))),T) if np.ndim(cap) else T; T=T*(1-k)
    lead=np.clip(mb(T,m,size*.018),tmin,1)*(k<.5); A=lay(m.shape,strokes(t,lead,sep,m,mt,seed,ml,wander),sep*(.06+.68*T**1.35),seed,22)
    T2=ss(crossat,1.,mb(T,m,2.5)); B=lay(m.shape,strokes(t+cross,T2,sep*.92,m,.12,seed+1,14),sep*.42*T2,seed+1)
    C=lay(m.shape,strokes(t+.1,ss(.25,.8,T)*(k<.5),sep*.6,m,.1,seed+2,10,.05),np.full(m.shape,.9,np.float32),seed+2,8)
    d=ridges(l,m&nd.binary_erosion(m,iterations=5),struct,-1); S=ss(.35,1.1,d/np.percentile(d[m],99.2))*sk
    F=lab(cv2.bilateralFilter(c.astype(np.uint8),7,22,5).astype(np.float32)); F[...,0]=np.clip((F[...,0]-a)/(b-a),-.05,1.1)**cut2*(hi-lo)+lo; F[...,1:]*=sat
    if hue is not None: F=hue(F)
    e=contour(m,light,*ew,seed=seed+3); ink=1-(1-A*.93)*(1-B*.8)*(1-C*.35)*(1-S)*(1-e*.95)*(1-over); return finish(rgb(F),ink,m)
def crop(c,m,p=14):
    y,x=np.nonzero(m); b=slice(max(0,y.min()-p),y.max()+p),slice(max(0,x.min()-p),x.max()+p); return c[b],m[b],b
def jitter(shape,a,s,seed): r=np.random.RandomState(seed).randn(shape[0]//8+2,shape[1]//8+2).astype(np.float32); g=G(r,s/8); g=cv2.resize(g/g.std(),(shape[1],shape[0]),interpolation=cv2.INTER_CUBIC); return a*g
def chry():
    c,m=read('chry'); m=nd.binary_opening(m,iterations=5); yy=np.arange(m.shape[0])[:,None]; m=np.where(yy>400,G(nd.binary_opening(m,iterations=16).astype(np.float32),7)>.5,m); c,m,b=crop(c,m); c=fill(c,m,4); L=lab(c); H,W=m.shape; y,x=np.mgrid[0:H,0:W].astype(np.float32); t,u=arcs(m,.36,.10); t=t+jitter(m.shape,.035,60,4)
    ch=np.hypot(L[...,1],L[...,2]); gold=ss(.35,.7,G(((np.arctan2(L[...,2],L[...,1])<1.78)&(ch>36)&(L[...,0]>45)&m&(y>250)).astype(np.float32),1.4)); gold=np.maximum(gold,G((nd.binary_dilation(gold>.5,iterations=11)&(L[...,0]>52)&(ch<34)|nd.binary_dilation(gold>.5,iterations=2)).astype(np.float32),1.)); loc=mb(L[...,0],m,22)-L[...,0]; by=np.interp(np.arange(W),[125,200,300,420,550,650],[559,563,570,571,566,559])[None]; band=(np.abs(y-by)<13)&(x>118)&(x<662); bd=np.abs(y-by)<26
    gold=np.where(band&(L[...,0]>40),1.,np.where(bd,0.,gold)).astype(np.float32); gold=G(gold,1.1); dark=G((((L[...,0]<30)&(ch<26)&(y<300)|(loc>17)&(L[...,0]<45))&m).astype(np.float32),1.)*(gold<.4)
    dark=ss(.30,.62,G(dark,3.2))*(y>250)+dark*(y<=250); sh=.17*ss(.35,1.,u)**1.3+.16*ss(.55,1.,-u)**1.5+1.0*dark
    bad=G(((L[...,1]>-9)&(y>185)&(u>.45)&(dark<.3)&(gold<.2)&(L[...,0]>40)).astype(np.float32),3)[...,None]
    k9=2048/900; SE=[[(362,352),(378,380),(392,415),(402,452),(408,490),(408,525),(400,555),(396,575),(402,588),(418,587),(440,578),(466,559)],[(364,352),(388,376),(408,408),(424,440),(433,470),(438,498),(444,515),(462,520),(496,518)],[(404,392),(440,384),(490,382),(540,388),(588,390)],[(424,440),(470,433),(530,436),(575,440)],[(355,300),(400,291),(460,289),(530,291),(590,300)],[(348,262),(400,250),(460,247),(530,251),(585,268)],[(375,228),(420,215),(470,212),(520,216),(560,232)],[(408,196),(440,190),(480,189),(520,197)],[(396,575),(380,610),(360,640)],[(330,640),(380,655),(440,652),(480,640)],[(345,380),(336,440),(335,520),(330,580)]]
    from scipy.interpolate import CubicSpline as CS; Q=[]
    for q in SE: q=np.array(q,float)*k9-[b[1].start,b[0].start]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; Q.append(CS(d,q)(np.arange(0,d[-1],1.6)).astype(np.float32))
    seam=lay(m.shape,Q,np.full(m.shape,2.6,np.float32),9,60,rough=.35); lit=G(np.roll(seam,(4,3),(0,1)),1.6)
    def hue(F):
        F=F.copy(); F[...,0]+=16*lit*(1-seam); g=gold[...,None]; J=F.copy(); J[...,1]=np.maximum(J[...,1]*.80,-34)-1; J[...,2]=np.clip(J[...,2]*.72+8,3,40); J=J*(1-bad)+np.array([50,-26,20],np.float32)*bad; Au=F.copy(); Au[...,0]=np.clip(52+(F[...,0]-52)*.85,44,86); Au[...,1]=np.interp(Au[...,0],[46,86],[20,5]); Au[...,2]=np.interp(Au[...,0],[46,70,86],[50,72,66]); F=J*(1-g)+Au*g; d=dark[...,None]; k=F.copy(); k[...,1:]*=.1; k[...,0]*=.6; return F*(1-d)+k*d
    return solid(c,m,t,over=seam*.92,sep=7.4*(1+jitter(m.shape,.12,30,5).clip(-.22,.22)),shade=sh,keep=gold*.95,det=.8,fine=.025,lo=36,hi=91,sat=1.05,gain=.60,base=.0,cap=np.where(dark>.3,1.05,.80),hue=hue,struct=(1.8,3.),sk=.9,ew=(.7,4.),tmin=.035,ml=30,crossat=.60,wander=.006,mt=.02)
def stem():
    z=2048/900; c=cv2.imread('/tmp/ref/chry29.jpg')[...,::-1].astype(np.float32); m=np.zeros(c.shape[:2],np.uint8); P=np.array([(30,338),(100,280),(170,229),(235,185),(300,143),(360,107),(420,75),(485,38),(550,4),(560,-8),(742,-8),(742,6),(670,38),(600,72),(550,97),(500,120),(450,147),(400,175),(350,202),(300,232),(240,268),(180,305),(120,345),(68,384)],float)*z
    cv2.fillPoly(m,[P.astype(np.int32)],1); m=G(m.astype(np.float32),4)>.5; pu=cv2.imread('chry.png',-1)[...,3]>0; c2=cv2.inpaint(c.astype(np.uint8),(nd.binary_dilation(pu,iterations=9)&m).astype(np.uint8),9,cv2.INPAINT_TELEA).astype(np.float32); c2[:3]=c2[3]
    c,m,b=crop(c2,m); c=fill(c,m,4); l=lab(c)[...,0]; H,W=m.shape; t,co=grain(l,m,2.2,16); t0=np.full(m.shape,-.545,np.float32); k=ss(.3,.7,co)*.35; t=np.arctan2(np.sin(2*t)*k+np.sin(2*t0)*(1-k),np.cos(2*t)*k+np.cos(2*t0)*(1-k))/2
    y,x=np.mgrid[0:H,0:W]; im=solid(c,m,t+jitter(m.shape,.05,40,2),sep=7.2,det=.95,fine=.03,lo=22,hi=88,sat=1.15,gain=.68,base=.05,sk=.8,ew=(.5,3.6),ml=16,wander=.02); return im
def coc():
    c,m=read('coc'); 
    # the second twig in the photo is another plant's
    s=np.zeros(m.shape,np.uint8); cv2.fillPoly(s,[np.array([(0,0),(262,0),(300,95),(170,190),(0,330)])],1); m=m&(s==0); l_,n=nd.label(m); q=nd.sum(m,l_,range(1,n+1)); m=l_==1+int(np.argmax(q)); c,m,b=crop(c,m); c=fill(c,m,3)
    H,W=m.shape; y,x=np.mgrid[0:H,0:W].astype(np.float32)
    # scraps of leaf stuck to the silk, and the twig told apart from the cocoon it runs along
    op=nd.binary_opening(m,iterations=24); m=np.where((y>640)&(x<130),op,m)
    ed=np.array([(232,0),(205,120),(228,240),(262,370),(322,540),(388,720),(450,900),(498,1050),(545,1180),(592,1320),(598,1440),(622,1560),(655,1690),(690,1800),(740,1946)],float); xl=np.interp(np.arange(H),ed[:,1],ed[:,0])[:,None]
    tw=G(((x>xl)|(y<360)&(x>240)).astype(np.float32),2.2)*(m>0); w=np.nonzero(m); lo=np.array([np.nonzero(r)[0][0] if r.any() else 0 for r in m]); lo=nd.gaussian_filter1d(lo.astype(float),30)[:,None]; v=np.clip((x-lo)/np.maximum(xl-lo,20),0,1)
    hi=np.nan_to_num(np.array([np.nonzero(r)[0][-1] if r.any() else 0 for r in m]).astype(float)); hi=nd.gaussian_filter1d(hi,12)[:,None]; tv=np.clip((x-xl)/np.maximum(hi-xl,12),0,1)
    lit=np.exp(-((v-.30)/.24)**2)*ss(1800,1200,y); low=ss(1250,1750,y+ (v-.3)*260); L=lab(c); l=L[...,0]
    sh=(1-tw)*(-.24*lit+.17*ss(.62,1.,v)**1.5+.10*ss(.12,0,v)+.20*low)+tw*(.10+.38*ss(.45,1.,tv)-.20*np.exp(-((tv-.28)/.16)**2)); sh=sh+.34*np.exp(-((x-xl+4)/5)**2)*(y>380)*(y<1810)
    def hue(F):
        F=F.copy(); F[...,0]+=(1-tw)*(9*lit-9*ss(.6,1.,v)-8*low+3)-tw*7; r=ss(9,20,F[...,1])*(1-tw); F[...,1]=F[...,1]*(1-.75*r); k=tw[...,None]; Tg=F*np.array([1,.55,.42],np.float32); Tg[...,1]+=1; C=F.copy(); C[...,2]=C[...,2]*1.05+3; return C*(1-k)+Tg*k
    t,co=grain(l,m,1.6,11); t2,_=grain(l,m,2.2,42); k=ss(.12,.4,co); t=np.arctan2(np.sin(2*t)*k+np.sin(2*t2)*(1-k),np.cos(2*t)*k+np.cos(2*t2)*(1-k))/2
    return solid(c,m,t,sep=6.6,det=1.05,fine=.02,lo=30,hi=92,sat=1.3,gain=.56,base=.05,struct=(1.3,2.1),sk=.8,ew=(.5,3.2),wander=.03,ml=18,crossat=.6,shade=sh,hue=hue)
def acorn():
    c,m=read('acorn',.8); m=nd.binary_opening(m,iterations=1); c,m,b=crop(c,m); c=fill(c,m,4); l=lab(c)[...,0]; t,co=grain(l,m,1.5,9); a,u=arcs(m,.4,0.); k=ss(.25,.55,co); t=np.arctan2(np.sin(2*t)*k+np.sin(2*a)*(1-k),np.cos(2*t)*k+np.cos(2*a)*(1-k))/2
    hue=lambda F:F*np.array([1,.55,1.25],np.float32)+np.array([0,2,3],np.float32)
    return solid(c,m,t,hue=hue,sep=6.,det=.9,fine=.03,lo=20,hi=92,sat=1.25,gain=.7,base=.05,struct=(1.8,3.),sk=.7,ml=14,wander=.03)
if __name__=='__main__':
    for n in sys.argv[1:]: im=globals()[n](); print(n,im.shape); cv2.imwrite(f'/tmp/burin/{n}-ink.png',cv2.cvtColor(im,cv2.COLOR_RGBA2BGRA))
