"""python plan.py out: the scene behind a search plan (plan.js): one prairie dock, cut open from its flowers to its taproot, and the signs a Silphium Borer Moth leaves.
Layers, all in the same box: ground, leaves and stalk (green and dry), snow. Pieces, each with its pencil twin below it: the animal at each age, and the signs. plan.json says where they go.
Everything is in scene units; the ground line is y = 0. The plant and the animals are engraved from open photos (cut/<name>.npz, credits in plan.json)."""
import sys,os,json,cv2,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import section as S
from places import draw,tone,INK,R
S.P=P=300; S.X0,S.X1,S.Y0,S.Y1=X0,X1,Y0,Y1=-3.5,3.5,-1.55,2.75; S.W,S.H=W,H=int((X1-X0)*P),int((Y1-Y0)*P); S.SO=S.SO[:2]; S.g=g=lambda x: .03*np.sin(np.asarray(x)*1.3+.4)+.012*np.sin(np.asarray(x)*3.7+1)
page=lambda: np.zeros((H,W,4),np.float32); C='/tmp/sp/cut/'
def cutout(n): z=np.load(f'{C}{n}.npz'); return z['c'][:,:,::-1].astype(np.float32),z['m'].astype(np.float32)/255
def use(p): S.I=p; return p
def xy(x,y): return (x-X0)*P,(Y1-y)*P
def stem(on,pts,w0,w1,col,seed=0,back=0):
    """A smooth green stalk along the points."""
    use(on); q=np.array([xy(*p) for p in pts],np.float32); t=np.linspace(0,1,220); u=np.linspace(0,1,len(q)); c=np.stack([np.interp(t,u,q[:,j]) for j in (0,1)],1); c=np.stack([cv2.blur(np.pad(c[:,j],20,mode='reflect',reflect_type='odd')[:,None].astype(np.float32),(1,41))[20:-20,0] for j in (0,1)],1); x0,y0=(c.min(0)-40).astype(int); x1,y1=(c.max(0)+40).astype(int); m=np.zeros((y1-y0,x1-x0),np.uint8)
    for a,s in zip(c,t): cv2.circle(m,(int((a[0]-x0)*8),int((a[1]-y0)*8)),max(8,int((w0+(w1-w0)*s)*P*8)),255,-1,cv2.LINE_AA,3)
    k=np.full((*m.shape,3),col,np.float32)*(1+.06*cv2.GaussianBlur(R(seed).randn(*m.shape).astype(np.float32),(0,0),5)*5)[...,None]; d=draw(k.clip(0,255),m/255.,per=5,relief=1,gloss=.2)[0]; d[...,:3]=d[...,:3]*(1-back)+np.array((206,212,190))*back; S.shade(m/255.,(x0,y0),.25,4,5,5); S.lay(d,(x0,y0)); return c
