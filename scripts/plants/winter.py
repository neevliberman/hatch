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

# Their own bits of twig, cut square, go where the scene has a branch or a stem for them: what is left of each is the sleeper, and what holds it.
STEMS = {'6': (48, 188), '13': (84, 186), '31': (50, 183), '45': (84, 194), '65': (84, 184), '88': (84, 189), '109': (55, 185)}  # rows its stem is behind
sheets = json.load(open('src/journal/meadow/beds.json'))['of']


def kept(who, x, y, w, h, stem):
    """1 where the picture stays, in pixels of the sheet"""
    if who in STEMS:
        a, b = STEMS[who]
        return 1 - (x > stem * w - 9) * ((y < a + 1.6 * (x - stem * w)) | (y > b))
    if who == '118':  # the Tent Moth's eggs sit round the branch itself
        return np.clip(58 - np.hypot((x - 106) * .98, (y - 45) * 1.35) + .5, 0, 1)
    if who == '39':  # the mantis's case, without the leaves it was photographed with
        return np.clip((1.02 - (np.abs((x - 88) / 90) ** 2.2 + np.abs((y - 121) / 97) ** 2.2) ** (1 / 2.2)) * 60, 0, 1)
    if who == '36':  # broken off below, and from under the branch above
        low = h - 3 - 13 * np.clip(np.abs(x - 76) / 9, 0, 1.3) ** 1.4 - 2.5 * np.sin(x * 1.9)
        return np.clip(low - y, 0, 1) * np.clip(y - 12 - 7 * np.clip(np.abs(x - 7) / 6, 0, 1.3) ** 2, 0, 1)
    return np.clip(204 - 2 * np.sin(x * 1.7) - y, 0, 1) * np.clip(y - 20 - 4 * np.sin(x * .9), 0, 1)  # 201, the Cecropia's cocoon


for name, per in (('beds', 1), ('beds-pen', 2)):
    a = np.asarray(Image.open(f'{old}/{name}.webp')).astype(np.float32)
    for who in (*STEMS, '118', '39', '36', '201'):
        _, left, high, w, h, *_ = sheets[who]
        s = np.s_[high // per:(high + h) // per, left // per:(left + w) // per]
        yy, xx = np.mgrid[0:a[s].shape[0], 0:a[s].shape[1]] * float(per) + per / 2
        keep = kept(who, xx, yy, w, h, sheets[who][10] if len(sheets[who]) > 10 else .5)
        if a.shape[2] == 4:
            a[s][..., 3] *= keep
        else:
            a[s] *= keep[..., None]
    Image.fromarray(a.clip(0, 255).round().astype(np.uint8)).save(f'{new}/{name}.webp', quality=60 if per == 1 else 66, method=6, alpha_quality=60)
