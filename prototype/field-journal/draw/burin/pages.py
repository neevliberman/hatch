"""python pages.py out [beds] [key...]: animals from /tmp/an laid into places made of engraved leaves, bark, wood and soil (mats.py), strokes for stems, water, rooms and snow.
Which animal lies where comes from draw/ink/compose.py; only the look is new. 1040 px a page, y down."""
import sys,os,json
sys.path[:0]=['/tmp/burin','/tmp/ink']
from solid import *
import compose as Q, sprites as P
N=1040; HERE='/tmp/an/'; _m={}
def pic(n):
    if n not in _m: a=cv2.cvtColor(cv2.imread((HERE if n[0]!='/' else '')+n+'.png',-1),cv2.COLOR_BGRA2RGBA).astype(np.float32); a[...,3]/=255; a[...,:3]*=a[...,3:]; _m[n]=a
    return _m[n]
blank=lambda: np.zeros((N,N,4),np.float32)             # colours already multiplied by their cover
def over(b,t): return t+b*(1-t[...,3:])
def flat(rgb,m): return np.dstack([rgb*m[...,None],m]).astype(np.float32)
def warp(a,x,y,k,t=0,flip=False,at=None):
    """a's middle (or the point `at`) at x,y (shares of the page), k times its size, t degrees anticlockwise."""
    if flip: a=a[:,::-1]
    h,w=a.shape[:2]; cx,cy=at or(w/2,h/2); 
    if k<.62: s=1/k*.36; a=cv2.GaussianBlur(a,(0,0),s)
    A=cv2.getRotationMatrix2D((cx,cy),t,k); A[:,2]+=[x*N-cx,y*N-cy]; return np.maximum(cv2.warpAffine(np.ascontiguousarray(a),A,(N,N),flags=cv2.INTER_CUBIC if k>.62 else cv2.INTER_LINEAR),0).clip(0,255)
def shade(b,t,k=.42,d=7,s=9):
    """The shadow t throws on what lies under it, and nowhere else."""
    k,d,s=k*.75,d*.45,s*.32       # a tight dark edge where things touch, no soft halo
    q=G(cv2.warpAffine(t[...,3],np.float32([[1,0,d*.7],[0,1,d]]),(N,N)),s)*k; b=b.copy(); b[...,:3]*=(1-q*np.array([1,.96,.88])[None,None].T.reshape(1,1,3)[0,0]*1.) if 0 else (1-q)[...,None]; return b
