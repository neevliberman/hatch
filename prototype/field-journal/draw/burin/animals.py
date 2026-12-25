"""Engraves an animal from its cut-out. The lines run as hoops across the body, however it is curled, and give way to the photo's own grain (hair, silk, folds) wherever that is clear."""
from solid import *
import sys
WARM={'137','100','22','192','87','29','215','95','ff-young','ka-egg'}
GRADE={'cw-young2':(1.32,1.10,.62),'35':(1.35,1.1,.62),'49':(1.35,1.1,.62),'57':(1.3,1.1,.66),'152':(.97,1.05,1.),'wt-young2':(1.45,1.4,1.2),'wt-young1':(1.25,1.2,1.1),'ff-pupa':(1.02,1.02,.92),
'e0':(1.32,1.28,1.2),'e82':(1.25,1.2,1.15),'e201':(1.12,1.1,1.08),'n67':(2.,1.9,1.6),'n122':(.66,.72,.82),'n122b':(.60,.68,.62),'l201':(1.,.84,.80),'l201b':(1.5,1.4,1.4),'l33':(.90,.84,.76),'c107':(1.75,2.35,1.6),'g107':(1.12,1.12,1.1),'g115':(1.42,1.42,1.62),'t118':(1.12,1.02,.86),'g109':(1.45,1.2,1.9)}
def two(t): return np.cos(2*t),np.sin(2*t)
def hoops(m):
    d=nd.distance_transform_edt(m).astype(np.float32); R=nd.maximum_filter(d,size=int(max(9,d.max()*1.1))|1); R=G(R,8); g=G(d,max(2,d.max()*.06)); gx=cv2.Scharr(g,cv2.CV_32F,1,0); gy=cv2.Scharr(g,cv2.CV_32F,0,1); t=np.arctan2(gy,gx)
    # wide parts take lines across, thin legs and feelers take them along; the ends turn as a cap does
    c,s=two(t); thin=ss(13,7,R); c,s=c*(1-2*thin),s*(1-2*thin); n=np.hypot(gx,gy); w=mb((n/np.percentile(n[m],90)).clip(0,1),m,1)+.02; sg=max(5,d.max()*.20); return np.arctan2(mb(s*w,m,sg),mb(c*w,m,sg))/2,d,R
def animal(name,S=2.,sep=4.6,grainy=None,seed=1,**kw):
    z=np.load(f'/tmp/cut/cut/{name}.npz'); c=z['c'][...,::-1].astype(np.float32); m=z['m']; H,W=m.shape
    if name in GRADE: c=(c*np.array(GRADE[name],np.float32)).clip(0,255)
    if name in WARM: F=lab(c); F[...,2]=np.where(F[...,2]<14,14-(14-F[...,2])*.30,F[...,2]); F[...,1]*=.7; c=rgb(F).clip(0,255)
    ring=m.mean()/((m>0).any(0).mean()*(m>0).any(1).mean()+1e-6)/255; disc=abs(ring-.785)<.012 and abs((m>0).any(0).sum()-(m>0).any(1).sum())<8
    if S!=1: c=cv2.resize(c,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC).clip(0,255); m=cv2.resize(m,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
    m=G(m.astype(np.float32),1.2*S)>127; q,k=nd.label(m); 
    if k>1: a=np.bincount(q.ravel())[1:]; m=np.isin(q,1+np.nonzero(a>a.max()*.02)[0])
    if name=='121': F=lab(c); m=m&~nd.binary_dilation((F[...,1]<-14)&(F[...,2]>18),iterations=5); q,_=nd.label(m); m=q==1+np.argmax(np.bincount(q.ravel())[1:])
    m=np.pad(m,14); c=np.pad(c,((14,14),(14,14),(0,0)),mode='edge'); c=fill(c,m,max(2,int(1.5*S))); l=lab(c)[...,0]
    h,d,R=hoops(m); h=.10*np.sin(np.mgrid[0:m.shape[0],0:m.shape[1]][1]/m.shape[1]*3).astype(np.float32) if disc else h; gr,co=grain(l,m,1.6*S,8*S); k=ss(.42,.78,co) if grainy is None else np.full_like(l,grainy); hc,hs=two(h); gc,gs=two(gr); t=np.arctan2(mb(hs*(1-k)+gs*k,m,4.*S),mb(hc*(1-k)+gc*k,m,4.*S))/2
    # shade that turns the body: darker on the side away from the light, and never an even grey
    e=G(m.astype(np.float32),max(6,d.max()*.42)); gx=cv2.Scharr(e,cv2.CV_32F,1,0); gy=cv2.Scharr(e,cv2.CV_32F,0,1); q=np.hypot(gx,gy); f=(gx*.6+gy*.8)*-1/np.percentile(q[m],97); sh=.26*np.clip(f*-1*-1,-.6,1)
    o=dict(sep=sep*S/1.,shade=sh,struct=(.8*S,1.4*S,2.2*S),sk=.8,det=.65,fine=.014,ew=(.55*S,2.3*S),light=(-.6,-.8),seed=seed,ml=16*S,base=.06,gain=.62,lo=24,hi=90,sat=1.12,wander=.012); o.update(kw)
    f=cv2.bilateralFilter(cv2.bilateralFilter(c.astype(np.uint8),9,34,6*S),9,26,5*S).astype(np.float32); c=f+.35*(c-f)      # the photo's glare and grit give way to clear flat colour
    return solid(c,m,t,**o),c,m
if __name__=='__main__':
    N=(sys.argv[1] if len(sys.argv)>1 else '100,is-young2,mo-young2,85,136,17,ma-egg,is-egg,al-young2,ts-young2,ce-young2,1').split(','); out=[]
    from multiprocessing import Pool
    def f(n):
        try: a,c,m=animal(n); return n,a,c,m
        except Exception as e: import traceback; traceback.print_exc(); return n,None,None,None
    with Pool(4) as p: R=p.map(f,N,chunksize=1)
    from PIL import Image
    n=4; W=Image.new('RGB',(n*500,-(-len(N)//n)*430),(250,243,228))
    for k,(nm,a,c,m) in enumerate(R):
        if a is None: continue
        a=np.asarray(a); im=Image.fromarray(a.clip(0,255).astype(np.uint8)) if a.dtype!=np.uint8 else Image.fromarray(a); im=im.convert('RGBA'); im.save(f'/tmp/burin/an-{nm}.png'); im.thumbnail((490,420),Image.LANCZOS); W.paste(im,(k%n*500+5,k//n*430+5),im)
    W.save('/tmp/v.jpg',quality=93)
