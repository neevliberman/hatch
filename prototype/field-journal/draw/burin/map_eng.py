# the engraved map: eng.py <out prefix> <detail 1|3>. Red = pen on land, green = pen on water, blue = tree crowns
import sys,json,math,numpy as np,cv2,time
sys.path.insert(0,'/tmp/burin');from burin import strokes,lay,ss,G
from scipy.ndimage import map_coordinates as mc
t0=time.time();out=sys.argv[1];Z=float(sys.argv[2]) if len(sys.argv)>2 else 1.
K=int(sys.argv[3]) if len(sys.argv)>3 else 4096;q_=K/4096;up=lambda a:a if K==4096 else cv2.resize(a,(K,K),interpolation=cv2.INTER_CUBIC);kx=math.cos(math.radians(43.2));k=K/14.6
B=json.load(open('/home/user/hatch/prototype/field-journal/data/base.json'))
pt=lambda r:np.array([[((a+89)*kx/14.6+.5)*K,((43-b)/14.6+.5)*K] for a,b in r],np.float32)
def poly(L):
  m=np.zeros((K,K),np.uint8)
  for r in L:cv2.fillPoly(m,[(pt(r)*16).astype(np.int32)],255,cv2.LINE_AA,4)
  return m
core=poly(B['core']);water=poly(B['water']);land=(core>127)&(water<128)
C=dict(np.load('cover.npz'));f=lambda n,s:up(G(C[n].astype(np.float32)/255,s))   # softened on the 4096 grid, then brought to size
u=1/Z                                               # pen size
wood=f('f',10*u+3)+f('c',10*u+3)+.8*f('s',10*u+3);con=f('c',30)+.6*f('s',30);crop=f('a',12);grass=f('g',12)+f('p',12);wet=f('m',14)
el=np.load('el.npy').astype(np.float32)
r=np.random.RandomState(4)
ink=np.zeros((K,K),np.float32);crown=np.zeros((K,K),np.float32)
inside=cv2.erode(land.astype(np.uint8),np.ones((5,5)))>0
# hills: lines down the slope, thick on the side away from the light (light from the upper left)
e=G(el,(8*u+3)/q_**.5);gx=up(cv2.Sobel(e,cv2.CV_32F,1,0)/8);gy=up(cv2.Sobel(e,cv2.CV_32F,0,1)/8);del e;sl=np.hypot(gx,gy);th=np.arctan2(gy,gx)
shade=(gx*.7+gy*.7)                                 # rising toward the lower right = lit? the light side falls toward the light
dark=ss(.65,3.6,sl)*(.3+.7*ss(-.6,1.4,-shade))
print('slope',np.percentile(sl[land],[50,90,99]),round(time.time()-t0))
hill=np.clip(dark,0,1)*inside*(1-ss(.4,.8,wood))
L=strokes(th,hill,(13-4*hill)*u,inside&(hill>.12),mt=.13,seed=2,ml=16*u,wander=.02)
ink=np.maximum(ink,lay((K,K),L,(1.6+3.8*hill)*u**.9,seed=1,taper=12*u,S=2)*(.5+.5*hill));print('hills',len(L),round(time.time()-t0))
# ploughland: furrows, each block of fields its own way
warp=lambda q:cv2.resize(G(np.random.RandomState(q).randn(256,256).astype(np.float32),9),(K,K),interpolation=cv2.INTER_CUBIC)*9*16
ids=np.zeros((K,K),np.float32);RC=[]
def cut(x,y,w,h):                                   # the land was surveyed in a grid: blocks inside blocks
  if max(w,h)<(70+70*r.rand())*u*1.6:RC.append((x,y,w,h));return
  t=.36+.28*r.rand()
  if w>h:cut(x,y,w*t,h);cut(x+w*t,y,w*(1-t),h)
  else:cut(x,y,w,h*t);cut(x,y+h*t,w,h*(1-t))
