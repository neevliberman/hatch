"""Stand the rendered wood on the ground of the winter scene: winter.py <folder of wood.png and snow.png> <folder of the old pictures> <folder for the new>

What the old picture has above the ground is wiped, the ground itself and the pond stay, and the leaf litter is drawn up a little
round the feet of the trunks and logs. The snow is made
whiter, with blue in its shade; the old ice stays. Run by winter.mjs."""
import json
import sys

import numpy as np
from PIL import Image

wood, old, new = sys.argv[1:4]
X0, Y0, X1, Y1 = json.load(open('src/journal/meadow/beds.json'))['box']
INK = np.array([43, 36, 32], np.float32)


def load(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)
    a = np.dstack([a[..., :3], a[..., 3:] / 255])
    a[..., :3] *= a[..., 3:]
    return a


def over(under, a):
    return a + under * (1 - a[..., 3:])


land = load(old + '/section.webp')
H, W = land.shape[:2]
U = W / (X1 - X0)
x = X0 + (np.arange(W) + .5) / U
y = Y1 - (np.arange(H)[:, None] + .5) / U
ground = .05 * np.sin(x * 1.1 + .4) + .02 * np.sin(x * 3.1 + 1)

# ragged litter: the tips of leaves, no two alike
r = np.random.RandomState(4)
tips = np.zeros(W, np.float32)
for c in np.arange(X0, 3.2, .045):
    c, w, h = c + r.uniform(-.02, .02), r.uniform(.05, .13), r.uniform(.0, .042)
    lean = r.uniform(-.5, .5)
    t = np.clip(1 - np.abs((x - c) / w - lean * np.sign(x - c) * .4), 0, 1)
    tips = np.maximum(tips, h * np.sin(t * np.pi / 2) ** 1.2)
foot = np.clip(np.minimum((x + 4.75) / .5, (1.32 - x) / .2), 0, 1)  # higher where wood stands on it
top = ground - .005 + tips * (.35 + .65 * foot) + .012 * foot
shore = np.clip((3.02 - x) * U, 0, 1)

lift = int(.3 * U)  # what lies under the old trunks' feet is theirs, so the litter comes from a little deeper
litter = np.roll(land, -lift, 0)
soil = np.clip((top - y) * U + .5, 0, 1) * np.clip((y - (ground - .21)) / .05, 0, 1) * shore
litter = litter * soil[..., None]
edge = np.exp(-((top - y) * U / 1.3) ** 2) * shore * .8
litter[..., :3] = litter[..., :3] * (1 - edge[..., None]) + INK * edge[..., None]
litter[..., 3] = np.maximum(litter[..., 3], edge)

land = land * (1 - np.clip((y - ground + .02) * U + .5, 0, 1) * shore)[..., None]
stand = load(wood + '/wood.png')
stand = stand * np.clip((y - ground + .12) * U, 0, 1)[..., None]
dim = np.clip(1 - (y - top) / .10, 0, 1) * (y > top) * .35  # the shade where wood meets litter
stand[..., :3] *= 1 - (dim * (foot > .5))[..., None]
out = over(over(land, stand), litter)


def save(a, name, size, quality):
    rgb = a[..., :3] / np.maximum(a[..., 3:], 1 / 255)
    im = Image.fromarray(np.dstack([rgb, a[..., 3] * 255]).clip(0, 255).round().astype(np.uint8))
    if size != im.size:
        im = im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')
    im.save(f'{new}/{name}.webp', quality=quality, method=6, alpha_quality=80)


save(out, 'section', (W, H), 60)

fallen = load(wood + '/snow.png')
alpha = fallen[..., 3:]
tone = (fallen[..., :3] / np.maximum(alpha, 1 / 255)) @ np.array([.3, .59, .11], np.float32)
shade = np.clip((238 - tone) / 200, 0, 1)[..., None] ** .85
fallen[..., :3] = (np.array([254, 254, 253], np.float32) - shade * np.array([176, 150, 112], np.float32)) * alpha
cap = Image.open(old + '/section-snow.webp').convert('RGBA')
small, ice = cap.size, np.asarray(cap.resize((W, H), Image.LANCZOS)).astype(np.float32)
ice = np.dstack([ice[..., :3], ice[..., 3:] / 255])
ice[..., :3] *= ice[..., 3:]
save(over(ice * (x > 3.03)[None, :, None], fallen), 'section-snow', small, 66)

# two that came with a piece of twig cut square: the Tent Moth's eggs sit round the branch itself, the Viceroy's twig ends as a broken one does
of = json.load(open('src/journal/meadow/beds.json'))['of']
for name, per in (('beds', 1), ('beds-pen', 2)):
    sheet = Image.open(f'{old}/{name}.webp')
    a = np.asarray(sheet).astype(np.float32)
    for who in ('118', '36'):
        _, left, top_, w, h = (int(v) if isinstance(v, (int, float)) else v for v in of[who][:5])
        s = np.s_[top_ // per:(top_ + h) // per, left // per:(left + w) // per]
        yy, xx = np.mgrid[0:a[s].shape[0], 0:a[s].shape[1]] * float(per) + per / 2
        if who == '118':
            keep = np.clip(58 - np.hypot((xx - 106) * .98, (yy - 45) * 1.35) + .5, 0, 1)
        else:
            keep = np.clip((h - 3 - 13 * np.clip(np.abs(xx - 76) / 9, 0, 1.3) ** 1.4 - 2.5 * np.sin(xx * 1.9) - yy) / per + .5, 0, 1)
            keep *= np.clip((yy - 3 - 7 * np.clip(np.abs(xx - 5) / 6, 0, 1.3) ** 2) / per + .5, 0, 1)
        if a.shape[2] == 4:
            a[s][..., 3] *= keep
        else:
            a[s] *= keep[..., None]
    Image.fromarray(a.clip(0, 255).round().astype(np.uint8)).save(f'{new}/{name}.webp', quality=60 if per == 1 else 66, method=6, alpha_quality=60)
