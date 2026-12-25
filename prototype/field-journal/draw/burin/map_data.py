# joins the tiles: elevation (m) and shares of each land cover, on the map's own grid (x = lng, y = lat), 4096 square
import numpy as np,cv2,math
from PIL import Image
K=4096;kx=math.cos(math.radians(43.2));W,N,D=-89-7.3/kx,50.3,14.6
z=8;n=256*2**z
xs=(W+(np.arange(K)+.5)/K*D/kx+180)/360*n;lat=N-(np.arange(K)+.5)/K*D;ys=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n
x0,y0=int(xs[0])//256,int(ys[0])//256;x1,y1=int(xs[-1])//256,int(ys[-1])//256
E=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
for y in range(y0,y1+1):
  for x in range(x0,x1+1):
    a=np.asarray(Image.open(f'el/{x}_{y}.png').convert('RGB')).astype(np.float32);E[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
mx,my=np.meshgrid((xs-x0*256-.5).astype(np.float32),(ys-y0*256-.5).astype(np.float32))
el=cv2.remap(cv2.GaussianBlur(E,(0,0),.8),mx,my,cv2.INTER_LINEAR);np.save('el.npy',el)
# colours of the NLCD legend, to classes
P={(209,222,248):'w',(70,107,159):'w',(222,197,197):'u',(217,146,130):'u',(235,0,0):'u',(171,0,0):'u',(179,172,159):'b',(104,171,95):'f',(28,95,44):'c',(181,197,143):'f',(204,184,121):'g',(223,223,194):'g',(220,217,57):'p',(171,108,40):'a',(184,217,235):'s',(108,159,184):'m'}
L=np.vstack([np.hstack([np.asarray(Image.open(f'nl/{j}_{i}.png').convert('RGB')) for i in range(4)]) for j in range(4)]).astype(np.int32)
code=L[...,0]*65536+L[...,1]*256+L[...,2];u,c=np.unique(code,return_counts=True)
print([(((v>>16)&255,(v>>8)&255,v&255),round(q/code.size,4)) for v,q in sorted(zip(u,c),key=lambda t:-t[1])[:22]])
out={};small=[tuple(((v>>16)&255,(v>>8)&255,v&255)) for v in u];near={}
for v in u:
  c3=np.array([(v>>16)&255,(v>>8)&255,v&255]);d=[(np.abs(c3-np.array(q)).max(),t) for q,t in P.items()];d=min(d);near[v]=d[1] if d[0]<=9 else ''
for k in 'wubfcgpasm':
  m=np.isin(code,[v for v in u if near[v]==k]).astype(np.uint8);out[k]=cv2.resize(m*255,(K,K),interpolation=cv2.INTER_AREA)
np.savez('cover.npz',**out);print({k:round(float(v.mean())/255,3) for k,v in out.items()},el.min(),el.max())
