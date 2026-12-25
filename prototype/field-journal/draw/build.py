import cv2,sys,os,json,numpy as np
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
import engrave as E, legs as L, leg as G
from norm import norm
from specs import S
PK={l.split()[0]:l.split()[1:] for l in open('picks.txt') if l.strip()}
hexc=lambda h: np.array(G.rgb(h),np.float32)
def big(m): l,n=nd.label(m); return l==1+np.argmax(nd.sum(m,l,range(1,n+1))) if n>1 else m
def frame(n,sp,T=820):
    """the photo, midline upright and centred. Returns colour, core, soft in a frame where y=1 is row py(1)"""
    p=PK[n]; z=norm(n,p[0],int(p[1]),[float(q) for q in p[2].split(',')] if len(p)>2 else None); c,core,soft=z['c'],z['core'],z['soft']; ys=np.nonzero(core>.5)[0]; y0,y1=ys.min(),ys.max(); u=(y1-y0)/2; cx=c.shape[1]/2
    g=lambda x,y: np.array([cx+x*u,y0+(1-y)*u]); (xa,ya),(xb,yb)=sp.get('ax',((0,1),(0,-1))); a,b=g(xa,ya),g(xb,yb); d=b-a; k=T/np.hypot(*d); th=np.arctan2(d[0],d[1])       # head to tail straight down
    R=k*np.array([[np.cos(th),-np.sin(th)],[np.sin(th),np.cos(th)]]); W=int(sp.get('span',2.6)*T/2)*2; top=int(sp.get('top',1.45)*T/2); H=int(T+top+sp.get('foot',1.1)*T/2); t=np.array([W/2,top])-R@a; A=np.c_[R,t]
    if 'stretch' in sp:
        y0,f=sp['stretch']; r=(1-y0)*T/2+top; Y=np.arange(H,dtype=np.float32); ms=[np.tile(np.arange(W,dtype=np.float32),(H,1)),np.tile(np.where(Y>r,r+(Y-r)/f,Y)[:,None].astype(np.float32),(1,W))]; near=E.ss(.2,.12,np.abs(np.arange(W)-W/2)/(T/2))[None]*(Y>r)[:,None]
        return tuple((lambda a: cv2.remap(a,*ms,cv2.INTER_LINEAR)*(near[...,None] if a.ndim==3 else near)+a*(1-(near[...,None] if a.ndim==3 else near)))(cv2.warpAffine(x,A,(W,H),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)) for x in (c,core,soft))+(T/2,top)
    w=lambda x,bm=cv2.BORDER_REPLICATE: cv2.warpAffine(x,A,(W,H),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=bm)
    return w(c).astype(np.float32),w(core,0),w(soft,0),T/2,top
def pencilise(limb): # a limb's pencil: its edge and hatching, from its ink
    g=E.lum(limb[...,:3]); a=limb[...,3]/255; dk=np.clip((120-g)/80,0,1); return np.dstack([np.full(limb.shape[:2]+(3,),68,np.float32)+[0,-3,2],255*a*(.28+.42*dk)])
def tint(c,M,sp,yy):
    l=E.lab(c); 
    if sp.get('to') or 'deep' in sp:
        to,ymax=sp.get('to'),9
        if 'deep' in sp: to,ymax=sp['deep']
        t=E.lab(hexc(to)[None,None])[0,0]; w=E.ss(22,46,l[...,0]) if sp.get('to') else np.ones(M.shape,np.float32); w=w*E.ss(ymax+.03,ymax-.03,yy); on=(w>.8)&M; m=np.median(l[on],0); w=w[...,None]
        if sp.get('to'): q=l.copy(); q[...,0]=l[...,0]+(t[0]-m[0])*.8; q[...,1:]=t[1:]+(l[...,1:]-m[1:])*.55
        else: q=l.copy(); q[...,0]=t[0]+(l[...,0]-m[0])*.7; q[...,1:]=t[1:]+(l[...,1:]-m[1:])*.3
        l=l*(1-w)+q*w
    for col,y1,y0,k in sp.get('zones',[]):      # living colours that fade in a drawer: hue from life, light and dark from the specimen
        t=E.lab(hexc(col)[None,None])[0,0]; w=(E.ss(y0-.03,y0+.03,yy)*E.ss(y1+.03,y1-.03,yy)*M*k)[...,None]; on=(w[...,0]>k*.6); 
        if not on.any(): continue
        m=np.percentile(l[on][:,0],65); q=np.dstack([np.clip(t[0]+(l[...,0]-m)*.95,4,97),np.broadcast_to(t[1:],l.shape[:2]+(2,))*np.clip(l[...,:1]/max(m,1),sp.get('even',.15),1.2)]); l=l*(1-w)+q.astype(np.float32)*w
    if 'ash' in sp: lo,hi=sp['ash']; q=np.hypot(l[...,1],l[...,2]); w=E.ss(hi,lo,q); l[...,1:]*=(1-.88*w)[...,None]; l[...,0]*=1-.28*w      # black fades to brown in a drawer: only the strong red stays
    ch=sp.get('vivid',1.12); l[...,1:]*=ch; g=sp.get('lift',1.); l[...,0]=100*(l[...,0]/100)**(1/g); return E.rgb(np.dstack([np.clip(l[...,0],0,100),l[...,1:]]))
