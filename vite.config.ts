import { defineConfig, type Plugin } from 'vite';
import packReplay from './scripts/pack-replay.mjs';
import leanDeps from './scripts/lean-deps.mjs';
import packBasemap from './scripts/pack-basemap.mjs';
import { loaderHtml } from './src/ui/loader';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

// Writes dist/sw.js (the offline service worker, src/sw.js) once everything else is built. Its version is a hash of
// every file in dist/ and of the template, so any change at all, code or data, rolls out a fresh cache. The precache lists are the
// two pages' shells: the page, its bundles and fonts, the manifest and the tab icons. The finer hexagons (~2 MB) are cached as viewed. The
// home-screen icons (icons/, ~57 KB) are left out: a phone fetches them once, when it installs the app, and keeps its own copy.
function serviceWorker(): Plugin {
  let outDir = 'dist';
  let template = 'src/sw.js';
  return {
    name: 'hatch-sw',
    apply: 'build',
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir);
      template = resolve(c.root, 'src/sw.js');
    },
    closeBundle() {
      const walk = (dir: string): string[] =>
        readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
      const files = walk(outDir).map((f) => relative(outDir, f).split(sep).join('/')).filter((f) => f !== 'sw.js').sort();
      const src = readFileSync(template, 'utf8');
      const hash = createHash('sha256').update(src);
      // Not the nightly live forecast: the worker fetches it network-first, so a new night needn't replace the whole cache.
      for (const f of files.filter((f) => !f.startsWith('live/'))) hash.update(f).update(readFileSync(join(outDir, f)));
      // Two shells. The home page's is kept for everyone. The forecast map's (forecast.html, ~500 KB more) only once someone opens it.
      // Neither has the prairie, the radar replay's code, the 3D creature's or the page's own drawing code: few need them, so they are
      // cached when they are fetched, like their data.
      const isLater = (f: string) => /^assets\/(prairie|radar|journal-exo|byhand|creature|shaders)/.test(f);
      const code = files.filter((f) => /^assets\//.test(f) && !isLater(f));
      const ofHome = (f: string) => /^assets\/(index|journal|shared|InstrumentSerif)/.test(f);
      const home = ['./', ...files.filter((f) => /^(manifest\.webmanifest|favicon[^/]*)$/.test(f)), ...code.filter(ofHome)];
      const forecast = ['forecast.html', ...code.filter((f) => !ofHome(f))];
      const version = hash.digest('hex').slice(0, 12);
      // Each page's own build, which it asks for its data files by (src/core/files.ts).
      for (const name of ['index.html', 'forecast.html', 'prairie.html']) {
        const page = join(outDir, name);
        const html = readFileSync(page, 'utf8');
        if (!html.includes('<meta name="hatch-build" content=""')) throw new Error(`${name} has no hatch-build meta to stamp`);
        writeFileSync(page, html.replace('<meta name="hatch-build" content="', `$&${version}`));
      }
      const sw = src
        .replace('__VERSION__', version)
        .replace('__HOME__', JSON.stringify(home))
        .replace('__FORECAST__', JSON.stringify(forecast))
        .replace('__LATER__', JSON.stringify(files.filter(isLater)));
      writeFileSync(join(outDir, 'sw.js'), sw);
    },
  };
}

// Terser with two passes squeezes deck.gl about 2% smaller than the default esbuild minifier (~11 KB gzipped in the
// one-file build); the build takes ~10 s longer.
const TERSER = { compress: { passes: 2 }, format: { comments: false } };

