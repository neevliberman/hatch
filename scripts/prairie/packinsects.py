"""Trim and pack the insects' pictures: packinsects.py <folder> <out folder> <json>. The json keeps, for each picture, its place in the sheet,
where the middle of the body is in it, and how many pixels a millimetre of the insect is."""
import glob, json, os, sys
from PIL import Image

raw, out, table = sys.argv[1:4]
LARGEST = 190  # pixels, the longer side of the largest picture of each insect
by = {}
for p in sorted(glob.glob(raw + '/*.png')):
    im = Image.open(p).convert('RGBA')
    box = im.getchannel('A').point(lambda a: 255 if a > 10 else 0).getbbox()
    if not box:
        sys.exit('empty: ' + p)
    if box[0] == 0 or box[1] == 0 or box[2] == im.width or box[3] == im.height:
        print('touches the edge:', os.path.basename(p))
    name, pose = os.path.basename(p)[:-4].split('-')
    by.setdefault((name, pose[:3]), []).append((pose, im, box, json.load(open(p[:-4] + '.json'))))
ims = []
for (name, _), shots in by.items():
    k = LARGEST / max(max(b[2] - b[0], b[3] - b[1]) for _, _, b, _ in shots)
    for pose, im, b, (cx, cy, mm) in shots:
        small = im.crop(b).resize((max(1, round((b[2] - b[0]) * k)), max(1, round((b[3] - b[1]) * k))), Image.LANCZOS)
        ims.append((f'{name}-{pose}', small, [round((cx - b[0]) * k, 1), round((cy - b[1]) * k, 1), round(mm * k, 3)]))
ims.sort(key=lambda t: -t[1].height)
W = 2048
x = y = row = 0
at = {}
for name, im, more in ims:
    if x + im.width + 4 > W:
        x, y, row = 0, y + row + 4, 0
    at[name] = [x, y, im.width, im.height, *more]
    x += im.width + 4
    row = max(row, im.height)
full = Image.new('RGBA', (W, (y + row + 7) // 8 * 8))
for name, im, _ in ims:
    full.paste(im, tuple(at[name][:2]))
full.save(f'{out}/insects.webp', quality=86, method=4, alpha_quality=88)
json.dump({'size': list(full.size), 'at': at}, open(table, 'w'), separators=(',', ':'))
print(full.size, os.path.getsize(f'{out}/insects.webp') // 1024, 'KB')
