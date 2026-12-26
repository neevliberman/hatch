"""python mend.py out [keys]: the pages redrawn after the entomologist's critique of 25 December 2026, from photos whose notes, tags and captions were read (mend.json).
"Just emerged" is the insect hanging by its empty shell with its wings closed; winter sleepers have the right age, colour and shape."""
from pages import *
from pages import _m
TWIG=(146,112,86); GREEN=(168,190,104); STRAW=(206,166,108)
P={}
def page(*k):
    def d(f):
        for q in k: P[q]=f
        return f
    return d
def put(b,n,x,y,s,t=0,flip=False,k=.55): w=fit(n,x,y,s,t,flip); return over(shade(b,w,k,8,8),w)
def twig(b,p,w0=.036,w1=.024,col=TWIG,s=3): return over(b,ribbon(p,w0,w1,col,s,.55,.09,bark=col==TWIG))
@page('0-emerging')
def f(bed): b=over(blank(),leaf(.24,.20,.42,-126,'milk')); b=twig(b,[(.0,.075),(.3,.045),(.6,.06),(1.,.02)],.030,.020,GREEN,5); return put(b,'e0',.53,.51,.92)
@page('36-emerging')
def f(bed): b=over(blank(),leaf(.885,.262,.38,-60)); b=twig(b,[(.0,.205),(.33,.165),(.62,.12),(1.,.06)]); return put(b,'e36',.49,.535,.88)
@page('82-emerging')
def f(bed): b=over(blank(),leaf(.17,.185,.36,-120)); b=twig(b,[(.0,.07),(.36,.040),(.7,.055),(1.,.02)],s=7); return put(b,'e82',.52,.50,.90)
@page('6-emerging')
def f(bed): b=twig(blank(),[(.235,1.),(.20,.6),(.205,.3),(.18,.0)],.030,.022,GREEN,6); return put(b,'e6',.50,.52,.92)
@page('4-emerging')
def f(bed):
    m=shape([(.10,-.1),(.90,-.1),(.915,.35),(.89,.62),(.91,1.1),(.09,1.1),(.085,.62),(.105,.35)],4,3.5); b=stuff('m-bark',m,4,.52,dim=np.clip(.30*ss(.5,1.05,np.abs(XX/N-.5)/.4),0,.6)); return put(b,'e4',.49,.51,.86,k=.8)
@page('13-emerging')
def f(bed): b=twig(blank(),[(.135,1.),(.155,.6),(.13,.3),(.15,.0)],.13,.115,(176,192,128),9); return put(b,'e13',.53,.51,.95)
@page('201-emerging')
def f(bed):
    b=twig(blank(),[(.0,.15),(.3,.115),(.62,.075),(1.,.05)],.040,.026,s=11); return put(b,'e201',.56,.54,.93)
@page('60-emerging')
def f(bed): b=twig(blank(),[(.215,1.),(.32,.6),(.42,.25),(.475,.0)],.034,.022,s=12); return put(b,'e60',.55,.52,.93)
@page('9-emerging')
def f(bed): b=twig(blank(),[(.77,1.),(.755,.6),(.77,.3),(.75,.0)],.040,.032,GREEN,13); return put(b,'e9',.535,.53,.93)
@page('3-emerging')
def f(bed): b=leaf(.5,.55,1.05,-6); return put(b,'e3',.49,.44,.72)
@page('201-young1')
def f(bed):
    b=leaf(.5,.52,1.04,40); 
    for n,x,y,s,t in(('l201b',.27,.70,.31,-4),('l201',.50,.53,.34,0),('l201b',.70,.33,.30,-6)): b=put(b,n,x,y,s,t)
    return b
def rings(n,bow=.16,**k):
    """A caterpillar seen from the side and lying level: the pen goes round it, ring by ring, which its smooth skin does not tell by itself."""
    import animals as A; own=A.hoops
    def f(m): t,d,R=own(m); H,W=m.shape; y=np.mgrid[0:H,0:W][0]/H; v=np.pi/2+bow*np.cos(np.pi*y); w=ss(26,60,R); return np.arctan2(np.sin(2*t)*(1-w)+np.sin(2*v)*w,np.cos(2*t)*(1-w)+np.cos(2*v)*w).astype(np.float32)/2,d,R
    A.hoops=f; a,_,_=A.animal(n,grainy=0.,**k); A.hoops=own; return np.asarray(a)
