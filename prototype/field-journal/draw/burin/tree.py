"""python tree.py tree|branch: an oak whose forks are the family tree, engraved. Limbs are lists of points in phone pixels (395 wide); they melt into each other where they meet."""
import sys; sys.path[:0]=['/tmp/burin']
from solid import *
from scipy.interpolate import CubicSpline as CS
from scipy.spatial import cKDTree
S=3; W,H=395,560; w_,h_=W*S,H*S
YY,XX=np.mgrid[0:h_,0:w_].astype(np.float32)
def curve(p,bend=1.):
    p=np.array(p,float)*S; d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; s=np.arange(0,d[-1],2.); q=CS(d,p,bc_type='natural')(s); r=np.random.RandomState(int(abs(p.sum()))%9973); n=len(s); k=sum(a*nd.gaussian_filter1d(r.randn(n),f)*np.sqrt(f)*1.9 for a,f in((2.6,26*S/3),(1.1,9*S/3))); g=np.gradient(q,axis=0); g/=np.hypot(*g.T)[:,None]; k=k*bend*np.clip(s/60,0,1)*np.clip((s[-1]-s)/40,0,1); return q+np.stack([-g[:,1],g[:,0]],1)*k[:,None],s/d[-1]
def wood(limbs,seed=4,tint=(150,128,104)):
    r=np.random.RandomState(seed); sd=None; hh=np.zeros((h_,w_),np.float32); C=np.zeros_like(hh); Sn=np.zeros_like(hh); WW=np.zeros_like(hh); WS=np.zeros_like(hh); pts=np.stack([XX.ravel(),YY.ravel()],1)
    for p,a,b in limbs:
        q,u=curve(p,1. if a>4 else .5); n=(nd.gaussian_filter1d(r.randn(len(u)),14)*np.sqrt(14)*1.9).clip(-2,2); w=(b+(a-b)*(1-u)**1.15)/2*S*(1+.055*n)
        if a>24 and p[0][1]>H-30: w=w*(1+.55*np.exp(-u*len(u)*2/S/34))     # the foot of the trunk spreads
        x0,y0=(q.min(0)-a*S*2-20).astype(int).clip(0); x1,y1=(q.max(0)+a*S*2+20).astype(int); x1=min(x1,w_); y1=min(y1,h_); sl=np.s_[y0:y1,x0:x1]; P=np.stack([XX[sl].ravel(),YY[sl].ravel()],1)
        D,i=cKDTree(q).query(P); wd=w[i]; tg=np.gradient(q,axis=0); th=np.arctan2(tg[:,1],tg[:,0])[i]; sh=(y1-y0,x1-x0); d=np.full((h_,w_),999.,np.float32); d[sl]=(D-wd).reshape(sh); ww=np.zeros_like(hh); ww[sl]=wd.reshape(sh); t=np.zeros_like(hh); t[sl]=th.reshape(sh)
        k=max(3.,b*S*.5+a*S*.22)
        if sd is None: sd=d
        else: f=np.clip(.5+.5*(sd-d)/k,0,1); sd=sd*(1-f)+d*f-k*f*(1-f)
        e=np.exp(-np.clip(d+ww*.5,-ww*.6,400)/(2+ww*.25)); C+=e*np.cos(2*t); Sn+=e*np.sin(2*t); WW+=e; WS+=e*ww
    m=sd<0; t=np.arctan2(Sn,C)/2; ww=WS/np.maximum(WW,1e-9); ww=np.where(m,ww,1)
    # the round of the wood
    dt=nd.distance_transform_edt(m).astype(np.float32); R=np.maximum(ww,dt); z=np.sqrt(np.clip(R**2-(R-dt)**2,0,None)); z=mb(z.astype(np.float32),m,2.5); gx=cv2.Sobel(z,cv2.CV_32F,1,0,ksize=5)/128; gy=cv2.Sobel(z,cv2.CV_32F,0,1,ksize=5)/128; nz=1/np.sqrt(1+gx*gx+gy*gy); lit=(gx*.62+gy*.5)*nz+.6*nz
    # bark: noise drawn out along the grain, so furrows run round the forks without a seam
    def lic(sig,L,seed):
        a=G(np.random.RandomState(seed).randn(h_,w_).astype(np.float32),sig); a/=a.std(); o=np.zeros_like(a); c=0
        for sgn in(1,-1):
            x,y=XX.copy(),YY.copy(); dx,dy=np.cos(t)*sgn,np.sin(t)*sgn; px,py=dx,dy
            for j in range(L):
                g=np.exp(-(j/L*1.6)**2); o+=g*cv2.remap(a,x,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT); c+=g; vx=cv2.remap(np.cos(t).astype(np.float32),x,y,cv2.INTER_NEAREST); vy=cv2.remap(np.sin(t).astype(np.float32),x,y,cv2.INTER_NEAREST); s=np.sign(vx*px+vy*py); s[s==0]=1; px,py=vx*s,vy*s; x=x+px*2.4; y=y+py*2.4
        o/=c; return (o-o[m].mean())/o[m].std()
    big=lic(3.6,30,seed+1); fine=lic(1.7,12,seed+2); thick=ss(5*S,13*S,ww); fur=ss(.45,1.25,big)*thick*1.15+ss(.5,1.8,fine)*(.35+.25*(1-thick))
    L=(np.maximum(lit,.18)*72+14-fur*34+fine*4); L=np.where(m,L,0).astype(np.float32); c=np.array(tint,np.float32)/145; col=(np.clip(L,8,100)/100*235)[...,None]*c
    col=col+np.array([-10,2,-6],np.float32)*(ss(.2,1.6,-big)*thick)[...,None]        # a little lichen on the plates
    edge=np.exp(-(dt/np.maximum(ww*.22,2.5))**2)*(lit<.45); T=np.clip(.50-lit*.60,0,.40)-.16*edge
    im=solid(fill(col.clip(0,255).astype(np.float32),m,1),m,t.astype(np.float32),sep=4.3,det=.9,fine=.006,lo=34,hi=88,sat=1.1,gain=.45,base=.03,shade=T.astype(np.float32),struct=(1.2,2.2),sk=.6,ew=(.8,2.6),ml=9,wander=.05)
    f=im[...,:3].astype(np.float32); im[...,:3]=(f*.88+np.array([246,232,208])*.12).astype(np.uint8); return im,sd,ww
