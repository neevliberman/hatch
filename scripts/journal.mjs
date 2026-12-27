// The home page, the pencil-and-ink journal, in a real browser: fingers, links, the Back button, a lost connection, accessibility.
// Usage: node scripts/journal.mjs [outDir] [only this engine, or `spare`: see "who runs what"]      builds dist/ if it is not there
// Env: PLAYWRIGHT_PATH, CHROMIUM, ENGINES (default "chromium,webkit"), ONLY (one check by name)
// What needs no browser (dates, spacing, who is out, links) is tested by `npm run unit` instead.
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
const require = createRequire(import.meta.url);
const pw = require(process.env.PLAYWRIGHT_PATH ?? 'playwright');
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const out = process.argv[2] ?? 'screenshots/journal';
mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const AT_RISK = [
  { name: 'Practice Bee', latin: 'Bombus fictus', months: [7, 8, 9], areas: [[-89.4, 43.1, 0], [-93.4, 41.6, 2009]] },
  { id: 205862, name: 'Silphium Borer Moth', latin: 'Papaipema silphii', months: [5, 6, 9], areas: [[-88.1, 41.5, 0], [-88.9, 42.2, 2004]] },
  { name: 'Testing Moth', latin: 'Noctua ficta', months: [6], areas: [[-86.2, 39.8, 0]] },
];
let spring = false; // the map as it will be on 5 March 2027: last year still on show, and its newest find made on 2 March
/** The same file, with the last find moved to that day. */
function inSpring(raw) {
  const long = raw.readUInt32LE(4);
  const head = JSON.parse(raw.toString('utf8', 8, 8 + long));
  head.meta.found.at(-1)[4] = 426;
  const start = Buffer.from(raw.subarray(0, 8));
  const json = Buffer.from(JSON.stringify(head));
  const label = Buffer.concat([json, Buffer.alloc(-json.length & 3, ' ')]); // the numbers after it start on a multiple of 4
  start.writeUInt32LE(label.length, 4);
  return Buffer.concat([start, label, raw.subarray(8 + long)]);
}
let slow = null; // paths the server takes its time over. (Done here and not with page.route: WebKit crashes when it leaves a page whose requests were held.)
let drawn = 0; // of `sent`, the pictures
let sent = 0; // bytes as GitHub Pages sends them: gzipped, except what is already squeezed
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
  const file = join('dist', path);
  if (path.endsWith('rare.json')) return res.writeHead(200, { 'content-type': TYPES['.json'] }).end(JSON.stringify({ species: AT_RISK }));
  if (!existsSync(file)) return res.writeHead(404).end();
  const body = spring && path.endsWith('map.bin') ? inSpring(readFileSync(file)) : readFileSync(file);
  const ext = extname(file);
  const size = ext === '.woff2' || ext === '.webp' ? body.length : gzipSync(body).length;
  sent += size;
  if (ext === '.webp') drawn += size;
  setTimeout(() => res.writeHead(200, { 'content-type': TYPES[ext] ?? 'application/octet-stream' }).end(body), slow?.test(path) ? 1500 : 0);
});
await new Promise((r) => server.listen(0, r));
const home = `http://localhost:${server.address().port}/`;
const MADISON = '?at=43.07,-89.40&date=2026-07-10';
const TODAY = 'Dec 23'; // the page always believes it is 23 December 2026, or its checks would change with the seasons
const calendar = (today = '2026-12-23') => {
  const now = new Date(`${today}T12:00:00`).getTime();
  window.Date = class extends Date {
    constructor(...given) {
      given.length ? super(...given) : super(now);
    }
    static now() {
      return now;
    }
  };
};

const problems = [];
/** The biggest process under this one, MB: the page's own, as a phone would count it. Linux only. */
function biggest() {
  const kids = new Map();
  for (const pid of readdirSync('/proc').filter((d) => /^\d+$/.test(d)))
    try {
      const status = readFileSync(`/proc/${pid}/status`, 'utf8');
      const of = (key) => status.match(new RegExp(`^${key}:\\s+(\\S+)`, 'm'))?.[1];
      const parent = of('PPid');
      kids.set(parent, [...(kids.get(parent) ?? []), { pid, name: of('Name'), mb: Math.round(Number(of('VmHWM') ?? 0) / 1024) }]);
    } catch {} // it ended while we looked
  const below = (pid) => (kids.get(String(pid)) ?? []).flatMap((k) => [k, ...below(k.pid)]);
  const most = below(process.pid).sort((a, b) => b.mb - a.mb)[0];
  return most ? `, ${most.name} ${most.mb} MB` : '';
}
const state = (page) => page.evaluate(() => window.journal.store.get());
/** Wait until the page says so; slow machines draw slowly, so by what happened, never by the clock. */
const until = (page, what, fn, arg) =>
  page.waitForFunction(fn, arg, { timeout: 45000, polling: 100 }).catch((e) => {
    throw new Error(`never happened: ${what}${/Timeout/.test(e.message) ? '' : ` (${e.message})`}`);
  });
/** The offline worker has a file whose address has `part` in it: for good, not only in the browser's own cache, which forgets in ten minutes. */
async function kept(page, part) {
  for (let k = 0; k < 150; k++) {
    const there = await page.evaluate(async (w) => {
      for (const name of await caches.keys()) if ((await (await caches.open(name)).keys()).some((r) => r.url.includes(w))) return true;
      return false;
    }, part);
    if (there) return;
    await page.waitForTimeout(200);
  }
  throw new Error(`never happened: ${part} is kept`);
}
const settled = (page, level) =>
  until(page, `the ${level} settles`, (l) => {
    if (!window.journal) return false; // a new page, still loading
    const { store, scene, view } = window.journal;
    const s = store.get();
    const at = s.insect !== null ? 'portrait' : s.spot ? 'meadow' : 'map';
    const { R, time } = view() ?? {};
    const was = (window.lastR ??= []); // one entry a drawn frame: on a slow machine several looks can fall between two frames
    if (time !== window.lastTime) was.push(R);
    window.lastTime = time;
    const seen = l === 'portrait' ? scene.insects.filter((b) => b.s === s.insect) : scene.insects; // the others are out of sight, and slow to come there
    return at === l && (l === 'map' ? R > 4 : scene.open && seen.length && seen.every((b) => b.life >= 1) && R < 0.4) && was.length > 3 && was.at(-3) === R;
  }, level);

/** Two fingers moving apart (to > from) or together, about a point: real touches, through Chromium's own input path. */
async function pinch(page, x, y, from, to, then = to) {
  const cdp = await page.context().newCDPSession(page);
  const at = (d) => [{ x: x - d / 2, y, id: 0 }, { x: x + d / 2, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) });
  for (let k = 1; k <= 8; k++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(from + ((to - from) * k) / 8) });
    await page.waitForTimeout(30);
  }
  if (then !== to) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(then) }); // changed their mind
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
async function swipe(page, x0, x1, y) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
  for (let k = 1; k <= 5; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * k) / 5, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const onMap = (page, lat, lng) =>
  page.evaluate(([la, lo]) => {
    const { at, view } = window.journal;
    const v = view();
    const u = (2 * v.R * Math.tan((25 * Math.PI) / 180)) / v.h;
    return { x: v.w / 2 + ((lo - at().lng) * Math.cos((43.2 * Math.PI) / 180)) / u, y: v.h / 2 + (at().lat - la) / u };
  }, [lat, lng]);
/** `wide`: the scene goes on past the sides, and what is out there does not count. */
const overlaps = (page, wide = false) =>
  page.evaluate((wide) => {
    const boxes = [...document.querySelectorAll('.tag.on:not(.waits)')].map((e) => ({ n: e.textContent, r: e.getBoundingClientRect() })).filter(({ r }) => !wide || (r.left > 0 && r.right < innerWidth));
    const bad = [];
    boxes.forEach((a, k) => {
      if (a.r.left < -1 || a.r.right > innerWidth + 1) bad.push(`${a.n} runs off the side`);
      for (const b of boxes.slice(k + 1))
        if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) bad.push(`${a.n} over ${b.n}`);
    });
    return { bad, names: boxes.length };
  }, wide);

