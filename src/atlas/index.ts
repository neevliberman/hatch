/**
 * The Atlas's species list, on its own so the species picker can load it without the network (src/atlas/atlas.ts).
 */
import type { Brood, Due } from '../core/layer';
import { versioned } from '../core/files';

/** One test against the species' own calendar: 1 the network beat it, 0 tied, -1 lost, null not tested. */
export type Result = 1 | 0 | -1 | null;

/** One output of the network: a species (or, last, every other insect). */
export interface AtlasSpecies {
  i: number;
  name: string;
  common: string | null;
  order: string | null;
  family: string | null;
  genus: string | null;
  /** Training records. */
  n: number;
  taxon: number | null;
  photo: string | null;
  credit: string | null;
  /** Its top share in any cell on any day of a typical year: the top of its colour scale. */
  peak: number;
  /** Its track record against its own calendar (pipeline/atlas/track_record.py): [2026, its photos, Wisconsin and
   * Minnesota 2026 (states it never saw), their photos]. Each result 1 beat, 0 tied, -1 lost, null not tested (its
   * count then 0). Absent when neither was tested. */
  rec?: [Result, number, Result, number];
  /** A published long-term count trend (pipeline/atlas/ohio_published.py): [source, % per year, its 95% interval low
   * and high, sites, years]. Source "oh": Ohio butterfly monitoring 1996-2016 (TREND_SOURCES). Absent for most. */
  trend?: [string, number, number, number, number, number];
  /** GBIF's name for the records, when the Atlas shows iNaturalist's instead (pipeline/atlas/reconcile.py). A link
   * made with the old name's key still opens it. */
  gbif?: string;
  /** The iNaturalist species the records hold, when GBIF's one species is two of iNaturalist's (reconcile.py). */
  taxa?: number[];
  /** Other Latin names search finds it by ("Satyrodes eurydice"). */
  aka?: string[];
  /** The row shown in this one's place (its index): GBIF split one iNaturalist species into two outputs of the network,
   * and only the other is listed (reconcile.py). A link to this one opens that one. */
  into?: number;
}

/** Whether a species is listed (search, browse, the strips): every row but one shown under another (`into`). */
export const listed = (s: Pick<AtlasSpecies, 'into'>) => s.into === undefined;
/** For the strips' picks: whether row i of the species list is one shown under another (never one of the n picked). */
export const unlistedIn = (species: readonly Pick<AtlasSpecies, 'into'>[] | null) => (i: number) => !!species?.[i] && !listed(species[i]!);

/** Where a species' `trend` comes from: the line's label, its credit and the link. */
export const TREND_SOURCES: Record<string, { label: string; note: string; credit: string; creditLine: string; href: string }> = {
  oh: {
    label: 'Ohio trend, 1996–2016',
    note: 'Past, Ohio only; not today’s status.',
    credit: 'Ohio Lepidopterists / Wepprich et al. 2019',
    creditLine: 'Ohio butterfly trends, 1996–2016: Ohio Lepidopterists’ volunteer monitoring, trends from Wepprich et al. 2019, PLoS ONE (data CC0).',
    href: 'https://doi.org/10.1371/journal.pone.0216270',
  },
};

/** A trend's % per year as written: whole numbers, one decimal under 1 (never a bare 0), a true minus sign. species.json
 * stores each value already rounded this way (ohio_published.py shown()), so this never rounds twice. */
export const pctWord = (v: number) => {
  const a = Math.abs(v);
  const t = a >= 1 ? String(Math.round(a)) : a.toFixed(a >= 0.05 ? 1 : 2);
  return `${v < 0 ? '−' : '+'}${t}`;
};

/** A species' trend in a few words: "−7%/yr (likely −11 to −2)" when its interval keeps clear of 0, else "no clear
 * trend". */
export const trendWords = ([, pct, lo, hi]: NonNullable<AtlasSpecies['trend']>) =>
  lo > 0 || hi < 0 ? `${pctWord(pct)}%/yr (likely ${pctWord(lo)} to ${pctWord(hi)})` : 'no clear trend';

/**
 * The year whose real warmth ships (ahead-YEAR.bin), and whose photos are set against the network (seen-YEAR). main's
 * own files are 2026's; from March on, the weekly rebuild (pipeline/atlas/weekly.py) lays the current year's over them
 * on the site, with a year.json naming it. loadAtlasYear() reads that (loadIndex, and so loadAtlas, wait for it), so
 * every use after the species list loads sees the year the files are for. A live binding: read it, never copy it early.
 */
