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
    if 'cone' in n:     # petals as they open, before beetles and weather mark them: holes and dark specks are filled in from around them
        I=z['c']; M=z['m']>127; full=nd.binary_fill_holes(M); l,k=nd.label(full&~M); s=np.bincount(l.ravel()); hole=np.isin(l,1+np.nonzero(s[1:]<2500)[0]); h=cv2.cvtColor(I,cv2.COLOR_BGR2HSV); g=I.min(2)*0+cv2.cvtColor(I,cv2.COLOR_BGR2GRAY)
        pink=cv2.morphologyEx(((h[...,0]>135)&(h[...,0]<176)&(h[...,2]>120)&M).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41)))>0; pink=nd.binary_erosion(pink,iterations=9)
        speck=pink&(cv2.morphologyEx(g,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25))).astype(int)-g>34); l,k=nd.label(nd.binary_dilation(speck,iterations=2)); s=np.bincount(l.ravel()); b=nd.find_objects(l); ok=[i+1 for i,q in enumerate(b) if max(q[0].stop-q[0].start,q[1].stop-q[1].start)<46]; bad=nd.binary_dilation(np.isin(l,ok)|hole,iterations=4)
        z['c']=cv2.inpaint(I,(bad*255).astype(np.uint8),7,cv2.INPAINT_TELEA); z['m']=np.where(hole,255,z['m']).astype(np.uint8); print('mended',len(ok),int(hole.sum()))
    if up>1: z={k:cv2.resize(v,None,fx=up,fy=up,interpolation=cv2.INTER_CUBIC) for k,v in z.items()}; g=cv2.GaussianBlur(z['c'],(0,0),3*up); z['c']=cv2.addWeighted(z['c'],1.7,g,-.7,0)      # the pen's smoothing is in pixels: more of them, less of it
    np.savez(t,**z); r,_,_=A.animal('fl-'+n+'f',S=S,**o); os.remove(t); r=np.asarray(r).clip(0,255).astype(np.uint8); Image.fromarray(r).save(OUT+n+'.png'); print(n,r.shape); return r
if __name__=='__main__':
    fine('goldenrodN',up=2.2,sep=6.0,grainy=.9,sk=.85,gain=.45); fine('blazingstarN',sep=4.2,grainy=.9,sk=1.0,gain=.5)
