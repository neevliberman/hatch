"""The places young insects are found and sleep in, engraved like the animals. Each gives (ink, pencil), RGBA float pictures, N by N. A picture spans -.55 to .55 of the drawing's own length."""
import sys,os,cv2,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from engrave import draw,INK
from q import find
N=1040; R=np.random.RandomState
def tile(q,n,at,size,seed=0):
    """A piece of a photo's ground, mirrored out to fill the page."""
    im=cv2.imread(f'big/{find(q)[n]["id"]}.jpg')[:,:,::-1]; H,W=im.shape[:2]; a,b,c,d=at; im=im[int(b*H):int(d*H),int(a*W):int(c*W)]; z=max(size,N)/min(im.shape[:2]); im=cv2.resize(im,None,fx=z,fy=z,interpolation=cv2.INTER_AREA if z<1 else cv2.INTER_CUBIC); h,w=im.shape[:2]
    return cv2.copyMakeBorder(im,0,max(0,N-h),0,max(0,N-w),cv2.BORDER_REFLECT)[:N,:N].astype(np.float32)
def tone(im,to,keep=.75):
    m=im.mean((0,1)); return np.clip((im-m)*keep+np.array(to,np.float32),0,255)
def poly(pts,rough=0,seed=0):
    p=np.array(pts,np.float32)*N; r=R(seed); q=[]
    for a,b in zip(p,np.roll(p,-1,0)):
        k=max(2,int(np.linalg.norm(b-a)/14)); s=np.linspace(0,1,k,endpoint=False)[:,None]; q.append(a+(b-a)*s+r.randn(k,2)*rough)
    m=np.zeros((N,N),np.uint8); cv2.fillPoly(m,[np.concatenate(q).astype(np.int32)],255); m=cv2.GaussianBlur(m,(0,0),5); return np.clip((m.astype(np.float32)-118)/20,0,1)
def ell(x,y,a,b,t=0):
    m=np.zeros((N,N),np.uint8); cv2.ellipse(m,(int(x*N),int(y*N)),(int(a*N),int(b*N)),t,0,360,255,-1,cv2.LINE_AA); return m.astype(np.float32)/255
def blank(): return np.zeros((N,N,4),np.float32),np.zeros((N,N,4),np.float32)
def over(b,t,wipe=1.):
    """t laid on b; the pencil under it is rubbed out first."""
    (bi,bp),(ti,tp)=b,t; a=ti[...,3:]/255; c=bi[...,3:]/255; o=a+c*(1-a); ink=np.dstack([(ti[...,:3]*a+bi[...,:3]*c*(1-a))/np.maximum(o,1e-4),o*255]); pa=tp[...,3:]/255; ba=bp[...,3:]/255*(1-a*wipe); return ink,np.dstack([np.full((N,N,3),68,np.float32),(1-(1-pa)*(1-ba))*255])
def hollow(pic,m,depth=.62,col=(52,38,30)):
    """A room dug into it: dark, with the light falling on its lower lip."""
    ink,pen=pic; M=m>.5; d=cv2.distanceTransform(M.astype(np.uint8),cv2.DIST_L2,5); y,x=np.mgrid[0:N,0:N].astype(np.float32); ys=np.nonzero(M.any(1))[0]; g=np.clip((y-ys[0])/max(np.ptp(ys),1),0,1); k=(depth*(1-.45*g)*np.clip(d/22,.35,1))[...,None]*m[...,None]; i=ink.copy(); i[...,:3]=i[...,:3]*(1-k)+np.array(col,np.float32)*k; e=cv2.morphologyEx(M.astype(np.uint8),cv2.MORPH_GRADIENT,np.ones((5,5)))*m; e=cv2.GaussianBlur(e.astype(np.float32),(0,0),1)[...,None]; i[...,:3]=i[...,:3]*(1-e*.8)+INK*e*.8
    p=pen.copy(); h=np.clip((.55-np.abs(((y+x*.7)/9)%1-.5)*1.6),0,1); p[...,3]=np.maximum(p[...,3]*(1-m*.55),(h*(1-.6*g)*.75*m+e[...,0]*.8)*255); return i,p
