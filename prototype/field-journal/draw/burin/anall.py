from animals import *
import glob,os
from multiprocessing import Pool
def f(n):
    if os.path.exists(f'/tmp/an/{n}.png'): return
    try: cv2.setNumThreads(1); a,_,_=animal(n); cv2.imwrite(f'/tmp/an/{n}.png',cv2.cvtColor(np.asarray(a),cv2.COLOR_RGBA2BGRA)); print(n,flush=True)
    except Exception as e: print('ERR',n,repr(e),flush=True)
if __name__=='__main__':
    os.makedirs('/tmp/an',exist_ok=True); N=[os.path.basename(p)[:-4] for p in sorted(glob.glob('/tmp/cut/cut/*.npz'))]
    with Pool(4) as p: p.map(f,N,chunksize=1)
    print('done',len(os.listdir('/tmp/an')))