LEAF={}
def twigs(limbs,keep,seed=11,every=34,leaf=(21,31)):
    """Twigs with leaves on every limb, wherever there is room beside the insects and names (keep: x0,y0,x1,y1)."""
    r=np.random.RandomState(seed); T=[]; V=[]; B=[(curve(p)[0]/S,a) for p,a,b in limbs if a>7]; trunk=lambda z: any(np.hypot(*(q-z).T).min()<4+a*.17 for q,a in B); free=lambda x,y,m: all(not(a-m<x<c+m and b-m<y<d+m) for a,b,c,d in keep) and -10<x<W+10 and y>12; taken=[]
    for p,a,b in limbs:
        q,u=curve(p); q=q/S; g=np.gradient(q,axis=0); n=len(q); st=2/S; k=int((12 if a<40 else 330)/st)
        while k<n+1:
            i=min(k,n-1); end=i>n-12; th=np.arctan2(g[i,1],g[i,0]); 
            for tr in range(14):
                side=r.choice([-1,1]); w=th+side*(r.uniform(.5,1.05) if not end else r.uniform(.1,.6)); l=r.uniform(15,34); e=q[i]+l*np.array([np.cos(w),np.sin(w)-.12]); 
                if free(*e,8) and free(*((q[i]+e)/2),1) and all(np.hypot(*(e-z))>19 for z in taken): break
            else: k+=int(8/st); continue
            mid=(q[i]+e)/2+np.array([-np.sin(w),np.cos(w)])*side*-l*.10; T.append(([tuple(q[i]),tuple(mid),tuple(e)],min(3.6,a*.34),1.3)); taken.append(e)
            for da in(-1.0,1.0,-.15)[:r.randint(2,4)]:
                an=w+da*side+r.uniform(-.25,.25); L=r.uniform(*leaf); o=e if abs(da)<1.5 else (mid+e)/2; tip=o+L*np.array([np.cos(an),np.sin(an)])
                if free(*tip,2) and free(*((tip+o)/2),8) and not trunk((tip+o)/2) and not trunk(tip): V.append((o[0],o[1],L,-np.degrees(an)))
            k+=int(r.uniform(.7,1.3)*every/st)
    return T,V
