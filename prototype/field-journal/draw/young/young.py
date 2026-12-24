"""python young.py out part of [key...]: engraves and puts together the pictures in scenes.py; one WebP each, ink above, pencil as grey on black below, and <key>.json with its box."""
import sys,os,json,cv2,numpy as np
from PIL import Image
from places import *
from scenes import S
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../'); DR=json.load(open(F+'drawn/draw.json'))['of']; Z=560
GR={152:(.93,1.08,1.05),25:(1.5,1.45,1.4),'cw-young2':(1.7,1.5,1.0)}
def cutout(k): z=np.load(f'cut/{k}.npz'); return z['c'][:,:,::-1].astype(np.float32),z['m'].astype(np.float32)/255
def flat(c,m): o=dict(per=6.5,relief=.9,gloss=.2); return o
def limb(pts,w0,w1,seed=0,col=(122,100,78)):
    m=np.zeros((N,N),np.uint8); P=np.array(pts,np.float32); t=np.linspace(0,1,60); q=np.stack([np.interp(t,np.linspace(0,1,len(P)),P[:,j]) for j in(0,1)],1); q=cv2.blur(q.reshape(-1,1,2),(1,7),borderType=cv2.BORDER_REPLICATE).reshape(-1,2)*N
    for a,s in zip(q,t): cv2.circle(m,(int(a[0]),int(a[1])),max(2,int((w0+(w1-w0)*s)*N*(1+.12*np.sin(s*23+seed)))),255,-1,cv2.LINE_AA)
    c=tone(tile('Lymantria dispar:egg',0,[.12,.02,.58,.37],1040),col,.5); return draw(cv2.GaussianBlur(c,(0,0),2),m.astype(np.float32)/255,per=5.5,relief=1,gloss=.1)
def blade(x,y,s,t,seed=0):
    """A leaf of black cherry's shape, seen from above: the resting place where the photo's own leaf was cut away."""
    u=np.linspace(0,1,70); w=.21*np.sin(np.pi*u**.8)**.85*(1-.25*u); r=R(seed+5); se=.004*np.abs(np.sin(u*110)); P=[(a-.5,-b-e) for a,b,e in zip(u,w,se)]+[(a-.5,b+e) for a,b,e in zip(u[::-1],w[::-1],se[::-1])]
    th=np.deg2rad(t); Q=np.array([[np.cos(th),-np.sin(th)],[np.sin(th),np.cos(th)]]); f=lambda q: ((np.array(q)@Q.T*s+(x,y))*N).astype(np.int32)
    m=np.zeros((N,N),np.uint8); cv2.fillPoly(m,[f(P)],255,cv2.LINE_AA); c=np.zeros((N,N,3),np.float32)+(112,142,74); half=np.zeros((N,N),np.uint8); cv2.fillPoly(half,[f(P[:70]+[(.5,0),(-.5,0)])],255,cv2.LINE_AA); c*=(1-.13*(cv2.GaussianBlur(half.astype(np.float32),(0,0),6)/255))[...,None]
    n=cv2.GaussianBlur(r.normal(0,1,(N,N)).astype(np.float32),(0,0),22); c*=(1+.07*n/n.std())[...,None]; v=np.zeros((N,N),np.uint8); cv2.polylines(v,[f([(-.56,0),(.48,0)])],False,255,int(7*s)+1,cv2.LINE_AA)
    for a in np.linspace(.08,.88,11):
        b=np.interp(a,u,w)
        for k in(-1,1): cv2.polylines(v,[f([(a-.5+q*b*.62+q*q*b*.35,k*b*.93*q) for q in np.linspace(0,1,9)])],False,170,max(1,int(3*s)),cv2.LINE_AA)
    v=cv2.GaussianBlur(v.astype(np.float32),(0,0),1.2)[...,None]/255; c=c*(1-.55*v)+np.array((196,206,146))*.55*v
    st=np.zeros((N,N),np.uint8); cv2.polylines(st,[f([(-.62,.03),(-.5,0)])],False,255,int(12*s)+1,cv2.LINE_AA); return draw(c.astype(np.float32),np.maximum(m,st).astype(np.float32)/255,per=6,relief=.35,gloss=.12,edges=1)
