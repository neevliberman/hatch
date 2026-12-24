import cv2,numpy as np
from scipy import ndimage as nd
im=cv2.imread('/tmp/ref/chry29.jpg'); H,W=im.shape[:2]; o=np.array([.3*W+0,.05*H]); z=.45*W/660
P=lambda q: ((np.array(q,float)-[667,0])*z+o).astype(np.int32)
body=P([(985,185),(1035,195),(1110,240),(1170,330),(1212,455),(1195,560),(1165,650),(1125,780),(1085,900),(1030,1000),(980,1022),(850,1020),(750,970),(735,900),(760,720),(775,560),(770,430),(800,330),(870,260),(950,205)])
stalk=P([(958,85),(1002,85),(1000,130),(1020,195),(955,205),(968,150)]); br=P([(560,250),(667,190),(985,0),(1100,-60),(1500,-160),(1500,-20),(1327,25),(1040,112),(667,322),(560,385)])
# generous: the paint decides at the edge
t=np.full((H,W),cv2.GC_BGD,np.uint8); a=np.zeros((H,W),np.uint8); cv2.fillPoly(a,[body],1); cv2.fillPoly(a,[stalk],1); b=np.zeros((H,W),np.uint8); cv2.fillPoly(b,[br],1); A=a|b
t[nd.binary_dilation(A,iterations=26)]=cv2.GC_PR_BGD; t[A>0]=cv2.GC_PR_FGD; t[nd.binary_erosion(a,iterations=22)|nd.binary_erosion(b,iterations=34)]=cv2.GC_FGD; s=np.zeros((H,W),np.uint8); cv2.fillPoly(s,[stalk],1); t[nd.binary_erosion(s,iterations=5)]=cv2.GC_FGD
def cutit(t,am):
    t=t.copy(); cv2.grabCut(im,t,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); q=(t==1)|(t==3); q=nd.binary_opening(q,iterations=3)|(s>0)&(t!=0)&q; l,n=nd.label(q); c=nd.sum(q,l,range(1,n+1)); return nd.binary_fill_holes(l==1+int(np.argmax(c)))
t1=t.copy(); far=nd.binary_dilation(a,iterations=24); t1[~far]=0; t1[(b>0)&~nd.binary_dilation(s,iterations=2)&(np.arange(H)[:,None]<o[1]+185*z)]=0; q1=cutit(t1,a)
t2=t.copy(); t2[nd.binary_erosion(a,iterations=2)&~(b>0)]=0; t2[~nd.binary_dilation(b,iterations=20)]=0; q2=cutit(t2,b)
cv2.imwrite('/tmp/burin/chry.png',np.dstack([im,q1.astype(np.uint8)*255])); cv2.imwrite('/tmp/burin/stem.png',np.dstack([im,q2.astype(np.uint8)*255]))
v=im.copy(); v[~(q1|q2)]=(255,0,255); v[q2&~q1]=v[q2&~q1]//2+np.array((0,0,120),np.uint8); w=np.hstack([cv2.resize(im,(900,900)),cv2.resize(v,(900,900),interpolation=cv2.INTER_AREA)]); cv2.imwrite('/tmp/v.jpg',w)
