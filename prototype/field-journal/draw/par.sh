# par.sh out names...: draw in three processes, one sheet
o=$1; shift; i=0; for n in "$@"; do eval "g$((i%3))=\"\${g$((i%3))} $n\""; i=$((i+1)); done
for k in 0 1 2; do eval "l=\$g$k"; [ -n "$l" ] && /tmp/art/bin/python build.py $o.$k.jpg $l & done; wait
/tmp/art/bin/python -c "
import cv2,numpy as np,glob;cv2.imwrite('$o.jpg',np.vstack([cv2.imread(f) for f in sorted(glob.glob('$o.?.jpg'))]))"