cut(0,0,K,K);n=len(RC)
for q,(x,y,w,h) in enumerate(RC):ids[int(y):int(y+h)+1,int(x):int(x+w)+1]=q
gy0,gx0=np.mgrid[0:K,0:K].astype(np.float32);ids=cv2.remap(ids,gx0+warp(1),gy0+warp(2),cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE).astype(int)
ang=np.where(r.rand(n)<.5,0,np.pi/2)+r.randn(n)*.05;ang=ang.astype(np.float32)[ids];qu=(.25+.75*r.rand(n)).astype(np.float32)[ids]
edge=(cv2.morphologyEx(ids.astype(np.float32),cv2.MORPH_GRADIENT,np.ones((max(3,int(4*u)|1),)*2))>0)
fur=ss(.42,.8,crop)*qu*(1-ss(.15,.45,wood))*(1-ss(.04,.16,hill))
L=strokes(ang,fur,13*u,inside&~edge&(fur>.16),mt=.16,seed=5,ml=26*u,wander=.012)
ink=np.maximum(ink,lay((K,K),L,(1.2+1.3*fur)*u**.9,seed=2,taper=14*u,S=2)*(.30+.35*fur));print('furrows',len(L),round(time.time()-t0))
# stamps
def stamp(kind,s):
  S=8;w=int(64*S);a=np.zeros((w,w),np.uint8);m=np.zeros((w,w),np.uint8);c=w/2;q=lambda P:[(np.array(P)*16).astype(np.int32)]
  R=np.random.RandomState(s);ln=lambda P,t:cv2.polylines(a,q(P),False,255,max(1,int(t*S)),cv2.LINE_AA,4)
  if kind=='oak':
    n=R.randint(6,9);rx=21*S*(1+.1*R.randn());ry=17*S*(1+.1*R.randn());cy=c-2*S;ph=R.rand()*6
    T=np.linspace(0,2*np.pi,240);lob=1+.13*np.abs(np.sin(T*n/2+ph))-.06+.04*np.sin(T*3+ph);X=c+np.cos(T)*rx*lob;Y=cy+np.sin(T)*ry*lob
    cv2.fillPoly(m,q(np.stack([X,Y],1)),255,cv2.LINE_AA,4)
    for i in range(240):
      lit=-(np.cos(T[i])*.7+np.sin(T[i])*.7);t=1.6+1.7*max(0,-lit)
      if lit>.75 and R.rand()<.75:continue
      ln([[X[i],Y[i]],[X[(i+2)%240],Y[(i+2)%240]]],t)
    for j in range(13):                              # hatching on the shaded side, following the crown
      v=.08+.069*j;h_=.45+.75*v*(.8+.4*R.rand());aa=np.linspace(.62-h_,.62+h_,24);ln(np.stack([c+np.cos(aa)*rx*v*1.02,cy+np.sin(aa)*ry*v*1.02],1),1.0+.9*v)
    for j in range(16):
      q1=R.rand()*6.3;v=.25+.6*R.rand()**.5;x=c+np.cos(q1)*rx*v;y=cy+np.sin(q1)*ry*v;aa=np.linspace(3.4,6.0,8);ln(np.stack([x+np.cos(aa)*2.6*S,y+np.sin(aa)*2*S],1),1.1)
    ln([[c,cy+ry*.98],[c+S*.5,cy+ry+7*S]],3.4);ln([[c+2*S,cy+ry+7*S],[c+19*S,cy+ry+4*S]],1.8);ln([[c+5*S,cy+ry+4.5*S],[c+17*S,cy+ry+1.5*S]],1.5)
  elif kind=='pine':
    h=50*S*(1+.08*R.randn());top=c-h*.56;wd=12.5*S*(1+.1*R.randn());N=8;pl=[[c,top]]
    for i in range(1,N+1):
      y=top+h*.86*i/N;pl.append([c+wd*i/N*(1+.15*R.randn()),y+2*S]);pl.append([c+wd*(i-.45)/N*.75,y+.5*S])
    rt=pl[1:];lf=[[2*c-x,y] for x,y in rt][::-1];cv2.fillPoly(m,q([pl[0]]+rt+lf),255,cv2.LINE_AA,4)
    ln(pl,2.6)
    for i in range(1,N+1):
      y=top+h*.86*i/N;x=wd*i/N;ln([[c-x*.95,y+1.5*S],[c-x*.35,y-1.5*S]],1.6)
      for g in(.3,.6,.85):ln([[c+x*g*.2,y-3*S],[c+x*g,y+.6*S]],1.9)
    ln([[c,top+h*.8],[c,top+h]],3);ln([[c+1*S,top+h],[c+14*S,top+h-2.5*S]],1.8)
  elif kind=='tuft':
    for g in np.linspace(-1,1,5):
      T=np.linspace(0,1,8);ln(np.stack([c+g*3*S+g*T**1.6*9*S,c+8*S-T*(15-4*abs(g))*S*(1+.15*R.randn())],1),1.7)
  elif kind=='reed':
    for j in range(3):x=(R.rand()-.5)*10*S;ln([[c-15*S+x,c+(j*5)*S],[c+15*S+x-j*3*S,c+(j*5)*S]],1.6)
    for g in(-.5,.1,.6):ln([[c+g*10*S,c],[c+g*13*S,c-(11+3*R.rand())*S]],1.6)
  return a.astype(np.float32)/255,m.astype(np.float32)/255
