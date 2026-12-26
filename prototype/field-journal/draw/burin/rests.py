"""python rests.py <folder>: what an insect rests on in its close view, besides the milkweed leaf of perch.py: the flowers it visits, a wild cherry leaf, a dry
weed stalk that ends under a dragonfly, and a grass stem for those that climb. Needs the engraved flowers of plants/eng.py in /tmp/fl/e."""
import sys,os; sys.path[:0]=['/tmp/fl','/tmp/burin']
from plants import *
import mats
from PIL import Image
FLOWERS=dict(alexanders='alexanders0',aster='aster3',bergamot='bergamotP',blazingstar='blazingstarN',compass='compass1',coneflower='coneflowerN',goldenrod='goldenrodN',lupine='lupine0',milkweed='milkweed0',phlox='phlox1',pods='pods1',shootingstar='shootingstar0',spiderwort='spiderwort1',susan='susan0',violet='violet1')
def save(a,to,q=80): Image.fromarray(a.clip(0,255).astype(np.uint8)).save(to,quality=q,method=6,alpha_quality=80)
def flat(b):
    a=b[...,3:]; return np.dstack([b[...,:3]/np.maximum(a,1/255),a*255])
def trim(a,p=6): y,x=np.nonzero(a[...,3]>8); return a[max(0,y.min()-p):y.max()+p,max(0,x.min()-p):x.max()+p]
def flower_(k,o):
    a=flat(art(clean(FLOWERS[k]))); H,W=a.shape[:2]; z=1240/max(H,W); a=trim(a)
    im=Image.fromarray(a.clip(0,255).astype(np.uint8)); im=im.resize((round(im.width*z),round(im.height*z)),Image.LANCZOS) if z<1 else im; im.save(f'{o}/{k}.webp',quality=78,method=6,alpha_quality=80); print(k,im.size)
def stalks(o):
    for n,dry in(('stem',0),('stem-dry',1),('stalk',1)):
        p=Plant(5+dry); tip=n=='stalk'; col=(((168,196,112),(196,212,146)) if not dry else ((206,178,128),(226,204,160)))
        w=(.030,.017) if tip else (.030,.025); c=p.cv([(.0,-.03),(.008,.35),(-.004,.70),(.0,.90 if tip else 1.09)],90); q=np.linspace(*w,90)*N/2
        for i in((24,56) if not tip else (30,)): q[i-2:i+3]*=np.array([1.12,1.35,1.5,1.35,1.12])
        p.strip(c,q,q,col[0],sep=3.2,dark=.85)
        if not tip:
            x,y=at(c,24/89); p.blade(x+.012,y,62,.42,.040,col[1],bend=-.9,sep=4)
            x,y=at(c,56/89); p.blade(x-.010,y,116,.36,.034,col[1],bend=.9,sep=4)
        else:
            x,y=at(c,30/89); p.blade(x-.008,y,128,.10,.014,col[1],bend=.5,sep=4)      # a stub, and the empty cup at the tip
            for a in(-34,-12,12,34): p.blade(*at(c,1),90+a,.030,.012,col[1],bend=-a/60,sep=4)
        a=trim(flat(p.b)); save(a,f'{o}/{n}.webp'); print(n,a.shape)
def necks(o):
    """The plain stem under a flower head, run on down the page by meadow/perch.ts."""
    for n,cols in(('neck',(150,184,104)),('neck-dry',(206,178,128))):
        p=Plant(7); c=p.cv([(.0,-.02),(.0,.35),(.0,.70),(.0,1.0)],90); q=np.full(90,.0155)*N/2; p.strip(c,q,q,cols,sep=3.2,dark=.85); a=trim(flat(p.b),1); save(a,f'{o}/{n}.webp'); print(n,a.shape)
if __name__=='__main__':
    o=os.path.abspath(sys.argv[1]); os.makedirs(o,exist_ok=True)
    for k in FLOWERS: flower_(k,o)
    a=trim(np.rot90(np.asarray(mats.cherry(1500))).astype(np.float32)); save(a,f'{o}/cherry.webp'); print('cherry',a.shape); stalks(o); necks(o)
