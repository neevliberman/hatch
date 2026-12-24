"""The winter scene, cut open: trunks, logs, leaf litter, soil and a pond, from the same engraved photos as the pages. python scene.py outdir beds.json"""
import sys; A_=sys.argv; sys.argv=['x']
from pages import *
from mats import leafy,straight,cutout,sheetm,even,tile
from numpy import sin,pi
sys.argv=A_; os.makedirs(A_[1],exist_ok=True)
X0,X1,Y0,Y1=-6.2,5.2,-2.95,2.62; W,H=3990,1950; U=350.; px=lambda x:(x-X0)*U; py=lambda y:(Y1-y)*U
SL=json.load(open(A_[2]))['slots']; r=np.random.RandomState(8); g=lambda x:.05*sin(x*1.1+.4)+.02*sin(x*3.1+1)
S=np.zeros((H,W,4),np.float32); C=np.zeros((H,W,4),np.float32); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); wx=xx/U+X0; wy=Y1-yy/U
def lay_on(T,p,ox,oy,m=None):
    ox,oy=int(ox),int(oy); h,w=p.shape[:2]; a0,b0=max(0,ox),max(0,oy); a1,b1=min(W,ox+w),min(H,oy+h)
    if a1<=a0 or b1<=b0: return
    q=p[b0-oy:b1-oy,a0-ox:a1-ox]; T[b0:b1,a0:a1]=q+T[b0:b1,a0:a1]*(1-q[...,3:])
