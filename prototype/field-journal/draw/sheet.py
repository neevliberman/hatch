import sys,glob,json; from PIL import Image,ImageDraw
def sheet(fs,out,c=8,w=240,lab=lambda f:f):
    r=-(-len(fs)//c); S=Image.new('RGB',(c*w,r*w),'white'); d=ImageDraw.Draw(S)
    for i,f in enumerate(fs):
        im=Image.open(f).convert('RGB'); im.thumbnail((w-4,w-4)); S.paste(im,(i%c*w,i//c*w)); d.text((i%c*w+3,i//c*w+3),lab(f),fill='red')
    S.save(out,quality=85)
if __name__=='__main__':
    fs=[f for n in sys.argv[2:] for f in sorted(glob.glob('raw/'+n.replace(' ','_')+'*.jpg'))]
    sheet(fs,sys.argv[1],lab=lambda f:f.split('/')[1][:4]+f[-12:-4]+' '+json.load(open(f[:-4]+'.json'))['inst'][:5]+json.load(open(f[:-4]+'.json'))['view'])
