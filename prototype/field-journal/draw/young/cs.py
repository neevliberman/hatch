import sys,os,cv2,numpy as np; from picks import P
S=170; ks=[k for k in P if os.path.exists(f'cut/{k}.npz')]; ks=[k for k in ks if len(sys.argv)<3 or str(k) in sys.argv[2:]] ; o=[]
for k in ks:
    z=np.load(f'cut/{k}.npz'); m=z['m'][...,None]/255.; i=z['c']*m+np.array([228,241,246])*(1-m); q=S/max(i.shape[:2]); i=cv2.resize(i.astype(np.uint8),None,fx=q,fy=q,interpolation=cv2.INTER_AREA); t=np.full((S+16,S,3),(228,241,246),np.uint8); t[16:16+i.shape[0],:i.shape[1]]=i[:S,:S]; cv2.putText(t,str(k),(2,12),0,.42,(0,0,200),1,cv2.LINE_AA); o.append(t)
while len(o)%11: o.append(np.full_like(o[0],255))
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(o[i:i+11]) for i in range(0,len(o),11)])); print(len(ks))
