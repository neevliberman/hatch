import sys,cv2; from build import *
r=crop(flatten(draw(sys.argv[1]))); x=on(r['ink']).clip(0,255).astype(np.uint8); y=on(r['pen']).clip(0,255).astype(np.uint8); print(x.shape); k=float(sys.argv[3]) if len(sys.argv)>3 else 1; w=x.shape[1]//2
t=np.hstack([x[:,:w],y[:,w:]]); cv2.imwrite(sys.argv[2],cv2.resize(t,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)[:,:,::-1])