MOTH=np.array([(1,.05),(.93,.12),(.84,.13),(.78,.12),(.7,.19),(.5,.25),(.3,.23),(.12,.165),(-.2,.155),(-.6,.12),(-.85,.08),(-1,.02)])
def grids(m,u,top): H,W=m.shape[:2]; return (1-(np.arange(H,dtype=np.float32)-top)/u)[:,None]*np.ones((1,W),np.float32),np.abs(np.arange(W,dtype=np.float32)-W/2+.5)[None]/u*np.ones((H,1),np.float32)
def fold(a,side): h=a.shape[1]//2; return np.concatenate([a[:,:h],a[:,:h][:,::-1]],1) if side=='L' else np.concatenate([a[:,h:][:,::-1],a[:,h:]],1)
def outline(p,yy,xx): p=np.array(sorted(map(tuple,p)),float); f=PchipInterpolator(p[:,0],p[:,1]); return xx<np.where((yy>=p[0,0])&(yy<=p[-1,0]),f(np.clip(yy,p[0,0],p[-1,0])),-1)
def smoothm(M,s=5): m=cv2.GaussianBlur(nd.binary_fill_holes(M).astype(np.float32),(0,0),s); return np.clip((m-.5)*3+.5,0,1)
def moth(n,sp):
    c,core,soft,u,top=frame(n,sp,sp.get('T',520)); yy,xx=grids(core,u,top); c=pins(c,sp,u,top); c,core,soft=[fold(a,sp['side']) for a in (c,core,soft)]; p=MOTH*[1,sp['fat']]; B=outline(p,yy,xx)
    s_=cv2.morphologyEx((soft>.5).astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(.09*u)|1,)*2))>0; h=c.shape[1]//2; run=np.argmin(np.c_[s_[:,h:],np.zeros(len(s_),bool)],1)/u; ry=yy[:,0]; own=(not sp.get('whole'))&((ry<-.12)&(run>.03)&(run<.40*sp['fat']))|((ry>.76)&(ry<1.08)&(run>.03)&(run<.2*sp['fat'])); run=np.where(own,run,0); low=(ry<-.12)&(ry>-1.05); real=(xx<run[:,None]); B=np.where(own[:,None],real,B&(yy<.99)); B[(ry<-1)&~own]=0; keep=~(own[:,None]&(xx<run[:,None]+.02))
    M=(soft>.5)&~outline(p*[1.,.75],yy,xx)&keep; M=cv2.morphologyEx(M.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8))>0; h=M.shape[1]//2; r=M.copy(); r[:,:h]=0; r=big(r)|((yy<.55)&(yy>.0)&(xx<.2)&(np.arange(M.shape[1])>=h)[None]); r=big(r); M=r|r[:,::-1]
    if 'trim' in sp:                                                         # no pins, scraps or stuck fringe: the wing's own even edge
        r=int(sp['trim']*u); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,)*2); q=np.pad(M,r).astype(np.uint8); q=cv2.morphologyEx(cv2.morphologyEx(q,cv2.MORPH_OPEN,k),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))[r:-r,r:-r]>0
        for y1,y0,x1 in sp.get('scrap',[]): q&=~((yy<y1)&(yy>y0)&(xx<x1))
        M=nd.binary_fill_holes(q)
    m=smoothm(M,2.2); c=tint(c,M|B,sp,yy)
    clean=nd.binary_erosion(M,iterations=3)&~nd.binary_dilation(B,iterations=2); idx=nd.distance_transform_edt(~clean,return_indices=True)[1]; cw=c[idx[0],idx[1]]; wing=E.draw(cw,m,per=6,flat=.35,gloss=0,relief=.30,line=.8)
    bm=smoothm(big(B),4); ib,pb=E.draw(c,bm,per=5.5,flat=.4,gloss=.05,line=.8); X=lambda q:(c.shape[1]/2+q[0]*u,top+(1-q[1])*u); hw=lambda y: float(np.interp(y,p[::-1,0],p[::-1,1])); lim=L.limbs(bm.shape,G.items(sp,hw,X)); ib=L.over(ib,lim); pb=L.over(pb,pencilise(lim)*np.dstack([np.ones(bm.shape)]*3+[1-bm]))
    tip=np.nonzero(M.any(0))[0].max()-c.shape[1]/2; k=dict(u=float(tip),cx=c.shape[1]/2,cy=top+u*(1-.42))      # hinge: mid thorax; unit: a wing's reach
    hf=lambda a: np.dstack([a[...,:3],a[...,3]*(np.arange(a.shape[1])>=h)[None]]); return dict(ink=ib,pen=pb,wing=(hf(wing[0]),hf(wing[1])),**k)
