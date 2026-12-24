"""python section.py out: the winter scene behind the beds (beds.py), one long section: a wood, a meadow and a pond, from twigs to deep soil.
Writes section.webp (no snow), section-snow.webp (snow and ice, laid over it by the day) and section.json (its box and every place to sleep).
Everything is in meadow units; the ground line is y = 0."""
import sys,os,json,cv2,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from places import draw,tone,find,INK,R,leaf
P=350; X0,X1,Y0,Y1=-6.2,5.2,-2.95,2.62; W,H=int((X1-X0)*P),int((Y1-Y0)*P); r=R(7)
g=lambda x: .05*np.sin(np.asarray(x)*1.1+.4)+.02*np.sin(np.asarray(x)*3.1+1)
px=lambda pts: np.array([((x-X0)*P,(Y1-y)*P) for x,y in pts],np.float32)
# ---- where they sleep: kind, x, y
SL=[]
def slots(kind,xs,ys,jx=.03,jy=.02,brick=0,step=.055):
    for n,y in enumerate(ys):
        for k,x in enumerate(xs): SL.append((kind,round(float(x+(n%2)*brick+r.uniform(-jx,jx)),3),round(float(y+(step if k%2 else -step)+r.uniform(-jy,jy)),3)))   # neighbours stand high and low, so their names pass each other
TR=[(-1.08,1.0),(-3.75,1.1)]                                                     # trunks: middle, width
for x,w in TR: slots('bark',(x-.24,x+.24),(.55,1.02,1.49,1.96),.012,.012,0,.115); SL+=[('bark',x-.24,2.36),('bark',x+.24,2.44)]
LG=[(-.34,1.18,.98),(-3.04,-1.72,.54)]                                           # logs: from, to, thickness
for a,b,t in LG: slots('wood',np.linspace(a+.25,b-.25,3),(.78,.35) if t>.6 else (.33,),.01,.01,0,.03)
BR=[[(-.75,1.42),(-.2,1.62),(.45,1.74),(1.0,1.70),(1.55,1.80)],[(-3.4,1.50),(-2.95,1.72),(-2.4,1.80),(-1.85,1.92)],[(-4.1,1.45),(-4.6,1.72),(-5.2,1.80),(-5.75,1.95)]]
TW=[(-.05,0),(.52,0),(1.12,0),(-2.85,1),(-2.25,1),(-4.72,2),(-5.35,2)]
at=lambda b,x: float(np.interp(x,*zip(*sorted(BR[b]))))
for x,b in TW: SL.append(('twig',x,round(at(b,x),3)))
ST=[(1.46,.32),(1.72,.86),(1.98,.32),(2.24,.86),(2.50,.32),(2.76,.86),(3.0,.32)]; SL+= [('stem',x,y) for x,y in ST]
wood_x=np.arange(-5.86,-.7,.5); mead_x=np.arange(-.36,2.9,.5)
slots('leafwood',wood_x,(-.27,-.79,-1.31),brick=.12); slots('leafmead',mead_x,(-.27,),); slots('leafmead',mead_x[:3],(-.79,),brick=.12)
slots('soil',wood_x,(-1.83,-2.34),brick=.12); slots('soil',mead_x[3:],(-.79,),brick=.12); slots('soil',mead_x,(-1.31,-1.83,-2.34),brick=.12)
slots('pond',np.arange(3.62,5.1,.47),(-.36,-.87,-1.38,-1.88),.04,.05)
# ---- drawing
I=np.zeros((H,W,4),np.float32); SN=I.copy()
def lay(t,box=(0,0),on=None):
    on=I if on is None else on; x,y=box; h,w=t.shape[:2]; a0,b0=max(0,-x),max(0,-y); x,y=max(x,0),max(y,0); t=t[b0:b0+H-y,a0:a0+W-x]; h,w=t.shape[:2]
    if h<=0 or w<=0: return
    d=on[y:y+h,x:x+w]; a=t[...,3:]/255; c=d[...,3:]/255; o=a+c*(1-a); d[...,:3]=(t[...,:3]*a+d[...,:3]*c*(1-a))/np.maximum(o,1e-4); d[...,3:]=o*255
