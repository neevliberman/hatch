// Offline support, so Hatch opens from a phone's home screen with no signal (and loads faster on a second visit).
// Not bundled: vite.config.ts copies this to dist/sw.js at build time, filling in VERSION (a hash of every built
// file and of this template), HOME (the home page's shell) and FORECAST (the forecast map's). A new deploy changes VERSION, which installs a fresh
// cache. The new worker waits until every old tab has closed (no skipWaiting), so a page left open across a deploy
// keeps the cache its bundles came from; then the old cache is dropped.
const VERSION = 'e4919f9e4d2e';
// The home page's map comes with it, by the address the page asks for it (src/core/files.ts). VERSION is renewed at deploy.
const HOME = [...["./","favicon-32.png","favicon.svg","manifest.webmanifest","assets/InstrumentSerif-DGrY7Whw.woff2","assets/InstrumentSerif-Italic-Dv3QvL_F.woff2","assets/index-C7FkhX7a.json","assets/journal-CY7PfTPZ.css","assets/journal-CYctjW4c.js","assets/journal-bloom-CW0o7yDc.js","assets/journal-guide-BqfswbBs.js","assets/journal-sound-FR0HjfUk.js","assets/journal-studio-BdS6se_d.js","assets/journal-studio-hides-DJuNDNQ5.js","assets/journal-studio-stages-Bbgz3QTV.js","assets/journal-tree-CwsU8Cqz.js","assets/shared-MYIwpBpw.js","assets/shared-draw-DEVm8ivP.js"], ...['map.bin', 'base.json'].map((f) => `journal/data/${f}?v=${VERSION}`)];
const FORECAST = ["forecast.html","assets/act-BCxQ4BST.js","assets/atkinson-hyperlegible-latin-400-normal-DkNVnBZC.woff2","assets/atkinson-hyperlegible-latin-700-normal-Bz-_-Akr.woff2","assets/atlas-yGK5rh2T.js","assets/atlasLayer-CMRyXQpO.js","assets/beetle-BesQzD5s.js","assets/bodies-kNE81Rxz.js","assets/cast-CxoCWluK.js","assets/caveat-latin-600-normal-CJUXBzPi.woff2","assets/crawler-ClNCm2wy.js","assets/deck-12oxz81z.js","assets/firefly-CJQQTDa4.js","assets/flies-DSOQTqju.js","assets/flight-C7YsD1I0.js","assets/forecast-74-xyoOE.css","assets/forecast-DfKRghYB.js","assets/frontLayer-BJfxnVoA.js","assets/h3-6W3MNt59.js","assets/japanese-beetle-CLALrllJ.js","assets/japaneseBeetle-BAH2YV_O.js","assets/jointed-CwaOC8u7.js","assets/jumper-gPiMQyQY.js","assets/land-vTDa84C_.js","assets/monarch-DGNhJsun.js","assets/oneGeneration-DetI8mVQ.js","assets/redAdmiral-F7-CKrwp.js","assets/replay-data-D3dh01Zt.js","assets/scorecard-DJ4hjfRD.js","assets/settle-CYK1bRcv.js","assets/synth-CPtyCKls.js","assets/treeOfLife-ByUZu2v9.js","assets/walker-BZkgjw04.js"];
// Code kept once it has been fetched: the 3D creatures, the radar, the drawing code of browsers whose workers have no canvas (byhand).
const LATER = ["assets/byhand-DQ1KQOf_.js","assets/byhand-life-C987CjM1.js","assets/byhand-winter-COT6KiWt.js","assets/creature-BCuIDBhQ.js","assets/journal-exo-DN8REdR0.js","assets/journal-exo-beetle-hxmg3AhR.js","assets/journal-exo-crawler-CC1p7eLI.js","assets/journal-exo-flies-Cr12Y9bq.js","assets/journal-exo-jointed-BLHnYQ4a.js","assets/journal-exo-jumper-DOQxDZ1l.js","assets/prairie-BXz0uwVG.css","assets/prairie-D8h00zz5.js","assets/radar-layer-BFK-ZTAo.js","assets/radarReplay-D9x8Wqqw.css","assets/radarReplay-DmDRpjHl.js","assets/shaders-nnPDNOLa.js"];
const CACHE = `hatch-${VERSION}`;

// Only whole, same-origin answers are worth keeping (a 206 partial response can't be cached at all).
const keepable = (res) => res.status === 200 && res.type === 'basic';
const store = (key, res) => caches.open(CACHE).then((c) => c.put(key, res)).catch(() => {});

