import io,requests
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
def sheet(rows,out,cols=10,s=190,label=lambda i,r:str(i)):
    def g(r):
        for _ in range(3):
            try:return Image.open(io.BytesIO(requests.get(r['url'].replace('square','small'),timeout=20).content)).convert('RGB')
            except Exception:pass
    with ThreadPoolExecutor(16) as ex:ims=list(ex.map(g,rows))
    W=Image.new('RGB',(cols*s,-(-len(rows)//cols)*(s+14)),'white');d=ImageDraw.Draw(W)
    for i,(r,im) in enumerate(zip(rows,ims)):
        x,y=i%cols*s,i//cols*(s+14)
        if im:im.thumbnail((s-4,s-4));W.paste(im,(x,y+12))
        d.text((x+2,y),label(i,r),fill='black')
    W.save(out,quality=88)
