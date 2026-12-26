"""python homes.py <folder> [kind...]: places in the meadow for insects that do not live on its flowers, three of each, in the plants' own frame:
snag (a dead trunk still standing), log (one that has fallen), earth (a bare patch), cherry (a young wild cherry, for those on tree leaves)."""
import sys; sys.path[:0]=['/tmp/fl','/tmp/burin']
from plants import *
import plib as L
from scipy.ndimage import map_coordinates
OLD='/home/user/hatch/prototype/field-journal/beds/ground-%s.webp'
_g={}
def sheet(n):
    if n not in _g: from PIL import Image; _g[n]=np.asarray(Image.open(OLD%n).convert('RGB')).astype(np.float32)
    return _g[n]
def look(n,u,v): a=sheet(n); return np.dstack([map_coordinates(a[...,k],[v%a.shape[0],u%a.shape[1]],order=1,mode='wrap') for k in range(3)])
def wash(p,col,m,ink=None,k=.4):
    """Lays a colour field under a mask on the page; ink: 0-1 lines over it."""
    if ink is not None: col=col*(1-ink[...,None])+INK*ink[...,None]
    p.put(np.dstack([col*m[...,None],m]).astype(np.float32),k=k)
def mask(P): S=3; m=np.zeros((N*S,N*S),np.uint8); cv2.fillPoly(m,[(np.asarray(P)*S*16).astype(np.int32)],255,cv2.LINE_AA,4); return cv2.resize(m,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255
Y,X=np.mgrid[0:N,0:N].astype(np.float32)
def edge(m,w0=1.0,w1=3.4): return contour(m>.5,(-.6,-.8),w0,w1)
def hatch(tone,ang,sep,m,seed): return lay((N,N),strokes(np.full((N,N),ang,np.float32),np.clip(tone,0,1)*m,sep,m>.5,.06,seed,14,.02),sep*(.05+.6*np.clip(tone,0,1)),seed,14)
def round_(p,half,mid,top,seed,scale=2.5,off=0,bark='bark'):
    """An upright trunk: half-width and middle by height (px), its bark wrapped round it."""
    u=(X-mid)/np.maximum(half,1); a=np.arcsin(u.clip(-.985,.985)); R=float(np.median(half)); col=look(bark,off+a*R*scale,Y*scale+off*.7)
    dark=ss(-.1,1.,u)**1.3*.62+.16*ss(.75,1.,-u); m=mask(top); col=col*(1-.42*dark[...,None])+np.float32([122,104,88])*.42*dark[...,None]; return col,m,dark
def trunk(p,v,bark='bark',widths=(.112,.150,.094),limb=(206,194,176)):
    r=p.r; w=widths[v]; h=(.95,.80,.99)[v]; lean=(.045,-.030,-.055)[v]; y=(1-Y/N)/U; half=np.where(y<.13,w*(1+.75*(1-(y/.13).clip(0,1))**2),w*(1-.10*y))*U*N; mid=N/2+U*N*(lean*y+.008*np.sin(y*7+v))
    # the broken top: a few long splinters
    xs=np.linspace(-1,1,15); up=np.array([h-.10*abs(q-(.35,-.4,.1)[v])-(.045*r.rand() if i%2 else 0) for i,q in enumerate(xs)]); ys=np.linspace(-.012,h-.14,60); f=lambda yy,s: ((N/2+U*N*(lean*yy+.008*np.sin(yy*7+v)))+s*np.where(yy<.13,w*(1+.75*(1-(yy/.13).clip(0,1))**2),w*(1-.10*yy))*U*N*(1+.03*np.sin(yy*31+s+v)),(1-yy*U)*N)
    A=np.stack(f(ys,-1),1); B=np.stack(f(ys,1),1); C=np.stack([f(q,s)[0]*np.ones(1) if 0 else [f(np.array(q),s)[0],f(np.array(q),s)[1]] for q,s in zip(up,xs*.97)]).reshape(-1,2).astype(float); P=np.concatenate([A,C,B[::-1]])
    for bx,by,ang,l in ((1,.52,52,.13),(-1,.62,125,.10),(1,.38,40,.09))[v:v+1]+((-1,.33,140,.07),)*(v!=2):      # what is left of its branches
        x0=lean*by+bx*w*.6; e=(x0+np.cos(np.deg2rad(ang))*l,by+np.sin(np.deg2rad(ang))*l); c=p.cv([(x0-bx*w*.4,by-.03),((x0+e[0])/2,(by+e[1])/2-.004),e],40); q=np.linspace(.021,.012,40)*N*.6; p.strip(c,q,q,limb,sep=3.4,dark=.8); p.b[...]=p.b
    col,m,dark=round_(p,half,mid,P,v,SCALE.get(bark,2.4),(100,640,980)[v],bark); ink=hatch(dark*.72,np.pi/2,5.2,m,v+3)*.55; wash(p,col,m,1-(1-ink)*(1-edge(m)*.9))
    feet(p,GREEN[:2]+TAN[:1],16,.15)
SCALE=dict(birch=3.0,hackberry=2.6,pine=2.6,boxelder=2.8,locust=2.4)      # how small the bark is on the trunk
@plant
def snag(p,v): trunk(p,v)
@plant
def birch(p,v): trunk(p,v,'birch',(.088,.112,.078),(232,226,216))
@plant
def hackberry(p,v): trunk(p,v,'hackberry',(.122,.140,.104))
@plant
def pine(p,v): trunk(p,v,'pine',(.128,.146,.108),(214,190,170))
@plant
def boxelder(p,v): trunk(p,v,'boxelder',(.108,.136,.098))
@plant
def locust(p,v): trunk(p,v,'locust',(.118,.142,.102))
@plant
def log(p,v):
    r=p.r; hy=(.115,.13,.105)[v]; x0,x1=-.40,.385; tilt=(.05,-.04,.02)[v]; S=1 if v!=1 else -1; cx=lambda x: N/2+x*U*N
    yc=lambda x:(hy*.93+tilt*x)              # middle line, by x
    T=np.linspace(0,1,70); xs=x0+(x1-x0)*T; hh=hy*(1+.035*np.sin(T*13+v)+.02*np.sin(T*31)); A=np.stack([cx(xs),(1-(yc(xs)+hh)*U)*N],1); B=np.stack([cx(xs),(1-(yc(xs)-hh)*U)*N],1); end=np.linspace(-np.pi/2,np.pi/2,20); k=.36
    cap=lambda x,s: np.stack([cx(x)+s*np.cos(end)*hy*k*U*N,(1-(yc(x)+np.sin(end)*hy)*U)*N],1)
    P=np.concatenate([A,cap(x1,1)[::-1],B[::-1],cap(x0,-1)]); m=mask(P); xx=(X/N-.5)/U; yy=(1-Y/N)/U; u=(yc(xx)-yy)/hy; a=np.arcsin(u.clip(-.985,.985)); R=hy*U*N
    b=sheet('bark'); col=np.dstack([map_coordinates(b[...,q],[(X*2.4+200*v)%1400,(a*R*2.4+500+333*v)%1400],order=1,mode='wrap') for q in range(3)]); dark=ss(-.15,1.,u)**1.2*.75+.05; col=col*(1-.46*dark[...,None])+np.float32([118,100,84])*.46*dark[...,None]
    wash(p,col,m,1-(1-hatch(dark*.75,0,5.2,m,v+3)*.55)*(1-edge(m)*.9))
    e=x0 if S>0 else x1; t=np.linspace(0,2*np.pi,60); E=np.stack([cx(e)+np.cos(t)*hy*k*U*N,(1-(yc(e)+np.sin(t)*hy*.985)*U)*N],1); em=mask(E); q=np.hypot((X-cx(e))/(hy*k*U*N),((1-yc(e)*U)*N-Y)/(hy*U*N)); ang=np.arctan2(((1-yc(e)*U)*N-Y)/(hy*U*N),(X-cx(e))/(hy*k*U*N)); w=np.float32([236,214,174])*np.ones((N,N,3),np.float32); w=np.where((q>.9)[...,None],np.float32([176,156,134]),w)
    ring=np.clip(1.25-np.abs(((q+.018*np.sin(3*ang+v)+.01*np.sin(7*ang))*9.)%1-.5)*7.5,0,1)*(q<.92); crack=np.clip(1.2-np.abs(np.sin((ang-(.4,1.9,2.8)[v])/2))*60*q,0,1)*(q>.12); wash(p,w,em,1-(1-ring*.42)*(1-crack*.8)*(1-edge(em,1.2,2.8)*.9),k=0)
    for i in range((3,2,4)[v]):       # moss along the top
        xm=p.u(-.25,.3); n=26
        for j in range(n): x=xm+p.j(.05); p.blade(x,yc(x)+hy*.93+p.j(.004),90+p.j(38),p.u(.010,.022),.005,p.pick(((150,176,92),(126,156,76),(176,192,112))),sep=9)
    for _ in range(26): x=p.u(-.40,.40); p.blade(x,-.012,90+p.j(24),p.u(.05,.13),.009,p.pick(GREEN[:2]+TAN[:2]),bend=p.j(.6))
@plant
def earth(p,v):
    """A worn scrape in the grass: no rim to it. The soil thins out in patches, and tufts stand in it and before it."""
    r=p.r; hx,hy=.40,(.088,.080,.094)[v]; cy=.125; xx=(X/N-.5)/U/hx; yy=((1-Y/N)/U-cy)/hy; d=np.hypot(xx,yy)
    n1=G(r.randn(N,N).astype(np.float32),38); n1/=n1.std(); n2=G(r.randn(N,N).astype(np.float32),7); n2/=n2.std()
    m=np.clip((.80-d+.13*n1+.05*n2)*5.5,0,1)
    col=look('soil',(X-N/2)*2.2*(1+.30*yy.clip(-1,1))+700+300*v,(Y*4.6)+350*v); wash(p,col*.55+np.float32([238,226,200])*.45,m*.92,k=0)
    for i in range((4,5,3)[v]):          # stones
        x=(-.20,.17,.02,-.09,.22)[i]+p.j(.03); y=cy+p.u(-.045,.01); z=p.u(.013,.026); t=np.linspace(0,2*np.pi,40); q=1+.10*np.sin(2*t+i)+.06*np.sin(3*t+v+i); W=np.stack([N/2+(x+np.cos(t)*q*z)*U*N,(1-(y+np.sin(t)*q*z*.55)*U)*N],1); sm=mask(W); e=ss(-.6,1.,((X-W[:,0].mean())*.5+(Y-W[:,1].mean())*.9)/(z*U*N*.6)); wash(p,np.float32([232,228,217])*np.ones((N,N,1),np.float32)*(1-.18*e[...,None]),sm,1-(1-hatch(e*.6,.25,4.6,sm,i+3)*.5)*(1-edge(sm,.8,2.0)*.8),k=.3)
    G3=((176,200,134),(164,190,122),(196,206,146),(212,202,154))
    T=sorted(((p.u(0,2*np.pi),p.u(.62,1.12)) for _ in range(46)),key=lambda q:-np.sin(q[0])*q[1])
    for t,q in T:                        # tufts, the far ones first, longer in front
        x=np.cos(t)*hx*q; y=cy+np.sin(t)*hy*q
        if abs(x)<.13 and y>cy-.045: continue      # the insect's own place
        l=.052*(1+.55*(-np.sin(t)).clip(0,1))
        for _ in range(r.randint(3,6)): p.blade(x+p.j(.014),y-.010,90+p.j(34),p.u(.6,1.15)*l,.0062,p.pick(G3),bend=p.j(.7),sep=5)
@plant
def cherry(p,v):
    top=(.80,.76,.82)[v]; b=(.03,-.03,.02)[v]; c=p.stem([(0,-.01),(b,.33),(-b*.7,.66),(0,top)],.017,.007,(156,120,98),dark=.8)
    side=[(.30,1),(.42,-1),(.54,1)] if v!=1 else [(.34,-1),(.47,1),(.58,-1)]; G=((1.,1.,1.),(1.08,1.05,1.),(.94,.98,.96))
    for t,s in side:                   # its branches, each with its leaves by turns
        x,y=at(c,t); l=.24*(1.15-t*.6); q=p.stem([(x,y),(x+s*l*.55,y+l*.42),(x+s*l,y+l*.98)],.008,.004,(156,120,98))
        for i,f in enumerate((.35,.6,.82)): a,e=at(q,f); d=1 if i%2 else -1; p.leaf(a,e,90-s*48+d*46+p.j(8),.20*p.u(.9,1.1),.078,bend=-d*.35-s*.15,col=p.pick(G))
        a,e=at(q,1); p.leaf(a,e,90-s*50+p.j(8),.21,.08,bend=-s*.4,col=p.pick(G))
    for i,f in enumerate((.66,.76,.86,.94)): a,e=at(c,f); s=1 if (i+v)%2 else -1; p.leaf(a,e,90-s*58+p.j(7),.225,.088,bend=-s*.5,col=p.pick(G))
    a,e=at(c,1); p.leaf(a,e-.004,90+(28,-30,22)[v],.21,.086,bend=(-.5,.5,-.4)[v],col=G[1]); feet(p)
if __name__=='__main__':
    import os; from multiprocessing import Pool
    out=os.path.abspath(sys.argv[1]); os.makedirs(out,exist_ok=True); J=[(k,v,out) for k in (sys.argv[2:] or ('snag','log','earth','cherry')) for v in range(3)]
    with Pool(4) as P: P.map(run,J,chunksize=1)
