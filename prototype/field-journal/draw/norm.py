"""photo -> upright picture (rgb), outlines and midline, cached as npz. tall = body pixels"""
import cv2,sys,glob,os,numpy as np
from cut import insect
def norm(n,p,rot,box=None):
    f=glob.glob(f'raw/{n}_{p}*.jpg')[0]; o=f'npz/{n}.npz'; key=f'{f}{rot}{box}'
    if os.path.exists(o):
        z=np.load(o)
        if str(z['key'])==key: return z
    im=cv2.imread(f); im=np.ascontiguousarray(np.rot90(im,rot//90)); H,W=im.shape[:2]
    if box: im=im[int(box[1]*H):int(box[3]*H),int(box[0]*W):int(box[2]*W)].copy()
    r=insect(im); c=r['im'][:,:,::-1]; ax=r['at']; ys,xs=np.nonzero(r['core']); ya,xa=np.nonzero(r['mask'])
    k=1000/max(np.ptp(ys),np.ptp(xs)); h=int(max(ax[0]-xa.min(),xa.max()-ax[0])*k)+60; w=2*h; hh=int(np.ptp(ya)*k)+160
    A=cv2.getRotationMatrix2D(ax,r['turn'],k); A[0,2]+=h-ax[0]; A[1,2]+=80-(ya.min()-ax[1])*k-ax[1]
    w_=lambda x,b=cv2.BORDER_REPLICATE: cv2.warpAffine(x,A,(w,hh),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=b)
    np.savez(o,key=key,c=w_(c),soft=w_(r['soft'].astype(np.float32),0),core=w_(r['core'].astype(np.float32),0),scale=k,match=r['match']); return np.load(o)
if __name__=='__main__':
    os.makedirs('npz',exist_ok=True); L=[l.split() for l in open('picks.txt')]; a,b=map(int,sys.argv[1:3])
    for l in L[a:b]:
        try: z=norm(l[0],l[1],int(l[2]),[float(q) for q in l[3].split(',')] if len(l)>3 else None); print(l[0],z['c'].shape,round(float(z['scale']),2),round(float(z['match']),2),flush=True)
        except Exception as e: print(l[0],'FAIL',repr(e)[:80],flush=True)