def dark(T,p,ox,oy,k=.45,d=8,s=8):
    ox,oy=int(ox),int(oy); q=np.dstack([np.zeros_like(p[...,:3]),G(p[...,3],s)*k]); a0,b0=max(0,ox+d//2),max(0,oy+d); h,w=q.shape[:2]; a1,b1=min(W,ox+d//2+w),min(H,oy+d+h); 
    if a1>a0 and b1>b0: z=q[b0-oy-d:b1-oy-d,a0-ox-d//2:a1-ox-d//2,3:]*(T[b0:b1,a0:a1,3:]); T[b0:b1,a0:a1,:3]*=1-z
win=lambda x,y:(px(x)-N/2,py(y)-N/2)                                   # a page centred on a point of the scene
def pts(L,o): return [((px(x)-o[0])/N,(py(y)-o[1])/N) for x,y in L]
u=lambda w: w*U/N
def nz(s,seed):
    k=8; a=np.random.RandomState(seed).randn(H//k+2,W//k+2).astype(np.float32); a=G(a,max(.6,s/k)); return cv2.resize(a/a.std(),(W,H),interpolation=cv2.INTER_CUBIC)
# soil: fine at the top, darker and stonier with depth
from PIL import Image
s0=pic('m-soil0')[...,:3]; big=np.zeros((H,W,3),np.float32); w_=np.zeros((H,W,1),np.float32)
for j in range(-1,3):
    for i in range(-1,5):
        t=np.rot90(s0,r.randint(4)); t=t[:,::-1] if r.rand()<.5 else t; t=np.ascontiguousarray(t); m=np.zeros((1200,1200),np.float32); m[110:-110,110:-110]=1; m=(G(m,34)+.0)[...,None]+1e-4; m=np.where(m>.5,1,0).astype(np.float32) if 0 else m**6
        ox,oy=i*900-200,py(0)-300+j*760; a0,b0=int(max(0,ox)),int(max(0,oy)); a1,b1=int(min(W,ox+1200)),int(min(H,oy+1200))
        if a1>a0 and b1>b0: q=np.s_[int(b0-oy):int(b0-oy)+b1-b0,int(a0-ox):int(a0-ox)+a1-a0]; big[b0:b1,a0:a1]+=t[q]*m[q]; w_[b0:b1,a0:a1]+=m[q]
big/=w_+1e-9; gx=g(wx); ground=np.clip((gx-wy)*U+.5,0,1); bank=np.interp(-wy,[0,.35,.9,1.6,2.12,2.24,9],[3.02,3.12,3.2,3.28,3.42,4.2,99]); water=np.clip((wx-bank)*U*.5+.5,0,1)*(wy<0); 
D=np.clip(-wy/2.9,0,1); v=(.75-.20*D+.05*nz(120,3)+.05*(nz(400,4)))[...,None]; tone=np.array([246,226,190],np.float32)*(1-D[...,None])+np.array([206,168,128],np.float32)*D[...,None]; S=flat(big*(1-v)+tone*v,ground*(1-water))
clear=np.zeros((H,W),np.float32)
for k,x,y in SL:
    if 'leaf' in k or k=='soil': clear=np.maximum(clear,np.exp(-(((wx-x)/.27)**2+((wy-y+.05)/.22)**2)**1.6))
for k in range(150):                                                      # stones and roots
    x,y=r.uniform(X0,X1),r.uniform(Y0,-.9); 
    if any(abs(x-a)<.33 and abs(y-b)<.3 for q,a,b in SL) or x>bank[int(np.clip(py(y),0,H-1)),0]-.1 or -y<1.62: continue
    s=r.uniform(.03,.075)**1; o=win(x,y); t=np.linspace(0,2*pi,14,endpoint=False); z=shape(pts([(x+s*1.3*np.cos(q)*(1+.12*sin(2*q+k)),y+s*sin(q)*.95) for q in t],o),k,.6); M=z>.5; c=M.any(0).nonzero()[0]; rr=M.any(1).nonzero()[0]; B=np.s_[max(0,rr[0]-8):rr[-1]+9,max(0,c[0]-8):c[-1]+9]; f=np.clip(((XX-N/2)*.5+(YY-N/2)*.86)/(s*U),-1,1)[B]; T=ss(-.3,1,f)*M[B]; L=lay(T.shape,strokes(np.arctan2((YY-N/2)[B]+.1,(XX-N/2)[B])+pi/2,T,4.,M[B],.12,k,8),4*(.1+.6*T),k,8); e=contour(M[B],(-.6,-.8),1,2.6,seed=k); i=(1-(1-L*.8)*(1-e))[...,None]; st=flat((np.array([204,196,182],np.float32)*(1.06-.2*f[...,None])*(1-i)+INK*i).clip(0,255),z[B]); dark(S,st,o[0]+B[1].start,o[1]+B[0].start,.4,5,5); lay_on(S,st,o[0]+B[1].start,o[1]+B[0].start)
TR=[(-1.08,1.0),(-3.75,1.1)]
for i,(x,_) in enumerate(TR):
    for j,q in enumerate([[(-.1,-1.2),(-.05,-1.5),(-.2,-1.9),(-.1,-2.5)],[(.42,-1.2),(.7,-1.6),(1.0,-2.1)],[(-.8,-1.3),(-1.0,-1.7),(-1.35,-2.05)]]): o=win(x,-1.7); t=ribbon(pts([(x+a,b) for a,b in q],o),u(.08),u(.015),(196,160,118),i*3+j,.45,.10,bark=True); lay_on(S,t,*o)
# leaf litter: whole oak leaves, paler with depth and round every sleeper
deep=lambda x:np.where(x<-.75,1.60,np.where(x<.9,1.60-(x+.75)/1.65*.55,1.05-np.minimum(1,(x-.9)/.5)*.53))+.05*sin(x*5)
sm={}
for k,(n,a) in dict(a=('dryA',[(.80,.90),(.30,.10)]),b=('dryB',[(.52,.94),(.47,.06)]),c=('dryC',[(.55,.93),(.42,.12)]),d=('dryD',[(.16,.56),(.85,.18)]),e=('dryE',[(.21,.48),(.93,.6)]),f=('dryF',[(.12,.19),(.7,.75)])).items():
    l=np.asarray(leafy(*straight(*cutout(n),a,225),sep=3.7,lo=34,hi=82,dark=1)).astype(np.float32); l[...,3]/=255; l[...,:3]*=l[...,3:]; q=l[...,:3]@np.array([.3,.59,.11],np.float32); sm[k]=np.dstack([l[...,:3]*(1-MIX[k])+q[...,None]*np.array([1.17,.98,.76],np.float32)*MIX[k],l[...,3]]).clip(0,255)
Lf=np.zeros((H,W,4),np.float32); dx=deep(wx); zone=np.clip((dx+wy+.03*nz(26,9))*U*.2+.5,0,1)*ground*(1-water)*(wx<3.3); Lf=flat(np.broadcast_to(np.array([150,118,88],np.float32),(H,W,3)).copy(),zone)
Q=[(x+(int(round(z/.15))%2)*.11+r.uniform(-.07,.07),-z+r.uniform(-.05,.05)) for z in np.arange(1.75,-.02,-.15) for x in np.arange(X0-.1,3.2,.235)]
for x,y in Q:
    if -y>deep(np.array(x))-.02: continue
    l=sm['abcdef'[r.randint(6)]]; h,w=l.shape[:2]; R=165; A=cv2.getRotationMatrix2D((w/2,h/2),r.uniform(0,360),r.uniform(.78,1.05)*(.85 if 0 else 1)); A[:,2]+=[R-w/2,R-h/2]; t=cv2.warpAffine(l[:,::-1].copy() if r.rand()<.5 else l,A,(2*R,2*R),flags=cv2.INTER_CUBIC).clip(0,255); t[...,3]=t[...,3].clip(0,1); t[...,:3]*=r.uniform(.88,1.05); t[...,:3]=np.minimum(t[...,:3],t[...,3:]*255); dark(Lf,t,px(x)-R,py(y)-R,.55,6,6); lay_on(Lf,t,px(x)-R,py(y)-R)
Lf*=(ground*(1-water))[...,None]; a=Lf[...,3:]; vl=(.54+.06*np.clip(-wy/1.6,0,1))[...,None]; Lf[...,:3]=Lf[...,:3]*(1-vl)+a*np.array([248,234,206],np.float32)*vl; S=Lf+S*(1-a)
# clearings in the plain soil too
k=(.0*clear*(1-np.minimum(a[...,0],1)))[...,None]*S[...,3:]; S[...,:3]=S[...,:3]*(1-k)+np.array([236,212,172],np.float32)*k*S[...,3:]
e=np.exp(-((wy-gx)*U/1.6)**2)*(1-water)*(wx<3.05); S[...,:3]=S[...,:3]*(1-e[...,None])+INK*e[...,None]; S[...,3]=np.maximum(S[...,3],e)
# pond
v=np.clip(-wy/2.1,0,1)[...,None]; c=np.array([212,228,224],np.float32)*(1-v)+np.array([140,174,174],np.float32)*v; bx=int(px(2.95)); B=np.s_[int(py(0)):int(py(-2.4)),bx:W]; M=water[B]>.5; n=cv2.resize(nz(40,12)[::7],(W,H))[B]; T=np.clip(.10+.18*v[B][...,0]+.18*ss(.4,1.5,n),0,1)*M; L=lay(T.shape,strokes(np.zeros_like(T),T,6.5,M,.13,3,24,.004),6.5*(.04+.36*T),3,18); k=(L*.6)[...,None]; q=flat(c[B]*(1-k)+np.array([36,52,60],np.float32)*k,water[B]); lay_on(S,q,bx,int(py(0)))
mud=np.clip((-2.1+.05*sin(wx*4)-wy)*U+.5,0,1)*water; q=flat(big*.72+np.array([176,170,156],np.float32)*.28,mud); S=q+S*(1-q[...,3:])
for x in (3.42,3.86,4.33,4.80,5.12):
    h=r.uniform(.7,1.3); s=r.uniform(-.05,.05); P_=[(x+s*sin(t*4),-2.12+h*t) for t in np.linspace(0,1,7)]; o=win(x,-1.5); lay_on(S,ribbon(pts(P_,o),u(.02),u(.008),(104,140,84),int(x*9),.4),*o); C_=curve(pts(P_,o),34)/N; im=np.zeros((N*2,N*2),np.uint8)
    for j,(a_,b_) in enumerate(C_[1:]):
        for d in(-1,-.55,.55,1): l=u(.075)*(1-j/50)*r.uniform(.8,1.1); z=np.array([(a_,b_),(a_+d*l*.6,b_-l*.25),(a_+d*l,b_-l*.7)])*N*2; cv2.polylines(im,[(z*16).astype(np.int32)],False,255,3,cv2.LINE_AA,4)
    lay_on(S,flat(np.broadcast_to(np.array([70,104,62],np.float32),(N,N,3)),cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)/255),*o)
e=np.exp(-((wx-bank)*U*.55/1.5)**2)*(wy<.0)*(wy>-2.2); e=np.maximum(e,np.exp(-((wy+2.1-.05*sin(wx*4))*U/1.2)**2)*(wx>3.42)*.8)[...,None]; S[...,:3]=S[...,:3]*(1-e)+INK*e
# dry grass and stems
def blades(x0,x1,n,h0,h1):
    x=(x0+x1)/2; o=win(x,.35); im=np.zeros((N*2,N*2,4),np.uint8)
    for _ in range(n):
        a=r.uniform(x0,x1); h=r.uniform(h0,h1); t=r.uniform(-.13,.13)*h/.3; s=np.linspace(0,1,12); cx=a+t*s**1.7; cy=g(a)-.02+h*s; w=.009*(1-s)**.7; p=np.array(pts(list(zip(cx-w,cy))+list(zip(cx+w,cy))[::-1],o))*N*2; k=np.array([(212,176,108),(196,154,85),(224,196,138)][r.randint(3)])*r.uniform(.9,1.08); cv2.fillPoly(im,[(p*16).astype(np.int32)],(*[float(min(v,255)) for v in k],255),cv2.LINE_AA,4); cv2.polylines(im,[(p[12:]*16).astype(np.int32)],False,(48,38,30,255),2,cv2.LINE_AA,4)
    a=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32); a[...,3]/=255; lay_on(S,a,*o)
blades(1.28,3.02,130,.10,.42); blades(-6.2,-4.4,50,.05,.2)
for i,(x,y) in enumerate([(1.46,.32),(1.72,.86),(1.98,.32),(2.24,.86),(2.5,.32),(2.76,.86),(3.0,.32)]): o=win(x,.4); lay_on(S,ribbon(pts([(x,-.03),(x+.004,y*.5),(x,y-.1)],o),u(.026),u(.02),(212,172,112),i,.5),*o)
BR=[[(-.75,1.40),(-.2,1.62),(.45,1.74),(1.0,1.70),(1.55,1.80)],[(-3.4,1.48),(-2.95,1.72),(-2.4,1.80),(-1.85,1.92)],[(-4.1,1.43),(-4.6,1.72),(-5.2,1.80),(-5.75,1.95)]]; TW=[(-.05,0),(.52,0),(1.12,0),(-2.85,1),(-2.25,1),(-4.72,2),(-5.35,2)]
def at(b,x): q=sorted(BR[b]); return float(np.interp(x,[a for a,_ in q],[c for _,c in q]))
for x,b in TW: s=1 if BR[b][-1][0]>BR[b][0][0] else -1; y=at(b,x-.2*s); o=win(x,y); lay_on(S,ribbon(pts([(x-.2*s,y),(x,y+.16),(x+.13*s,y+.36)],o),u(.034),u(.01),(150,122,100),int(abs(x)*9),.5,.1,bark=True),*o)
for i,q in enumerate(BR): x=sum(a for a,_ in q)/len(q); o=win(x,1.7); lay_on(S,ribbon(pts(q,o),u(.15),u(.028),(150,124,104),i+40,.55,.08,bark=True),*o)
# trunks from the photo of one, with its own round shade
Lt=[]
for i,(x,w) in enumerate(TR):
    h=w/2; o=(px(x)-N/2,-30); q=[(x-h-.24,-.05),(x-h-.05,.18),(x-h+.02,.7),(x-h+.05,1.5),(x-h+.03,Y1+.6),(x+h-.04,Y1+.6),(x+h-.05,1.4),(x+h-.01,.6),(x+h+.05,.16),(x+h+.28,-.05),(x,-.07)]; m=shape(pts(q,o),i,2.2)
    a=tile('/tmp/mat/bark54.png',(.175,.02,.82,.86) if i else (.20,.10,.80,.98),0,(500,1010)); a=a[:,::-1].copy() if i else a; a=cv2.copyMakeBorder(a[:1010,:500],0,30,270,270,cv2.BORDER_REFLECT)[:N,:N]; a=even(a,(140,126,112),1.05); im=np.asarray(sheetm(a,np.ones((N,N),bool),4.4,big=6,ew=(0,0)))[...,:3].astype(np.float32); f=(XX-N/2)/(h*U); d=np.clip(.26*ss(.45,1.05,f)+.10*ss(.6,1.1,-f),0,1); im=im*.40+np.array([246,235,216],np.float32)*.60; im=im*(1-d[...,None])+np.array([44,34,30],np.float32)*d[...,None]; e=contour(m>.5,(-.6,-.8),1.,3.6,seed=i)[...,None]; t=flat(im*(1-e*.95)+INK*e*.95,m); lay_on(S,t,*o)
import pages; pages._m['m-woodh']=np.rot90(pic('m-wood')).copy()
LG=[(-.34,1.18,.98),(-3.04,-1.72,.54)]
for i,(a,e_,t) in enumerate(LG):
    o=win((a+e_)/2,t/2); m=shape(pts([(a-.02,-.06),(a-.14,t*.3),(a-.13,t*.7),(a,t),((a+e_)/2,t+.015),(e_,t),(e_+.13,t*.7),(e_+.13,t*.3),(e_+.02,-.06),((a+e_)/2,-.09)],o),i,2.4); b=stuff('m-rind',m,i,.44,edge=(1,3.6)); n_=shape(pts([(a+.03,t*.5),(a+.02,t*.84),(a+.2,t-.075),((a+e_)/2,t-.09),(e_-.2,t-.075),(e_-.02,t*.84),(e_-.02,t*.5),(e_-.03,t*.18),(e_-.22,.08),((a+e_)/2,.095),(a+.2,.08),(a+.03,t*.18)],o),i+5,2.); d=1-ss(0,26,nd.distance_transform_edt(n_>.5).astype(np.float32)); b=over(b,stuff('m-woodh',n_,i,.62,(255,240,205),dim=.4*d,edge=(1.,3.))); lay_on(S,b,*o)
def out(a,f,size=None,q=72):
    a=a.clip(0,None); c=a[...,:3]/np.maximum(a[...,3:],1/255); im=Image.fromarray(np.dstack([c,a[...,3]*255]).clip(0,255).round().astype(np.uint8)); im=im.convert('RGBa').resize(size,Image.LANCZOS).convert('RGBA') if size else im; im.save(A_[1]+'/'+f,quality=q,method=6,alpha_quality=80)
# snow and ice on a layer of their own
def cap(xs,f,h,seed):
    xs=np.linspace(xs[0],xs[-1],max(9,int((xs[-1]-xs[0])*14))); q=np.random.RandomState(seed+50); w=nd.gaussian_filter1d(q.randn(len(xs)),2.2); w/=np.abs(w).max(); E=np.minimum(xs-xs[0],xs[-1]-xs); k=np.clip(E/.16,0,1)**.5; top=[(x,f(x)+h*c*(.80+.24*b)+.004) for x,b,c in zip(xs,w,k)]; low=[(x,f(x)-(.010+.022*abs(np.sin(x*9+seed)))*min(1,c)) for x,c in zip(xs,k)]
    o=win((xs[0]+xs[-1])/2,f((xs[0]+xs[-1])/2)); m=shape(pts(top+low[::-1],o),seed,.8); M=m>.5; up=np.cumsum(M,0)/np.maximum(M.sum(0),1); T=ss(.45,1.,up)*(.5+.25*noise(seed+1,40))*M; L=lay((N,N),strokes(.05*noise(seed+2,60),T,5.,M,.14,seed,14,.02),5*(.05+.38*T),seed,14); c=np.array([253,253,252],np.float32)-(T[...,None]*np.array([50,32,10],np.float32)); e=contour(M,(-.6,-.8),.8,2.4,seed=seed); k=(1-(1-L*.6)*(1-e*.85))[...,None]; lay_on(C,flat(c*(1-k)+np.array([64,78,104],np.float32)*k,m),*o); return
    o=win((xs[0]+xs[-1])/2,f((xs[0]+xs[-1])/2)); lay_on(C,snow(pts([(x,f(x)) for x in xs],o),u(h),seed),*o)
for i,(a,b) in enumerate([(X0-.15,TR[1][0]-.62),(LG[0][1]+.14,3.06)]): cap(np.linspace(a,b,max(4,int((b-a)*4))),lambda x:g(x)-.01,.10,i)
for i,(a,e_,t) in enumerate(LG): cap(np.linspace(a-.1,e_+.1,8),lambda x:t-.03,.15,i+9)
for i,q in enumerate(BR): a,b=q[0][0],q[-1][0]; s=1 if b>a else -1; cap(np.sort(np.linspace(a+s*.42,b-s*.05,9)),lambda x:at(i,x)+.050-.035*abs((x-a)/(b-a)),.055,i+20)
o=win(4.2,0); ice=shape(pts([(3.0,.035),(3.8,.045),(4.6,.035),(5.5,.04),(5.5,-.06),(4.6,-.07),(3.8,-.055),(3.04,-.06)],o),2,1.); T=.3*(ice>.5); L=lay((N,N),strokes(np.full((N,N),.9,np.float32),T,7.,ice>.5,.05,2,10,.05),7*.12+0*T,2,10); e=contour(ice>.5,(-.6,-.8),.8,2.2); k=(1-(1-L*.6)*(1-e*.9))[...,None]; lay_on(C,flat(np.array([224,238,244],np.float32)*(1-k)+np.array([58,84,104],np.float32)*k,ice),*o); cap(np.linspace(3.5,4.5,7),lambda x:.032,.06,31)
out(S,'section.webp',q=66); out(C,'section-snow.webp',(2394,1170),66)
F=np.array([247,242,228],np.float32); im=S[...,:3]+F*(1-S[...,3:]); im=C[...,:3]+im*(1-C[...,3:]); cv2.imwrite('/tmp/v.jpg',cv2.resize(im[...,::-1],(2000,977),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8),[1,92]); cv2.imwrite('/tmp/v2.jpg',im[500:1500,900:2300,::-1].clip(0,255).astype(np.uint8),[1,90])
