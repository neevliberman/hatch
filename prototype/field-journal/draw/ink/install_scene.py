"""Puts the winter scene (scene.js) into the app's beds/ folder."""
import sys
from PIL import Image
J=sys.argv[1]+'/'; s=Image.open('/tmp/ink/sc/scene.png').convert('RGBA'); s.save(J+'section.webp',quality=70,method=6,alpha_quality=80)
Image.open('/tmp/ink/sc/snow.png').convert('RGBa').resize((2394,1170),Image.LANCZOS).convert('RGBA').save(J+'section-snow.webp',quality=66,method=6,alpha_quality=80)
