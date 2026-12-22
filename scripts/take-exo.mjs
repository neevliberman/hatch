// Copy a new version of Exo, the 3D creature, into Hatch: node scripts/take-exo.mjs <folder with exo.js and species/>
// Its code goes where Vite can bundle it, its data where the page can fetch it, one species at a time. Nothing is edited on the
// way, so the next version is the same command again.
import { cpSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const from = process.argv[2];
if (!from) throw new Error('usage: node scripts/take-exo.mjs <exo folder>');
const code = 'src/journal/creature/exo';
const data = 'public/journal/exo';
mkdirSync(code, { recursive: true });
for (const f of ['exo.js', 'creature.js', 'shaders.js']) cpSync(join(from, f), join(code, f));
cpSync(join(from, 'species/index.json'), join(code, 'index.json'));
rmSync(data, { recursive: true, force: true });
mkdirSync(join(data, 'species'), { recursive: true });
cpSync(join(from, 'families.json'), join(data, 'families.json'));
for (const { folder, name } of JSON.parse(readFileSync(join(code, 'index.json'), 'utf8'))) {
  if (!/^species\/[a-z0-9-]+\/$/.test(folder)) throw new Error(`odd folder name: ${folder}`);
  // the thumbnails belong to Exo's own drawer, which Hatch does not show
  cpSync(join(from, folder), join(data, folder), { recursive: true, filter: (f) => !f.endsWith('thumb.webp') });
  console.log(name, statSync(join(data, folder, 'geo.json')).size >> 10, 'KB of lines');
}
