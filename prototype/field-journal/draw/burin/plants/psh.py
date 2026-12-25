import sys
from PIL import Image
K=sys.argv[1].split(','); V=int(sys.argv[2]); F=[f'/tmp/fl/p/{k}{v}.webp' for k in K for v in range(V)]; n=6; w=330; h=417; W=Image.new('RGB',(n*w,-(-len(F)//n)*h),(250,243,228))
for i,f in enumerate(F): a=Image.open(f); a.thumbnail((w,h),Image.LANCZOS); W.paste(a,(i%n*w,i//n*h),a)
W.save('/tmp/v.jpg',quality=91)
