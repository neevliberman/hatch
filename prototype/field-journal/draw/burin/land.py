"""The view behind the insects: an oak savanna with a stream, engraved, in leaf and in snow. Everything gets finer, paler and simpler with distance."""
from trees import *
import sys
W,H,HY=3300,1700,900; X=np.arange(W,dtype=np.float32); YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
def noise(sx,sy,seed,oct=3):
    o=np.zeros((H,W),np.float32); a=1.
    for k in range(oct): r=np.random.RandomState(seed+k).randn(int(H/sy*2**k)+4,int(W/sx*2**k)+4).astype(np.float32); o+=a*cv2.resize(r,(W,H),interpolation=cv2.INTER_CUBIC); a*=.5
    return o/o.std()
far=lambda x:HY+5*np.sin(x/410+1)+3*np.sin(x/170); mid=lambda x:HY+30+16*np.sin(x/620+2.4)+7*np.sin(x/260+.5)
def stream():
    """Water as a map (0-1), and how near each point is to a bank above it."""
    d=np.clip((YY-HY)/(H-HY),0,1); u=np.arange(H); q=np.clip((u-HY-20)/(H-HY),0,1); c=1500+np.interp(q,[0,.03,.075,.14,.23,.34,.43,.55],[420,120,330,-330,130,-560,-1500,-3200]); hw=np.interp(q,[0,.03,.075,.14,.23,.34,.43,.55],[4,60,70,170,230,470,760,800]); c=nd.gaussian_filter1d(c,9); hw=nd.gaussian_filter1d(hw,7)
    e=noise(60,9,91,3)*(3+60*d)+noise(240,16,95,2)*(5+80*d); f=hw[:,None]-np.abs(XX-c[:,None]+e); f=np.where((YY>HY+20)&(YY<HY+(H-HY)*.60),f,-99); w=np.clip(f/(1+3*d)+.5,0,1); w=G(w.astype(np.float32),.8); a=w>.5; run=np.zeros((H,W),np.float32); k=np.zeros(W,np.float32)
    for y in range(HY,H): k=np.where(a[y],k+1,0); run[y]=k
    return w,run
def blades(pg,T,S=2,seed=8):
    """Grass, row behind row. T: x,y,height,lean,width,colour. Every blade is one tapering stroke."""
    im=cv2.resize(pg[HY-60:].clip(0,255).astype(np.uint8),None,fx=S,fy=S,interpolation=cv2.INTER_LINEAR); r=np.random.RandomState(seed); u=np.linspace(0,1,6)
    for x,y,h,l,w,c in T:
        b=l*h; px=x+b*u**1.8; py=y-(HY-60)-h*(u-.20*u**3*min(abs(l),1)); ww=w*(1-u)**.75*.5; cv2.fillPoly(im,[(np.stack([np.r_[px-ww,(px+ww)[::-1]],np.r_[py,py[::-1]]],1)*S*8).astype(np.int32)],c,cv2.LINE_AA,3)
    o=pg.copy(); o[HY-60:]=cv2.resize(im,(W,H-HY+60),interpolation=cv2.INTER_AREA); return o
def ruled(dens,sep,seed,wander=.001,ml=60):
    return lay((H,W),strokes(np.zeros((H,W),np.float32)+.008*noise(900,300,seed),dens,sep,np.ones((H,W),bool),.06,seed,ml,wander),sep*(.05+.42*dens),seed,40,S=2)
