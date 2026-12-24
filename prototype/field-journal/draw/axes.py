"""dragonfly frames with a ruler in body units, after an ax guess"""
import sys,cv2; from build import *
for a in sys.argv[2:]:
    pass
T=[]
for a in sys.argv[2:]:
    n,ax=a.split(':'); v=[float(x) for x in ax.split(',')]; sp=dict(ax=((v[0],v[1]),(v[2],v[3])),span=5.6,top=1.8,foot=1.2); c,core,soft,u,top=frame(n,sp,300); c=c.clip(0,255).astype(np.uint8)[:,:,::-1].copy(); W=c.shape[1]
    for t in np.arange(-1,1.9,.2): y=int(top+(1-t)*u); cv2.line(c,(0,y),(W,y),(255,90,0) if abs(t-1)<.01 or abs(t+1)<.01 or abs(t)<.01 else (210,190,90),1)
    for t in np.arange(-2.6,2.7,.2): x=int(W/2+t*u); cv2.line(c,(x,0),(x,c.shape[0]),(255,90,0) if abs(t)<.01 or abs(abs(t)-2)<.01 else (210,190,90),1)
    cv2.putText(c,n[:20],(4,16),0,.5,(0,0,200),1); T.append(c)
while len(T)%2: T.append(T[0]*0)
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(T[i:i+2]) for i in range(0,len(T),2)]))
