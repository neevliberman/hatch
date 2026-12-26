// Draw the meadow's plants from the same flowers that are seen close up: node scripts/plants/grow.mjs [kind ...]
// Needs the dev server (PORT, 5173 if not given). Writes public/journal/plants/<kind><0-2>.webp
// and where insects sit on them (src/journal/art/crowns.json). Run it after scripts/take-drawings.mjs, which brings the drawn ones back.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 5173}/scripts/plants/index.html`);
await page.waitForFunction(() => window.kinds);
const kinds = process.argv.length > 2 ? process.argv.slice(2) : await page.evaluate(() => window.kinds);
const out = process.env.OUT ?? 'public/journal/plants';
const raw = mkdtempSync(join(tmpdir(), 'plants-'));
const SEATS = 'scripts/plants/seats.json'; // how far across each its highest flower is, where the insect sits (crowns.py)
const seats = JSON.parse(readFileSync(SEATS, 'utf8'));
for (const kind of kinds)
  for (let v = 0; v < 3; v++) {
    const { png, x } = await page.evaluate(([k, n]) => window.grow(k, n), [kind, v]);
    writeFileSync(join(raw, `${kind}${v}.png`), Buffer.from(png.split(',')[1], 'base64'));
    if (x) seats[kind + v] = Number(x.toFixed(3));
  }
writeFileSync(SEATS, `${JSON.stringify(seats, null, 1)}\n`);
await browser.close();
const SHRINK = `
import glob, os, sys
from PIL import Image
for p in glob.glob(sys.argv[1] + '/*.png'):
    Image.open(p).convert('RGBA').resize((560, 706), Image.LANCZOS).save(os.path.join(sys.argv[2], os.path.basename(p)[:-4] + '.webp'), quality=82, method=6, alpha_quality=80)
`;
execFileSync('python3', ['-c', SHRINK, raw, out], { stdio: 'inherit' });
if (!process.env.OUT) writeFileSync('src/journal/art/crowns.json', execFileSync('python3', ['scripts/plants/crowns.py', 'public/journal']));
