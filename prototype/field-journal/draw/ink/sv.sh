cd /tmp/ink; export NODE_PATH=$(npm root -g); node scene.js sc /home/user/hatch/prototype/field-journal/beds/beds.json; /tmp/art/bin/python -c "
from PIL import Image
a=Image.open('/tmp/ink/sc/scene.png');b=Image.open('/tmp/ink/sc/snow.png')
W=Image.new('RGB',a.size,(251,246,234));W.paste(a,(0,0),a);W.paste(b,(0,0),b);W.thumbnail((2000,2000));W.save('/tmp/sc.jpg',quality=90)"
