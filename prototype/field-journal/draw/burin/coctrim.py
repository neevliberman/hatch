import cv2,numpy as np
from PIL import Image,ImageDraw
a=cv2.imread('coc-ink.png',-1); a=a[118:]; H,W=a.shape[:2]
# twig axis near the foot
def mid(y): x=np.nonzero(a[y,:,3]>128)[0]; return x.min(),x.max()
p=[(y,)+mid(y) for y in range(H-150,H-4,12)]; print(p)
y=np.array([q[0] for q in p]); m=np.array([(q[1]+q[2])/2 for q in p]); k,c=np.polyfit(y,m,1); d=np.array([k,1.])/np.hypot(k,1); n=np.array([d[1],-d[0]])
w=np.mean([q[2]-q[1] for q in p[-6:]])*d[1]; e=np.array([k*(H-1)+c,H-1])-d*(abs(n[1])*w/2+w*.22+4)
Y,X=np.mgrid[0:H,0:W]; s=(X-e[0])*d[0]+(Y-e[1])*d[1]; t=(X-e[0])*n[0]+(Y-e[1])*n[1]
cap=np.sqrt(np.clip(1-(t/(w/2))**2,0,1))*w*.2; near=Y>H-160; a[...,3][near&(s>cap)]=0
S=6; box=int(w); im=Image.new('RGBA',(2*box*S,2*box*S),(0,0,0,0)); D=ImageDraw.Draw(im); th=np.linspace(0,2*np.pi,90)
def ell(f): return [tuple(((n*np.cos(q)*w/2*f+d*np.sin(q)*w*.2*f)+box)*S) for q in th]
D.polygon(ell(1.02),fill=(38,30,30,255)); D.polygon(ell(.84),fill=(214,190,146,255))
for f in (.66,.48,.3): D.line(ell(f),fill=(70,48,36,255),width=S+(f<.4)*2)
D.polygon(ell(.13),fill=(60,38,28,255))
im=np.array(im.resize((2*box,2*box),Image.LANCZOS))[...,[2,1,0,3]].astype(float); x0,y0=int(e[0]-box),int(e[1]-box); h=min(H-y0,2*box); ww=min(W-x0,2*box); q=a[y0:y0+h,x0:x0+ww]; im=im[:h,:ww]; al=im[...,3:]/255
q[...,:3]=q[...,:3]*(1-al)+im[...,:3]*al; q[...,3]=np.maximum(q[...,3],im[...,3]); cv2.imwrite('coc2-ink.png',a); cv2.imwrite('coc.webp',a,[cv2.IMWRITE_WEBP_QUALITY,88])