def leaf(on,n,at,size,ang,grade,flip=False,seed=0,back=0,narrow=1):
    """One big leaf: its foot at `at`, `size` long, turned `ang` degrees from upright."""
    use(on); c,m=cutout(n); foot=dict(la=.52,lb=.53,lc=.5)[n]; h,w=m.shape
    if n=='lc': half=int(w*foot); c=np.hstack([c[:,half:][:,::-1],c[:,half:]]); m=np.hstack([m[:,half:][:,::-1],m[:,half:]]); h,w=m.shape   # its left half lies in striped shade
    if flip: c,m,foot=c[:,::-1],m[:,::-1],1-foot
    k=size*P/h; L=int(max(h,w)*k*1.5)*2; A=cv2.getRotationMatrix2D((w*foot,h*.95),-ang,k); A[:,2]+=[L/2-w*foot,L/2-h*.95]; B=np.diag([narrow,1,1.]); B[0,2]=w*foot*(1-narrow); A=(np.vstack([A,[0,0,1]])@B)[:2]
    f=max(1,int(round(1/k))); cc=cv2.blur(np.ascontiguousarray(c),(f,f)); I=cv2.warpAffine(cc,A,(L,L),flags=1,borderMode=1); M=cv2.warpAffine(np.ascontiguousarray(m),A,(L,L)).clip(0,1); y,x=np.nonzero(M>.1); s=np.s_[max(0,y.min()-8):y.max()+9,max(0,x.min()-8):x.max()+9]; I,M=I[s],M[s]
    base=np.array(grade,np.float32); g0=I@np.array([.3,.59,.11],np.float32); mu=g0[M>.5].mean(); v=(g0-mu)/max(g0[M>.5].std(),1); col=base*(1+.13*np.clip(v,-2.2,2.6))[...,None]; hi=g0-cv2.GaussianBlur(g0,(0,0),7); vein=np.clip((hi-5)/16,0,1)[...,None]; col=col*(1-vein*.8)+(base*.5+np.array((236,226,170))*.5)*vein*.8; col=col*.8+tone(I,base,.5)*.2
    n1=cv2.resize(R(seed).rand(6,6).astype(np.float32),(M.shape[1],M.shape[0]),interpolation=cv2.INTER_CUBIC)[...,None]; col=(col*(1+.16*(n1-.5))).clip(0,255); d=draw(col.astype(np.float32),M,per=5,relief=.24,gloss=.06,edges=.9)[0]; d[...,:3]=d[...,:3]*(1-back)+np.array((214,220,200))*back
    X,Y=xy(*at); b=(int(X-L/2+s[1].start),int(Y-L/2+s[0].start)); S.shade(M,b,.42,6,9,9); S.lay(d,b)
LV=[('la',(.34,.44),.80,37,1,.70,.34),('lb',(-.30,.50),.86,-27,0,.62,.32),('lc',(-.10,.56),1.02,-9,0,.66,.24),('la',(.18,.52),.98,14,1,.78,.20),('lc',(.40,.27),.86,52,1,.68,.10),('lb',(-.42,.30),.88,-44,1,.60,.08),('la',(.05,.40),1.06,3,0,.74,0)]        # behind to front: photo, foot, length, lean, mirrored, width, paleness
STALK=[(.03,0),(.0,.8),(.07,1.5),(.05,2.0),(.10,2.32)]; TW=[([(.06,1.72),(.2,1.92),(.33,2.02)],.075),([(.05,1.95),(-.1,2.12),(-.23,2.2)],.08),([(.08,2.15),(.2,2.3),(.27,2.42)],.07),([(.10,2.32),(.06,2.45),(.04,2.55)],.08)]
FL=[(t[0][-1],t[1]*2.2) for t in TW]
def plant(dry):
    lv,st=page(),page(); r=R(4); G=[(116,136,78),(126,146,84),(106,128,74)] if not dry else [(134,98,62),(120,84,54),(148,112,72)]
    for k,(n,at,size,a,fl,nw,bk) in enumerate(LV): stem(lv,[(at[0]*.22,-.01),(at[0]*.55,at[1]*.5),at,(at[0]+.12*np.sin(np.radians(a)),at[1]+.12*np.cos(np.radians(a)))],.019,.013,(150,164,96) if not dry else (150,112,72),k,bk); leaf(lv,n,at,size,a,G[k%3],bool(fl),k,bk,nw*(1 if not dry else .82))
    sc=(142,128,78) if not dry else (118,86,60); stem(st,STALK,.020,.012,sc,9)
    for t,w in TW: stem(st,t,.009,.007,sc,3)
    for (x,y),w in FL+[((.17,1.80),.05),((-.13,2.08),.045)]:                      # buds, and later the dry heads
        use(st); m,b=S.region([(x+.043*np.cos(q),y+.04*np.sin(q)) for q in np.linspace(0,6.283,18,endpoint=False)],.6,.8); S.lay(draw(np.full((*m.shape,3),(112,140,76) if not dry else (92,68,50),np.float32),m,per=4.5,gloss=.15,relief=1)[0],b)
    return lv,st