def noise(seed,s): r=np.random.RandomState(seed).randn(N//4+1,N//4+1).astype(np.float32); g=G(r,s/4); return cv2.resize(g/g.std(),(N,N),interpolation=cv2.INTER_CUBIC)
YY,XX=np.mgrid[0:N,0:N].astype(np.float32)
def curve(p,n=60):
    from scipy.interpolate import CubicSpline as CS
    p=np.array(p,float)*N; d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; s=np.linspace(0,d[-1],n); return CS(d,p,bc_type='natural')(s) if len(p)>2 else np.stack([np.interp(s,d,p[:,i]) for i in(0,1)],1)
def ribbon(p,w0,w1,col,seed=1,dark=.35,rough=0.,sep=3.4,bark=False):
    """A stem or twig: strokes along it, thicker away from the light."""
    c=curve(p); n=len(c); w=np.linspace(w0,w1,n)*N/2*(1+rough*nd.gaussian_filter1d(np.random.RandomState(seed).randn(n),2.2)); d=np.gradient(c,axis=0); L=np.hypot(*d.T); nx,ny=-d[:,1]/L,d[:,0]/L; o=blank()
    if ny.mean()<0 if abs(ny.mean())>.3 else nx.mean()<0: nx,ny=-nx,-ny          # side 1 is the one away from the light
    a=np.stack([c[:,0]+nx*w,c[:,1]+ny*w],1); b=np.stack([c[:,0]-nx*w,c[:,1]-ny*w],1); m=np.zeros((N*2,N*2),np.uint8); cv2.fillPoly(m,[(np.concatenate([a,b[::-1]])*2*16).astype(np.int32)],255,cv2.LINE_AA,4); m=cv2.resize(m,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    S=[]; W=np.zeros((N,N),np.float32); r=np.random.RandomState(seed); k=int(max(w)*2/(sep if max(w)>12 else sep*1.35))+1; im=np.zeros((N,N),np.float32)
    for j in range(k+1):
        u=-1+2*j/k; T=np.clip(dark*(.15+.75*ss(-.1,1.,u))+(.10 if bark else 0),0,1); i=0
        while i<n-3:
            l=r.randint(8,26) if bark else r.randint(14,44); e=min(n,i+l); q=np.stack([c[i:e,0]+nx[i:e]*w[i:e]*u*.93,c[i:e,1]+ny[i:e]*w[i:e]*u*.93],1).astype(np.float32); q[1:-1]+=r.randn(len(q)-2,2)*(.5 if bark else .15); S.append((q,T)); i=e+r.randint(0,3)
    for lv in(.15,.3,.45,.6,.8,1.):
        sel=[q for q,T in S if lv-.17<T<=lv]
        if sel: im=np.maximum(im,lay((N,N),sel,np.full((N,N),sep*(.12+.75*lv),np.float32),seed,8))
    g=G(m,max(2,w.max()*.5)); gx=cv2.Scharr(g,cv2.CV_32F,1,0); gy=cv2.Scharr(g,cv2.CV_32F,0,1); f=(gx*.6+gy*.8); f/=np.percentile(np.abs(f[m>.5]),95)+1e-6; f=f.clip(-1,1)
    base=np.array(col,np.float32)*(1+.20*f[...,None])+(noise(seed,14)*(16 if bark else 6))[...,None]; ink=1-(1-im*.9)*(1-contour(m>.5,(-.6,-.8),.8,2.4,seed=seed)*.95); return flat((base*(1-ink[...,None])+INK*ink[...,None]).clip(0,255),m)
def shape(pts,seed=0,rough=5,closed=True):
    p=np.array(pts,float)*N; q=[]
    for a,b in zip(p,np.roll(p,-1,0)): k=max(2,int(np.hypot(*(b-a))/16)); s=np.linspace(0,1,k,endpoint=False)[:,None]; q.append(a+(b-a)*s)
    q=np.concatenate(q); r=np.random.RandomState(seed); e=nd.gaussian_filter1d(r.randn(len(q),2),1.5,axis=0,mode='wrap'); q=nd.gaussian_filter1d(q,2.2,axis=0,mode='wrap')+e*rough; m=np.zeros((N*2,N*2),np.uint8); cv2.fillPoly(m,[(q*32).astype(np.int32)],255,cv2.LINE_AA,4); return cv2.resize(m,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def stuff(n,m,seed=0,veil=.22,vc=(250,243,228),edge=(.8,3.),dim=None):
    """A piece of bark, wood or soil in the shape m, a little paler than any animal."""
    a=pic(n)[...,:3]; r=np.random.RandomState(seed*7+3); H,W=a.shape[:2]; y,x=r.randint(0,H-N),r.randint(0,W-N); a=a[y:y+N,x:x+N]; a=a[:,::-1] if seed%2 else a; a=a*(1-veil)+np.array(vc,np.float32)*veil
    if dim is not None: a=a*(1-dim)[...,None]+np.array([44,32,26],np.float32)*dim[...,None]
    e=contour(m>.5,(-.6,-.8),*edge,seed=seed)[...,None]; return flat(a*(1-e*.95)+INK*e*.95,m)
def room(r,seed=0,floor=(233,208,166)):
    """A dug room: a pale worn floor, the roof's shadow hatched along the vault, a lip of earth."""
    x,y,a,b=(r['x']+.55)/1.1,(.55-r['y'])/1.1,r['a']/1.1,r['b']/1.1; t=np.linspace(0,2*np.pi,40,endpoint=False); w=nd.gaussian_filter1d(np.random.RandomState(seed).randn(40),1.6,mode='wrap')*.05; m=shape([(x+a*np.cos(k)*(1+q),y+b*np.sin(k)*(1+q)) for k,q in zip(t,w)],seed,1.5)
    if r.get('tunnel'):
        c=curve([((u+.55)/1.1,(.55-v)/1.1) for u,v in r['tunnel']]); z=np.zeros((N,N),np.uint8); cv2.polylines(z,[(c*16).astype(np.int32)],False,255,int(.055*N),cv2.LINE_AA,4); m=np.maximum(m,G(z.astype(np.float32)/255,1.2))
    M=m>.5; g=G(m,.10*N*max(b,.12)*3); v=np.clip((YY-(y-b)*N)/(2*b*N),0,1); near=1-ss(0,.42*min(a,b)*N,nd.distance_transform_edt(M).astype(np.float32)); T=np.clip(.75*(1-ss(0,.55,v))*(.35+.65*near)+.24*near*ss(.35,-.75,(XX/N-x)/a)-.03,0,1)*M
    d=np.arctan2(cv2.Scharr(g,cv2.CV_32F,0,1),cv2.Scharr(g,cv2.CV_32F,1,0))+np.pi/2; L=lay((N,N),strokes(d,T,4.4,M,.10,seed+5,20,.02),4.4*(.05+.62*T**1.2),seed,12); L2=lay((N,N),strokes(d+.85,ss(.45,.9,T),4.2,M,.12,seed+6,14),4.2*.4*ss(.45,.9,T),seed+1,10); e=contour(M,(.6,.8),1.2,4.6,seed=seed)
    ink=(1-(1-L*.85)*(1-L2*.75)*(1-e*.95))[...,None]; c=np.array(floor,np.float32)*(1-.42*T[...,None]*np.array([.8,1,1.15],np.float32)); return flat(c*(1-ink)+INK*ink,m)
def snow(pts,h=.045,seed=0):
    """A cap of snow along a line of points (y down), white with a few blue strokes under its swell."""
    n=len(pts); r=np.random.RandomState(seed); top=[(x,y-h*np.sin(np.pi*(k+.35)/(n-.3))**.5*r.uniform(.85,1.12)) for k,(x,y) in enumerate(pts)]; low=[(x,y+(.012 if k%2 else .002)*(1 if 0<k<n-1 else 0)) for k,(x,y) in enumerate(pts)]; m=shape(top+low[::-1],seed,1.2); M=m>.5; up=np.cumsum(M,0)/np.maximum(M.sum(0),1); T=ss(.45,1.,up)*(.55+.2*noise(seed+1,40))*M; L=lay((N,N),strokes(.05*noise(seed+2,60),T,5.,M,.16,seed,16,.02),5*(.05+.35*T),seed,14); c=np.array([253,253,252],np.float32)-(T[...,None]*np.array([46,30,10],np.float32)); e=contour(M,(-.6,-.8),.5,1.7,seed=seed); k=(1-(1-L*.55)*(1-e*.75))[...,None]; return flat(c*(1-k)+np.array([64,78,104],np.float32)*k,m)
def fit(n,x,y,s,t=0,flip=False):
    a=pic(n); al=a[...,3]>.3; ys,xs=np.nonzero(al.any(1))[0],np.nonzero(al.any(0))[0]; a=a[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]
    if n=='45': a=a.copy(); h,w=a.shape[:2]; a[int(.55*h):,:int(.36*w)]=0; a[int(.60*h):int(.76*h),:int(.44*w)]=0
    return warp(a,x,y,s*N/max(a.shape[:2]),t,flip)
def glass(n,s=1.):
    a=warp(pic(n),.5,.5,.985*N/max(pic(n).shape[:2])); d=np.hypot(XX-N/2+.5,YY-N/2+.5); l=a[...,:3]@np.array([.3,.59,.11],np.float32); a[...,:3]+=((1-ss(20,120,G(l,14)))*34)[...,None]*np.array([.95,1,.8],np.float32); a=a.clip(0,255); m=np.clip(.488*N-d+.5,0,1); a=a*m[...,None]; q=np.maximum(np.clip(2.6-np.abs(d-.488*N),0,1),.7*np.clip(1.1-np.abs(d-.498*N),0,1)); return over(a,flat(np.broadcast_to(INK,(N,N,3)),q))
def leaf(x,y,s,t,kind='cherry',flip=False):
    a=pic('m-'+kind); L=1000 if kind!='dill' else 900; return warp(a,x,y,s*N/L,t,flip,at=(L*.58,a.shape[0]/2))
DRY='abcdef'; MIX=dict(a=.6,b=.35,c=.45,d=.7,e=.9,f=.7)
def litter(seed,cold,n=30,spread=1.):
    r=np.random.RandomState(seed+3); b=blank()
    if cold:
        t=np.linspace(0,2*np.pi,26,endpoint=False); m=shape([(.5+.485*np.cos(k)*(1+.04*np.sin(3*k+seed)),.53+.42*np.sin(k)*(1+.05*np.cos(2*k+seed))) for k in t],seed,2); M=m>.5; T=(1-ss(0,60,nd.distance_transform_edt(M).astype(np.float32)))*ss(.35,.9,YY/N)*.8+.12*(noise(seed,50)>.7); L=lay((N,N),strokes(.04*noise(seed+2,80),T*M,5.5,M,.12,seed,16,.02),5.5*(.05+.35*T),seed,14); e=contour(M,(-.6,-.8),.5,1.8,seed=seed); k=(1-(1-L*.5)*(1-e*.75))[...,None]; b=flat((np.array([252,252,251],np.float32)-T[...,None]*np.array([40,26,8],np.float32))*(1-k)+np.array([64,78,104],np.float32)*k,m)
    for j in range(n):
        a=j*2.4+r.rand()*.6; q=.335*np.sqrt((n-j)/n)*spread+.015; k=DRY[(j*5+r.randint(3))%6]; l=pic('m-dry'+k); g_=l[...,:3]@np.array([.3,.59,.11],np.float32); l=np.dstack([l[...,:3]*(1-MIX[k])+g_[...,None]*np.array([1.17,.98,.76],np.float32)*MIX[k],l[...,3]]).clip(0,255); z=r.uniform(.31,.41)*N/430*(.86 if k in'df' else 1); w=warp(l,.5+q*np.cos(a)*1.10,.53+q*np.sin(a)*.86,z,r.uniform(0,360),r.rand()<.5); f=np.float32(.90+.10*j/n)*r.uniform(.9,1.05); w[...,:3]=np.minimum(w[...,:3]*f+w[...,3:]*np.array([246,232,208],np.float32)*.20,w[...,3:]*255); b=over(shade(b,w,.62,8,8),w)
    return b
def grass(seed,cold,y0=.17):
    r=np.random.RandomState(seed+5); b=blank(); c=(186,152,92) if cold else (118,158,70)
    q=[];col=np.zeros((N,N,3),np.float32)
    im=np.zeros((N*2,N*2,4),np.uint8)
    for _ in range(16 if cold else 60):
        x=r.uniform(.06,.94); h=r.uniform(.05,.12) if cold else r.uniform(.05,.125); t=r.uniform(-.045,.045); s=np.linspace(0,1,12); cx=x+t*s**1.7; cy=y0+.012-h*s; w=(.0042 if not cold else .0034)*(1-s)**.7; P_=np.concatenate([np.stack([cx-w,cy],1),np.stack([cx+w,cy],1)[::-1]])*N*2; k=np.array(c)*r.uniform(.8,1.12); cv2.fillPoly(im,[(P_*16).astype(np.int32)],(*[float(min(v,255)) for v in k],255),cv2.LINE_AA,4); cv2.polylines(im,[(P_[12:]*16).astype(np.int32)],False,(34,28,26,255),2,cv2.LINE_AA,4)
    a=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32); a[...,3]/=255; a[...,:3]*=1.; return a
def soil(q,seed):
    cold=q['cold']; m=shape([(.04,.17),(.2,.162),(.4,.172),(.6,.163),(.8,.172),(.96,.165),(.965,.45),(.91,.80),(.75,.93),(.5,.96),(.26,.945),(.10,.82),(.035,.48)],seed,2.); top=ss(.30,.17,YY/N+.012*noise(seed,60)); edge=1-ss(0,90,nd.distance_transform_edt(m>.5).astype(np.float32)); b=grass(seed,cold); b=over(b,stuff(f'm-soil{0}',m,seed,.30,dim=np.clip(.48*top+.22*edge*(YY>N*.4),0,.8)))
    r=np.random.RandomState(seed+9); R_=q.get('rooms',[])
    for k in range(9):
        x,y,s=r.uniform(.08,.92),r.uniform(.32,.90),r.uniform(.016,.034)
        if m[int(y*N),int(x*N)]<1 or any(abs(x-(o['x']+.55)/1.1)<o['a']/1.1+.05 and abs(y-(.55-o['y'])/1.1)<o['b']/1.1+.05 for o in R_): continue
        t=np.linspace(0,2*np.pi,14,endpoint=False); z=shape([(x+s*1.3*np.cos(u)*(1+.12*np.sin(2*u+k)),y+s*np.sin(u)) for u in t],k,.6); M=z>.5; f=np.clip(((XX-x*N)*.5+(YY-y*N)*.86)/(s*N),-1,1); T=ss(-.3,1,f)*M; L=lay((N,N),strokes(np.arctan2(YY-y*N+.1,XX-x*N)+np.pi/2,T,4.,M,.12,k,8),4*(.1+.6*T),k,8); e=contour(M,(-.6,-.8),1,2.8,seed=k); i=(1-(1-L*.8)*(1-e))[...,None]; c=np.array([196,188,176],np.float32)*(1.06-.22*f[...,None]); st=flat((c*(1-i)+INK*i).clip(0,255),z); b=over(shade(b,st,.5,5,5),st)
    for k in range(4 if not '+root' in q['p'] else 2): x=r.uniform(.1,.9); s=r.uniform(-.06,.06); b=over(b,ribbon([(x,.17),(x+s,.24),(x+s*1.7,.24+r.uniform(.06,.14))],.007,.002,(188,150,108),k,.5))
    if '+root' in q['p']: 
        for p,w in (([(.62,.15),(.60,.36),(.70,.60),(.665,.93)],.05),([(.61,.36),(.42,.41),(.20,.36)],.024)): t=ribbon(p,w,w*.4,(206,166,116),seed,.45,.10,bark=True); b=over(shade(b,t,.5),t)
    for o in R_: b=over(b,room(o,seed))
    if cold: b=over(b,snow([(x,.172) for x in np.linspace(.03,.97,9)],.062,seed))
    return b
def bark(q,seed):
    m=shape([(.13,.09),(.4,.08),(.64,.088),(.875,.085),(.885,.35),(.865,.62),(.885,.93),(.6,.955),(.36,.94),(.12,.955),(.115,.62),(.135,.35)],seed,3.5); f=np.abs(XX/N-.46)/.4; b=stuff('m-bark',m,seed,.30 if q.get('rooms') else .44,dim=np.clip(.42*ss(.45,1.05,f)+.12*(XX>N*.6),0,.7)*.8)
    if q.get('rooms'): b=over(b,room(q['rooms'][0],seed,(222,188,138)))
    if q['cold']: b=over(b,snow([(x,.095) for x in np.linspace(.115,.895,7)],.055,seed))
    return b
def wood(q,seed):
    m=shape([(.025,.2),(.3,.187),(.7,.196),(.975,.187),(.985,.5),(.965,.845),(.7,.86),(.3,.85),(.02,.86),(.012,.5)],seed,2.5); _m.setdefault('m-woodh',np.rot90(pic('m-wood')).copy()); b=stuff('m-rind',m,seed,.2); i=shape([(.045,.268),(.3,.256),(.7,.27),(.955,.262),(.965,.5),(.945,.782),(.7,.775),(.35,.786),(.045,.775),(.036,.5)],seed+1,2.); e=1-ss(0,34,nd.distance_transform_edt(i>.5).astype(np.float32)); b=over(b,stuff('m-woodh',i,seed,.34,(255,240,205),dim=.4*e))
    for o in q.get('rooms',[]): b=over(b,room(o,seed,(240,216,170)))
    if q['cold']: b=over(b,snow([(x,.197) for x in np.linspace(.01,.985,9)],.058,seed))
    return b
def pond(q,seed):
    m=shape([(.045,.17),(.5,.165),(.955,.17),(.97,.5),(.925,.82),(.72,.94),(.42,.955),(.13,.87),(.03,.5)],seed,1.5); M=m>.5; v=np.clip((YY/N-.17)/.7,0,1); c=np.array([206,224,222],np.float32)*(1-v[...,None])+np.array([128,164,166],np.float32)*v[...,None]; n=noise(seed,40)*0+cv2.resize(noise(seed,60)[::6],(N,N)); T=np.clip(.10+.20*v+.20*ss(.3,1.4,n)+.25*(1-ss(0,40,nd.distance_transform_edt(M).astype(np.float32))),0,1)*M; L=lay((N,N),strokes(np.zeros((N,N),np.float32),T,6.,M,.13,seed,22,.004),6*(.04+.4*T),seed,18); e=contour(M,(-.6,-.8),.8,3.,seed=seed); k=(1-(1-L*.6)*(1-e))[...,None]; b=flat(c*(1-k)+np.array([36,52,60],np.float32)*k,m)
    mud=shape([(.0,.785),(.2,.765),(.45,.79),(.7,.77),(1.,.785),(1.,1.),(.0,1.)],seed,2)*m; b=over(b,stuff('m-soil0',mud,seed,.18,(190,196,186),dim=.25+0*m)); r=np.random.RandomState(seed+2)
    for X in(.115,.175,.85,.905):
        t=r.uniform(-.02,.02); h=r.uniform(.26,.42); P_=[(X+t*np.sin(5*s),.80-h*s) for s in np.linspace(0,1,7)]; b=over(b,ribbon(P_,.007,.003,(104,140,84),int(X*99),.4)); C=curve(P_,22)/N
        im=np.zeros((N*2,N*2),np.uint8)
        for j,(x,y) in enumerate(C[1:]):
            for s in(-1,-.55,.55,1): l=.032*(1-j/34)*r.uniform(.8,1.1); g=np.array([(x,y),(x+s*l*.6,y-.008),(x+s*l,y-.022)])*N*2; cv2.polylines(im,[(g*16).astype(np.int32)],False,255,3,cv2.LINE_AA,4)
        b=over(b,flat(np.broadcast_to(np.array([70,104,62],np.float32),(N,N,3)),cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255))
    if q['cold']:
        i=shape([(.03,.135),(.35,.13),(.68,.138),(.97,.13),(.968,.196),(.7,.205),(.42,.196),(.035,.205)],seed,1.); T=.3*ss(.145,.20,YY/N)*(i>.5); L=lay((N,N),strokes(np.full((N,N),.9,np.float32)+.2*noise(seed,50),T+.08,7.,i>.5,.05,seed,10,.05),7*(.05+.3*T),seed,10); e=contour(i>.5,(-.6,-.8),.8,2.4,seed=seed); k=(1-(1-L*.6)*(1-e*.9))[...,None]; b=over(b,flat((np.array([226,238,243],np.float32))*(1-k)+np.array([58,84,104],np.float32)*k,i)); b=over(b,snow([(x,.138) for x in(.05,.15,.27,.38)],.036,seed))
    return b
ST=((168,190,104),(206,166,108),(146,112,86))
def back(q):
    p=q['p'].strip('*').replace('0',''); k=p.split('+')[0]; s=q.get('seed',0); b=blank(); cold=q.get('cold',0)
    if k in('stem','reed'): x=(q['at']+.55)/1.1; b=ribbon([(x+.009,1.02),(x-.005,.6),(x,.27),(x-.018,-.01)],.036,.026,ST[1] if '*' in q['p'] else ST[0],s,.5 if '*' in q['p'] else .42,.03); b=over(b,snow([(x-.05,.022),(x-.02,.018),(x+.012,.022)],.02,s)) if 0 else b
    if k=='twig': b=ribbon([(.0,.665),(.3,.62),(.65,.61),(1.,.52)],.044,.026,ST[2],s,.55,.10,bark=True); b=over(b,snow([(.05,.638),(.2,.612),(.4,.598),(.6,.594)],.028,s)) if '*' in q['p'] or cold else b
    if k in('hang','cherry'): 
        l=leaf(.19,.24,.44,-122); b=over(b,l); b=over(b,ribbon([(.0,.127),(.3,.10),(.6,.113),(1.,.07)],.036,.022,ST[2],s,.55,.09,bark=True))
    if k=='soil': b=soil(q,s)
    if k=='bark': b=bark(q,s)
    if k=='wood': b=wood(q,s)
    if k=='litter': b=litter(s,cold)
    if k=='pond': b=pond(q,s)
    if k=='room':
        for o in q['rooms']: b=over(b,room(o,s,dict(wood=(240,216,170),bark=(222,188,138)).get(q['kind'],(233,208,166))))
    for l in q.get('blades',[]): z=leaf((l['x']+.55)/1.1,(.55-l['y'])/1.1,l['s']*.95/1.1*1.12,np.rad2deg(l['t']),'milk' if l.get('kind')=='milkweed' else 'cherry'); b=over(shade(b,z,.4),z)
    if q.get('sprig'): b=over(over(b,leaf(.62,.36,.80,34,'dill',True)),leaf(.42,.56,.95,8,'dill'))
    if q.get('eggs')==1 or q.get('pod'):
        o=q['rooms'][0]; X,Y=(o['x']+.55)/1.1,(.55-o['y'])/1.1; L_=[(X+np.cos(k*2.4)*.19*np.sqrt(k/11)*1.1,Y+np.sin(k*2.4)*.19*np.sqrt(k/11)*.75+.015,.041,.036,0) for k in range(12)] if q.get('eggs') else [(X+((j-1)*.07+(a%2)*.02-.01)/1.1,Y-(.17-a*.062)/1.1,.021,.045,-.45) for a in range(7) for j in range(3)]
        for x,y,a,c,t in L_: b=ball(b,x,y,a,c,t,(250,240,214) if q.get('eggs') else (226,188,122))
    return b
def ball(b,x,y,a,c,t,col):
    u=((XX-x*N)*np.cos(t)+(YY-y*N)*np.sin(t))/(a*N); v=(-(XX-x*N)*np.sin(t)+(YY-y*N)*np.cos(t))/(c*N); d=np.hypot(u,v); m=np.clip((1-d)*min(a,c)*N+.5,0,1); M=m>.5; f=np.clip(((XX-x*N)*.6/(a*N)+(YY-y*N)*.8/(c*N)),-1,1); T=ss(-.1,1.,f)*M; s=int(x*999); x0,x1,y0,y1=[int(k) for k in(max(0,(x-.07)*N),min(N,(x+.07)*N),max(0,(y-.07)*N),min(N,(y+.07)*N))]; B=np.s_[y0:y1,x0:x1]; L=np.zeros((N,N),np.float32); L[B]=lay(M[B].shape,strokes((np.arctan2(v*a+1e-4,u*c)+np.pi/2+t)[B],T[B],3.6,M[B],.1,s,8),3.6*(.08+.6*T[B]),s,8); e=np.zeros((N,N),np.float32); e[B]=contour(M[B],(-.6,-.8),1.,2.8,seed=s); k=(1-(1-L*.75)*(1-e))[...,None]; c_=np.array(col,np.float32)*(1.05-.20*f[...,None]); g=flat((c_*(1-k)+INK*k).clip(0,255),m); return over(shade(b,g,.4,5,5),g)
def own(*a,**k): i,_=P.own(*a,**k); i=i.astype(np.float32); return np.dstack([i[...,:3]*(i[...,3:]/255),i[...,3]/255])
def anim(e):
    k,x,y,s,t,o=e
    if k=='own39': return own(39,x,y,s,t)
    if isinstance(k,int) and k in Q.ADULT: return own(k,x,y,s,t,fold=Q.FOLD.get(k))
    if k=='ce-young1': k='ce-young1b'
    return fit(str(k),x,y,s,t,o.get('flip',False))
GLASS={'0-egg':'mo-egg','6-egg':'bs-egg','4-egg':'ts-egg','36-egg':'vi-egg','13-egg':'cw-egg','201-egg':'ce-egg','60-egg':'lu-egg','16-egg':'is-egg','3-egg':0,'9-egg':'wt-egg','173-egg':'ci-egg','1-egg':'bb-egg','1-young1':'bb-young1','1-pupa':'bb-pupa','1-nest':'bb-nest','104-winter':'104','616-winter':'616','2-winter':'2','3-winter':'3','59-winter':'59','86-winter':'86','189-winter':'189','6-young1':'bs-young1','0-young1':'mo-young1'}
ONLY={'0-pupa':('mo-pupa2',.5,.5,1.),'201-cocoon':('ce-new',.5,.5,1.)}
# nobody's legs or wings lie over solid wood: a wider room, or a smaller sleeper
ROOMY={'84-winter':(dict(a=.50,b=.25),1,[(84,.24,.47,.23,20,{}),(84,.40,.57,.21,-60,{}),(84,.54,.43,.22,95,{}),(84,.70,.54,.28,176,{}),(84,.80,.47,.21,-30,{})]),'8-winter':(dict(a=.51,b=.23),.84,None),'82-winter':(dict(a=.34,b=.33),.90,None),'191-winter':(dict(a=.42,b=.31),.9,None),**{f'{i}-winter':({},.80,None) for i in(1,5,19,183,92,521,42,307)},'111-winter':(dict(a=.29,b=.33),.94,None),'350-winter':(dict(),.9,None),'53-winter':(dict(),.88,None),'767-winter':(dict(),.88,None),'283-winter':(dict(),.92,None),'72-winter':(dict(),.88,None),'73-winter':(dict(),.9,None),'27-winter':(dict(),.92,None)}
def make(key,how):
    if key in GLASS and GLASS[key]: return glass(GLASS[key])
    if key=='0-pupa': return warp(pic('/tmp/burin/pupa-ink'),.5,.5,.99*N/max(pic('/tmp/burin/pupa-ink').shape[:2]))
    if key in('201-cocoon','201-winter'): return warp(pic('/tmp/burin/coc-ink'),.5,.5,.99*N/max(pic('/tmp/burin/coc-ink').shape[:2]))
    if key=='164-egg':                                      # no open photo of firefly eggs: drawn from the descriptions, a loose clump of pale eggs in damp soil
        b=soil(dict(p='soil0',cold=0,rooms=[dict(x=0,y=-.08,a=.22,b=.15)]),64); 
        for k in range(17): q=np.sqrt(k/17); b=ball(b,.5+.125*q*np.cos(k*2.4)*1.1,.585+.095*q*np.sin(k*2.4),.0225,.0215,0,(250,238,200))
        return b
    if key=='1-colony':
        b=glass('bb-nest')
        for x,y,s,t in((.42,.36,.27,30),(.66,.34,.25,-70),(.33,.62,.26,120),(.62,.68,.27,200),(.80,.55,.24,-20),(.50,.52,.24,75),(.22,.42,.22,-40)): w=own(1,x,y,s,t,fold=62); b=over(shade(b,w,.6,6,6),w)
        return b
    if key=='3-egg': return fit('al-egg',.5,.5,.98,-38)
    q,a=how(key)
    if key in ROOMY and q.get('rooms'): h,n,a_=ROOMY[key]; q=dict(q,rooms=[dict(q['rooms'][0],**h)]); a=a_ or [(e[0],e[1],e[2],e[3]*n,*e[4:]) for e in a]
    b=back(q)
    for e in a:
        if e[0]=='EMERGE':
            _,j,sk=e; p=q['p']; low=p in('stem','reed','bark0'); sx,sy,s=(.56,.3,.42) if low else (.62,.27,.4)
            if p=='twig': sx,sy,s=.62,.5,.5
            if p=='cherry': sx,sy,s=.62,.3,.36
            if sk: w=fit(sk,sx,sy,s,60 if p=='twig' else 0); w[...,:3]=w[...,:3]*.5+w[...,3:]*np.array([240,232,214],np.float32)*.5; b=over(b,w)
            z={'cherry':.5}.get(p,.84 if j!=60 else .66); w=own(j,.46 if p!='twig' else .5,.66 if p not in('cherry','twig') else .56,z,0) if len(P.DR[str(j)][1])>1 else own(j,.46,.56,.5,0)
        elif TURN.get(e[0]) and q['p'].strip('*0') in('stem','reed',''):
            f,t=TURN[e[0]]; k_,x,y,s_,t0,o_=e; b=tie(b,fit(str(k_),x,y,s_,(-t0 if f else t0)+t,bool(f)),None if q['p'].strip('*0') else x+.06); continue
        else: w=anim(e)
        if q['p'].strip('*0') not in('stem','reed','hang','cherry','twig',''): w=lift(w,b)
        b=over(shade(b,w,.55,8,8),w)
    return b
TURN={'bs-pupa':(1,13),'bs-pupabrown':(1,14),31:(1,14),88:(1,14),109:(0,0),65:(0,8),'cw-pupa2':(0,0),'cw-pupa':(0,0),'bs-young2':None}
def tie(b,w,sx=None):
    """Swallowtails and whites hang by the tail, held off the stem by one loop of silk. Slides the animal until its tail meets the stem, then ties the loop."""
    m=w[...,3]>.5; ys,xs=np.nonzero(m); lo,hi=ys.max(),ys.min(); h=lo-hi; tx=np.median(xs[ys>lo-.03*h]); ty=int(lo-.012*h)
    def stem(y):
        if sx is not None: return sx*N
        r=np.nonzero(b[int(np.clip(y,0,N-1)),:,3]>.5)[0]; return r.mean() if len(r) else .6*N
    d=stem(ty)-7-tx; w=cv2.warpAffine(w,np.float32([[1,0,d],[0,1,0]]),(N,N),flags=cv2.INTER_LINEAR); m=w[...,3]>.5; o=over(shade(b,w,.5),w)
    y=int(hi+.40*h); r=np.nonzero(m[y])[0]; L=r.min(); s=stem(y-.03*h); t=np.linspace(0,1,40); x_=L+(s-L)*t; y_=y+.030*h*np.sin(np.pi*t)*1.-.035*h*t; q=np.stack([x_,y_],1); im=np.zeros((N*2,N*2),np.uint8); cv2.polylines(im,[(q*32).astype(np.int32)],False,255,11,cv2.LINE_AA,4); e=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255; im[:]=0; cv2.polylines(im,[(q*32).astype(np.int32)],False,255,5,cv2.LINE_AA,4); c=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    pad=np.zeros((N,N),np.uint8); cv2.ellipse(pad,(int(stem(ty))-5,ty+2),(11,8),0,0,360,255,-1,cv2.LINE_AA); p=pad.astype(np.float32)/255*(1-w[...,3])
    o=over(o,flat(np.broadcast_to(np.array([236,228,208],np.float32),(N,N,3)),p*.9)); o=over(o,flat(np.broadcast_to(INK,(N,N,3)),e*.9)); return over(o,flat(np.broadcast_to(np.array([250,246,234],np.float32),(N,N,3)),c))
def lift(w,b):
    """An animal nearly the colour of what it lies on gets a hair of light round it."""
    m=w[...,3]; return w
def save(key,b,out,Z):
    s=cv2.resize(b,(Z,Z),interpolation=cv2.INTER_AREA); a=s[...,3]; ys=np.nonzero((a>.03).any(1))[0]; xs=np.nonzero((a>.03).any(0))[0]; x0,x1,y0,y1=max(0,xs[0]-1),min(Z,xs[-1]+2),max(0,ys[0]-1),min(Z,ys[-1]+2); s=s[y0:y1,x0:x1]; h,w=s.shape[:2]; A=s[...,3:]; c=s[...,:3]/np.maximum(A,1/255); l=c@np.array([.3,.59,.11],np.float32); lo=G(l*A[...,0],Z/90)/np.maximum(G(A[...,0],Z/90),.05); pen=np.clip((lo-l)/70+(125-l)/210,0,1)*A[...,0]*255
    im=np.zeros((2*h,w,4),np.float32); im[:h]=np.dstack([c,A*255]); im[h:,:,:3]=pen[...,None]; im[h:,:,3]=255; from PIL import Image; Image.fromarray(im.clip(0,255).round().astype(np.uint8)).save(f'{out}/{key}.webp',quality=64,method=5,alpha_quality=80); u=1.1/Z; json.dump([int(h),[round(x0*u-.55,4),round(.55-y1*u,4),round(w*u,4),round(h*u,4)]],open(f'{out}/{key}.json','w'))
def job(a):
    k,out,beds,Z=a; cv2.setNumThreads(1); o=k.replace('-winter','-bed') if beds else k
    try: save(o,make(k,Q.bed if beds else Q.place),out,Z); print(k,flush=True)
    except Exception: import traceback; print('ERR',k,traceback.format_exc()[-700:],flush=True)
if __name__=='__main__':
    from multiprocessing import Pool
    out=sys.argv[1]; beds='beds' in sys.argv; keys=[k for k in sys.argv[2:] if k!='beds']; os.makedirs(out,exist_ok=True); ALL=[k for k in Q.S if k not in{'0-young2','6-young2','16-young2'} and (not beds or k.endswith('-winter'))]
    with Pool(4) as p: p.map(job,[(k,out,beds,920 if not beds else 600) for k in (keys or ALL)],chunksize=1)