ST={q:[stamp(q,s) for s in range(12)] for q in('oak','pine','tuft','reed')}
cache={}
def put(kind,i,x,y,s,flip,al=1.,tint=1.):
  z=max(6,int(round(64*s)));key=(kind,i,z,flip)
  if key not in cache:
    a,m=ST[kind][i];a=cv2.resize(a,(z,z),interpolation=cv2.INTER_AREA);m=cv2.resize(m,(z,z),interpolation=cv2.INTER_AREA);cache[key]=(a,m)
  a,m=cache[key];x0,y0=int(x-z/2),int(y-z/2)
  if x0<0 or y0<0 or x0+z>=K or y0+z>=K:return
  s_=np.s_[y0:y0+z,x0:x0+z];ink[s_]=np.maximum(ink[s_]*(1-m),a*al*.95);crown[s_]=crown[s_]*(1-m)+m*tint
def scatter(p,sep,seed):                            # evenly spread points, kept where p says so
  R=np.random.RandomState(seed);g=sep;ny=int(K/(g*.8));nx=int(K/g);o=[]
  for j in range(ny):
    for i in range(nx):
      x=(i+.5+.5*(j%2)+(R.rand()-.5)*.62)*g;y=(j+.5+(R.rand()-.5)*.5)*g*.8
      if 8<x<K-8 and 8<y<K-8 and inside[int(y),int(x)] and R.rand()<p[int(y),int(x)]:o.append((x,y))
  return o
for x,y in scatter(ss(.3,.75,grass)*.7*(1-ss(.2,.5,wood)),46*u,7):put('tuft',r.randint(12),x,y,.72*u*(.85+.3*r.rand()),0,.62)
for x,y in scatter(ss(.12,.4,wet)*.8,52*u,8):put('reed',r.randint(12),x,y,.8*u,0,.7)
T=scatter(ss(.16,.62,wood)**1.1,33*u,9);T.sort(key=lambda q:q[1])
for x,y in T:
  c_=con[int(y),int(x)];d=.74+.26*ss(-2,2,-shade[int(y),int(x)])
  if r.rand()<ss(.10,.34,c_)*.9:put('pine',r.randint(12),x,y,.62*u*(.85+.35*r.rand()),0,d,.18+.14*r.rand())
  else:put('oak',r.randint(12),x,y,.74*u*(.8+.4*r.rand()),0,d,.5+.5*r.rand())
print('trees',len(T),round(time.time()-t0));ink*=land
# water: lines that repeat the shore, closer and firmer beside it
wm=(water>127).astype(np.uint8);d=cv2.distanceTransform(wm,cv2.DIST_L2,5);dd=d>2;d=np.where(d<40*u,G(d,2.2),G(d,12*u));nz=G(r.randn(K,K).astype(np.float32),26)*26*3.5;wl=np.zeros((K,K),np.float32);q=9*u;gap=9.5*u
nl=int(19*q_**.8)
for i in range(nl):
  w=max(.8,(3.3-.09*i*19/nl))*u**.9*(1+.35*nz.clip(-1,1));wl=np.maximum(wl,(1-ss(w*.5-.6,w*.5+.8,np.abs(d-q+nz*i*.12)))*(1-i/(nl+.5))**1.1);q+=gap;gap*=1.115**(19/nl)
wl*=dd;print('water',round(time.time()-t0))
cv2.imwrite(out+'.png',np.dstack([crown*255,wl*255,ink*255]).clip(0,255).astype(np.uint8))
