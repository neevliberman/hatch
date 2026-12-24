import cv2,sys,glob,os,numpy as np
from cut import insect
for f in sys.argv[1:]:
    im=cv2.imread(f); r=insect(im)
    if r is None: print(f,'none'); continue
    c=r['im']; v=c.copy(); v[~r['mask']]=(v[~r['mask']]*.25+190).astype(np.uint8); 
    cs,_=cv2.findContours(r['core'].astype(np.uint8),0,1); cv2.drawContours(v,cs,-1,(0,0,255),3); cv2.imwrite('c1/'+os.path.basename(f),v); print(os.path.basename(f),c.shape,round(r['match'],2),round(r['turn'],1),round(r['spread'],2))
