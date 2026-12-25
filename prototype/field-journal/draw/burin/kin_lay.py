"""Lays out one branch of the family tree: where each insect sits, and the limbs that join them. All numbers are phone pixels, 395 x 560."""
import sys,os,json,re,textwrap; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from kin import *
FJ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
D=json.load(open(FJ+'/drawn/draw.json'))['of']; NAME={int(m[0]):(m[1] or m[2]) for m in re.findall(r"\{ i: (\d+), name: (?:'([^']*)'|\"([^\"]*)\")",open(FJ+'/species.js').read())}; MM={int(a):float(b) for a,b in re.findall(r"\{ i: (\d+),.*?mm: ([\d.]+)",open(FJ+'/species.js').read())}
FACE=dict(swallowtails=4,skippers=10,whites=57,blues=133,satyrs=135,fritillaries=29,commas=7,brushfoots=0,silkmoths=60,tigers=95,owlets=55,geometers=69,lep=0,flies=236,fireflies=164,scarabs=22,ladybugs=64,longhorns=32,beetles=22,bees=1,hym=1,bugs=173,kings=9,skimmers=14,odo=9,poly=37)
WIDE=128
def look(i):
    """Width and height of the whole insect over its length, and how far its middle is from the middle of the drawing."""
    b,w=(D[str(i)][1]+[None])[:2]; x1=b[4]+b[6]; y0,y1=b[5],b[5]+b[7]
    if w: x1=max(x1,w[4]+w[6]); y0=min(y0,w[5]); y1=max(y1,w[5]+w[7])
    return 2*x1,y1-y0,(y0+y1)/2
def lines(n):
    if len(n)*6.9<=WIDE: return [n]
    w=n.split(' '); return min(([' '.join(w[:k]),' '.join(w[k:])] for k in range(1,len(w)) if w[k-1]!='&'),key=lambda p:max(map(len,p)))
