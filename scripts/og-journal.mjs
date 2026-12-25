// The home page's share card (public/og-journal.jpg, 1200x630): what a link to Hatch looks like in iMessage, Slack, LinkedIn etc.
// The real page, a July meadow in Chicago, with the title where the season line is.
// Usage: npm run build && node scripts/og-journal.mjs   (re-run when the look of the meadow changes)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH ?? 'playwright');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
  const body = await readFile(join('dist', path)).catch(() => null);
  if (!body) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`http://localhost:${server.address().port}/?at=41.88,-87.65&date=2026-07-10`);
await page.waitForFunction(() => document.querySelectorAll('.tag.on').length > 6, null, { timeout: 60000 });
await page.addStyleTag({
  content: `#dock > *, #sun, header, #say { display: none !important }
    #dock { height: 118px; padding: 0 }
    #title-card { position: fixed; left: 44px; right: 44px; bottom: 12px; display: flex; align-items: baseline; gap: 28px; color: #29262c; font: 400 38px 'Instrument Serif', serif }
    #title-card b { font-size: 92px; font-weight: 400; line-height: 1 }`,
});
await page.evaluate(() => document.body.append(Object.assign(document.createElement('div'), { id: 'title-card', innerHTML: '<b>Hatch</b>Which insects are out near you, today' })));
await page.waitForTimeout(2500);
await page.screenshot({ path: 'public/og-journal.jpg', quality: 88 });
await browser.close();
server.close();
console.log('wrote public/og-journal.jpg');
