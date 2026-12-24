"""Cuts the subjects out of the reference photos: the model's rough shape, then the edge itself from colour."""
import sys,os; sys.path[:0]=['/home/user/hatch/prototype/field-journal/draw','/tmp/young']; os.chdir('/tmp/young')
import cut,cv2,numpy as np
from scipy import ndimage as nd
R='/tmp/ref/'; O='/tmp/burin/'
def do(name,f,box=None,it=4,seed=None):
    im=cv2.imread(R+f+'.jpg'); 
    if box: a,b,c,d=box; H,W=im.shape[:2]; im=im[int(b*H):int(d*H),int(a*W):int(c*W)]
    m=cut.matte(im); g=np.full(m.shape,cv2.GC_PR_BGD,np.uint8); g[m>.35]=cv2.GC_PR_FGD; e=nd.binary_erosion(m>.6,iterations=9); g[e]=cv2.GC_FGD; g[~nd.binary_dilation(m>.15,iterations=26)]=cv2.GC_BGD
    cv2.grabCut(im,g,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK); q=((g==1)|(g==3)); l,n=nd.label(q); s=nd.sum(q,l,range(1,n+1)); q=nd.binary_fill_holes(np.isin(l,1+np.flatnonzero(s>.03*s.max())))
    cv2.imwrite(O+name+'.png',np.dstack([im,q.astype(np.uint8)*255])); v=im.copy(); v[~q]=(255,0,255); print(name,im.shape,q.mean()); return v
V=[do('leafA','rubra0',(0,0,1,.965)),do('leafB','rubra1',(0,0,1,.965)),do('leafC','rubra23'),do('leafD','rubra4',(0,0,.8,.93)),do('acorn','rubra4',(.2,.66,.48,.95)),do('chry','chry45'),do('coc','coc41',(.2,.05,.9,1))]
W=np.zeros((1000,2000,3),np.uint8)
for k,v in enumerate(V): z=min(490/v.shape[1],490/v.shape[0]); v=cv2.resize(v,None,fx=z,fy=z,interpolation=cv2.INTER_AREA); W[k//4*500:k//4*500+v.shape[0],k%4*500:k%4*500+v.shape[1]]=v
cv2.imwrite('/tmp/v.jpg',W)
