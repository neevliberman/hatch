"""Flat pictures of the bees, wasps and flies, taken from Exo's 3D bodies (shots.cjs of the drawing bench), as long and as wide as the pictures they replace.
python3 swarm.py <repo> <folder of shots> <Exo's species folder> [line...]"""
import sys,os,json,glob,re,cv2,numpy as np
from PIL import Image
R,src,EXO,*only=sys.argv[1:]; D=R+'/public/journal/drawn/'; pj=R+'/src/journal/art/pictures.json'; P=json.load(open(pj)); C=P['cuts']; CR=json.load(open(D+'credits.json')); OLD='/tmp/lv/old/'; O=json.load(open(OLD+'pictures.json'))['cuts']; G=4; SEEN=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/swarm-photos.json'))
line=lambda o: '{\n'+',\n'.join(f'"{k}":{json.dumps(v,ensure_ascii=False,separators=(",",":"))}' for k,v in o.items())+'\n}'
def rd(i,n): a=cv2.imread(f'{src}/{i}-{n}.png',-1); return np.dstack([a[...,2::-1],a[...,3]]).astype(np.float32)
def clean(ink,pen):   # no loose specks around the picture, no pinholes in it
    a=ink[...,3]; n,lab,st,_=cv2.connectedComponentsWithStats((a>8).astype(np.uint8),connectivity=8); big=st[1:,4].max(); keep=np.r_[False,st[1:,4]>max(60,big*.004)][lab]; ink=ink*keep[...,None]; pen=pen*keep[...,None]
    n,lab,st,_=cv2.connectedComponentsWithStats((ink[...,3]<200).astype(np.uint8),connectivity=4); hole=np.r_[False,st[1:,4]<90][lab]&(cv2.blur(keep.astype(np.float32),(15,15))>.9)
    if hole.any(): m=cv2.dilate(hole.astype(np.uint8),np.ones((3,3),np.uint8)); ink[...,:3]=cv2.inpaint(ink[...,:3].clip(0,255).astype(np.uint8),m,3,cv2.INPAINT_TELEA); ink[...,3]=np.where(hole,255 if ink[...,3].max()>250 else ink[...,3].max(),ink[...,3])
    return ink,pen
out=[]
for f in sorted(glob.glob(src+'/*.json')):
    k=json.load(open(f)); i=str(k['atlas']); 
    if i=='1' or only and i not in only: continue
    cells=[]
    for part in ('body','wing'):
        ink,pen=clean(rd(i,'ink-'+part),rd(i,'pen-'+part)); mid=ink.shape[1]//2
        if part=='wing': ink[:,:mid]=0; pen[:,:mid]=0
        a=ink[...,3]>8; ys=np.nonzero(a.sum(1)>1)[0]; xs=np.nonzero(a.sum(0)>1)[0]; x0,x1,y0,y1=max(0,xs[0]-2),xs[-1]+3,max(0,ys[0]-2),ys[-1]+3; lum=pen[...,:3]@np.array([.3,.59,.11],np.float32); lum=lum*pen[...,3]/255 if 0 else lum
        al=np.clip((241-lum)/(241-67),0,1)*pen[...,3]; cells.append([ink[y0:y1,x0:x1],al[y0:y1,x0:x1],[x0-mid,mid-y1,x1-x0,y1-y0]])
    o=O[i]; ob,ow=o[1][4:],o[2][4:]; half=ow[0]+ow[2]; w=cells[1][2]; u=half/(w[0]+w[2])*(.94 if k['family'] in ('none',) else 1)
    b=cells[0][2]; my=(ob[1]+ob[3]/2)-(b[1]+b[3]/2)*u
    S=[]; 
    for ink,al,bx in cells:
        z=min(1,560*u); W,H=max(1,round(bx[2]*z)),max(1,round(bx[3]*z)); q=lambda v: cv2.resize(v,(W,H),interpolation=cv2.INTER_AREA); a=ink[...,3:]/255; p=q(np.dstack([ink[...,:3]*a,ink[...,3]])); S.append((np.dstack([p[...,:3]/np.maximum(p[...,3:]/255,1/255),p[...,3]]),q(al),[round(float(v),4) for v in (bx[0]*u,bx[1]*u+my,bx[2]*u,bx[3]*u)]))
    Hh=max(s[0].shape[0] for s in S)+G; Ww=sum(s[0].shape[1]+G for s in S); im=np.zeros((2*Hh,Ww,4),np.float32); im[Hh:,:,3]=255; x=0; at=[]
    for a,p,bx in S: h,w_=p.shape; im[:h,x:x+w_]=a; im[Hh:Hh+h,x:x+w_,:3]=p[...,None]; at.append([x,0,w_,h]+bx); x+=w_+G
    im=Image.fromarray(im.clip(0,255).round().astype(np.uint8)); im.save(f'{D}{i}.webp',quality=82,method=6,alpha_quality=80); C[i]=[Hh,*at]; m=im.convert('RGBa'); w2,h2=max(1,round(m.width/2)),max(1,round(Hh/2)); hf=Image.new('RGBa',(w2,h2*2)); [hf.paste(m.crop((0,j*Hh,m.width,j*Hh+Hh)).resize((w2,h2),Image.LANCZOS),(0,j*h2)) for j in (0,1)]; hf.convert('RGBA').save(f'{D}half/{i}.webp',quality=84,method=6,alpha_quality=60)
    CR[i]={'from_':'life','seen':SEEN[i]}; out.append(i); print(i,k['name'],at,os.path.getsize(f'{D}{i}.webp')//1024)
open(pj,'w').write('{"rows":%d,"small":%s,"cuts":%s}\n'%(P['rows'],json.dumps(P['small'],separators=(',',':')),line(C))); open(D+'credits.json','w').write(line(CR)+'\n')
from small import small; small(R,out)