export let ATLAS_YEAR = 2026;
/** About ATLAS_YEAR's files (year.json): still coming in ("so far"), and the last day of real warmth in ahead-YEAR.bin
 * (day of year, the forecast included; the year runs as typical after it), or null when the file holds it all season. */
export const atlasYearInfo: { soFar: boolean; warmThrough: number | null } = { soFar: false, warmThrough: null };
let yearLoad: Promise<number> | null = null;
/** year.json's year (the files' own), fetched once; a missing or odd file keeps the built-in year. */
export function loadAtlasYear(): Promise<number> {
  yearLoad ??= json<{ year?: unknown; so_far?: unknown; warm_through?: unknown }>('year.json').then((f) => {
    const y = f?.year;
    if (typeof y === 'number' && Number.isInteger(y) && y >= 2026 && y <= 2100) {
      ATLAS_YEAR = y;
      atlasYearInfo.soFar = f?.so_far === true;
      const w = f?.warm_through;
      atlasYearInfo.warmThrough = typeof w === 'number' && w >= 1 && w <= 365 ? w : null;
    }
    return ATLAS_YEAR;
  });
  return yearLoad;
}

/** First and last day of year the ribbon covers, and its step (export.py SEASON, STEP). */
export const SEASON = [60, 304] as const;
export const STEP = 4;
const STEPS = Math.floor((SEASON[1] - SEASON[0]) / STEP) + 1;

export const atlasUrl = (f: string) => versioned(`${import.meta.env.BASE_URL}atlas/${f}`);
export const json = <T>(f: string): Promise<T | null> =>
  fetch(atlasUrl(f)).then((r) => (r.ok ? (r.json() as Promise<T>) : null)).catch(() => null);

/**
 * True while the page is navigating away (a reload, a link). Its loads are cut off then, and a load started in their
 * place is refused by WebKit and logged as a script error ("Fetch API cannot load … due to access control checks.").
 * Set on beforeunload: WebKit cuts the loads off right after it, and pagehide comes only once the page's own handlers
 * have already reacted. Cleared when the page shows again (back/forward cache), or a second later if the page is still
 * here (a navigation that never happened, such as a download link).
 */
let leaving = false;
let stayed = 0;
if (typeof addEventListener === 'function') {
  const leave = () => {
    leaving = true;
    clearTimeout(stayed);
    stayed = setTimeout(() => (leaving = false), 1000) as unknown as number;
  };
  addEventListener('beforeunload', leave);
  addEventListener('pagehide', leave);
  addEventListener('pageshow', () => ((leaving = false), clearTimeout(stayed)));
}
/**
 * A file fetched once and shared by every caller; `load` resolves null when it fails. A failure is dropped, so the next
 * call fetches afresh, except while the page is leaving: then the call resolves null without fetching.
 */
export function fetchOnce<T>(load: () => Promise<T | null>): () => Promise<T | null> {
  let p: Promise<T | null> | null = null;
  return () => {
    if (!p && leaving) return Promise.resolve(null);
    return (p ??= load().then((v) => (v === null && (p = null), v)));
  };
}

/** season.bin, fetched once (null when missing). */
const loadSeasons = fetchOnce(() =>
  fetch(atlasUrl('season.bin'))
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .catch(() => null)
    .then((b) => (b ? new Uint8Array(b) : null)),
);
/** A day counts as in a species' season when its expected photos are at least this share of its best day's, so a
 * smaller spring brood counts, not just the bigger summer one. One rule for the map's "Coming out near you" line
 * (atlasLayer's dueHere) and the watch list's chips (seasonDues). */
export const DUE_SHARE = 1 / 20;
/** Runs of a season this close (steps below the line between them, 8 days) are one brood with a dip, not two. */
const BROOD_GAP = 2;
/** A run must hold at least this share of the season's photos to be a brood of its own: less is a stray tail. */
const BROOD_MASS = 0.12;
/**
 * A species' seasons from its curve sampled every STEP days from SEASON[0] (any scale): the runs of steps at or above
 * DUE_SHARE of the curve's top, runs at most BROOD_GAP steps apart merged into one, and runs holding under BROOD_MASS
 * of the curve's photos left out (the top's own run always stays). Each brood's peak is its own top. The outer span
 * (first start, last end, the top's peak) carries them as `broods`, so a countdown waits for the next brood, not the
 * next spring. Null when the curve is empty.
 */