def snow(m,seed=0,tint=(240,244,249)):
    y=np.mgrid[0:N,0:N][0].astype(np.float32); n=cv2.resize(R(seed).rand(14,14).astype(np.float32),(N,N),interpolation=cv2.INTER_CUBIC); d=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5); c=np.full((N,N,3),tint,np.float32)
    up=np.cumsum(m>.5,0)/np.maximum((m>.5).sum(0),1); c-=(np.clip(up-.45,0,1)*1.3+.12*n)[...,None]*np.array([78,58,34],np.float32); i,p=draw(c,m,per=11,edges=0,gloss=.1,relief=.35,line=.8); i[...,:3]=i[...,:3]*.72+c*.28; p[...,3]*=.7; return i,p
def cap(x0,x1,y,h,seed=0,dip=.02):
    r=R(seed); k=9; X=np.linspace(x0,x1,k); top=[(x,y-h*(.55+.45*np.sin(np.pi*i/(k-1)))+r.randn()*.006) for i,x in enumerate(X)]; low=[(x,y+dip*(.6+r.rand()*1.1)*(1 if 0<i<k-1 else 0)) for i,x in enumerate(X)]; return poly(top+low[::-1],0,seed)
SOIL=lambda s: tone(tile(*[('Popillia japonica:larva',13,[.0,.5,.5,1]),('Popillia japonica:larva',13,[.1,.05,.52,.5]),('Popillia japonica:larva',11,[.62,.35,1,.9])][s%3],900),(138,106,80),.7)
def soil(seed=0,grass=True):
    r=R(seed); m=poly([(.05,.17),(.3,.15),(.65,.17),(.95,.15),(.965,.45),(.90,.80),(.74,.93),(.5,.955),(.26,.94),(.10,.82),(.035,.5)],3,seed); c=SOIL(seed); y=np.mgrid[0:N,0:N][0]/N; top=np.clip((.29+.02*np.sin(np.arange(N)/90+seed)-y)/.03,0,1)[...,None]; c=c*(1-top*.42); b=draw(c,m,relief=.16,edges=1.1,per=8,gloss=0)
    for _ in range(9):                                    # stones
        x,z=r.uniform(.1,.9),r.uniform(.34,.9); 
        if abs(x-.5)<.34 and .3<z<.86 or m[int(z*N),int(x*N)]<1: continue
        a=r.uniform(.014,.03); s=ell(x,z,a,a*.75,r.uniform(-30,30)); b=over(b,draw(np.full((N,N,3),(164,156,146),np.float32)+cv2.GaussianBlur(r.rand(N,N).astype(np.float32),(0,0),4)[...,None]*60-30,s,per=6,gloss=.2))
    if grass: b=over(blades(seed),b,.4)
    return over(b,snow(cap(.03,.97,.165,.055,seed),seed))
def blades(seed,n=10,col=(178,150,92)):
    i,p=blank(); r=R(seed+5); m=np.zeros((N,N),np.uint8); e=m.copy()
    for _ in range(n):
        x=r.uniform(.08,.92); t=r.uniform(-.05,.05); h=r.uniform(.05,.115); q=np.array([[x+t*s**1.6,.17-h*s] for s in np.linspace(0,1,9)])*N
        for a,b_,s in zip(q[:-1],q[1:],np.linspace(1,.3,8)): cv2.line(m,tuple(a.astype(int).tolist()),tuple(b_.astype(int).tolist()),255,max(2,int(7*s)),cv2.LINE_AA)
    return draw(np.full((N,N,3),col,np.float32),m.astype(np.float32)/255,per=5,gloss=0,line=.8)
def bark(seed=0):
    c=tone(tile('Lymantria dispar:egg',0,[.12,.02,.58,.37],1040),(126,112,99),.85); m=poly([(.14,.09),(.86,.08),(.875,.4),(.86,.7),(.88,.95),(.62,.965),(.38,.95),(.13,.965),(.145,.6),(.125,.35)],3,seed); x=np.mgrid[0:N,0:N][1]/N; c=c*(1.05-.42*np.abs(x-.44)**1.3*2)[...,None]; b=draw(c,m,relief=.3,edges=1.2,per=8,gloss=0); return over(b,snow(cap(.12,.89,.085,.045,seed,.012),seed))