def tree(fn,n,s,x,yb,flip=False):
    """Its foot is laid along the ground line, wherever that runs."""
    i,t,m=fn(n,s); B=(LEAFY if fn is leafy else BARE)[n][1]; h,w=i.shape; b=base(B,w,s)[0]
    if flip: i,t,m=[a[:,::-1] for a in(i,t,m)]; b=b[::-1]
    o=[np.zeros((H,W),np.float32) for _ in range(3)]; x=int(x-w/2)
    for k in range(w):
        X_=x+k
        if not 0<=X_<W: continue
        d=int(round(yb(X_)-b[k])); a0=max(0,-d); a1=min(h,H-d)
        for q,z in zip(o,(i,t,m)): q[a0+d:a1+d,X_]=z[a0:a1,k]
    e=np.minimum(XX-x,x+w-XX)
    if fn is leafy:      # where the photo cut the foliage straight, it ends in leaves, and lower down than up
        z=np.zeros((H,W),np.float32); r0,r1,c0,c1=max(0,HY-700),min(H,HY+120),max(0,x),min(W,x+w); q=np.random.RandomState(n.__hash__()%7 if isinstance(n,int) else sum(map(ord,n))+x%997); f=lambda a,b:cv2.resize(q.randn((r1-r0)//b+3,(c1-c0)//a+3).astype(np.float32),(c1-c0,r1-r0),interpolation=cv2.INTER_CUBIC)
        if c1>c0: z[r0:r1,c0:c1]=(9*f(38,34)+5*f(15,14)+2.5*f(6,6)); 
        ed=ss(-1.5,2.5,e-22-z-.30*np.clip(yb(X)[None]-YY-24,0,150))
    else: ed=np.clip(e/6,0,1)
    return o[0]*ed,o[1],o[2]*ed
P3=lambda *c:np.array(c,np.float32)
PAL=dict(
 summer=dict(paper=P3(250,243,228),ink=P3(44,48,52),haze=P3(142,152,160),sky=P3(196,212,228),far=[P3(206,219,205),P3(190,208,190)],leaf=[P3(112,138,96),P3(150,172,118),P3(194,205,150)],g=[P3(229,227,190),P3(212,216,168),P3(190,203,146),P3(162,183,124)],water=[P3(219,230,234),P3(190,211,222)]),
 winter=dict(paper=P3(250,243,228),ink=P3(50,48,56),haze=P3(150,152,166),sky=P3(214,216,226),far=[P3(222,222,228),P3(208,210,220)],leaf=[P3(150,136,130)]*3,g=[P3(251,251,250),P3(238,242,247),P3(222,230,241),P3(204,216,233)],water=[P3(196,212,226),P3(166,188,208)]))
PAL['spring']=dict(PAL['summer'],far=[P3(214,220,200),P3(204,212,182)],leaf=[P3(146,160,92),P3(184,192,116),P3(218,216,152)],g=[P3(234,228,190),P3(222,219,164),P3(200,208,136),P3(172,190,112)])
PAL['autumn']=dict(PAL['summer'],sky=P3(204,212,224),far=[P3(224,214,192),P3(212,192,162)],leaf=[P3(160,118,84),P3(194,152,108),P3(222,190,142)],g=[P3(238,222,180),P3(228,204,154),P3(214,180,126),P3(192,150,100)],water=[P3(216,226,232),P3(184,203,217)])
PAL['bare']=dict(PAL['winter'],sky=P3(210,214,222),far=[P3(224,218,208),P3(208,200,192)],g=[P3(238,228,200),P3(228,212,176),P3(214,192,150),P3(194,168,126)],water=[P3(212,222,228),P3(180,197,210)])
# another tree here and there turns or greens differently
MIX=dict(spring=[1.,(1.04,1.,.96),(.98,1.02,1.04)],summer=[1.],autumn=[1.,(1.06,1.12,.94),(1.02,.90,.86),(.90,1.06,.92)])
BLADE=dict(summer=[P3(236,234,190),P3(214,220,158),P3(160,184,112),P3(96,122,80)],spring=[P3(240,232,186),P3(222,218,150),P3(178,198,108),P3(120,148,78)],autumn=[P3(244,226,178),P3(228,192,134),P3(196,136,82),P3(134,84,56)],bare=[P3(240,228,196),P3(222,200,156),P3(188,158,114),P3(126,100,76)])
def land(season):
    c=PAL[season]; win=season in('winter','bare'); snow=season=='winter'; pg=np.broadcast_to(c['paper'],(H,W,3)).copy(); inw,run=stream(); D=np.clip((YY-HY)/(H-HY),0,1);
    def wash(a,col): nonlocal pg; pg=pg*(1-a[...,None])+col*a[...,None]
    def pen(a,col,k): nonlocal pg; a=(np.clip(a,0,1)*k)[...,None]; pg=pg*(1-a)+col*a
    # sky: ruled lines, and clouds left as paper with a little line under each billow
    r=np.random.RandomState(5 if not win else 9); cl=np.full((H,W),-1.,np.float32); 
    for cx,cy,sc in ([(560,470,1.25),(1720,300,.9),(2500,560,1.35),(1290,690,.55)] if not win else [(900,560,1.3),(2350,430,1.2)]):
        lob=[(a,(1-a*a*.8)*r.uniform(.55,1)) for a in np.linspace(-.95,.95,9)]
        for a,q in lob:
            px,py,rr=cx+a*340*sc,cy-q*62*sc,(48+62*q)*sc; cl=np.maximum(cl,(1-np.hypot(XX-px,(YY-py)*1.1)/rr)*rr/60)
            for _ in range(9): t=r.uniform(np.pi*.95,np.pi*2.05); r2=rr*r.uniform(.22,.42); cl=np.maximum(cl,(1-np.hypot(XX-px-rr*.86*np.cos(t),(YY-py)-rr*.80*np.sin(t))/r2)*r2/60)
        cl=np.where(YY>cy-60*sc,np.minimum(cl,(cy+22*sc-YY+noise(200,60,41)*6)/(60*sc)),cl)
    cl+=.05*noise(30,24,21,3); cloud=ss(-.01,.05,cl); g=G(cl.astype(np.float32),9); sh=np.clip((np.roll(g,-14,0)-np.roll(g,14,0))*-1.6+.05,0,1)*cloud
    fade=ss(HY-10,HY-520,YY); open_=(1-cloud)*(.30+.70*fade)*(.72+.18*noise(900,260,31)); wash(np.clip(open_,0,1)*(.50 if not win else .42),c['sky']); wash(cloud*(.30+.25*ss(.0,.8,sh)),c['sky'])
    pen(ruled(np.clip(open_,0,1)*.62*ss(HY-30,HY-420,YY),7,2),c['haze'],.24); pen(lay((H,W),strokes(-.25+.25*noise(90,60,55),sh,6,cloud>.5,.12,7,8,.05),6*.5*sh,7,14,S=2),c['haze'],.42); pen(ss(.035,.0,np.abs(cl-.015))*ss(.9,-.1,noise(90,60,77))*(YY<HY),c['haze'],.22)
    # the far ridge and woods
    ridge=lambda x:HY-34-16*np.sin(x/520+.4)-8*np.sin(x/190+2); for_r=np.clip(YY-ridge(X)[None]+.5,0,1)*(YY<HY+60); wash(for_r,c['far'][0]); pen(ruled(np.where((YY>ridge(X)[None])&(YY<HY+20),.5+.3*noise(160,60,61),0).clip(0,1),5,6,ml=14),c['haze'],.45)
    fn=bare if win else leafy; F=list(BARE if win else LEAFY); put=[]
    for k,x in enumerate(range(60,W+200,300)): put.append((F[[0,2,3,0,1,3][k%6]] if not win else F[[1,3,1,0][k%4]],.115+.03*(k%3),x+37*(k%4),far,k%2>0,0))
    put+=([('open',.27,640,mid,False,1),('lone',.25,1250,mid,True,1),('open',.40,1990,mid,False,2),('savanna',.33,2950,mid,False,1),('savanna',.22,120,mid,False,1)] if not win else [('grove',.33,620,mid,False,1),('stand',.20,1310,mid,True,1),('dome',.52,2130,mid,False,2),('stand',.27,2900,mid,False,1),('dome',.26,150,mid,False,1)])
    ground=lambda f:np.clip(YY-f(X)[None]+.5,0,1); done=0; trees=[]
    n1=noise(520,46,11,4); n2=noise(210,30,14,3); v=n1*.75+n2*.35; 
    def meadow(f,lo,hi,a=1.):
        m=ground(f); wash(m*a,c['g'][0])
        for q,t in zip(c['g'][1:],lo): wash(m*a*ss(t-.05,t+.05,v+.35*(1-D)*(not snow))*hi*(.55+.45*D),q)
    for num,(n,s,x,yb,fl,z) in enumerate(put):
        if z and not done: meadow(far,(-.5,.2,.9),.55); done=1
        i,t,m=tree(fn,n,s,x,yb,fl); k=(.34,.50,.62)[z]; ic=c['ink']*(.42+.29*z)+c['haze']*(.58-.29*z) if z<2 else c['ink']
        if not win:
            col=c['leaf'][0]*(t<.36)[...,None]+c['leaf'][1]*((t>=.36)&(t<.66))[...,None]+c['leaf'][2]*(t>=.66)[...,None]; col=np.minimum(G(col.astype(np.float32),.8)*np.array(MIX[season][num%len(MIX[season])],np.float32),255); hz=(.66,.38,.24)[z]; col=col*(1-hz)+c['far'][1]*hz; am=m[...,None]*(.80,.9,.95)[z]; pg=pg*(1-am)+col*am
        pen(i,ic,k); trees.append((x,s,z,yb,n))
    # the near meadow
    meadow(mid,(-.35,.35,1.0),.85)
    # tree shadows, lying to the lower left
    sd=np.zeros((H,W),np.float32)
    for x,s,z,yb,n in trees:
        if z and (win or s>.45): y0=float(yb(np.array(x)))+4; rx=s*(560 if not win else 640); sd=np.maximum(sd,ss(1.,.72,np.hypot((XX-x+rx*(.12 if not win else .22))/rx,(YY-y0-rx*.03)/(rx*.085))+.10*noise(60,16,71)))
    sd*=ground(mid)*(1-inw); wash(sd*.42,{"summer":P3(112,146,92),"spring":P3(134,158,92),"autumn":P3(168,128,88),"bare":P3(172,150,118),"winter":P3(170,186,214)}[season]); pen(ruled(sd*.8,4.5,12,ml=8),c['ink'],.30 if snow else 0)
    # the stream: pale, with the bank's shadow under its far edge and short level strokes that open out towards us
    wash(inw,c['water'][0]); vv=noise(330,12,81,3); wash(inw*ss(.1,.3,vv)*.7,c['water'][1]); sh=inw*cv2.GaussianBlur(np.exp(-run/(5+46*D)).astype(np.float32),(0,0),sigmaX=26,sigmaY=.6); wash(sh*.55,P3(126,150,180) if snow else P3(118,140,128) if not win else P3(128,140,146))
    dens=inw*np.clip(.70*sh*(.6+.4*(vv>-.2))+.26*ss(.45,1.2,vv)+.12*ss(1.,1.6,-vv),0,1); sp=(3.4+12*D).astype(np.float32); pen(lay((H,W),strokes(np.zeros((H,W),np.float32),dens,sp,inw>.5,.13,15,7,.002),(3.4+9*D)*(.04+.34*dens),15,20,S=2),c['ink'],.55)
    # grass, row behind row: pale blades first in each row, dark ones over them, thick in the hollows and thin on the open swells
    r=np.random.RandomState(4); T=[]; y=HY+33.; hz=c['haze']; wet=G((inw>.3).astype(np.float32),1)
    cols=[*BLADE[season],c['ink']] if not snow else [P3(226,206,170),P3(206,178,138),P3(176,140,100),P3(122,92,68),P3(80,64,60)]
    while y<H+75:
        d=min(max((y-HY)/(H-HY),0),1); h=5+74*d**1.05; step=(1.25+3.4*d)*(1.6 if snow else 1); xs=np.arange(0,W,step)+r.uniform(0,step,int(np.ceil(W/step))); ys=y+r.normal(0,h*.16,len(xs)); j=np.clip(ys,0,H-1).astype(int); i=np.clip(xs,0,W-1).astype(int); q=v[j,i]; bk=np.clip(wet[np.clip(j+int(3+16*d),0,H-1),i]+wet[np.clip(j-int(2+8*d),0,H-1),i],0,1)
        p=(.30+.45*ss(-.3,.9,q) if not snow else .02+.30*ss(.7,1.7,n2[j,i]))+.6*bk; ok=(wet[j,i]<.4)&(r.uniform(size=len(xs))<p)&(ys>mid(xs)+1); wind=.34+.22*np.sin(xs/260+y/90)+.12*np.sin(xs/71)
        for x_,y_,q_,b_,w_ in zip(xs[ok],ys[ok],q[ok],bk[ok],wind[ok]):
            k=r.uniform(); dk=.10+.30*max(0,min(1,(q_+.2)/1.3))+.25*b_; kk=4 if k<dk*.55 else 3 if k<dk*1.25 else 2 if k<.62 else 1 if k<.84 else 0; f=(1-d)*.62; g=.86-.36*(1-d) if kk>2 else .8; c0=cols[kk]*(1-f)+hz*f if kk>2 else cols[kk]*(1-f*.4)+c['far'][0]*f*.4; u0=pg[int(min(max(y_,0),H-1)),int(min(x_,W-1))]; c0=c0*g+u0*(1-g)
            T.append((x_,y_,h*r.uniform(.45,1.05)*(1.+.3*b_)*(.8 if snow else 1),w_*r.uniform(.3,1.5)+r.normal(0,.16),(.8+1.9*d)*(1.25 if kk<3 else 1),tuple(float(z) for z in c0)))
        y+=max(1.9,h*.17)
    pg=blades(pg,T)
    if snow:          # drift lines
        dr=ss(.06,.0,np.abs(((n1*1.1+D*7)%1.)-.5))*ground(mid)*(1-inw)*ss(-.2,.7,n2); pen(dr,P3(150,168,200),.42)
    elif season=='summer':            # a few blazing stars and coneflowers, as dabs
        fl=np.zeros((H*2,W*2),np.uint8); fy=fl.copy(); ey=fl.copy(); sm=fl.copy()
        for _ in range(900):
            d=r.uniform(0,1)**1.3; yy=HY+50+(H-HY-50)*d; x=r.uniform(0,W); j=int(yy)
            if wet[min(j,H-1),int(x)]>.02 or noise_at(n2,j,x)<.55: continue
            z=.8+2.6*d; h=6+58*d; k=r.uniform()<.62; ln=r.normal(.12,.08); st=lambda e:(x+e*e*h*ln,yy-h*e)
            for e in np.linspace(0,1,9 if d>.2 else 4)[1:]: a,b=st(e-.1),st(e); cv2.line(sm,(int(a[0]*16),int(a[1]*16)),(int(b[0]*16),int(b[1]*16)),255,1,cv2.LINE_AA,3)
            if k:            # blazing star: a spike of tufts, open from the top down
                for e in np.linspace(.52,1.04,int(5+9*d)):
                    a=st(e); g=z*(1.15-1.1*max(0,e-.8)/.3*.5); cv2.circle(fl,(int((a[0]+r.normal(0,z*.35))*16),int(a[1]*16)),int(g*16),255,-1,cv2.LINE_AA,3)
            else:            # black-eyed Susan: rays round a dark eye
                a=st(1.); 
                for t in np.linspace(0,2*np.pi,9)[:-1]: cv2.line(fy,(int(a[0]*16),int(a[1]*16)),(int((a[0]+z*2.7*np.cos(t))*16),int((a[1]+z*1.2*np.sin(t))*16)),255,max(1,int(z*1.4)),cv2.LINE_AA,3)
                cv2.ellipse(ey,(int(a[0]*16),int((a[1]-z*.3)*16)),(int(z*.9*16),int(z*.75*16)),0,0,360,255,-1,cv2.LINE_AA,3)
        q=lambda a:cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; pen(q(sm),P3(84,104,70),.8); wash(q(fl)*.80,P3(160,126,176)); wash(q(fy)*.90,P3(230,186,78)); pen(q(ey),c['ink'],.8)
    tp=ss(0,330,YY)[...,None]; pg=c['paper']*(1-tp)+pg*tp      # the sky runs out into bare paper
    return pg.clip(0,255).astype(np.uint8)
def noise_at(n,j,x): return n[min(j,H-1),min(int(x),W-1)]
if __name__=='__main__':
    for s in sys.argv[1:] or ['spring','summer','autumn','bare','winter']: a=land(s); cv2.imwrite(f'land-{s}.png',a[...,::-1]); print(s)
