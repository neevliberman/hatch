// Offline support, so Hatch opens from a phone's home screen with no signal (and loads faster on a second visit).
// Not bundled: vite.config.ts copies this to dist/sw.js at build time, filling in VERSION (a hash of every built
// file and of this template), HOME (the home page's shell) and FORECAST (the forecast map's). A new deploy changes VERSION, which installs a fresh
// cache. The new worker waits until every old tab has closed (no skipWaiting), so a page left open across a deploy
// keeps the cache its bundles came from; then the old cache is dropped.
const VERSION = '__VERSION__';
// The home page's map comes with it, by the address the page asks for it (src/core/files.ts). VERSION is renewed at deploy.
const HOME = [...__HOME__, ...['map.bin', 'base.json'].map((f) => `journal/data/${f}?v=${VERSION}`)];
const FORECAST = __FORECAST__;
const CACHE = `hatch-${VERSION}`;

// Only whole, same-origin answers are worth keeping (a 206 partial response can't be cached at all).
const keepable = (res) => res.status === 200 && res.type === 'basic';
const store = (key, res) => caches.open(CACHE).then((c) => c.put(key, res)).catch(() => {});

self.addEventListener('install', (e) => {
  // The bundles and fonts (assets/) are named after their contents, so the copies the page has just downloaded are the
  // right ones: take them from the browser's HTTP cache rather than download all ~500 KB a second time. The rest (the
  // page, manifest, tab icons) keep their names across deploys, and that cache may still hold the previous deploy's for
  // ~10 minutes: 'no-cache' asks the server first, and an unchanged file comes back as a few bytes of "not modified".
  e.waitUntil(Promise.all([caches.open(CACHE), hadForecast()]).then(([c, had]) => c.addAll([...HOME, ...(had ? FORECAST : [])].map(fresh))));
});
// Someone who had the forecast map offline keeps it across a deploy. It is the only page that needs deck.gl, and that also tells a
// cache from when it was the home page.
const hadForecast = async () => {
  for (const name of await caches.keys())
    if (name.startsWith('hatch-') && (await (await caches.open(name)).keys()).some((r) => r.url.includes('/assets/deck-'))) return true;
  return false;
};
const fresh = (u) => new Request(u, { cache: /^assets\/|\?v=/.test(u) ? 'default' : 'no-cache' });

// The forecast map (src/main.ts) says when it is open: from then on it works offline too, even if this was its first visit.
self.addEventListener('message', (e) => {
  if (e.data !== 'forecast') return;
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      const has = await Promise.all(FORECAST.map((u) => c.match(u)));
      await c.addAll(FORECAST.filter((_, k) => !has[k]).map(fresh));
    }).catch(() => {}),
  );
});

// While this worker waited, the page may already have been this deploy's, and the old worker kept its data files
// ("...?v=<this VERSION>", src/core/files.ts) in the old cache: move those over before that cache goes, or they would be
// missing offline.
const retire = async (old) => {
  const from = await caches.open(old);
  const mine = (await from.keys()).filter((r) => new URL(r.url).search === `?v=${VERSION}`);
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