def clearwing(n,sp,frame_=None):
    """A see-through wing lifted off its plain background: veins and colour stay, the membrane becomes glass. Gives the right-hand wing(s), ink and pencil."""
    c,core,soft,u,top=frame_ or frame(n,sp,sp.get('T',520)); yy,xx=grids(core,u,top); H,W=core.shape; h=W//2; c=fold(c,sp['side']); s8=4; g=cv2.resize(c,(W//s8,H//s8),interpolation=cv2.INTER_AREA)
    bg=np.stack([cv2.GaussianBlur(nd.percentile_filter(g[...,i],sp.get('pct',88),size=int(sp.get('bgr',.5)*u/s8)),(0,0),6) for i in range(3)],-1); bg=cv2.resize(bg,(W,H)); poly=np.zeros((H,W),np.uint8)
    for P in sp['wings']: P=np.array(P,float); q=np.c_[W/2+P[:,0]*u,top+(1-P[:,1])*u]; cv2.fillPoly(poly,[np.round(q).astype(np.int32)],255)
    poly=cv2.GaussianBlur(poly.astype(np.float32)/255,(0,0),2); d=(bg-cv2.GaussianBlur(c,(0,0),.6)).max(-1)/np.maximum(bg.max(-1),40); a=np.clip((d-sp.get('floor',.06))*sp.get('gain',1.9),0,1)*poly
    col=np.clip((c-(1-a[...,None])*bg)/np.maximum(a[...,None],.18),0,255); 
    if 'wto' in sp: t=E.lab(hexc(sp['wto'])[None,None])[0,0]; l=E.lab(col); l[...,1:]=l[...,1:]*.3+t[1:]*.7; col=E.rgb(l)
    ink_=np.clip(col*sp.get('wl',.72),0,255); mem=cv2.morphologyEx((a>.25).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(sp.get('close',.12)*u)|1,)*2)); mem=nd.binary_fill_holes(mem)&(poly>.5)
    if sp.get('net',1): mem|=(fold(soft,sp['side'])>.5)&(poly>.5)
    if 'glassy' in sp:
        gm=np.zeros((H,W),np.uint8)
        for P in sp['glassy']:
            from scipy.interpolate import splprep,splev
            P=np.array(P+P[:1],float); tck,_=splprep(P.T,s=0,per=1); Q=np.array(splev(np.linspace(0,1,200),tck)).T; cv2.fillPoly(gm,[np.round(np.c_[W/2+Q[:,0]*u,top+(1-Q[:,1])*u]).astype(np.int32)],1)
        mem|=gm>0
    mem=cv2.GaussianBlur(cv2.morphologyEx(mem.astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7),np.uint8)).astype(np.float32),(0,0),2); mem=np.clip((mem-.5)*2+.5,0,1); e=nd.distance_transform_edt(mem>.5); rim=np.clip(1.9-e,0,1)*(mem>.5)
    tone=hexc(sp.get('glass','#dfe3e6')); sheen=.20+.10*np.sin((xx*2.2+yy*3.1)*3); base=np.dstack([np.broadcast_to(tone,c.shape),mem*sheen*255]); top_=np.dstack([ink_,np.maximum(a,0)*255*np.maximum(mem,.0)]); w=L.over(np.dstack([np.broadcast_to(E.INK,c.shape),rim*.85*255]),L.over(top_,base)); pa=np.maximum(np.clip(a*.62,0,.62),rim*.7)*np.maximum(mem,rim); pen=np.dstack([np.full(c.shape,68,np.float32)+[0,-3,2],pa*255]); right=(np.arange(W)>=h)[None]
    f=lambda q: np.dstack([q[...,:3],q[...,3]*right]); return (f(w),f(pen)),float(np.nonzero((mem>.5).any(0))[0].max()-W/2)
