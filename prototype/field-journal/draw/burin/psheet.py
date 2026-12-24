import sys,glob
from PIL import Image,ImageDraw
d,out,z,n=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); K=sys.argv[5:]; F=[f'{d}/{k}.webp' for k in K] or sorted(glob.glob(d+'/*.webp')); W=Image.new('RGB',(n*z,-(-len(F)//n)*(z+14)),(250,243,228)); D=ImageDraw.Draw(W)
for k,f in enumerate(F):
    try: a=Image.open(f).convert('RGBA')
    except Exception as e: print(f,e); continue
    a=a.crop((0,0,a.width,a.height//2)); a.thumbnail((z-6,z-6),Image.LANCZOS); W.paste(a,(k%n*z+3,k//n*(z+14)+14),a); D.text((k%n*z+3,k//n*(z+14)+1),f.split('/')[-1][:-5],fill=0)
W.save(out,quality=92)
