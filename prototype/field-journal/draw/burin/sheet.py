import cv2,numpy as np,sys
F=sys.argv[2:]; W=np.full((1300,2000,3),(228,243,251),np.uint8)
def over(f): a=cv2.imread(f'/tmp/burin/{f}-ink.png',-1).astype(np.float32); k=a[...,3:]/255; return (a[...,:3]*k+np.array((228,243,251))*(1-k)).astype(np.uint8)
n=len(F); w=2000//n
for i,f in enumerate(F):
    v=over(f); z=min((w-20)/v.shape[1],630/v.shape[0]); q=cv2.resize(v,None,fx=z,fy=z,interpolation=cv2.INTER_AREA); W[5:5+q.shape[0],i*w+10:i*w+10+q.shape[1]]=q; h,x=v.shape[:2]; c=v[max(0,h//2-320):h//2+320,max(0,x//2-w//2):x//2+w//2-10]; W[650:650+c.shape[0],i*w:i*w+c.shape[1]]=c
cv2.imwrite(sys.argv[1],W,[1,93])
