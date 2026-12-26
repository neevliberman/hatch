"""python plants.py out [kind...]: the meadow's plants, three of each, from engraved flowers (eng.py), leaves (mats.py) and stems, blades drawn here."""
import sys; sys.path.insert(0,'/tmp/fl')
from plib import *
import plib as L
GREEN=((150,184,98),(126,166,84),(170,194,108),(110,150,80)); SPRING=((176,204,104),(196,212,124),(150,190,92)); TAN=((222,196,140),(204,172,112),(232,214,168),(186,150,96)); COPPER=((204,124,68),(178,94,54),(222,160,96),(152,84,56))
def clean(n):
    """Keeps the one biggest piece of a cut-out."""
    if n+'*' not in L._e:
        a=art(n).copy(); q,_=nd.label(a[...,3]>.3); s=np.bincount(q.ravel())[1:]; m=nd.binary_dilation(q==1+np.argmax(s),iterations=2); a*=m[...,None]; ys,xs=np.nonzero(m); L._e[n+'*']=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    return n+'*'
def neck(n):
    a=art(n)[...,3]>.4; ys=np.nonzero(a.any(1))[0]; y=ys[-1]-int(.012*len(a)); x=np.nonzero(a[max(0,y-6):y+1].any(0))[0]; return (x.mean()/a.shape[1],y/a.shape[0])
def left(n):
    a=art(n)[...,3]>.4; x=np.nonzero(a.any(0))[0][0]+8; y=np.nonzero(a[:,x-6:x+1].any(1))[0]; return (x/a.shape[1],y.mean()/a.shape[0])
def tan(c,k=1.):  # direction of a stem's end, degrees from upright
    d=c[-1]-c[-6]; return np.rad2deg(np.arctan2(-d[1],d[0]))-90
at=lambda c,t:(lambda q:((q[0]/N-.5)/U,(1-q[1]/N)/U))(c[int(np.clip(t,0,1)*(len(c)-1))])
def flower(p,c,n,size,mode='mid',rot=None,flip=None,**k):
    """Sets a flower on the end of stem c. stem: by its own cut stalk; mid: by its middle."""
    x,y=at(c,1); f=p.r.rand()<.5 if flip is None else flip; r=tan(c)*.7 if rot is None else rot; nk=neck(n) if mode=='stem' else ((.5,.55) if mode=='mid' else mode); p.head(n,x,y,size,rot=r,neck=nk,flip=f,**k)
def pairs(p,c,ts,l,w,src='cherry',up=28,col=1.,bend=.5):
    for i,t in enumerate(ts):
        x,y=at(c,t)
        for s in ((1,-1) if p.r.rand()<.5 else (-1,1)): e=l*p.u(.85,1.1)*(1-.35*t); a=up+p.j(9); p.leaf(x,y+p.j(.004),a if s>0 else 180-a,e,w*e/l,bend=-s*p.u(.4,1.)*bend,src=src,col=col)
def fan(p,n,cols,spread=.1,ang=300,lo=.5,hi=.95,w=.017,droop=.8,cx=0,**k):
    for i in range(n): x=p.j(spread); p.blade(cx+x,-.012,90-x*ang+p.j(9),p.u(lo,hi)*(1-.2*abs(x)/spread),w*p.u(.7,1.2),p.pick(cols),bend=-np.sign(x+p.j(.02))*p.u(.1,1)*droop,**k)
def feet(p,cols=GREEN,n=8,h=.12): p.ground(-.17,.17,n,cols,h)
K={}
def plant(f): K[f.__name__]=f; return f
@plant
def grass(p,v):
    fan(p,34,GREEN,.12,ang=230,lo=.35,hi=.86)
    for i in range(4+v): x=p.j(.05); c=p.stem([(x,0),(x+p.j(.03),.45),(x+(i-2-v/2)*.07+p.j(.03),p.u(.78,.98))],.009,.006,(150,170,104)); spike(p,c)      # June grass: a narrow, silvery spike