def grass(on,dry,seed):
    use(on); r=R(seed); col=np.array((186,158,98) if dry else (138,150,96),np.float32)
    for x in np.sort(np.concatenate([r.uniform(X0,X1,420)])):
        far=min(1,max(0,abs(x)-.35)/1.2); h=r.uniform(.05,.17)+far*r.uniform(0,.55 if not dry else .42); t=r.uniform(-.22,.22)*h; m=np.zeros((int(h*P)+14,150),np.uint8); q=np.array([[75+t*P*s**1.8,m.shape[0]-3-h*P*s] for s in np.linspace(0,1,12)])
        for a,e,s in zip(q[:-1],q[1:],np.linspace(1,.25,11)): cv2.line(m,tuple(a.astype(int).tolist()),tuple(e.astype(int).tolist()),255,max(1,int(3.6*s)),cv2.LINE_AA)
        S.lay(draw(np.full((*m.shape,3),col*r.uniform(.8,1.12),np.float32).clip(0,255),m/255.,per=5,gloss=0,line=.5)[0],(int((x-X0)*P-75),int((Y1-float(g(x)))*P-m.shape[0]+7)))
def ground():
    b=use(page()); xs=np.linspace(X0-.1,X1+.1,120); m,o=S.region([*zip(xs,g(xs))]+[(X1+.1,Y0-.1),(X0-.1,Y0-.1)],2); c=S.soilfill(*m.shape,to=(112,86,66)); y=np.linspace(0,1,m.shape[0])[:,None,None]; lu=c@np.array([.3,.59,.11],np.float32); c*=(np.minimum(lu,lu.mean()+26)/np.maximum(lu,1))[...,None]; c*=(1.06-.42*y); S.lay(draw(c,m,relief=.1,edges=1.05,per=8,gloss=0)[0],o); r=R(11)
    for _ in range(54):
        x,z=r.uniform(X0,X1),r.uniform(Y0+.08,-.22)
        if abs(x)<.42+.1*z and z>-1.35: continue
        a=r.uniform(.018,.046); e,o=S.region([(x+a*np.cos(t)*(1+.1*np.sin(3*t+x)),z+a*.72*np.sin(t)) for t in np.linspace(0,6.283,16,endpoint=False)],.5); S.shade(e,o,.5,3,4,4); S.lay(draw(np.full((*e.shape,3),r.choice([150,168,184])*np.array((1,.95,.88)),np.float32),e,per=6,gloss=.25)[0],o)
    ro=(150,116,78)
    for q in ([(-.1,-.25),(-.42,-.42),(-.74,-.40),(-1.05,-.62)],[(.12,-.4),(.44,-.6),(.62,-.95),(.96,-1.1)],[(-.08,-.75),(-.34,-1.0),(-.42,-1.4),(-.7,-1.65)],[(.1,-.2),(.4,-.25),(.7,-.36),(1.2,-.33)]): S.limb(q,.03,.007,ro,int(q[1][0]*90))
    out=[(-.20,.05),(-.215,-.12),(-.20,-.4),(-.165,-.7),(-.12,-1.0),(-.07,-1.3),(-.03,-1.7),(.05,-1.7),(.09,-1.3),(.14,-1.0),(.18,-.7),(.205,-.4),(.21,-.12),(.19,.05)]; m,o=S.region(out,2.5,seed=2); c=tone(S.photo(*S.BK,*m.shape),ro,.6); c=c[:m.shape[0],:m.shape[1]]; c=cv2.copyMakeBorder(c,0,m.shape[0]-c.shape[0],0,m.shape[1]-c.shape[1],cv2.BORDER_REFLECT); S.shade(m,o,.5,8,4,10); S.lay(draw(c.astype(np.float32),m,relief=.6,edges=1.1,per=7,gloss=0)[0],o)
    cut=[(-.13,-.02),(-.15,-.2),(-.145,-.45),(-.115,-.72),(-.07,-.98),(-.01,-1.12),(.055,-1.0),(.10,-.75),(.135,-.45),(.145,-.2),(.125,-.02)]; m,o=S.region(cut,3,seed=5); c=S.photo(*S.WD,*m.shape,1); c=tone(c,(228,206,164),.32); c=cv2.copyMakeBorder(c,0,max(0,m.shape[0]-c.shape[0]),0,max(0,m.shape[1]-c.shape[1]),cv2.BORDER_REFLECT)[:m.shape[0],:m.shape[1]]; d=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5); c=c*(1-.42*np.exp(-d/6))[...,None]; S.lay(draw(c.astype(np.float32),m,relief=.12,edges=.8,per=7,gloss=0)[0],o)
    return b
