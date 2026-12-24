from burin import *
import sys
def leaf(name,z=1.,sep=7.5,light=(-.6,-.8),deep=1.,seed=1,green=None):
    c,m=read(name,z); 
    if name=='leafC': yy=np.arange(m.shape[0])[:,None]; m=m&~((yy>1625*z)&(lab(c)[...,0]<47))      # the stalk's own shadow
    m=nd.binary_opening(m,iterations=1); l_,n_=nd.label(m); m=l_==1+int(np.argmax(nd.sum(m,l_,range(1,n_+1)))); y,x=np.nonzero(m); p=12; b=slice(max(0,y.min()-p),y.max()+p),slice(max(0,x.min()-p),x.max()+p); c,m=c[b],m[b]; c=fill(c,m,3); L=lab(c); l=L[...,0]; size=np.sqrt(m.sum())
    # veins: pale and yellow
    v=l+.5*L[...,2]; big=ridges(v,m,(4.,7.),1); fine=ridges(v,m,(1.8,2.6),1); q=np.percentile(big[m],98.5); vein=ss(.25,1.,big/q); fv=ss(.25,1.1,fine/np.percentile(fine[m],98))
    t,co=grain(vein*60+v*.35,m,2.2,size*.035); t2,co2=grain(vein*60+v*.35,m,2.2,size*.09); k=ss(.25,.6,co); t=np.arctan2(np.sin(2*t)*k+np.sin(2*t2)*(1-k),np.cos(2*t)*k+np.cos(2*t2)*(1-k))/2
    # tone: the leaf's own light and dark, stretched, with its fine relief
    lo=mb(l,m,size*.05); a,bb=np.percentile(l[m],(3,97)); T=1-(l-a)/(bb-a); rel=(mb(l,m,size*.012)-l)/9; T=np.clip(.16+.62*T+.42*rel,0,1.1)*deep
    side=G(np.roll(vein,(3,3),(0,1)),2.2)*(1-vein); T=T+.5*side; T=np.clip(T*(1-.95*vein)*(1-.45*fv),0,1)
    lead=np.clip(mb(T,m,size*.02),.12,1)*(vein<.75); W1=sep*(.07+.66*T**1.35)
    A=lay(m.shape,strokes(t,lead,sep,m,.06,seed,34,.012),W1,seed,26)
    T2=ss(.55,1.,mb(T,m,3)); B=lay(m.shape,strokes(t+.95,T2,sep*.9,m,.12,seed+1,16),sep*.40*T2,seed+1)
    C=lay(m.shape,strokes(t+.12,ss(.2,.75,T)*(vein<.5),sep*.62,m,.1,seed+2,10,.05),np.full(m.shape,.9,np.float32),seed+2,8)
    # the net of small veins, a hairline each, only on the far side of each
    net=np.clip(G(np.roll(fv,(1,1),(0,1)),.8)-fv*.8,0,1)*.9
    # wash: the leaf's colours, deeper and clearer, paper showing through at the lights
    f=c.astype(np.uint8); f=cv2.bilateralFilter(f,9,26,7); F=lab(f.astype(np.float32)); F[...,0]=np.clip((F[...,0]-a)/(bb-a),0,1.15)*46+26; F[...,1:]*=1.28
    hue=np.arctan2(F[...,2],F[...,1]); ch=np.hypot(F[...,1],F[...,2]); hue=np.where(hue>2.2,2.2+(hue-2.2)*.42,np.where(hue<-2.2,2.95,hue)); leafy=(hue>1.9); ch=np.where(leafy,np.clip(ch,20,60),ch); F[...,1]=ch*np.cos(hue); F[...,2]=ch*np.sin(hue)      # one family of greens, whatever the light was
    if green: F[...,1]=F[...,1]*green[0]; F[...,2]=F[...,2]*green[1]
    F[...,0]+=16*vein; F[...,2]+=10*vein; w=rgb(F)
    e=contour(m,light,.7,3.6); ink=1-(1-A*.93)*(1-B*.8)*(1-C*.35)*(1-net*.55)*(1-e*.95); return finish(w,ink,m)
if __name__=='__main__':
    im=leaf(sys.argv[1],float(sys.argv[2])); cv2.imwrite(f'/tmp/burin/{sys.argv[1]}-ink.png',cv2.cvtColor(im,cv2.COLOR_RGBA2BGRA)); print(im.shape); H,W=im.shape[:2]; show(im,'/tmp/v.jpg',z=1000/max(H,W)); show(im,'/tmp/v2.jpg',box=(W//2-400,H//2-300,W//2+400,H//2+300))
