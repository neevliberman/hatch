"""python compose.py plan reqs.json | python compose.py draw grounds out part of [key...] | the same with 'beds' for the sleepers of the winter scene, which keep no slab.
A picture is a drawn place (grounds.js, asked for by `plan`) with its animals laid in (sprites.py)."""
import sys,os,json,hashlib,zlib
import sprites as P,numpy as np,cv2
from PIL import Image
from places import over,blank
from scenes import S
N=P.N; U=lambda x: round(-.55+1.1*x,4); V=lambda y: round(.55-1.1*y,4)
ADULT={1,5,19,183,92,307,521,42,40,72,73,47,111,27,350,61,98,182,120,8,191,84,64,2,3,59,86,189}; FOLD={1:62,5:62,19:62,183:62,92:62,521:62,40:72,72:70,73:72,47:70,8:62,2:62}
CAST={'0':'Monarch','6':'Black Swallowtail','4':'Tiger Swallowtail','82':'Mourning Cloak','36':'Viceroy','13':'Cabbage White','201':'Cecropia Moth','60':'Luna Moth','16':'Isabella Tiger Moth','1':'Common Eastern Bumble Bee','9':'Common Whitetail','3':'Asian Lady Beetle','164':'Big Dipper Firefly','39':'Chinese Mantis','173':'Scissor Grinder Cicada','240':'Common True Katydid'}
R=lambda s: np.random.RandomState(s)
# what used to be a round photo: a drawn glass (bed: what lies in it) and the animals
A=lambda k,x,y,s,t=0,**o: (k,x,y,s,t,o)
G={'0-egg':(dict(p='lens',bed='bank',c='#8db878',y=-.62),[A('mo-egg',.5,.5,.62,-28)]),'0-young1':(dict(p='',blades=[dict(x=0,y=0,s=1.02,t=.45,kind='milkweed')]),[A('mo-young1',.5,.5,.42,24)]),
'6-egg':(dict(p='lens',bed='bank',c='#8fb35c',y=-.56),[A('bs-egg',.5,.52,.5)]),'6-young1':(dict(p='',sprig=1),[A('bs-young1',.5,.5,.6,20)]),'4-egg':(dict(p='lens',bed='bank',c='#7fa650',y=-.56),[A('ts-egg',.5,.52,.5)]),
'82-young1':(dict(p='',blades=[dict(x=0,y=0,s=1.05,t=.5)]),[A('mc-young2',.5+dx,.5+dy,.40,31+r) for dx,dy,r in((-.17,.17,2),(-.21,.07,-3),(-.02,.12,3),(-.08,-.0,-2),(.1,.0,2),(.05,-.11,-4),(.21,-.1,3))]),
'36-egg':(dict(p='lens',bed='bank',c='#93b55a',y=-.56),[A('vi-egg',.5,.5,.6)]),'13-egg':(dict(p='lens',bed='bank',c='#9dc0a4',y=-.6),[A('cw-egg',.5,.5,.62)]),'201-egg':(dict(p='lens',bed='leaf',c='#8fb553'),[A('ce-egg',.5,.5,.72)]),'60-egg':(dict(p='lens',bed='leaf',c='#8fb553'),[A('lu-egg',.5,.5,.72)]),
'201-young1':(dict(p='',blades=[dict(x=0,y=0,s=1.05,t=.6)]),[A('ce-young1',.5+dx,.5+dy,.30,t) for dx,dy,t in((-.2,.17,-60),(-.07,.02,-42),(.05,.13,-75),(.13,-.09,-50),(.24,-.17,-66))]),'16-egg':(dict(stage=1),[]),'3-egg':(dict(stage=1),[]),'9-egg':(dict(stage=1),[]),'173-egg':(dict(stage=1),[]),'164-egg':(dict(stage=1),[]),
'1-egg':(dict(stage=1),[]),'1-young1':(dict(stage=1),[]),'1-pupa':(dict(stage=1),[]),'1-nest':(dict(stage=1),[]),'1-colony':(dict(stage=1),[]),
'39-laying':(dict(p='stem',at=.02),[A('ma-egg',.52,.24,.36),A('own39',.52,.62,.66,180)]),'39-emerging':(dict(p='stem',at=.02),[A('ma-egg',.52,.3,.46)]+[A('ma-young1',x,y,.2,t,flip=f) for x,y,t,f in((.3,.5,70,0),(.66,.54,-60,1),(.5,.6,90,0),(.36,.72,40,0),(.72,.75,-30,1),(.55,.84,80,1),(.24,.86,20,0),(.8,.4,-20,1))]),
'60-cocoon':(dict(p='litter',cold=0),[A('lu-cocoon2',.5,.52,.56,10)]),'104-winter':(dict(p='lens',bed='bark',eggs='#b9b2ac'),[]),'616-winter':(dict(p='lens',bed='bark'),[A('616',.5,.5,.5)]),'2-winter':(dict(p='lens',bed='comb'),[A(2,.5+dx,.5+dy,.3,t) for dx,dy,t in((0,0,20),(-.22,-.1,100),(.2,-.16,-60),(-.14,.2,150),(.18,.16,-120),(-.02,-.28,60),(.02,.31,0))]),
'3-winter':(dict(p='lens',bed='bark'),[A(3,.5+dx,.5+dy,.25,t) for dx,dy,t in((0,0,20),(-.2,-.08,80),(.19,-.1,-50),(-.12,.18,140),(.13,.18,-130),(-.03,-.23,190),(.3,.08,30),(-.3,.12,-20))]),'59-winter':(dict(p='lens',bed='bark'),[A(59,.5+dx,.5+dy,.3,t) for dx,dy,t in((-.02,0,10),(-.24,-.05,-14),(.2,-.03,20),(-.12,.26,-8),(.12,.26,170),(.08,-.27,-5),(-.16,-.28,16))]),
'86-winter':(dict(p='lens',bed='leaves'),[A(86,.5+dx,.5+dy,.24,t) for dx,dy,t in((0,.02,20),(-.2,-.1,80),(.19,-.12,-50),(-.13,.2,140),(.16,.17,-130),(-.0,-.23,190))]),'189-winter':(dict(p='lens',bed='soil'),[A(189,.5+dx,.5+dy,.36,t) for dx,dy,t in((0,.02,30),(-.2,-.14,100),(.2,-.12,-50),(-.14,.22,150),(.18,.2,-120))])}
LENSBED={'104':'twig'}
def place(key):
    """What to draw behind and which animals to lay on it."""
    i,st=key.split('-'); seed=int(i)%97
    if key in G:
        q,a=G[key]; q=dict(q,seed=seed)
        if q.pop('stage',0): q=dict(p='',stage=[CAST[i],st],seed=seed)
        return q,a
    p,a=S[key]; q=dict(p=p,seed=seed,cold=int(p in('bark','soil','litter','wood','pond') or '*' in p or '+root' in p)); rooms=[]; blades=[]; out=[]
    if p=='eggs': return dict(p='soil',seed=seed,cold=1,rooms=[dict(x=0,y=-.1,a=.33,b=.24)],eggs=1),[]
    if p=='pod': return dict(p='soil',seed=seed,cold=1,rooms=[dict(x=0,y=-.1,a=.15,b=.27)],pod=1),[]
    if p=='window': return dict(p='lens',bed='leaf',seed=seed),[A(a[0][0],.5,.5,.6)]
    for e in a:
        if e[0]=='EMERGE': out.append(e); continue
        k,x,y,s,t,o=e; o=dict(o)
        if k in('cherry','milkweed'): blades.append(dict(x=U(x),y=V(y),s=round(s,3),t=round(float(np.deg2rad(t+32)),3),kind=k)); continue
        s=s*(1.35 if s<.5 else 1.12) if p[:6]=='litter' and not i=='64' else s; k2=k if isinstance(k,int) else int(k) if str(k).isdigit() else k
        if k2 in ADULT: s=min(.5,s*1.02) if o.get('room')!=3 else s*.8; ha,at,_=P.DR[str(k2)]; bw,bh=at[0][6],at[0][7]; m=max(bw,bh); bw,bh=bw/m*s,bh/m*s; th=np.deg2rad(t); bw,bh=abs(bw*np.cos(th))+abs(bh*np.sin(th)),abs(bw*np.sin(th))+abs(bh*np.cos(th))
        else: bw,bh=P.box(*P.cut(k2),s,t)
        r=o.pop('room',None); tun=o.pop('tunnel',None); o.pop('flat',None)
        if r:
            pad=.03 if k2 in ADULT else .055; c=dict(x=U(x),y=V(y),a=round(min(bw*.55+pad,.42 if p!='bark' else .30),3),b=round(min(bh*.55+pad,.25 if p[:4]!='bark' else .33),3)) if r!=3 else dict(x=0,y=V(.53),a=.45,b=.18)
            if tun: c['tunnel']=[[c['x']+c['a']*.45,c['y']+c['b']*.55],[c['x']+c['a']*.45+.1,c['y']+c['b']*.55+.1],[min(.44,c['x']+c['a']*.45+.14),.37]]
            rooms.append(c)
        out.append((k2,x,y,s,t,o))
    if rooms: q['rooms']=rooms
    if blades: q['blades']=blades
    if p.strip('*') in('stem','reed'):
        at=.7
        if out[0][0]!='EMERGE': k,x,y,s,t,o=out[0]; m=P.photo_mask(k,x,y,s,t); ys,xs=np.nonzero(m); at=min(.93,float(np.percentile(xs[ys<np.percentile(ys,45)],99))/N+.004)
        q['at']=U(at)
    if p=='hang' and out[0][0]!='EMERGE':
        k,x,y,s,t,o=out[0]; m=P.photo_mask(k,x,y,s,t); ys,xs=np.nonzero(m); tw=float(np.interp(xs[ys<ys.min()+12].mean()/N,[.02,.3,.6,.98],[.127,.10,.113,.07])); out=[(k,x,y+tw-ys.min()/N+.008,s,t,o)]
    return q,out