def ground(p,seed,A,at=.7):
    q=p.replace('*','').replace('+root',''); b=blank(); cold=p in('bark','soil','litter','wood','pond','snowcap') or '*' in p
    if q in('','window','snowcap'): return b
    if q=='hang': return over(over(b,blade(.22,.2,.42,118,seed)),limb([(.02,.13),(.3,.10),(.6,.115),(.98,.07)],.016,.011,seed))
    if q in('stem','reed'):
        b=limb([(at+.01,1.),(at-.005,.6),(at,.3),(at-.02,0)],.018,.012,seed,(150,120,80) if '*' in p else (120,150,84) if q=='stem' else (128,150,92)); return over(b,snow(cap(at-.045,at+.01,.018,.02,seed,.004),seed)) if '*' in p else b
    if q=='twig': b=limb([(.02,.66),(.3,.62),(.65,.61),(.98,.52)],.02,.012,seed); return b
    if q=='cherry': return blade(.5,.56,1.08,-28,seed)
    if q[-1]=='0': b=globals()[q[:-1]]
    f=globals()[q.replace('0','')]
    if q[-1]=='0':
        import places; keep=places.snow; places.snow=lambda m,*a,**k: blank()
        try: b=f(seed) if q!='litter0' else f(seed,False)
        finally: places.snow=keep
    else: b=f(seed)
    if '+root' in p: b=over(b,limb([(.62,.14),(.60,.35),(.70,.6),(.66,.92)],.03,.012,seed,(150,118,84))); b=over(b,limb([(.61,.36),(.42,.40),(.2,.36)],.014,.005,seed+1,(150,118,84)))
    return b
def grown(i,b,x,y,s,fold=.86):
    """The adult's own drawing, small, on top of b."""
    H,at,_=DR[str(i)]; im=np.asarray(Image.open(F+f'drawn/{i}.webp').convert('RGBA')).astype(np.float32); R_=max(a[4]+a[6] for a in at) if len(at)>1 else .5; u=s*N/2/R_
    P=[(at[1],1),(at[1],0),(at[0],0)] if len(at)>1 else [(at[0],0)]
    for a,mir in P:
        q=im[a[1]:a[1]+a[3],a[0]:a[0]+a[2]]; pe=im[H+a[1]:H+a[1]+a[3],a[0]:a[0]+a[2],0]; X=a[4]; w=a[6]; f=fold if a is not at[0] else 1
        if mir: q=q[:,::-1]; pe=pe[:,::-1]; X=-X-w
        A=np.float32([[w*u*f/q.shape[1],0,x*N+X*u*f],[0,a[7]*u/q.shape[0],y*N-(a[5]+a[7])*u]]); k=max(1,int(1/A[0,0])); q=np.dstack([q[...,:3]*(q[...,3:]/255),q[...,3]]); W=lambda v: cv2.warpAffine(cv2.blur(np.ascontiguousarray(v),(k,k)),A,(N,N),flags=cv2.INTER_LINEAR); i_=W(q); p_=W(pe); b=over(b,(np.dstack([i_[...,:3]/np.maximum(i_[...,3:]/255,1/255),i_[...,3]]),np.dstack([np.full((N,N,3),68,np.float32),p_])))
    return b
def eggs(seed):
    b=blank(); m=np.ones((N,N),np.float32); c=SOIL(1)*(.8 if seed%2 else .7); b=draw(c,m,relief=0,edges=1,per=9,gloss=0); r=R(seed); pts=[]
    while len(pts)<13:
        q=r.uniform(.24,.76,2)
        if all(np.hypot(*(q-o))>.115 for o in pts): pts.append(q)
    for q in pts: e=ell(q[0],q[1],.05,.043,r.uniform(0,180)); b=over(shadow(b,e,k=.8),draw(np.full((N,N,3),(238,226,196),np.float32),e,per=6,gloss=.6))
    return window(*b)