/** The middle of something on the page. */
const middle = async (page, what) => {
  const b = await page.locator(what).boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
};
/** From the map down to the monarch's card, by touch. */
async function monarch(page) {
  await settled(page, 'map');
  const p = await onMap(page, 43.07, -89.4);
  await page.touchscreen.tap(p.x, p.y);
  await settled(page, 'meadow');
  const tag = await page.locator('.tag.on', { hasText: 'Monarch' }).boundingBox();
  await page.touchscreen.tap(tag.x + tag.width / 2, tag.y + 8);
  await settled(page, 'portrait');
}
/** The open insect has its body. */
const alive = (page) => until(page, 'the insect comes alive', () => document.querySelector('#creature.up') && window.journal.scene.insects.some((b) => b.covered));
/** So close that it fills the screen. */
async function deep(page) {
  await alive(page);
  for (let k = 0; k < 4; k++) await page.keyboard.press('+');
  await until(page, 'it fills the screen', () => document.body.classList.contains('deep') && history.state.deep);
  await page.waitForTimeout(600);
}
const upTo = (page, what) => until(page, what, () => !window.journal.store.get().spot && !history.state.meadow && !document.querySelector('#creature.on'));
/** Leave, and arrive at a meadow by its link. */
async function anew(page) {
  await page.goto(home + MADISON);
  await settled(page, 'meadow');
}

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const checks = {
  // [who runs it, page options, query, steps]
  opening: ['all', PHONE, '', async (page) => {
    await until(page, 'the season starts by itself', () => window.journal.store.get().day > 62);
    await until(page, 'it stops on an evening of fireflies', () => window.journal.store.get().night && document.getElementById('tip').textContent .includes('firefly season'));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/opening.png` });
    await until(page, 'and runs on to today', (today) => document.getElementById('date').textContent === today && /^Which insects are near you\?Choose your town$/.test(document.getElementById('tip').textContent), TODAY);
    // How many insects pass by as the year runs depends on the machine: some 20 to 30.
    // The rest hardly varies, so it has a limit of its own.
    const [kb, pictures] = [sent / 1024, drawn / 1024];
    if (kb - pictures > 750) throw new Error(`the opening without its pictures is ${(kb - pictures).toFixed(0)} KB (limit 750)`);
    if (pictures > 6200) throw new Error(`the opening's pictures are ${pictures.toFixed(0)} KB (limit 6200)`);
    await page.touchscreen.tap(...(await middle(page, '#tip .act')));
    await until(page, 'the guess can be put right', () => document.getElementById('sheet').open);
    await page.locator('#towns button', { hasText: 'Chicago' }).tap();
    await until(page, 'and is no longer a guess', () => document.getElementById('w-where').textContent.trim().startsWith('near Chicago, IL') && !document.querySelector('#tip .act') && /^\d+ species overwinter here\. Tap one to see it up close\.$/.test(document.getElementById('tip').textContent));
    return `${kb.toFixed(0)} KB, ${pictures.toFixed(0)} of it pictures, with the whole year played`;
  }],
  // every way out of the opening: a tap, an insect of the evening, Back; and the second visit
  enough: ['all', PHONE, '', async (page) => {
    // on a slow machine the opening can be over before the finger gets there: play it again
    const anew = async (what, when) => {
      await page.evaluate(() => localStorage.clear());
      await page.goto('about:blank');
      await page.goto(home);
      await until(page, what, when);
    };
    const today = (page) => until(page, 'today, by day, in the meadow', (t) => document.getElementById('date').textContent === t && !window.journal.store.get().night && window.journal.store.get().spot, TODAY);
    await until(page, 'the season runs', () => window.journal?.store.get().day > 80);
    await page.touchscreen.tap(195, 420);
    await today(page);
    await settled(page, 'meadow');
    if ((await state(page)).insect !== null) throw new Error('the tap that ended the opening also opened an insect');

    const evening = () => window.journal?.store.get().night && window.journal.scene.insects.length && window.journal.scene.insects.every((b) => b.life > 0.7) && document.querySelector('.tag.on');
    await anew('the year runs again', () => window.journal?.store.get().day > 80);
    // Playwright cannot turn a wheel in a phone's WebKit, so there the page is sent the event itself
    if (page.context().browser().browserType().name() === 'webkit')
      await page.evaluate(() => document.elementFromPoint(195, 420).dispatchEvent(new WheelEvent('wheel', { deltaY: 120, clientX: 195, clientY: 420, bubbles: true, cancelable: true })));
    else {
      await page.mouse.move(195, 420);
      await page.mouse.wheel(0, 120);
    }
    await today(page);
    await settled(page, 'meadow'); // the same turn of the wheel does not go up again

    // the evening lasts four seconds, a dozen frames on a slow machine: a finger that comes too late skips to today, so try again
    for (let tries = 0; tries < 5 && (await state(page)).insect === null; tries++) {
      await anew('the insects of the evening', evening);
      const name = page.locator('.tag.on').first();
      const box = await name.boundingBox({ timeout: 1000 }).catch(() => null);
      if (box) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(500);
    }
    await settled(page, 'portrait');
    const s = await state(page);
    if (!s.night || s.day > 230) throw new Error(`the evening did not stay for its insect: ${JSON.stringify(s)}`);

    await anew('the evening again', evening);
    await page.goBack();
    await until(page, 'Back goes up to the map, today', (t) => !window.journal.store.get().spot && !window.journal.store.get().night && document.getElementById('date').textContent === t, TODAY);

    await page.evaluate(() => localStorage.setItem('hatch', JSON.stringify({ mine: [], home: [-87.65, 41.88], last: Date.now() - 40 * 864e5 })));
    await page.goto('about:blank');
    await page.goto(home);
    await until(page, 'a later visit says what is new', () => /^Winter began since your last visit\. First butterflies in \d+ weeks\.$|^Since Nov 13, first photos/.test(document.getElementById('tip').textContent));
    await today(page);
    await page.locator('#w-what').tap();
    await page.locator('#sheet .how:visible').tap();
    await page.locator('#again').tap();
    await until(page, 'the opening plays again when asked', () => window.journal.store.get().night && window.journal.store.get().spot);
    await today(page);
    const place = await page.evaluate(() => document.getElementById('w-where').textContent.trim());
    if (!place.startsWith('near Chicago, IL')) throw new Error(`it forgot the place: ${place}`);
  }],
  // insects at risk: rough areas on the map and no way closer. With a made-up list, so that new data cannot break it
  risk: ['all', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    const what = async (name) => {
      await page.locator('#w-what').tap();
      if (!name) {
        await page.locator('#risk').tap();
        return page.locator('#risk-l button').first().tap();
      }
      await page.locator('#w').fill(name);
      await page.locator('#risk-l button').tap();
    };
    const note = (words) => until(page, words, (w) => document.getElementById('tip').firstChild?.textContent === w, words);
    await what('practice');
    await note('At risk. 2 areas to search, Jul to Sep.');
    await until(page, 'the circles are there', () => document.querySelectorAll('.area.on').length === 2);
    const p = await onMap(page, 43.1, -89.4);
    await page.touchscreen.tap(p.x, p.y);
    await note('Near Madison, WI. No record yet.');
    await page.screenshot({ path: `${out}/risk.png` });
    if (/chromium/.test(page.context().browser().browserType().name())) {
      await pinch(page, p.x, p.y, 60, 380);
      await pinch(page, p.x, p.y, 60, 380);
      await page.waitForTimeout(800);
      if ((await state(page)).spot) throw new Error('two fingers went down into a meadow from an at-risk area');
    }
    await what('testing moth');
    await note('At risk. 1 area to search, Jun.');
    await until(page, 'the season goes to its month', () => /^Jun /.test(document.getElementById('date').textContent));
    await page.locator('#tip .act', { hasText: 'Accuracy' }).tap();
    await until(page, 'how sure', () => /museum or agency record/.test(document.getElementById('tip').textContent));
    await page.locator('#back').tap();
    await until(page, 'back to every insect', () => !document.querySelector('.area') && window.journal.store.get().risk === null);
  }],
  // at-risk with a guide: down from a circle to the plant to look at, a search written down, and back up by the same way
  guide: ['all', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    await page.locator('#w-what').tap();
    await page.locator('#w').fill('silphium');
    await page.locator('#risk-l button').tap();
    await until(page, 'the season goes to its weeks', () => /^(May|Jun) /.test(document.getElementById('date').textContent));
    await page.locator('#tip .act', { hasText: 'Search guide' }).tap();
    await until(page, 'the plant is open', () => window.journal.store.get().guide !== null && document.getElementById('guide').style.opacity === '1' && document.querySelectorAll('#guide-names .on').length > 2 && history.state.over);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/guide.png` });
    await page.locator('#tip .act', { hasText: 'I looked' }).tap();
    await page.locator('#tip .act').first().tap();
    await page.locator('#tip .act', { hasText: 'No' }).tap();
    await until(page, 'it is written down', () => JSON.parse(localStorage.getItem('hatch')).looked?.length === 1);
    await page.goBack();
    await until(page, 'Back goes up to the areas', () => window.journal.store.get().guide === null && window.journal.store.get().risk !== null && !history.state.over);
    await until(page, 'which know of the search', () => /you checked/.test(document.getElementById('tip').textContent));
    await page.locator('#back').tap();
    await until(page, 'the whole map', () => window.journal.store.get().risk === null);
  }],
  // the winter search has a drawing of its own: there from November to April over the turn of the year, and the search counts shrubs
  january: ['chromium', PHONE, '?date=2027-01-20', async (page) => {
    await settled(page, 'map');
    await page.locator('#w-what').tap();
    await page.locator('#w').fill('buck moth');
    await page.locator('#risk-l button').tap();
    await until(page, 'how rare, and where', () => /^Critically imperiled in Illinois/.test(document.getElementById('tip').textContent));
    await page.locator('#tip .act', { hasText: 'Search guide' }).tap();
    const names = (n) => until(page, `${n} names`, (n) => document.getElementById('guide').style.opacity === '1' && document.querySelectorAll('#guide-names .on').length === n, n);
    await names(3);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/january.png` });
    await page.locator('#guide-names .on', { hasText: 'Not this' }).tap();
    await until(page, 'the look-alike', () => /Tent caterpillar/.test(document.getElementById('tip').textContent));
    for (const [day, n] of [[70, 3], [200, 0], [330, 3]]) {
      await page.evaluate((day) => window.journal.store.set({ day }), day);
      await names(n);
    }
    await page.locator('#tip .act', { hasText: 'I looked' }).tap();
    await until(page, 'shrubs', () => /shrubs/.test(document.getElementById('tip').textContent));
  }],
  // the family tree: a branch, an insect, and back the same way; Back is one branch
  tree: ['all', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    await page.locator('#w-what').tap();
    await page.locator('#kin').tap();
    const branch = (name) => until(page, `the branch "${name}"`, (n) => document.getElementById('what').textContent === n && document.querySelectorAll('#tree-names button').length > 1 && Number(document.getElementById('tree-names').style.opacity) === 1, name);
    await branch('Family tree');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/tree.png` });
    await page.locator('#tree-names button', { hasText: 'Beetles' }).tap();
    await branch('Beetles');
    await page.goBack();
    await branch('Family tree');
    await page.locator('#tree-names button', { hasText: 'Beetles' }).tap();
    await branch('Beetles');
    await page.locator('#tree-names button', { hasText: 'Six-spotted' }).tap();
    await until(page, 'its map', () => document.getElementById('what').textContent === 'Six-spotted Tiger Beetle' && window.journal.store.get().tree === null && !history.state.over);
    await page.locator('#back').tap();
    await branch('Beetles');
    await page.goto(`${home}?date=2026-07-10&tree=beetles`);
    await branch('Beetles');
    await page.goto(`${home}?date=2026-07-10&tree=nonsense`);
    await branch('Family tree');
  }],
  // wait for an insect, find it on the list and on the season line, and its lines on the map
  wait: ['all', PHONE, '?date=2026-04-20&follow=luna-moth', async (page) => {
    await settled(page, 'map');
    await until(page, 'its front', () => /gold line/.test(document.getElementById('tip').textContent) && document.getElementById('lines').style.opacity === '1');
    await page.screenshot({ path: `${out}/lines.png` });
    await page.locator('#tip .act', { hasText: 'Wait for it' }).tap();
    await until(page, 'it says when', () => /^On your waiting list\. Due around /.test(document.getElementById('say').textContent));
    await page.locator('#w-what').tap();
    await page.locator('#wait').tap();
    await until(page, 'it stands on the map', () => document.getElementById('what').textContent === 'Waiting for 1' && /Luna Moth.*due /.test(document.getElementById('waits').textContent));
    await page.screenshot({ path: `${out}/wait.png` });
    await page.locator('#waits button').tap();
    await until(page, 'its own map', () => window.journal.store.get().follow !== null);
    await page.locator('#tip .act', { hasText: 'Stop waiting' }).tap();
    await page.locator('#w-what').tap();
    await page.locator('#wait').tap();
    await until(page, 'nobody is left', () => /^Choose an insect/.test(document.getElementById('tip').textContent));
  }],
  // who an insect flies with, sitting under it, each a tap away
  mates: ['all', PHONE, `${MADISON}&insect=monarch`, async (page) => {
    await settled(page, 'portrait');
    await page.locator('#c-more').tap(); // the Monarch's own row holds "Could it live here?"
    await page.locator('#c-with').tap();
    await until(page, 'five below it', () => document.querySelectorAll('#mate-names.on button').length === 5 && /^Often out with these five/.test(document.getElementById('c-seen').textContent));
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/mates.png` });
    const first = page.locator('#mate-names button').first();
    const name = await first.textContent();
    await first.tap();
    await until(page, 'one of them is opened', (n) => document.getElementById('what').textContent === n, name);
    await settled(page, 'portrait');
    await page.locator('#back').tap();
    await settled(page, 'meadow');
  }],
  // the map and the meadow as one insect's needs: what was photographed near, what was not, and the way back
  needs: ['all', PHONE, `${MADISON}&insect=monarch`, async (page) => {
    const tip = (what, has) => until(page, what, (t) => new RegExp(t).test(document.getElementById('tip').textContent), has);
    await settled(page, 'portrait');
    await page.locator('#c-needs').tap();
    await settled(page, 'meadow');
    await tip('Madison has what it needs', '^It could');
    await page.screenshot({ path: `${out}/needs.png` });
    await page.locator('#back').tap();
    await settled(page, 'portrait');
    await page.goto(`${home}?follow=monarch&needs=monarch&date=2026-08-15`);
    await until(page, 'the map names the plants of the day', () => document.getElementById('k-table').innerText.includes('goldenrod'));
    await tip('and says what it shows', '^What it needs on this day');
    await page.screenshot({ path: `${out}/needs-map.png` });
  }],
  // without a finger: keys and a trackpad reach everything
  // from March the map of an insect with a nightly forecast shows that, and without the file the average dates
  nightly: ['chromium', PHONE, '?follow=luna-moth', async (page) => {
    await page.addInitScript(calendar, '2027-05-17');
    const cells = await page.evaluate(() => window.journal.cells());
    const row = (off) => cells.map(({ lat }) => [Math.round(110 + (lat - 37) * 9 + off)]);
    const file = {
      version: 1, kind: 'live', season: 2027, generated: '2027-05-17T19:00:05Z', as_of: '2027-05-14', forecast_through: '2027-05-21', stale_after_hours: 36,
      cells: cells.map((_, k) => String(k)), median: row(0), lo: row(-6), hi: row(8),
    };
    let there = true;
    await page.context().route(/\/live\/latest\.json/, (r) => (there ? r.fulfill({ json: file }) : r.fulfill({ status: 200, contentType: 'text/html', body: 'gone' })));
    await page.goto(`${home}?follow=luna-moth`);
    await until(page, 'the forecast for Chicago', () => /^Forecast (for|to reach) the Chicago area.*, likely /.test(document.getElementById('tip').textContent));
    await page.screenshot({ path: `${out}/nightly.png` });
    await page.getByRole('button', { name: 'How sure?' }).click();
    await until(page, 'how it was made', () => /121 runs with weather to May 14, the 7-day forecast/.test(document.getElementById('tip').textContent));
    there = false;
    await page.goto(`${home}?follow=luna-moth`);
    await until(page, 'the average dates', () => /^(Arriv|Most likely|Not out)/.test(document.getElementById('tip').textContent));
  }],
  desk: ['chromium', { viewport: { width: 1280, height: 800 } }, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    const far = await page.evaluate(() => window.journal.view().R);
    await page.keyboard.press('+');
    await until(page, 'plus comes closer', (R) => window.journal.view().R < R * 0.7, far);
    const { lng } = await page.evaluate(() => window.journal.at());
    await page.keyboard.press('ArrowRight');
    await until(page, 'an arrow goes along', (l) => window.journal.at().lng > l + 0.5, lng);
    await page.mouse.move(600, 300);
    await page.mouse.wheel(-200, 0);
    await until(page, 'and so do two fingers on a trackpad', (l) => window.journal.at().lng < l + 0.5, lng);
    await page.keyboard.press('-');
    await page.keyboard.press('-');
    await until(page, 'minus goes out again', (R) => window.journal.view().R > R * 0.98, far);
    await page.goto(home + MADISON);
    await settled(page, 'meadow');
    await page.mouse.move(600, 300);
    await page.mouse.wheel(200, 0);
    await until(page, 'along the meadow', () => window.journal.store.get().leaf === 1);
    await page.keyboard.press('ArrowLeft');
    await until(page, 'and back', () => window.journal.store.get().leaf === 0);
  }],
  // what sleeps where: every name readable, a card that says how, and spring only a drag away
  winter: ['all', PHONE, '?at=43.07,-89.40', async (page) => {
    // with a typeface that comes late: names measured in another one must be measured again
    await page.route(/InstrumentSerif.*woff2/, async (route) => {
      await new Promise((done) => setTimeout(done, 3000));
      await route.continue().catch(() => {});
    });
    await page.reload();
    await settled(page, 'meadow');
    const tip = await page.locator('#tip').textContent();
    if (!/^\d+ species overwinter here\. Tap one to see it up close\.$/.test(tip)) throw new Error(tip);
    await until(page, 'the scene has come to rest', () => window.journal.scene.beds.at && !window.journal.scene.beds.sink);
    await until(page, 'the typeface is here', () => document.fonts.status === 'loaded' && [...document.fonts].some((f) => f.status === 'loaded'));
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const { bad, names } = await overlaps(page, true);
    if (bad.length || names < 6) throw new Error(`${names} names; ${bad.join('; ')}`);
    const tag = await page.locator('.tag.on', { hasText: 'Chinese Mantis' }).boundingBox();
    await page.touchscreen.tap(tag.x + tag.width / 2, tag.y + 8);
    await settled(page, 'portrait');
    await until(page, 'the card says it is asleep', () => /foam case/.test(document.getElementById('c-seen').textContent));
    await page.waitForTimeout(800);
    if (await page.locator('#creature.on').count()) throw new Error('a sleeping insect came alive');
    await page.locator('#c-wake').click();
    await until(page, 'it wakes on its best day, still open', () => window.journal.store.get().day < 338 && window.journal.store.get().insect !== null && /photos? nearby/.test(document.getElementById('c-seen').textContent));
    await page.evaluate(() => window.journal.store.set({ insect: null, day: 190 }));
    await until(page, 'they wake', () => window.journal.scene.insects.some((b) => !b.winter));
    await page.locator('#now').click();
    await until(page, 'back to today', (today) => document.getElementById('date').textContent === today, TODAY);
  }],
  // "I saw one" is kept on this device, on the day the line showed, and found again after a reload
  mine: ['all', PHONE, `${MADISON}&insect=monarch`, async (page) => {
    await settled(page, 'portrait');
    await page.locator('#c-mine').click();
    await alive(page); // cut off halfway, the pictures of its 3D body would be logged as errors in Safari
    await page.reload();
    await settled(page, 'portrait');
    await until(page, 'it remembers', () => document.getElementById('c-mine').textContent === 'Undo' && document.getElementById('c-seen').textContent === 'You saw it Jul 10.');
    // and it can be posted for everyone: the form has the insect and the day, and no place
    await page.context().route(/inaturalist\.org/, (r) => r.fulfill({ contentType: 'text/html', body: 'the form' }));
    const [form] = await Promise.all([page.context().waitForEvent('page'), page.locator('#c-inat').click()]);
    await form.waitForURL(/inaturalist\.org/);
    if (form.url() !== 'https://www.inaturalist.org/observations/new?taxon_id=48662&observed_on_string=2026-07-10') throw new Error(`the form is ${form.url()}`);
    await form.close();
    await until(page, 'it knows the form was opened', () => /Monday/.test(document.getElementById('c-expect').textContent) && document.getElementById('c-inat').textContent === 'Open the form again');
    // it still has a life to follow
    await alive(page);
    await page.evaluate(() => window.journal.store.set({ day: 165 }));
    await until(page, 'its story goes on', () => /[Cc]hrysalis/.test(document.getElementById('c-seen').textContent) && document.getElementById('c-mine').textContent === 'Undo');
    await page.goto(home + '?date=2026-07-10');
    await settled(page, 'map');
    await page.locator('#w-what').click();
    await until(page, 'the list of insects says when, first of all', () => {
      const [first] = document.querySelectorAll('#cast-l li');
      return /Monarch.*you, Jul 10/.test(first?.textContent) && first.querySelector('canvas') && /^You have seen 1 of \d+\./.test(document.getElementById('cast-n').textContent);
    });
  }],
  // a life-story insect keeps its page as the season moves: egg, caterpillar, chrysalis, wings
  life: ['chromium', PHONE, `${MADISON}&insect=monarch`, async (page) => {
    await settled(page, 'portrait');
    const told = new Set();
    for (let day = 130; day <= 250; day += 4) {
      // two frames, however long they take: a busy machine can draw none in a tenth of a second
      await page.evaluate((d) => {
        window.journal.store.set({ day: d });
        return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      }, day);
      await page.waitForTimeout(60);
      told.add(await page.evaluate(() => window.journal.scene.life.moment?.say ?? ''));
    }
    if ((await state(page)).insect === null) throw new Error('its page closed');
    if (told.size < 4) throw new Error(`only ${told.size} moments: ${[...told].join(' / ')}`);
  }],
  // before its first photo an insect is in pencil; the date on its card leads to the day the ink runs in
  ink: ['all', PHONE, '?at=43.07,-89.40&date=2026-04-20&insect=monarch', async (page) => {
    await settled(page, 'portrait');
    await alive(page);
    if (!(await page.evaluate(() => document.getElementById('card').classList.contains('pencil')))) throw new Error('it is in ink already');
    const day = await page.locator('#c-on').textContent();
    await page.locator('#c-on').tap();
    await until(page, 'that day, in ink', (d) => document.getElementById('date').textContent === d && !document.getElementById('card').classList.contains('pencil') && document.getElementById('c-on').hidden, day);
  }],
  // a guess that came true, from the list of places: its page, and the season running through the day
  rings: ['all', PHONE, '?date=2026-12-20', async (page) => {
    await settled(page, 'map');
    await page.locator('#w-where').click();
    await page.locator('#hits').click();
    await until(page, 'its page opens and says so', () => window.journal.store.get().spot && /^First record here: .*as predicted/.test(document.getElementById('say').textContent));
  }],
  // a guess that came true this March, while last year is still on show
  spring: ['chromium', PHONE, '?date=2026-07-10', async (page) => {
    spring = true;
    try {
      await page.addInitScript(calendar, '2027-03-05');
      await page.goto(`${home}?date=2027-03-05`);
      await settled(page, 'map');
      await until(page, 'every find so far is on the map', () => {
        const rings = [...document.querySelectorAll('.ring')];
        return rings.length > 1 && rings.every((r) => r.classList.contains('on'));
      });
      await page.evaluate(() => [...document.querySelectorAll('.ring')].at(-1).click());
      await until(page, 'its page says so', () => window.journal.store.get().spot && /^First record here: .*as predicted/.test(document.getElementById('say').textContent));
      await until(page, 'its label has the date', () => [...document.querySelectorAll('.tag')].some((t) => t.dataset.n === 'first here Mar\u00a02,\u00a02027'));
    } finally {
      spring = false;
    }
  }],
  tap: ['all', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    const p = await onMap(page, 43.07, -89.4);
    await page.touchscreen.tap(p.x, p.y);
    await settled(page, 'meadow');
    if (!/Madison, WI/.test(await page.locator('#where').textContent())) throw new Error(`landed at ${await page.locator('#where').textContent()}`);
    const { bad, names } = await overlaps(page);
    if (bad.length || names < 8) throw new Error(`${names} names; ${bad.join('; ')}`);
    await until(page, 'the link follows', () => /at=43\.\d\d,-89\.\d\d/.test(location.search));
    const tag = await page.locator('.tag.on').first().boundingBox();
    await page.touchscreen.tap(tag.x + tag.width / 2, tag.y + tag.height / 2); // its name, not its wings
    await settled(page, 'portrait');
    await until(page, 'the card opens', () => !document.getElementById('card').hidden);
    await page.goBack();
    await settled(page, 'map');
  }],
  pinch: ['chromium', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    const p = await onMap(page, 41.6, -93.6);
    await pinch(page, p.x, p.y, 60, 340);
    await until(page, 'the map comes closer', () => window.journal.view().R < 12);
    await pinch(page, 195, 420, 60, 380);
    await settled(page, 'meadow');
    await pinch(page, 195, 420, 200, 160); // a small pinch out is enough to go up
    await settled(page, 'map');
  }],
  portrait: ['chromium', PHONE, MADISON, async (page) => {
    await settled(page, 'meadow');
    const box = await page.evaluate(() => {
      const { scene, view } = window.journal;
      const b = scene.insects[1];
      return scene.onScreen(b.now.x, b.now.y, 0, view());
    });
    await pinch(page, box.x, box.y, 60, 200);
    await settled(page, 'portrait');
    await pinch(page, 195, 300, 200, 150);
    await settled(page, 'meadow');
  }],
  // the insects beside the map have room on common screens, and are in nobody's way
  beside: ['chromium', PHONE, '?date=2026-07-10', async (page) => {
    for (const [width, height, least] of [[390, 844, 3], [390, 664, 2], [375, 667, 2], [768, 1024, 2], [1280, 800, 3]]) {
      await page.setViewportSize({ width, height });
      await until(page, `${least} insects beside the map at ${width}x${height}`, ([w, n]) => window.journal.view()?.w === w && document.querySelectorAll('.tag.beside.on').length >= n, [width, least]);
      const { bad } = await overlaps(page);
      if (bad.length) throw new Error(`${width}x${height}: ${bad.join('; ')}`);
    }
    const name = await page.locator('.tag.beside.on').first().boundingBox();
    await page.touchscreen.tap(name.x + name.width / 2, name.y + 8);
    await until(page, 'its own map', () => window.journal.store.get().follow !== null);
  }],
  swipe: ['chromium', PHONE, MADISON, async (page) => {
    await settled(page, 'meadow');
    const names = () => page.evaluate(() => window.journal.scene.insects.filter((b) => !b.leaving).map((b) => b.s));
    const first = await names();
    const leaves = await page.evaluate(() => window.journal.scene.leaves);
    const met = new Set(first);
    for (let k = 1; k < leaves; k++) {
      await swipe(page, 320, 90, 400);
      await until(page, 'the next screenful', (n) => window.journal.store.get().leaf === n, k);
      await page.evaluate(() => window.journal.frame(0.001));
      for (const s of await names()) met.add(s);
    }
    const all = await page.evaluate(() => window.journal.scene.here.length);
    if (met.size !== all) throw new Error(`walking the whole meadow met ${met.size} of ${all}`);
    await swipe(page, 90, 320, 400);
    await until(page, 'walking back', (n) => window.journal.store.get().leaf === n, leaves - 2);
  }],
  link: ['all', { viewport: { width: 1280, height: 800 } }, '?at=41.88,-87.65&date=2026-08-20&insect=monarch', async (page) => {
    await settled(page, 'portrait');
    if ((await page.locator('#what').textContent()) !== 'Monarch') throw new Error('wrong insect');
    await page.keyboard.press('Escape');
    await settled(page, 'meadow');
    await page.locator('#ribbon').focus();
    await page.keyboard.press('PageUp');
    await until(page, 'a week on is Aug 27', () => document.getElementById('date').textContent === 'Aug 27');
    await page.keyboard.press('Escape');
    await settled(page, 'map');
    await page.goto(`${home}?at=10,10&date=nonsense&insect=none`);
    await settled(page, 'map');
  }],
  // the forecast map lived at this address before: links to it go on to where it is now, and the page's own first address still works
  moved: ['all', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    const lands = async (from, to) => {
      await page.goto(home + from, { waitUntil: 'commit' });
      await page.waitForURL((u) => u.pathname + u.search === to, { timeout: 20000, waitUntil: 'commit' });
    };
    for (const q of ['?date=06-10', '?date=07-01&species=firefly', '?date=06-20&at=43.05,-89.40,8.0', '?season=live']) await lands(q, `/forecast.html${q}`);
    await lands('journal/?at=41.88,-87.65&date=2026-08-20', '/?at=41.88,-87.65&date=2026-08-20');
    await settled(page, 'meadow');
    await page.goBack(); // to the forecast map, and from there by its own way home
    await page.locator('#home').click({ timeout: 60000 });
    await until(page, 'home again', () => window.journal && document.body.classList.contains('ready')); // the opening plays: its map does not stay
    await until(page, 'on its way down', () => window.journal.store.get().spot);
    await page.locator('#w-what').click({ delay: 150 }); // as long as a finger's: the button must not move away under it
    await page.locator('#atlas').click();
    await page.waitForURL(/forecast\.html(#find)?$/, { waitUntil: 'commit' });
    await until(page, 'its search is open', () => document.getElementById('species-sheet')?.hidden === false && document.getElementById('sp-q') !== null && location.hash === '');
    // an insect, a day and what was typed go along, and the arrow comes back to them
    await page.goto(`${home}${MADISON}&insect=monarch`);
    await settled(page, 'portrait');
    const here = await page.evaluate(() => location.search);
    await page.locator('#w-what').click();
    await page.locator('#w').fill('mosq');
    await page.locator('#atlas').click();
    await until(page, 'it searches for that', () => document.getElementById('sp-q')?.value === 'mosq' && document.querySelectorAll('#sp-list button').length > 0);
    await page.goto(new URL(await page.locator('#home').getAttribute('href'), page.url()).href);
    await settled(page, 'portrait');
    if ((await page.evaluate(() => location.search)) !== here) throw new Error('it came back to another place');
    await page.locator('#w-what').click();
    await page.locator('#atlas').click();
    await until(page, 'the same insect, on the forecast map', () => /species=monarch/.test(location.search) && /Monarch/.test(document.getElementById('species').textContent));
  }],
  wheel: ['chromium', { viewport: { width: 1280, height: 800 } }, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    const p = await onMap(page, 40, -83);
    await page.mouse.move(p.x, p.y);
    for (let k = 0; k < 24 && !(await state(page)).spot; k++) await page.mouse.wheel(0, -90);
    await settled(page, 'meadow');
    for (let k = 0; k < 4; k++) await page.mouse.wheel(0, 90);
    await settled(page, 'map');
    // turned one notch at a time, it goes to the same meadow
    const q = await onMap(page, 40, -83);
    await page.mouse.move(q.x, q.y);
    for (let k = 0; k < 12 && !(await state(page)).spot; k++) {
      await page.mouse.wheel(0, -90);
      await page.waitForTimeout(700);
    }
    await settled(page, 'meadow');
    const { lat, lng } = await page.evaluate(() => window.journal.at());
    if (Math.hypot(lat - 40, lng + 83) > 0.4) throw new Error(`notch by notch the map slid to ${lat.toFixed(2)}, ${lng.toFixed(2)}`);
  }],
  // The season line under a finger: like a video's, it moves from where it is.
  line: ['all', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    const box = await page.locator('#ribbon').boundingBox();
    const y = box.y + 40;
    const day = () => page.evaluate(() => window.journal.store.get().day);
    // synthetic, so that WebKit does it too: one finger, at a speed of our choosing
    const drag = (on, from, by, steps, pause, end = 'pointerup') =>
      page.evaluate(async ([on, from, by, y, steps, pause, end]) => {
        const el = document.getElementById(on);
        el.setPointerCapture = () => {};
        const send = (type, x) => el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true }));
        send('pointerdown', from);
        for (let k = 1; k <= steps; k++) {
          await new Promise((r) => setTimeout(r, pause));
          send('pointermove', from + (by * k) / steps);
        }
        send(end, from + by);
      }, [on, from, by, y, steps, pause, end]);
    const start = await day();
    await drag('ribbon', box.x + 300, 60, 12, 60);
    const slow = (await day()) - start;
    if (slow < 12 || slow > 55) throw new Error(`a slow drag of 60 pixels, begun far from the handle, went ${slow} days`);
    await drag('ribbon', box.x + 300, -90, 3, 1);
    const back = (await day()) - start - slow;
    if (back > -35) throw new Error(`a quick drag back of 90 pixels went ${back} days`);
    // a second finger on it changes nothing
    const held = await day();
    await page.evaluate(([x, y]) => {
      const el = document.getElementById('ribbon');
      const send = (type, id, at) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: at, clientY: y, bubbles: true }));
      send('pointerdown', 7, x + 60);
      send('pointerdown', 8, x + 300);
      send('pointermove', 7, x + 66);
      send('pointerup', 8, x + 300);
      send('pointerup', 7, x + 66);
    }, [box.x, y]);
    if (Math.abs((await day()) - held) > 8) throw new Error('a second finger threw the season');
    // "today", straight after a drag, and it takes the keyboard to the line
    await page.locator('#now').click();
    await until(page, 'it glides to today', (t) => document.getElementById('date').textContent === t, TODAY);
    if (await page.evaluate(() => document.activeElement.id !== 'ribbon')) throw new Error('the keyboard was left on a button that went away');
    // a tap goes to that day, by itself; a finger on the line stops it there
    await page.touchscreen.tap(box.x + 14 + (box.width - 28) * 0.25, y);
    await until(page, 'a tap glides there', () => Math.abs(window.journal.store.get().day - 151) < 1.6);
    await until(page, 'it comes to rest on a whole day', () => Number.isInteger(window.journal.store.get().day));
    await until(page, 'the link follows', () => /date=2026-05-3|date=2026-06-0/.test(location.search));
    // the date and "today" each have their own place
    for (const d of ['2026-03-01', '2026-12-10', '2027-01-05', '2027-02-28']) {
      await page.goto(`${home}?date=${d}`);
      await settled(page, 'map');
      const [at, now] = await Promise.all(['#date', '#now'].map((s) => page.locator(s).boundingBox()));
      if (at.x < 0 || at.x + at.width > 392 || (now && now.y < at.y + at.height - 1)) throw new Error(`${d}: the date and "today" meet, or run off the side`);
    }
  }],
  offline: ['all', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    await page.route(/data\/(place|cell)\//, (r) => r.abort());
    const p = await onMap(page, 43.07, -89.4);
    await page.touchscreen.tap(p.x, p.y);
    await until(page, 'it says so', () => /did not load/.test(document.getElementById('say').textContent));
    await settled(page, 'map');
    await page.unroute(/data\/(place|cell)\//);
    const q = await onMap(page, 43.07, -89.4);
    await page.touchscreen.tap(q.x, q.y);
    await settled(page, 'meadow');
  }],
  // a place seen once, on a first visit, opens again with no signal at all
  worker: ['chromium', PHONE, MADISON, async (page) => {
    await settled(page, 'meadow');
    for (const what of ['data/place/', 'data/cell/', 'drawn/half/']) await kept(page, what);
    await page.context().setOffline(true);
    await page.reload();
    await settled(page, 'meadow');
  }],
  // the home page opens without a signal after one visit; so does the forecast map
  first: ['chromium', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    await kept(page, 'data/map.bin');
    await page.goto(`${home}forecast.html?noauto`);
    await kept(page, 'forecast.html');
    await page.context().setOffline(true);
    await page.goto(home);
    await until(page, 'the map, with no signal', () => document.body.classList.contains('ready'));
    await page.goto(`${home}forecast.html?noauto`);
    await until(page, 'the forecast map, with no signal', () => document.querySelector('#map.drawn'));
  }],
  // an open insect is alive: a tap goes down to its scales, one step back returns to its card, a tap beside it closes it
  creature: ['all', PHONE, '?at=41.88,-87.65&date=2026-08-20&insect=monarch', async (page) => {
    await settled(page, 'portrait');
    await alive(page);
    await page.waitForTimeout(1800); // it opens its wings
    await page.screenshot({ path: `${out}/creature.png` });
    const p = await page.evaluate(() => {
      const { scene, view } = window.journal;
      const { now } = scene.insects.find((b) => b.covered);
      return scene.onScreen(now.x, now.y, now.z, view());
    });
    await page.touchscreen.tap(p.x, p.y);
    await until(page, 'a tap goes closer', () => document.body.classList.contains('deep') && history.state.deep);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/deep.png` });
    await page.locator('#w-where').click();
    await until(page, 'what it was drawn from', () => document.querySelectorAll('#proof-l h3').length > 3 && /Field Museum/.test(document.getElementById('proof-l').textContent));
    await page.goBack();
    await until(page, 'Back closes the sheet, and only that', () => !document.getElementById('sheet').open && document.body.classList.contains('deep') && history.state.deep);
    await page.locator('#back').click();
    await until(page, 'back to the whole animal', () => !document.body.classList.contains('deep') && !history.state.deep && window.journal.store.get().insect !== null);
    await alive(page);
    await page.touchscreen.tap(25, 110); // open sky, well clear of it
    await settled(page, 'meadow');
    await until(page, 'the drawing is back', () => !document.querySelector('#creature.on') && window.journal.scene.insects.every((b) => !b.covered));
    const tag = await page.locator('.tag.on').first().boundingBox();
    await page.touchscreen.tap(tag.x + tag.width / 2, tag.y + 8);
    await settled(page, 'portrait');
  }],
  // a butterfly says whether it is falling, or that nobody can tell; another insect says nothing of it
  counted: ['chromium', PHONE, `${MADISON}&insect=monarch`, async (page) => {
    for (const [slug, want] of [['monarch', /^Falling about 1\.4% a year/], ['tiger-swallowtail', /can’t tell if it is falling\.$/], ['luna-moth', /^$/]]) {
      await page.goto(`${home}${MADISON}&insect=${slug}`);
      await settled(page, 'portrait');
      await page.locator('#c-more').click();
      const got = await page.locator('#c-count').innerText();
      if (!want.test(got)) throw new Error(`${slug}: its count reads "${got}"`);
      await page.screenshot({ path: `${out}/counted-${slug}.png` });
      if (slug === 'luna-moth') continue;
      await page.locator('#c-proof').click();
      await until(page, 'how it was counted', () => document.querySelector('#proof-l a[href="https://doi.org/10.1073/pnas.2501340122"]'));
      await page.locator('#proof-l a[href="https://doi.org/10.1073/pnas.2501340122"]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${out}/counted-${slug}-sources.png` });
    }
  }],
  // from an insect to when a mower catches it: the prairie opens at it, on that day, answers, and leads back
  prairie: ['chromium', PHONE, '?at=41.88,-87.65&date=2026-07-24&insect=monarch', async (page) => {
    await settled(page, 'portrait');
    const here = await page.evaluate(() => location.search);
    await page.locator('#c-more').click();
    await page.locator('#c-prairie').click();
    await page.waitForURL(/prairie\.html/, { waitUntil: 'commit' });
    await page.locator('.scene.ready').waitFor({ timeout: 90000 });
    await until(page, 'the insect it came for', () => document.querySelector('.card.open h2')?.textContent === 'Monarch' && document.querySelector('.date').textContent === 'July 24');
    const says = await page.locator('.says').innerText();
    if (!/all the young of seven of these 20 kinds/.test(says)) throw new Error(`it says "${says}"`);
    await page.locator('.weeks button').click();
    await until(page, 'the best weeks', () => /two of these 20/.test(document.querySelector('.says').textContent));
    await page.locator('.site summary').click();
    await page.locator('.ticks label', { hasText: 'Viceroy' }).click();
    await until(page, 'a site without viceroys', () => /all the young of one of these 19/.test(document.querySelector('.says').textContent));
    await page.locator('.go').click();
    await until(page, 'it is mown', () => window.prairie.state.run === 'after');
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) throw new Error(`the page is ${wide} px too wide`);
    await page.evaluate(axe);
    const wrong = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }).then((r) => r.violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 90)}`)));
    if (wrong.length) throw new Error(wrong.join(' | '));
    await page.screenshot({ path: `${out}/prairie-phone.png` });
    // every season, through every act: a picture that is missing would stop the drawing
    await page.evaluate(() => {
      const { life, stage, state, setDay } = window.prairie;
      window.held = true;
      stage.gl.drawArraysInstanced = () => {}; // all but the graphics card's own part
      for (let day = 1; day <= 365; day += 7) {
        setDay(day);
        for (let k = 0; k < 60; k++) life.step(0.1), k % 6 || stage.draw(0.1);
        state.act = ['high', 'low', 'burn'][day % 3];
        document.querySelector('.go').click();
        for (let k = 0; k < 150; k++) life.step(0.1), stage.draw(0.1);
        if (!stage.finished) throw new Error(`day ${day}: it never ends`);
      }
    });
    await page.locator('.home').click();
    await settled(page, 'portrait');
    if ((await page.evaluate(() => location.search)) !== here) throw new Error('it came back to another place');
  }],
  // every drawing says what it was drawn from, and a picture that cannot be fetched is drawn by our own pen
  drawn: ['chromium', PHONE, `${MADISON}&insect=japanese-beetle`, async (page) => {
    await settled(page, 'portrait');
    await page.locator('#c-more').click();
    await page.locator('#c-proof').click();
    await until(page, 'what it was drawn from', () => /photos of living ones/i.test(document.getElementById('proof-l').textContent) && document.querySelector('#proof-l a[href^="https://"]'));
    await page.screenshot({ path: `${out}/drawn.png` });
    await page.goBack();
    await page.context().route(/\/journal\/drawn\//, (r) => r.abort());
    await page.goto(`${home}?at=41.88,-87.65&date=2026-08-10`);
    await settled(page, 'meadow'); // nothing arrives before it has a drawing
    // the page does the drawing itself where a worker has no canvas (Safari before 16.4), or cannot start
    await page.addInitScript(() => delete window.OffscreenCanvas);
    await page.goto(`${home}?at=41.88,-87.65&date=2026-08-11`);
    await settled(page, 'meadow');
    if (!(await page.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.includes('/byhand-'))))) throw new Error('that was not tried');
    await page.locator('#w-what').click();
    await until(page, 'the list has pictures too', () => {
      const c = document.querySelector('#cast-l canvas');
      return c?.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean);
    });
  }],
  // the season takes the living insect with it: the butterfly folds flat, and its caterpillar comes to life. A beetle's body is a file of its own.
  grown: ['chromium', PHONE, '?at=41.88,-87.65&date=2026-08-10&insect=monarch', async (page) => {
    await settled(page, 'portrait');
    await alive(page);
    await page.evaluate(() => window.journal.store.set({ day: 233 }));
    await until(page, 'the caterpillar comes alive', () => window.journal.scene.life.look === 'young2' && document.querySelector('#creature.up')?.shadowRoot.querySelector('canvas').ariaLabel.startsWith('Monarch caterpillar'));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/caterpillar.png` });
    await page.evaluate(() => window.journal.store.set({ day: 226 }));
    await until(page, 'younger still, it is a drawing', () => window.journal.scene.life.look === 'young1' && !document.querySelector('#creature.on'));
    await page.goto(`${home}?at=41.88,-87.65&date=2026-06-20&insect=seven-spotted-lady-beetle`);
    await settled(page, 'portrait');
    await alive(page);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/beetle.png` });
  }],
  // two fingers closing on it draw the whole meadow back, as they do on a drawing
  shrink: ['chromium', PHONE, `${MADISON}&insect=monarch`, async (page) => {
    await settled(page, 'portrait');
    await alive(page);
    await page.waitForTimeout(600);
    await pinch(page, 195, 300, 200, 170, 260); // a little closed, then opened again: nothing may be left hanging
    await page.keyboard.press('Escape');
    await until(page, 'back to the whole animal', () => !document.body.classList.contains('deep'));
    if ((await state(page)).insect !== null) await page.locator('#back').click();
    await settled(page, 'meadow');
    await page.evaluate(() => window.journal.store.set({ insect: 0 }));
    await settled(page, 'portrait');
    await alive(page);
    await pinch(page, 195, 300, 260, 90);
    await until(page, 'the insect is closed', () => window.journal.store.get().insect === null);
    await until(page, 'and flat again', () => !document.querySelector('#creature.on') && window.journal.scene.insects.every((b) => !b.covered));
  }],
  // the phone's Back button: up from the meadow even while the season still plays, and out of the creature to its card
  back: ['all', PHONE, '?date=2026-12-23', async (page) => {
    await settled(page, 'map');
    await page.locator('#play').click();
    await until(page, 'the season plays', () => window.journal.store.get().day > 62 && window.journal.store.get().day < 300);
    const length = await page.evaluate(() => history.length);
    await page.evaluate(() => document.getElementById('play').classList.contains('on') || Promise.reject(new Error('not playing')));
    const p = await onMap(page, 43.07, -89.4);
    await page.touchscreen.tap(p.x, p.y);
    await until(page, 'going down', () => window.journal.store.get().spot);
    await page.goBack();
    await until(page, 'Back goes up to the map', () => !window.journal.store.get().spot);
    await page.touchscreen.tap(p.x, p.y);
    await settled(page, 'meadow');
    await page.locator('#back').click(); // our own arrow is the same step
    await settled(page, 'map');
    await until(page, 'and leaves nothing to undo', () => !history.state.meadow);
    if ((await page.evaluate(() => history.length)) > length + 1) throw new Error('extra steps in the history');
    await page.goto(`${home}${MADISON}&insect=monarch`);
    await settled(page, 'portrait');
    await deep(page);
    await page.goBack();
    await until(page, 'Back returns to the whole animal', () => !document.body.classList.contains('deep') && !document.getElementById('card').hidden);
    await settled(page, 'portrait');
  }],
  // Quick hands on the Back button, and leaving the page in the middle of things.
  // `hasty` does not go on to another page: Playwright's WebKit crashes on any page left after two quick Backs, a bare JSON file too
  // (tried on GitHub, 23 December 2026).
  hasty: ['all', PHONE, '?date=2026-07-10', async (page) => {
    await monarch(page);
    await deep(page);
    await page.evaluate(() => (history.back(), setTimeout(() => history.back(), 150)));
    await upTo(page, 'two quick Backs reach the map');
  }],
  reloaded: ['chromium', PHONE, `${MADISON}&insect=monarch`, async (page) => {
    await settled(page, 'portrait');
    await deep(page);
    await page.reload();
    await settled(page, 'portrait');
    await until(page, 'a reload starts at the whole animal, with no dead step', () => !history.state.deep);
  }],
  leaving: ['all', PHONE, '?date=2026-07-10', async (page) => {
    await monarch(page);
    await deep(page);
    await anew(page);
  }],
  sooner: ['all', PHONE, '?date=2026-07-10', async (page) => {
    slow = /exo\/species/;
    await monarch(page);
    await page.goBack();
    await upTo(page, 'Back while the creature loads reaches the map');
    await page.waitForTimeout(2500); // it has finished loading
    await upTo(page, 'and it stays away');
    slow = null;
    await anew(page);
  }],
  playing: ['all', PHONE, MADISON, async (page) => {
    await settled(page, 'meadow');
    await page.locator('#play').click();
    await page.locator('#back').click();
    await settled(page, 'map');
    const p = await onMap(page, 43.07, -89.4);
    await page.touchscreen.tap(p.x, p.y);
    await until(page, 'down again', () => window.journal.store.get().spot);
    await page.goBack();
    await upTo(page, 'Back from a playing meadow reaches the map');
    await anew(page);
  }],
  // the label: each blank can be rewritten, and the others stay as they were
  label: ['all', PHONE, MADISON, async (page) => {
    await settled(page, 'meadow');
    const reads = (what, where) =>
      until(page, `the label reads "${what}", "${where}"`, ([a, b]) => document.getElementById('what').textContent === a && new RegExp(b).test(document.getElementById('where').textContent), [what, where]);
    await page.locator('#w-what').click();
    await page.locator('#firsts').click();
    if ((await page.locator('#p-likely > *, #p-rare > *').count()) < 5) throw new Error('the list of firsts is empty');
    await page.locator('#sheet .x').click();
    await page.locator('#w-what').click();
    await page.locator('#w').fill('danaus');
    await page.locator('#cast-l button').first().click();
    await settled(page, 'portrait');
    await reads('Monarch', '^near Madison, WI$');
    await page.locator('#w-where').click();
    await page.locator('#q').fill('dulu');
    await page.locator('#towns button').first().click();
    await reads('Monarch', '^near Duluth, MN$'); // the same insect, somewhere else
    await settled(page, 'portrait');
    await page.locator('#w-where').click();
    await page.locator('#all').click();
    await reads('Monarch', '^Midwest$'); // its whole map
    await settled(page, 'map');
    await until(page, 'the note says where it is likeliest', () => /^Most likely .*Go there/.test(document.getElementById('tip').textContent));
    await page.locator('#tip .act', { hasText: 'Go there' }).click();
    await settled(page, 'portrait');
    await reads('Monarch', '^(near|\\d+ mi)');
    await page.locator('#back').click(); // one step at a time
    await settled(page, 'meadow');
    await reads('All insects', '^(near|\\d+ mi)');
    await page.locator('#back').click();
    await settled(page, 'map');
    await reads('All insects', '^Midwest$');
    if (await page.locator('#back').isVisible()) throw new Error('an arrow that goes nowhere');
    // out of season: the day changes, not the insect
    await page.goto(`${home}?at=43.07,-89.40`);
    await settled(page, 'meadow');
    await page.locator('#w-what').click();
    await page.locator('#w').fill('luna moth');
    await page.locator('#cast-l button').first().click();
    await reads('Luna Moth', 'Madison');
    await until(page, 'at night, on its best day', () => window.journal.store.get().night && window.journal.store.get().day < 338 && /its peak here/.test(document.getElementById('say').textContent));
  }],
  // "Near me" asks only when tapped, says so when it cannot tell, and never puts more than about a kilometer in the link
  near: ['chromium', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    await page.locator('#w-where').click();
    await page.context().grantPermissions(['geolocation']);
    const stand = async (latitude, longitude) => {
      await page.context().setGeolocation({ latitude, longitude });
      await page.locator('#near').click();
    };
    await stand(10, 10);
    await until(page, 'it says it is outside', () => /seven|Midwest|[Oo]utside/.test(document.getElementById('near-say').textContent));
    await page.reload(); // the browser may keep the last place for some minutes
    await settled(page, 'map');
    await page.locator('#w-where').click();
    await stand(41.878113, -87.629799);
    await settled(page, 'meadow');
    await until(page, 'it is Chicago', () => /Chicago/.test(document.getElementById('where').textContent) && /at=41\.\d\d,-87\.\d\d&/.test(location.search));
  }],
  // a slow or broken connection: what was asked for still happens, once, and not after the visitor has moved on
  patience: ['chromium', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    const pick = async (open, field, text, list) => {
      await page.locator(open).click();
      await page.locator(field).fill(text);
      await page.locator(`${list} button`).first().click();
    };
    await page.route(/data\/species\//, (r) => r.abort());
    await pick('#w-what', '#w', 'monarch', '#cast-l');
    await until(page, 'it says the map could not load', () => /did not load/.test(document.getElementById('say').textContent));
    await pick('#w-what', '#w', 'monarch', '#cast-l'); // too soon: this fails as well
    await page.waitForTimeout(300);
    await page.unroute(/data\/species\//);
    await until(page, 'its map comes by itself once there is a connection', () => /^Out in |Arriv/.test(document.getElementById('tip').textContent));
    await page.route(/data\/species\//, (r) => r.abort());
    await pick('#w-what', '#w', 'luna', '#cast-l');
    await until(page, 'it says that this one could not load', () => /did not load/.test(document.getElementById('say').textContent));
    await page.unroute(/data\/species\//);
    await pick('#w-what', '#w', 'luna', '#cast-l');
    await until(page, 'choosing it again loads it', () => /\w/.test(document.getElementById('tip').textContent));
    await page.locator('#back').focus();
    await page.keyboard.press('Enter');
    await until(page, 'the keyboard goes on from the label', () => document.activeElement.id === 'w-what');

    slow = /data\/(place|cell)\//;
    await pick('#w-where', '#q', 'dulu', '#towns');
    await pick('#w-what', '#w', 'monarch', '#cast-l');
    await settled(page, 'portrait');
    if (!/Monarch.*Duluth/s.test(await page.locator('#title').textContent())) throw new Error('the insect chosen on the way was forgotten');
    slow = null;

    await page.evaluate(() => (navigator.geolocation.getCurrentPosition = (found) => (window.found = () => found({ coords: { latitude: 41.88, longitude: -87.63 } }))));
    await page.locator('#w-where').click();
    await page.locator('#near').click();
    await page.keyboard.press('Escape');
    await page.locator('#w-where').click();
    await page.evaluate(() => window.found());
    if (!(await page.locator('#find').isVisible()) || !/Duluth/.test(await page.locator('#where').textContent())) throw new Error('a late answer took the visitor away');
  }],
  // the night side of the map, and an evening when radar saw mayflies: the same label, line and arrow
  hours: ['all', PHONE, '?at=43.07,-89.40&date=2026-07-14', async (page) => {
    let asked = 0;
    // a dry month but for the fourteenth from noon to six: 17 to 23 o'clock in Greenwich
    await page.route('**/v1/archive*', (route) => {
      asked++;
      if (!/latitude=43&longitude=-89.5/.test(route.request().url())) throw new Error('the weather is asked for a place that is not rounded');
      const time = Array.from({ length: 31 * 24 }, (_, k) => Date.UTC(2026, 6, 1, k) / 1000);
      const all = (v) => time.map(() => v);
      const rain = time.map((t) => (t >= Date.UTC(2026, 6, 14, 17) / 1000 && t <= Date.UTC(2026, 6, 14, 23) / 1000 ? 4 : 0));
      return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { hourly: { time, temperature_2m: all(75), precipitation: rain, cloud_cover: all(20), wind_speed_10m: all(5) } } });
    });
    await settled(page, 'meadow');
    await until(page, 'the sun has come to its arc', () => document.body.classList.contains('dial') && document.getElementById('sun').getAnimations().length === 0);
    if (asked) throw new Error('the weather was asked for before anyone chose an hour');
    const clock = () => page.evaluate(() => [...document.getElementById('clock').children].map((e) => e.textContent).join(', '));
    const reads = (what, words) => // the words by the sun, and in the message what they were instead
      until(page, what, (w) => new RegExp(w).test([...document.getElementById('clock').children].map((e) => e.textContent).join(', ')), words).catch(async (e) => {
        throw new Error(`${e.message} (it says "${await clock()}")`);
      });
    const to = async (x) => {
      const [sx, sy] = await middle(page, '#sun');
      await page.mouse.move(sx, sy);
      await page.mouse.down();
      for (let k = 1; k <= 5; k++) await page.mouse.move(sx + ((x - sx) * k) / 5, sy);
      await page.mouse.up();
    };
    await to(110); // a quarter past eight
    await reads('the hour stands beside the sun', '^8:\\d0 am, 75°F$');
    await until(page, 'the address has the hour', () => /hour=8/.test(location.search)).catch((e) => { throw new Error(`${e.message} (${page.url()})`); });
    await until(page, 'butterflies are about', () => window.journal.scene.here.length > 20);
    const morning = await page.evaluate(() => window.journal.scene.here.length);
    await to(170);
    await reads('it rains in the afternoon', 'pm, 75°F, heavy rain$');
    await until(page, 'and most of them sit it out', (n) => window.journal.scene.here.length < n / 1.5, morning);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/hours.png` });
    await to(250);
    await until(page, 'past the evening it is night', () => document.getElementById('what').textContent === 'Night insects' && document.body.classList.contains('night') && /hour=2/.test(location.search));
    await page.reload();
    await settled(page, 'meadow');
    await reads('a link keeps the hour', 'pm');
    await page.locator('#sun').click();
    await until(page, 'a tap brings back the plain day', () => !window.journal.store.get().night && window.journal.store.get().hour === null);
    await page.locator('#sun').focus();
    await page.keyboard.press('ArrowRight');
    await until(page, 'the arrow keys move the sun, not the season', () => window.journal.store.get().hour === 13.5 && Math.round(window.journal.store.get().day) === 195);
    return `${morning} out in the morning; ${await clock()}`;
  }],
  night: ['all', PHONE, '?date=2026-07-10', async (page) => {
    await settled(page, 'map');
    await page.locator('#sun').click();
    await until(page, 'three glows on a dark map', () => document.querySelectorAll('.glow.on').length === 3 && document.getElementById('what').textContent === 'Night insects');
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/night.png` });
    await page.locator('.glow.on', { hasText: '2014' }).click();
    await until(page, 'that evening runs', () => /^Jul 20, 2014, \d+:\d\d pm$/.test(document.getElementById('date').textContent) && document.getElementById('play').classList.contains('on') && /evening=karx/.test(location.search));
    const at = await page.locator('#date').textContent();
    await until(page, 'its clock moves', (was) => document.getElementById('date').textContent !== was, at);
    await page.locator('#play').click();
    await page.locator('#ribbon').focus();
    await page.keyboard.press('Home');
    const first = await page.locator('#date').textContent();
    await page.keyboard.press('ArrowRight');
    await until(page, 'the arrow keys move it by a sweep', (was) => document.getElementById('date').textContent !== was, first);
    if ((await state(page)).day !== 191) throw new Error('the season moved with the evening');
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/evening.png` });
    await page.reload();
    await until(page, 'its link opens it', () => /^Jul 20, 2014/.test(document.getElementById('date')?.textContent));
    await page.locator('#back').click();
    await until(page, 'back on the night map', () => window.journal.store.get().night && !window.journal.store.get().evening && document.querySelectorAll('.glow.on').length === 3);
    await settled(page, 'map');
    const p = await onMap(page, 43.07, -89.4);
    await page.touchscreen.tap(p.x, p.y);
    await settled(page, 'meadow');
    if (!(await state(page)).night) throw new Error('day broke on the way down');
  }],
  turn: ['all', PHONE, MADISON, async (page) => {
    await settled(page, 'meadow');
    for (const [width, height] of [[844, 390], [320, 568], [820, 1180]]) {
      await page.setViewportSize({ width, height });
      await until(page, 'the grid is laid again', (w) => window.journal.view().w === w, width);
      await settled(page, 'meadow');
      const { bad, names } = await overlaps(page);
      if (bad.length || names < 3) throw new Error(`${width}x${height}: ${names} names; ${bad.join('; ')}`);
      await page.screenshot({ path: `${out}/turn-${width}.png` });
    }
  }],
  access: ['chromium', { ...PHONE, reducedMotion: 'reduce' }, '?date=2026-12-23', async (page) => {
    await settled(page, 'map');
    const day = (await state(page)).day;
    const found = [];
    const look = async (where) => {
      await page.evaluate(axe);
      const r = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }));
      for (const v of r.violations) found.push(`${where}: ${v.id} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')})`);
    };
    await look('map');
    await page.locator('#w-where').click();
    await page.locator('#find .how').click();
    await look('about');
    await page.keyboard.press('Escape');
    await page.locator('#w-what').click();
    await until(page, 'the insects are listed', () => document.querySelectorAll('#cast-l canvas').length > 5);
    await look('insects');
    await page.keyboard.press('Escape');
    await page.locator('#w-where').click();
    await look('places');
    await page.keyboard.press('Escape');
    if ((await state(page)).day !== day) throw new Error('the season plays although less motion was asked for');
    await page.goto(home + MADISON);
    await settled(page, 'meadow');
    await look('meadow');
    await page.goto(`${home}?at=43.07,-89.40`);
    await settled(page, 'meadow');
    await look('winter');
    await page.goto(`${home}?date=2026-07-10&tree=root`);
    await until(page, 'the tree', () => document.querySelectorAll('#tree-names button').length > 1);
    await look('tree');
    await page.locator('#w-what').click();
    await page.locator('#w').fill('silphium');
    await page.locator('#risk-l button').click();
    await page.locator('#tip .act', { hasText: 'Search guide' }).click();
    await until(page, 'the guide', () => document.querySelectorAll('#guide-names .on').length > 2);
    await look('guide');
    await page.goto(`${home}?date=2026-07-10&night=1`);
    await until(page, 'the glows', () => document.querySelectorAll('.glow.on').length === 3);
    await look('night');
    await page.goto(`${home}?evening=karx-2014-07-20`);
    await until(page, 'the evening', () => /pm$/.test(document.getElementById('date').textContent));
    await look('evening');
    if (found.length) throw new Error(found.join('; '));
  }],
};