// Libraries and data change far less often than the app's own code. In their own files (each named by a hash
// of its contents) a returning visitor's browser keeps them across deploys and re-downloads only what changed,
// instead of one ~430 KB file every time anything changes. They also download in parallel.
const chunkOf = (id: string): string | undefined => {
  if (id.includes('/node_modules/h3-js/')) return 'h3';
  // The one deck layer only the radar replay uses (src/radar/radarReplay.ts, a chunk of its own): loaded with it.
  if (/\/@deck\.gl\/layers\/dist[^/]*\/bitmap-layer\//.test(id)) return 'radar-layer';
  if (/\/node_modules\/(@deck\.gl|@luma\.gl|@math\.gl|@loaders\.gl|@probe\.gl|mjolnir\.js|earcut|gl-matrix)\//.test(id)) return 'deck';
  // The few lines both pages need, in a file of their own: left to itself the bundler puts them in with deck.gl, and the
  // pencil-and-ink page would download all of that for them.
  if (id.includes('vite/preload-helper') || id.includes('vite/modulepreload-polyfill') || id.endsWith('/src/core/files.ts')) return 'shared';
  // A few lines the journal and the prairie (prairie.html) both draw with, so that the prairie does not fetch the whole journal.
  if (/\/src\/journal\/(rules\/maths|gl\/gl)\.ts$/.test(id)) return 'shared-draw';
  // The pencil-and-ink page, and its 3D creature, which loads when one is picked up.
  const plan = /\/src\/journal\/creature\/exo\/(jointed|bodies|flies|beetle|crawler|jumper)\.js$/.exec(id); // bodies other than a butterfly's, each for a few species
  if (plan) return `journal-exo-${plan[1] === 'bodies' ? 'jointed' : plan[1]}`; // bodies.js holds the shapes jointed.js builds, flies.js those of flies
  if (id.includes('/src/journal/creature/exo/') && id.endsWith('.js')) return 'journal-exo';
  // The drawing code. Its worker (src/journal/art/studio.ts) has a copy of its own; the page fetches this one only where that cannot run.
  if (id.endsWith('/src/journal/art/hides.ts')) return 'byhand-winter';
  if (id.includes('/src/journal/art/stages')) return 'byhand-life';
  if (/\/src\/journal\/art\/(easel|insects|bodies|wings)\.ts$/.test(id)) return 'byhand';
  // The two drawings that cover everything, each opened by a tap.
  if (id.endsWith('/src/journal/ui/tree.ts') || id.includes('/src/journal/kin/')) return 'journal-tree';
  if (id.endsWith('/src/journal/ui/guide.ts')) return 'journal-guide';
  if (id.includes('/src/journal/bloom/')) return 'journal-bloom'; // plants with a body, under an open insect
  // Sounds, once asked for (ui/ear.ts).
  if (/\/src\/journal\/sound\/(chorus|voices|hear|mixer|forge)/.test(id)) return 'journal-sound';
  if (id.includes('/src/journal/')) return 'journal';
  if (id === '\0hatch-packed-replay') return 'replay-data'; // src/data/luna-replay.json, see scripts/pack-replay.mjs
  return undefined;
};

// The loading caterpillar is drawn with the About panel's pen code at build time and written into the page, so it
// shows before any script has arrived. Shared with the one-file build.
export const loader = (): Plugin => ({ name: 'hatch-loader', transformIndexHtml: (html) => html.replace('<!-- loader -->', loaderHtml()) });

// A Content-Security-Policy for the deployed page. GitHub Pages cannot send headers, so it rides in a <meta> tag. It
// is the second lock behind escaping: even if some outside text slipped into the page as markup, the browser would
// refuse to run it, refuse to load code from anywhere but this site, and refuse to send data to any host except the
// ones Hatch really reads (iNaturalist, Open-Meteo). The one inline script (the light/dark flash guard) is allowed by
// its hash, not by 'unsafe-inline'. Multi-file build only: the one-file build inlines its whole bundle.
function csp(): Plugin {
  return {
    name: 'hatch-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`);
        const policy = [
          `default-src 'self'`,
          `script-src 'self' ${hashes.join(' ')} 'wasm-unsafe-eval'`,
          `style-src 'self' 'unsafe-inline'`,
          `img-src 'self' data: blob: https:`, // iNaturalist photos live on several hosts; images cannot run code
          `font-src 'self' data:`,
          `connect-src 'self' data: https://api.inaturalist.org https://api.open-meteo.com https://archive-api.open-meteo.com`,
          `worker-src 'self' blob:`,
          `frame-src 'self'`,
          `object-src 'none'`,
          `base-uri 'self'`,
          `form-action 'self'`,
        ].join('; ');
        return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n  <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
      },
    },
  };
}

// Normal multi-file build -> dist/. Relative base so it works under any sub-path (GitHub Pages etc.).
export default defineConfig({
  base: './',
  plugins: [leanDeps(), packReplay(), packBasemap(), serviceWorker(), loader(), csp()],
  build: {
    outDir: 'dist',
    target: 'es2022',
    // deck.gl alone is ~1.1 MB minified (~320 KB gzipped): expected (scripts/budget.mjs caps the one-file build).
    chunkSizeWarningLimit: 1500,
    minify: 'terser',
    terserOptions: TERSER,
    rollupOptions: { input: ['index.html', 'forecast.html', 'prairie.html'], output: { manualChunks: chunkOf } },
  },
  worker: {
    format: 'es',
    rollupOptions: { output: { entryFileNames: 'assets/journal-studio-[hash].js', chunkFileNames: 'assets/journal-studio-[name]-[hash].js' } },
  },
  define: { __BASEMAP__: true, __HATCH_SW__: 'true' },
});
