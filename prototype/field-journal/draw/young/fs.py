import sys,glob,os,cv2,numpy as np,json
from PIL import Image
out,name,*ks=sys.argv[1:]; pen='--pen' in ks; ks=[k for k in ks if k!='--pen'] or sorted((os.path.basename(f)[:-5] for f in glob.glob(out+'/*.json')),key=lambda k:(k.split('-')[1]=='winter',k)); S=205; o=[]; bg=np.array((246,241,228),np.float32)
for k in ks:
    im=np.asarray(Image.open(f'{out}/{k}.webp').convert('RGBA')).astype(np.float32); h=im.shape[0]//2; i=im[:h] if not pen else np.dstack([np.full((h,im.shape[1],3),68,np.float32),im[h:,:,0]]); a=i[...,3:]/255; v=i[...,:3]*a+bg*(1-a); z=(S-6)/560; v=cv2.resize(v,None,fx=z,fy=z,interpolation=cv2.INTER_AREA); t=np.full((S+12,S,3),bg,np.float32); b=json.load(open(f'{out}/{k}.json'))[1]; x=int((b[0]+.55)/1.1*(S-6)); y=int((.55-b[1]-b[3])/1.1*(S-6))+12; v=v[:S+12-y,:S-x]; t[y:y+v.shape[0],x:x+v.shape[1]]=v; t=t[:,:,::-1].astype(np.uint8).copy(); cv2.putText(t,k,(2,10),0,.4,(0,0,200),1,cv2.LINE_AA); o.append(t)
c=9
while len(o)%c: o.append(np.full_like(o[0],255))
cv2.imwrite(name,np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]))