export function seasonsOf(curve: ArrayLike<number>): Due | null {
  let pk = 0, total = 0;
  for (let k = 0; k < curve.length; k++) {
    total += curve[k]!;
    if (curve[k]! > curve[pk]!) pk = k;
  }
  if (!(curve[pk]! > 0)) return null;
  const lim = curve[pk]! * DUE_SHARE;
  const runs: [number, number][] = [];
  for (let k = 0; k < curve.length; k++) {
    if (curve[k]! < lim) continue;
    let e = k;
    while (e + 1 < curve.length && curve[e + 1]! >= lim) e++;
    const last = runs[runs.length - 1];
    if (last && k - last[1] - 1 <= BROOD_GAP) last[1] = e;
    else runs.push([k, e]);
    k = e;
  }
  const day = (k: number) => SEASON[0] + k * STEP;
  const broods: Brood[] = [];
  for (const [a, e] of runs) {
    let top = a, mass = 0;
    for (let k = a; k <= e; k++) {
      mass += curve[k]!;
      if (curve[k]! > curve[top]!) top = k;
    }
    if (mass >= total * BROOD_MASS || (a <= pk && pk <= e)) broods.push({ start: day(a), peak: day(top), end: day(e) });
  }
  return { start: broods[0]!.start, peak: day(pk), end: broods[broods.length - 1]!.end, broods };
}
/** Species i's typical-year curve in season.bin (STEPS bytes), or null when out of range. */
const typical = (b: Uint8Array, i: number) => (i >= 0 && i < b.length / (2 * STEPS) ? b.subarray(i * 2 * STEPS, i * 2 * STEPS + STEPS) : null);
/**
 * Each species' typical season, Midwest-wide, from season.bin's typical curves (seasonsOf: the same rule as the map's
 * own line). The function returns null for a species with no curve; the promise resolves null when the file is missing.
 */
export async function seasonDues(): Promise<((i: number) => Due | null) | null> {
  const b = await loadSeasons();
  if (!b) return null;
  return (i) => {
    const c = typical(b, i);
    return c ? seasonsOf(c) : null;
  };
}
/**
 * How far into its season every species is on a day: its expected photos over the map that day, as a share of its
 * own best day (0-1; season.bin, the same curves as each species' time bar). `year`: ATLAS_YEAR's own season, else a
 * typical year's. Fetched once, for the tree of life's "out now" glow, without the network.
 */
export async function outOn(doy: number, year: boolean): Promise<Float32Array | null> {
  const b = await loadSeasons();
  if (!b) return null;
  const n = b.length / (2 * STEPS);
  if (doy < SEASON[0] || doy > SEASON[1]) return new Float32Array(n); // winter: the curves stop at the season's edges
  const x = Math.min(STEPS - 1, Math.max(0, (doy - SEASON[0]) / STEP));
  const j = Math.min(STEPS - 2, Math.floor(x));
  const f = x - j;
  return Float32Array.from({ length: n }, (_, i) => {
    const at = (i * 2 + (year ? 1 : 0)) * STEPS + j;
    return (b[at]! * (1 - f) + b[at + 1]! * f) / 255;
  });
}

/** Training records a species needs before its season curve is trusted as a "flies with" match. */
export const TWIN_MIN_RECORDS = 500;
/** The tie-breaker toward often-photographed species, per tenfold records (about 0.02 across the whole list). */
const TWIN_NUDGE = 0.01;
/**
 * The species whose typical Midwest season (season.bin's typical curves, as seasonDues) best matches species `i`'s: overlap
 * of the two peak-scaled curves (sum of the smaller over sum of the larger, so timing, width and a second brood all count),
 * plus a tie-breaker (TWIN_NUDGE) toward species people actually photograph. Leaves out the species' own
 * genus and keeps one per genus, so near-twin congeners don't fill the row. Best first; empty for a species with no curve.
 */
