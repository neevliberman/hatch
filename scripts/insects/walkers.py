"""Flat pictures of the walkers and hoppers (ants, grasshoppers, the katydid, the ladybird), taken from Exo's 3D bodies with shots.cjs, which gives
these in one piece. Each stays as long as the picture it replaces, or as wide with --wide, for one whose wings were too long.
python3 walkers.py <repo> <folder of shots> [--wide line] line..."""
import sys, json, cv2, numpy as np
from PIL import Image
from small import small

repo, src, *rest = sys.argv[1:]
wide = {rest[i + 1] for i, a in enumerate(rest) if a == '--wide'}
lines = [a for a in rest if a != '--wide']
DRAWN, PJ = f'{repo}/public/journal/drawn/', f'{repo}/src/journal/art/pictures.json'
GAP = 4
P = json.load(open(PJ))
table = lambda o: '{\n' + ',\n'.join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in o.items()) + '\n}'


def shot(i, name):
    a = cv2.imread(f'{src}/{i}-{name}-body.png', -1)
    return np.dstack([a[..., 2::-1], a[..., 3]]).astype(np.float32)


for i in lines:
    ink, pen = shot(i, 'ink'), shot(i, 'pen')
    ys, xs = np.nonzero(ink[..., 3] > 8)
    middle = ink.shape[1] / 2
    half = int(max(middle - xs.min(), xs.max() + 1 - middle)) + 2  # as far to the left as to the right
    assert ys.min() > 0 and ys.max() < ink.shape[0] - 1, f'{i} is cut off: take it smaller'
    box = np.s_[ys.min() - 2 : ys.max() + 3, int(middle) - half : int(middle) + half]
    ink, pen = ink[box], pen[box]
    dark = pen[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)
    lines_ = np.clip((241 - dark) / (241 - 67), 0, 1) * pen[..., 3]

    x, y, w, h = P['cuts'][i][1][4:]
    px_w, px_h = P['cuts'][i][1][2:4]
    long, across = ink.shape[:2]
    if i in wide:
        new_w, new_h = w, w * long / across
    else:
        new_w, new_h = h * across / long, h
    W, H = round(px_h / h * new_w), round(px_h / h * new_h)
    fit = lambda v: cv2.resize(v, (W, H), interpolation=cv2.INTER_AREA)
    a = ink[..., 3:] / 255
    small_ink = fit(np.dstack([ink[..., :3] * a, ink[..., 3]]))
    small_ink = np.dstack([small_ink[..., :3] / np.maximum(small_ink[..., 3:] / 255, 1 / 255), small_ink[..., 3]])

    row = H + GAP
    out = np.zeros((2 * row, W + GAP, 4), np.float32)
    out[row:, :, 3] = 255
    out[:H, :W] = small_ink
    out[row : row + H, :W, :3] = fit(lines_)[..., None]
    im = Image.fromarray(out.clip(0, 255).round().astype(np.uint8))
    im.save(f'{DRAWN}{i}.webp', quality=82, method=6, alpha_quality=80)
    m = im.convert('RGBa')
    w2, h2 = round(m.width / 2), round(row / 2)
    low = Image.new('RGBa', (w2, 2 * h2))
    for j in (0, 1):
        low.paste(m.crop((0, j * row, m.width, (j + 1) * row)).resize((w2, h2), Image.LANCZOS), (0, j * h2))
    low.convert('RGBA').save(f'{DRAWN}half/{i}.webp', quality=84, method=6, alpha_quality=60)
    P['cuts'][i] = [row, [0, 0, W, H, *(round(v, 4) for v in (-new_w / 2, y + (h - new_h) / 2, new_w, new_h))]]
    print(i, P['cuts'][i])
open(PJ, 'w').write('{"rows":%d,"small":%s,"cuts":%s}\n' % (P['rows'], json.dumps(P['small'], separators=(',', ':')), table(P['cuts'])))
small(repo, lines)