def pm(k,x,y,s,t):
    c,m=P.cut(k); h,w=m.shape; z=s*N/max(h,w); Q=cv2.getRotationMatrix2D((w/2,h/2),t,z); Q[:,2]+=[x*N-w/2,y*N-h/2]; return cv2.warpAffine(np.ascontiguousarray(m).astype(np.float32),Q,(N,N))>.35
P.photo_mask=pm
def name(q): return hashlib.md5(json.dumps(q,sort_keys=True).encode()).hexdigest()[:12]
def bed(key):
    """In the winter scene the place is the scene itself: a sleeper keeps only its room."""
    q,a=place(key); i=int(key.split('-')[0])
    if q['p']=='lens' : q=dict(q,free=1)
    elif q['p'].split('+')[0] in('soil','wood','bark') and q.get('rooms'): q=dict(p='room',seed=q['seed'],rooms=q['rooms'],kind=q['p'][:4],pod=q.get('pod',0),eggs=q.get('eggs',0))
    elif q['p'].strip('*') in('litter','pond','bark','snowcap','twig'): q=dict(p='',seed=q['seed'])
    return q,a
def load(d,n,w=''):
    f=lambda z: cv2.resize(cv2.cvtColor(cv2.imread(f'{d}/{n}{w}.{z}.png',-1),cv2.COLOR_BGRA2RGBA),(N,N),interpolation=cv2.INTER_AREA).astype(np.float32); return f('ink'),f('pen')
