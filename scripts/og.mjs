// Share card (public/og.png, 1200x630): what a link to Hatch looks like in iMessage, Slack, LinkedIn etc.
// A real screenshot of the map in mid-June, on the page's paper beside the logo and the title.
// Usage: npm run build:single && node scripts/og.mjs   (re-run when the look of the map changes)
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH ?? 'playwright');

const app = pathToFileURL(resolve(process.env.DIST ?? 'dist-single/index.html')).href;
// Fonts go in as data URLs: a page made with setContent may not load file:// fonts.
const font = (f) => `data:font/woff2;base64,${readFileSync(resolve('src', f)).toString('base64')}`;
const logo = readFileSync('public/icons/hatch.svg', 'utf8');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

// 1. The map alone, all years pooled, 10 June (the wave mid-way north), with the page's panels hidden.
const mapPage = await browser.newPage({ viewport: { width: 620, height: 520 }, deviceScaleFactor: 2 });
await mapPage.goto(`${app}?date=06-10&noauto`);
await mapPage.addStyleTag({ content: '#top, #bottom, #drawer { display: none !important; }' });
await mapPage.waitForTimeout(3000);
const shot = (await mapPage.screenshot()).toString('base64');

// 2. The card.
const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await card.setContent(`<!doctype html><html><head><style>
@font-face { font-family: 'Instrument Serif'; src: url('${font('journal/fonts/InstrumentSerif.woff2')}'); }
@font-face { font-family: Caveat; font-weight: 600; src: url('${font('fonts/caveat-latin-600-normal.woff2')}'); }
* { box-sizing: border-box; }
body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; color: #29262c; font-family: 'Instrument Serif'; background: #fbf6ea; }
.text { position: absolute; left: 104px; top: 70px; width: 480px; }
.logo { width: 132px; height: 132px; margin: 0 0 14px -14px; transform: rotate(-6deg); }
h1 { font: 400 132px/0.95 'Instrument Serif'; margin: 0; }
.note { font: 600 41px/1.05 Caveat; color: #4d484f; margin: 10px 0 22px; }
p { font-size: 32px; line-height: 1.2; margin: 0; }
.url { position: absolute; left: 104px; bottom: 34px; font-size: 26px; color: #4d484f; }
.photo { position: absolute; right: 56px; top: 50px; width: 540px; }
.photo img { display: block; width: 540px; height: 453px; object-fit: cover; border-radius: 26px 22px 28px 24px; }
.photo figcaption { font: 600 30px/1 Caveat; color: #4d484f; margin: 12px 4px 0; }
</style></head><body>
<div class="text">
  <div class="logo">${logo.replace('<svg ', '<svg width="100%" height="100%" ').replace(/<rect class="tile"[^>]*>/, '')}</div>
  <h1>Hatch</h1>
  <div class="note">when do insects come out?</div>
  <p>Watch luna moths and fireflies roll north with the warmth across the Midwest. A heat forecast, checked against real sightings.</p>
</div>
<div class="url">neevliberman.github.io/hatch</div>
<figure class="photo" style="margin:0">
  <img src="data:image/png;base64,${shot}" alt=""><figcaption>Where luna moths were on June 10, 2015 to now</figcaption></figure>
</body></html>`);
await card.evaluate(() => document.fonts.ready);
await card.waitForTimeout(300);
await card.screenshot({ path: 'public/og.png' });
await browser.close();
console.log('wrote public/og.png');
