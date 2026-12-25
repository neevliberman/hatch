"""python map_cut.py big.png: cuts the finer drawing (map_eng.py big 1.3 8192) into the 4 x 4 sheets Atlas.near() asks for, view/map<column><row>.webp. Empty sheets are left out: list them in Atlas.blank."""
import cv2, os, sys
from PIL import Image
a = cv2.imread(sys.argv[1])[..., ::-1]; n = a.shape[0] // 4; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'view')
for i in range(4):
    for j in range(4):
        t = a[j * n:(j + 1) * n, i * n:(i + 1) * n]
        if (t > 40).mean() < .0005: print('empty', i, j); continue
        Image.fromarray(t.copy()).save(f'{out}/map{i}{j}.webp', quality=72, method=5)
