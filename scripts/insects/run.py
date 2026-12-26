import sys,cv2,numpy as np,time
from PIL import Image
from turn import Board
from kinds import D
U0=int(__import__('os').environ.get('U',420))
for i in map(int,sys.argv[2:]):
    t=time.time(); g,k=D[i]; k=dict(k); U=k.pop('U',U0); s=Board(U=U,**k); g(s); ink,pen=s.done(); a=ink[...,3]; ys,xs=np.nonzero(a>8); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; np.savez_compressed(f'{sys.argv[1]}/{i}.npz',ink=ink[y0:y1,x0:x1].round().astype(np.uint8),pen=pen[y0:y1,x0:x1].round().astype(np.uint8),box=np.array([(x0-s.cx)/U,(s.cy-y1)/U,(x1-x0)/U,(y1-y0)/U]))
    im=Image.fromarray(ink.round().astype(np.uint8)); b=Image.new('RGBA',im.size,(246,240,226,255)); b.alpha_composite(im); b.convert('RGB').crop((x0-10,y0-10,x1+10,y1+10)).save(f'{sys.argv[1]}/{i}.png'); print(i,round(time.time()-t,1),flush=True)
