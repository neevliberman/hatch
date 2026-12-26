// Draw the winter scene's trunks, logs, stems and snow with depth: node scripts/plants/winter.mjs
// Needs the dev server (PORT, 5173 if not given). Writes section, section-snow, beds and beds-pen in public/journal/beds/. The ground, the pond and the ice come
// from the engraved scene that scripts/take-drawings.mjs brings, so run that first: a second run over its own work would find nothing to replace.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const BEDS = 'public/journal/beds';
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 5173}/scripts/plants/winter.html`);
await page.waitForFunction(() => window.grow);
const raw = mkdtempSync(join(tmpdir(), 'winter-'));
for (const what of ['wood', 'snow']) writeFileSync(join(raw, `${what}.png`), Buffer.from((await page.evaluate((k) => window.grow(k), what)).split(',')[1], 'base64'));
await browser.close();
const old = process.env.OLD ?? BEDS; // the engraved scene
for (const name of ['section.webp', 'section-snow.webp', 'beds.webp', 'beds-pen.webp']) copyFileSync(join(old, name), join(raw, name));
execFileSync('python3', ['scripts/plants/winter.py', raw, raw, BEDS], { stdio: 'inherit' });