@page('201-young3')                      # full grown, whole, walking down a cherry twig (photo 713340422)
def f(bed):
    b=twig(blank(),[(-.02,.655),(.25,.640),(.55,.652),(.80,.690),(1.02,.742)],.050,.036,s=21); _m['l201r']=(lambda a: np.dstack([a[...,:3]*(a[...,3:]/255),a[...,3]/255]).astype(np.float32))(rings('l201c',sat=.86,lo=34,hi=94).astype(np.float32)); return put(b,'l201r',.485,.49,.955,3)
def silk(b,own,at=.36):
    """The one loop of silk that holds a swallowtail to the bark: tied on both sides, tight over its back."""
    m=own[...,3]>.5; ys,_=np.nonzero(m); y=int(ys.min()+at*(ys.max()-ys.min())); r=np.nonzero(m[y])[0]; L,R=r.min(),r.max(); w=R-L; t=np.linspace(0,1,60)
    x_=L-.20*w+(1.40*w)*t; y_=y+.13*w*np.cos((t-.5)*np.pi*1.05)*-1+.13*w; q=np.stack([x_,y_+.03*w*t],1)
    def line(z,k): im=np.zeros((N*2,N*2),np.uint8); cv2.polylines(im,[(z*32).astype(np.int32)],False,255,k,cv2.LINE_AA,4); return cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    lay_=lambda b,c,a: over(b,flat(np.broadcast_to(np.float32(c),(N,N,3)),a))
    b=lay_(b,INK,line(q+[.8,2.4],6)*.8)
    for e,o in((q[0],1),(q[-1],-1)):         # each end spreads into a few threads on the bark
        for k in(-13,-5,4,12): z=np.stack([e[0]+np.linspace(12*o,-20*o,12),e[1]+k*np.linspace(0,1,12)**1.7],1); b=lay_(b,INK,line(z+[.4,1.1],3)*.45); b=lay_(b,(248,243,230),line(z,1))
    return lay_(b,(250,246,234),line(q,4))
@page('4-pupa','4-winter')
def f(bed):
    k='4-pupa' if not bed and not WINTER_ else '4-winter'; q,a=(Q.bed if bed else Q.place)(k); b=make(k,Q.bed if bed else Q.place); return silk(b,anim([e for e in a if e[0]=='ts-pupa'][0]))
WINTER_=0
def snowtwig(b,p,s): return over(b,snow(p,.028,s))
@page('118-winter')                     # a varnished collar of eggs right round a cherry twig
def f(bed):
    b=twig(blank(),[(-.02,.735),(.2,.66),(.5,.53),(.8,.40),(1.02,.33)],.052,.040,s=18); a=pic('t118').copy(); w=a.shape[1]; g=np.arange(w)/w; a*=(ss(.150,.165,g)*ss(.865,.850,g))[None,:,None]; _m['t118x']=a; b=put(b,'t118x',.50,.53,.47,-3)
    return b if bed else snowtwig(b,[(.03,.685),(.09,.660),(.16,.635),(.205,.622)],18)
