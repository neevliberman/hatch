// Copy a new set of drawings into Hatch: node scripts/take-drawings.mjs <the field-journal prototype's folder>
// drawn/ and young/ are engravings made from museum specimens and from photos of living insects, by the scripts in draw/ of the field-journal
// prototype. One WebP each: ink above, its pencil twin below as gray on black; the body at the left, its right wing beside it.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const from = process.argv[2];
if (!from) throw new Error('usage: node scripts/take-drawings.mjs <folder with drawn/, young/ and the scenery>');
const to = 'public/journal/drawn';
const read = (f) => JSON.parse(readFileSync(join(from, f), 'utf8'));
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const folder of ['drawn', 'young'])
  for (const f of readdirSync(join(from, folder))) if (f.endsWith('.webp')) cpSync(join(from, folder, f), join(to, f));
// The scenery, as it is: the map's pen and crowns and the five landscapes (view), the meadow's plants, what insects rest on close up (rests), the winter scene and everyone
// asleep in it (beds), the family tree's branches (kin), and the plant of the search page (plan).
for (const folder of ['view', 'plants', 'rests', 'beds', 'kin', 'plan']) {
  mkdirSync(join('public/journal', folder), { recursive: true });
  for (const f of readdirSync(join('public/journal', folder))) if (f.endsWith('.webp')) rmSync(join('public/journal', folder, f)); // folders in it are not the bench's
  for (const f of readdirSync(join(from, folder))) if (f.endsWith('.webp')) cpSync(join(from, folder, f), join('public/journal', folder, f));
}
// The large ones a little coarser than they come, which the eye cannot tell. And for a phone, the middle of each landscape, all it can show
// (1500 pixels: `stripFor`, rules/landscape.ts), and the map at half the size, for screens that would only shrink it (map/sheets.ts).
const SQUEEZE = `
import glob, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
def go(job):
    p, to, q, how = job; m = Image.open(p); m = m.convert('RGBA' if m.mode == 'RGBA' else 'RGB')
    if how == 'mid': x = (m.width - 1500) // 2; m = m.crop((x, 0, x + 1500, m.height))
    if how == 'half': m = m.resize((m.width // 2, m.height // 2), Image.LANCZOS)
    m.save(to, quality=q, method=6, alpha_quality=60)
if __name__ == '__main__':
    d = sys.argv[1]; views = [os.path.join(d, 'view', f + '.webp') for f in ('bare', 'spring', 'summer', 'autumn', 'winter')]
    jobs = [(p, p[:-5] + '-mid.webp', 80, 'mid') for p in views] + [(d + '/view/map.webp', d + '/view/map-half.webp', 80, 'half')]
    jobs += [(p, p, 55, '') for p in glob.glob(d + '/view/map[0-9][0-9].webp')] + [(d + f, d + f, 60, '') for f in ('/beds/beds.webp', '/beds/section.webp')]
    with ProcessPoolExecutor(3) as e: list(e.map(go, jobs))
`;
writeFileSync(join(tmpdir(), 'squeeze.py'), SQUEEZE);
execFileSync('python3', [join(tmpdir(), 'squeeze.py'), 'public/journal']);
for (const [folder, name] of [['beds', 'meadow/beds'], ['kin', 'kin/kin'], ['plan', 'search/silphium']]) {
  mkdirSync(join('src/journal', name, '..'), { recursive: true });
  writeFileSync(`src/journal/${name}.json`, `${JSON.stringify(read(`${folder}/${folder}.json`))}\n`);
}
// where an insect sits on each plant: its highest solid part, or a third of the way down a grass; and where its foot is. 0-1, from the top left
const CROWNS = `
import glob, json, os, sys
import numpy as np
from PIL import Image
TRUNKS = ('snag', 'birch', 'hackberry', 'pine', 'boxelder', 'locust')
out = {}
for p in sorted(glob.glob(sys.argv[1] + '/plants/*.webp')):
    m = Image.open(p).convert('RGBA'); w = 84; h = round(w * m.height / m.width)
    on = np.asarray(m.resize((w, h), Image.BOX))[..., 3] > 130; n = on.sum(1); name = os.path.basename(p)[:-5]
    top = next(y for y in range(h) if n[y] >= 4); foot = max(y for y in range(h) if n[y]) + 1
    if name[:-1] in ('grass', 'bigbluestem', 'copper', 'bluestem', 'straw', 'shoots', 'tuft', 'drytuft', 'twigs'): top = round(top + 0.24 * (foot - top))
    best = mid = 0; first = None
    for y in range(top, min(h, top + 5)):  # the widest piece in each of the first rows
        runs = np.flatnonzero(np.diff(np.concatenate([[0], on[y].astype(int), [0]]))).reshape(-1, 2)
        runs = [r for r in runs.tolist() if first is None or abs((r[0] + r[1]) / 2 - first) < w * 0.14]  # and the same piece all the way
        if runs: a, b = max(runs, key=lambda r: r[1] - r[0]); first = (a + b) / 2 if first is None else first; best += b - a; mid += (b - a) * (a + b) / 2
    # on a trunk its name stands over the broken top; bare ground is sat in the middle of
    if name[:-1] in TRUNKS: top = round(top + 0.12 * h)
    if name[:-1] == 'log': top += 3
    if name[:-1] == 'earth': top = round((top + foot) / 2) - 1
    x = mid / best if best else w / 2; x = w / 2 if name[:-1] in (*TRUNKS, 'log', 'earth') else x; side = on[top + (foot - top) // 5: top + (foot - top) * 3 // 5]  # and how far it spreads under that, to one side
    out[name] = [round(x / w, 3), round((top + 2) / h, 3), round(foot / h, 3), round(max(abs(np.nonzero(side)[1] - x)) / w, 2)]
print(json.dumps(out, separators=(',', ':')))
`;
writeFileSync(join(tmpdir(), 'crowns.py'), CROWNS);
writeFileSync('src/journal/art/crowns.json', execFileSync('python3', [join(tmpdir(), 'crowns.py'), 'public/journal']));
// the meadow shows a dozen at once, each as wide as a thumb: half the size will do there
const HALF = `
import sys, os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
def half(p):
    m = Image.open(p).convert('RGBA').convert('RGBa'); w, h = m.width, m.height // 2
    w2, h2 = max(1, round(w / 2)), max(1, round(h / 2)); o = Image.new('RGBa', (w2, h2 * 2))
    for k in (0, 1): o.paste(m.crop((0, k * h, w, k * h + h)).resize((w2, h2), Image.LANCZOS), (0, k * h2))
    o.convert('RGBA').save(os.path.join(sys.argv[1], 'half', os.path.basename(p)), quality=84, method=6, alpha_quality=60)
if __name__ == '__main__':
    os.makedirs(os.path.join(sys.argv[1], 'half'))
    with ProcessPoolExecutor() as e: list(e.map(half, [os.path.join(sys.argv[1], f) for f in os.listdir(sys.argv[1]) if f.endswith('.webp') and f != 'small.webp']))
`;
writeFileSync(join(tmpdir(), 'half.py'), HALF);
execFileSync('python3', [join(tmpdir(), 'half.py'), to]);
// the sheet of small ones is mostly soft edges: half the size with those a little coarser
const small = join(to, 'small.webp');
execFileSync('python3', ['-c', 'import sys;from PIL import Image;p=sys.argv[1];Image.open(p).convert("RGBA").save(p,quality=75,method=6,alpha_quality=60)', small]);

const { rows, of } = read('drawn/draw.json');
const young = read('young/young.json');
// where each part is in its picture (x, y, width, height), and where it goes in the meadow
const cuts = {};
for (const [i, [height, parts]] of Object.entries(of)) cuts[i] = [height, ...parts];
for (const [id, [height, box]] of Object.entries(young)) cuts[id] = [height, [0, 0, 0, height, ...box]]; // width 0: all of it
const line = (o) => `{\n${Object.entries(o).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n')}\n}`;
writeFileSync('src/journal/art/pictures.json', `{"rows":${rows},"small":${JSON.stringify(Object.fromEntries(Object.entries(of).map(([i, v]) => [i, v[2]])))},"cuts":${line(cuts)}}\n`);
writeFileSync(join(to, 'credits.json'), `${line({ ...read('drawn/credits.json'), ...read('young/credits.json') }).replaceAll('"http://', '"https://')}\n`);
console.log(Object.keys(of).length, 'insects,', Object.keys(young).length, 'young and winter pictures');
