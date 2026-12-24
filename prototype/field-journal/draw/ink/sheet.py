import sys,json
from PIL import Image,ImageDraw
out,d,n,s=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);F=sys.argv[5:];W=Image.new('RGB',(n*s,-(-len(F)//n)*(s+14)),(251,246,234))
for k,f in enumerate(F):
    i=Image.open(f'{d}/{f}.webp').convert('RGBA');i=i.crop((0,0,i.width,i.height//2));i.thumbnail((s-8,s-8),Image.LANCZOS);x,y=k%n*s,k//n*(s+14);W.paste(i,(x+(s-i.width)//2,y+(s-i.height)//2),i);ImageDraw.Draw(W).text((x+4,y+s-2),f,fill=(0,0,0))
W.save(out,quality=90)