def pins(c,sp,u,top):
    for x,y,r,*dy in sp.get('pin',[]):
        if dy: Y,X=np.mgrid[0:c.shape[0],0:c.shape[1]]; w=E.ss(1,.75,np.hypot(X-c.shape[1]/2-x*u,Y-top-(1-y)*u)/(r*u))[...,None]; c=c*(1-w)+np.roll(c,int(dy[0]*u),0)*w; continue
        q=np.zeros(c.shape[:2],np.uint8); cv2.circle(q,(int(c.shape[1]/2+x*u),int(top+(1-y)*u)),int(r*u),255,-1); c=cv2.inpaint(c.clip(0,255).astype(np.uint8),q,7,cv2.INPAINT_TELEA).astype(np.float32)
    return c
def painted(sp):
    """No open specimen photo: the body painted from the species' published marks, then engraved like the rest. paint: colour, y from, y to, x from, x to."""
    u=sp.get('T',1000)/2; top=int(.35*u); H,W=int(2.7*u),int(sp.get('span',3.2)*u)//2*2; yy=(1-(np.arange(H)-top)/u)[:,None]*np.ones((1,W)); xx=np.abs(np.arange(W)-W/2+.5)[None]/u*np.ones((H,1)); p=np.array(sorted(sp['prof']),float); f=PchipInterpolator(p[:,0],p[:,1]); hw=np.where((yy>=-1)&(yy<=1),f(np.clip(yy,-1,1)),-1); M=xx<hw; c=np.zeros((H,W,3),np.float32)
    for q in sp['paint']: col,y1,y0,x0,x1=(*q,0,9)[:5] if len(q)<5 else q; w=(E.ss(y0-.008,y0+.008,yy)*E.ss(y1+.008,y1-.008,yy)*E.ss(x0-.005,x0+.005,xx)*E.ss(x1+.005,x1-.005,xx) if x0 else E.ss(y0-.008,y0+.008,yy)*E.ss(y1+.008,y1-.008,yy)*E.ss(x1+.005,x1-.005,xx))[...,None]; c=c*(1-w)+hexc(col)*w
    r=np.clip(xx/np.maximum(hw,1e-3),0,1); c*=(1.12-.42*r**2+.35*np.exp(-((r-.32)/.16)**2)*(M))[...,None]; R=np.random.RandomState(2); c+=cv2.GaussianBlur(R.normal(0,1,(H,W)).astype(np.float32),(0,0),3)[...,None]*30
    for y in sp.get('rings',[]): c*=1-.6*np.exp(-((yy-y)/.007)**2)[...,None]
    m=cv2.GaussianBlur(M.astype(np.float32),(0,0),2.); m=np.clip((m-.5)*3+.5,0,1); rows=np.where(M,xx,0).max(1); return c.clip(0,255).astype(np.float32),m,u,top,(lambda y: float(np.interp(top+(1-y)*u,np.arange(H),rows)))
def limbed(soft,c,yy,xx,sp):
    """The body and the legs the photo shows. own: 'soft' (the cut-out) or a number (darker than that share of the background)."""
    if sp['own']=='soft': M=soft>.5
    else: l=E.lum(c); g=cv2.resize(cv2.morphologyEx(cv2.resize(l,None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA),cv2.MORPH_CLOSE,np.ones((31,31),np.uint8)),l.shape[::-1]); M=l<sp['own']*cv2.GaussianBlur(g,(0,0),25)
    for y1,y0,x0,x1 in sp.get('not',[]): M&=~((yy<y1)&(yy>y0)&(xx>x0)&(xx<x1))
    if 'tip' in sp: y0,w0,y1=sp['tip']; M&=~((xx<w0*1.3)&(yy<y0)&(xx>w0*np.sqrt(np.clip((yy-y1)/(y0-y1),0,1)))); M|=(yy<y0)&(yy>y1)&(xx<w0*.98*np.sqrt(np.clip((yy-y1)/(y0-y1),0,1)))   # folded wing tips, frayed in the drawer
    lo,hi=sp.get('ends',(-9,9)); M&=(yy>lo)&(yy<hi); M=cv2.morphologyEx(M.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))>0; return big(M)
