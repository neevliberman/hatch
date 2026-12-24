import sys,cv2,numpy as np
from q import find,img,T
def sheet(name,qs,S=170,N=10):
    R=[]
    for q in qs:
        l=find(q); l=l[:N]; I=list(T(8).map(img,l)); c=[]
        for k in range(N):
            t=np.full((S,S,3),255,np.uint8)
            if k<len(l) and I[k] is not None:
                i=I[k]; z=min(S/i.shape[0],S/i.shape[1]); i=cv2.resize(i,None,fx=z,fy=z,interpolation=cv2.INTER_AREA); t[:i.shape[0],:i.shape[1]]=i; cv2.putText(t,str(k),(3,16),0,.55,(255,255,255),4,cv2.LINE_AA); cv2.putText(t,str(k),(3,16),0,.55,(0,0,220),1,cv2.LINE_AA)
            c.append(t)
        h=np.full((18,S*N,3),235,np.uint8); cv2.putText(h,q+f'  ({len(l)})',(4,14),0,.48,(0,0,0),1,cv2.LINE_AA); R+=[h,np.hstack(c)]
    cv2.imwrite(name,np.vstack(R)); print(name,[len(find(q)) for q in qs])
if __name__=='__main__': sheet(sys.argv[1],sys.argv[2:])
