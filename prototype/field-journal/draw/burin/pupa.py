"""The Monarch's chrysalis, drawn part by part: wings lengthwise, abdomen in hoops, each seam, each gold bead."""
from solid import *
from scipy.interpolate import CubicSpline
from PIL import Image,ImageDraw
P=14                                  # seams were traced on the cut-out photo; the page has a margin of 14
FORE=[(100,530),(128,592),(156,655),(190,760),(212,840),(220,900),(218,960),(205,1035),(196,1068),(205,1100),(226,1115),(256,1109),(300,1081),(355,1050)]
HIND=[(108,545),(138,592),(165,635),(200,720),(240,790),(280,860),(294,905),(303,950),(326,961),(405,950)]
SEG=[[(232,236),(290,259),(350,265),(450,262),(528,246)],[(196,303),(300,316),(420,317),(500,311),(566,298)],[(150,352),(260,370),(400,373),(500,368),(598,350)],[(95,396),(180,425),(300,438),(450,436),(560,428),(628,408)],[(84,498),(140,515),(350,522),(540,518),(655,500)],[(182,665),(300,656),(400,658),(530,668),(640,655)],[(282,861),(340,851),(440,850),(520,846),(590,828)]]
VEIN=[[(100,548),(112,640),(116,760),(100,900),(70,1040)],[(104,560),(130,660),(144,780),(136,900),(112,1050)],[(106,565),(142,670),(164,790),(166,910),(150,1068)],[(110,575),(156,690),(184,810),(192,920),(180,1060)],[(96,560),(92,680),(84,800),(66,920),(44,1020)],[(116,760),(130,790),(144,800)]]
FACE=[[(15,1203),(50,1235),(110,1256)],[(62,1060),(120,1130),(190,1150),(240,1185),(262,1240),(250,1290)],[(355,1050),(420,1075),(470,1080),(520,1065)]]
def curve(q,step=1.6): q=np.array(q,float)+P; d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; return CubicSpline(d,q)(np.arange(0,d[-1],step)).astype(np.float32)
def pupa():
    c,m=read('chry'); m=nd.binary_opening(m,iterations=5); m0=m; yy=np.arange(m.shape[0])[:,None]; m=G(nd.binary_opening(m,iterations=18).astype(np.float32),13)>.5; m&=yy>219+140; m=nd.binary_opening(m,iterations=6)
    b=slice(219-P,1529+P),slice(705-P,1385+P); c,m=c[b],m[b]; H,W=m.shape; c=fill(c,m,6); L=lab(c); y,x=np.mgrid[0:H,0:W].astype(np.float32)
    fc,hc=curve(FORE),curve(HIND); poly=lambda q:(lambda z:(cv2.fillPoly(z,[np.array(q,np.int32)],1),z)[1])(np.zeros((H,W),np.uint8))>0
    fore=poly(list(fc)+[(150+P,1140+P),(60+P,1090+P),(-20,1080),(-20,500)])&m; hind=poly(list(hc)+[(355+P,1050+P)]+list(fc[::-1]))&m&~fore; wing=fore|hind; belly=m&~wing; face=np.zeros_like(m); low=G((y>1000).astype(np.float32),50)
    # the round of the body, and the light on it from the upper left
    a,u=arcs(m,.42,.10,60); R=np.sqrt(np.maximum(1-u*u,0)); lam=np.clip(-.58*u*1.0+.80*R,0,1); D=nd.distance_transform_edt(m); endy=ss(150,20,H-y)
    model=1-lam; model=.95*ss(.30,.88,model)**1.15+.22*ss(.60,1.,-u)+.30*endy*ss(-.5,.6,u); refl=np.exp(-((u-.93)/.075)**2)*.42*(y>300)
    l=mb(L[...,0],m,5); lo,hi=np.percentile(l[m],(3,97)); photo=np.clip(1-(l-lo)/(hi-lo),0,1); l0=L[...,0]; fineT=(mb(l,m,26)-l)/(hi-lo)+1.5*(mb(l0,m,7)-mb(l0,m,1.0))/(hi-lo)*(np.abs(y-545-P)>32)
    T=.55*model+.34*photo**1.2+.75*fineT-refl+.145
    dist=lambda q:(lambda z:(cv2.polylines(z,[np.round(q).astype(np.int32)],False,0,1),cv2.distanceTransform(z,cv2.DIST_L2,5))[1])(np.full((H,W),255,np.uint8))
    side=lambda q:y-np.interp(x,q[:,0],q[:,1])          # below a seam: positive
    for q in SEG: q=curve(q); s=side(q); inside=(x>q[0,0])&(x<q[-1,0])&~wing; T+=inside*(.26*np.exp(-np.clip(-s,0,99)/9)*(s<0)-.16*np.exp(-np.clip(s,0,99)/16)*(s>=0))
    df,dh=dist(fc),dist(hc); T+=(~wing)*.34*np.exp(-dh/13)+hind*(.26*np.exp(-df/11)-.10*np.exp(-dh/9))-fore*.16*np.exp(-df/14)
    for q in VEIN: dv=dist(curve(q)); T+=fore*(.20*np.exp(-(dv/3.2)**2)-.12*np.exp(-((dv-8)/5)**2))
    # highlights
    hl=lambda X,Y,sx,sy,r=0.:np.exp(-(((x-X-P)*np.cos(r)+(y-Y-P)*np.sin(r))/sx)**2-((-(x-X-P)*np.sin(r)+(y-Y-P)*np.cos(r))/sy)**2)
    HL=.9*hl(300,480,62,26)*(y<518+P)+.55*hl(270,400,70,24)+.45*hl(250,340,60,20)+.5*hl(300,610,80,34)*~wing+.6*hl(118,930,26,150,.05)*fore+.35*hl(95,730,20,110,-.1)*fore+.55*hl(150,1170,90,34); T-=.40*HL
    # which way the pen goes
    def along(q):          # lengthwise: the direction of the nearest stretch of the wing's edge
        from scipy.spatial import cKDTree
        tg=np.gradient(q,axis=0); th=np.arctan2(tg[:,1],tg[:,0]); K=cKDTree(q[::4]); i=K.query(np.stack([x.ravel()[::1],y.ravel()],1))[1]; t2=2*th[::4][i].reshape(H,W); return np.arctan2(G(np.sin(t2).astype(np.float32),14),G(np.cos(t2).astype(np.float32),14))/2
    lf=np.concatenate([curve(FORE[:9])]+[curve(v) for v in VEIN[:3]]); th=[]
    ang=np.zeros((H,W),np.float32); Sx=np.zeros((H,W),np.float32); Sy=Sx.copy()
    for q in [curve(FORE[:9])]+[curve(v) for v in VEIN[:5]]+[curve([(48,520),(45,700),(40,850),(20,1000),(5,1100)])]:
        tg=np.gradient(q,axis=0); th=np.arctan2(tg[:,1],tg[:,0]); yi=np.clip(y,q[:,1].min(),q[:,1].max()); tt=np.interp(yi,q[:,1],th); w=1/(np.abs(x-np.interp(yi,q[:,1],q[:,0]))+6)**2; Sx+=w*np.cos(2*tt); Sy+=w*np.sin(2*tt)
    tw=np.arctan2(Sy,Sx)/2; hq=curve(HIND[:8]); th=np.arctan2(*np.gradient(hq,axis=0).T[::-1]); th_=np.interp(np.clip(y,hq[0,1],hq[-1,1]),hq[:,1],th); mix=np.arctan2(np.sin(2*th_)*.5+Sy/np.hypot(Sx,Sy)*.5,np.cos(2*th_)*.5+Sx/np.hypot(Sx,Sy)*.5)/2; tw=np.where(hind,mix,tw)
    pr=x-P+(y-1000-P)*.35; g=ss(215,395,pr)*ss(860,960,y-P); g=np.where(hind,g,1.); mixb=np.arctan2(np.sin(2*tw)*(1-g)+np.sin(2*a-.9*g*(1-g))*g,np.cos(2*tw)*(1-g)+np.cos(2*a-.9*g*(1-g))*g)/2; t=np.where(fore,tw,np.where(hind,mixb,a))+jitter((H,W),.075,60,4)+jitter((H,W),.055,20,9)
    spot=lambda X,Y:np.hypot(x-X-P,y-Y-P)
    # the pen: each part on its own, so that lines stop at the seams
    ink=np.zeros((H,W),np.float32); T=np.clip(G(T.astype(np.float32),1.2),0,1.2); T=np.where(T>.6,.6+.30*(1-np.exp(-(T-.6)/.30)),T); T=np.clip(np.where(T>.40,.40+.34*(1-np.exp(-(T-.40)/.34)),T)+jitter((H,W),.018,18,41)*(T>.04),0,1)
    for n,(r,sp,wd) in enumerate([((belly|hind)&(dh>1.6),4.5,.016),(fore,4.5,.022)]):
        r=nd.binary_erosion(r,iterations=1); fd=0.; lead=np.clip(T,.02,1)*r*(1-fd); A=lay((H,W),strokes(t,lead,sp*(1+jitter((H,W),.10,22,20+n).clip(-.2,.2)),r,.05,1+n,12,wd),sp*(.03+.74*T**1.25)*(1-fd),1+n,26); T2=ss(.44,.72,T); B=lay((H,W),strokes(t+(.75 if n!=1 else -.8),T2,sp*.95,r,.12,9+n,14),sp*.36*T2,9+n); C=lay((H,W),strokes(t+.08,ss(.22,.7,T)*r,sp*.6,r,.1,17+n,9,.05),np.full((H,W),.8,np.float32),17+n,8); k=1-(1-A*.93)*(1-B*.8)*(1-C*.35); ink=np.maximum(ink,k*r)
    # (its strokes thin out over the last stretch, and the body's come in)
    seams=lay((H,W),[curve(q) for q in SEG],np.full((H,W),2.4,np.float32),9,50,rough=.4); edges=lay((H,W),[fc,hc],np.full((H,W),3.6,np.float32),10,60,rough=.35); veins=lay((H,W),[curve(q) for q in VEIN+FACE],np.full((H,W),2.1,np.float32),12,70,rough=.5)*(m>0)
    e=contour(m,(-.6,-.8),.8,4.2,seed=3)
    ink=1-(1-ink)*(1-seams*.85)*(1-edges*.95)*(1-veins*.85)*(1-e*.95); ink*=m
    # colour: jade laid in a few washes, yellower where light comes through the wing, cooler on the crown
    v=np.clip(1-T*1.0+.10*HL,0,1); w=v*5; w=(np.floor(w)+ss(.32,.68,w-np.floor(w)))/5; v=.45*v+.55*G(w.astype(np.float32),1.2); Lx=np.interp(v,[0,.25,.6,.9,1],[30,43,60,75,87]); A_=np.interp(v,[0,.3,.7,1],[-18,-30,-37,-22]); B_=np.interp(v,[0,.3,.7,1],[13,21,26,18])
    warm=G((wing|(y>1060)&(x<420)).astype(np.float32),20); cool=ss(560,200,y); B_=B_+7*warm-5*cool; A_=A_+2*warm; Lx=Lx+jitter((H,W),1.2,46,31); B_=B_+jitter((H,W),2.0,60,33)
    ph=lab(cv2.bilateralFilter(c.astype(np.uint8),9,16,7).astype(np.float32)); pl,ph_=np.percentile(ph[...,0][m],(3,98)); ph[...,0]=.5*ph[...,0]+.5*mb(ph[...,0],m,11); pv=np.clip((ph[...,0]-pl)/(ph_-pl),0,1.05); Lp=36+43*pv**.95; ok=ss(-6,-14,ph[...,1]); Lx=Lx*.35+Lp*.65; A_=A_*(1-.7*ok)+.7*ok*(ph[...,1]*1.05-2); B_=B_*(1-.7*ok)+.7*ok*(ph[...,2]*1.05+3)
    lip=np.zeros((H,W),np.float32)
    for q in SEG: q=curve(q); s=side(q); lip=np.maximum(lip,((x>q[0,0])&(x<q[-1,0])&~wing)*np.exp(-((s-4)/2.6)**2))
    lip=np.maximum(lip,np.exp(-((dh-4)/2.4)**2)*hind); lip=np.maximum(lip,np.exp(-((df-4)/2.4)**2)*fore); Lx=Lx+4.5*lip*ss(.9,.3,T)
    glint=.45*ss(84,95,ph[...,0])*(np.abs(y-545-P)>24); Lx=Lx+(97-Lx)*np.clip(glint,0,1); F=np.dstack([np.clip(Lx,5,97),A_*(1-.75*np.clip(glint,0,1)),B_*(1-.75*np.clip(glint,0,1))]).astype(np.float32); ink*=1-.85*np.clip(glint,0,1)
    im=finish(rgb(F),ink,m); im=gilt(im,c,m,L); im=beads(im,m,T); return im