def straight(n,sp):
    """the photo itself, head and tail given as shares of its size: for a specimen whose legs reach past the cut-out"""
    import glob; im=cv2.imread(glob.glob(f'raw/{n}_{PK[n][0]}*.jpg')[0])[...,::-1]; H0,W0=im.shape[:2]; a,b=[np.array(p,float)*[W0,H0] for p in sp['raw']]; T=sp.get('T',820); d=b-a; k=T/np.hypot(*d); th=np.arctan2(d[0],d[1]); R=k*np.array([[np.cos(th),-np.sin(th)],[np.sin(th),np.cos(th)]]); W=int(sp['span']*T/2)*2; top=int(sp['top']*T/2); H=int(T+top+sp['foot']*T/2); A=np.c_[R,np.array([W/2,top])-R@a]
    c=cv2.warpAffine(im,A,(W,H),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(190,178,155)).astype(np.float32); z=np.zeros((H,W),np.float32); return c,z,z,T/2,top
def body(n,sp):
    if 'paint' in sp: return painted(sp)
    c,core,soft,u,top=straight(n,sp) if 'raw' in sp else frame(n,sp,sp.get('T',820)); H,W=core.shape; yy=(1-(np.arange(H)-top)/u)[:,None]*np.ones((1,W)); xx=np.abs(np.arange(W)-W/2+.5)[None]/u*np.ones((H,1)); h=W//2; c=pins(c,sp,u,top)
    if sp.get('side'):
        o=(lambda a: np.concatenate([a[:,:h],a[:,:h][:,::-1]],1)) if sp['side']=='L' else (lambda a: np.concatenate([a[:,h:][:,::-1],a[:,h:]],1)); c,core,soft=o(c),o(core),o(soft)
    if 'slim' in sp:                                                         # the abdomen dried thin: its own colours spread over its living width
        k,y1=sp['slim']; f=1-(1-k)*E.ss(y1+.08,y1-.08,yy); X_,Y_=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32)); c=cv2.remap(c,((X_-W/2+.5)*f+W/2-.5).astype(np.float32),Y_,cv2.INTER_LINEAR)
    if 'prof' in sp:
        p=np.array(sorted(sp['prof']),float); f=PchipInterpolator(p[:,0],p[:,1]); lo,hi=p[0,0],p[-1,0]; hw=np.where((yy>=lo)&(yy<=hi),f(np.clip(yy,lo,hi)),-1); M=(xx<hw)
        if not sp.get('free'): N=M&(nd.binary_dilation(soft>.45,iterations=2)); M=big(N) if N.sum()>.8*M.sum() else M
    else: r=int(sp.get('open',.085)*u); M=big(cv2.morphologyEx((core>.5).astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,)*2))>0)
    if sp.get('own'): M=limbed(soft,c,yy,xx,sp)                             # the animal's own legs, where the specimen still has good ones
    m=cv2.GaussianBlur((M if sp.get('own') else nd.binary_fill_holes(M)).astype(np.float32),(0,0),1.6 if sp.get('own') else 5); m=np.clip((m-.5)*3+.5,0,1); M=m>.5; rows=np.nonzero(M.any(1))[0]; edge=np.where(M&(xx<sp.get('trunk',9)),xx,0).max(1)
    c=tint(c,M,sp,yy)
    if 'spots' in sp: import extras; c=extras.spotted(c,yy,xx,G.rgb(sp['spots']))
    if 'hem' in sp:                                                          # a coloured front edge of the folded wings, a living mark that fades
        col,y1,y0,w0=sp['hem']; e=PchipInterpolator([-1,-.6,-.2,.1,.2],w0)(np.clip(yy,-1,.2)); t=E.lab(hexc(col)[None,None])[0,0]; l=E.lab(c); w=(E.ss(e*.70,e*.80,xx)*(xx<e*1.06)*E.ss(y0,y0+.1,yy)*E.ss(y1,y1-.05,yy)*.85)[...,None]; l[...,1:]=l[...,1:]*(1-w)+t[1:]*w; l[...,:1]=l[...,:1]*(1-.6*w)+t[0]*.6*w; c=E.rgb(l.astype(np.float32))
    return c,m,u,top,(lambda y: float(np.interp(top+(1-y)*u,np.arange(H),edge)))
