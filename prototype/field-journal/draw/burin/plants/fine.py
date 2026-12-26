"""python fine.py: the plants with florets too small for eng.py's pen (goldenrod, blazing star): cut at the photo's own size and drawn with a pen a
third as wide, so that every ray gets its strokes -> /tmp/fl/e/<name>.png"""
import sys; sys.path[:0]=['/tmp/fl','/tmp/burin']
from eng import *
import animals as A
from PIL import Image
def fine(n,S=1.0,up=1.,**o):
    p=PICK[n]; cut(n+'f',p['t'],p['k'],2000,p.get('box')); z=dict(np.load(f'/tmp/fl/cut/{n}f.npz')); c=z['c'].astype(np.float32); t=f'/tmp/cut/cut/fl-{n}f.npz'
    if 'golden' in n:   # its yellow, not the camera's green-yellow, and no black between the florets
        h=cv2.cvtColor(z['c'],cv2.COLOR_BGR2HSV).astype(np.float32); y=np.exp(-((h[...,0]-27)/7)**2)*(h[...,1]>110); h[...,0]-=3.2*y; h[...,2]=np.minimum(255,h[...,2]*(1+.10*y)+6*y); z['c']=cv2.cvtColor(h.clip(0,255).astype(np.uint8),cv2.COLOR_HSV2BGR)
    if up>1: z={k:cv2.resize(v,None,fx=up,fy=up,interpolation=cv2.INTER_CUBIC) for k,v in z.items()}; g=cv2.GaussianBlur(z['c'],(0,0),3*up); z['c']=cv2.addWeighted(z['c'],1.7,g,-.7,0)      # the pen's smoothing is in pixels: more of them, less of it
    np.savez(t,**z); r,_,_=A.animal('fl-'+n+'f',S=S,**o); os.remove(t); r=np.asarray(r).clip(0,255).astype(np.uint8); Image.fromarray(r).save(OUT+n+'.png'); print(n,r.shape); return r
if __name__=='__main__':
    fine('goldenrodN',up=2.2,sep=6.0,grainy=.9,sk=.85,gain=.45); fine('blazingstarN',sep=4.2,grainy=.9,sk=1.0,gain=.5)
