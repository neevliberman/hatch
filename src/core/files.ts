/**
 * Where the page finds a data file that keeps its name across deploys (public/: atlas/, basemap/, fine/, species/...).
 * Each is asked for with the page's own build in the address ("atlas/species.json?v=ab12..."), so a page never
 * gets a file kept from an earlier deploy.
 *
 * Why: the offline worker (src/sw.js) serves these files from its cache, and a new worker waits until every old tab
 * has closed. The page itself always comes fresh from the network, so without the stamp a visitor who reloads after a
 * deploy ran new code on the last deploy's data, for as long as that tab lived. Analogy: a library card with the
 * edition on it, so asking for the new edition never hands you the old one from the returns shelf.
 *
 * vite.config.ts writes the stamp into index.html, scripts/atlas-overlay.mjs renews it when the weekly Atlas data
 * goes on top. No stamp (the dev server, the one-file build, Node) = the plain address.
 */
const build = typeof document === 'undefined' ? '' : (document.querySelector<HTMLMetaElement>('meta[name="hatch-build"]')?.content ?? '');

export const versioned = (path: string) => (build ? `${path}?v=${build}` : path);

/** A public/ file's full address. */
export const fileUrl = (path: string) => versioned(typeof document === 'undefined' ? path : new URL(path, document.baseURI).href);
