"""The lists' sheet of small insects: puts these ones into it anew, from their large pictures."""
import json,numpy as np
from PIL import Image
def small(R,ids):
    cj=json.load(open(f'{R}/src/journal/art/pictures.json')); cols=10; rows=cj['rows']; sp=f'{R}/public/journal/drawn/small.webp'
    cur=np.asarray(Image.open(sp).convert('RGBA')).astype(np.float32).copy(); S=cur.shape[1]//cols
    for n in map(str,ids):
        Hh,*at=cj['cuts'][n]
        f=np.asarray(Image.open(f'{R}/public/journal/drawn/{n}.webp').convert('RGBA')).astype(np.float32); y0=min(a[5] for a in at); y1=max(a[5]+a[7] for a in at); X=max(max(abs(a[4]),a[4]+a[6]) for a in at); u=S*8*.965/max(y1-y0,2*X); my=(y0+y1)/2; r,q=divmod(cj['small'][n],cols)
        for j in (0,1):
            cv=Image.new('RGBA',(S*8,S*8))
            for a,mir in ([(at[1],0),(at[1],1)] if len(at)>1 else [])+[(at[0],0)]:
                x,y,w,h=a[4:]; c=f[j*Hh+a[1]:j*Hh+a[1]+a[3],a[0]:a[0]+a[2]]
                if j: c=np.dstack([np.full(c.shape[:2]+(3,),68,np.float32),c[...,0]])
                pi=Image.fromarray(c.round().astype(np.uint8)).resize((max(1,round(w*u)),max(1,round(h*u))),Image.LANCZOS); x=-x-w if mir else x; pi=pi.transpose(0) if mir else pi; cv.alpha_composite(pi,(max(0,round(S*4+x*u)),max(0,round(S*4+(my-y-h)*u))))
            cur[(r+j*rows)*S:(r+j*rows+1)*S,q*S:(q+1)*S]=np.asarray(cv.convert('RGBa').resize((S,S),Image.LANCZOS).convert('RGBA'))
    Image.fromarray(cur.clip(0,255).round().astype(np.uint8)).save(sp,quality=80,method=6,alpha_quality=70)
