"""Whole wings for dragonflies whose specimens are torn. The vein plan and outline are the Chalk-fronted Corporal's (same family, Libellulidae), lifted from its own specimen;
the wing spot, the base and any pattern are the species' own. A pattern is filled cell by cell, the way it sits in a living wing."""
import cv2,numpy as np, engrave as E, legs as L
from scipy import ndimage as nd
_t={}
def template():
    if not _t:
        import build as B; from specs import S
        n='Ladona_julia'; (w,p),tip=B.clearwing(n,dict(S[n],close=.03,glass='#dfe3e6')); _t.update(w=w,p=p,tip=tip,u=B.draw(n)['cy'])      # hinge: row u is y=0
    return _t
HY=.33
def wings(sp,shape,cx,row,u,tip,rgb):
    """sp['borrow']: hinge (y in body units), vein, spot, base (colour, reach), marks: (colour, [(which, x, y, rx, ry, turn)...]) in shares of the wing's reach from the hinge"""
    t=template(); q=sp['borrow']; s=tip/t['tip']; H,W=shape; T0u=280.; w,p=t['w'],t['p']; h0,w0=w.shape[:2]; y0t=t['u']-HY*T0u; A=np.array([[s,0,cx-s*w0/2],[0,s,row(q.get('hinge',HY))-s*y0t]],np.float32)
    f=lambda a: cv2.warpAffine(np.dstack([a[...,:3]*(a[...,3:]/255),a[...,3]]).astype(np.float32),A,(W,H),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC); w,p=[(lambda z: np.dstack([z[...,:3]/np.maximum(z[...,3:]/255,1e-3),z[...,3]]).clip(0,255))(f(a)) for a in(w,p)]
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=(xx-cx)/tip; Y=(row(q.get('hinge',HY))-yy)/tip; a=w[...,3]/255; mem=nd.binary_fill_holes(a>.1); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)); fill=cv2.GaussianBlur(cv2.morphologyEx(a,cv2.MORPH_OPEN,k),(0,0),2)
    glass=.24; excess=np.clip(fill-glass-.06,0,1); base=E.ss(.36,.26,X); a2=np.where(base>0,a*(1-base)+base*np.clip(a-cv2.GaussianBlur(cv2.morphologyEx(a,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))),(0,0),1.2)+glass*.8*mem,0,1),a); vein=np.clip((a2-glass)/(1-glass),0,1); col=np.array(rgb(q.get('vein','#3a2c24')),np.float32); C=w[...,:3]*(1-vein[...,None]*.8)+col*(vein[...,None]*.8); lay=np.dstack([C,a2*255]); pen=p.copy(); pen[...,3]*=np.where(a>.02,a2/np.maximum(a,.02),1)
    out=X>.70; stig=(fill>.45)&out; stig=nd.binary_dilation(stig,iterations=2)&mem
    lab,n=nd.label((vein<.20)&mem); idx=np.arange(1,n+1); cen=np.array(nd.center_of_mass(np.ones_like(X),lab,idx)); cxs=(cen[:,1]-cx)/tip; cys=(row(q.get('hinge',HY))-cen[:,0])/tip
    def under(lay,m,c,al): m=m[...,None]; k=np.dstack([np.broadcast_to(np.array(rgb(c),np.float32),C.shape),m[...,0]*al*255]); return L.over(k,lay)
    if 'base' in q:
        for c,r,al in ([q['base']] if isinstance(q['base'][0],str) else q['base']): d=np.hypot(X,(Y+.03)*1.1); lay=under(lay,E.ss(r,r*.35,d)*mem,c,al)
    if 'tips' in q: c,x0,al=q['tips']; lay=under(lay,E.ss(x0,x0+.05,X+.12*Y)*mem,c,al); pen[...,3]=np.maximum(pen[...,3],E.ss(x0,x0+.05,X+.12*Y)*mem*al*130)
    R=np.random.RandomState(7); jit=R.normal(0,.012,(n,2))
    for c,al,blobs in q.get('marks',[]):
        m=np.zeros_like(X); cx_,cy_=np.append(0,cxs+jit[:,0])[lab],np.append(0,cys+jit[:,1])[lab]; own=(lab>0); px,py=np.where(own,.5*cx_+.5*X,X),np.where(own,.5*cy_+.5*Y,Y)
        for x,y,rx,ry,tn in blobs: co,si=np.cos(np.radians(tn)),np.sin(np.radians(tn)); dx,dy=px-x,py-y; d=np.sqrt(((dx*co+dy*si)/rx)**2+((-dx*si+dy*co)/ry)**2); e=q.get('fade',.06); m=np.maximum(m,E.ss(1+e,1-e,d))
        m=cv2.GaussianBlur((m*mem).astype(np.float32),(0,0),1.2); lay=under(lay,m,c,al); lay=L.over(np.dstack([np.broadcast_to(np.array(rgb(c),np.float32)*.45,C.shape),m*vein*.8*255]),lay); pen[...,3]=np.maximum(pen[...,3],m*al*(95+75*vein))
    if 'spot' in q: m=cv2.GaussianBlur(stig.astype(np.float32),(0,0),.8); lay=under(lay,m*(.55+.45*(1-vein)),q['spot'],.80)
    half=(np.arange(W)>=W/2)[None]; g=lambda z: np.dstack([z[...,:3],z[...,3]*half]); return g(lay),g(pen)