export function pickTwins(b: Uint8Array, species: readonly Pick<AtlasSpecies, 'i' | 'name' | 'genus' | 'n' | 'into'>[], i: number, n = 3): number[] {
  const rows = b.length / (2 * STEPS);
  if (!(i >= 0 && i < rows)) return [];
  const at = (j: number) => j * 2 * STEPS;
  // season.bin scales each species by its top over both halves (typical and ATLAS_YEAR), so the typical half can peak
  // below 255: each typical curve is rescaled to its own top first.
  const top = (j: number) => {
    let m = 0;
    for (let k = 0; k < STEPS; k++) m = Math.max(m, b[at(j) + k]!);
    return m;
  };
  const a = at(i);
  const ta = top(i);
  if (!ta) return [];
  const genus = (s: Pick<AtlasSpecies, 'name' | 'genus'>) => s.genus ?? s.name.split(' ')[0]!;
  const self = species.find((s) => s.i === i);
  const scored: [number, number, string][] = [];
  for (const s of species) {
    if (s.i === i || s.n < TWIN_MIN_RECORDS || !listed(s) || !(s.i >= 0 && s.i < rows)) continue;
    const c = at(s.i);
    const tc = top(s.i);
    if (!tc) continue;
    let lo = 0, hi = 0;
    for (let k = 0; k < STEPS; k++) {
      const x = b[a + k]! / ta, y = b[c + k]! / tc;
      lo += Math.min(x, y);
      hi += Math.max(x, y);
    }
    if (lo) scored.push([s.i, lo / hi + TWIN_NUDGE * Math.log10(s.n), genus(s)]);
  }
  scored.sort((p, q) => q[1] - p[1] || p[0] - q[0]);
  const seen = new Set(self ? [genus(self)] : []);
  const out: number[] = [];
  for (const [j, , g] of scored) {
    if (seen.has(g)) continue;
    seen.add(g);
    out.push(j);
    if (out.length >= n) break;
  }
  return out;
}
/** pickTwins over season.bin, fetched once; null when the file is missing. */
export async function loadTwins(species: readonly AtlasSpecies[], i: number, n = 3): Promise<number[] | null> {
  const b = await loadSeasons();
  return b ? pickTwins(b, species, i, n) : null;
}

/** The ?species= key for a species: its scientific name, lower case, hyphens ("papilio-glaucus"). */
export const atlasKey = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
/** The Atlas species a ?species= key names: by its name, else by its GBIF name (a link from before reconcile.py renamed
 * it); a row shown under another (`into`) gives that one. */
export function atlasByKey(species: readonly AtlasSpecies[], key: string): AtlasSpecies | undefined {
  const s = species.find((x) => atlasKey(x.name) === key) ?? species.find((x) => !!x.gbif && atlasKey(x.gbif) === key);
  return s?.into !== undefined ? species[s.into] : s;
}

/** A year's biggest surprises (pipeline/atlas/seen.py): species index and a few words, "2.0×", "3%", "11 d late". */
export interface Surprise {
  i: number;
  note: string;
}
let surprising: Promise<{ year: number; list: Surprise[] } | null> | null = null;
/** The year's surprises for the species picker, from seen-YEAR.json. Fetched once; null when missing. */
export function loadSurprises(year: number): Promise<{ year: number; list: Surprise[] } | null> {
  surprising ??= json<{ species: [number, number, number | null, number | null][]; surprises?: number[] }>(`seen-${year}.json`).then((f) =>
    f?.surprises
      ? {
          year,
          list: f.surprises.map((i) => {
            const [, , r, d] = f.species[i]!;
            const note = r !== null ? (r < 1 ? `${Math.max(1, Math.round(r * 100))}%` : `${r < 9.95 ? r.toFixed(1) : Math.round(r)}×`) : `${Math.abs(d ?? 0)} d ${(d ?? 0) > 0 ? 'early' : 'late'}`;
            return { i, note };
          }),
        }
      : ((surprising = null), null),
  );
  return surprising;
}