def draw(n,sp=None):
    sp=sp or S[n]
    if sp.get('fly'): return moth(n,sp)
    r=plain(n,sp)
    if sp.get('wings'):
        (w,p),tip=clearwing(n,sp)
        if 'borrow' in sp:
            import borrow; u=r['u']; top=r['cy']-u; w,p=borrow.wings(sp,r['ink'].shape[:2],r['cx'],lambda y: top+(1-y)*u,u,tip,G.rgb)
        r.update(wing=(w,p)); 
        if sp.get('unit')=='wing': r['u']=tip
    if sp.get('wing'):
        import glass; W=r['ink'].shape[1]; u=r['u']; top=r['cy']-u; r['wing']=glass.wing(r['ink'].shape[:2],lambda p:(W/2+p[0]*u,top+(1-p[1])*u),U=u,**sp['wing'])
        if sp.get('lead'): r['wing']=lead(r,sp)
        r['over']=sp.get('over')
    return r
def lead(r,sp):                                                             # the bee fly's dark front edge, stepping down along the wing
    out=[]; W=r['ink'].shape[1]; yy,xx=grids(r['ink'],r['u'],r['cy']-r['u']); k,root,Ln,deg,_=sp['wing']['parts'][0]; a=np.radians(-deg); X=((xx-root[0])*np.cos(a)+(yy-root[1])*np.sin(a))/Ln; Y=(-(xx-root[0])*np.sin(a)+(yy-root[1])*np.cos(a))/Ln
    lim=np.interp(X,[0,.2,.3,.42,.5,.62,.72,.82,1],[-.3,-.13,-.085,-.075,-.01,-.005,.045,.08,.2])+.012*np.sin(X*46); d=E.ss(-.012,.012,Y-lim)
    w,p=r['wing']; a_=np.clip(w[...,3:]/255*2.6,0,1)*d[...,None]*.86; w=L.over(np.dstack([np.zeros(w.shape[:2]+(3,))+np.array([44,30,26]),(w[...,3]>14)*d*.86*255]),w); p=np.dstack([p[...,:3],np.maximum(p[...,3],d*(w[...,3]>14)*120)]); return w,p
