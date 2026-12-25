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
// The scenery, as it is: the map's pen and crowns and the five landscapes (view), the meadow's plants, the winter scene and everyone
// asleep in it (beds), the family tree's branches (kin), and the plant of the search page (plan).
for (const folder of ['view', 'plants', 'beds', 'kin', 'plan']) {
  rmSync(join('public/journal', folder), { recursive: true, force: true });
  mkdirSync(join('public/journal', folder));
  for (const f of readdirSync(join(from, folder))) if (f.endsWith('.webp')) cpSync(join(from, folder, f), join('public/journal', folder, f));
}
for (const [folder, name] of [['beds', 'meadow/beds'], ['kin', 'kin/kin'], ['plan', 'search/plan']]) {
  mkdirSync(join('src/journal', name, '..'), { recursive: true });
  writeFileSync(`src/journal/${name}.json`, `${JSON.stringify(read(`${folder}/${folder}.json`))}\n`);
}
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
