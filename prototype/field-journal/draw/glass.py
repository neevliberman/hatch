"""Clear wings drawn from vein maps: bees and wasps from the traced wings of Exo's bumble bee (same plan of cells), flies from the hover fly plan (three cross-veins, the false vein, one pair)."""
import json,cv2,numpy as np, engrave as E, legs as L
G=json.load(open('/tmp/exo33/species/common-eastern-bumble-bee/geo.json'))
def bee(k):
    o=np.array(G[k]['outline']).reshape(-1,2); R=o[:,0].max(); f=lambda a: (np.array(a).reshape(-1,2)-[0,.2])/R
    return f(G[k]['outline']),[(f(v['at']),v['width']) for v in G[k]['veins']]
def honey():
    """A honey bee's front wing: the long narrow cell under the leading edge and the third cell leaning far out, which no bumble bee has."""
    from scipy.interpolate import splprep,splev
    def s(p,c=0):
        p=np.array(p+(p[:1] if c else []),float)
        if len(p)<3: return p
        t,_=splprep(p.T,s=0,k=min(3,len(p)-1),per=c); return np.array(splev(np.linspace(0,1,80),t)).T
    o=[(0,.03),(.15,.062),(.35,.09),(.5,.108),(.64,.118),(.78,.108),(.9,.06),(.975,-.01),(1,-.08),(.97,-.155),(.88,-.215),(.74,-.245),(.6,-.24),(.44,-.205),(.27,-.135),(.12,-.06),(.02,-.02)]
    v=[([(0,.02),(.15,.055),(.35,.082),(.5,.098),(.64,.108)],.17),([(.64,.108),(.78,.099),(.88,.062),(.925,.036)],.08),([(.565,.102),(.60,.098),(.64,.106)],.24),([(.02,.0),(.18,.018),(.35,.022)],.12),([(.02,-.012),(.18,-.05),(.32,-.105),(.41,-.158)],.11),
       ([(.35,.022),(.41,.045),(.465,.092)],.10),([(.35,.022),(.44,-.018),(.53,-.062),(.60,-.108)],.09),([(.36,.017),(.352,-.045),(.345,-.115)],.09),([(.41,-.158),(.50,-.162),(.585,-.158),(.60,-.108)],.08),([(.41,-.158),(.42,-.198)],.05),([(.585,-.158),(.60,-.235)],.04),
       ([(.425,.055),(.49,.018),(.555,-.006),(.64,-.026),(.72,-.043),(.775,-.052)],.09),([(.545,-.004),(.53,-.062)],.08),([(.60,-.108),(.655,-.098),(.70,-.075),(.715,-.043)],.08),([(.60,-.108),(.68,-.145),(.735,-.24)],.04),
       ([(.625,.104),(.655,.066)],.09),([(.655,.066),(.72,.052),(.82,.046),(.925,.036)],.09),([(.655,.066),(.60,.035),(.575,-.010)],.08),([(.70,.056),(.665,.015),(.655,-.03)],.08),([(.865,.043),(.835,.012),(.80,-.02),(.775,-.052)],.08)]
    return s(o,1),[(s(a),w) for a,w in v]
def fly(cell=1):
    o=[(0,.03),(.2,.085),(.45,.125),(.7,.125),(.9,.075),(1,-.02),(.97,-.12),(.85,-.2),(.65,-.255),(.45,-.265),(.28,-.24),(.17,-.19),(.13,-.13),(.08,-.1),(.02,-.04)]
    v=[([(0,.02),(.2,.085),(.45,.125),(.7,.125),(.9,.075),(.985,.02)],.13),([(.05,.01),(.25,.075),(.5,.108)],.08),([(.08,0),(.35,.06),(.62,.09),(.8,.105)],.08),([(.2,.02),(.45,.03),(.7,.05),(.97,.0)],.08),([(.06,-.02),(.3,-.035),(.55,-.045),(.75,-.03),(.9,-.03)],.07),([(.06,-.02),(.3,-.06),(.55,-.115),(.78,-.125)],.07),([(.78,-.125),(.84,-.08),(.9,-.03)],.07),([(.47,.028),(.46,-.042)],.07),([(.58,-.12),(.64,-.045)],.06),([(.05,-.04),(.25,-.1),(.42,-.175),(.4,-.255)],.06),([(.3,-.062),(.42,-.17)],.06),([(.15,-.005),(.4,-.0),(.62,.0)],.03)]
    from scipy.interpolate import splprep,splev
    def sp(p,c=0):
        p=np.array(p+(p[:1] if c else []),float)
        if len(p)<3: return p
        t,_=splprep(p.T,s=0,k=min(3,len(p)-1),per=c); return np.array(splev(np.linspace(0,1,80),t)).T
    return sp(o,1),[(sp(a),w) for a,w in v]
