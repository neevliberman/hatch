import cv2, numpy as np
INK=(30,26,29)
def seg(img,al,a,b,wa,wb,col,line=1.5,round_=1.,form=None):
    """one joint: a dark edge, the colour, a thin light and hatching on the shaded side (drawn at twice the size or more). form: thigh, shin or foot, for its outline"""
    a=np.array(a,float); b=np.array(b,float); L=np.hypot(*(b-a)); t=(b-a)/(L+1e-6); n=np.array([-t[1],t[0]]); col=np.array(col,float); fine=form in('thigh','shin')
    if n@np.array([.5,.55])<0: n=-n                                    # n points into the shade
    k=np.linspace(0,1,24 if fine else 14)[:,None]; w=wa+(wb-wa)*k
    if form=='thigh': w=w*(.62+.55*np.sin(np.pi*np.clip(k*.92+.04,0,1))**.8)
    elif form=='shin': w=w*(.62+.46*k**.8+.10*np.sin(np.pi*k))
    elif form=='foot': w=w*1.
    else: w=w*(1+.16*np.sin(np.pi*k)*round_)
    mid=a+(b-a)*k; P=lambda f0,f1,z=1.: np.round(np.concatenate([mid+n*w*f0*z,(mid+n*w*f1*z)[::-1]])*16).astype(np.int32)
    e=line; o=np.concatenate([mid-n*(w+e*.7),(mid+n*(w+e*1.25))[::-1]]); sh=dict(lineType=cv2.LINE_AA,shift=4); p=np.round(o*16).astype(np.int32); cv2.fillPoly(img,[p],INK,**sh); cv2.fillPoly(al,[p],255,**sh); pt=lambda q: tuple(np.round(np.asarray(q)*16).astype(int).tolist())
    for q,ww in ((a,w[0,0]),(b,w[-1,0])):
        r=int((ww+e)*16); cv2.circle(img,pt(q),r,INK,-1,cv2.LINE_AA,4); cv2.circle(al,pt(q),r,255,-1,cv2.LINE_AA,4)
        if fine: cv2.circle(img,pt(q-n*ww*.12),int(ww*.80*16),tuple((col*.70).tolist()),-1,cv2.LINE_AA,4)     # the joint shows between them
    cv2.fillPoly(img,[P(-1,1)],tuple(col.tolist()),**sh)
    if fine:
        cv2.fillPoly(img,[P(.34,1)],tuple((col*.72+np.array(INK)*.08).tolist()),**sh); z=np.sin(np.pi*np.clip(k*1.15-.06,0,1))**.7; c0=mid-n*w*.46; q=np.concatenate([c0-n*w*.13*z,(c0+n*w*.13*z)[::-1]]); cv2.fillPoly(img,[np.round(q*16).astype(np.int32)],tuple((col+(255-col)*.36).tolist()),**sh)
        for y in (0,-1): c1=mid[y]; cv2.line(img,pt(c1-n*w[y]),pt(c1+n*w[y]),INK,max(1,int(e*.9)),cv2.LINE_AA,4)
    else: cv2.fillPoly(img,[P(.15,1)],tuple((col*.62+np.array(INK)*.1).tolist()),**sh); cv2.fillPoly(img,[P(-.72,-.38)],tuple((col+(255-col)*.33).tolist()),**sh)
    if max(wa,wb)>5:
        for q in np.arange(.05,.96,(7.5 if fine else 9)/L):
            i=mid[0]+(b-a)*q; ww=float(np.interp(q,k[:,0],w[:,0])); p0=i+n*ww; reach=-.05 if not fine else .18+.16*np.sin(q*41); p1=i+n*ww*reach+t*ww*.35; cv2.line(img,pt(p0),pt(p1),INK,1,cv2.LINE_AA,4)
    if form=='shin' and wa>2.2:                                         # short spines along the shin
        for j,q in enumerate(np.arange(.22,.93,.115)):
            i=mid[0]+(b-a)*q; ww=float(np.interp(q,k[:,0],w[:,0])); s_=1 if j%2 else -1; p0=i+n*ww*s_*.9; p1=p0+t*ww*.75+n*s_*ww*.55
            for X,v in ((img,INK),(al,255)): cv2.line(X,pt(p0),pt(p1),v,max(1,int(e*.55)),cv2.LINE_AA,4)
def limbs(shape,items,Q=2):
    """items: list of dict(p=[joints], w=[half widths], c=colour or list, claws). In drawing pixels. Gives rgba float."""
    H,W=shape; img=np.zeros((H*Q,W*Q,3),np.uint8); img[:]=INK; al=np.zeros((H*Q,W*Q),np.uint8)
    for it in items:
        p,w=np.array(it['p'],float)*Q,np.array(it['w'],float)*Q; c=it['c']; n=len(p)-1
        for i in range(n)[::-1]:
            col=c[i] if isinstance(c[0],(list,tuple)) else c; seg(img,al,p[i],p[i+1],w[i][0] if w.ndim>1 else w[i],w[i][1] if w.ndim>1 else w[i+1],col,1.3*Q,form=('thigh','shin','foot')[min(i,2)] if it.get('claw') else None)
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
        if it.get('spur'):                                                    # two spines where the shin ends
            t=p[2]-p[1]; t/=np.hypot(*t)+1e-6; m=np.array([-t[1],t[0]]); L=it['spur']*Q
            for s in (-1,1):
                a=p[2]+m*s*w[1][1]*.7; q=np.array([a,a+t*L*.9+m*s*L*.38])
                for X,v in ((img,INK),(al,255)): cv2.polylines(X,[np.round(q*16).astype(np.int32)],False,v,int(1.3*Q),cv2.LINE_AA,4)
        if it.get('claw'):
            t=p[-1]-p[-2]; t/=np.hypot(*t)+1e-6; m=np.array([-t[1],t[0]]); L=it['claw']*Q
            for s in (-1,1):
                q=np.array([p[-1],p[-1]+t*L*.5+m*s*L*.32,p[-1]+t*L*.95+m*s*L*.42]); 
                for X,v in ((img,INK),(al,255)): cv2.polylines(X,[np.round(q*16).astype(np.int32)],False,v,int(1.2*Q),cv2.LINE_AA,4)
    r=np.dstack([img,al]); return cv2.resize(r,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)
def over(top,bot):
    a=top[...,3:]/255; b=bot[...,3:]/255; o=a+b*(1-a); return np.dstack([(top[...,:3]*a+bot[...,:3]*b*(1-a))/np.maximum(o,1e-4),o*255])
