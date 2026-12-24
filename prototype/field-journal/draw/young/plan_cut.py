"""Cuts the leaves, moth, caterpillars and flowers for the search plan out of their photos (ph/<name>.jpg) into cut/*.npz, for plan.py."""
import sys,cv2,numpy as np; sys.path.insert(0,'/home/user/hatch/prototype/field-journal/draw'); import cut
from scipy import ndimage as nd
k=1024/393
def gc(f,pts,ofs=0,grow=26,s=k):
    im=cv2.imread(f'ph/{f}.jpg'); p=((np.array(pts,float)-(ofs,0))*s).astype(np.int32); m=np.zeros(im.shape[:2],np.uint8); cv2.fillPoly(m,[p],1); K=lambda n: cv2.getStructuringElement(2,(n,n)); a=cv2.erode(m,K(grow)); b=cv2.dilate(m,K(grow)); g=np.where(a>0,1,np.where(b>0,np.where(m>0,3,2),0)).astype(np.uint8); cv2.grabCut(im,g,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); o=((g==1)|(g==3)).astype(np.uint8); o=cv2.morphologyEx(cv2.morphologyEx(o,cv2.MORPH_OPEN,K(9)),cv2.MORPH_CLOSE,K(15)); l,n=nd.label(o); o=(l==1+np.argmax(nd.sum(o,l,range(1,n+1)))).astype(np.float32); o=nd.binary_fill_holes(o).astype(np.float32); return im,cv2.GaussianBlur(o,(0,0),1.2)
def turn(im,m,base,tip,z=1):
    d=np.subtract(tip,base); a=np.degrees(np.arctan2(d[0],-d[1])); h,w=m.shape; L=int(np.hypot(h,w)*1.1); A=cv2.getRotationMatrix2D((float(base[0]),float(base[1])),a,1); A[:,2]+=[L/2-base[0],L*.8-base[1]]; I=cv2.warpAffine(im,A,(L,L),flags=2,borderMode=1); M=cv2.warpAffine(m,A,(L,L)); y,x=np.nonzero(M>.3); s=np.s_[max(0,y.min()-6):y.max()+7,max(0,x.min()-6):x.max()+7]; return I[s],M[s]
def save(n,c,m): np.savez_compressed(f'cut/{n}.npz',c=c,m=(m*255).astype(np.uint8)); return n
def net(f,box,n,big=None):
    im=cv2.imread(f'ph/{f}.jpg'); H,W=im.shape[:2]; a,b,c,d=box; im=im[int(b*H):int(d*H),int(a*W):int(c*W)]; m=cut.matte(im); o=m>.5; l,q=nd.label(o); o=l==1+np.argmax(nd.sum(o,l,range(1,q+1))); m=m*nd.binary_dilation(o,iterations=3); y,x=np.nonzero(m>.3); s=np.s_[max(0,y.min()-6):y.max()+7,max(0,x.min()-6):x.max()+7]; save(n,im[s],m[s])
S=lambda x,y,o=0: ((x-o)*k,y*k)
if __name__=='__main__':
    i,m=gc('p48404',[(148,78),(172,85),(195,120),(200,190),(182,235),(158,232),(125,215),(117,150),(125,100)]); save('la',*turn(i,m,S(157,232),S(147,80)))
    i,m=gc('p67397',[(437,54),(470,75),(495,110),(503,165),(490,222),(470,215),(446,222),(425,250),(385,215),(368,155),(390,90)],295); save('lb',*turn(i,m,S(446,226,295),S(437,56,295)))
    i,m=gc('p48404',[(289,150),(294,190),(265,250),(232,272),(210,256),(200,215),(204,190),(245,162)]); save('lc',*turn(i,m,S(212,256),S(286,152)))
    j=558/600*2000/2000
    net('286805467_0',(.28,.28,.72,.80),'dead'); net('140178085_0',(0,0,1,1),'moth'); net('397480367_0',(.05,.15,.95,.75),'mothside'); net('33400817_0',(0,0,1,1),'mothseed')
    net('201034180_0',(0,.15,1,1),'cat1'); net('201034192_0',(.1,.3,1,.75),'cat2'); net('391025808_0',(0,.1,1,.95),'grub'); net('397961004_0',(0,.25,.85,.8),'pupa'); net('p45361',(0,0,1,1),'fl1'); net('p14625',(.3,.35,1,.8),'fl2')
    r=[]
    for n in 'la lb lc dead moth mothside mothseed cat1 cat2 grub pupa fl1 fl2'.split():
        z=np.load(f'cut/{n}.npz'); c=z['c']; a=z['m'][...,None]/255; q=(c*a+np.array([200,230,240])*(1-a)).astype(np.uint8); s=280/max(q.shape[:2]); q=cv2.resize(q,None,fx=s,fy=s); t=np.full((284,284,3),(200,230,240),np.uint8); t[:q.shape[0],:q.shape[1]]=q; cv2.putText(t,n,(4,276),0,.6,(0,0,255),1); r.append(t)
    r+= [np.zeros_like(r[0])]; cv2.imwrite('g.jpg',np.vstack([np.hstack(r[:7]),np.hstack(r[7:14])]))