def spike(p,c,cols=((226,230,176),(204,214,150),(240,236,194))):
    p.sh=.35
    for t in np.linspace(.76,1.,26): X,Y=at(c,t); s=p.pick((1,-1)); p.blade(X,Y,tan(c)+90+s*p.u(8,30),.040*(1.25-abs(t-.86)*2.6),.014,p.pick(cols),form='lance',edge=.9)
    p.sh=1
@plant
def tuft(p,v): fan(p,46,GREEN,.36,ang=60,lo=.25,hi=.62,w=.02,droop=1.2)
@plant
def drytuft(p,v): fan(p,46,TAN,.36,ang=60,lo=.25,hi=.62,w=.02,droop=1.2)
def flat_straw(p,n=46):
    for i in range(n): s=p.pick((-1,1)); x=p.j(.24)-s*.06; a=p.u(3,40); p.blade(x,p.u(-.01,.05),a if s>0 else 180-a,p.u(.18,.42),.013,p.pick(TAN),bend=-s*p.u(.2,1.))
@plant
def straw(p,v):
    flat_straw(p)
    for i in range(3+v): x=p.j(.14); c=p.stem([(x,0),(x+p.j(.04),.4),(x+p.j(.2),p.u(.6,.98))],.011,.005,p.pick(TAN)); seeds(p,c,TAN)
def seeds(p,c,cols,a=.72,n=11,l=.05):
    for i in range(n): x,y=at(c,a+(1-a)*i/n); p.blade(x,y,tan(c)+90+(28 if i%2 else -28)+p.j(8),l*p.u(.7,1.2),.014,p.pick(cols),form='lance')
@plant
def shoots(p,v):
    flat_straw(p,20)
    for m in range(3): fan(p,10,SPRING,.05,ang=420,lo=.35,hi=(.98,.7,.8)[(m+v)%3],w=.024,droop=.6,cx=(m-1)*.17+p.j(.03))
@plant
def violet(p,v):
    def leaf(x,a,l):
        c=p.stem([(x,0),(x+np.cos(np.deg2rad(a))*l*.55,np.sin(np.deg2rad(a))*l*.62),(x+np.cos(np.deg2rad(a))*l,np.sin(np.deg2rad(a))*l)],.011,.008,GREEN[0]); X,Y=at(c,1)
        for k in range(7): d=(k-3)*21; p.blade(X,Y,a+d,.15*(1-.06*abs(k-3)),.024,p.pick(GREEN),form='lance',bend=-d*.006)
    n=8
    for k in range(n): f=(k+.5)/n; leaf((f-.5)*.1,162-144*f+p.j(5),p.u(.24,.42))
    m=3+v
    for k in range(m): f=(k/(m-1)-.5) if m>1 else 0; c=p.stem([(f*.08,0),(f*.4,.4),(f*.58+p.j(.03),p.u(.6,.88))],.012,.009,(174,186,120)); flower(p,c,'violet%d'%((k+v)%3),.225,rot=p.j(14),col=(1.02,1.0,1.03))
@plant
def shootingstar(p,v):
    S=[(0,.0)] if v!=1 else [(-.02,-.13),(.03,.14)]
    for q in((150,30),(118,62),(166,14),(95,)) if True else ():
        for a in q: p.leaf(0,.0,a+p.j(6),p.u(.27,.34),.095,bend=.35 if a>90 else -.35,src='milk',col=(1.25,1.22,1.05),trim=(.02,1.))
    for i,(x,d) in enumerate(S): c=p.stem([(x,0),(x+d*.5,.4),(x+d,.64-.08*i)],.015,.0125,(140,92,66)); flower(p,c,'shootingstar0',.36 if i==0 else .31,'stem')
@plant
def alexanders(p,v):
    feet(p)
    H=[(-.2,.7),(.03,.9),(.22,.66)][:2+v%2] if v else [(-.13,.88),(.17,.72)]
    for i,(x,h) in enumerate(H):
        c=p.stem([(x*.2,0),(x*.5,h*.5),(x,h)],.018,.011,GREEN[1])
        for t in(.25,.5): 
            X,Y=at(c,t); s=1 if (x>0)^(t>.3) else -1
            c2=p.stem([(X,Y),(X+s*.07,Y+.04),(X+s*.13,Y+.05)],.007,.005,GREEN[1])
            for a in(60,20,-28): p.leaf(X+s*.12,Y+.05,a if s>0 else 180-a,.15,.068,bend=-s*.2)
        flower(p,c,'alexanders0',.31,(.52,.50),rot=p.j(8),flip=bool((i+v)%2),col=(1.14,1.08,.75))