def bankof(seed,cold,rooms): return back(dict(p='soil',seed=seed,cold=cold,rooms=rooms))
def dug(bed,seed,x,y,a,b): r=[dict(x=x,y=y,a=a,b=b)]; return back(dict(p='room',seed=seed,rooms=r,kind='soil')) if bed else bankof(seed,1,r)
def opened(n,g):
    """A cocoon with its front cut away: the grub lies inside."""
    a=pic(n).copy(); h,w=a.shape[:2]; y,x=np.mgrid[0:h,0:w].astype(np.float32); u=(x-w*.5)/(w*.315); v=(y-h*.55)/(h*.335); t=np.arctan2(v,u); d=np.hypot(u,v)*(1+.035*np.sin(t*7+1)+.025*np.sin(t*13)); m=np.clip((1-d)*w*.3+.5,0,1); rim=np.clip(1-np.abs(d-1.03)/.05,0,1)*a[...,3]
    f=np.clip(.52+.42*u*.6+.42*v*.5,0,1)[...,None]; q=(np.float32([196,150,104])*(1-f)+np.float32([112,78,52])*f); L=np.clip(np.sin(y*.62+3*np.sin(x*.03))*2.2-.9+1.3*(1-f[...,0]),0,1); q=q*(1-.45*L[...,None]); a[...,:3]=a[...,:3]*(1-m[...,None])+q*m[...,None]; a[...,:3]=a[...,:3]*(1-rim[...,None]*.55)+np.float32([232,206,164])*rim[...,None]*.55
    k=pic(g); s=h*.60/k.shape[0]; k=cv2.resize(k,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); H,W_=k.shape[:2]; oy,ox=int(h*.55-H/2),int(w*.5-W_/2); sh=cv2.GaussianBlur(k[...,3],(0,0),9)*.5; B=np.s_[oy:oy+H,ox:ox+W_]; r=a[B]; r[...,:3]*=(1-sh[...,None]); a[B]=k+r*(1-k[...,3:]); _m[n+'+'+g]=a; return n+'+'+g
@page('134-winter')                     # Cicada-killer: a grub in a cocoon of silk and sand
def f(bed): b=dug(bed,37,0,-.09,.19,.33); return put(b,opened('c107','g107'),.5,.585,.56,6)
@page('162-winter')                     # Blue-winged Scoliid: the same thing smaller and rounder, still shut
def f(bed): b=dug(bed,65,0,-.09,.21,.27); a=pic('c107'); _m['scol']=cv2.resize(a,None,fx=1.28,fy=1.,interpolation=cv2.INTER_CUBIC).clip(0,255); _m['scol'][...,3]=_m['scol'][...,3].clip(0,1); _m['scol'][...,:3]=np.minimum(_m['scol'][...,:3]*np.float32([1.02,1.02,.92]),_m['scol'][...,3:]*255); return put(b,'scol',.5,.585,.42,-14)
@page('116-winter')                     # Great Golden Digger
def f(bed): b=dug(bed,19,0,-.09,.29,.18); return put(b,'g115',.5,.590,.40,-14)
@page('107-winter')                     # Two-spotted Longhorn Bee: a stout grub in a smooth cell
def f(bed): b=dug(bed,10,0,-.09,.19,.25); return put(b,'g109',.5,.585,.36,-8)
def pondpage(bed,seed): return blank() if bed else back(dict(p='pond',seed=seed,cold=1))
for k_,n_,s_,t_ in(('30-winter','n30',.44,-6),('79-winter','n122',.52,16),('122-winter','n122b',.50,198),('67-winter','n67',.54,-14)):
    @page(k_)
    def f(bed,n=n_,s=s_,t=t_,k=k_): return put(pondpage(bed,int(k.split('-')[0])%97),n,.5,.56,s,t)
def litterpage(bed,seed): return blank() if bed else back(dict(p='litter',seed=seed,cold=1))
@page('33-winter')
def f(bed): return put(litterpage(bed,33),'l33',.5,.53,.56,8)
def oakleaf(b,k,x,y,s,t): a=pic('m-dry'+k); return over(b,warp(a,x,y,s*N/max(a.shape[:2]),t))
@page('135-winter')                     # new, 3 mm long, on a dry grass blade
def f(bed):
    b=blank() 
    for x,t,w,c in((.30,.10,.030,(196,164,104)),(.70,-.12,.026,(206,176,116)),(.47,.03,.062,(214,184,122))): b=over(b,ribbon([(x,1.02),(x+t*.25,.66),(x+t*.6,.33),(x+t,-.02)],w,w*.72,c,int(x*99),.35))
    return put(b,'l135',.478,.50,.44,-9)
