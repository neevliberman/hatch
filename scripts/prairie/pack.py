"""Halve, trim and pack pictures: pack.py <folder of <sheet>-<name>-<n>.png> <out folder> <json>. The json keeps, for each picture, where it is
in its sheet and how far its foot (the middle of the lower edge, or the upper one for roots) is from its left edge, in pixels."""
import glob, json, os, sys
from PIL import Image

raw, out, table = sys.argv[1:4]
known = json.load(open(table)) if os.path.exists(table) else {}
sheets = {}
for p in sorted(glob.glob(raw + '/*-*-*.png')):
    sheet, name, n = os.path.basename(p)[:-4].split('-')
    im = Image.open(p).convert('RGBA')
    im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    top = 0 if name[:-1] in ('fine', 'tap', 'side') else box[1]
    low = box[3] if top == 0 else im.height
    sheets.setdefault(sheet, []).append((f'{name}-{n}', im.crop((box[0], top, box[2], low)), im.width / 2 - box[0]))
if 'young' in sheets:  # and those that are drawn already, for the site: the picture is the upper half, its relief the lower
    for name, src in {'monarch_pupa': '0-pupa', 'swallowtail_pupa': '6-pupabrown', 'viceroy_pupa': '36-pupa', 'cicada': '173', 'katydid': '240'}.items():
        im = Image.open(f'public/journal/drawn/{src}.webp').convert('RGBA')
        im = im.crop((0, 0, im.width * 6 // 10 if name == 'cicada' else im.width, im.height // 2))
        im.thumbnail((170, 170), Image.LANCZOS)
        sheets['young'] = [t for t in sheets['young'] if t[0] != name + '-0'] + [(name + '-0', im, im.width / 2)]
WIDTH = 4096
for sheet, ims in sheets.items():
    WIDTH = 2048 if sheet == 'young' else 4096
    ims.sort(key=lambda t: -t[1].height)
    x = y = row = 0
    at = {}
    for name, im, foot in ims:
        if x + im.width + 4 > WIDTH:
            x, y, row = 0, y + row + 4, 0
        at[name] = [x, y, im.width, im.height, round(foot, 1)]
        x += im.width + 4
        row = max(row, im.height)
    full = Image.new('RGBA', (WIDTH, (y + row + 7) // 8 * 8))
    for name, im, _ in ims:
        full.paste(im, tuple(at[name][:2]))
    full.save(f'{out}/{sheet}.webp', quality=80, method=4, alpha_quality=80)
    full.resize((full.width // 2, full.height // 2), Image.LANCZOS).save(f'{out}/{sheet}-half.webp', quality=78, method=4, alpha_quality=75)
    known[sheet] = {'size': list(full.size), 'at': at}
    print(sheet, full.size, os.path.getsize(f'{out}/{sheet}.webp') // 1024, 'KB', os.path.getsize(f'{out}/{sheet}-half.webp') // 1024, 'KB')
soil = sorted(glob.glob(raw + '/soil*.png'))
if soil:
    ims = [Image.open(p).convert('RGBA') for p in soil]
    w, h = ims[0].size
    full = Image.new('RGBA', (w * len(ims), h))
    for k, im in enumerate(ims):
        full.paste(im, (k * w, 0))
    full = full.resize((3840, round(3840 * h / full.width)), Image.LANCZOS)
    full.save(f'{out}/soil.webp', quality=80, method=4)
    full.resize((full.width // 2, full.height // 2), Image.LANCZOS).save(f'{out}/soil-half.webp', quality=78, method=4)
    print('soil', full.size, os.path.getsize(f'{out}/soil.webp') // 1024, 'KB')
json.dump(known, open(table, 'w'), separators=(',', ':'))