self.addEventListener('install', (e) => {
  // The bundles and fonts (assets/) are named after their contents, so the copies the page has just downloaded are the
  // right ones: take them from the browser's HTTP cache rather than download all ~500 KB a second time. The rest (the
  // page, manifest, tab icons) keep their names across deploys, and that cache may still hold the previous deploy's for
  // ~10 minutes: 'no-cache' asks the server first, and an unchanged file comes back as a few bytes of "not modified".
  e.waitUntil(Promise.all([caches.open(CACHE), had('/assets/deck-'), had('/assets/byhand')]).then(([c, forecast, byhand]) =>
    c.addAll([...HOME, ...(forecast ? FORECAST : []), ...(byhand ? LATER.filter((f) => f.includes('byhand')) : [])].map(fresh))));
});
// Someone who had the forecast map offline keeps it across a deploy. It is the only page that needs deck.gl, and that also tells a
// cache from when it was the home page. The same goes for a browser that draws by hand: without that code its meadows are bare.
const had = async (what) => {
  for (const name of await caches.keys())
    if (name.startsWith('hatch-') && (await (await caches.open(name)).keys()).some((r) => r.url.includes(what))) return true;
  return false;
};
const fresh = (u) => new Request(u, { cache: /^assets\/|\?v=/.test(u) ? 'default' : 'no-cache' });

// The forecast map (src/main.ts) says when it is open: from then on it works offline too, even if this was its first visit.
self.addEventListener('message', (e) => {
  // On a first visit this worker starts after the page has fetched its first files. The page names them, and they are kept too (from the
  // browser's HTTP cache, mostly), so one visit is enough to open the same meadow without a signal.
  if (Array.isArray(e.data)) {
    const mine = e.data.filter((u) => new URL(u, location.href).origin === location.origin);
    e.waitUntil(
      caches.open(CACHE).then((c) => Promise.allSettled(mine.map(async (u) => {
        const res = (await c.match(u)) ? null : await fetch(u);
        if (res && keepable(res)) await c.put(u, res);
      }))).catch(() => {}),
    );
    return;
  }
  if (e.data !== 'forecast') return;
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      const has = await Promise.all(FORECAST.map((u) => c.match(u)));
      await c.addAll(FORECAST.filter((_, k) => !has[k]).map(fresh));
    }).catch(() => {}),
  );
});

// While this worker waited, the page may already have been this deploy's, and the old worker kept its data files
// ("...?v=<this VERSION>", src/core/files.ts) in the old cache, with any code fetched on the way:
// move those over before that cache goes, or they would be missing offline.
const retire = async (old) => {
  const from = await caches.open(old);
  const mine = (await from.keys()).filter((r) => new URL(r.url).search === `?v=${VERSION}` || LATER.some((f) => r.url.endsWith(`/${f}`)));
  await Promise.all(mine.map(async (r) => store(r, await from.match(r))));
  await caches.delete(old);
};
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('hatch-') && k !== CACHE).map(retire)))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // The page itself: network first, so a new deploy shows up at once; the cached copy when offline.
    // Query strings (?date=, ?at=) all map to the one cached page. Any other page here (forecast.html; exo/, which also
    // opens in a frame inside that one) keeps its own copy, never Hatch's place.
    const home = new URL('./', location.href).pathname;
    const key = url.pathname === home || url.pathname === `${home}index.html` ? './' : url.pathname;
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (keepable(res)) e.waitUntil(store(key, res.clone()));
          return res;
        })
        .catch(() => caches.match(key).then((hit) => hit ?? Response.error())),
    );
    return;
  }
  if (/\/live\/(latest|scorecard)\.json$/.test(url.pathname)) {
    // This season's live forecast and its scorecard change every night: network first, the last copy only when offline.
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (keepable(res)) e.waitUntil(store(url.pathname, res.clone()));
          return res;
        })
        .catch(() => caches.match(url.pathname).then((hit) => hit ?? Response.error())),
    );
    return;
  }
  // Everything else (hashed bundles, fonts, icons, the finer hexagons fetched on zoom): cache first, and keep what
  // the network returns. The cache is per deploy, so nothing outlives the build it came from.
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ??
        fetch(req).then((res) => {
          if (keepable(res)) e.waitUntil(store(req, res.clone()));
          return res;
        }),
    ),
  );
});