def pod(seed):
    b=soil(seed); m=ell(.5,.6,.13,.25,4); b=hollow(b,m); r=R(seed)
    for a in range(7):
        for j in range(3): e=ell(.5+(j-1)*.062+(a%2)*.018-.01,.44+a*.056,.021,.047,28); b=over(shadow(b,e,k=.6),draw(np.full((N,N,3),(214,176,112),np.float32),e,per=5,gloss=.4))
    f=poly([(.40,.33),(.6,.33),(.62,.42),(.5,.45),(.39,.42)],5,seed)*1.; return over(b,draw(tone(cv2.GaussianBlur(r.rand(N,N,3).astype(np.float32)*255,(0,0),5),(206,184,148),1.6),f,per=6,gloss=.1))
def make(key):
    i=int(key.split('-')[0]); seed=i%97; p,A=S[key]
    if p=='eggs': return eggs(seed)
    if p=='pod': return pod(seed)
    if p=='window':
        c,m=cutout(A[0][0]); k=N*.94/900; c=cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC); q=(N-c.shape[0])//2; C=cv2.copyMakeBorder(c,q,N-c.shape[0]-q,q,N-c.shape[1]-q,cv2.BORDER_REPLICATE).clip(0,255); return window(*draw(C,np.ones((N,N),np.float32),relief=0,edges=1.1,per=8,gloss=0))
    at=.7
    if p.strip('*') in('stem','hang') and A and A[0][0]!='EMERGE':
        k,x,y,s,t,o=A[0]; q=put(*cutout(k),x,y,s,t)[0][...,3]>90; ys,xs=np.nonzero(q); 
        if p=='hang': tw=np.interp(xs[ys<ys.min()+12].mean()/N,[.02,.3,.6,.98],[.13,.10,.115,.07]); A=[(k,x,y+tw-ys.min()/N+.004,s,t,o)]
        else: at=min(.93,(np.percentile(xs[ys<np.percentile(ys,45)] if k not in('bs-pupa',) else xs,99)/N)+.004)
    b=ground(p,seed,A,at)
    if A and A[0][0]=='EMERGE':
        _,i,sk=A[0]; low=p in('stem','reed','bark0'); sx,sy,ss=(.56,.3,.42) if low else (.62,.27,.4)
        if sk: c,m=cutout(sk); c=c*.35+np.array((226,218,202))*.65 if sk in('mo-pupa','bs-pupabrown','cw-pupa2','vi-pupa','mc-pupa') else c; b=over(b,put(c,m,sx,sy if p!='twig' else .5,ss if p!='twig' else .5,60 if p=='twig' else 0,per=5,relief=.9))
        return grown(i,b,.46 if p!='twig' else .5,.66 if p not in('cherry','twig') else .56,.84 if p!='cherry' and i!=60 else .5 if p=='cherry' else .66)
    for a in A:
        k,x,y,s,t,o=a
        if k in('cherry','milkweed'): b=over(b,blade(x,y,s*.94,t+32,seed)); continue
        c,m=cutout(k); q=0
        if o.get('room'):
            r=o['room']; h,w=m.shape; asp=(w if True else h)/max(h,w); th=np.deg2rad(t); bw=(abs(w*np.cos(th))+abs(h*np.sin(th)))/max(h,w)*s; bh=(abs(w*np.sin(th))+abs(h*np.cos(th)))/max(h,w)*s
            if o.get('tunnel'): tm=np.zeros((N,N),np.uint8); cv2.polylines(tm,[(np.array([(x+.02,y-.05),(x+.2,y-.2),(x+.24,.17)])*N).astype(np.int32)],False,255,int(.075*N),cv2.LINE_AA); b=hollow(b,np.clip(cv2.GaussianBlur(tm.astype(np.float32),(0,0),6)/255*3-1,0,1)*(np.mgrid[0:N,0:N][0]>.2*N),.6,(84,64,48))
            hole=ell(x,y,bw*.5+.055,bh*.5+.05) if r==1 else poly([(x+dx*(bw*.5+.05),y+dy*(bh*.5+.045)) for dx,dy in ((-.7,-1),(.5,-1.05),(1,-.4),(.95,.6),(.4,1.05),(-.6,1),(-1,.5),(-.95,-.5))],9,seed) if r==2 else ell(.5,.53,.43,.17); b=hollow(b,hole,.72 if r!=2 else .3,(98,75,56) if p[:4]=='soil' else (74,52,36))
            if r==2: w=over(b,draw(tone(cv2.GaussianBlur(b[0][...,:3],(0,0),1.5),(170,134,98),.9),cv2.GaussianBlur(hole*1.,(0,0),2),per=8,gloss=0,relief=.4)); b=hollow(w,hole,.12)
        g=GR.get(k) or ((2.2,1.65,1.7) if k=='ts-pupa' else None); w=put(c,m,x,y,s,t,grade=g,per=6 if s>.6 else 5.2,relief=.5 if o.get('flat') else .95,gloss=.08 if o.get('flat') else .22); b=over(shadow(b,w[0][...,3]/255,k=.55),w)
    if p=='snowcap' or p=='twig*':
        a=b[0][...,3]>128; xs=np.arange(N); top=np.where(a.any(0),a.argmax(0),N); g=lambda u,v: poly([(x/N,(cv2.blur(top[u:v].astype(np.float32)[:,None],(1,41),borderType=cv2.BORDER_REPLICATE)[x-u,0]+d)/N) for x,d in [(x,-24*np.sin(np.pi*(x-u)/(v-u))-4) for x in range(u,v,20)]+[(x,16) for x in range(v-1,u,-20)]],0,seed)
        ok=np.nonzero(top<N)[0]; u,v=(ok[0]+20,ok[-1]-20); c=(u+v)//2; b=over(b,snow(g(int(u+(c-u)*.25),int(c+(v-c)*.45)),seed))
    return b