def gilt(im,c,m,L):
    """The gold as it is in the photo, set down in five flat tones with hard edges: ink, umber, ochre, gold, light."""
    H,W=m.shape; S=3; l=cv2.resize(L[...,0].astype(np.float32),None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC); l=G(l,2.2); l=l+1.3*(l-G(l,8)); Y,X=np.mgrid[0:H*S,0:W*S].astype(np.float32)/S; X-=P; Y-=P
    X0=[90,150,240,330,420,500,560,620,652,690]; yc=CubicSpline([96,150,240,330,420,500,560,620,652,672],[537,543,549,553,553,549,543,535,528,520])(np.clip(X,96,676)); w=np.interp(X,[96,112,150,560,672],[0,7,17,16,9]); wob=cv2.resize(jitter((H,W),1.4,14,5),(W*S,H*S)); d=np.abs(Y-yc)-w-wob; A=np.clip(.5-d*1.2,0,1)*(X>97)*(X<676); sh=np.interp(X,[470,665],[0,.35])
    for a,b,r in [(332,1112,17),(200,1193,16),(415,1055,14),(17,1176,13)]:
        q=np.hypot(X-a,(Y-b)*1.12)+wob*1.2; k=np.clip(.5-(q-r)*1.2,0,1); A=np.maximum(A,k); t=cv2.GaussianBlur(l,(0,0),1); z=q<r+4; lo,hi=np.percentile(t[z],(8,96)); e=(X-a)*.55+(Y-b)*.83; l=np.where(z,np.clip((t-lo)/(hi-lo),0,1)*40+44-e*2.6-np.clip(q-r*.55,0,99)*3.,l)
    band=np.abs(Y-yc)<24; q=l[band&(X>110)&(X<560)]; lo,hi=np.percentile(q,(6,96)); v=np.where(band,(l-lo)/(hi-lo),(l-8)/84)
    st=[.24,.42,.62,.93]; C=np.array([[30,24,26],[104,66,22],[176,122,34],[230,178,58],[255,240,190]],np.float32); col=np.broadcast_to(C[0],v.shape+(3,)).copy()
    for i,t in enumerate(st): k=np.clip((v-t)*14+.5,0,1)[...,None]; col=col*(1-k)+C[i+1]*k
    rim=np.clip((d+np.where(Y>yc,3.4,1.5))*1.0+.5,0,1)*(d<1.5)*(np.abs(Y-yc)<30)
    for a,b,r in [(332,1112,17),(200,1193,16),(415,1055,14),(17,1176,13)]: q=np.hypot(X-a,(Y-b)*1.12)+wob*1.2; an=(X-a)*.5+(Y-b)*.86; rim=np.maximum(rim,np.clip(q-r+1.2+3.2*ss(-4,12,an)+.5,0,1)*(q<r+2))
    rim=rim[...,None]*np.clip(.75+wob*.35,.35,1)[...,None]; col=col*(1-rim)+C[0]*rim
    col=col*(1-sh[...,None]); o=cv2.resize(np.dstack([col*A[...,None],A]).astype(np.float32),(W,H),interpolation=cv2.INTER_AREA); a=o[...,3:]*(G(m.astype(np.float32),.8)[...,None]); im=im.astype(np.float32); im[...,:3]=im[...,:3]*(1-a)+o[...,:3]*np.where(o[...,3:]>0,a/np.maximum(o[...,3:],1e-3),0); return im.clip(0,255).astype(np.uint8)
