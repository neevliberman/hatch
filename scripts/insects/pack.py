"""Put the new bodies into Hatch's pictures: same length in the meadow as before, wings of the dragonflies kept and brought to living colour."""
import sys,json,os,cv2,numpy as np
from PIL import Image
from scipy import ndimage as nd
from turn import ss,rgb
R=sys.argv[1]; ids=sys.argv[2:]; OLD='/tmp/lv/old/'; PX=560; G=4
P=json.load(open(OLD+'pictures.json')); C=P['cuts']; CR=json.load(open(OLD+'credits.json')); g=lambda i: np.asarray(Image.open(f'{OLD}{i}.webp').convert('RGBA')).astype(np.float32)
def mid(a,box):   # the body's top and bottom, along its middle, in the box's own units
    x,y,w,h=box; c=int(round(-x/w*a.shape[1])); r=np.nonzero(a[:,max(c-1,0):c+2].max(1)>150)[0]; return y+h-r[0]/a.shape[0]*h, y+h-(r[-1]+1)/a.shape[0]*h
def dark(ink,pen,c,k=1.,al=.94):
    """the dried brown of the wing's patches, back to what a living one shows"""
    a=ink[...,3]/255; f=cv2.GaussianBlur(cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((7,7),np.uint8)),(0,0),1.2); m=ss(.48,.70,f)[...,None]*k; l=(ink[...,:3]@np.array([.3,.59,.11],np.float32))/255; tex=(.72+.7*l)[...,None]
    o=ink.copy(); o[...,:3]=ink[...,:3]*(1-m)+rgb(c)*tex*m; o[...,3]=np.maximum(ink[...,3],255*al*m[...,0]); q=pen.copy(); q=np.maximum(q,m[...,0]*150*(.7+.6*(1-l))); return o,q,m[...,0]
def inside(a): m=cv2.morphologyEx(np.pad((a>14).astype(np.uint8),16),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); m=nd.binary_fill_holes(m)[16:-16,16:-16]; return cv2.GaussianBlur(cv2.erode(m.astype(np.float32),np.ones((3,3))),(0,0),1)
def under(ink,m,c,al): # paint beneath the veins
    a=ink[...,3:]/255; b=(m*al)[...,None]; o=a+b*(1-a); return np.dstack([(ink[...,:3]*a+rgb(c)*b*(1-a))/np.maximum(o,1e-4),o*255])
def split(m): # the front wing and the hind wing: which rows are whose, column by column
    H,W=m.shape; y=np.mgrid[0:H,0:W][0].astype(np.float32); lab=np.zeros(m.shape,np.float32); last=H*.5
    for x in range(W)[::-1]:
        r=np.nonzero(m[:,x]>.5)[0]
        if len(r)>3:
            d=np.diff(r); j=d.argmax()
            if d[j]>3: last=(r[j]+r[j+1])/2
        lab[:,x]=y[:,x]>last
    return lab
def net(ink,pen,m,seed,c,step=11.):
    """the mesh of small cells a stained patch still shows in life"""
    H,W=m.shape; rs=np.random.RandomState(seed); q=np.array([(x+(j%2)*step/2+rs.uniform(-2.4,2.4),y+rs.uniform(-2.4,2.4)) for j,y in enumerate(np.arange(0,H,step*.86)) for x in np.arange(0,W,step)]); from scipy.spatial import cKDTree
    yy,xx=np.mgrid[0:H,0:W]; d,_=cKDTree(q).query(np.c_[xx.ravel(),yy.ravel()],k=2); e=(1-ss(.5,1.9,(d[:,1]-d[:,0]).reshape(H,W)))*m*.62
    o=ink.copy(); o[...,:3]=ink[...,:3]*(1-e[...,None])+rgb(c)*e[...,None]; o[...,3]=np.maximum(ink[...,3],e*255); return o,np.maximum(pen,e*200)
