import json,glob,io,urllib.request,urllib.parse,sys
from PIL import Image; from concurrent.futures import ThreadPoolExecutor
Image.MAX_IMAGE_PIXELS=None
def go(l):
    f=glob.glob(f'raw/{l[0]}_{l[1]}*.jpg')[0]; j=json.load(open(f[:-4]+'.json'))
    if j.get('full'): return
    im=Image.open(f)
    if max(im.size)<2390: return l[0],im.size
    try:
        b=urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(j['url'],safe=':/?&=%#+,;~()'),headers={'User-Agent':'specimen-image-search/1.0'}),timeout=60).read(80_000_000); im=Image.open(io.BytesIO(b)).convert('RGB'); s=im.size; im.thumbnail((6000,6000)); im.save(f,quality=94); j['full']=1; json.dump(j,open(f[:-4]+'.json','w')); return l[0],s
    except Exception as e: return l[0],str(e)[:50]
L=[l.split() for l in open('picks.txt')]; W=set(sys.argv[1:])
with ThreadPoolExecutor(6) as p: print(*[r for r in p.map(go,[l for l in L if not W or l[0] in W]) if r],sep='\n')