def beads(im,m,T):
    """The gold: a row of beads on a raised, dark-edged ridge, and the single spots. The black hook on top."""
    S=4; H,W=m.shape; o=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); d=ImageDraw.Draw(o); r=np.random.default_rng(3); K=tuple(INK.astype(int)) if hasattr(INK,'astype') else tuple(int(v) for v in INK); K=K+(255,)
    def ell(x,y,a,b,t,f): q=np.linspace(0,2*np.pi,40); d.polygon([((x+P+a*np.cos(k)*np.cos(t)-b*np.sin(k)*np.sin(t))*S,(y+P+a*np.cos(k)*np.sin(t)+b*np.sin(k)*np.cos(t))*S) for k in q],fill=f)
    def bead(x,y,a,b,t=0.,sh=0.):
        g=lambda c:tuple(int(v*(1-sh)) for v in c)+(255,)
        ell(x+a*.10,y+b*.22,a*1.12,b*1.16,t,K); ell(x,y,a,b,t,g((150,96,18))); ell(x-a*.08,y-b*.10,a*.86,b*.80,t,g((214,150,34))); ell(x-a*.16,y-b*.22,a*.62,b*.52,t,g((246,196,70))); ell(x-a*.28,y-b*.36,a*.26,b*.22,t,g((255,246,206)))
        for k in range(3): v=.30+.2*k; q=np.linspace(-.7,.9,9); d.line([((x+P+a*.95*v*np.cos(z)+a*.1)*S,(y+P+b*.95*np.sin(z)*(.6+.4*v))*S) for z in q],fill=(74,44,14,255),width=max(1,int(.7*S)))
    q=np.linspace(0,2*np.pi,60); w=1+.10*np.sin(3*q+1)+.06*np.sin(7*q); d.polygon([((398+17*a*np.cos(v)+P)*S,(185+8.5*a*np.sin(v)+.10*23*np.cos(v)+P)*S) for a,v in zip(w,q)],fill=K)
    for v in range(5): d.line([((386+v*5+P)*S,(181+v*.8+P)*S),((390+v*5+P)*S,(178.5+v*.8+P)*S)],fill=(150,150,132,255),width=int(.9*S))
    for X_,Y_,a in [(205,1238,2.4)]: ell(X_,Y_,a*1.5,a,.2,K)
    # the hook
    q=[(320,157),(330,122),(336,84),(337,50),(334,30),(340,16),(352,12),(362,22),(362,46),(368,84),(379,122),(394,152),(360,163)]; q=np.array(q,float); q=np.r_[q,q[:1]]; f=CubicSpline(np.arange(len(q)),q,bc_type='periodic')(np.linspace(0,len(q)-1,240)); hk=Image.new('L',o.size,0); ImageDraw.Draw(hk).polygon([((a+P)*S,(b+P)*S) for a,b in f],fill=255)
    lay2=Image.new('RGBA',o.size,(0,0,0,0)); e=ImageDraw.Draw(lay2); e.rectangle([(300+P)*S,0,(420+P)*S,(175+P)*S],fill=(104,84,74,255)); lx=lambda j:np.interp(j,[12,50,84,122,157],[340,337,336,330,320]); rx=lambda j:np.interp(j,[12,50,84,122,157],[360,362,368,379,394])
    for k in np.linspace(0,1,15):          # ribs, running down, closing up on the dark side
        jj=np.arange(12,166,3.); w=(.5+2.9*k**1.1)*(1+.35*np.sin(jj*.13+k*9))*np.interp(jj,[12,50,160],[.55,.6,1.15]); xx=lx(jj)+(rx(jj)-lx(jj))*(k+.02*np.sin(jj*.11+k*20)); e.polygon([((a+P)*S,(b+P)*S) for a,b in zip(xx-w/2,jj)]+[((a+P)*S,(b+P)*S) for a,b in zip((xx+w/2)[::-1],jj[::-1])],fill=K)
    for j0 in (46,70,97,124,146):          # and the creases across
        kk=np.linspace(0,1,12); e.line([((lx(j0)+(rx(j0)-lx(j0))*v+P)*S,(j0+4*np.sin(np.pi*v)+r.normal(0,.5)+P)*S) for v in kk],fill=K,width=int(1.7*S))
    e.line([((a+P)*S,(b+P)*S) for a,b in f],fill=K,width=int(2.6*S)); o.paste(lay2,(0,0),hk)
    o=np.array(o.resize((W,H),Image.LANCZOS)).astype(np.float32); near=G(nd.binary_dilation(m,iterations=3).astype(np.float32),1); near[:190]=1; o[...,3]*=near; A=o[...,3:]/255; B=im[...,3:].astype(np.float32)/255; Z=A+B*(1-A); out=np.dstack([(o[...,:3]*A+im[...,:3]*B*(1-A))/np.maximum(Z,1e-3),Z*255]); return out.clip(0,255).astype(np.uint8)
if __name__=='__main__':
    im=pupa(); cv2.imwrite('pu-ink.png',cv2.cvtColor(im,cv2.COLOR_RGBA2BGRA)); print(im.shape); show(im,'/tmp/v.jpg')
