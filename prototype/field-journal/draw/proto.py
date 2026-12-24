import cv2,sys,numpy as np
from cut import insect; import engrave as E, legs as L
def prep(f,rot=0,side=None,tall=820,pad=(420,260),fixx=None):
    im=cv2.imread(f); im=np.rot90(im,rot//90).copy() if rot else im; r=insect(im); c=r['im'].astype(np.float32)[:,:,::-1]; m=r['core'].astype(np.float32); ax=r['at']
    ys,xs=np.nonzero(r['core']); 
    k=tall/ (ys.max()-ys.min()); W=int(2*max(ax[0]-xs.min(),xs.max()-ax[0])*k/2)*2+2*pad[0]; H=tall+2*pad[1]
    A=cv2.getRotationMatrix2D(ax,r['turn'],k); A[0,2]+=W/2-ax[0]; A[1,2]+=pad[1]+(ax[1]-ys.min())*k-ax[1]
    C=cv2.warpAffine(c,A,(W,H),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE); M=cv2.warpAffine(m,A,(W,H),flags=cv2.INTER_LINEAR)
    if side: 
        h=W//2; 
        if side=='L': C[:,h:]=C[:,:h][:,::-1]; M[:,h:]=M[:,:h][:,::-1]
        else: C[:,:h]=C[:,h:][:,::-1]; M[:,:h]=M[:,h:][:,::-1]
    return C,cv2.GaussianBlur(M,(0,0),1.6)
if __name__=='__main__':
    out=[]
    for f,rot,side in (('Harmonia_axyridis_79e00377',0,'L'),('Tetraopes_tetrophthalmus_582ca3ca',0,'L'),('Halyomorpha_halys_d0e3d843',0,'L')):
        C,M=prep(f'raw/{f}.jpg',rot,side); ink,pen=E.draw(C,M)
        def on(x,bg=(246,241,228)): a=x[...,3:]/255; return x[...,:3]*a+np.array(bg)*(1-a)
        r=np.hstack([np.where(1,C,C),on(ink),on(pen)]); r=cv2.resize(r.clip(0,255).astype(np.uint8),None,fx=.62,fy=.62,interpolation=cv2.INTER_AREA); cv2.imwrite('p_'+f[:4]+'.jpg',r[:,:,::-1])
