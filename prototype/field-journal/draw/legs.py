import cv2, numpy as np
INK=(30,26,29)
def seg(img,al,a,b,wa,wb,col,line=1.5,round_=1.):
    """one tapering joint: a dark edge, the colour, a light streak and a few hatch strokes on the shaded side (4x drawn)"""
    a=np.array(a,float); b=np.array(b,float); t=(b-a)/(np.hypot(*(b-a))+1e-6); n=np.array([-t[1],t[0]]); 
    if n@np.array([.5,.55])<0: n=-n                                    # n points into the shade
    k=np.linspace(0,1,14)[:,None]; bulge=1+.16*np.sin(np.pi*k)*round_; w=(wa+(wb-wa)*k)*bulge; mid=a+(b-a)*k
    P=lambda f0,f1: np.round(np.concatenate([mid+n*w*f0,(mid+n*w*f1)[::-1]])*16).astype(np.int32)
    e=line; o=np.concatenate([mid-n*(w+e*.7),(mid+n*(w+e*1.25))[::-1]]); sh=dict(lineType=cv2.LINE_AA,shift=4)
    for p in (o,): cv2.fillPoly(img,[np.round(p*16).astype(np.int32)],INK,**sh); cv2.fillPoly(al,[np.round(p*16).astype(np.int32)],255,**sh)
    for q,ww in ((a,wa),(b,wb)):
        c=tuple(np.round(q*16).astype(int).tolist()); r=int((ww+e)*16); cv2.circle(img,c,r,INK,-1,cv2.LINE_AA,4); cv2.circle(al,c,r,255,-1,cv2.LINE_AA,4)
    c=np.array(col,float); cv2.fillPoly(img,[P(-1,1)],tuple(c.tolist()),**sh); cv2.fillPoly(img,[P(.15,1)],tuple((c*.62+np.array(INK)*.1).tolist()),**sh); cv2.fillPoly(img,[P(-.72,-.38)],tuple((c+(255-c)*.33).tolist()),**sh)
    L=np.hypot(*(b-a))
    if max(wa,wb)>5:
        for q in np.arange(.06,.97,9/L):
            i=mid[0]+(b-a)*q; ww=(wa+(wb-wa)*q); p0=i+n*ww*1; p1=i+n*ww*-.05+t*ww*.35; cv2.line(img,tuple(np.round(p0*16).astype(int).tolist()),tuple(np.round(p1*16).astype(int).tolist()),INK,1,cv2.LINE_AA,4)
def limbs(shape,items,Q=2):
    """items: list of dict(p=[joints], w=[half widths], c=colour or list, claws). In drawing pixels. Gives rgba float."""
    H,W=shape; img=np.zeros((H*Q,W*Q,3),np.uint8); img[:]=INK; al=np.zeros((H*Q,W*Q),np.uint8)
    for it in items:
        p,w=np.array(it['p'],float)*Q,np.array(it['w'],float)*Q; c=it['c']; n=len(p)-1
        for i in range(n)[::-1]:
            col=c[i] if isinstance(c[0],(list,tuple)) else c; seg(img,al,p[i],p[i+1],w[i][0] if w.ndim>1 else w[i],w[i][1] if w.ndim>1 else w[i+1],col,1.3*Q)
        if it.get('leaf'):                                                    # the leaf-like flare on a leaf-footed bug's shin
            a,b=p[1],p[2]; t=b-a; n_=np.array([-t[1],t[0]]); R=np.hypot(*t); n_=n_/R
            f=np.array([(.18,0),(.30,.10),(.42,.12),(.50,.09),(.58,.13),(.70,.11),(.80,.04),(.86,0),(.80,-.05),(.66,-.11),(.50,-.12),(.36,-.09),(.24,-.03)]); q=np.round((a+f[:,:1]*t+f[:,1:]*n_*R)*16).astype(np.int32)
            cv2.fillPoly(img,[q],INK,cv2.LINE_AA,4); cv2.fillPoly(al,[q],255,cv2.LINE_AA,4); m=(a+t*.52)*16; q2=np.round(m+(q-m)*.86).astype(np.int32); cc=np.array(c[1] if isinstance(c[0],(list,tuple)) else c,float); cv2.fillPoly(img,[q2],tuple((cc*1.15).clip(0,255).tolist()),cv2.LINE_AA,4)
            for v in np.linspace(.26,.78,9): cv2.line(img,tuple(np.round((a+t*v)*16).astype(int).tolist()),tuple(np.round((a+t*(v+.05)-n_*R*.09)*16).astype(int).tolist()),INK,1,cv2.LINE_AA,4)
        if it.get('plume'):                                                   # a feathered feeler: fine barbs along both sides
            R,sd=it['plume']; R*=Q; cc=tuple(np.array(c[0],float)*.8)
            for i in range(len(p)-1):
                for f in (0,.33,.66):
                    a=p[i]+(p[i+1]-p[i])*f; t=p[i+1]-p[i]; t=t/np.hypot(*t); nn=np.array([-t[1],t[0]]); v=(i+f)/(len(p)-1); r=R*np.sin(np.pi*min(1,.25+.8*v))**.8
                    for s_ in (-1,1):
                        q=a+nn*s_*r*.8+t*r*.6
                        for X_,vv in ((img,cc),(al,255)): cv2.line(X_,tuple(np.round(a*16).astype(int).tolist()),tuple(np.round(q*16).astype(int).tolist()),vv,int(Q*.8)or 1,cv2.LINE_AA,4)
        if it.get('claw'):
            t=p[-1]-p[-2]; t/=np.hypot(*t)+1e-6; m=np.array([-t[1],t[0]]); L=it['claw']*Q
            for s in (-1,1):
                q=np.array([p[-1],p[-1]+t*L*.5+m*s*L*.32,p[-1]+t*L*.95+m*s*L*.42]); 
                for X,v in ((img,INK),(al,255)): cv2.polylines(X,[np.round(q*16).astype(np.int32)],False,v,int(1.2*Q),cv2.LINE_AA,4)
    r=np.dstack([img,al]); return cv2.resize(r,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)
def over(top,bot):
    a=top[...,3:]/255; b=bot[...,3:]/255; o=a+b*(1-a); return np.dstack([(top[...,:3]*a+bot[...,:3]*b*(1-a))/np.maximum(o,1e-4),o*255])