@plant
def phlox(p,v):
    feet(p); C=((1.04,1.,1.04),(1.18,.96,.98),(1.12,1.,1.04))[v]
    for i,(x,h) in enumerate([(-.2,.74),(.19,.70),(0,.86)][:3 if v!=2 else 2]): c=p.stem([(x*.25,0),(x*.6,h*.5),(x,h)],.013,.009,GREEN[1]); pairs(p,c,(.16,.32,.48,.64,.80),.17,.034,up=34); X,Y=at(c,1); r=p.j(30); f=bool(i%2); p.head('phlox1',X,Y,.25,rot=r,neck=(.5,.5),flip=f,col=C); p.head('phlox1',X+p.j(.012),Y+.02,.17,rot=r+140+p.j(20),neck=(.40,.42),flip=not f,col=[min(1.25,q*1.05) for q in C])
@plant
def lupine(p,v):
    feet(p)
    def palm(x,y,s,sq):
        for k in range(9): a=k*40+p.j(5)+90; r=np.deg2rad(a); l=s*np.hypot(np.cos(r),np.sin(r)*sq); p.leaf(x,y,np.rad2deg(np.arctan2(np.sin(r)*sq,np.cos(r))),l,.042*(.7+.3*sq),bend=p.j(.2),col=(.95,1.02,.95))
    for i,(x,y) in enumerate([(-.28,.26),(.28,.33),(-.2,.45),(.2,.17)]): X=x+p.j(.03); Y=y+p.j(.04); p.stem([(0,.02+.03*i),(X*.6,Y*.5),(X,Y)],.008,.006,GREEN[1]); palm(X,Y,.14,.72)
    for i,(x,h) in enumerate([(0,.56),(.17,.42)][:1+(v==1)]): c=p.stem([(0,0),(x*.4,h*.5),(x,h)],.02,.014,(132,150,96)); n=clean('lupine%d'%((v+i)%3)); flower(p,c,n,.48,'stem',col=(1.08,1.08,1.12))
@plant
def spiderwort(p,v):
    G=((116,152,100),(134,168,112),(100,138,92))
    for a,l in((158,.42),(24,.4),(140,.36),(40,.38)): p.blade(0,0,a+p.j(6),l,.034,p.pick(G),bend=.9 if a>90 else -.9)
    for i,(x,h) in enumerate([(-.2,.84),(.18,.74)]):
        c=p.stem([(x*.1,0),(x*.35,h*.45),(x,h)],.018,.012,G[1])
        for t in(.3,.58): X,Y=at(c,t); s=1 if (i+(t>.5))%2 else -1; p.blade(X,Y,48 if s>0 else 132,.34,.03,p.pick(G),bend=-s*1.5)
        X,Y=at(c,1)
        for a in(160,20): p.blade(X,Y-.01,a,.2,.024,p.pick(G),bend=1. if a>90 else -1.)
        for a in(-70,-105,-140,-40,100): r=np.deg2rad(a); p.blade(X,Y,a,.055,.024,(140,150,130),form='lance')
        if (i+v)%2: flower(p,c,'spiderwort1',.16,(.42,.48),rot=p.j(20)); p.head('spiderwort2',X+.07,Y+.055,.14,neck=(.5,.45))
        else: flower(p,c,'spiderwort0',.18,(.5,.55),rot=p.j(20))
@plant
def palecone(p,v):
    fan(p,12,GREEN[:2]+GREEN[3:],.07,ang=620,lo=.24,hi=.46,w=.032,droop=.5)
    H=[(-.18,.84),(.17,.66),(.02,.93)][:(2,3,2)[v]]
    for i,(x,h) in enumerate(H): c=p.stem([(x*.1,0),(x*.45,h*.5),(x,h)],.014,.010,(140,150,96)); k=(i+v)%3; flower(p,c,'palecone%d'%k,.29,[(.5,.18),(.5,.3),(.5,.25)][k],rot=tan(c)*.5)