def leaves(page,sites,keep,seed=3,veil=.24):
    """Oak leaves on short stalks: (x,y,length,angle). Kept off every insect and name (keep: boxes)."""
    r=np.random.RandomState(seed)
    if not LEAF:
        from branch import tipbase
        for n,b in(('A','se'),('B','e'),('C','s')):
            im=cv2.cvtColor(cv2.imread(f'/tmp/burin/leaf{n}-ink.png',-1),cv2.COLOR_BGRA2RGBA); bb,tt=tipbase(im,b); LEAF[n]=(im,bb,tt)
    for x,y,l,ang in sites:
        im,b,tp=LEAF['ABC'[r.randint(3)]]; ln=np.hypot(tp[0]-b[0],tp[1]-b[1]); k=l*S/ln; a0=np.degrees(np.arctan2(-(tp[1]-b[1]),tp[0]-b[0])); f=G(im.astype(np.float32),.36/k); a=f[...,3:]/255; f=np.dstack([f[...,:3]*a,a])
        M=cv2.getRotationMatrix2D(b,ang-a0,k); M[:,2]+=np.array((x*S,y*S))-b; q=cv2.warpAffine(f,M,(w_,h_),flags=cv2.INTER_LINEAR); al=q[...,3:].clip(0,1); c=q[...,:3]/np.maximum(al,1e-3); g=c.mean(-1,keepdims=True); c=c*1.28+14; c=c*(1-veil)+np.array([236,236,206])*veil; e=contour(al[...,0]>.5,(-.6,-.8),.35,.95)[...,None]*.8; c=c*(1-e)+INK*e
        st=np.zeros((h_,w_),np.uint8); a1=np.radians(-ang); cv2.line(st,tuple(int(v*16) for v in((x-1.5*np.cos(a1))*S,(y-1.5*np.sin(a1))*S)),tuple(int(v*16) for v in((x+l*.2*np.cos(a1))*S,(y+l*.2*np.sin(a1))*S)),255,2,cv2.LINE_AA,4); st=(st/255.)[...,None]; o=st+page[...,3:]/255*(1-st); page[...,:3]=(np.array([86,74,40.])*st+page[...,:3]*page[...,3:]/255*(1-st))/np.maximum(o,1e-3); page[...,3:]=o*255
        # tight dark edge on what lies under it
        sh=cv2.warpAffine(al[...,0],np.float32([[1,0,2.5],[0,1,3.5]]),(w_,h_)); page[...,:3]*=(1-.45*G(sh,1.)*(1-al[...,0]))[...,None]
        A=page[...,3:]/255; o=al+A*(1-al); page[...,:3]=(c*al+page[...,:3]*A*(1-al))/np.maximum(o,1e-3); page[...,3:]=o*255
    return page
