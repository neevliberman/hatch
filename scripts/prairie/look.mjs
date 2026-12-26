// A quick sheet of some drawings, to look at: node scripts/prairie/look.mjs <out folder> kind:state ...
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
page.on('console', (m) => m.type() === 'error' && console.error(m.text()));
await page.goto(`http://localhost:${process.env.PORT ?? 5173}/scripts/prairie/index.html`);
await page.waitForFunction(() => window.ready);
const [out, ...what] = process.argv.slice(2);
for (const w of what) {
  const [kind, state] = w.split(':');
  const t = Date.now();
  const png = await page.evaluate(([k, s]) => (k === 'soil' ? window.soil(Number(s), 10) : k === 'young' ? window.young(s, 4) : k === 'roots' ? window.roots(s, 10) : window.plant(k, 0, s, 6)), [kind, state]);
  writeFileSync(`${out}/${kind}-${state}.png`, Buffer.from(png.split(',')[1], 'base64'));
  console.log(w, Date.now() - t);
}
await browser.close();