def shade(m,box,k=.6,dx=5,dy=9,blur=7):
    """The shadow of something with outline m, on what is already drawn."""
    x,y=box; h,w=m.shape; q=20; s=cv2.GaussianBlur(cv2.copyMakeBorder(m,q,q,q,q,cv2.BORDER_CONSTANT),(0,0),blur)*k; x+=dx-q; y+=dy-q; a,b=max(0,-x),max(0,-y); x,y=max(x,0),max(y,0); s=s[b:b+H-y,a:a+W-x]; d=I[y:y+s.shape[0],x:x+s.shape[1]]; d[...,:3]*=(1-s)[...,None]
def region(pts,rough=2,soft=1.6,seed=0):
    """An outline in units as a mask over just the piece of picture it covers."""
    q=px(pts); s=R(seed); e=[]
    for a,b in zip(q,np.roll(q,-1,0)): k=max(2,int(np.linalg.norm(b-a)/12)); t=np.linspace(0,1,k,endpoint=False)[:,None]; e.append(a+(b-a)*t+cv2.GaussianBlur(s.randn(k,2).astype(np.float32),(1,3),0)*rough)
    e=np.concatenate(e); x0,y0=np.maximum(e.min(0).astype(int)-6,0); x1,y1=np.minimum(e.max(0).astype(int)+6,(W,H)); m=np.zeros((y1-y0,x1-x0),np.uint8); cv2.fillPoly(m,[(e-(x0,y0)).astype(np.int32)],255); return cv2.GaussianBlur(m,(0,0),soft).astype(np.float32)/255,(int(x0),int(y0))
def photo(q,n,c,h,w,rot=0,seed=0):
    im=cv2.imread(f'big/{find(q)[n]["id"]}.jpg')[:,:,::-1]; A,B=im.shape[:2]; a,b,e,d=c; im=im[int(b*A):int(d*A),int(a*B):int(e*B)]; im=np.rot90(im,rot).copy(); z=max(h/im.shape[0],w/im.shape[1],.2); im=cv2.resize(im,None,fx=z,fy=z,interpolation=cv2.INTER_AREA if z<1 else cv2.INTER_CUBIC); return im[:h,:w].astype(np.float32)
SO=[('Popillia japonica:larva',13,(.0,.5,.5,1)),('Popillia japonica:larva',13,(.1,.05,.52,.5)),('Popillia japonica:larva',11,(.62,.35,1,.9))]; BK=('Lymantria dispar:egg',0,(.12,.02,.58,.37)); WD=('Cerambycidae:larva',4,(.17,.0,.98,.49))
def soilfill(h,w,to=(138,106,80),keep=.7):
    """Soil without a pattern: scraps of the photos with soft uneven edges, thrown down until nothing repeats."""
    src=[tone(photo(*s,620,620),to,keep) for s in SO]; o=cv2.resize(src[0],(w,h)); s=R(3); k=300; yy,xx=np.mgrid[0:k,0:k]
    for y in range(-80,h,150):
        for x in range(-80,w,150):
            q=src[s.randint(len(src))]; a,b=s.randint(0,620-k,2); t=np.rot90(q[a:a+k,b:b+k],s.randint(4)); n=cv2.resize(s.rand(7,7).astype(np.float32),(k,k),interpolation=cv2.INTER_CUBIC); m=np.clip((1-np.hypot(yy-k/2,xx-k/2)/(k/2)+(n-.5)*.7)*5,0,1)[...,None]; X,Y=x+s.randint(40),y+s.randint(40); x0,y0,x1,y1=max(X,0),max(Y,0),min(X+k,w),min(Y+k,h)
            if x1>x0 and y1>y0: v=(slice(y0-Y,y1-Y),slice(x0-X,x1-X)); d=o[y0:y1,x0:x1]; d[:]=d*(1-m[v])+t[v]*m[v]
    return o