def wood(seed=0):
    c=tone(tile('Cerambycidae:larva',4,[.17,.0,.98,.49],1040),(206,172,122),.5); c=np.rot90(c).copy(); c=c[:N,:N]; m=poly([(.03,.2),(.96,.19),(.975,.5),(.96,.86),(.03,.87),(.02,.5)],2,seed); b=draw(c,m,relief=.14,edges=1.1,per=8,gloss=0); k=tone(tile('Lymantria dispar:egg',0,[.12,.02,.58,.37],1040),(104,88,76),.8); k=np.rot90(k).copy()
    for s in ([(.02,.17),(.97,.16),(.965,.245),(.6,.255),(.3,.24),(.025,.25)],[(.025,.81),(.3,.82),(.7,.81),(.965,.8),(.97,.9),(.02,.905)]): b=over(b,draw(k,poly(s,2,seed),relief=.8,edges=1.2,per=7,gloss=0))
    return over(b,snow(cap(.01,.98,.175,.06,seed,.015),seed))
_leaf=None
def leaf():
    global _leaf
    if _leaf is None: z=np.load('cut/leaf.npz'); _leaf=(z['c'][:,:,::-1].astype(np.float32),z['m'].astype(np.float32)/255)
    return _leaf
def put(c,m,x,y,s,t=0,flip=False,grade=None,**o):
    """An animal or a leaf, engraved at the size it will be seen. s: its longer side, t: degrees."""
    h,w=m.shape; k=s*N/max(h,w); c=c[:,::-1] if flip else c; m=m[:,::-1] if flip else m; A=cv2.getRotationMatrix2D((w/2,h/2),t,k); A[:,2]+=[x*N-w/2,y*N-h/2]; f=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC
    if k<.6: q=max(1,int(round(1/k))); c=cv2.blur(np.ascontiguousarray(c),(q,q)); 
    C=cv2.warpAffine(np.ascontiguousarray(c).astype(np.float32),A,(N,N),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); M=np.clip(cv2.warpAffine(np.ascontiguousarray(m).astype(np.float32),A,(N,N),flags=cv2.INTER_LINEAR),0,1); C=np.clip(C,0,255)
    if grade is not None: C=np.clip(tone(C,C[M>.5].mean(0)*np.array(grade),1),0,255)
    return draw(C,M,**o)
def shadow(pic,m,dx=.012,dy=.016,k=.5):
    s=cv2.GaussianBlur(cv2.warpAffine(m,np.float32([[1,0,dx*N],[0,1,dy*N]]),(N,N)),(0,0),9)*k; i,p=pic; i=i.copy(); i[...,:3]*=(1-s*(i[...,3]/255)*.8)[...,None]; return i,p
def litter(seed=0,ring=True,n=15,grade=None):
    r=R(seed+3); c,m=leaf(); b=blank()
    if ring: b=over(b,snow(poly([(.5+.47*np.cos(a)*(1+.05*np.sin(3*a+seed)),.54+.41*np.sin(a)*(1+.05*np.cos(2*a+seed))) for a in np.linspace(0,2*np.pi,22,endpoint=False)],2,seed),seed))
    b=over(b,draw(np.full((N,N,3),(74,56,44),np.float32),ell(.5,.55,.38,.31),per=7,gloss=0,relief=.2))
    for j in range(n):
        a=j*2.4+r.rand(); q=.30*np.sqrt((n-j)/n)+.02; g=np.array([[1,.98,.95],[.86,.76,.66],[1.02,.86,.68],[.74,.66,.6]][r.randint(4)])*r.uniform(.8,1.02); l=put(c,m,.5+q*np.cos(a)*1.12,.55+q*np.sin(a)*.86,r.uniform(.30,.42),r.uniform(0,360),r.rand()<.5,g,per=6.5,relief=.35,gloss=.05); b=over(shadow(b,l[0][...,3]/255,k=.75),l)
    if ring: b=over(b,snow(poly([(.07,.42),(.16,.24),(.36,.14),(.6,.12),(.82,.22),(.94,.42),(.86,.36),(.7,.27),(.52,.25),(.34,.27),(.18,.35)],3,seed+1),seed+1))
    return b