def beefly():
    o,v=fly(); o=o*[1,.86]; return o,[(a*[1,.86],w) for a,w in v]
def damsel(broad=0):
    """A damselfly's wing: a narrow stalk, the nodus a third out, long veins that fork, many small cross-veins."""
    R=np.random.RandomState(3); t=np.linspace(0,1,90); k=(1-np.exp(-t*(7 if broad else 3.4)))*np.sqrt(np.clip(1-((t-.62)/.385).clip(0)**2.6,0,1)); W=.30 if broad else .185
    up=.022+(.32*W)*k*(.5+.5*t)*np.sqrt(np.clip(1-((t-.7)/.31).clip(0)**3,0,1)); dn=-.022-(.68*W)*k; e=t>.985; m=(up[-1]+dn[-1])/2; up[e]=np.linspace(up[~e][-1],m,e.sum()+1)[1:]; dn[e]=np.linspace(dn[~e][-1],m,e.sum()+1)[1:]
    at=lambda x,f: (x,np.interp(x,t,dn)+(np.interp(x,t,up)-np.interp(x,t,dn))*f); o=[at(x,1) for x in t]+[at(x,0) for x in t[::-1]]; v=[([at(x,1) for x in t],.1),([at(x,0) for x in t],.05)]
    F=[(.90,.0,1.),(.79,.0,.985),(.68,.10,.97),(.60,.34,.965),(.51,.0,.955),(.42,.38,.94),(.33,.05,.92),(.24,.42,.88),(.15,.14,.80),(.08,.5,.72)]+([(.73,.5,.98),(.46,.55,.95),(.29,.6,.9),(.12,.55,.8)] if broad else [])
    F=sorted(F,reverse=True); w=lambda f,a,b: [at(x,f+(.10*(1-((x-a)/(b-a)))**2 if a>.05 else 0)) for x in np.linspace(a,b,40)]
    for f,a,b in F: v.append((w(f,a,b),.055 if f>.7 or a<.1 else .035))
    rows=[(1.,0,1.)]+F+[(0.,0,.98)]
    for (f1,a1,b1),(f2,a2,b2) in zip(rows,rows[1:]):
        x=max(a1,a2,.08)+.02
        while x<min(b1,b2)-.01: j=R.uniform(-.004,.004); v.append(([at(x+j,f1),at(x-j*.5,f2)],.028)); x+=(.024 if broad else .036)*R.uniform(.85,1.2)
    v.append(([at(.335,1),at(.345,.6)],.09))
    if not broad: v.append(([at(.868,.945),at(.905,.945)],.55))
    return o,v
def cic():
    """A dog-day cicada's front wing, traced from a living one (iNaturalist 149762889)."""
    f=lambda p: (np.array(p,float)-[140,122])/[975,-975]
    from scipy.interpolate import splprep,splev
    def s(p):
        p=f(p)
        if len(p)<3: return p
        c,_=splprep(p.T,s=0,k=min(3,len(p)-1)); return np.array(splev(np.linspace(0,1,60),c)).T
    lead=[(140,122),(250,104),(400,100),(520,116),(700,150),(850,185),(960,225),(1040,275),(1100,325),(1115,350)]; back=[(1115,350),(1085,390),(1000,430),(870,475),(740,512),(600,532),(480,537),(380,528),(300,490),(230,462),(170,425),(140,340),(135,240),(140,122)]
    v=[(lead,.16),([(140,122),(250,110),(400,112),(430,125)],.42),([(430,125),(560,135),(720,170),(850,195),(960,230)],.2),([(140,150),(150,200),(185,230)],.10),([(185,230),(245,210),(305,195),(350,160),(400,140),(430,130)],.10),([(185,230),(235,262),(350,296),(460,325)],.10),([(305,195),(420,212),(520,228),(590,252)],.09),([(430,138),(560,175),(690,215),(790,238),(840,248)],.10),([(735,175),(800,205),(840,248),(910,288),(970,330),(1002,390)],.09),([(805,205),(880,212),(950,250),(1010,285),(1055,303)],.08),
     ([(690,215),(715,240),(723,262)],.22),([(808,208),(825,228),(840,248)],.22),([(590,252),(650,250),(723,262)],.09),([(723,262),(800,300),(880,350),(928,418)],.08),([(590,252),(603,275),(590,300),(565,328)],.09),([(603,275),(700,315),(800,365),(857,442)],.08),([(565,328),(510,318),(462,326)],.09),([(565,328),(660,375),(740,420),(785,466)],.08),([(462,326),(475,350),(492,378)],.09),([(492,378),(560,405),(630,440),(674,490)],.08),([(492,378),(430,392),(397,418)],.09),([(397,418),(440,455),(500,480),(538,505)],.08),([(397,418),(330,408),(263,406)],.09),([(263,406),(262,440),(240,465)],.09),([(263,406),(220,372),(180,350),(140,330)],.10),([(150,405),(200,440),(240,465),(330,490),(430,510),(538,505)],.10),
     ([(538,505),(610,510),(674,490),(730,488),(785,466),(822,462),(857,442),(895,436),(928,418),(970,410),(1002,390),(1050,378),(1078,345),(1060,300),(1010,255),(960,228)],.08)]
    return np.r_[s(lead),s(back)],[(s(p),w) for p,w in v]