def limb(pts,w0,w1,col=(116,100,86),seed=0,back=0):
    q=px(pts); t=np.linspace(0,1,260); u=np.linspace(0,1,len(q)); c=np.stack([np.interp(t,u,q[:,j]) for j in(0,1)],1); c=np.stack([cv2.blur(np.pad(c[:,j],20,mode='reflect',reflect_type='odd')[:,None].astype(np.float32),(1,41))[20:-20,0] for j in(0,1)],1); x0,y0=(c.min(0)-60).astype(int); x1,y1=(c.max(0)+60).astype(int); m=np.zeros((y1-y0,x1-x0),np.uint8)
    for a,s in zip(c,t): cv2.circle(m,(int(a[0]-x0),int(a[1]-y0)),max(2,int((w0+(w1-w0)*s)*P*(1+.09*np.sin(s*37+seed)))),255,-1,cv2.LINE_AA)
    k=tone(photo(*BK,m.shape[0],m.shape[1],1 if m.shape[1]>m.shape[0] else 0),col,.6); k=cv2.copyMakeBorder(k,0,m.shape[0]-k.shape[0],0,m.shape[1]-k.shape[1],cv2.BORDER_REFLECT) if k.shape[:2]!=m.shape else k
    a=m.astype(np.float32)/255; d=draw(k,a,per=5.5,relief=1,gloss=.08)[0]; d[...,:3]=d[...,:3]*(1-back)+np.array((214,206,196))*back; shade(a,(int(x0),int(y0)),.35); lay(d,(int(x0),int(y0))); return c