def build(limbs,leaf,out,**k):
    im,sd,ww=wood(limbs,**k); page=np.zeros((h_,w_,4),np.float32)
    back=[s for s in leaf if len(s)>4]; front=[s for s in leaf if len(s)==4]; page=leaves(page,[s[:4] for s in back],None,5,.42); a=im[...,3:].astype(np.float32)/255; A=page[...,3:]/255; o=a+A*(1-a); page[...,:3]=(im[...,:3]*a+page[...,:3]*A*(1-a))/np.maximum(o,1e-3); page[...,3:]=o*255; page=leaves(page,front,None,7)
    cv2.imwrite(out,cv2.cvtColor(page.clip(0,255).astype(np.uint8),cv2.COLOR_RGBA2BGRA)); show(page,out[:-4]+'.jpg')
c=200
TREE=[([(c+4,585),(c-4,480),(c+8,375),(c-3,280),(c+5,205),(c-2,158)],50,15),
 ([(c-2,510),(c-30,470),(c-70,444),(74,448),(36,442)],22,5),                       # dragonflies
 ([(c+4,530),(c+38,494),(c+86,474),(c+132,480),(362,474)],22,5),([(c+34,496),(c+50,452),(c+74,424),(c+118,414)],11,4),   # grasshoppers, mantises
 ([(c+3,412),(c-26,360),(c-74,330),(70,334),(34,326)],19,5),                   # true bugs
 ([(c+3,378),(c+34,332),(c+82,306),(c+128,310),(366,302)],18,5),               # bees
 ([(c-1,300),(c-30,250),(c-74,222),(66,226),(32,218)],15,4.5),                     # beetles
 ([(c-1,172),(c-14,144),(c-40,126),(c-98,122)],12,4.5),([(c,180),(c+30,164),(c+72,174),(c+118,168),(c+162,174)],12,4.5)]
BRANCH=[([(140,600),(172,490),(200,400),(200,310),(216,215)],34,14),
 ([(170,505),(226,476),(296,478),(372,472)],15,4.5),                           # Pearl Crescent
 ([(196,425),(158,396),(118,384)],15,9),([(122,386),(88,354),(28,350)],9,4.5),([(124,385),(98,424),(68,454),(24,450)],9,4.5),
 ([(201,352),(244,330),(300,334),(374,328)],13,4.5),                           # Milbert's
 ([(214,228),(184,190),(160,176)],12,8.5),([(164,178),(116,186),(70,196),(26,190)],8.5,4.5),([(163,179),(158,142),(136,122),(92,116)],8.5,4.5),
 ([(215,226),(236,192),(262,176)],12,8.5),([(258,178),(282,146),(320,136),(376,138)],8.5,4.5),([(256,180),(296,206),(330,226),(376,224)],8.5,4.5)]
def boxes(L):
    """The room each insect and its name take: x, y (middle of the insect), size, name's width and lines."""
    o=[(0,0,60,60),(300,0,395,56)]
    for x,y,s,h,nw,ny in L: o+=[(x-s/2,y-h/2,x+s/2,y+h/2),(x-nw/2,ny,x+nw/2,ny+(18 if nw<200 else 36))]
    return o
KT=boxes([(130,82,92,64,118,130),(342,144,62,46,34,186),(60,190,62,62,50,234),(60,300,44,66,58,346),(338,278,66,52,80,320),(62,420,82,50,68,458),(354,442,34,60,86,488),(290,386,50,60,60,424)])
KB=boxes([(134,82,78,60,90,126),(62,158,74,58,96,206),(64,316,76,58,72,362),(62,418,74,58,86,464),(320,100,90,66,96,146),(338,192,72,56,128,236),(338,298,72,56,128,342),(338,446,62,46,86,488)])
if __name__=='__main__':
    n=sys.argv[1]; X,K=dict(tree=(TREE,KT),branch=(BRANCH,KB))[n]; T,V=twigs(X,K,seed=dict(tree=11,branch=5)[n]); print(len(T),len(V)); r=np.random.RandomState(2); build(X+T,[v+(1,) if r.rand()<.5 else v for v in V],f'/tmp/tree/{n}.png')
