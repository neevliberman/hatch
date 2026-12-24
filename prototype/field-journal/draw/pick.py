import json,sys,random,hashlib,os,urllib.request,urllib.parse,io,re
from concurrent.futures import ThreadPoolExecutor
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
D=json.load(open('dors.json')); names=sys.argv[2:]; N=int(sys.argv[1])
def choose(l):
    o=D[l]; random.seed(5); random.shuffle(o); by={}
    for x in sorted(o,key=lambda x:(x['view']!='d',x['n'])):
        if x['view'] in 'd?': by.setdefault((x['inst']),[]).append(x)
    out=[]
    while len(out)<N and any(by.values()):
        for k in list(by):
            if by[k] and len(out)<N: out.append(by[k].pop(0))
    return [(l,x) for x in out]
def got(a):
    l,x=a; f='raw/'+l.replace(' ','_')+'_'+hashlib.md5(x['url'].encode()).hexdigest()[:8]+'.jpg'
    if not os.path.exists(f):
        try:
            u=urllib.parse.quote(x['url'],safe=':/?&=%#+,;~()'); b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'specimen-image-search/1.0'}),timeout=40).read(40_000_000)
            im=Image.open(io.BytesIO(b)).convert('RGB'); im.thumbnail((2400,2400)); im.save(f,quality=93)
        except Exception as e: return l,x['inst'],str(e)[:60]
    x['file']=f; json.dump(x,open(f[:-4]+'.json','w')); return None
with ThreadPoolExecutor(12) as p:
    bad=[r for r in p.map(got,[a for l in names for a in choose(l)]) if r]
print(len(bad),bad[:12])
