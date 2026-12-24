from solid import *
import solid as So
O={}
_c=So.crop
def crop(c,m,p=14):
    r=_c(c,m,p); O['b']=(r[2][1].start,r[2][0].start); return r
So.crop=crop
def over(a,b,at):
    h,w=b.shape[:2]; x,y=at; q=a[y:y+h,x:x+w]; al=b[...,3:].astype(np.float32)/255; A=q[...,3:]/255; o=al+A*(1-al); q[...,:3]=(b[...,:3]*al+q[...,:3]*A*(1-al))/np.maximum(o,1e-3); q[...,3:]=o*255
import pupa as Pu
s=So.stem(); so=O['b']; p=Pu.pupa(); po=(705-14,219-14); W=max(so[0]+s.shape[1],po[0]+p.shape[1]); H=max(so[1]+s.shape[0],po[1]+p.shape[0])
# the stalk alone (its cut-out carried a slip of background), and the silk it hangs from, thread by thread
a=np.zeros((H,W,4),np.float32); over(a,s,so); q=p.astype(np.float32).copy(); 
ys,xs=np.nonzero(q[:60,:,3]>150); cx,cy=xs.mean()+po[0],ys.min()+po[1]+6; print('pad',cx,cy)
S=4
from PIL import Image,ImageDraw
im=Image.new('RGBA',(420*S,300*S),(0,0,0,0)); d=ImageDraw.Draw(im); r=np.random.default_rng(4); ax=np.array([np.cos(-.545),np.sin(-.545)]); nx=np.array([-ax[1],ax[0]])
def thread(col,w,n,rx,ry):
    for _ in range(n):
        an=r.uniform(0,2*np.pi); R=r.uniform(.35,1.)*np.array([rx*np.cos(an),ry*np.sin(an)]); c0=np.array([210,150])+r.normal(0,5,2); e=c0+ax*R[0]+nx*R[1]; k=(c0+e)/2+nx*r.normal(0,7)+ax*r.normal(0,5); t=np.linspace(0,1,26)[:,None]; P=(1-t)**2*c0+2*t*(1-t)*k+t*t*e
        for i in range(25): ww=w*S*(1-.75*t[i,0]); d.line([tuple(P[i]*S),tuple(P[i+1]*S)],fill=col,width=max(1,int(ww)))
thread((30,24,26,255),2.6,70,104,33); thread((246,240,224,255),2.3,190,96,28); thread((30,24,26,255),1.1,60,84,24); thread((255,252,242,255),1.6,60,70,20)
im=np.array(im.resize((420,300),Image.LANCZOS)); at=(int(cx-210),int(cy-150)); y0=max(0,-at[1]); over(a,im[y0:],(at[0],at[1]+y0)); over(a,q,po); im=Image.new('RGBA',(420*S,300*S),(0,0,0,0)); d=ImageDraw.Draw(im); thread((30,24,26,255),1.8,9,50,17); thread((250,245,230,255),2.0,46,46,16); im=np.array(im.resize((420,300),Image.LANCZOS)); over(a,im[y0:],(at[0],at[1]+y0+6))
a=a.clip(0,255).astype(np.uint8); cv2.imwrite('pupa-ink.png',cv2.cvtColor(a,cv2.COLOR_RGBA2BGRA)); cv2.imwrite('pupa.webp',cv2.cvtColor(a,cv2.COLOR_RGBA2BGRA),[cv2.IMWRITE_WEBP_QUALITY,88])