@page('29-winter')                      # new: pale brown, black head, a row of dark plates with long hairs (from descriptions)
def f(bed):
    b=blank(); a=pic('m-dryb'); b=over(b,warp(a,.5,.52,1.0*N/max(a.shape[:2]),20)); q=np.linspace(0,1,13); x=.27+.44*q; y=.60-.16*q+.022*np.sin(q*5); r=np.random.RandomState(4); im=np.zeros((N*2,N*2),np.uint8)
    for i in range(13): b=ball(b,x[i],y[i],.033,.036+.007*np.sin(np.pi*q[i]),.35,(206,176,138) if i else (120,92,74))
    for i in range(1,13):
        for u in(-.72,-.25,.35):
            px,py=x[i]+.004,y[i]+u*.034; b=ball(b,px,py,.0075,.0065,0,(84,66,58))
            for e in range(2): t=-1.57+u*1.1+r.uniform(-.35,.35) if u<.3 else 1.57+r.uniform(-.4,.4); L=r.uniform(.035,.06); g=np.array([(px+L*s*np.cos(t)-.012*s*s,py+L*s*np.sin(t)) for s in np.linspace(0,1,6)])*N*2; cv2.polylines(im,[(g*16).astype(np.int32)],False,255,3,cv2.LINE_AA,4)
    b=over(b,flat(np.broadcast_to(np.float32([46,36,34]),(N,N,3)),cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255)); return ball(b,x[-1]+.035,y[-1]-.012,.036,.038,0,(66,54,52))
@page('240-winter','240-egg')           # flat slate-grey eggs pushed edgewise into a crack in bark
def f(bed):
    m=shape([(.13,-.1),(.875,-.1),(.885,.35),(.865,.62),(.885,1.1),(.12,1.1),(.115,.62),(.135,.35)],24,3.5); b=stuff('m-bark',m,24,.46) if not bed else blank()
    c=np.array([(.50,.10),(.475,.22),(.515,.36),(.49,.50),(.52,.64),(.49,.78),(.505,.90)]); C_=curve(c,80)/N; s=np.linspace(0,1,80); w=.040*np.sin(np.pi*s)**.55; r=nd.gaussian_filter1d(np.random.RandomState(2).randn(80),1.5)*.010
    crack=shape([(x-a-e,y) for (x,y),a,e in zip(C_,w,r)]+[(x+a-e*.6,y) for (x,y),a,e in zip(C_[::-1],w[::-1],r[::-1])],3,.8); d=nd.distance_transform_edt(crack>.5).astype(np.float32); f=ss(0,16,d)[...,None]; b=over(b,flat((np.float32([150,112,80])*(1-f)+np.float32([52,38,32])*f),crack)); e=contour(crack>.5,(.6,.8),1.2,3.4,seed=4); b=over(b,flat(np.broadcast_to(INK,(N,N,3)),e*.8))
    for i in range(11):
        t=.155+.70*i/10; j=int(t*79); x,y=C_[j]; a=(-1)**i*.10+.05*np.sin(i*2.3); b=ball(b,x+(-1)**i*.006,y,.017,.040,a,(150,152,160)); b=ball(b,x+(-1)**i*.006-.0045,y-.004,.0062,.027,a,(196,198,204))
    lip=np.clip(cv2.GaussianBlur(crack,(0,0),6)-crack,0,1); return b
def job(a):
    global WINTER_
    k,out,bed=a; cv2.setNumThreads(1); WINTER_=k.endswith('winter')
    try: save(k.replace('-winter','-bed') if bed else k,P[k](bed),out+('/beds' if bed else ''),600 if bed else 920); print(k,bed,flush=True)
    except Exception: import traceback; print('ERR',k,traceback.format_exc()[-900:],flush=True)
if __name__=='__main__':
    from multiprocessing import Pool
    out=os.path.abspath(sys.argv[1]); os.makedirs(out+'/beds',exist_ok=True); K=sys.argv[2:] or list(P)
    with Pool(4) as p: p.map(job,[(k,out,0) for k in K]+[(k,out,1) for k in K if k.endswith('winter')],chunksize=1)
