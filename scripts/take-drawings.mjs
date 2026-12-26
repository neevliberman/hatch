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
// where an insect sits on each plant. The flowers among them are drawn anew afterwards, scripts/plants/grow.mjs, and so is the winter scene, winter.mjs, scripts/plants/ground.py
writeFileSync('src/journal/art/crowns.json', execFileSync('python3', ['scripts/plants/crowns.py', 'public/journal']));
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
