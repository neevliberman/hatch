"""cut-outs with a ruler: y from 1 (top) to -1 (bottom) of the outline, x in the same unit"""
import sys,cv2,numpy as np
L=[l.split()[0] for l in open('picks.txt')]; a,b,o=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; T=[]
for n in L[a:b]:
    try: z=np.load(f'npz/{n}.npz')
    except Exception: continue
    c=z['c'][:,:,::-1].copy(); m=z['core']>.5; ys,xs=np.nonzero(m); y0,y1=ys.min(),ys.max(); u=(y1-y0)/2; cx=c.shape[1]/2
    cs,_=cv2.findContours(m.astype(np.uint8),0,1); cv2.drawContours(c,cs,-1,(0,0,255),2)
    for t in np.arange(-1,1.01,.1):
        y=int(y0+(1-t)*u); big=abs(t*2-round(t*2))<.01; cv2.line(c,(int(cx-u*.6),y),(int(cx+u*.6),y),(255,90,0) if big else (190,190,60),2 if big else 1)
    for t in np.arange(-.6,.61,.1):
        x=int(cx+t*u); cv2.line(c,(x,y0),(x,y1),(255,90,0) if abs(t*2-round(t*2))<.01 else (190,190,60),2 if abs(t)<.01 else 1)
    k=480/max(c.shape[:2]); c=cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); q=np.full((480,480,3),255,np.uint8); q[:c.shape[0],:c.shape[1]]=c; cv2.putText(q,n[:22],(4,470),0,.6,(0,0,200),2); T.append(q)
while len(T)%4: T.append(np.full((480,480,3),255,np.uint8))
cv2.imwrite(o,np.vstack([np.hstack(T[i:i+4]) for i in range(0,len(T),4)]))