def wing(i,ink,pen):
    a=ink[...,3]; H,W=a.shape; x=np.mgrid[0:H,0:W][1]/W; ins=inside(a); n=cv2.GaussianBlur(np.random.RandomState(i).randn(H,W).astype(np.float32),(0,0),9)*9
    if i==9: ink,pen,_=dark(ink,pen,'#33201a')
    if i==67:
        ink,pen,d=dark(ink,pen,'#30201a'); w=np.maximum(ss(.30,.36,x+n*.02)*ss(.56,.49,x+n*.02)*.75,ss(.60,.66,x+n*.02)*ss(.90,.84,x+n*.02)); ink=under(ink,w*ins*(1-d),'#fbfcff',.80)
    if i==15:
        ink,pen,d=dark(ink,pen,'#2a1a14',1,.9); w=ss(.44,.54,x+n*.02)*ss(.86,.72,x+n*.02); ink=under(ink,w*ins*(1-d),'#ffffff',.95); ink,pen=net(ink,pen,d*.8*(x>.05),i,'#120a08',10.)
    if i==79: ink,pen,d=dark(ink,pen,'#3a2115',1.); ink=under(ink,ins*(1-d),'#eda02c',.62)
    if i==122:
        ink,pen,d=dark(ink,pen,'#4a1a14',1.); r=ss(.30,.24,x+n*.03)*split(ins); ink[...,:3]=ink[...,:3]*(1-(.62*r*(ink[...,3]/255))[...,None])+rgb('#a81f16')*(.62*r*(ink[...,3]/255))[...,None]; ink=under(ink,r*ins,'#c0301f',.55); ink,pen=net(ink,pen,r*ins,i,'#4a120d')
    if i==50: ink=under(ink,ins*ss(.12,.35,x)*ss(.95,.7,x),'#dba23c',.20)
    if i==94: ink,pen,_=dark(ink,pen,'#1c1414')
    if i==30: # the front wings of the specimen stood up like a V; a perched one holds all four level: another skimmer's, in amber
        ink=under(ink,ins,'#ec9420',.80); s=ss(.80,.83,x)*ss(.92,.89,x)*0
    return ink,pen
