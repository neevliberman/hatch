"""Oaks for the distance, engraved from photos of real Midwestern ones. Each comes out as two maps: ink (0-1) and tone (0-1, how lit), with its mask."""
from burin import *
from PIL import Image
K=2048/662
LEAFY=dict(savanna=('isum9',[(0,316),(200,322),(350,325),(430,322),(520,308),(600,290),(662,279)],None,78),
  open=('isum32',[(0,292),(120,302),(290,307),(330,306),(450,291),(560,277),(662,271)],[(115,190),(100,150),(130,20),(400,0),(520,110),(662,150),(662,310),(0,310),(0,170),(60,190),(130,250)],82),
  lone=('isum28',[(0,298),(662,298)],[(150,-5),(470,-5),(470,205),(662,215),(662,310),(0,310),(0,215),(150,215)],72),
  wood=('isum37',[(0,386),(662,380)],[(0,90),(90,90),(120,40),(560,40),(560,215),(662,215),(662,400),(0,400)],70))
BARE=dict(dome=('iwin2',[(0,322),(200,330),(312,352),(330,352),(420,330),(662,330)],[(150,130),(510,130),(510,296),(450,312),(408,297),(352,304),(326,318),(322,352),(303,352),(303,312),(255,300),(190,288),(150,262)],40),
  grove=('iwin8',[(0,300),(300,312),(400,318),(662,300)],[(205,130),(330,95),(520,150),(520,240),(662,200),(662,292),(560,292),(440,312),(260,306),(200,280),(165,230)],40),
  great=('iwin43',[(0,320),(340,333),(662,320)],[(100,0),(560,0),(662,190),(662,285),(420,300),(365,333),(320,333),(300,320),(200,325),(0,240),(0,180)],40),
  stand=('iwin55',[(0,360),(200,385),(300,417),(450,420),(662,400)],[(0,20),(662,20),(662,330),(560,410),(440,425),(260,420),(160,390),(0,330)],40))
def load(f,s):
    im=Image.open(f'/tmp/land/{f}.png'); w=int(im.width*s); return np.asarray(im.resize((w,int(im.height*s)),Image.LANCZOS)).astype(np.float32)
def base(P,W,s): x=np.arange(W); return np.interp(x,[p[0]*K*s for p in P],[p[1]*K*s for p in P])[None]
def poly(P,shape,s):
    z=np.zeros(shape,np.uint8); cv2.fillPoly(z,[(np.array(P)*K*s).astype(np.int32)],1); return z>0
def ends(a,n,s,B):
    """The strip of trees in the photo was cut by its frame: let it come down to the ground at both sides, like the edge of a wood."""
    H,W=a.shape; r=np.random.RandomState(len(n)); x=np.arange(W); e=np.minimum(x,W-1-x)/W; w=nd.gaussian_filter1d(r.randn(W),5*s/.4); w/=w.std(); w2=nd.gaussian_filter1d(r.randn(W),16*s/.4); w2/=w2.std(); h=(np.clip(e/.15,0,1)**.75*95+np.clip(e-.10,0,1)*2300)*(1+.12*w+.14*w2)*K*s; y=np.arange(H)[:,None]; q=nd.gaussian_filter(r.randn(H,W).astype(np.float32),9*s/.4); q/=q.std(); q2=nd.gaussian_filter(r.randn(H,W).astype(np.float32),2.5*s/.4); q2/=q2.std(); f=y-(base(B,W,s)-h[None])+(q*26+q2*9)*K*s*np.clip((base(B,W,s)-y)/(40*K*s),0,1); m=f>0; lab,_=nd.label(m); m=lab==np.bincount(lab[m]).argmax(); return a*nd.gaussian_filter(m.astype(np.float32),.8)