def fur(r,sp,m,hw):
    """Hair over the body's edge, drawn stroke by stroke in the coat's own colour."""
    H,W=m.shape; Q=2; u=r['u']; R=np.random.RandomState(4); layer=np.zeros((H*Q,W*Q,4),np.uint8); pen=np.zeros((H*Q,W*Q),np.uint8); cs=max(cv2.findContours((m>.5).astype(np.uint8),0,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0].astype(float); n_=len(cs); amp=sp['hair']
    sm=nd.gaussian_filter1d(cs,12,axis=0,mode='wrap'); t=np.roll(sm,-3,0)-np.roll(sm,3,0); t/=np.hypot(*t.T)[:,None]+1e-6; nr=np.c_[t[:,1],-t[:,0]]; c0=sm.mean(0); nr*=np.sign((nr*(sm-c0)).sum(1))[:,None]
    for i in R.randint(0,n_,int(n_*1.7*min(1,amp))):
        x,y=cs[i]; yb=1-(y-(r['cy']-u))/u
        if yb>.93: continue
        inn=np.array([x,y])-nr[i]*R.uniform(2,14); col=r['ink'][int(np.clip(inn[1],0,H-1)),int(np.clip(inn[0],0,W-1)),:3]; col=np.clip(col*R.uniform(.75,1.35),0,255); Ln=u*.055*amp*R.uniform(.5,1.2); d=nr[i]+np.array([0,.55])+R.normal(0,.22,2); d/=np.hypot(*d); a=inn; b=np.array([x,y])+d*Ln; k=tuple(int(v) for v in col)+(235,)
        cv2.line(layer,tuple(np.round(a*Q*16).astype(int).tolist()),tuple(np.round(b*Q*16).astype(int).tolist()),k,1 if R.rand()<.6 else 2,cv2.LINE_AA,4); cv2.line(pen,tuple(np.round(a*Q*16).astype(int).tolist()),tuple(np.round(b*Q*16).astype(int).tolist()),150,1,cv2.LINE_AA,4)
    l=layer.astype(np.float32); l=np.dstack([l[...,:3]*(l[...,3:]/255),l[...,3]]); l=cv2.resize(l,(W,H),interpolation=cv2.INTER_AREA); l=np.dstack([l[...,:3]/np.maximum(l[...,3:]/255,1e-3),l[...,3]]); p=cv2.resize(pen,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32); return l,np.dstack([np.full((H,W,3),68,np.float32),p])
def plain(n,sp):
    c,m,u,top,hw=body(n,sp); ink,pen=E.draw(c,m,gloss=sp.get('gloss',.12),flat=sp.get('flat',.6),edges=sp.get('edges',1.),line=.25 if sp.get('hair',0)>.6 else 1.); W=m.shape[1]
    if sp.get('hair'): fi,fp=fur(dict(ink=ink,u=u,cy=top+u),sp,m,hw); ink=L.over(fi,ink); pen=L.over(fp,pen)
    if sp.get('legs'):
        X=lambda p: (W/2+p[0]*u,top+(1-p[1])*u); it=G.items(sp,hw,X)
        if sp.get('beak'): it.append(dict(p=[X((0,.93)),X((0,1+sp['beak']))],w=[[.016*u,.009*u]],c=(40,30,28)))
        lim=L.limbs(m.shape,it); ink=L.over(ink,lim); pen=L.over(np.dstack([pen[...,:3],pen[...,3]]),pencilise(lim)*np.dstack([np.ones(m.shape)]*3+[1-m]))
    if sp.get('extra'):
        import extras
        for kind in sp['extra'].split():
            x=extras.add(kind,m.shape,hw,lambda p: (W/2+p[0]*u,top+(1-p[1])*u)); xp=pencilise(x); back=kind in('jaws','tufts')
            ink=L.over(ink,x) if back else L.over(x,ink); pen=L.over(pen,xp) if back else L.over(xp,np.dstack([pen[...,:3],pen[...,3]*(1-x[...,3]/255*.85)]))
    return dict(ink=ink,pen=pen,u=u,cx=W/2,cy=top+u)
on=lambda x,bg=(246,241,228): x[...,:3]*(x[...,3:]/255)+np.array(bg)*(1-x[...,3:]/255)
def flatten(r):
    if 'wing' not in r: return r
    out=dict(r); 
    for i,k in enumerate(('ink','pen')): w=r['wing'][i]; h=w.shape[1]//2; w=w.copy(); w[:,:h]=w[:,h:][:,::-1]; out[k]=L.over(w,r[k]) if r.get('over') else L.over(r[k],w)
    return out
def crop(r,pad=6):
    a=np.maximum(r['ink'][...,3],r['pen'][...,3])>8; y=np.nonzero(a.any(1))[0]; x=np.nonzero(a.any(0))[0]; y0,y1,x0,x1=max(0,y[0]-pad),y[-1]+pad,max(0,x[0]-pad),x[-1]+pad
    return dict(ink=r['ink'][y0:y1,x0:x1],pen=r['pen'][y0:y1,x0:x1],u=r['u'],cx=r['cx']-x0,cy=r['cy']-y0)
def show(ns,out,cols=4,h=430,pen=True):
    T=[]
    for n in ns:
        try: r=crop(flatten(draw(n)))
        except Exception as e: import traceback; traceback.print_exc(); print(n,'FAIL'); continue
        t=np.hstack([on(r['ink'])]+([on(r['pen'])] if pen else [])).clip(0,255).astype(np.uint8); k=h/t.shape[0]; t=cv2.resize(t,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); t=np.ascontiguousarray(t); cv2.putText(t,n[:20],(4,h-8),0,.5,(150,40,30),1,cv2.LINE_AA); T.append(t)
    w=640 if pen else 480; T=[t if t.shape[1]<=w else cv2.resize(t,(w,int(t.shape[0]*w/t.shape[1])),interpolation=cv2.INTER_AREA) for t in T]; T=[cv2.copyMakeBorder(t,0,h-t.shape[0],0,w-t.shape[1],cv2.BORDER_CONSTANT,value=(246,241,228)) for t in T]
    while len(T)%cols: T.append(np.full_like(T[0],240))
    cv2.imwrite(out,np.vstack([np.hstack(T[i:i+cols]) for i in range(0,len(T),cols)])[:,:,::-1])
if __name__=='__main__': show(sys.argv[2:],sys.argv[1])
