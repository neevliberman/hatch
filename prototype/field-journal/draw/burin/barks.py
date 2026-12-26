"""python barks.py <photos> <out> [tree...]: the bark of the trees that insects keep to, engraved from open photos, as sheets that repeat without a seam (for homes.py and the
close view). The bark of any other tree is grounds.py's."""
import sys; sys.path.insert(0,'/tmp/burin'); photos,out,*names=sys.argv[1:]; sys.argv=['x']
exec(compile(open('/tmp/burin/grounds.py').read().rsplit("\nif __name__",1)[0],"grounds",'exec'))
import mats as M
# photo, box in it, turn (degrees); which way the pen goes where the bark is smooth (0 level, 1 upright) and how readily; tones left bare; light and ink; curve and range of tones; colour kept
TREES=dict(
 birch    =('Betula_papyrifera-54.png',(.50,.03,1.,.42),-6,0,.75,46,(250,247,239),(98,90,86),.45,(24,112),.10),
 hackberry=('Celtis_occidentalis-18.png',(.20,.02,.98,.62),0,1,.35,72,(235,228,212),(112,102,90),.55,(20,150),.16),
 pine     =('Pinus_resinosa-39.png',(.08,.04,.92,.96),0,1,.45,70,(240,224,208),(132,102,86),.55,(26,178),.5),
 boxelder =('Acer_negundo-45.png',(.20,.20,.68,.66),0,1,.2,78,(233,226,213),(122,110,98),.55,(22,145),.22),
 locust   =('Robinia_pseudoacacia-6.png',(.33,.10,.83,.88),-14,1,.3,78,(232,226,208),(114,103,86),.55,(20,150),.22))
def tree(n):
    p,box,turn,way,low,hi_,light,ink,g,(lo,hi),k=TREES[n]; im=cv2.imread(f'{photos}/{p}'); H,W=im.shape[:2]
    if turn: im=cv2.warpAffine(im,cv2.getRotationMatrix2D((W/2,H/2),turn,1),(W,H),borderMode=cv2.BORDER_REFLECT)
    cv2.imwrite(f'/tmp/bk/t-{n}.png',im); c=M.even(M.tile(f'/tmp/bk/t-{n}.png',box),(136,126,114),1.05); m=np.ones((1200,1200),bool); l=M.lab(c)[...,0]
    t,co=M.grain(l,m,2.,9); big=G(np.hypot(cv2.Sobel(G(l,2),cv2.CV_32F,1,0),cv2.Sobel(G(l,2),cv2.CV_32F,0,1)).astype(np.float32),9); w=ss(low*.5,low*1.5,co)*ss(np.percentile(big,15),np.percentile(big,60),big); f=way*np.pi/2+.10*(periodic(4,60)[:1200,:1200])
    t=np.arctan2(np.sin(2*t)*w+np.sin(2*f)*(1-w),np.cos(2*t)*w+np.cos(2*f)*(1-w))/2
    a=M.sheetm(c,m,5.4,t.astype(np.float32),hi=hi_); a=np.asarray(a)[...,:3].astype(np.float32); a=a*255 if a.max()<=1.5 else a
    return pale(seamless(cv2.resize(a,(1680,1680),interpolation=cv2.INTER_CUBIC),280),light,ink,g,lo,hi,k)
if __name__=='__main__':
    from PIL import Image
    for n in names or TREES: a=tree(n).clip(0,255).astype(np.uint8); Image.fromarray(a).save(f'{out}/ground-{n}.png'); print(n,a.shape,a.mean((0,1)).round(),flush=True)
