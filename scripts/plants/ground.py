# Light and shade for the bark behind an open insect: python3 scripts/plants/ground.py <the engraved ones> <out>
# The drawings are traced from photos of each tree, dark where the bark is deep. That gives their relief; the light comes from the upper left,
# as it does on the insects. Run it once on the pictures scripts/take-drawings.mjs brings, not on its own work. The pictures repeat, and still do.
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur

# how high it stands, and the colours of its cracks and its face
KINDS = {
    'bark': (9, (92, 76, 62), (238, 229, 212)), 'boxelder': (8, (78, 72, 54), (217, 209, 184)), 'hackberry': (9, (99, 90, 82), (236, 228, 218)),
    'locust': (11, (74, 62, 47), (228, 217, 192)), 'pine': (8, (92, 62, 50), None), 'birch': (4, (84, 72, 64), None),
}
wrap = lambda a, s: blur(a, s, mode='wrap')
slope = lambda h, axis: (np.roll(h, -1, axis) - np.roll(h, 1, axis)) / 2

def relief(path, out, high, crack, face):
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    ink = rgb @ np.array([0.3, 0.59, 0.11], np.float32)
    form = wrap(ink, 7)  # past the engraved lines, which are not bark
    low, top = np.percentile(form, [3, 90])
    form = np.clip((form - low) / (top - low), 0, 1)
    form = form * form * (3 - 2 * form)
    h = high * (0.75 * wrap(form, 2.5) + 0.35 * wrap(form, 9)) + 1.1 * wrap(ink, 2.2)
    # towards the light, upper left
    gx, gy = slope(h, 1), slope(h, 0)
    lit = (0.42 * gx + 0.62 * gy + 0.66) / np.sqrt(gx ** 2 + gy ** 2 + 1) / 0.66
    # what a higher part up there keeps from it
    shade = np.zeros_like(h)
    for k in range(1, 26, 2):
        dx, dy = int(round(k * 0.56)), int(round(k * 0.83))
        shade = np.maximum(shade, np.roll(h, (dy, dx), (0, 1)) - h - 0.16 * k)
    shade = wrap(np.clip(shade / 1.6, 0, 1), 1.6)
    hollow = np.clip((wrap(h, 16) - h) / high * 1.7, 0, 1)
    colour = rgb if face is None else 0.25 * rgb + 0.75 * (np.array(crack) / 255 + (np.array(face) - np.array(crack)) / 255 * np.clip(0.12 + 0.88 * (form), 0, 1)[..., None])
    line = np.clip(ink / wrap(ink, 6), 0.3, 1.25)[..., None] ** (0.95 if face else 0.35)  # the engraving over it, crisp
    light = np.clip(1 + 0.62 * (lit - 1), 0.5, 1.22) * (1 - 0.36 * shade) * (1 - 0.34 * hollow)
    dark = np.array(crack, np.float32) / 255
    a = np.where(light[..., None] < 1, dark * 0.62 + (colour - dark * 0.62) * np.clip(light, 0, 1)[..., None], colour + (1 - colour) * (light[..., None] - 1) * 1.5)
    a = a * line
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(out, quality=84, method=6)

for kind, look in KINDS.items():
    relief(f'{sys.argv[1]}/ground-{kind}.webp', f'{sys.argv[2]}/ground-{kind}.webp', *look)
