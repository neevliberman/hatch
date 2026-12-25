import sys; sys.path[:0]=['/tmp/mat','/tmp/ref']
from i import *
_g=get
def get(u):
    for k in range(5):
        try: time.sleep(.5 if 'api.' not in u else 3); return _g(u)
        except Exception as e:
            if '429' not in str(e) or k==4: raise
            time.sleep(60*(k+1))
import i as _i; _i.get=get
import numpy as np, onnxruntime as ort, cv2, os
from concurrent.futures import ThreadPoolExecutor as T
S=dict(violet=('Viola pedata','4,5'),shootingstar=('Primula meadia','4,5,6'),alexanders=('Zizia aurea','5,6'),phlox=('Phlox pilosa','5,6'),lupine=('Lupinus perennis','5,6'),spiderwort=('Tradescantia ohiensis','5,6'),palecone=('Echinacea pallida','6,7'),milkweed=('Asclepias syriaca','6,7'),coneflower=('Echinacea purpurea','7,8'),bergamot=('Monarda fistulosa','7,8'),susan=('Rudbeckia hirta','6,7,8'),compass=('Silphium laciniatum','7,8'),blazingstar=('Liatris pycnostachya','7,8'),bigbluestem=('Andropogon gerardi','8,9'),goldenrod=('Solidago altissima','8,9,10'),aster=('Symphyotrichum novae-angliae','9,10'),pods=('Asclepias syriaca','9,10,11'),seedhead=('Echinacea purpurea','10,11,12,1,2'),stalks=('Solidago altissima','11,12,1,2'),bluestem=('Schizachyrium scoparium','9,10,11'))
so=ort.SessionOptions(); so.intra_op_num_threads=4; M=ort.InferenceSession('/tmp/dw/isnet-general-use.onnx',so); I=M.get_inputs()[0].name
def mask(im):
    a=np.asarray(im.resize((1024,1024))).astype(np.float32)/255-.5; o=M.run(None,{I:a.transpose(2,0,1)[None]})[0][0,0]; o=(o-o.min())/(o.max()-o.min()+1e-6); return cv2.resize(o,im.size)
if __name__=='__main__':
    for tag in (sys.argv[1:] or S):
        n,mo=S[tag]; P=[]; seen=set()
        for order in('votes','created_at'):
            d=json.loads(get('https://api.inaturalist.org/v1/observations?'+urllib.parse.urlencode(dict(photo_license='cc0,cc-by,cc-by-nc',quality_grade='research',per_page=60,taxon_id=tid(n),month=mo,order_by=order)))); time.sleep(1)
            for o in d['results']:
                if o['id'] in seen: continue
                seen.add(o['id'])
                for p in o['photos'][:4]:
                    D=p.get('original_dimensions') or {}
                    if p['license_code'] in('cc0','cc-by','cc-by-nc') and min(D.get('width',0),D.get('height',0))>=1400: P.append(dict(obs=o['id'],id=p['id'],url=p['url'].replace('square','original'),by=p['attribution'],dim=D))
        P=P[:64]
        def f(p):
            try: return Image.open(io.BytesIO(get(p['url'].replace('original','medium')))).convert('RGB')
            except Exception: return None
        R=[]
        for p,im in zip(P,T(2).map(f,P)):
            if im is None: continue
            m=mask(im); h=(m>.5); a=h.mean(); clean=1-((m>.15)&(m<.85)).mean()/(a+.02)
            if not .06<a<.7: continue
            b=np.asarray(im).astype(np.float32); l=cv2.Laplacian(cv2.cvtColor(b.astype(np.uint8),cv2.COLOR_RGB2GRAY),cv2.CV_32F); sharp=np.abs(l[h]).mean()/(np.abs(l[~h]).mean()+2); edge=(h[0].mean()+h[:,0].mean()+h[:,-1].mean())
            R.append((clean*2+min(sharp,5)*.6-edge*1.5,p,im,m))
        R.sort(key=lambda r:-r[0]); R=R[:32]; json.dump([r[1] for r in R],open(f'/tmp/fl/{tag}.json','w')); W=Image.new('RGB',(8*245,4*250),'white'); D=ImageDraw.Draw(W)
        for k,(s,p,im,m) in enumerate(R):
            v=im.convert('RGBA'); v.putalpha(Image.fromarray((m*255).astype(np.uint8))); v.thumbnail((240,232)); W.paste(v,(k%8*245,k//8*250),v); D.text((k%8*245+3,k//8*250+236),str(k),fill='black')
        W.save(f'/tmp/fl/{tag}.jpg',quality=82); print(tag,len(P),len(R),flush=True)
