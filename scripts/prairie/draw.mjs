// Draws the prairie's plants, roots and soil and packs them: CHROME=... node scripts/prairie/draw.mjs [plants] [ground] [young]
// Needs the dev server (PORT, 5173 if not given). Writes public/prairie/{green,bloom,dry,ground}.webp, a half-size copy of each for phones, and src/prairie/pictures.json.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { PLANTS } from '../../src/prairie/plants.ts';

const SHARP = 6; // pixels a centimetre in the packed pictures
const parts = process.argv.length > 2 ? process.argv.slice(2) : ['plants', 'ground', 'young'];
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 5173}/scripts/prairie/index.html`);
await page.waitForFunction(() => window.ready);
const raw = mkdtempSync(join(tmpdir(), 'prairie-'));
const save = async (name, how) => writeFileSync(join(raw, `${name}.png`), Buffer.from((await page.evaluate(...how)).split(',')[1], 'base64'));
if (parts.includes('plants'))
  for (const [kind, { tall, many }] of Object.entries(PLANTS))
    for (const state of ['green', 'bloom', 'dry'])
      for (let v = 0; v < many; v++) await save(`${state}-${kind}-${v}`, [([k, n, s, q]) => window.plant(k, n, s, q), [kind, v, state, (tall / 95) * SHARP * 2]]);
const heads = {};
for (const [kind, { many }] of Object.entries(PLANTS)) for (let v = 0; v < many; v++) heads[`${kind}-${v}`] = await page.evaluate(([k, n]) => window.heads(k, n), [kind, v]);
if (parts.includes('ground')) {
  for (let v = 0; v < 3; v++) await save(`ground-straw-${v}`, [([n, q]) => window.plant('straw', n, 'dry', q), [v, 0.42 * SHARP * 2]]);
  for (const k of ['fine0', 'fine1', 'tap0', 'tap1', 'side0', 'side1']) await save(`ground-${k}-0`, [([n, q]) => window.roots(n, q), [k, SHARP * 2]]);
  for (let k = 0; k < 4; k++) await save(`soil${k}`, [([n, q]) => window.soil(n, q), [k, 16]]);
}
if (parts.includes('young')) for (const kind of await page.evaluate(() => window.kindsOfYoung)) await save(`young-${kind.replace('-', '_')}-0`, [([k, q]) => window.young(k, q), [kind, 3.4]]);
await browser.close();
mkdirSync('public/prairie', { recursive: true });
execFileSync('python3', ['scripts/prairie/pack.py', raw, 'public/prairie', 'src/prairie/pictures.json'], { stdio: 'inherit' });
const table = JSON.parse(readFileSync('src/prairie/pictures.json', 'utf8'));
writeFileSync('src/prairie/pictures.json', JSON.stringify({ ...table, heads }));
