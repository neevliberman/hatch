"""python near_install.py loose,rooms near grounds: puts the output of pages.py (rooms), loose.py, near.py and grounds.py into the app's beds/ folder."""
import sys,os,json,glob,shutil
from PIL import Image
B=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../beds'))+'/'; bj=json.load(open(B+'beds.json')); A=Image.open(B+'beds.webp').convert('RGBA'); P=Image.open(B+'beds-pen.webp').convert('L')
for f in [f for d in sys.argv[1].split(',') for f in glob.glob(d+'/*-bed.webp')]:
    i=os.path.basename(f).split('-')[0]; shutil.copy(f,B); im=Image.open(f).convert('RGBA'); H,b=json.load(open(f[:-5]+'.json')); W=im.width; o=bj['of'][i]; x,y=o[1]//224*224+4,o[2]//224*224+4; q=216/max(W,H); w,h=max(2,round(W*q/2)*2),max(2,round(H*q/2)*2)
    A.paste((0,0,0,0),(x-3,y-3,x+219,y+219)); A.paste(im.crop((0,0,W,H)).convert('RGBa').resize((w,h),Image.LANCZOS).convert('RGBA'),(x,y)); P.paste(0,(x//2-1,y//2-1,x//2+109,y//2+109)); P.paste(im.crop((0,H,W,2*H)).convert('L').resize((w//2,h//2),Image.LANCZOS),(x//2,y//2))
    bj['of'][i]=[{'86':'leafmead','189':'soil'}.get(i,'bark') if '/loose/' in f else o[0],x,y,w,h,*b,H]
A.save(B+'beds.webp',quality=80,method=6,alpha_quality=85); P.convert('RGB').save(B+'beds-pen.webp',quality=64,method=6); bj.setdefault('near',{})
for f in glob.glob(sys.argv[2]+'/*-near.webp'): i=os.path.basename(f).split('-')[0]; shutil.copy(f,B); bj['near'][i]=json.load(open(f[:-5]+'.json'))
for f in glob.glob(sys.argv[3]+'/*.png'): Image.open(f).save(B+'ground-'+os.path.basename(f)[:-4]+'.webp',quality=52,method=6)
json.dump(bj,open(B+'beds.json','w'),separators=(',',':'))