@plant
def milkweed(p,v):
    feet(p)
    for x,h in ([(0,.93)] if v!=1 else [(.17,.72),(-.08,.92)]):
        c=p.stem([(x*.5,0),(x*.75,h*.5),(x,h)],.026,.018,(150,172,118))
        for i,t in enumerate((.14,.32,.50,.68,.86)):
            X,Y=at(c,t); l=.30*(1-.45*t)*(1 if h>.8 else .8)
            for s in(1,-1): p.leaf(X,Y,(16+34*t if s>0 else 164-34*t)+p.j(6),l,l*.46,bend=-s*p.u(.1,.5),src='milk',col=(1.18,1.2,1.12))
            if t>.6 and h>.8 or t>.8: 
                for s in(1,-1): p.head('milkweed%d'%((i+(s>0)+v)%2),X+s*.085,Y+.055,.165,rot=p.j(30),neck=(.5,.5),col=(1.18,1.05,1.12))
        flower(p,c,'milkweed%d'%(v%2),.16,(.5,.5),col=(1.18,1.05,1.12))
@plant
def coneflower(p,v):
    feet(p); p.leaf(0,.01,160,.3,.12,bend=.3); p.leaf(0,.01,22,.32,.12,bend=-.3)
    for i,(x,h) in enumerate([(-.21,.72),(.2,.62),(.02,.9)][:3 if v!=1 else 2]):
        c=p.stem([(x*.2,0),(x*.55,h*.5),(x,h)],.016,.012,(142,160,92))
        for t in(.28,.5,.68): X,Y=at(c,t); s=1 if (int(t*10)+i)%2 else -1; p.leaf(X,Y,40 if s>0 else 140,.21*(1.1-.6*t),.08*(1.1-.6*t),bend=-s*.7)
        k=(i+v)%3+1; n='coneflower%d'%k; n=clean(n) if k==2 else n; flower(p,c,n,.29,[(.5,.55),(.5,.42),(.5,.45)][k-1],rot=p.j(9))
@plant
def bergamot(p,v):
    feet(p)
    for i,(x,h) in enumerate([(-.2,.72),(.2,.78),(0,.9)][:3 if v else 2]):
        h=h if (i+v)%2 else h-.24
        c=p.stem([(x*.2,0),(x*.55,h*.5),(x,h)],.013,.009,(146,146,104)); pairs(p,c,(.2,.38,.56,.74),.18,.062,up=24,col=(.98,1.02,1.0)); X,Y=at(c,1)
        if (i+v)%2: flower(p,c,'bergamot2',.27,(.5,.62),col=(1.05,1.02,1.1))
        else: flower(p,c,'bergamot0',.40,'stem',col=(1.05,1.02,1.05))
@plant
def susan(p,v):
    feet(p)
    for a in(155,28,125,60): p.leaf(0,.0,a,.26,.075,bend=.3 if a>90 else -.3)
    for i,(x,h) in enumerate([(-.24,.70),(.23,.66),(.0,.88),(.12,.50)][:3+(v==1)]): c=p.stem([(x*.2,0),(x*.55,h*.5),(x,h)],.013,.010,(150,160,92)); X,Y=at(c,.45); p.leaf(X,Y,50 if i%2 else 130,.17,.045,bend=.3 if i%2==0 else -.3); k=(i+v)%2; flower(p,c,'susan%d'%k,.26,'mid' if k==0 else (.52,.42),rot=p.j(40) if k==0 else p.j(10))
