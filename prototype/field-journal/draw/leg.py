import numpy as np
P=dict(crawl=[[(0,0),(.36,.2),(.55,.5),(.60,.72)],[(0,0),(.45,.0),(.75,-.14),(.93,-.26)],[(0,0),(.40,-.2),(.62,-.55),(.70,-.82)]],
 run=[[(0,0),(.40,.26),(.62,.58),(.68,.76)],[(0,0),(.46,.06),(.80,-.16),(.94,-.34)],[(0,0),(.46,-.16),(.76,-.66),(.86,-.94)]],
 leaf=[[(0,0),(.38,.22),(.52,.52),(.55,.68)],[(0,0),(.44,.02),(.68,-.2),(.76,-.36)],[(0,0),(.55,-.2),(.72,-.72),(.74,-.98)]],
 hop=[[(0,0),(.26,.12),(.38,.34),(.42,.46)],[(0,0),(.32,-.04),(.44,-.24),(.46,-.36)],[(0,0),(.17,-.58),(.27,-.10),(.33,-.22)]],
 mantis=[[(0,0),(.09,-.03),(.15,.44),(.27,.16)],[(0,0),(.24,.14),(.42,-.10),(.50,-.27)],[(0,0),(.40,-.10),(.60,-.46),(.68,-.66)]],
 bee=[[(0,0),(.26,.18),(.36,.42),(.40,.56)],[(0,0),(.38,-.04),(.56,-.24),(.66,-.40)],[(0,0),(.34,-.18),(.50,-.52),(.54,-.78)]])
FOOT=dict(leaf=3,hop=3)
rgb=lambda h: tuple(int(h[i:i+2],16) for i in (1,3,5))
def turn(p,a): c,s=np.cos(a),np.sin(a); p=np.array(p,float); o=p[0]; return (p-o)@np.array([[c,s],[-s,c]])+o
def items(sp,hw,X):
    if 'legs' not in sp: sp=dict(sp,legs=('crawl',0,.01,'#000000',(0,0,0)),nolegs=1)
    """hw(y): the body's half width. X((x,y)) -> pixels. Unit: half a body."""
    U=np.linalg.norm(np.array(X((1,0)))-X((0,0))); out=[]; kind,L,w,c,ys=sp['legs']; c=[rgb(q) for q in (c if isinstance(c,list) else [c]*3)]
    for sd in (-1,1):
        for k in ([] if sp.get('nolegs') else sp.get('drawn',(0,1,2))):
            y=ys[k]; x=min(hw(y)*.62,sp.get('hip',9)); p=np.array(P[kind][k])*L; e=hw(y)-x; p[1:,0]+=e*.75; p=turn(p,sd*((-1)**k)*.10*(1 if k<2 else .8))
            if kind=='run' and k==0 and sp.get('reach'): p=np.array([(0,0),(.22,.42),(.2,.86),(.22,1.02)])*L
            t=[w*1.15,w*.8,w*.48]; W=[[w*1.0,w*1.0],[w*.62,w*.6],[w*.4,w*.3]]
            if k==2 and kind=='hop': W=[[w*2.7,w*1.0],[w*.8,w*.7],[w*.5,w*.4]]
            if k==0 and kind=='mantis': W=[[w*1.7,w*1.7],[w*2.7,w*1.5],[w*1.2,w*.5]]
            if k==2 and kind=='leaf': W=[[w*1.5,w*1.3],[w*.7,w*.6],[w*.45,w*.35]]
            if k==2 and kind=='bee' and sp.get('basket'): W=[[w,w],[w*.7,w*1.35],[w*.75,w*.35]]
            # the foot: a row of small joints, each wider at its end, bowed a little, then two claws; five in beetles, bees, wasps, flies and mantises, three in the rest
            n=sp.get('foot_',FOOT.get(kind,5)); a,b=p[2],p[3]; t=np.linspace(0,1,n+1)[1:,None]; e=b-a; o=np.array([e[1],-e[0]])*(1 if (e[1]*p[2][0]-e[0]*p[2][1])>0 else -1); foot=a+e*(1.12*t)+o*.10*np.sin(np.pi*t*.9); f=max(w*.34,.0085)
            wide=k==2 and kind=='bee' and sp.get('basket')
            if wide: t=np.array([0,.50,.64,.77,.89,1])[1:,None]; foot=a+e*(1.12*t)+o*.10*np.sin(np.pi*t*.9)
            q=[X((sd*(x+a_),y+b_)) for a_,b_ in np.concatenate([p[:3],foot])]; W=W[:2]+[[f*(.62 if i else .8)*(1-.05*i),f*(1.12-.08*i)*(1.25 if sp.get('pads') and i>=n-3 and i<n-1 else 1)] for i in range(n)]
            if wide: W[2]=[w*.62,w*.70]; W[1]=[w*.52,w*1.42]
            out.append(dict(p=q,w=(np.array(W)*U).tolist(),c=c[:2]+[c[2]]*n,claw=max(w*.85,.022)*U,spur=max(w*1.1,.02)*U,leaf=(k==2 and kind=='leaf')))
        if sp.get('feel'):
            f,L2,w2,c2,sp_=sp['feel']; y=sp.get('fy',.93); x0=hw(y)*.5 if f!='hop' else hw(y)*.4; n=dict(club=8,fan=5,thread=14,horn=20,saw=11,elbow=4,band=5,bee=12,wasp=12,stub=2,hopper=16,long=30,knob=14,curl=18,plume=18)[f]; t=np.linspace(0,1,n+1)
            if f=='horn': a=np.pi/2-.55-t*2.75; dx,dy=np.cos(a),np.sin(a)
            elif f=='elbow' or f=='band': a=np.pi/2-sp_-np.array([.35,-.1,.18,.3,.3])[:n+1] if n==4 else np.pi/2-sp_-np.array([.3,.3,-.1,.15,.3,.3]); dx,dy=np.cos(a),np.sin(a)
            elif f in ('bee','wasp'): a=np.pi/2-np.where(t<.36,.2,.62+.5*t)-sp_*.6*t; dx,dy=np.cos(a),np.sin(a)
            else: a=np.pi/2-sp_*(.55+.75*t); dx,dy=np.cos(a),np.sin(a)
            if f=='curl': a=np.pi/2-sp_+.9*t-1.6*np.maximum(t-.5,0); dx,dy=np.cos(a),np.sin(a)
            st=np.full(n,1/n); 
            px=np.concatenate([[0],np.cumsum(dx[:n]*st)])*L2; py=np.concatenate([[0],np.cumsum(dy[:n]*st)])*L2
            if sd<0: a_=.06; px,py=px*np.cos(a_)-py*np.sin(a_)*.5,py+px*a_
            W=[]
            for i in range(n):
                g=1-.45*t[i]
                if f=='club': g=1 if i<n-3 else 2.1
                if f=='knob': g=1 if i<n-3 else 2.4
                if f=='fan': g=.9 if i<n-1 else 2.6
                if f=='saw': W.append([w2*.55*(1-.3*t[i]),w2*1.15*(1-.3*t[i])]); continue
                if f in ('bee','wasp','band','elbow'): g=1 if f!='band' or i%2 else .8
                W.append([w2*g*.92,w2*g])
            cc=rgb(c2); C=[cc]*n
            if f=='band': C=[tuple(min(255,int(v*(1.9 if i%2 else 1))) for v in cc) for i in range(n)]
            out.append(dict(p=[X((sd*(x0+a),y+b)) for a,b in zip(px,py)],w=(np.array(W)*U).tolist(),c=C,plume=(L2*.17*U,sd) if f=='plume' else None))
    return out