def save(key,b,out):
    ink,pen=(cv2.resize(np.dstack([v[...,:3]*(v[...,3:]/255),v[...,3]]),(Z,Z),interpolation=cv2.INTER_AREA) for v in b); a=(ink[...,3]>6)|(pen[...,3]>6); ys=np.nonzero(a.any(1))[0]; xs=np.nonzero(a.any(0))[0]; x0,x1,y0,y1=max(0,xs[0]-1),min(Z,xs[-1]+2),max(0,ys[0]-1),min(Z,ys[-1]+2); ink=ink[y0:y1,x0:x1]; pen=pen[y0:y1,x0:x1]; h,w=ink.shape[:2]
    im=np.zeros((2*h,w,4),np.float32); im[:h]=np.dstack([ink[...,:3]/np.maximum(ink[...,3:]/255,1/255),ink[...,3]]); im[h:,:,:3]=pen[...,3:]; im[h:,:,3]=255; Image.fromarray(im.clip(0,255).round().astype(np.uint8)).save(f'{out}/{key}.webp',quality=70,method=5,alpha_quality=70); u=1.1/Z; json.dump([int(h),[round(x0*u-.55,4),round(.55-y1*u,4),round(w*u,4),round(h*u,4)]],open(f'{out}/{key}.json','w'))
if __name__=='__main__':
    import time; out,a,n=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ks=sys.argv[4:] or [k for k in S if not os.path.exists(f'{out}/{k}.json')]; t=time.time(); cv2.setNumThreads(1)
    for k in ks[a::n]:
        try: save(k,make(k),out)
        except Exception as e: import traceback; print(k,traceback.format_exc()[-400:],flush=True)
    print('done',len(ks[a::n]),round(time.time()-t))
