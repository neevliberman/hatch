"""emb.py list.csv(obs_id,photo_url) out.npz : download medium photos, embed"""
import sys,csv,io,time,os,numpy as np,torch,open_clip,requests
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
torch.set_num_threads(4)
model,_,_=open_clip.create_model_and_transforms(sys.argv[3] if len(sys.argv)>3 else 'hf-hub:imageomics/bioclip');model.eval()
M=torch.tensor([.48145466,.4578275,.40821073]).view(3,1,1);SD=torch.tensor([.26862954,.26130258,.27577711]).view(3,1,1)
rows=list(csv.reader(open(sys.argv[1])));done={}
if os.path.exists(sys.argv[2]):
    z=np.load(sys.argv[2]);done=dict(zip(z['id'].tolist(),z['x']))
rows=[r for r in rows if int(r[0]) not in done]
S=requests.Session();a=requests.adapters.HTTPAdapter(pool_maxsize=32);S.mount('https://',a)
def g(r):
    for i in range(3):
        try:
            b=S.get(r[1],timeout=20)
            if b.status_code!=200:return None
            im=Image.open(io.BytesIO(b.content)).convert('RGB');w,h=im.size;s=224/min(w,h)
            # squash gently: keep whole frame (insect may be off-centre)
            im=im.resize((224,224),Image.BICUBIC);return int(r[0]),np.asarray(im)
        except Exception:time.sleep(1)
def save():
    k=list(done);np.savez(sys.argv[2],id=np.array(k),x=np.array([done[i] for i in k],dtype=np.float16))
t=time.time();n=0
with ThreadPoolExecutor(24) as ex,torch.inference_mode():
    for i in range(0,len(rows),256):
        got=[q for q in ex.map(g,rows[i:i+256]) if q]
        for j in range(0,len(got),32):
            x=torch.from_numpy(np.stack([q[1] for q in got[j:j+32]])).permute(0,3,1,2).float()/255
            
            with torch.autocast("cpu",dtype=torch.bfloat16):f=model.encode_image((x-M)/SD)
            f=torch.nn.functional.normalize(f.float(),dim=-1).numpy()
            for q,v in zip(got[j:j+32],f):done[q[0]]=v
        n+=len(got);print(n,len(rows),round(n/(time.time()-t),1),'img/s',flush=True)
        if i%2560==0:save()
save()