def anim(e):
    if e[0]=='EMERGE': return None
    k,x,y,s,t,o=e; o={a:b for a,b in o.items() if a=='flip'}
    if k=='own39': return P.own(39,x,y,s,t)
    if isinstance(k,int) and k in ADULT: return P.own(k,x,y,s,t,fold=FOLD.get(k))
    return P.photo(k,x,y,s,t,**o)
def make(key,d,how):
    q,a=how(key); n=name(q); b=load(d,n) if q['p'] or q.get('stage') or q.get('blades') or q.get('sprig') else blank(); i=int(key.split('-')[0])
    if os.path.exists(f'{d}/{n}.bees.json'):
        for x,y,s,t in json.load(open(f'{d}/{n}.bees.json')): b=over(b,P.own(1,(x+.55)/1.1,(.55-y)/1.1,s*1.25/1.1,np.rad2deg(t),fold=62))
    for e in a:
        if e[0]=='EMERGE':
            _,j,sk=e; p=q['p']; low=p in('stem','reed','bark0'); sx,sy,ss=(.56,.3,.42) if low else (.62,.27,.4)
            if p=='twig': sx,sy,ss=.62,.5,.5
            if p=='cherry': sx,sy,ss=.62,.3,.36
            if sk:
                w=P.photo(sk,sx,sy,ss,60 if p=='twig' else 0); 
                if sk in('mo-pupa','bs-pupabrown','cw-pupa2','vi-pupa','mc-pupa','ts-pupa'): w[0][...,:3]=w[0][...,:3]*.42+np.array((240,232,214))*.58
                b=over(b,w)
            z={'cherry':.5}.get(p,.84 if j!=60 else .66)
            b=over(b,P.own(j,.46 if p!='twig' else .5,.66 if p not in('cherry','twig') else .56,z,0) if len(P.DR[str(j)][1])>1 else P.own(j,.46,.56,.5,0))
            continue
        b=over(b,anim(e))
    if q['p']=='lens' and not q.get('free'):
        y,x=np.mgrid[0:N,0:N].astype(np.float32); m=np.clip(.5/1.1*N-np.hypot(x-N/2+.5,y-N/2+.5)+.5,0,1); b[0][...,3]*=m; b[1][...,3]*=m; b=over(b,load(d,n,'.over'),0)
    if q['p']=='lens' and q.get('free') and not a and not q.get('eggs'): pass
    return b