/** The species whose season ran furthest off its calendar: [species index, days early (negative: late)], biggest gap first. */
export type OffSchedule = [number, number][];
/** Photos a species needs expected before its timing is worth ranking. */
export const OFF_MIN_EXPECTED = 50;
/** The n species with the largest |days| among those with at least OFF_MIN_EXPECTED photos expected (seen-YEAR.json rows). */
export function pickOffSchedule(rows: readonly (readonly [number, number, number | null, number | null])[], n = 10, skip: (i: number) => boolean = () => false): OffSchedule {
  const out: OffSchedule = [];
  rows.forEach((r, i) => {
    if (!skip(i) && r[1] >= OFF_MIN_EXPECTED && r[3] !== null && r[3] !== 0) out.push([i, r[3]]);
  });
  return out.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]) || a[0] - b[0]).slice(0, n);
}
type SeenRows = [number, number, number | null, number | null][];
type SeenFile = { last_day: number; species: SeenRows };
let seenFiling: Promise<SeenFile | null> | null = null;
/** seen-YEAR.json, fetched once for the off-schedule and quiet strips; null when missing. */
const seenFile = (year: number): Promise<SeenFile | null> =>
  (seenFiling ??= json<SeenFile>(`seen-${year}.json`).then((f) => (f?.species ? f : ((seenFiling = null), null))));
/** The year's most off-schedule species for the species picker, from seen-YEAR.json. Null when missing. */
export function loadOffSchedule(year: number, n = 10): Promise<OffSchedule | null> {
  return Promise.all([seenFile(year), loadIndex()]).then(([f, s]) => (f ? pickOffSchedule(f.species, n, unlistedIn(s)) : null));
}
/** Photos a species needs expected before a shortfall is worth ranking, and how far below expected counts as quiet. */
export const QUIET_MIN_EXPECTED = 100;
export const QUIET_BELOW = 0.6;
/**
 * The seen counts are research-grade iNaturalist photos only, and a photo takes weeks to months to reach that: a species
 * whose typical season peaks this close to the file's last day has had too little time for its identifications, and
 * reads quiet when it is only waiting (2026: species peaking in the last six weeks ran a median 0.83 of expected and were
 * twice as often under QUIET_BELOW as those peaking earlier). Those are left out of the quiet strip.
 */
export const QUIET_LATE_DAYS = 42;
/** A quiet species: its index and the photos it had (of those expected). */
export type Quiet = { i: number; seen: number; expected: number };
/** The n species with the fewest photos against expected: at least QUIET_MIN_EXPECTED expected, ratio outside chance and
 * under QUIET_BELOW, and not `late` (a species whose identifications are still coming in). */
// Near zero (under 5% of expected) is almost always a periodical brood's off-year or a data gap, not a quiet year.
export function pickQuiet(rows: readonly (readonly [number, number, number | null, number | null])[], n = 10, late: (i: number) => boolean = () => false, skip: (i: number) => boolean = () => false): Quiet[] {
  const out: Quiet[] = [];
  rows.forEach((r, i) => {
    if (r[1] >= QUIET_MIN_EXPECTED && r[2] !== null && r[2] < QUIET_BELOW && r[0] >= r[1] * 0.05 && !late(i) && !skip(i)) out.push({ i, seen: r[0], expected: Math.round(r[1]) });
  });
  return out.sort((a, b) => a.seen / a.expected - b.seen / b.expected || b.expected - a.expected || a.i - b.i).slice(0, n);
}
/** The year's quietest species for the species picker, from seen-YEAR.json, leaving out those with a typical brood
 * (season.bin, seasonsOf) peaking within QUIET_LATE_DAYS of its last day. Null when missing; without season.bin none
 * are left out. */
export function loadQuiet(year: number, n = 10): Promise<Quiet[] | null> {
  return Promise.all([seenFile(year), loadSeasons(), loadIndex()]).then(([f, b, s]) => {
    if (!f) return null;
    const late = (i: number) => {
      const c = b && typical(b, i);
      const d = c && seasonsOf(c);
      return !!d && d.broods!.some((r) => r.peak > f.last_day - QUIET_LATE_DAYS); // any brood, not just the biggest
    };
    return pickQuiet(f.species, n, late, unlistedIn(s));
  });
}
/** "9 d early" / "4 d late". */
export const offNote = (days: number) => `${Math.abs(days)} d ${days > 0 ? 'early' : 'late'}`;

let index: Promise<AtlasSpecies[] | null> | null = null;
/** The species list (the last row, "other", left out). Fetched once. */
export function loadIndex(): Promise<AtlasSpecies[] | null> {
  index ??= Promise.all([json<AtlasSpecies[]>('species.json'), loadAtlasYear()]).then(([s]) => (s ? s.slice(0, -1) : ((index = null), null)));
  return index;
}
