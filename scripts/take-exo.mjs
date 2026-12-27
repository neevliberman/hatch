// Copy a new version of Exo, the 3D creature, into Hatch: node scripts/take-exo.mjs <folder with exo.js and species/>
// Its code goes where Vite can bundle it, its data where the page can fetch it, one species at a time. No drawing is edited on the
// way, so the next version is the same command again.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const from = process.argv[2];
if (!from) throw new Error('usage: node scripts/take-exo.mjs <exo folder>');
// its own check first: every species compared with living ones, and not redrawn since
execFileSync('python3', ['check_evidence.py'], { cwd: from, stdio: 'inherit' });
const code = 'src/journal/creature/exo';
const data = 'public/journal/exo';
mkdirSync(code, { recursive: true });
for (const f of ['exo.js', 'creature.js', 'shaders.js', 'flight.js', 'land.js', 'jointed.js', 'beetle.js', 'crawler.js', 'jumper.js', 'walker.js', 'settle.js', 'act.js', 'bodies.js', 'flies.js']) cpSync(join(from, f), join(code, f));
// Only the animals the meadow draws come along: those with a line in the Atlas, and the young of those.
const all = JSON.parse(readFileSync(join(from, 'species/index.json'), 'utf8'));
const drawn = all.filter((a) => a.atlas !== null || (a.stage && all.some((b) => b.latin === a.latin && b.atlas !== null)));
writeFileSync(join(code, 'index.json'), `[\n${drawn.map((a) => JSON.stringify(a)).join(',\n')}\n]\n`);
rmSync(data, { recursive: true, force: true });
mkdirSync(join(data, 'species'), { recursive: true });
cpSync(join(from, 'families.json'), join(data, 'families.json'));
// The page of a photo says where the insect was seen: for one at risk its sheet keeps only how many there were.
const atRisk = new Set(JSON.parse(readFileSync('public/journal/data/rare.json', 'utf8')).species.map((r) => r.latin));
const SIGHTING = /^https:\/\/(www\.)?(inaturalist\.org\/(observations|photos)|gbif\.org\/occurrence)\//;
function withoutPlaces(file) {
  const e = JSON.parse(readFileSync(file, 'utf8'));
  const parts = e.parts.map((p) => (p.links ? { ...p, links: p.links.filter((l) => !SIGHTING.test(l)) } : p));
  writeFileSync(file, `${JSON.stringify({ ...e, living: [], unlinked: new Set(e.living).size, parts }, null, 1)}\n`);
}
const sizes = readFileSync('src/journal/creature/sizes.ts', 'utf8');
for (const { folder, name, latin, atlas } of drawn) {
  if (!/^species\/[a-z0-9-]+\/$/.test(folder)) throw new Error(`odd folder name: ${folder}`);
  // left behind: the thumbnails of Exo's own drawer, its photo days (Hatch hands over the meadow's), and notes for its makers
  cpSync(join(from, folder), join(data, folder), { recursive: true, filter: (f) => !/(thumb\.webp|near\.json|tones\.json)$/.test(f) });
  if (atRisk.has(latin)) withoutPlaces(join(data, folder, 'evidence.json'));
  if (atlas !== null && !sizes.includes(` ${atlas}: `)) console.warn(`${name} (${atlas}) needs its number in src/journal/creature/sizes.ts, or it stays a drawing`);
  console.log(name, statSync(join(data, folder, 'geo.json')).size >> 10, 'KB of lines');
}