@plant
def compass(p,v):
    G=((122,150,86),(108,138,78),(136,160,94))
    for a in ((62,122,80) if v!=1 else (58,102,126)):           # stiff upright leaves, cut nearly to the midrib into narrow lobes
        a+=p.j(5); r=np.deg2rad(a); l=p.u(.40,.50); c=p.stem([(0,0),(np.cos(r)*l*.5,np.sin(r)*l*.52),(np.cos(r)*l*.95,np.sin(r)*l)],.026,.008,G[1])
        for t in np.linspace(.30,.97,6):
            X,Y=at(c,t); d=tan(c)+90; q0=.17*np.sin(np.pi*np.clip(t*.92,0,1))**.6+.035
            for q in(1,-1):
                X2,Y2=p.blade(X,Y,d+q*46,q0,.021,p.pick(G),bend=-q*.45)
                if t<.6: p.blade(X+(X2-X)*.5,Y+(Y2-Y)*.5,d+q*74,q0*.34,.014,p.pick(G),bend=-q*.4)
    c=p.stem([(0,0),(.02,.5),(p.j(.05),.93)],.024,.012,(150,160,96)); side=1 if v%2 else -1
    for i,t in enumerate((.47,.55,.61,.70,.79,.86,.93,1.)):
        X,Y=at(c,t+p.j(.012)); side=-side if p.r.rand()<.8 else side; L_=p.u(.045,.10) if t<.98 else 0; X2,Y2=X+side*L_,Y+p.u(.01,.035); p.stem([(X,Y-.015),(X+side*L_*.6,Y-.004),(X2,Y2)],.009,.008,GREEN[1]); k=(i*2+v)%3; z=p.u(.125,.185)
        if t>.9 and t<.98: p.blade(X2,Y2-.02,80,.05,.035,(138,156,92),form='lance'); p.blade(X2,Y2-.02,105,.045,.03,(128,146,84),form='lance'); continue
        p.head('compass%d'%k,X2,Y2+(.0 if k else .02),z,rot=p.j(60) if k else p.j(14),neck=(.5,.5),col=(1.12,1.04,.6) if k==2 else (1.12,1.1,.6))
@plant
def blazingstar(p,v):
    for x,h in ([(-.09,.97),(.15,.78)] if v!=1 else [(0,.97)]):
        c=p.stem([(x*.3,0),(x*.6,h*.5),(x,h-.12)],.014,.010,(140,160,96))
        for t in np.linspace(.04,.66,34): X,Y=at(c,t); s=1 if p.r.rand()<.5 else -1; a=p.u(18,52); p.blade(X,Y,a if s>0 else 180-a,.21*(1.15-t)*p.u(.8,1.1),.012,p.pick(GREEN),bend=-s*.5)
        X,Y=at(c,.60); d=tan(c); r=np.deg2rad(d+90); B=h*.36; C=(1.22,1.08,1.22)     # opens from the top down: buds below, flowers above
        n=clean('blazingstar1'); p.head(n,X-np.cos(r)*.03,Y-np.sin(r)*.03,h*.30,rot=d,neck=(.5,.98),col=(1.15,1.1,1.1))
        p.head(clean('blazingstar2'),X+np.cos(r)*h*.10,Y+np.sin(r)*h*.10,h*.25,rot=d,neck=(.5,.97),col=C); p.head(clean('blazingstar0'),X+np.cos(r)*h*.27,Y+np.sin(r)*h*.27,h*.145,rot=d,neck=(.5,.95),col=C)
@plant
def bigbluestem(p,v):
    fan(p,26,GREEN[:3]+((172,130,92),),.1,ang=520,lo=.3,hi=.62,w=.016,droop=1.)
    for i in range(5+v%2): x=(i-2.5)*.11+p.j(.03); h=p.u(.64,.8); c=p.stem([(x*.2,0),(x*.55,h*.5),(x,h)],.010,.006,(168,112,88)); X,Y=at(c,.55); p.blade(X,Y,60 if x>0 else 120,.24,.013,p.pick(GREEN),bend=1. if x<0 else -1.); k=(i+v)%2; flower(p,c,clean('bigbluestem0'),.26,'stem',rot=tan(c),flip=False,col=(1.25,1.02,1.)) if k==0 else flower(p,c,clean('bigbluestem2'),.24,left(clean('bigbluestem2')),rot=tan(c)+74,flip=False,col=(1.2,1.0,1.05))
