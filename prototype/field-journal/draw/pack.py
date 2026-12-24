"""draw.json (boxes), credits.json and one sheet of small pictures, from what export.py wrote."""
import sys,json,glob,cv2,numpy as np
from PIL import Image
from specs import S
out,dst=sys.argv[1:3]; C=112; P=sorted((json.load(open(f)) for f in glob.glob(f'{out}/*.part.json')),key=lambda p:p['i']); idx={}; cr={}; cols=10; rows=-(-len(P)//cols); sheet=np.zeros((2*rows*C,cols*C,4),np.float32)
def over(a,b): x,y=a[...,3:]/255,b[...,3:]/255; o=x+y*(1-x); return np.dstack([(a[...,:3]*x+b[...,:3]*y*(1-x))/np.maximum(o,1e-4),o*255])
def paste(im,p,box,mir,u,my):
    x,y,w,h=box[4:]; x=-x-w if mir else x; q=im[:,::-1] if mir else im; q=np.dstack([q[...,:3]*(q[...,3:]/255),q[...,3]]); A=np.float32([[w*u/q.shape[1],0,C/2+x*u],[0,h*u/q.shape[0],C/2+(my-y-h)*u]]); k=max(1,int(1/A[0,0])); q=cv2.blur(q,(k,k)); r=cv2.warpAffine(q,A,(C,C),flags=cv2.INTER_LINEAR); r=np.dstack([r[...,:3]/np.maximum(r[...,3:]/255,1/255),r[...,3]]); return over(r,p) 
for n,p in enumerate(P):
    im=np.asarray(Image.open(f'{out}/{p["i"]}.webp').convert('RGBA')).astype(np.float32); H=p['h']; at=p['at']; idx[p['i']]=[H,at,n]; s=S.get(p['n'],{}); pen=np.dstack([np.full(im[H:].shape[:2]+(3,),68,np.float32),im[H:,:,0]]); y0=min(a[5] for a in at); y1=max(a[5]+a[7] for a in at); X=max(max(abs(a[4]),a[4]+a[6]) for a in at); u=108/max(y1-y0,2*X); my=(y0+y1)/2
    for j,layer in enumerate((im[:H],pen)):
        c=np.zeros((C,C,4),np.float32); cut=lambda a: layer[a[1]:a[1]+a[3],a[0]:a[0]+a[2]]
        order=[(at[1],0),(at[1],1),(at[0],0)] if len(at)>1 else [(at[0],0)]; order=order[::-1] if s.get('over') else order
        for a,m in order: c=paste(cut(a),c,a,m,u,my)
        r,q=divmod(n,cols); sheet[(r+j*rows)*C:(r+j*rows+1)*C,q*C:(q+1)*C]=c
    c=p['src']; L=(c.get('licence') or '').lower(); lic='CC0' if 'zero' in L or 'cc0' in L else 'CC BY-NC-SA' if 'by-nc-sa' in L else 'CC BY-SA' if 'by-sa' in L else 'CC BY-NC' if 'by-nc' in L else 'CC BY' if 'licenses/by' in L else L
    if p['n']=='Neotibicen_pruinosus': e=dict(from_='photo',credit='Ray Fisher, CC BY, iNaturalist',link='https://www.inaturalist.org/observations/90604459')
    elif 'paint' in s: e=dict(from_='marks')
    elif c: e=dict(from_='museum',credit=' '.join(v for v in(c.get('holder') if c.get('holder') not in(None,'None') else c.get('inst'),c.get('cat') if c.get('cat') not in(None,'None') else None) if v)+f', {lic}',link=f"https://www.gbif.org/occurrence/{c['gbif']}")
    else: e={}
    w=s.get('wing')
    if w: e['wings']={'F':'the veins of a bumble bee','D':'a hover fly’s vein plan','B':'a fly’s vein plan','Z':'a general damselfly plan','J':'a general damselfly plan'}.get(w['parts'][0][0])
    if any(k in s for k in('zones','deep')) or s.get('to'): e['colour']=1
    if c.get('sex') in('Female','Male','female','male'): e['sex']=c['sex'].lower()
    cr[p['i']]=e
Image.fromarray(sheet.clip(0,255).round().astype(np.uint8)).save(f'{dst}/small.webp',quality=80,method=6); json.dump(dict(rows=rows,of=idx),open(f'{dst}/draw.json','w'),separators=(',',':')); json.dump(cr,open(f'{dst}/credits.json','w'),ensure_ascii=False,indent=0); print(len(P),rows)