TUN=[(-.05,.0),(-.04,-.10),(.0,-.2),(.015,-.3),(.005,-.4),(-.005,-.5),(.005,-.58)]            # its tunnel, from the crown down
def tunnel():
    b=use(page()); q=np.array(TUN); wd=[.03,.036,.058,.076,.078,.07,.05]; L=[(x-a,y) for (x,y),a in zip(q,wd)]; Q=[(x+a,y) for (x,y),a in zip(q,wd)]; m,o=S.region(L+[(.005,-.63)]+Q[::-1],2.4,seed=8); c=np.full((*m.shape,3),(82,58,42),np.float32)*(1+.25*cv2.GaussianBlur(R(2).randn(*m.shape).astype(np.float32),(0,0),2.5)*2.5)[...,None]; S.lay(draw(c.clip(0,255).astype(np.float32),m,relief=.2,edges=1,per=5,gloss=0)[0],o); return b
def crumbs(seed,n,sx,sy,s0=5,s1=9):
    """Frass: dark damp crumbs in a heap."""
    h,w=int(sy*P*2)+16,int(sx*P*2)+60; i=np.zeros((h,w,4),np.float32); r=R(seed); L=[]
    for _ in range(n): a=r.randn()*.36; L.append((np.clip(w/2+a*w*.5,16,w-16),h-15-r.rand()**1.3*(h-40)*np.exp(-(a/.34)**2)))
    keep=(S.I,S.W,S.H); S.I,S.W,S.H=i,w,h
    for x,y in sorted(L,key=lambda p:p[1]):
        s=r.uniform(s0,s1); m=np.zeros((40,40),np.uint8); cv2.ellipse(m,(20,20),(int(s),int(s*r.uniform(.6,.85))),r.uniform(0,180),0,360,255,-1,cv2.LINE_AA); t=draw(np.full((40,40,3),np.array((74,54,38))*r.uniform(.6,1.25),np.float32),m/255.,per=4.5,gloss=.45,line=.8)[0]; S.lay(t,(int(x-20),int(y-20)))
    S.I,S.W,S.H=keep; return i
def piece(n,size,ang=0,flip=False,grade=None,**o):
    """An animal, engraved at twice the size it is shown. Gives (ink, pencil)."""
    c,m=cat() if n=='cat2' else cutout(n); c,m=(c[:,::-1],m[:,::-1]) if flip else (c,m); h,w=m.shape; k=size*P*2/max(h,w); L=int(max(h,w)*k*1.5); A=cv2.getRotationMatrix2D((w/2,h/2),ang,k); A[:,2]+=[L/2-w/2,L/2-h/2]; f=max(1,int(round(1/k))); I=cv2.warpAffine(cv2.blur(np.ascontiguousarray(c),(f,f)),A,(L,L),flags=2,borderMode=1); M=cv2.warpAffine(np.ascontiguousarray(m),A,(L,L)).clip(0,1); y,x=np.nonzero(M>.1); s=np.s_[max(0,y.min()-6):y.max()+7,max(0,x.min()-6):x.max()+7]; I,M=I[s].clip(0,255),M[s]
    if grade: I=tone(I,I[M>.5].mean(0)*np.array(grade),1).clip(0,255)
    return draw(I.astype(np.float32),M,**{**dict(per=5.5,relief=.8,gloss=.2),**o})
