// Pictures of each insect flying (one wingbeat, seen a little from above) and sitting, taken from its 3D body: node scripts/prairie/insects.mjs <Exo folder> [id ...]
// Writes public/prairie/insects.webp, a half-size copy, and src/prairie/insects.json.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';
import { CAST } from '../../src/prairie/cast.ts';

const [root, ...only] = process.argv.slice(2);
const TYPES = { '.webp': 'image/webp', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((q, s) => {
  const f = join(root, normalize(q.url.split(/[?#]/)[0]));
  if (q.url === '/page') return s.setHeader('content-type', 'text/html'), s.end('<canvas id=c style="width:640px;height:640px"></canvas>');
  if (!existsSync(f)) return s.writeHead(404), s.end();
  s.setHeader('content-type', TYPES[extname(f)] ?? '');
  s.end(readFileSync(f));
}).listen(0);
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const raw = mkdtempSync(join(tmpdir(), 'insects-'));
const page = await browser.newPage({ viewport: { width: 640, height: 640 } });
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://localhost:${server.address().port}/page`);
// where each sits for its picture
const SEAT = { firefly: 'leaf', grasshopper: 'stem', paperwasp: 'leaf', cicadakiller: 'leaf', digger: 'flower', brownbelted: 'flower', impatiens: 'flower' };
for (const { id, exo, group } of CAST) {
  if (!exo || (only.length && !only.includes(id))) continue;
  const shots = await page.evaluate(async ([slug, on, hops]) => {
    const { mount } = await import('/exo.js');
    const canvas = document.getElementById('c');
    window.x ??= mount({ canvas, over: true, embedded: true, manual: true });
    const x = window.x;
    const species = `species/${slug}/`;
    await x.load(species);
    if (!(await x.enter({ species, seen: true, near: [], screen: { x: 320, y: 320, length: 300, reach: 400 } }) !== false)) throw new Error('not in');
    const out = {};
    const g = Object.assign(document.createElement('canvas'), { width: 160, height: 160 }).getContext('2d', { willReadFrequently: true });
    // how much of the canvas it fills, and where its middle is
    const extent = () => {
      x.draw(); g.clearRect(0, 0, 160, 160); g.drawImage(canvas, 0, 0, 160, 160);
      const d = g.getImageData(0, 0, 160, 160).data; let [l, t, r, b] = [160, 160, -1, -1];
      for (let i = 0; i < 25600; i++) if (d[i * 4 + 3] > 20) { l = Math.min(l, i % 160); r = Math.max(r, i % 160); t = Math.min(t, i / 160 | 0); b = Math.max(b, i / 160 | 0); }
      return r < 0 ? null : { x: (l + r) * 2, y: (t + b) * 2, size: Math.max(r - l, b - t) * 4, cut: l < 1 || t < 1 || r > 158 || b > 158 };
    };
    let screen = { x: 320, y: 320, length: 300, reach: 400 };
    const frame = (share, hold = () => {}) => { for (let k = 0; k < 9; k++) { const e = extent(); if (!e) { x.place(screen = { x: 320, y: 320, length: 60, reach: 400 }); hold(); x.step(1 / 1000); continue; } const f = e.cut ? 0.6 : Math.min(3, share / e.size); screen = { ...screen, x: 320 + (screen.x - e.x) * f, y: 320 + (screen.y - e.y) * f, length: screen.length * f }; x.place(screen); hold(); x.step(1 / 1000); } };
    const shoot = (name) => {
      x.draw();
      const [a, b, c] = [[0, 0, 0], [1, 0, 0], [0, 0, 1]].map((p) => x.spot(p));
      out[name] = [canvas.toDataURL('image/png'), a, Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1]))];
    };
    x.S.done.turn = true;
    const still = () => { x.S.pos = [0, 0, 0]; x.S.vel = [0, 0, 0]; if (x.flight) Object.assign(x.flight, { turn: 0, lean: 0, tilt: 0, bob: 0, bobv: 0 }); x.face([0.93, 0.16, 0.34], [-0.22, 0.8, 0.56]); };
    for (let k = 0; k < 480; k++) { x.step(1 / 60); still(); }
    if (!hops) frame(280, still);
    if (!hops) for (let f = 0; f < 8; f++) {
      for (let k = 0; k < 14; k++) { still(); x.S.beat = x.S.beatTo = 1; x.S.next = 99; x.S.ph = (f / 8) * 2 * Math.PI - (13 - k) * 0.05; x.step(1 / 100); }
      still(); x.S.ph = (f / 8) * 2 * Math.PI; x.step(1 / 1000); shoot(`fly${f}`);
    }
    x.S.q = [0, 0, 0, 1];
    await x.perch({ on, dir: 0, wide: 3 });
    for (let k = 0; k < 900; k++) x.step(1 / 60);
    frame(540);
    shoot('sit0');
    for (let k = 0; k < 150; k++) x.step(1 / 60);
    shoot('sit1');
    await x.perch(null);
    return out;
  }, [exo, SEAT[id] ?? (group === 'butterfly' ? 'flower' : 'leaf'), group === 'hopper']);
  for (const [name, [png, [cx, cy], mm]] of Object.entries(shots)) {
    writeFileSync(join(raw, `${id}-${name}.png`), Buffer.from(png.split(',')[1], 'base64'));
    writeFileSync(join(raw, `${id}-${name}.json`), JSON.stringify([cx, cy, mm]));
  }
  console.log(id, Object.keys(shots).length);
}
await browser.close();
server.close();
console.log(raw);
if (!only.length) execFileSync('python3', ['scripts/prairie/packinsects.py', raw, 'public/prairie', 'src/prairie/insects.json'], { stdio: 'inherit' });