@plant
def goldenrod(p,v):
    feet(p)
    for i,(x,h) in enumerate([(-.15,.54),(.13,.62)] if v!=1 else [(.0,.62)]):
        c=p.stem([(x*.3,0),(x*.7,h*.5),(x,h)],.016,.012,(150,150,88))
        for t in np.linspace(.10,.98,17): X,Y=at(c,t); s=1 if int(t*100)%2 else -1; s=p.pick((1,-1)); p.leaf(X,Y,(22+20*t if s>0 else 158-20*t)+p.j(8),.20*(1-.3*t),.029*(1-.3*t),bend=-s*p.u(.2,.7),col=(1.,1.,.95) if t>.2 else (1.3,1.05,.8))
        flower(p,c,clean('goldenrodN'),.46 if i==0 else .38,(.557,.885),flip=bool((i+v)%2),rot=p.j(6),col=(1.10,1.08,.95))
@plant
def aster(p,v):
    feet(p)
    for i,(x,h) in enumerate([(-.17,.70),(.17,.66),(0,.80)]):
        c=p.stem([(x*.2,0),(x*.6,h*.5),(x,h)],.015,.010,(136,120,88))
        for t in np.linspace(.12,.92,13): X,Y=at(c,t); s=p.pick((1,-1)); p.leaf(X,Y,(30 if s>0 else 150)+p.j(14),.13,.026,bend=-s*.5,col=(.98,1.,.95) if t>.2 else (1.3,1.05,.8))
        X,Y=at(c,1)
        for j,(dx,dy) in enumerate(((-.085,-.05),(.09,-.03),(-.03,.06),(.05,.045))): p.stem([(X,Y-.06),(X+dx*.6,Y+dy*.5-.02),(X+dx,Y+dy)],.007,.005,(136,120,88)); k=(i+j+v)%3; p.head('aster2',X+dx,Y+dy,.135,rot=p.j(170),neck=(.5,.55),col=((1.,1.,1.12),(.9,.95,1.2),(1.06,1.,1.05))[k])
def fluff(p,c):
    """Little bluestem gone to seed: thin side stalks, each with a few white tufts."""
    for t in np.linspace(.48,.98,7):
        X,Y=at(c,t+p.j(.02)); s=p.pick((1,-1)); d=p.stem([(X,Y),(X+s*.018,Y+.045),(X+s*p.u(.025,.05),Y+p.u(.075,.10))],.004,.003,p.pick(COPPER))
        for u in(.4,.6,.8,1.):
            x,y=at(d,u)
            p.sh=.12; [p.blade(x,y,tan(d)+90+s*p.u(-20,80),p.u(.018,.034),.0062,(255,251,243),bend=p.j(.6),shade=0,edge=.42) for _ in range(6)]; p.sh=1
@plant
def copper(p,v):
    fan(p,44,COPPER,.11,ang=430,lo=.35,hi=.78,w=.015,droop=.6)
    for i in range(7): x=(i-3)*.09+p.j(.02); c=p.stem([(x*.3,0),(x*.6,.45),(x,p.u(.8,1.))],.008,.004,p.pick(COPPER)); fluff(p,c)
def run(a):
    k,v,out=a; cv2.setNumThreads(1)
    try: p=Plant(hash_(k)*7+v*31+1); K[k](p,v); shot(p,f'{out}/{k}{v}.webp'); print(k,v,flush=True)
    except Exception: import traceback; print('ERR',k,traceback.format_exc()[-900:],flush=True)
def curls(p,c,ts,col=(1.42,.96,1.32),l=.12):
    for i,t in enumerate(ts): X,Y=at(c,t+p.j(.03)); s=p.pick((1,-1)); a=p.u(-10,35); p.leaf(X,Y,a if s>0 else 180-a,l*p.u(.7,1.3),.022,bend=-s*p.u(.9,2.1),col=col)
def fade(n,c=(1.28,1.06,.80),k=.9):
    """A flower gone dry: the same drawing with its colour drained to tan."""
    q=n+'~'
    if q not in L._e: a=art(n).copy(); g=a[...,:3]@np.array([.35,.55,.10],np.float32); a[...,:3]=np.minimum(a[...,:3]*(1-k)+g[...,None]*np.array(c,np.float32)*k,a[...,3:]*255); L._e[q]=a
    return q
