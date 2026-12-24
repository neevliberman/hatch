# Puts everything drawn into the app: bash install.sh
J=/home/user/hatch/prototype/field-journal; cd /tmp/ink; PY=/tmp/art/bin/python
for f in out/*.webp; do cp $f $J/young/; done; cp outb/*.webp $J/beds/
(cd /tmp/young && $PY $J/draw/young/atlas.py /tmp/ink/outb /tmp/sec $J/beds)
$PY install_scene.py $J/beds
cd $J && rm -rf packs && $PY draw/bundle.py packs