out={}
for i in map(int,ids):
    n=str(i); z=np.load(f'o/{i}.npz'); ink,pen,box=z['ink'].astype(np.float32),z['pen'].astype(np.float32),z['box']; o=g(i); h,*parts=C[n]; b=parts[0]; oi=o[b[1]:b[1]+b[3],b[0]:b[0]+b[2]]
    t0,b0=mid(oi[...,3],b[4:]); t1,b1=mid(ink[...,3],box)
    if i in (32,100,173): t1=float(z['box'][1]+z['box'][3]) if i==0 else t1
    k=(t0-b0)/(t1-b1); my=t0-k*t1
    if i==173: k=.355; my=.12
    BL={9:.625,67:.57,15:.53,94:.57,263:.59,50:.65,12:.60,14:.55,48:.61,30:.56,79:.55,122:.52}  # body beside wing, from measured lengths of living ones
    if i in BL: w=C['263'][2] if i==30 else parts[1]; o2=g(263) if i==30 else o; e2=o2[w[1]:w[1]+w[3],w[0]:w[0]+w[2],3]; rr=np.nonzero(e2[:,int(w[2]*.02):int(w[2]*.09)].max(1)>60)[0]; f2=1.12*.92 if i==30 else 1; k=BL[i]; my=(w[5]+w[7]-rr.mean()/w[3]*w[7])*f2-k*.57
    W,H=round(box[2]*k*PX),round(box[3]*k*PX); al=ink[...,3:]/255; q=lambda a: cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA); pi=q(np.dstack([ink[...,:3]*al,ink[...,3]])); cells=[(np.dstack([pi[...,:3]/np.maximum(pi[...,3:]/255,1/255),pi[...,3]]),q(pen),[round(float(v),4) for v in (box[0]*k,box[1]*k+my,box[2]*k,box[3]*k)])]
    if len(parts)>1 and i not in (17,28,62,21,173):
        src=i; w=parts[1]
        if i==30: src=263; w=C['263'][2]; o=g(263); h=C['263'][0]
        wi=o[w[1]:w[1]+w[3],w[0]:w[0]+w[2]]; wp=o[h+w[1]:h+w[1]+w[3],w[0]:w[0]+w[2],0]; bx=list(w[4:])
        if i==30: s_=.92; bx=[bx[0],bx[1]*1.12*s_,bx[2]*s_,bx[3]*1.12*s_]
        wi,wp=wing(i,wi.copy(),wp.copy()); cells.append((wi,wp,bx))
        if i==30: k2=.74
    Hh=max(c[0].shape[0] for c in cells)+G; Ww=sum(c[0].shape[1]+G for c in cells); im=np.zeros((2*Hh,Ww,4),np.float32); im[Hh:,:,3]=255; at=[]; x=0
    for a,p,bx in cells: hh,ww=a.shape[:2]; im[:hh,x:x+ww]=a; im[Hh:Hh+hh,x:x+ww,:3]=p[...,None]; at.append([x,0,ww,hh]+[round(float(v),4) for v in bx]); x+=ww+G
    f=Image.fromarray(im.clip(0,255).round().astype(np.uint8)); f.save(f'{R}/public/journal/drawn/{i}.webp',quality=82,method=6,alpha_quality=80); out[n]=[Hh,*at]
    m=f.convert('RGBa'); w2,h2=max(1,round(m.width/2)),max(1,round(Hh/2)); hf=Image.new('RGBa',(w2,h2*2)); [hf.paste(m.crop((0,j*Hh,m.width,j*Hh+Hh)).resize((w2,h2),Image.LANCZOS),(0,j*h2)) for j in (0,1)]; hf.convert('RGBA').save(f'{R}/public/journal/drawn/half/{i}.webp',quality=84,method=6,alpha_quality=60)
    wings=len(cells)>1; e={'from_':'life'}
    if wings: old=CR['263' if i==30 else n]; e.update({'credit':old.get('credit'),'link':old.get('link')})
    if i==30: e['wings']='the plan of a Chalk-fronted Corporal'
    if i in (17,28,62,21): e['wings']='a general damselfly plan'
    CR[n]=e; print(i,round(k,3),os.path.getsize(f'{R}/public/journal/drawn/{i}.webp')//1024,'KB')
cj=json.load(open(f'{R}/src/journal/art/pictures.json')); cj['cuts'].update(out); line=lambda o: '{\n'+',\n'.join(f'"{k}":{json.dumps(v,ensure_ascii=False,separators=(",",":"))}' for k,v in o.items())+'\n}'
open(f'{R}/src/journal/art/pictures.json','w').write('{"rows":%d,"small":%s,"cuts":%s}\n'%(cj['rows'],json.dumps(cj['small'],separators=(',',':')),line(cj['cuts'])))
cr=json.load(open(f'{R}/public/journal/drawn/credits.json')); cr.update({k:cr[k] if 'seen' in cr.get(k,{}) else CR[k] for k in out}); open(f'{R}/public/journal/drawn/credits.json','w').write(line(cr)+'\n')
# the lists' sheet of small ones
cols=10; rows=cj['rows']; sp=f'{R}/public/journal/drawn/small.webp'; sh=np.asarray(Image.open(OLD+'small.webp').convert('RGBA')).astype(np.float32); S=sh.shape[1]//cols; sh=np.dstack([sh[...,:3]*(sh[...,3:]/255),sh[...,3]]) if 0 else sh.copy()
cur=np.asarray(Image.open(sp).convert('RGBA')).astype(np.float32).copy()
for n,(Hh,*at) in out.items():
    f=np.asarray(Image.open(f'{R}/public/journal/drawn/{n}.webp').convert('RGBA')).astype(np.float32); y0=min(a[5] for a in at); y1=max(a[5]+a[7] for a in at); X=max(max(abs(a[4]),a[4]+a[6]) for a in at); u=S*8*.965/max(y1-y0,2*X); my=(y0+y1)/2; r,q=divmod(cj['small'][n],cols)
    for j in (0,1):
        cv=Image.new('RGBA',(S*8,S*8))
        for a,mir in ([(at[1],0),(at[1],1)] if len(at)>1 else [])+[(at[0],0)]:
            x,y,w,h=a[4:]; c=f[j*Hh+a[1]:j*Hh+a[1]+a[3],a[0]:a[0]+a[2]]
            if j: c=np.dstack([np.full(c.shape[:2]+(3,),68,np.float32),c[...,0]])
            pi=Image.fromarray(c.round().astype(np.uint8)).resize((max(1,round(w*u)),max(1,round(h*u))),Image.LANCZOS); x=-x-w if mir else x; pi=pi.transpose(0) if mir else pi; cv.alpha_composite(pi,(max(0,round(S*4+x*u)),max(0,round(S*4+(my-y-h)*u))))
        cur[(r+j*rows)*S:(r+j*rows+1)*S,q*S:(q+1)*S]=np.asarray(cv.convert('RGBa').resize((S,S),Image.LANCZOS).convert('RGBA'))
Image.fromarray(cur.clip(0,255).round().astype(np.uint8)).save(sp,quality=80,method=6,alpha_quality=70); print('small',S,rows,cur.shape)