def pond(seed=0):
    y,x=np.mgrid[0:N,0:N].astype(np.float32)/N; m=poly([(.05,.16),(.95,.16),(.965,.5),(.92,.82),(.7,.94),(.4,.955),(.12,.87),(.035,.5)],2,seed); n=cv2.resize(R(seed).rand(26,6).astype(np.float32),(N,N),interpolation=cv2.INTER_CUBIC); g=np.clip((y-.2)/.7,0,1)[...,None]; c=np.array([150,190,188],np.float32)*(1-g)+np.array([70,108,108],np.float32)*g+(n[...,None]-.5)*22; b=draw(c,m,relief=.12,edges=.5,per=10,gloss=0)
    mud=poly([(.06,.78),(.3,.75),(.6,.79),(.94,.75),(.91,.83),(.7,.94),(.4,.955),(.12,.88)],3,seed)*m; b=over(b,draw(tone(SOIL(seed+1),(84,74,62),.6),mud,relief=.2,edges=1,per=8,gloss=0)); r=R(seed+2)
    w=np.zeros((N,N),np.uint8)
    for X in (.13,.2,.85,.9):
        t=r.uniform(-.03,.03); h=r.uniform(.3,.46); P=[(X+t*np.sin(s*5),.82-h*s) for s in np.linspace(0,1,24)]
        for i,(a,b_) in enumerate(zip(P[:-1],P[1:])):
            cv2.line(w,(int(a[0]*N),int(a[1]*N)),(int(b_[0]*N),int(b_[1]*N)),255,4,cv2.LINE_AA)
            if i%2==0: [cv2.line(w,(int(a[0]*N),int(a[1]*N)),(int((a[0]+s*.024*(1-i/30))*N),int((a[1]-.022)*N)),255,3,cv2.LINE_AA) for s in(-1,-.5,.5,1)]
    b=over(b,draw(np.full((N,N,3),(92,128,74),np.float32),w.astype(np.float32)/255,per=5,gloss=0,line=.7)); ice=poly([(.03,.13),(.35,.12),(.68,.135),(.97,.12),(.965,.215),(.7,.225),(.42,.21),(.035,.225)],2,seed); b=over(b,snow(ice,seed,(214,232,240))); return over(b,snow(cap(.05,.45,.13,.035,seed,.01),seed+4))
def window(ink,pen,r=.47,cx=.5,cy=.5):
    """The round glass that small things are seen through."""
    i,p=ink.copy(),pen.copy(); y,x=np.mgrid[0:N,0:N].astype(np.float32)/N; d=np.hypot(x-cx,y-cy); m=np.clip((r-d)*N+.5,0,1); i[...,3]*=m; p[...,3]*=m; q=np.clip(1.9-np.abs((d-r)*N+1),0,1)+np.clip(1.1-np.abs((d-r)*N-8),0,1); i[...,:3]=np.where(q[...,None]>.02,INK,i[...,:3]); i[...,3]=np.maximum(i[...,3],q*235); p[...,3]=np.maximum(p[...,3],q*215); return i,p
def page(a,bg=(246,241,228)): k=a[...,3:]/255; return a[...,:3]*k+np.array(bg,np.float32)*(1-k)
if __name__=='__main__':
    o=[]
    for f in (soil,bark,wood,litter,pond): b=f(1); o.append(np.vstack([page(b[0]),page(b[1])]))
    cv2.imwrite('places.jpg',cv2.resize(np.hstack(o).clip(0,255).astype(np.uint8)[:,:,::-1],None,fx=.37,fy=.37,interpolation=cv2.INTER_AREA))
