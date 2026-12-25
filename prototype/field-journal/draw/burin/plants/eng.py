"""python eng.py: fetches each chosen photo at full size, cuts the plant out, engraves it -> /tmp/fl/e/<name>.png"""
import sys; sys.path[:0]=['/tmp/burin','/tmp/fl']
import os,json,io,cv2,numpy as np
from scipy import ndimage as nd
PICK=json.load(open('/tmp/fl/pick.json')); OUT='/tmp/fl/e/'; os.makedirs(OUT,exist_ok=True); os.makedirs('/tmp/fl/cut',exist_ok=True)
def cut(n,tag,k,L=1100,box=None):
    if os.path.exists(f'/tmp/fl/cut/{n}.npz'): return
    from get import mask,get; from PIL import Image,ImageOps
    p=json.load(open(f'/tmp/fl/{tag}.json'))[k]; f=f'/tmp/fl/m/{p["id"]}.jpg'
    if not os.path.exists(f): open(f,'wb').write(get(p['url']))
    im=ImageOps.exif_transpose(Image.open(f)).convert('RGB'); im.thumbnail((3000,3000)); 
    if box: w,h=im.size; im=im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)))
    m=mask(im); ys,xs=np.nonzero(m>.5); W,H=im.size; pad=int(.05*max(np.ptp(xs),np.ptp(ys))); b=(max(0,xs.min()-pad),max(0,ys.min()-pad),min(W,xs.max()+pad),min(H,ys.max()+pad)); c=im.crop(b); q=min(1,L/max(c.size)*1.0); c=c.resize((int(c.width*q),int(c.height*q)),Image.LANCZOS); m2=np.maximum(mask(c),cv2.resize(m[b[1]:b[3],b[0]:b[2]],c.size)*.9)
    a=np.asarray(c)[...,::-1].copy(); g=np.where(m2>.93,cv2.GC_FGD,np.where(m2>.5,cv2.GC_PR_FGD,np.where(m2>.12,cv2.GC_PR_BGD,cv2.GC_BGD))).astype(np.uint8); cv2.grabCut(a,g,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK); M=((g==1)|(g==3))&(m2>.2); M=nd.binary_opening(M,iterations=1)|(m2>.93); l,z=nd.label(M); s=np.bincount(l.ravel())[1:]; M=np.isin(l,1+np.nonzero(s>s.max()*.03)[0]); np.savez_compressed(f'/tmp/fl/cut/{n}.npz',c=a,m=(M*255).astype(np.uint8))
def eng(n):
    try:
        import animals as A; cv2.setNumThreads(1); real=np.load; A.np.load
        z=dict(real(f'/tmp/fl/cut/{n}.npz')); s=1.6; os.makedirs('/tmp/cut/cut',exist_ok=True); t=f'/tmp/cut/cut/fl-{n}.npz'; np.savez(t,**z); r,_,_=A.animal('fl-'+n,S=s,sep=4.4,**json.load(open('/tmp/fl/pick.json'))[n].get('o',{})); os.remove(t); r=np.asarray(r).clip(0,255).astype(np.uint8); from PIL import Image; Image.fromarray(r).save(OUT+n+'.png'); print(n,r.shape,flush=True)
    except Exception: import traceback; traceback.print_exc()
if __name__=='__main__':
    K=sys.argv[1:] or [k for k in PICK if not os.path.exists(OUT+k+'.png')]
    for n in K: p=PICK[n]; cut(n,p['t'],p['k'],p.get('L',1100),p.get('box'))
    from multiprocessing import get_context
    with get_context('spawn').Pool(4) as P: P.map(eng,K,chunksize=1)
