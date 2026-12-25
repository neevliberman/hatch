"""Puts the finished branches into the prototype: kin/<branch>.webp (wood above, leaves below) and kin/kin.json."""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from kin_lay import *; from PIL import Image
out=FJ+'/kin'; os.makedirs(out,exist_ok=True); up={}
def it(t): return [t] if isinstance(t,(int,dict)) else [x for c in t for x in it(c)]
for d in nodes():
    for x in it(d['of']):
        if isinstance(x,dict): up[x['key']]=d['key']
J={}
for d in nodes():
    k=d['key']
    if k=='root':
        T=[]
        for i,x,y,s,n,ny,key in[(0,130,84,92,'Butterflies & moths',118,'lep'),(236,342,144,62,'Flies',180,'flies'),(22,60,190,62,'Beetles',228,'beetles'),(173,60,301,66,'True bugs',340,'bugs'),(1,338,280,66,'Bees, wasps & ants',318,'hym'),(9,62,424,82,'Dragonflies',454,'odo'),(37,350,442,56,'Grasshoppers',480,'poly'),(39,290,386,60,'Mantises',418,'poly')]:
            w,h,m=look(i); T.append(dict(i=i,key=key,name=n,x=x,y=y,ny=ny,u=round(s/max(w,h),1),m=round(m,3)))
    else: T=plan(d)[2]; 
    if k!='root':
        for t,o in zip(T,[*T]):
            t['m']=round(look(t['i'])[2],3)
    J[k]=dict(name=d['name'],up=up.get(k),all=sorted(leaves(d)),tips=T)
    W=os.environ.get('KIN_WORK','/tmp/ft'); a,b=f'{W}/b-{k}.png',f'{W}/o-{k}.png'
    if os.path.exists(a) and os.path.exists(b) and (len(sys.argv)<2 or k in sys.argv):
        try: A=np.array(Image.open(a).convert('RGBA')); B=np.array(Image.open(b).convert('RGBA'))
        except Exception: continue
        d_=np.abs(A.astype(int)-B).max(-1)>3; L=B.copy(); L[~d_]=0; Image.fromarray(np.vstack([A,L])).save(f'{out}/{k}.webp',quality=80,alpha_quality=85,method=5)
json.dump(J,open(out+'/kin.json','w'),separators=(',',':'),ensure_ascii=False); print(len(J),[f'{f} {os.path.getsize(out+"/"+f)//1024}K' for f in sorted(os.listdir(out))])