// ---- who runs what ----
// Chromium draws without a graphics card on GitHub, so its checks take 20 minutes or more: four jobs share them. Two are the `fine` jobs. The
// other two are the desktop jobs of Firefox and WebKit, done in 2 minutes by themselves: `npm run desktop` ends with `spare`, which gives them
// their part in Chromium and does nothing anywhere else.
const COST = { label: 136, counted: 120, prairie: 110, shrink: 80, back: 88, enough: 84, link: 77, creature: 73, access: 67, wheel: 66, night: 63, patience: 60 }; // seconds there; the rest take about 40
const HEAD_START = [330, 330, 80, 80]; // what each job has already done by then
const [shard, shards] = (process.env.SHARD ?? '1/1').split('/').map(Number);
const wanted = process.argv[3];
const spare = wanted === 'spare';
const part = spare ? { firefox: 2, webkit: 3 }[process.env.ENGINES] : shards > 1 ? shard - 1 : null; // null: all of them
if (spare && part === undefined) process.exit(0);
if (shards > 2) throw new Error('scripts/journal.mjs: share the checks out again, over more jobs');
const engines = spare ? ['chromium'] : (process.env.ENGINES ?? 'chromium,webkit').split(',').filter((e) => !wanted || e === wanted);
if (engines.length && !existsSync('dist/journal/index.html')) execSync('npx vite build', { stdio: 'inherit' }); // some jobs build only the one-file page
/** The checks of one part: the longest first, each to whoever has the least to do. */
function share(names) {
  const load = [...HEAD_START];
  const cost = (name) => COST[name] ?? 40;
  const mine = names.toSorted((a, b) => cost(b) - cost(a)).filter((name) => {
    const to = load.indexOf(Math.min(...load));
    load[to] += cost(name);
    return to === part;
  });
  return new Set(part === null ? names : mine);
}
for (const engine of engines) {
  const browser = await pw[engine].launch(
    engine === 'chromium' ? { executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {},
  );
  const mine = share(Object.keys(checks).filter((name) => ['all', engine].includes(checks[name][0])));
  for (const [name, [, options, query, steps]] of Object.entries(checks)) {
    if (process.env.ONLY ? process.env.ONLY !== name || !['all', engine].includes(checks[name][0]) : !mine.has(name)) continue;
    // no offline worker unless it is what is tested: it would answer in place of the test's broken connection
    const context = await browser.newContext({ deviceScaleFactor: 1, serviceWorkers: ['worker', 'first'].includes(name) ? 'allow' : 'block', ...options });
    await context.addInitScript(calendar);
    const page = await context.newPage();
    const errors = [];
    // WebKit now and then refuses the addresses of pictures already in memory (blob:). Exo then asks for them by their own (exo.js,
    // `texture`), and the checks still wait for the insect to come alive.
    // It also reports what a page had asked for when it was left (goto), as a script error whose text starts in the middle of the address.
    const wasLeft = (e) => engine === 'webkit' && /\/localhost:\d+\/\S+ due to access control checks\.?$/.test(e.message);
    page.on('pageerror', (e) => !wasLeft(e) && errors.push(e.message));
    const isBlob = (m) => /^Cannot load blob:/.test(m.text()) || /\.webp\?v=\w+ due to access control checks/.test(m.text());
    page.on('console', (m) => m.type() === 'error' && !isBlob(m) && !(['offline', 'patience', 'worker', 'first', 'drawn'].includes(name) && /Failed to load|ERR_FAILED|access control/.test(m.text())) && errors.push(m.text()));
    const began = Date.now();
    let memory = '';
    const watch = existsSync('/proc/self/status') ? setInterval(() => (memory = biggest()), 1000) : 0;
    try {
      sent = drawn = 0;
      slow = null;
      await page.goto(home + query);
      await until(page, 'the page is ready', () => document.body.classList.contains('ready'));
      const note = await steps(page);
      if (errors.length) throw new Error(errors.join(' | '));
      console.log(`ok   ${engine} ${name}${note ? `: ${note}` : ''} (${((Date.now() - began) / 1000).toFixed(0)} s${memory})`);
    } catch (e) {
      problems.push(`${engine} ${name}: ${e.message} ${errors.join(' | ')}${memory}`);
      console.log(`FAIL ${problems.at(-1)}`);
    }
    clearInterval(watch);
    await page.screenshot({ path: `${out}/${engine}-${name}.png` }).catch(() => {});
    await context.close();
  }
  await browser.close();
}
server.close();
if (problems.length) {
  console.error(`${problems.length} failed`);
  process.exit(1);
}