def snow(m,box,seed=0,tint=(240,244,249)):
    y=np.mgrid[0:m.shape[0],0:m.shape[1]][0].astype(np.float32); M=m>.5; n=cv2.resize(R(seed).rand(9,max(9,m.shape[1]//40)).astype(np.float32),(m.shape[1],m.shape[0]),interpolation=cv2.INTER_CUBIC); u=np.cumsum(M,0)/np.maximum(M.sum(0),1); c=np.full((*m.shape,3),tint,np.float32)-(np.clip(u-.4,0,1)*1.1+.12*n)[...,None]*np.array([78,58,34],np.float32); d=draw(c,m,per=11,edges=0,gloss=.1,relief=.35,line=.6)[0]; d[...,:3]=d[...,:3]*.6+c*.4; lay(d,box,SN)
def drift(xs,top,low,seed=0): m,b=region([*zip(xs,top)]+[*zip(xs[::-1],low[::-1])],1,1.4,seed); snow(m,b,seed)
def main(out):
    import time; T=time.time(); say=lambda s: print(s,round(time.time()-T),flush=True)
    bank=[(3.02,g(3.02)),(3.12,-.35),(3.2,-.9),(3.28,-1.6),(3.42,-2.12)]; xs=np.linspace(X0-.1,3.02,90)
    # soil: lighter and crumbly above, darker and closer below
    m,b=region([*zip(xs,g(xs))]+bank[1:]+[(4.2,-2.24),(X1+.1,-2.17),(X1+.1,Y0-.1),(X0-.1,Y0-.1)],2); c=soilfill(*m.shape); y=np.linspace(0,1,m.shape[0])[:,None,None]; c*=(1.04-.34*y); top=draw(c,m,relief=.1,edges=1.05,per=8,gloss=0)[0]; lay(top,b); say('soil')
    for _ in range(46):
        x,z=r.uniform(X0,3),r.uniform(-2.9,-.5); 
        if min(np.hypot(x-a,(z-q)*1.1) for k,a,q in SL)<.2: continue
        a=r.uniform(.02,.05); e,b=region([(x+a*np.cos(t)*(1+.1*np.sin(3*t+x)),z+a*.72*np.sin(t)) for t in np.linspace(0,6.283,16,endpoint=False)],.5); shade(e,b,.5,3,4,4); lay(draw(np.full((*e.shape,3),r.choice([150,168,184])*np.array((1,.95,.88)),np.float32),e,per=6,gloss=.25)[0],b)
    for x,w in TR:                                                                # roots go down between the rooms
        for q in ([(x-.1,.0),(x-.22,-.5),(x-.05,-1.0),(x-.2,-1.45),(x-.1,-2.3)],[(x+.25,0),(x+.5,-.5),(x+.42,-1.0),(x+.7,-1.42),(x+1.0,-1.9)],[(x-.3,0),(x-.75,-.5),(x-.8,-1.42),(x-1.2,-1.9)]): limb(q,.055,.012,(132,104,76),int(x*9))
    say('roots')
    # leaves: deep in the wood, thin in the meadow
    lc,lm=leaf(); kit=[]
    for k in range(44):
        s=int(r.uniform(.24,.36)*P); q=np.array([[1,.98,.95],[.86,.76,.66],[1.02,.86,.68],[.74,.66,.6],[.92,.72,.55]][k%5])*r.uniform(.78,1.0); h,w=lm.shape; z=s/max(h,w); n=int(s*1.2); A=cv2.getRotationMatrix2D((w/2,h/2),r.uniform(0,360),z); A[:,2]+=[n/2-w/2,n/2-h/2]; f=int(max(1,round(1/z))); C=cv2.warpAffine(cv2.blur(lc,(f,f)),A,(n,n),borderMode=cv2.BORDER_REPLICATE); M=cv2.warpAffine(lm,A,(n,n)); C=np.clip(C*q,0,255); t=draw(C,M,per=6,relief=.35,gloss=.0,line=.7)[0]; t[...,:3]=t[...,:3]*.62+np.array((92,70,54))*.38; kit.append(t)
    deep=lambda x: np.where(x<-.75,1.60,np.where(x<.9,1.06,.52))+.05*np.sin(x*5)
    lx=np.linspace(X0-.1,3.0,120); d=cv2.blur(deep(lx).astype(np.float32)[:,None],(1,9),borderType=cv2.BORDER_REPLICATE)[:,0]; m,b=region([*zip(lx,g(lx))]+[*zip(lx[::-1],-d[::-1]+.06)],3,9); dk=draw(np.full((*m.shape,3),(66,49,39),np.float32),m,per=7,gloss=0,relief=.1,line=0)[0]; dk[...,3]=m*225; lay(dk,b)
    L=[(x,-z) for x in np.arange(X0-.1,3.02,.105) for z in np.arange(.02,1.8,.115) if z<np.interp(x,lx,d)-.03]; r.shuffle(L)
    for x,z in L:
        x+=r.uniform(-.05,.05); z=min(z+r.uniform(-.05,.05),float(g(x))-.02); t=kit[r.randint(len(kit))]; t=np.rot90(t,r.randint(4)).copy(); t[...,:3]*=1.0-.22*min(1,-z/1.4); n=t.shape[0]; b=(int((x-X0)*P-n/2),int((Y1-z)*P-n/2))
        if (Y1-z)*P-n*.32<(Y1-float(g(x))-.05)*P: t[:max(0,int((Y1-float(g(x))-.045)*P-b[1])),:,3]=0
        shade(t[...,3]/255,b,.5,4,6,6); lay(t,b)
    say('leaves')
    # pond
    wm,b=region([(3.0,-.02)]+bank[1:]+[(4.2,-2.26),(X1+.1,-2.2),(X1+.1,-.02)],1); y=np.linspace(0,1,wm.shape[0])[:,None,None]; n=cv2.resize(R(4).rand(40,8).astype(np.float32),(wm.shape[1],wm.shape[0]),interpolation=cv2.INTER_CUBIC)[...,None]; w=draw((np.array([158,196,194])*(1-y)+np.array([66,106,108])*y+(n-.5)*20).astype(np.float32),wm,relief=.04,edges=.4,per=9,gloss=0)[0]; lay(w,b)
    mx=np.linspace(3.3,X1+.1,30); m,b=region([*zip(mx,-2.12+.05*np.sin(mx*4))]+[(X1+.1,-2.38),(3.4,-2.38)],2); lay(draw(tone(soilfill(*m.shape),(92,80,66),.6),m,relief=.2,edges=1,per=8,gloss=0)[0],b)
    for x in (3.36,3.44,3.86,4.33,4.42,4.8,5.12):                                 # hornwort, still green under the ice
        h=r.uniform(.7,1.35); lean=r.uniform(-.06,.06); m=np.zeros((int(h*P)+40,150),np.uint8); s=np.linspace(0,1,34); q=np.stack([75+lean*P*np.sin(s*4),m.shape[0]-8-h*P*s],1)
        for k,(a,e) in enumerate(zip(q[:-1],q[1:])):
            cv2.line(m,tuple(a.astype(int).tolist()),tuple(e.astype(int).tolist()),255,3,cv2.LINE_AA)
            for u in (-1,-.55,.55,1): cv2.line(m,tuple(a.astype(int).tolist()),(int(a[0]+u*19*(1-k/46)),int(a[1]-9)),255,2,cv2.LINE_AA)
        t=draw(np.full((*m.shape,3),(96,130,80),np.float32),m.astype(np.float32)/255,per=5,gloss=0,line=.5)[0]; t[...,3]*=.8; lay(t,(int((x-X0)*P-75),int((Y1+2.14)*P-m.shape[0])))
    say('pond')
    # dry grass along the line, and the stems some of them hang on
    for x in np.concatenate([np.linspace(1.3,3.1,64),np.linspace(X0,-.2,60),[3.0]*6]):
        x+=r.uniform(-.03,.03); h=r.uniform(.10,.34) if x>1.2 else r.uniform(.06,.16); t=r.uniform(-.12,.12); m=np.zeros((int(h*P)+14,120),np.uint8); q=np.array([[60+t*P*s**1.7,m.shape[0]-3-h*P*s] for s in np.linspace(0,1,10)])
        for a,e,s in zip(q[:-1],q[1:],np.linspace(1,.3,9)): cv2.line(m,tuple(a.astype(int).tolist()),tuple(e.astype(int).tolist()),255,max(1,int(4.5*s)),cv2.LINE_AA)
        lay(draw(np.full((*m.shape,3),np.array((186,158,98))*r.uniform(.8,1.05),np.float32),m.astype(np.float32)/255,per=5,gloss=0,line=.5)[0],(int((x-X0)*P-60),int((Y1-float(g(x)))*P-m.shape[0]+8)))
    say('grass')
    for br in BR: limb(br,.062,.014,seed=int(br[0][0]*10))
    for x,b in TW: s=1 if BR[b][-1][0]>BR[b][0][0] else -1; y=at(b,x-.2*s); limb([(x-.2*s,y),(x,y+.16),(x+.13*s,y+.36)],.014,.005,seed=int(x*9))
    for k,(x,w) in enumerate(TR):
        h=w/2; m,b=region([(x-h-.16,-.03),(x-h-.03,.18),(x-h+.02,.7),(x-h+.05,1.5),(x-h+.03,Y1+.1),(x+h-.04,Y1+.1),(x+h-.05,1.4),(x+h-.01,.6),(x+h+.04,.16),(x+h+.2,-.03),(x,-.05)],2.5,seed=k); c=tone(photo(*BK,m.shape[0],m.shape[1]),(126,112,99),.85); c=c[:m.shape[0],:m.shape[1]]; c=cv2.copyMakeBorder(c,0,m.shape[0]-c.shape[0],0,m.shape[1]-c.shape[1],cv2.BORDER_REFLECT); u=np.linspace(-1,1,m.shape[1])[None,:,None]; c=(c[:,::-1] if k else c)*(1.06-.38*np.abs(u+.15)**2); shade(m,b,.4,10,2,12); lay(draw(c.astype(np.float32),m,relief=.3,edges=1.2,per=8,gloss=0)[0],b)
    say('trees')
    for k,(a,e,t) in enumerate(LG):                                               # fallen logs, broken open along the side
        fit=lambda c,m: cv2.copyMakeBorder(c,0,max(0,m.shape[0]-c.shape[0]),0,max(0,m.shape[1]-c.shape[1]),cv2.BORDER_REFLECT)[:m.shape[0],:m.shape[1]]
        u=np.linspace(0,1,12); arc=lambda x,s: [(x+s*.13*np.sin(np.pi*v),-.03+(t+.03)*v) for v in u]; m,b=region(arc(a-.03,-1)+arc(e+.03,1)[::-1],2,seed=k); v=np.linspace(-1,1,m.shape[0])[:,None,None]; c=fit(tone(photo(*BK,*m.shape,1),(122,107,94),.8),m)*(1.08-.42*np.abs(v+.35)**2); shade(m,b,.5,8,6,10); lay(draw(c.astype(np.float32),m,relief=.45,edges=1.2,per=8,gloss=0)[0],b)
        q=[(a+.03,t*.52),(a+.0,t*.8),(a+.2,t-.075),(a+(e-a)*.35,t-.10),(a+(e-a)*.6,t-.07),(e-.2,t-.09),(e-.01,t*.8),(e+.01,t*.5),(e-.02,t*.2),(e-.25,.085),(a+(e-a)*.55,.105),(a+(e-a)*.3,.075),(a+.2,.10),(a+.01,t*.2)]; m,b=region(q,5,seed=k+3); c=fit(tone(photo(*WD,*m.shape,1),(196,160,112),.42),m); d=cv2.distanceTransform(cv2.copyMakeBorder((m>.5).astype(np.uint8),1,1,1,1,cv2.BORDER_CONSTANT),cv2.DIST_L2,5)[1:-1,1:-1]; c=c*(1-.5*np.exp(-d/11))[...,None]; lay(draw(c.astype(np.float32),m,relief=.1,edges=.9,per=8,gloss=0)[0],b)
        q=np.linspace(a-.10,e+.10,18); f=np.sin(np.pi*np.linspace(.03,.97,18))**.45; top=t+.012-.05*(1-f); drift(q,top+.06*f+r.uniform(-.006,.006,18),top-.03-r.uniform(0,.03,18)*f,k)
    for x,y in ST: limb([(x,-.02),(x,y-.1)],.0085,.0072,(150,120,80))
    # snow and ice, in a layer of their own
    for s,(u,v) in enumerate(((X0-.1,TR[1][0]-.62),(TR[1][0]+.66,LG[1][0]-.02),(LG[1][1]+.03,TR[0][0]-.56),(LG[0][1]+.03,3.12))):
        q=np.linspace(u,v,max(8,int((v-u)*9))); f=np.minimum(1,np.minimum(q-u+.02,v-q+.02)*9)*(1 if s<3 else 1); drift(q,g(q)+.02+(.055+.014*np.sin(q*6))*f,g(q)-.012-r.uniform(0,.03,len(q))*f,s+5)
    for k,br in enumerate(BR):
        q=np.array(br); xx=np.linspace(q[0][0]*.86+q[1][0]*.14,q[-1][0],20); yy=np.interp(xx,*zip(*sorted(br))) if True else 0; yy=cv2.blur(yy.astype(np.float32)[:,None],(1,3),borderType=cv2.BORDER_REPLICATE)[:,0]; w=.062+(.014-.062)*np.linspace(.1,1,20); f=np.sin(np.pi*np.linspace(.03,.97,20))**.5; drift(xx,yy+w+.026*f,yy+w*.45,k+11)
    q=np.linspace(3.0,X1+.1,26); m,b=region([*zip(q,.035+.008*np.sin(q*5))]+[*zip(q[::-1],(-.045-.02*np.sin(q*3))[::-1])],1); snow(m,b,21,(214,232,240)); q=np.linspace(3.5,4.5,14); drift(q,.035+.035*np.sin(np.pi*np.linspace(0,1,14)),.02+0*q,22)
    say('snow'); os.makedirs(out,exist_ok=True)
    for n,a,z in (('section',I,1),('section-snow',SN,.6)): v=np.dstack([a[...,:3]*(a[...,3:]/255),a[...,3]]); v=cv2.resize(v,None,fx=z,fy=z,interpolation=cv2.INTER_AREA) if z<1 else v; Image.fromarray(np.dstack([v[...,:3]/np.maximum(v[...,3:]/255,1/255),v[...,3]]).clip(0,255).round().astype(np.uint8)).save(f'{out}/{n}.webp',quality=66,method=4,alpha_quality=70)
    json.dump(dict(box=[X0,Y0,X1,Y1],slots=SL),open(f'{out}/section.json','w'),separators=(',',':')); say('saved')
if __name__=='__main__': main(sys.argv[1])