@plant
def pods(p,v):
    feet(p,TAN)
    for x,h in ([(.0,.74)] if v!=1 else [(-.15,.76),(.17,.46)]):
        c=p.stem([(x*.4,0),(x*.7,h*.5),(x,h)],.024,.014,(178,156,122)); curls(p,c,(.28,.45),l=.17)
        for i,(t,s,z) in enumerate(((.60,-1,.27),(1.,1,.26)) if h>.5 else ((1.,-1,.25),)):
            s=s if v!=2 else -s; X,Y=at(c,t); X2,Y2=X+s*.055,Y+.035; p.stem([(X,Y-.02),(X+s*.04,Y),(X2,Y2)],.011,.009,(170,146,112)); k=(2,1,3)[(i+v+(x>0))%3]; n=clean('pods%d'%k)
            p.head(n,X2,Y2-.01,z*(1.15 if k==2 else 1),rot=(0,-12*s,-30*s,8*s)[k],neck=neck(n) if k==1 else (.80,.30) if k==2 else (.72,.80),flip=(s>0) if k==2 else (s<0) if k==3 else None,col=(1.06,1.03,.97) if k!=2 else (1.14,1.12,1.08))
@plant
def seedhead(p,v,cap=False):
    feet(p,TAN)
    for i,(x,h) in enumerate([(-.19,.72),(.19,.62),(.02,.90)][:3 if v!=2 else 2]): c=p.stem([(x*.2,0),(x*.55,h*.5),(x,h)],.013,.010,(160,130,96)); curls(p,c,(.3,.46,.6),l=.10); k=(i+v)%2*2; flower(p,c,clean('snowhead'),.21,(.6,.42),rot=p.j(6)) if cap else flower(p,c,clean('seedhead%d'%k),(.15,.15,.23)[k],((.5,.5),(.5,.6),(.52,.45))[k])
@plant
def snowcap(p,v): seedhead(p,v,True)
@plant
def stalks(p,v):
    feet(p,TAN)
    for i,(x,h) in enumerate([(-.16,.56),(.14,.62)] if v!=1 else [(0,.60),(.2,.44)]): c=p.stem([(x*.3,0),(x*.7,h*.5),(x,h)],.014,.010,(168,142,106)); curls(p,c,(.18,.33,.44,.62,.8),l=.12); flower(p,c,clean(fade('goldenrod%d'%((i+v)%3))),.40,'stem')
@plant
def bluestem(p,v): copper(p,v)
@plant
def twigs(p,v):
    R=((168,78,60),(150,66,54),(186,92,68))
    for x,d,h,n in((-.05,-.2,.76,3),(.04,.23,.82,3),(0,.03,.97,4),(.02,-.1,.6,2)):
        c=p.stem([(x,0),(x+d*.4,h*.5),(x+d,h)],.02,.006,p.pick(R))
        for k in range(n):
            for s in(1,-1):
                t=.34+k*.15+p.j(.06)
                if p.r.rand()<.14: continue
                X,Y=at(c,t); l=(.19-k*.025)*p.u(.8,1.3); e=p.stem([(X,Y),(X+s*l*.45,Y+l*p.u(.45,.75)),(X+s*l*p.u(.6,.95),Y+l*p.u(1.1,1.6))],.010,.004,p.pick(R)); q=at(e,1); p.blade(*q,tan(e)+90,.035,.013,(116,60,48),form='lance')
                for u in(.35,.62): q=at(e,u); p.blade(*q,tan(e)+90+s*30,.025,.010,(116,60,48),form='lance')
        q=at(c,1); p.blade(*q,tan(c)+90,.04,.014,(116,60,48),form='lance')
hash_=lambda s: sum((i+1)*ord(c) for i,c in enumerate(s))
if __name__=='__main__':
    import os; from multiprocessing import Pool
    out=sys.argv[1]; os.makedirs(out,exist_ok=True); J=[(k,v,out) for k in (sys.argv[2:] or K) for v in range(3)]
    with Pool(4) as P: P.map(run,J,chunksize=1)