def lens(r=.25):
    """Through the glass: the hole at the foot of a leaf stalk, from a photo of one, set on plain green."""
    im=cv2.imread('/tmp/sp/ph/201034201_2.jpg')[:,:,::-1]; Hh,Ww=im.shape[:2]; n=int(r*P*4); a=int(.62*Ww); x0,y0=int(.24*Ww),int(.03*Hh); q=cv2.resize(im[y0:y0+a,x0:x0+a],(n,n),interpolation=cv2.INTER_CUBIC).astype(np.float32); hs=cv2.cvtColor(q.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2HSV); m=((hs[...,0]>22)&(hs[...,0]<70)&(hs[...,1]>60)).astype(np.uint8); K=lambda k: cv2.getStructuringElement(2,(k,k)); m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_OPEN,K(9)),cv2.MORPH_CLOSE,K(75)).astype(np.float32); m=cv2.GaussianBlur(m,(0,0),2)
    d=draw(q,m,per=6,relief=.5,gloss=.1); y,x=np.mgrid[0:n,0:n].astype(np.float32); bg=np.array((206,214,176),np.float32)*(1+.05*np.sin((x+y*.4)/9))[...,None]; o=[]
    for v in d: k=v[...,3:]/255; o.append(np.dstack([v[...,:3]*k+bg*(1-k),np.full((n,n),255,np.float32)]) if v is d[0] else v.copy())
    e=np.hypot(x-n/2+.5,y-n/2+.5); g=np.clip(n/2-3-e,0,1); q=np.clip(3.2-np.abs(e-n/2+7),0,1); o[0][...,:3]=o[0][...,:3]*(1-q[...,None])+INK*q[...,None]; o[0][...,3]*=g; o[1][...,3]=np.maximum(o[1][...,3],q*235)*g; return o
def cat():
    c,m=cutout('cat2'); h,w=m.shape; cv2.fillPoly(m,[(np.array([(.40,.44),(.62,.26),(.72,.08),(.85,-.05),(1.05,-.05),(1.05,.05),(.93,.05),(.82,.16),(.70,.40),(.55,.53),(.45,.55)])*(w,h)).astype(np.int32)],0); return c,m
def save(out,name,a,b=None,q=78):
    t=a if b is None else np.vstack([a,b]); Image.fromarray(t.clip(0,255).round().astype(np.uint8)).save(f'{out}/{name}.webp',quality=q,method=4,alpha_quality=80)
def layer(out,n,a,o,z=1.,q=72):
    """A layer without its empty margins."""
    y,x=np.nonzero(a[...,3]>2); x0,x1,y0,y1=x.min(),x.max()+1,y.min(),y.max()+1; o[n]=[round(v,4) for v in (X0+x0/P,Y1-y0/P,(x1-x0)/P,(y1-y0)/P)]; c=a[y0:y1,x0:x1]
    if z<1: v=cv2.resize(np.dstack([c[...,:3]*(c[...,3:]/255),c[...,3]]),None,fx=z,fy=z,interpolation=cv2.INTER_AREA); c=np.dstack([v[...,:3]/np.maximum(v[...,3:]/255,1/255),v[...,3]])
    save(out,n,c,q=q)
def main(out):
    os.makedirs(out,exist_ok=True); L={}; o={}; layer(out,'ground',ground(),L,.85,62); layer(out,'tunnel',tunnel(),L)
    for dry in (0,1):
        lv,st=plant(dry); t='-dry' if dry else ''; layer(out,'leaves'+t,lv,L); layer(out,'stalk'+t,st,L); gr=page(); grass(gr,dry,6); layer(out,'grass'+t,gr,L,.7,66)
    ds=page(); stem(ds,[(-.04,-.01),(-.24,.10),(-.40,.21),(-.485,.33)],.016,.012,(140,122,80),5); layer(out,'deadstalk',ds,L)
    kit=dict(dead=piece('dead',.62,relief=.5),young=piece('cat2',.42,-88),grub=piece('grub',.44,-92),pupa=piece('pupa',.34,-70),moth=piece('moth',.50,8,gloss=.05,relief=.5),flower=piece('fl1',.34,0,gloss=.05,relief=.4),lens=lens())
    for k,(a,_) in kit.items(): save(out,k,a); o[k]=[round(a.shape[1]/P/2,4),round(a.shape[0]/P/2,4)]
    v=crumbs(3,150,.24,.10); save(out,'crumbs',v); o['crumbs']=[round(v.shape[1]/P/2,4),round(v.shape[0]/P/2,4)]
    json.dump(dict(box=[X0,Y0,X1,Y1],layer=L,size=o,flowers=[[*p,s_] for p,s_ in FL]),open(f'{out}/plan.json','w'),separators=(',',':'))
if __name__=='__main__': main(sys.argv[1])