def size(t): return 1 if isinstance(t,(int,dict)) else sum(map(size,t))
def plan(node):
    t=node['of']; side={-1:[],1:[]}; forks=[]; n=size(t)
    first=-1 if sum(map(ord,node['key']))%2 else 1
    def give(c,at):
        k=size(c); a,b=len(side[-1]),len(side[1]); s=first if a==b else(-1 if a<b else 1)
        ls=[]
        def walk(c): 
            if isinstance(c,tuple):
                for q in sorted(c,key=size): walk(q)
            else: ls.append(c)
        walk(c); rows=[]
        for q in ls: side[s].append(q); rows.append((s,len(side[s])-1))
        forks.append((c,s,rows,at))
    lvl=0
    while isinstance(t,tuple):
        kids=sorted(t,key=size); main=kids[-1]
        for c in kids[:-1]: give(c,lvl)
        if n-0 and isinstance(main,tuple) and len(kids)==2 and size(main)<=2 and size(kids[0])>=2: give(main,lvl); t=None; break
        t=main; lvl+=1
    if t is not None: give(t,lvl-1)
    # heights of the rows
    big=max(len(side[-1]),len(side[1])); K=min(1.42,max(1.,4.4/big)); X={-1:62+(K-1)*30,1:333-(K-1)*30}; tips={}
    mm=max(MM[i] for s in side for q in side[s] for i in [q if isinstance(q,int) else FACE[q['key']]])
    for s in(-1,1):
        L=side[s]; need=[]
        for q in L:
            i=q if isinstance(q,int) else FACE[q['key']]; nm=NAME[i] if isinstance(q,int) else q['name']; w,h,m=look(i); f=(MM[i]/mm)**.16; box=(80*K*f,57*K*f); u=min(box[0]/w,box[1]/h); ln=lines(nm); need.append(dict(i=i,name=nm,lines=len(ln),ln=ln,u=u,w=w*u,h=h*u,m=m,key=None if isinstance(q,int) else q['key'],need=h*u+10+18*len(ln)))
        tot=sum(o['need'] for o in need); top,bot=(58,548) if not L or need[-1]['w']/2+0<400 else(58,548); lo=8 if s==first else 34
        if len(L)<big: lo+=26
        free=(bot-lo-top)-tot; gap=free/max(1,len(L)); y=bot-lo-(gap*.35 if len(L)>1 else gap*.4)
        for k,o in enumerate(need):
            by=y-8-18*o['lines']; o.update(x=X[s]+((k*37)%11-5)*.8,by=by,y=by-o['h']/2+3,ny=by+7,s=s); tips[s,k]=o; y=by-o['h']-2-min(gap,(80 if big<3 else 52) if len(L)<4 else gap)
    # limbs
    c0=198; lean=-first*46; low=[]; 
    tr=lambda y: c0+lean*max(0,(y-330)/250)**1.5+5*np.sin(y/61.)
    ys=[]; prev=9999; plv=-1
    for c,s,rows,lv in forks:
        yb=max(tips[r]['by'] for r in rows); ya=min(tips[r]['by'] for r in rows); want=(yb*.62+ya*.38)+ (46 if len(rows)<3 else 34); y=min(want,prev-(9 if lv==plv else 30)); ys.append(y); prev=y; plv=lv
    # keep every fork inside the page and in order
    y=min(560,1e9); m=len(ys)
    for k in range(m-1,-1,-1): ys[k]=max(ys[k],118+ (ys[k+1]-118+ (9 if k+1<m and forks[k][3]==forks[k+1][3] else 26) if k+1<m else 10))
    limbs=[]; end=ys[-1]; W0=17+2.6*n if n<8 else 38; pts=[(tr(610),610)]+[(tr(q),q) for q in np.linspace(540,end,max(3,int((540-end)/85)+2))]; limbs.append((pts,min(W0,38),11))
    def bough(c,s,p,x,dx,a):
        """From the point p on a thicker limb out to everything in c."""
        if not isinstance(c,tuple):
            o=tips[at(c)]; by=o['by']; ex=(10 if s<0 else 385); inn=o['x']-s*(o['w']*.5+4); inn=min(inn,142) if s<0 else max(inn,253); d=p[0]-inn; limbs.append(([p,(p[0]-d*.45,p[1]+(by-p[1])*.62),(inn,by+3),(o['x'],by+1),(o['x']+s*min(46,abs(ex-o['x'])*.72),by-3)],a,4.3)); return
        ks=sorted(c,key=size); bys=[tips[r]['by'] for r in rowsof(c)]; q=(x,np.mean(bys)*.75+max(bys)*.25+8); w=5.5+2.*size(c); limbs.append(([p,((p[0]*.5+q[0]*.5),p[1]+(q[1]-p[1])*.68),q],a,max(6.5,w*.8)))
        for k in ks: bough(k,s,q,x+s*dx,dx,max(5.5,4.2+1.9*size(k)))
    where={id(side[s][k]) if isinstance(side[s][k],dict) else side[s][k]:(s,k) for s in side for k in range(len(side[s]))}
    at=lambda q: where[id(q) if isinstance(q,dict) else q]
    def rowsof(c): return [r for q in c for r in rowsof(q)] if isinstance(c,tuple) else [at(c)]
    def deep(c): return 1+max(map(deep,c)) if isinstance(c,tuple) else 0
    for (c,s,rows,lv),y in zip(forks,ys):
        d=max(1,deep(c)); x0=tr(y)+s*(38 if deep(c)>1 else 48); lim=136 if s<0 else 259; dx=abs(lim-x0)/max(1,d-1) if d>1 else 0; dx=min(dx,26); bough(c,s,(tr(y),y),x0,dx,min(24,8.5+2.6*size(c)))
    keep=[(0,0,60,60),(292,0,395,58)]
    for o in tips.values(): nw=max(map(len,o['ln']))*7+8; keep+=[(o['x']-o['w']/2,o['y']-o['h']/2,o['x']+o['w']/2,o['y']+o['h']/2),(o['x']-nw/2,o['ny'],o['x']+nw/2,o['ny']+18*o['lines'])]
    return limbs,keep,[{k:(round(float(o[k]),1) if isinstance(o[k],(float,np.floating)) else o[k]) for k in('i','key','name','x','y','ny','u','m')} for o in tips.values()]
def nodes(d=root):
    yield d
    def it(t): return [t] if isinstance(t,(int,dict)) else [x for c in t for x in it(c)]
    for x in it(d['of']):
        if isinstance(x,dict): yield from nodes(x)
