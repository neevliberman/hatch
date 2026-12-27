"""python3 asleep_install.py <repo> <folder made by asleep.py>: puts its pictures, with their half sizes, boxes and the winter sheet, into the app."""
import sys,os,json,glob,shutil
from PIL import Image
R,F=sys.argv[1:3]; D=R+'/public/journal/drawn/'; B=R+'/public/journal/beds/'; pj=R+'/src/journal/art/pictures.json'; pics=json.load(open(pj)); bj=json.load(open(R+'/src/journal/meadow/beds.json')); cp=D+'credits.json'; cr=json.load(open(cp))
line=lambda o: '{\n'+',\n'.join(f'"{k}":{json.dumps(v,ensure_ascii=False,separators=(",",":"))}' for k,v in o.items())+'\n}'
def half(p): m=Image.open(p).convert('RGBa'); w,h=m.width,m.height//2; w2,h2=max(1,round(w/2)),max(1,round(h/2)); o=Image.new('RGBa',(w2,h2*2)); [o.paste(m.crop((0,k*h,w,k*h+h)).resize((w2,h2),Image.LANCZOS),(0,k*h2)) for k in (0,1)]; o.convert('RGBA').save(D+'half/'+os.path.basename(p),quality=84,method=6,alpha_quality=60)
for f in sorted(glob.glob(F+'/*.webp')): k=os.path.basename(f)[:-5]; shutil.copy(f,D); half(D+k+'.webp'); H,b=json.load(open(f[:-5]+'.json')); pics['cuts'][k]=[H,[0,0,0,H,*b]]
A=Image.open(B+'beds.webp').convert('RGBA'); P=Image.open(B+'beds-pen.webp').convert('L')
for f in sorted(glob.glob(F+'/beds/*.webp')):
    i=os.path.basename(f).split('-')[0]; im=Image.open(f).convert('RGBA'); H,b=json.load(open(f[:-5]+'.json')); W=im.width; assert im.height==2*H; shutil.copy(f,B)
    o=bj['of'][i]; x,y=o[1]//224*224+4,o[2]//224*224+4; q=216/max(W,H); w,h=max(2,round(W*q/2)*2),max(2,round(H*q/2)*2)
    A.paste((0,0,0,0),(x-3,y-3,x+219,y+219)); A.paste(im.crop((0,0,W,H)).convert('RGBa').resize((w,h),Image.LANCZOS).convert('RGBA'),(x,y)); P.paste(0,(x//2-1,y//2-1,x//2+109,y//2+109)); P.paste(im.crop((0,H,W,2*H)).convert('L').resize((w//2,h//2),Image.LANCZOS),(x//2,y//2)); print(i,o[5:],b,H); bj['of'][i]=[o[0],x,y,w,h,*b,H,*o[10:]]
A.save(B+'beds.webp',quality=70,method=6,alpha_quality=70); P.convert('RGB').save(B+'beds-pen.webp',quality=64,method=6)
if '86-winter' in pics['cuts'] and 'set' not in cr['86-winter']: cr['86-winter'].update(set=cr['98-winter'].get('set',[]),place=1)
open(pj,'w').write('{"rows":%d,"small":%s,"cuts":%s}\n'%(pics['rows'],json.dumps(pics['small'],separators=(',',':')),line(pics['cuts']))); json.dump(bj,open(R+'/src/journal/meadow/beds.json','w'),separators=(',',':')); open(R+'/src/journal/meadow/beds.json','a').write('\n'); open(cp,'w').write(line(cr)+'\n')
