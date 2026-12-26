// Draw the winter scene's trunks, logs, stems and snow with depth: node scripts/plants/winter.mjs <the field-journal prototype's folder>
// Needs the dev server (PORT, 5173 if not given). Writes section, section-snow, beds and beds-pen in public/journal/beds/. The ground, the pond, the ice and
// the sleepers come from the engraved scene in the prototype. Run it after scripts/take-drawings.mjs, which brings that scene back.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const from = process.argv[2];
if (!from) throw new Error('usage: node scripts/plants/winter.mjs <folder with beds/>');
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 5173}/scripts/plants/winter.html`);
await page.waitForFunction(() => window.grow);
const raw = mkdtempSync(join(tmpdir(), 'winter-'));
for (const what of ['wood', 'snow']) writeFileSync(join(raw, `${what}.png`), Buffer.from((await page.evaluate((k) => window.grow(k), what)).split(',')[1], 'base64'));
await browser.close();
execFileSync('python3', ['scripts/plants/winter.py', raw, join(from, 'beds'), 'public/journal/beds'], { stdio: 'inherit' });
