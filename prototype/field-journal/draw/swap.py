"""python swap.py out ../drawn: puts single redrawn insects (from export.py, or pack3.py) into drawn/ without packing all the others again."""
import sys,json,glob,shutil,cv2,numpy as np
from PIL import Image
from specs import S
out,dst=sys.argv[1:3]; C=112; cols=10
LOST=dict(Popillia_japonica='The white tufts',Lucanus_capreolus='The jaws',Arilus_cristatus='The wheel on its back',Diabrotica_undecimpunctata='The twelve spots')
def over(a,b): x,y=a[...,3:]/255,b[...,3:]/255; o=x+y*(1-x); return np.dstack([(a[...,:3]*x+b[...,:3]*y*(1-x))/np.maximum(o,1e-4),o*255])
def paste(im,p,box,mir,u,my):
    x,y,w,h=box[4:]; x=-x-w if mir else x; q=im[:,::-1] if mir else im; q=np.dstack([q[...,:3]*(q[...,3:]/255),q[...,3]]); A=np.float32([[w*u/q.shape[1],0,C/2+x*u],[0,h*u/q.shape[0],C/2+(my-y-h)*u]]); k=max(1,int(1/A[0,0])); r=cv2.warpAffine(cv2.blur(q,(k,k)),A,(C,C)); return over(np.dstack([r[...,:3]/np.maximum(r[...,3:]/255,1/255),r[...,3]]),p)
d=json.load(open(f'{dst}/draw.json')); cr=json.load(open(f'{dst}/credits.json')); sheet=np.asarray(Image.open(f'{dst}/small.webp').convert('RGBA')).copy()
for f in glob.glob(f'{out}/*.part.json'):
    p=json.load(open(f)); i=str(p['i']); H,at=p['h'],p['at']; n=d['of'][i][2]; d['of'][i]=[H,at,n]; shutil.copy(f'{out}/{i}.webp',dst)
    im=np.asarray(Image.open(f'{out}/{i}.webp').convert('RGBA')).astype(np.float32); y0=min(a[5] for a in at); y1=max(a[5]+a[7] for a in at); u=108/max(y1-y0,2*max(max(abs(a[4]),a[4]+a[6]) for a in at)); my=(y0+y1)/2; order=[(at[1],0),(at[1],1),(at[0],0)] if len(at)>1 else [(at[0],0)]; order=order[::-1] if S[p['n']].get('over') else order
    for j,l in enumerate((im[:H],np.dstack([np.full(im[H:].shape[:2]+(3,),68,np.float32),im[H:,:,0]]))):
        r=np.zeros((C,C,4),np.float32)
        for a,m in order: r=paste(l[a[1]:a[1]+a[3],a[0]:a[0]+a[2]],r,a,m,u,my)
        row,col=divmod(n,cols); sheet[(row+j*d['rows'])*C:(row+j*d['rows']+1)*C,col*C:(col+1)*C]=r.clip(0,255).round()
    if p.get('exo'): cr[i]={'colour':1}; print(p['n'],n); continue
    if S[p['n']].get('borrow'): cr[i]['wings']='those of the Chalk-fronted Corporal, a close relative; its own had torn'
    if p['n'] in LOST: cr[i]['added']=LOST[p['n']]
    own=S[p['n']].get('own')
    if own: cr[i]['posed']='front legs and feelers' if S[p['n']]['drawn'] else 'feelers'
    print(p['n'],n,cr[i])
Image.fromarray(sheet).save(f'{dst}/small.webp',quality=80,method=6); json.dump(d,open(f'{dst}/draw.json','w'),separators=(',',':')); json.dump(cr,open(f'{dst}/credits.json','w'),ensure_ascii=False,indent=0)