def save(key,b,out,Z=600):
    ink,pen=(cv2.resize(np.dstack([v[...,:3]*(v[...,3:]/255),v[...,3]]),(Z,Z),interpolation=cv2.INTER_AREA) for v in b); a=(ink[...,3]>6)|(pen[...,3]>6); ys=np.nonzero(a.any(1))[0]; xs=np.nonzero(a.any(0))[0]; x0,x1,y0,y1=max(0,xs[0]-1),min(Z,xs[-1]+2),max(0,ys[0]-1),min(Z,ys[-1]+2); ink=ink[y0:y1,x0:x1]; pen=pen[y0:y1,x0:x1]; h,w=ink.shape[:2]
    im=np.zeros((2*h,w,4),np.float32); im[:h]=np.dstack([ink[...,:3]/np.maximum(ink[...,3:]/255,1/255),ink[...,3]]); im[h:,:,:3]=pen[...,3:]; im[h:,:,3]=255; Image.fromarray(im.clip(0,255).round().astype(np.uint8)).save(f'{out}/{key}.webp',quality=78,method=5,alpha_quality=80); u=1.1/Z; json.dump([int(h),[round(x0*u-.55,4),round(.55-y1*u,4),round(w*u,4),round(h*u,4)]],open(f'{out}/{key}.json','w'))
if __name__=='__main__':
    cv2.setNumThreads(1); SKIP={'0-young2','6-young2','16-young2'}; how=bed if sys.argv[1].startswith('bed') else place; ALL=[k for k in S if k not in SKIP and (how is place or k.endswith('-winter'))]
    if sys.argv[1].endswith('plan'): json.dump({name(q):q for q in (how(k)[0] for k in ALL) if q['p'] or q.get('stage') or q.get('blades') or q.get('sprig')},open(sys.argv[2],'w')); sys.exit()
    d,out,x,n=sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]); os.makedirs(out,exist_ok=True)
    for k in (sys.argv[6:] or ALL)[x::n]:
        o=k if how is place else k.replace('-winter','-bed')
        if os.path.exists(f'{out}/{o}.json') and not sys.argv[6:]: continue
        try: save(o,make(k,d,how),out)
        except Exception: import traceback; print(k,traceback.format_exc()[-500:],flush=True)
