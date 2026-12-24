"""The cicada has no open specimen photo. Its cut-out is made by hand from a living one held from the sides (iNaturalist photo 149762873, Ray Fisher, CC BY)."""
import cv2,numpy as np
im=cv2.imread('raw/Neotibicen_pruinosus_149762873.jpg')[:,:,::-1]; a,b=np.array([392,57.]),np.array([372,870.]); m=(a+b)/2; pad=300; w,h=1100,1300   # head and tail, read off the photo
c=cv2.copyMakeBorder(im,pad,pad,pad,pad,cv2.BORDER_REPLICATE); d=b-a; A=cv2.getRotationMatrix2D((float(m[0]+pad),float(m[1]+pad)),-np.degrees(np.arctan2(d[0],d[1])),1.2); A[0,2]+=w/2-m[0]-pad; A[1,2]+=h/2-m[1]-pad
c=cv2.warpAffine(c,A,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); L=np.hypot(*d)*1.2; core=np.zeros((h,w),np.float32); core[int(h/2-L/2):int(h/2+L/2),w//2-100:w//2+100]=1
np.savez('npz/Neotibicen_pruinosus.npz',key='raw/Neotibicen_pruinosus_149762873.jpg0None',c=c,soft=core,core=core,scale=1.2,match=1)