def leafy(n,s=.6,sep=3.2,seed=1):
    f,B,P,th=LEAFY[n]; c=load(f,s); H,W=c.shape[:2]; L=lab(c); l=L[...,0]; y=np.arange(H)[:,None]; chroma=L[...,2]-L[...,1]
    sky=(l>th)|((L[...,2]<-4)&(l>28)); m=~sky&(y<base(B,W,s)); 
    if P: m&=poly(P,m.shape,s)
    m=nd.binary_opening(m,iterations=1); q,k=nd.label(m); z=nd.sum(m,q,range(1,k+1)); m=np.isin(q,1+np.nonzero(z>60*s)[0]); m&=~((y>base(B,W,s)-1))
    k=s/.6; a,b=np.percentile(l[m],(3,97)); t=np.clip((l-a)/(b-a),0,1); fine=mb(t,m,max(1.2*k,.7)); mid=mb(t,m,5.5*k); big=mb(t,m,26*k); huge=mb(t,m,70*k)
    # light on top and to the left of each clump, dark beneath: the photo's own light and shade, pushed apart
    lit=np.roll(mid,(int(5*k)+1,int(3*k)+1),(0,1))-np.roll(mid,(-int(5*k)-1,-int(3*k)-1),(0,1)); v=(mid-big)*3.4+(fine-mid)*1.5+(big-huge)*1.2-lit*0+ (huge-.42)*.8; v=v/ max(v[m].std(),1e-3)*.27; T=np.clip(.47-v,0,1)
    g=mb(l,m,3.0*k+.6); gx=cv2.Scharr(g,cv2.CV_32F,1,0); gy=cv2.Scharr(g,cv2.CV_32F,0,1); th_=np.arctan2(gy,gx)+np.pi/2; r=np.random.RandomState(seed); gap=G(r.randn(H,W).astype(np.float32),2.2); gap=ss(-1.1,.1,gap/gap.std()); wob=G(r.randn(H,W).astype(np.float32),2.6); wob/=wob.std(); c2=G(np.cos(2*th_).astype(np.float32),1.6); s2=G(np.sin(2*th_).astype(np.float32),1.6); th_=np.arctan2(s2,c2)/2+wob*.8
    A=lay((H,W),strokes(th_,np.clip(T-.20,0,1)*1.3*(gap*(1-ss(.6,.85,T))+ss(.6,.85,T)),sep*(1.25-.5*T),m,.10,seed,2.5,.35),sep*(.02+.92*T**1.3),seed,4,S=4,rough=.3)
    B=lay((H,W),strokes(np.full((H,W),.9,np.float32)+wob*.12,ss(.62,.95,T),sep*.8,m,.2,seed+3,4,.1),np.full((H,W),sep*.33,np.float32),seed+3,5,S=4)
    e=nd.binary_dilation(m)&~nd.binary_erosion(m); edge=G(e.astype(np.float32),.55)*ss(-.3,.6,wob)*.8*ss(.1,.5,T)
    ink=1-(1-A*.95)*(1-B*.7)*(1-edge); wood=ss(-2,6,L[...,1])*0
    B=LEAFY[n][1]; mm=ends(G(m.astype(np.float32),.7),n,s,B); return ends(ink*m,n,s,B),np.clip(1-T,0,1),mm
def bare(n,s=.6):
    f,B,P,_=BARE[n]; c=load(f,s); H,W=c.shape[:2]; l=lab(c)[...,0]; y=np.arange(H)[:,None]; m=(y<base(B,W,s))&poly(P,(H,W),s); bg=cv2.morphologyEx(l,cv2.MORPH_CLOSE,np.ones((int(75*s/.6)|1,)*2)); bg=G(bg,9*s/.6); d=(bg-l); a=np.clip((d-(18 if n=='dome' else 11))/24,0,1)*m
    if n=='dome': u=s/.42; yy,xx=np.mgrid[:H,:W]/u; mid=407-.03*(yy-400); wd=9+np.clip(yy-430,0,30)*.12; a=np.maximum(a,np.clip(wd-np.abs(xx-mid+1.2*np.sin(yy*.23)),0,1)*np.clip((yy-384)/8,0,1)*m)  # its trunk, dark on dark in the photo
    q,k=nd.label(a>.25); z=nd.sum(a>.25,q,range(1,k+1)); keep=np.isin(q,1+np.nonzero(z>26)[0]); a*=G(nd.binary_dilation(keep,iterations=2).astype(np.float32),.8); return a,np.ones_like(a)*.4,a
if __name__=='__main__':
    R=[]
    for n in LEAFY: i,t,m=leafy(n,.42); R.append(255-(i*205)[...,None]*np.array([1,1,1])-(m*(10+34*np.floor((1-t)*3.99)/3))[...,None]*np.array([1.6,.7,1.9]))
    for n in BARE: i,t,m=bare(n,.42); R.append(255-(i*215)[...,None]*np.array([1,1,1]))
    w=max(r.shape[1] for r in R); h=max(r.shape[0] for r in R); W=np.full((h*4,w*2,3),255.); 
    for k,r in enumerate(R): W[h*(k%4):h*(k%4)+r.shape[0],w*(k//4):w*(k//4)+r.shape[1]]=r
    cv2.imwrite('/tmp/v.jpg',cv2.resize(W.clip(0,255).astype(np.uint8)[...,::-1],None,fx=1,fy=1,interpolation=cv2.INTER_AREA)); cv2.imwrite('/tmp/v2.jpg',np.hstack([R[1][60:480,0:860],R[0][30:450,0:860]]).clip(0,255).astype(np.uint8)[...,::-1])
