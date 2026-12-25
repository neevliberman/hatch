import cv2,numpy as np,sys
from PIL import Image
a=cv2.imread(sys.argv[1])[...,::-1];Image.fromarray(a).save('/home/user/hatch/prototype/field-journal/view/'+sys.argv[2],quality=int(sys.argv[3]) if len(sys.argv)>3 else 80,method=5)
