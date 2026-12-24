"""python swap.py out ../drawn: puts single redrawn insects (from export.py, or pack3.py) into drawn/ without packing all the others again."""
import sys,json,glob,shutil,cv2,numpy as np
from PIL import Image
from specs import S
out,dst=sys.argv[1:3]; C=112; cols=10; d=json.load(open(f'{dst}/draw.json')); cr=json.load(open(f'{dst}/credits.json')); sheet=np.asarray(Image.open(f'{dst}/small.webp').convert('RGBA')).copy()
for f in glob.glob(f'{out}/*.part.json'):
    p=json.load(open(f)); i=str(p['i']); H,at=p['h'],p['at']; assert len(at)==1,'wings: use pack.py'; n=d['of'][i][2]; d['of'][i]=[H,at,n]; shutil.copy(f'{out}/{i}.webp',dst)
    im=np.asarray(Image.open(f'{out}/{i}.webp').convert('RGBA')).astype(np.float32); x,y,w,h=at[0][4:]; u=108/max(h,2*max(abs(x),x+w)); my=y+h/2; a=at[0]
    for j,l in enumerate((im[:H],np.dstack([np.full(im[H:].shape[:2]+(3,),68,np.float32),im[H:,:,0]]))):
        q=l[a[1]:a[1]+a[3],a[0]:a[0]+a[2]]; q=np.dstack([q[...,:3]*(q[...,3:]/255),q[...,3]]); A=np.float32([[w*u/q.shape[1],0,C/2+x*u],[0,h*u/q.shape[0],C/2+(my-y-h)*u]]); k=max(1,int(1/A[0,0])); r=cv2.warpAffine(cv2.blur(q,(k,k)),A,(C,C)); r=np.dstack([r[...,:3]/np.maximum(r[...,3:]/255,1/255),r[...,3]])
        row,col=divmod(n,cols); sheet[(row+j*d['rows'])*C:(row+j*d['rows']+1)*C,col*C:(col+1)*C]=r.clip(0,255).round()
    if p.get('exo'): cr[i]={'colour':1}; print(p['n'],n); continue
    own=S[p['n']].get('own')
    if own: cr[i]['posed']='front legs and feelers' if S[p['n']]['drawn'] else 'feelers'
    print(p['n'],n,cr[i])
Image.fromarray(sheet).save(f'{dst}/small.webp',quality=80,method=6); json.dump(d,open(f'{dst}/draw.json','w'),separators=(',',':')); json.dump(cr,open(f'{dst}/credits.json','w'),ensure_ascii=False,indent=0)