KIND=dict(A=honey,Z=damsel,J=lambda:damsel(1),C=cic,F=lambda:bee('F'),H=lambda:bee('H'),D=fly,B=beefly)
def wing(shape,X,parts,tint='#d9d4c4',alpha=.26,vein='#3a2c22',dark=None,U=1):
    """parts: (kind, root (x, y) in body units, length, degrees below straight out, depth). X: body units -> pixels."""
    from leg import rgb
    H,W=shape; Q=2; layer=np.zeros((H,W,4),np.float32); pen=np.zeros((H,W,4),np.float32); pen[...,:3]=[68,65,70]; tc,vc=[np.array(rgb(q),np.float32) for q in (tint,vein)]
    for kind,root,Ln,deg,dep in parts[::-1]:
        o,vs=KIND[kind](); a=np.radians(-deg); R=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
        T=lambda p: np.array([X(q) for q in ((np.array(p)*[1,dep])@R.T*Ln+root)]); pt=lambda p: np.round(T(p)*Q*16).astype(np.int32)
        m=np.zeros((H*Q,W*Q),np.uint8); cv2.fillPoly(m,[pt(o)],255,cv2.LINE_AA,4); ln=np.zeros_like(m); wd=np.zeros_like(m)
        for p,w in vs: cv2.polylines(ln,[pt(p)],False,255,max(1,int(round(w*17*Ln*U/400*Q))),cv2.LINE_AA,4)
        cv2.polylines(wd,[pt(o)],True,255,int(1.3*Q),cv2.LINE_AA,4); f=lambda q: cv2.resize(q,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; m,ln,wd=f(m),f(ln),f(wd)
        yy,xx=np.mgrid[0:H,0:W].astype(np.float32); root_=T([(0,0)])[0]; tip=T([(1,0)])[0]; t=np.clip(((xx-root_[0])*(tip-root_)[0]+(yy-root_[1])*(tip-root_)[1])/((tip-root_)**2).sum(),0,1); al=np.full((H,W),alpha,np.float32)
        if dark: dc,a0,a1,lo,hi=dark; k=E.ss(lo,hi,t)
        else: k=0*t
        w_=.06*np.sin((xx+yy*1.7)/(.10*U))+.0; al=al+w_*alpha*2; colr=tc*np.ones((H,W,3)); 
        if dark: colr=colr*(1-k[...,None])+np.array(rgb(dc))*k[...,None]; al=al*(1-k)+(a0+(a1-a0)*t)*k
        hz=E.hatch(m>.5,np.zeros((H,W),np.float32),np.where(m>.5,.16+.5*al*(.4+.6*t),0),6.5,0,.9,3)*m
        w=np.dstack([colr,m*al*255]); w=L.over(np.dstack([vc*np.ones((H,W,3)),hz*.38*255]),w); w=L.over(np.dstack([vc*np.ones((H,W,3)),np.maximum(ln*m*.88,wd*.9)*255]),w); layer=L.over(w,layer); pa=np.maximum(np.maximum(ln*m*.55,wd*.75),hz*.32*(1 if al.mean()<.4 else 1.5)); pen[...,3]=np.maximum(pen[...,3]*(1-m*.35),pa*255)
    h=(np.arange(W)>=W/2)[None]; g=lambda q: np.dstack([q[...,:3],q[...,3]*h]); return g(layer),g(pen)
