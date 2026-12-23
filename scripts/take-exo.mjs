// Copy a new version of Exo, the 3D creature, into Hatch: node scripts/take-exo.mjs <folder with exo.js and species/>
// Its code goes where Vite can bundle it, its data where the page can fetch it, one species at a time. Nothing is edited on the
// way, so the next version is the same command again.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const from = process.argv[2];
if (!from) throw new Error('usage: node scripts/take-exo.mjs <exo folder>');
// its own check first: every species compared with living ones, and not redrawn since
execFileSync('python3', ['check_evidence.py'], { cwd: from, stdio: 'inherit' });
const code = 'src/journal/creature/exo';
const data = 'public/journal/exo';
mkdirSync(code, { recursive: true });
for (const f of ['exo.js', 'creature.js', 'shaders.js', 'jointed.js']) cpSync(join(from, f), join(code, f));
cpSync(join(from, 'species/index.json'), join(code, 'index.json'));
rmSync(data, { recursive: true, force: true });
mkdirSync(join(data, 'species'), { recursive: true });
cpSync(join(from, 'families.json'), join(data, 'families.json'));
const sizes = readFileSync('src/journal/creature/sizes.ts', 'utf8');
for (const { folder, name, atlas } of JSON.parse(readFileSync(join(code, 'index.json'), 'utf8'))) {
  if (!/^species\/[a-z0-9-]+\/$/.test(folder)) throw new Error(`odd folder name: ${folder}`);
  // left behind: the thumbnails of Exo's own drawer, its photo days (Hatch hands over the meadow's), and notes for its makers
  cpSync(join(from, folder), join(data, folder), { recursive: true, filter: (f) => !/(thumb\.webp|near\.json|tones\.json)$/.test(f) });
  if (!sizes.includes(` ${atlas}: `)) console.warn(`${name} (${atlas}) needs its number in src/journal/creature/sizes.ts, or it stays a drawing`);
  console.log(name, statSync(join(data, folder, 'geo.json')).size >> 10, 'KB of lines');
}
