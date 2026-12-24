import { H3HexagonLayer } from '@deck.gl/geo-layers';
import { mothInk, onTheme, palette } from '../theme';
import { ScatterplotLayer } from '@deck.gl/layers';
import { DataFilterExtension, FillStyleExtension, type FillStyleExtensionProps } from '@deck.gl/extensions';
import { cellToLatLng, latLngToCell } from 'h3-js';
import { GRID_RES } from '../core/grid';
import { dayOfYear, TimeAxis, type TimeSpec } from '../core/timeAxis';
import type { CaveatCard, Due, Explainer, HatchLayer, LegendSpec, OffSeasonNote, ProbeCard, SeasonProfile, SpotStory } from '../core/layer';
import { MOTH_ART, restingSketch } from '../ui/sketch';
import { countdownParts } from '../ui/countdown';
import mark from '../marks/moth.svg';
import {
  APPROXIMATE,
  bandOf,
  data,
  doyToMs,
  firstBroodCount,
  LIVE,
  SECOND_BROOD,
  setLiveSightings,
  sightingsFor,
  UNCONFIRMED,
  TYPICAL,
  type Mode,
  type Sighting,
} from './lunaData';
import { animating, hexFade, ripples } from './motion';
import { fineDays, fineLevel, fineManifest, forgetFine, KEEP_SEASONS, liveFineDays, parentOf, RELEASE_MS, remember, RETRY_MS, type FineLevel } from './fineData';
import { makeFront } from './front';
import { dueOf, qSeason, isAsleep, isBusy, MIDWEST_MARGIN, onPaper, stageAt, stageCounts, STAGES, type Stage } from './stages';
import { isStale, seasonOver, type Live } from './liveData';
import { MOTH_NIGHT_NOTE, mothNightLine } from './activity';
import { modelChecks, windowCheck } from './replayData';
import { peakCalendar, typicalPeak, vsNormalLine } from './vsNormal';

/** Adults live about a week, so each sighting glows for this many days, fading as it ages. */
export const GLOW_DAYS = 10;
/**
 * Finer hexagons as you zoom in: res 4 (~45 km across) for the whole region, res 5 (~17 km) from FINE_ZOOM[5],
 * res 6 (~6 km) from FINE_ZOOM[6]. Each switch happens when the new hexes are ~10-15 px across, about as big as the
 * res-4 hexes look on the whole-Midwest view. Coming back out switches HYSTERESIS later, so a zoom that hovers on
 * a threshold doesn't flicker between levels.
 */
export const FINE_ZOOM: Record<number, number> = { 5: 6.4, 6: 7.9 };
const HYSTERESIS = 0.3;
/** A finer level only goes on screen once the zoom has asked for it this long (not mid fly-to or mid pinch). */
export const SETTLE_MS = 300;
/**
 * Phones draw res 5 with one instanced hexagon shape, as res 6 always is: true polygons for ~3,900 cells cost
 * memory that iOS can answer by dropping the whole WebGL context (a blank map).
 */
export const COARSE = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
/** Spatial holdout (learn IL/IN/OH, test WI/MN): only claimed when the shipped model's own numbers show a pass. */
/** Strip-years in luna's WI/MN holdout (pipeline/fit/RESULT.md: 8 band-years, 7 at 45-49 °N); its file predates
 * model.holdout_band_years. */
const HOLDOUT_BAND_YEARS = 8;
const hoHeat = data.model?.holdout_mae?.heat;
const hoCal = data.model?.holdout_mae?.cal;
const holdoutPass = Number.isFinite(hoHeat) && Number.isFinite(hoCal) && hoHeat! < hoCal!;
/** Year used to put dates on the "typical year" axis. Any non-leap year works. */
const TYPICAL_AXIS_YEAR = 2025;

export const STAGE_LABEL: Record<Stage, string> = {
  'not yet': 'not yet',
  starting: 'starting',
  peak: 'peak',
  'winding down': 'winding down',
  over: 'first wave over',
};

/** stageAt for a finer level's packed days (5 bytes per cell, day of year minus 60, 255 = never). */
function stageAtBytes(days: Uint8Array, i: number, doy: number): Stage {
  const d = doy - 60;
  const q = (k: number) => days[i * 5 + k]!;
  if (q(0) === 255 || d < q(0)) return 'not yet';
  if (q(1) === 255 || d < q(1)) return 'starting';
  if (q(3) === 255 || d < q(3)) return 'peak';
  if (q(4) === 255 || d < q(4)) return 'winding down';
  return 'over';
}
const bytesToQ = (days: Uint8Array, i: number) =>
  [0, 1, 2, 3, 4].map((k) => (days[i * 5 + k] === 255 ? null : days[i * 5 + k]! + 60));

type RGBA = [number, number, number, number];
// The stage colours and why they are what they are: palette.stages in theme.ts.
const STAGE_COLOR: Record<Stage, RGBA> = palette.stages;
// One object for every render, so deck.gl doesn't rebuild the pattern each playback frame. The 12px tile is drawn
// at 1:1: a shrunken tile blurs thin lines and loses their contrast.
export const STRIPE_MAPPING = { stripes: { x: 0, y: 0, width: 12, height: 12 } };
let stripeAtlas: HTMLCanvasElement | null = null;
export const stripes = () => {
  if (stripeAtlas) return stripeAtlas;
  const c = Object.assign(document.createElement('canvas'), { width: 12, height: 12 });
  const g = c.getContext('2d')!;
  g.strokeStyle = '#fff';
  g.lineWidth = 1.5; // thin lines: the doubt is there, but it doesn't outshout the forecast
  // Three strokes so the diagonal tiles without seams.
  for (const o of [-12, 0, 12]) {
    g.beginPath();
    g.moveTo(o, 12);
    g.lineTo(o + 12, 0);
    g.stroke();
  }
  return (stripeAtlas = c);
};
const css = (c: RGBA) => `rgb(${c[0]},${c[1]},${c[2]})`;

const dotColor = (s: Sighting): RGBA => {
  const c = s.flags & APPROXIMATE ? palette.rough : s.flags & SECOND_BROOD ? palette.second : palette.moth;
  return s.flags & UNCONFIRMED ? [c[0], c[1], c[2], 150] : c;
};

const fmtDoy = (year: number, doy: number) =>
  new Date(doyToMs(year, Math.round(doy))).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** Luna's nightly forecast, once public/live/latest.json has loaded (null: no live mode). Every other species keeps its
 * own (src/layers/oneGeneration.ts) and passes it to modeLabel / replayTimeSpec. */
let live: Live | null = null;
export const setLive = (l: Live | null) => {
  live = l;
  setLiveSightings(l?.sightings ?? []);
};

/** The season menu's words for a mode; `L`: the species' live forecast (luna's by default). */
export const modeLabel = (mode: Mode, L: Live | null = live) =>
  mode === TYPICAL
    ? `all years, ${data.years[0]}-${data.years[data.years.length - 1]}`
    : mode === LIVE
      ? // A season rebuilt after the fact is just that year ("2026"); a nightly one is "2026 live".
        `${L?.season ?? 'this year'}${L?.backfill ? '' : ' live'}${L?.stub ? ' (sample data)' : ''}`
      : mode;

/**
 * Scrub 1 Apr - 30 Sep, starting on `month` (0-based) / `day`, so switching years keeps the calendar date.
 * Live mode starts on the last day of observed weather unless a day is given, and marks it on the scrubber;
 * `now` decides whether the nightly file looks late.
 */
export function replayTimeSpec(mode: Mode, month?: number, day?: number, now = Date.now(), L: Live | null = live): TimeSpec {
  const live = L;
  if (mode === LIVE && live) {
    const y = live.season;
    return {
      // Same 1 Apr - 30 Sep as the replays: before April no hexagon has started, so a March start would open on an empty
      // map. A file from before 1 Apr makes the whole track forecast (src/ui/scrubber.ts).
      start: Date.UTC(y, 3, 1),
      end: Date.UTC(y, 8, 30),
      stepMs: TimeAxis.DAY,
      initial: month === undefined ? live.asOf : Date.UTC(y, month, day ?? 1),
      asOf: { at: live.asOf, stale: isStale(live, now), over: seasonOver(live, now) },
    };
  }
  month ??= 5;
  day ??= 10;
  const year = mode === TYPICAL ? TYPICAL_AXIS_YEAR : Number(mode);
  return {
    start: Date.UTC(year, 3, 1),
    end: Date.UTC(year, 8, 30),
    stepMs: TimeAxis.DAY,
    initial: Date.UTC(year, month, day),
    label:
      mode === TYPICAL
        ? (ms) => `${new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })} (all years)`
        : undefined,
  };
}

/** The live window's check on a fresh season (interval.checked.season, pipeline/fit/CALIBRATION.md), or null. */
function seasonCheck(): string | null {
  const ss = data.interval?.checked?.season;
  if (!ss) return null;
  const upTo = new Date(`${ss.as_of}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return `Tried on ${ss.year} with weather only up to ${upTo}, the window caught the real peak in ${ss.peak[0]} of ${ss.peak[1]} strips. Some had already peaked.`;
}

/** The live-mode card at the top of the About panel: how this year's map is made, in plain words. */
export function liveNotice(L: Live): { title: string; bullets: string[] } {
  const f = (ms: number) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const src = (s: string) => (s ? ` (${s})` : '');
  return {
    title: `${L.season}${L.backfill ? '' : ' live'}: how it works`,
    bullets: [
      ...(L.stub ? ['Test data, not a real forecast.'] : []),
      ...(L.backfill ? [`Rebuilt after the season${Number.isFinite(L.generated) ? `, on ${f(L.generated)},` : ''} as the nightly forecast would have run. Not updated.`] : []),
      `Real weather up to ${f(L.asOf)}${src(L.sources.observed)}, ${L.forecastThrough !== null && L.forecastThrough > L.asOf ? `then the 7-day forecast${src(L.sources.forecast)}, ` : ''}then each past year\u2019s weather replayed from there${src(L.sources.after)}. Each is one way the season could go.`,
      'Colors use the middle of those runs. "Peak likely" adds their spread and the model\u2019s past misses: wide early, narrower as real weather arrives.',
      `Days after ${f(L.asOf)} are forecast (paler on the time bar).${L.backfill ? '' : ` Updated nightly${Number.isFinite(L.generated) ? `, last on ${f(L.generated)}` : ''}.`}`,
      `Model ${L.model.id} is frozen for the season. Sightings check it, never tune it.`,
    ],
  };
}

/**
 * The slider's season ribbon for a species, one value per day of the replay's range in `year`: the share of map hexagons
 * at each stage, sightings per day (smoothed over a week, so a quiet day doesn't read as a gap in the wave), and a note
 * on the busiest day of each named wave.
 */
export function seasonProfile(
  forecast: (number | null)[][],
  seen: Sighting[],
  day: (s: Sighting) => number,
  year: number,
  /** Each wave's note, which sightings belong to it, and a colour for a wave the forecast leaves out (washed in that
   * colour under the sightings line, so the ribbon shows it was seen, not forecast). */
  waves: [string, (s: Sighting) => boolean, string?][],
): SeasonProfile {
  // The same days the slider spans (replayTimeSpec), so day i of the ribbon sits under step i of the slider.
  const { start, end } = replayTimeSpec(String(year));
  const d0 = dayOfYear(start);
  const n = Math.round((end - start) / TimeAxis.DAY) + 1;
  // Solid colours, as the see-through map colours look on paper (the same as the key's swatches): the ribbon paints
  // each band over the next (no seams where they meet), which would mix see-through ones.
  const bands = STAGES.map((s) => ({ color: onPaper(STAGE_COLOR[s]), share: Array<number>(n).fill(0) }));
  // O(hexes + days): each hexagon adds +1 to a stage from the day it starts and -1 from the day the next stage starts
  // (the same chain as stageAt: a missing quantile ends it), then a running sum gives each day's count.
  const diff = STAGES.map(() => new Float64Array(n + 1));
  const at = (doy: number) => Math.min(n, Math.max(0, Math.ceil(doy - d0)));
  for (const q of forecast) {
    const [q05, q25, , q75, q95] = q;
    let from = 0;
    let k = 0;
    for (const edge of [q05, q25, q75, q95]) {
      if (edge == null) break;
      const to = Math.max(from, at(edge));
      diff[k]![from]! += 1;
      diff[k]![to]! -= 1;
      from = to;
      k++;
    }
    diff[k]![from]! += 1;
    diff[k]![n]! -= 1;
  }
  const w = 1 / Math.max(1, forecast.length);
  diff.forEach((d, k) => {
    let run = 0;
    for (let i = 0; i < n; i++) bands[k]!.share[i] = (run += d[i]!) * w;
  });
  const perDay = (keep: (s: Sighting) => boolean) => {
    const h = Array<number>(n + 6).fill(0);
    for (const s of seen) {
      const i = day(s) - d0;
      if (keep(s) && i >= 0 && i < n) for (let k = 0; k < 7; k++) h[i + k]! += 1 / 7;
    }
    return h.slice(3, n + 3);
  };
  const notes = waves.flatMap(([text, keep]) => {
    const h = perDay(keep);
    const at = h.indexOf(Math.max(...h));
    return h[at]! > 0 ? [{ at, text }] : [];
  });
  const seenOnly = waves.flatMap(([, keep, color]) => (color ? [{ color, seen: perDay(keep) }] : []));
  return { bands, seen: perDay(() => true), notes, ...(seenOnly.length ? { seenOnly } : {}) };
}

/** The map's first-frame wash for the hexagons `ids`: colour `c` of hexagon `i`, `wash` ms after the first frame
 * (map.ts), fading in over 600 ms, the northernmost starting 300 ms after the southernmost. */
export function washer(ids: string[]): (i: number, c: RGBA, wash: number) => RGBA {
  let north: number[] | null = null; // 0 at the south edge, 1 at the north; worked out when first needed
  return (i, c, wash) => {
    if (!north) {
      const lat = ids.map((id) => cellToLatLng(id)[0]);
      const lo = Math.min(...lat);
      const hi = Math.max(...lat);
      north = lat.map((y) => (y - lo) / (hi - lo || 1));
    }
    return [c[0], c[1], c[2], c[3] * Math.min(1, Math.max(0, (wash - north[i]! * 300) / 600))];
  };
}

/** Mean absolute error of the heat forecast and the calendar over the shipped band-year scores. */
export function scoreSummary(year?: number) {
  const rows = data.scores.filter((r) => year === undefined || r.year === year);
  const mae = (f: (r: (typeof rows)[number]) => number) => rows.reduce((a, r) => a + f(r), 0) / Math.max(1, rows.length);
  return {
    n: rows.length,
    heat: mae((r) => (Math.abs(r.heat_onset - r.obs_onset) + Math.abs(r.heat_peak - r.obs_peak)) / 2),
    calendar: mae((r) => (Math.abs(r.cal_onset - r.obs_onset) + Math.abs(r.cal_peak - r.obs_peak)) / 2),
    rows,
  };
}

export interface LunaLayer extends HatchLayer {
  mode(): Mode;
  setMode(mode: Mode): void;
  /** The day's map in one sentence, for screen readers: how many hexagons are at each stage, and moths seen. */
  summary(t: number): string;
  /** Resolution of the hexagons on screen now (4, 5 or 6). */
  res(): number;
  /** True when the small hexagons on screen show this season's own days (false for big hexagons, or mid switch). */
  fineCurrent?(): boolean;
  /** The hexagon the card describes at lngLat, at the resolution on screen (null outside the map). */
  cellAt(lngLat: [number, number]): string | null;
  /** Sightings the season menu counts for a mode (the species' words.countedAs). */
  seasonCount(mode: Mode): number;
  /** The real calendar's next season, or that it is on now (ui/countdown.ts). */
  countdown(now: number): [string, string];
  /** This season's live forecast for the species, once loaded (null: no live mode for it). */
  live(): Live | null;
  /** Attach the live forecast once it arrives (species loaded before the live file). */
  setLive?(live: Live): void;
  /** The season menu's choices, when not the replay years (an Atlas species: a typical year and the year shipped). */
  seasons?(): Mode[];
  /** Its own time range for a mode, when not replayTimeSpec's (an Atlas species spans its own months). */
  timeSpec?(mode: Mode, month?: number, day?: number): TimeSpec;
  /** The [month, day] its season peaked in a mode: in a year of photos, when they did (an early or late year's own
   * peak); null when unknown. */
  peak?(mode: Mode): Promise<[number, number] | null>;
  /** "Coming out near you": its season at a place, from the live forecast while there is one, else a typical year. */
  due?(lngLat: [number, number], now: number): Due | null;
  /** "Warm the spring": rerun the season with every spring day `degF` warmer (negative: cooler); 0 is as it was. */
  setWarmth?(degF: number): void;
  /** What the warmth does to it, e.g. "about 6 days earlier" (empty at 0). */
  warmthNote?(): string;
  /** An Atlas species' expected share of insect photos at a place on a day ("1 in 300", or null when hardly expected),
   * how many records it learned from, and whether that is too few to trust closely (its fine print's "rough"; the
   * radar replay's line, main.ts). Null outside the map. */
  expected?(lngLat: [number, number], t: number): { oneIn: string | null; records: number; rough: boolean } | null;
}

interface FineCell {
  id: string;
  i: number;
  seen: boolean;
}
interface Shown {
  level: FineLevel;
  data: FineCell[];
  unseen: FineCell[];
}

/** onData: called when finer hexes finish loading or the level on screen changes (the map should redraw). */
export function createLunaLayer(initial: Mode = TYPICAL, onData: () => void = () => {}): LunaLayer {
  let mode = initial;
  let shown = sightingsFor(mode);
  const profiles = new Map<Mode, SeasonProfile>(); // the ribbon depends only on the mode (and the colours)
  onTheme(() => profiles.clear());
  const cellIndex = new Map(data.cells.map((c, i) => [c, i] as const));
  const cells = data.cells.map((id, i) => ({ id, i, seen: data.seen[i] === 1 }));
  const isLive = () => mode === LIVE && live !== null;
  const yearOf = () => (mode === TYPICAL ? TYPICAL_AXIS_YEAR : isLive() ? live!.season : Number(mode));
  const forecast = () => (isLive() ? live!.median : (data.forecast[mode] ?? data.forecast[TYPICAL]!)) as ((number | null)[] | null)[];
  const filterExt = [new DataFilterExtension({ filterSize: 1 })];

  const unseen = cells.filter((c) => !c.seen);
  const front = makeFront(data.cells, 'luna-front');
  // An ink ring spreads from each moth on the day it is seen, while playing.
  const rings = ripples<Sighting>('luna-ripples', (s) => [s.lng, s.lat], () => palette.dotRim);
  let sleepNote: OffSeasonNote | undefined;
  const cellColor = (i: number, doy: number): RGBA => STAGE_COLOR[stageAt(forecast()[i], doy)];
  // Today's sightings, which breathe while paused (map.ts). Cached per day and season.
  let fresh = { key: '', list: [] as Sighting[] };
  const newest = (doy: number) => {
    const key = `${doy}|${mode}`;
    if (fresh.key !== key) fresh = { key, list: shown.filter((s) => (mode === TYPICAL ? s.pdoy : s.doy) === doy) };
    return fresh.list;
  };
  const washed = washer(data.cells);

  // ---- finer levels: the level the zoom asks for, what has loaded, and what is on screen
  let wantRes = 4;
  let wantSince = 0;
  let shownRes = 4;
  /** The days drawn last at shownRes: kept on screen while a season switch loads its own, so the map doesn't flash coarse. */
  let shownDays: Uint8Array | null = null;
  const shown5or6 = new Map<number, Shown>();
  const fineDaysLoaded = new Map<string, Uint8Array>();
  /** Requests on their way or recently failed, by `${res}/${mode}` ('manifest' for the level list): no retry before RETRY_MS. */
  const loading = new Map<string, number>();
  let fineLevels: number[] = [];
  const loadManifest = () => {
    loading.set('manifest', Infinity);
    void fineManifest().then((m) => {
      fineLevels = m ? Object.keys(m.levels).map(Number) : [];
      loading.set('manifest', m ? Infinity : performance.now() + RETRY_MS); // got it: never ask again
      if (fineLevels.length && wantRes > 4) onData();
    });
  };
  loadManifest();
  const resForZoom = (zoom: number) => {
    let r = wantRes;
    while (r < 6 && zoom >= FINE_ZOOM[r + 1]!) r++;
    while (r > 4 && zoom < FINE_ZOOM[r]! - HYSTERESIS) r--;
    if (r !== wantRes) {
      wantSince = performance.now();
      if (r > shownRes) setTimeout(onData, SETTLE_MS + 20); // look again once the zoom has rested
    }
    return (wantRes = r);
  };
  const load = (res: number) => {
    const key = `${res}/${mode}`;
    if ((loading.get(key) ?? 0) > performance.now()) return;
    loading.set(key, Infinity);
    const m = mode;
    // Live has no finer forecast of its own: it borrows a typical year's local lean (see liveFineDays).
    void Promise.all([fineLevel(res), fineDays(res, m === LIVE ? TYPICAL : m)]).then(([level, raw]) => {
      const days = raw && level && live && m === LIVE ? liveFineDays(raw, level, (p) => live!.median[cellIndex.get(p) ?? -1], (p) => data.forecast[TYPICAL]![cellIndex.get(p) ?? -1]) : raw;
      if (!level || !days || days.length !== level.cells.length * 5) {
        loading.set(key, performance.now() + RETRY_MS); // missing, stale or offline: stay coarser, ask again later
        return;
      }
      loading.delete(key);
      if (!shown5or6.has(res)) {
        const fc = level.cells.map((id, i) => ({ id, i, seen: level.seen[i] === 1 }));
        shown5or6.set(res, { level, data: fc, unseen: fc.filter((c) => !c.seen) });
      }
      // A few seasons per level, never the season on screen.
      remember(fineDaysLoaded, key, days, KEEP_SEASONS * fineLevels.length, (k) => k.endsWith(`/${mode}`));
      if (wantRes >= res) onData();
    });
  };
  // Zoomed back out: after RELEASE_MS at res 4, let the finer levels go (see RELEASE_MS).
  let releaseTimer = 0;
  const releaseLater = () => {
    if (releaseTimer || !shown5or6.size) return;
    releaseTimer = window.setTimeout(() => {
      releaseTimer = 0;
      if (shownRes > 4 || wantRes > 4) return;
      shown5or6.clear();
      fineDaysLoaded.clear();
      forgetFine();
    }, RELEASE_MS);
  };
  /** Finest level at or below the wanted one that can be drawn now, and the days to draw it with. */
  const pickRes = (want: number): { res: number; days: Uint8Array | null } => {
    if (mode === LIVE && !live) return { res: 4, days: null };
    if (!fineLevels.length && want > 4 && (loading.get('manifest') ?? 0) <= performance.now()) loadManifest();
    // Going finer waits until the zoom has rested; going coarser (or staying) is immediate.
    if (want > shownRes && performance.now() - wantSince < SETTLE_MS) want = shownRes;
    for (let r = want; r > 4; r--) {
      if (!fineLevels.includes(r)) continue;
      const days = fineDaysLoaded.get(`${r}/${mode}`);
      if (!days) load(r);
      if (shown5or6.has(r) && days) return { res: r, days };
      // A season switch: keep this level's last colours for the moment its new days are on their way (only while
      // the request is out: once it fails, the old season's colours would sit under the new season's name).
      if (r === shownRes && shownDays && loading.get(`${r}/${mode}`) === Infinity) return { res: r, days: shownDays };
    }
    return { res: 4, days: null };
  };
  /** Forecast quantiles, "seen" and the cell id at lngLat on the level on screen. */
  const lookup = (lngLat: [number, number]) => {
    if (shownRes > 4) {
      const s = shown5or6.get(shownRes)!;
      const days = shownDays; // what is drawn (for a moment after a season switch, the last season's colours)
      const cell = latLngToCell(lngLat[1], lngLat[0], shownRes);
      const i = s.level.index.get(cell);
      if (days && i !== undefined) return { cell, q: bytesToQ(days, i), seen: s.level.seen[i] === 1, parent: parentOf(cell) };
      if (days) return null;
    }
    const cell = latLngToCell(lngLat[1], lngLat[0], GRID_RES);
    const i = cellIndex.get(cell);
    if (i === undefined) return null;
    return { cell, q: forecast()[i] ?? [], seen: cells[i]!.seen, parent: cell };
  };

  let lit: { key: string; pts: [number, number][] } = { key: '', pts: [] };

  // The default spot until a hex is tapped: Chicago's western suburbs (the city's own hex centre is in the lake).
  const HOME: [number, number] = [-88.0, 41.9];
  const spotStory = (lngLat: [number, number] | null, t: number, name?: string, example = false): SpotStory | null => {
    const at = lngLat ?? HOME;
    const hit = lookup(at);
    if (!hit) return null;
    const [q05, q25, , q75, q95] = hit.q;
    if (q05 == null || q25 == null || q75 == null) return null;
    const year = yearOf();
    const f = (d: number) => fmtDoy(year, d);
    const doy = dayOfYear(t);
    const stage = stageAt(hit.q, doy);
    const place = lngLat ? (name ?? 'this spot') : 'Chicago';
    const sentence = {
      'not yet': `Forecast for ${f(doy)}: too early near ${place}. First moths about ${f(q05)}. Busiest ${f(q25)} to ${f(q75)}.`,
      starting: `Forecast for ${f(doy)}: moths just starting near ${place}. Busiest ${f(q25)} to ${f(q75)}.`,
      peak: `Forecast for ${f(doy)}: peak time near ${place}. Busiest ${f(q25)} to ${f(q75)}.`,
      'winding down': `Forecast for ${f(doy)}: winding down near ${place}. Busiest ${f(q25)} to ${f(q75)}.`,
      over: `Forecast for ${f(doy)}: first wave over near ${place}. It started about ${f(q05)}.`,
    }[stage];
    const end = q95 ?? 273;
    const day = (s: Sighting) => (mode === TYPICAL ? s.pdoy : s.doy);
    return {
      title: !lngLat || example ? `Example: the ${place} area` : name ? `Near ${name}` : 'Your spot',
      sentence,
      // The slider's range, 1 Apr - 30 Sep, with a label on the first of each month (real days of year, so leap years line up).
      span: [dayOfYear(Date.UTC(year, 3, 1)), dayOfYear(Date.UTC(year, 8, 30))],
      months: [3, 4, 5, 6, 7, 8].map((m) => {
        const ms = Date.UTC(year, m, 1);
        return { doy: dayOfYear(ms), label: new Date(ms).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }) };
      }),
      segments: [
        { from: 0, to: q05, label: 'not yet', color: css(STAGE_COLOR['not yet']) },
        { from: q05, to: q25, label: 'starting', color: css(STAGE_COLOR.starting) },
        { from: q25, to: q75, label: 'peak', color: css(STAGE_COLOR.peak) },
        { from: q75, to: end, label: 'winding down', color: css(STAGE_COLOR['winding down']) },
        { from: end, to: 367, label: STAGE_LABEL.over, color: css(STAGE_COLOR.over) },
      ],
      ticks: sightingsFor(mode)
        // Sightings are counted on the res-4 hexagon, even when a finer one is on screen.
        .filter((s) => s.cell === hit.parent && !(s.flags & (SECOND_BROOD | APPROXIMATE)))
        .map(day),
      today: doy,
    };
  };

  /** Live hex card: kept short (the map comes first). Every number in the file may be missing for a cell. */
  const liveProbe = (cell: string, q: (number | null)[], seen: boolean, doy: number, fine = false): ProbeCard => {
    const L = live!;
    const y = L.season;
    const i = cellIndex.get(cell);
    const f = (d: number) => fmtDoy(y, d);
    const asOf = f(dayOfYear(L.asOf));
    const stage = stageAt(q, doy);
    // Same shape as a replay card: the stage first, one answer line, the detail behind "More".
    // The day is the time bar's (and the season line's amber mark), so the title names only the stage.
    const title = `Luna moth: ${STAGE_LABEL[stage]}${L.asOf < doyToMs(y, doy) ? ' (forecast)' : ''}`;
    const lines: string[] = [];
    const more: string[] = [];
    // A small hexagon's peak is the big one's shifted by its local lean; the range shifts with it.
    const lean = fine && i !== undefined && q[2] != null && L.median[i]?.[2] != null ? q[2] - L.median[i]![2]! : 0;
    const lo = i === undefined || L.lo[i]?.[2] == null ? null : L.lo[i]![2]! + lean;
    const hi = i === undefined || L.hi[i]?.[2] == null ? null : L.hi[i]![2]! + lean;
    // The season line says "best ~Jun 2"; the window behind the "~" waits under More.
    if (lo != null && hi != null) more.push(lo === hi ? `Peak likely ${f(lo)}.` : `Peak likely ${f(lo)} to ${f(hi)}.`);
    const vs = vsNormalLine(q[2], typicalPeak(data.forecast, i));
    if (vs) lines.push(vs);
    if (!seen) lines.push('No sightings nearby to check against.');
    const [clat, clng] = cellToLatLng(cell);
    const night = mothNightLine(L, clat, clng, doyToMs(y, doy));
    if (night) {
      lines.push(night);
      more.push(MOTH_NIGHT_NOTE);
    }
    const out = i === undefined ? null : L.outNow[i];
    // Zeros are the empty state (early spring, or nothing banked yet): say nothing rather than "0% out".
    if (out != null && out > 0) more.push(`${Math.round(out)}% of the first wave out by ${asOf}.`);
    const dd = i === undefined ? null : L.dd[i];
    if (dd != null && dd > 0 && L.asOf >= Date.UTC(y, 2, 1)) more.push(`${Math.round(dd).toLocaleString()} degree-days banked since Mar 1.`);
    const n = shown.filter((s) => s.cell === cell).length;
    if (n) more.push(`${n} sighting${n > 1 ? 's' : ''} here this season.`);
    more.push(`Real weather to ${asOf}, then forecast.`);
    if (fine) more.push('Small hexagons: the forecast for the larger one, shifted by this spot\u2019s usual warmth.');
    const calendar = lo != null && hi != null && doyToMs(y, hi + 1) > Date.now() ? peakCalendar('Luna moth', 'luna-moth', y, lo, hi) : undefined;
    const season = qSeason(q, y, doy, lo != null && hi != null ? [lo, hi] : undefined) ?? undefined;
    return { title, swatch: css(STAGE_COLOR[stage]), season, lines, more, calendar };
  };

  return {
    id: 'luna-replay',
    title: 'Luna moth',
    live: () => live,
    words: { plural: 'moths', sightingsOf: 'luna moth', countedAs: 'first-wave moths', shareName: 'luna moths', mark },
    mode: () => mode,
    seasonCount: firstBroodCount,
    setMode(m) {
      mode = m;
      shown = sightingsFor(m);
    },
    res: () => shownRes,
    fineCurrent: () => shownRes > 4 && shownDays !== null && shownDays === fineDaysLoaded.get(`${shownRes}/${mode}`),
    cellAt: (lngLat) => lookup(lngLat)?.cell ?? null,
    // The very forecast the card shows for the place (the season on screen, the hexagon at the zoom on screen), so the
    // line under the map and the card's season line give the same days.
    due(lngLat) {
      const at = lookup(lngLat);
      return at ? dueOf(at.q, mode === TYPICAL ? undefined : yearOf()) : null;
    },

    newest: (t) => newest(dayOfYear(t)),
    busy: (t) => isBusy(forecast(), dayOfYear(t)),
    endNote: ['That was the first wave.', 'Press replay to watch again'],
    countdown: (now) => countdownParts(now, data, { on: ['Luna season is on', '. The first wave is out in the Midwest now.'], where: 'southern Illinois, Indiana and Ohio' }),

    points(t) {
      // Cached per day and season: the same array back means the dots haven't moved (the place names check that).
      const key = `${dayOfYear(t)}|${mode}`;
      if (lit.key !== key) {
        const doy = dayOfYear(t);
        const day = (s: Sighting) => (mode === TYPICAL ? s.pdoy : s.doy);
        lit = { key, pts: shown.filter((s) => day(s) <= doy && day(s) > doy - GLOW_DAYS).map((s) => [s.lng, s.lat]) };
      }
      return lit.pts;
    },

    offSeason: (t) => (isAsleep(forecast(), dayOfYear(t)) ? (sleepNote ??= { title: 'Sleeping till spring', line: 'cocoons in the leaf litter', sketch: restingSketch(MOTH_ART), at: MIDWEST_MARGIN }) : null),

    summary(t) {
      const doy = dayOfYear(t);
      const n = stageCounts(forecast(), doy);
      const day = (s: Sighting) => (mode === TYPICAL ? s.pdoy : s.doy);
      const lit = shown.filter((s) => day(s) <= doy && day(s) > doy - GLOW_DAYS).length;
      const parts = STAGES.filter((s) => n[s]).map((s) => `${STAGE_LABEL[s]} in ${n[s]}`);
      const asOf = isLive() ? ` Weather observed up to ${fmtDoy(yearOf(), dayOfYear(live!.asOf))}, forecast after.` : '';
      return `${fmtDoy(yearOf(), doy)}, ${modeLabel(mode)}.${asOf} Forecast across ${forecast().length} map hexagons: ${parts.join(', ')}. ` +
        `${lit} moth${lit === 1 ? '' : 's'} seen in the last ${GLOW_DAYS} days.`;
    },

    profile() {
      let p = profiles.get(mode);
      if (!p) {
        // Live: this season's median forecast (a cell with none counts as "not yet") and this season's sightings.
        p = seasonProfile(forecast().map((q) => q ?? []), shown, (s) => (mode === TYPICAL ? s.pdoy : s.doy), yearOf(), [
          ['1st wave', (s) => !(s.flags & SECOND_BROOD)],
          // Not forecast (the model covers the first wave only): washed in the 2nd-wave dots' colour.
          ['2nd wave (seen)', (s) => !!(s.flags & SECOND_BROOD), css(palette.second)],
        ]);
        profiles.set(mode, p);
      }
      return p;
    },

    render({ t, zoom, theme, wash, playing, frac = 0, quiet }) {
      const doy = dayOfYear(t);
      // While playing, the dots get the in-between day and the hexes blend into their next colour (see motion.ts).
      const anim = animating(playing);
      const fade = hexFade(anim, quiet);
      const d = anim ? doy + frac : doy;
      const { res, days } = pickRes(resForZoom(zoom));
      shownDays = days;
      if (res === 4) releaseLater();
      else if (releaseTimer) releaseTimer = (clearTimeout(releaseTimer), 0); // back in: the 60 s starts again next time
      if (res !== shownRes) {
        shownRes = res;
        queueMicrotask(onData); // the card and its outline follow the new level
      }
      // Time reaches the dots only through the filter range (a GPU uniform), so scrubbing never re-uploads them.
      const filter = {
        getFilterValue: (s: Sighting) => (mode === TYPICAL ? s.pdoy : s.doy),
        // Whole-day values: a dot is lit from its own day through GLOW_DAYS - 1 days later.
        filterRange: [d - GLOW_DAYS + 0.5, d + 0.5] as [number, number],
        filterSoftRange: [d - 0.5, d + 0.5] as [number, number],
        filterTransformSize: true,
        filterTransformColor: true,
        extensions: filterExt,
      };
      const fine = res > 4 ? shown5or6.get(res)! : null;
      // Each level gets its own layer ids. Reusing one id across levels let deck.gl keep the bigger level's
      // triangles after a zoom out: the old small hexagons stayed drawn in the gaps along the shores.
      const hexLayers = fine && days
        ? [
            new H3HexagonLayer<FineCell>({
              id: `luna-forecast-r${res}${fade.id}`,
              data: fine.data,
              getHexagon: (c) => c.id,
              getFillColor: (c) => STAGE_COLOR[stageAtBytes(days, c.i, doy)],
              getLineColor: theme.hexEdge,
              stroked: true,
              filled: true,
              extruded: false,
              // Res 5 is drawn as true polygons on desktop (a zoomed-in view can still span a few states). Res 6
              // (~27,000 cells, only shown when zoomed in close), and res 5 on phones, use one instanced hexagon
              // shape: much lighter on memory (see COARSE).
              highPrecision: res === 5 && !COARSE ? true : 'auto',
              lineWidthMinPixels: 0.4,
              pickable: true,
              autoHighlight: true,
              highlightColor: palette.hoverTint,
              updateTriggers: { getFillColor: [doy, mode, res] },
              transitions: fade.transitions,
            }),
            new H3HexagonLayer<FineCell, FillStyleExtensionProps<FineCell>>({
              id: `luna-unseen-r${res}`,
              data: fine.unseen,
              getHexagon: (c) => c.id,
              getFillColor: palette.stripes,
              stroked: false,
              filled: true,
              extruded: false,
              highPrecision: true,
              pickable: false,
              extensions: [new FillStyleExtension({ pattern: true })],
              fillPatternAtlas: stripes(),
              fillPatternMapping: STRIPE_MAPPING,
              fillPatternMask: true,
              getFillPattern: () => 'stripes',
              fillPatternSizeUnits: 'pixels',
            }),
          ]
        : null;
      return [
        ...(hexLayers ?? [
        new H3HexagonLayer<(typeof cells)[number]>({
          id: `luna-forecast-r4${fade.id}`,
          data: cells,
          getHexagon: (c) => c.id,
          getFillColor: wash === undefined ? (c) => cellColor(c.i, doy) : (c) => washed(c.i, cellColor(c.i, doy), wash),
          getLineColor: wash === undefined ? theme.hexEdge : (c) => washed(c.i, theme.hexEdge, wash),
          stroked: true,
          filled: true,
          extruded: false,
          highPrecision: true,
          lineWidthMinPixels: 0.6,
          pickable: true,
          autoHighlight: true,
          highlightColor: palette.hoverTint,
          updateTriggers: { getFillColor: [doy, mode, wash], getLineColor: [wash] },
          transitions: fade.transitions,
        }),
        new H3HexagonLayer<(typeof cells)[number], FillStyleExtensionProps<(typeof cells)[number]>>({
          id: 'luna-unseen-r4',
          opacity: wash === undefined ? 1 : Math.min(1, wash / 900),
          data: unseen,
          getHexagon: (c) => c.id,
          getFillColor: palette.stripes,
          stroked: false,
          filled: true,
          extruded: false,
          highPrecision: true,
          pickable: false,
          extensions: [new FillStyleExtension({ pattern: true })],
          fillPatternAtlas: stripes(),
          fillPatternMapping: STRIPE_MAPPING,
          fillPatternMask: true,
          getFillPattern: () => 'stripes',
          fillPatternSizeUnits: 'pixels',
        }),
        ]),
        ...(hexLayers || wash !== undefined ? [] : [front(forecast(), doy)]),
        new ScatterplotLayer<Sighting>({
          id: 'luna-glow',
          data: shown,
          getPosition: (s) => [s.lng, s.lat],
          getFillColor: palette.dotShadow,
          radiusUnits: 'pixels',
          getRadius: 9,
          pickable: true, // the soft shadow is the touch target: 18 px beats an 8 px dot on a phone
          updateTriggers: { getFilterValue: [mode] },
          ...filter,
        }),
        // A paper ring under each dot, so it stands off the dark peak hexes as clearly as the ink rim does on pale ones.
        new ScatterplotLayer<Sighting>({
          id: 'luna-halo',
          data: shown,
          getPosition: (s) => [s.lng, s.lat],
          getFillColor: palette.dotHalo,
          radiusUnits: 'pixels',
          getRadius: 6.5,
          pickable: false,
          updateTriggers: { getFilterValue: [mode] },
          ...filter,
        }),
        new ScatterplotLayer<Sighting>({
          id: 'luna-dots',
          data: shown,
          getPosition: (s) => [s.lng, s.lat],
          getFillColor: dotColor,
          // An ink rim keeps the pale dots readable on the pale hexes and the paper.
          stroked: true,
          getLineColor: palette.dotRim,
          lineWidthUnits: 'pixels',
          getLineWidth: 1.5,
          radiusUnits: 'pixels',
          getRadius: (s) => (s.flags & APPROXIMATE ? 3 : 4),
          pickable: false,
          updateTriggers: { getFillColor: [mode], getFilterValue: [mode] },
          ...filter,
        }),
        ...rings(anim, doy, (from, to) => shown.filter((s) => {
          const day = mode === TYPICAL ? s.pdoy : s.doy;
          return day >= from && day <= to;
        })),
      ];
    },

    probe(lngLat, t, picked): ProbeCard | null {
      const year = yearOf();
      const doy = dayOfYear(t);
      if (picked && (picked.layerId === 'luna-glow' || picked.layerId === 'luna-dots')) {
        const s = picked.object as Sighting;
        const lines = [
          s.flags & SECOND_BROOD
            ? 'Seen after late June or early July, so counted as the second wave. Not forecast.'
            : 'First wave (the one forecast).',
        ];
        if (s.flags & APPROXIMATE) lines.push('Rough location: small, dark dot.');
        if (s.flags & UNCONFIRMED) lines.push('Pending: not yet confirmed on iNaturalist. Drawn fainter.');
        return {
          title: `Luna moth seen ${fmtDoy(s.year, s.doy)}, ${s.year}`,
          lines,
          link: { href: `https://www.inaturalist.org/observations/${s.id}`, label: 'Photo on iNaturalist' },
        };
      }
      const at = lookup(lngLat);
      if (!at) return null;
      if (isLive()) return liveProbe(at.parent, at.q, at.seen, doy, at.cell !== at.parent);
      const fine = shownRes > 4;
      const q = at.q;
      const q50 = q[2];
      const stage = stageAt(q, doy);
      // One answer up front; the detail waits behind "More" (pinned cards only) so the card stays small over the map.
      const label = STAGE_LABEL[stage];
      // The species, as both layers can be on at once; the day is the time bar's (and the season line's amber mark).
      const title = `Luna moth: ${label}`;
      const lines: string[] = [];
      const more: string[] = [];
      // The window comes from past misses for whole strips of the map, each forecast from that year's real weather.
      // So it only applies to a replayed year: "all years" has no one year's weather, and its spread is much wider.
      const pk = data.interval?.peak;
      const likely = !!(pk && q50 != null && mode !== TYPICAL);
      // The season here is the season line (first, best, last); a replayed year's best day is "~", its likely window
      // under More.
      if (likely) more.push(`Busiest day likely ${fmtDoy(year, q50 + pk[0])} to ${fmtDoy(year, q50 + pk[1])}.`);
      const season = qSeason(q, year, doy, likely ? [q50! + pk![0], q50! + pk![1]] : undefined);
      if (mode !== TYPICAL) {
        const pi = cellIndex.get(at.parent);
        const vs = vsNormalLine(pi === undefined ? null : forecast()[pi]?.[2], typicalPeak(data.forecast, pi));
        if (vs) lines.push(vs);
      }
      if (!at.seen) lines.push('No lunas ever seen near here to check this against.');
      const band = bandOf(lngLat[1]);
      const sc = mode === TYPICAL ? null : data.scores.find((r) => r.band === band.label && r.year === year);
      if (sc) {
        const off = sc.heat_peak - sc.obs_peak;
        more.push(
          `Strip at ${band.label}°N: moths peaked ${fmtDoy(year, sc.obs_peak)}. Forecast ${fmtDoy(year, sc.heat_peak)}` +
            (off ? ` (${Math.abs(off)} day${Math.abs(off) > 1 ? 's' : ''} ${off < 0 ? 'early' : 'late'})` : ' (right on)') +
            `. Usual date ${fmtDoy(year, sc.cal_peak)}.`,
        );
      }
      // Sightings are counted on the res-4 hexagon: a small one would almost always have none.
      const here = sightingsFor(mode).filter((s) => s.cell === at.parent);
      const day = (s: Sighting) => (mode === TYPICAL ? s.pdoy : s.doy);
      const firstDays = here.filter((s) => !(s.flags & SECOND_BROOD)).map(day).sort((a, b) => a - b);
      const median = firstDays.length % 2 ? firstDays[(firstDays.length - 1) / 2]! : (firstDays[firstDays.length / 2 - 1]! + firstDays[firstDays.length / 2]!) / 2;
      const where = fine ? 'the larger hexagon around it' : 'this hexagon';
      more.push(
        here.length
          ? `${here.length} sighting${here.length > 1 ? 's' : ''} in ${where}${mode === TYPICAL ? ' (all years)' : ''}` +
              // A middle date of two or three sightings says little, so it waits for five.
              (firstDays.length >= 5 ? `. Middle date, first wave: ${fmtDoy(year, median)}.` : '.')
          : `No sightings in ${where}${mode === TYPICAL ? '' : ' this year'}.`,
      );
      if (fine) more.push('Small hexagon: uses its own local temperatures. Accuracy is only checked for whole strips.');
      return { title, swatch: css(STAGE_COLOR[stage]), ...(season ? { season } : {}), lines, more };
    },

    caveats(): CaveatCard {
      const yr = mode === TYPICAL || mode === LIVE ? null : scoreSummary(Number(mode));
      const c = data.counts;
      const bullets = [
        isLive()
          ? 'This year\u2019s map is a real forecast. It guesses the weather ahead, so it is less sure than a replayed year.'
          : 'A look back, using the temperatures that really happened. A live forecast has to guess the weather ahead, so it would be less accurate.',
        isLive()
          ? `Dots: this season\u2019s iNaturalist photos of adult luna moths (${shown.length ? `${shown.length.toLocaleString()} so far` : 'none yet'}). Each stays lit ${GLOW_DAYS} days, about an adult\u2019s lifespan.`
          : `Dots: ${c.sightings?.toLocaleString() ?? '?'} iNaturalist photos of adult luna moths, ${data.years[0]}-${data.years[data.years.length - 1]}. Each stays lit ${GLOW_DAYS} days, about an adult\u2019s lifespan.`,
        'Amber dots: late moths, counted as the second wave. Some may be late first-wave moths from a cold year.',
        'Gray dots: rough location, so the dot may be off.',
        ...(isLive() ? ['Fainter dots are pending: not yet confirmed on iNaturalist.'] : []),
        'Striped hexagons: no sightings nearby, ever, so nothing to check against.',
        ...(fineLevels.length && !isLive()
          ? [
              `Zoom in for smaller hexagons, down to about ${fineLevels.includes(6) ? 6 : 17} km across. Each uses its own center\u2019s temperatures, so lake shores, cities and valleys show up.`,
              'Same model, but unchecked at that scale: accuracy was only measured for whole strips. A small hexagon\u2019s date is no surer than a big one\u2019s.',
              'A small hexagon is striped when its big hexagon is, and its card counts that big hexagon\u2019s sightings.',
            ]
          : []),
        'Sightings show where people look as much as where moths are. Empty does not mean no moths.',
        'The last version ran about 6 days early in the far south and 4 days late in the north. This one also counts when moths fly and when people look, fixing most of that. Peaks now run 0 to 3 days late in every strip. Overall accuracy matches the last version, and both beat each area\u2019s usual date.',
        isLive()
          ? `This year\u2019s "peak likely" window spans the middle 8 in 10 weather runs, widened by past misses.` +
            (seasonCheck() ? ` ${seasonCheck()}` : '') +
            ' One spot can miss by more.'
          : `A hexagon\u2019s card gives a "peak likely" window around its forecast, sized from past misses: 8 in 10 strip peaks fell within ${-(data.interval?.peak[0] ?? 6)} days early to ${data.interval?.peak[1] ?? 4} days late.` +
            (data.interval?.checked
              ? ` Sized without the year checked, it caught ${data.interval.checked.peak[0]} of ${data.interval.checked.peak[1]}.`
              : '') +
            ' One spot can miss by more. "All years" has no window.',
        ...(holdoutPass
          ? [
              `Trained only on Illinois, Indiana and Ohio, it was about ${Math.round(hoHeat!)} days off in Wisconsin and Minnesota, against ${Math.round(hoCal!)} for their usual dates. That gap could be chance, and we chose this version after seeing the test, so it is not proof. The first version we picked failed it.`,
            ]
          : Number.isFinite(hoHeat) && Number.isFinite(hoCal)
            ? [
                `Trained only on Illinois, Indiana and Ohio, it did worse in Wisconsin and Minnesota than their usual dates (${hoHeat!.toFixed(1)} days off on average, against ${hoCal!.toFixed(1)}, over just ${HOLDOUT_BAND_YEARS} strip-years). It is not ready for places it has never seen.`,
              ]
            : []),
        'Only openly licensed photos are drawn, about 2 in 3. The forecast learned from all confirmed records, minus captive moths.',
      ];
      if (yr && yr.n)
        bullets.push(
          `Peak dates in ${mode}, south to north (seen, forecast, usual date): ` +
            yr.rows
              .map((r) => `${r.band}°N ${fmtDoy(r.year, r.obs_peak)}, ${fmtDoy(r.year, r.heat_peak)}, ${fmtDoy(r.year, r.cal_peak)}`)
              .join('. ') +
            '.',
        );
      else if (yr) bullets.push(`${mode}: too few sightings to check (a strip needs 20).`);
      return { title: 'Luna moth: fine print', bullets };
    },

    explainer(): Explainer {
      const sc = mode === TYPICAL || mode === LIVE ? scoreSummary() : scoreSummary(Number(mode));
      const all = sc.n ? sc : scoreSummary();
      return {
        name: 'Luna moth',
        sci: data.species.sci,
        creature: MOTH_ART,
        accent: mothInk,
        hook: 'Luna moths fly in two waves each summer. This map forecasts the first wave across seven Midwest states from spring warmth, and checks it against photos of real moths.',
        steps: [
          { title: 'Winter', text: 'A cocoon in fallen leaves.' },
          { title: 'Warmth wakes it', text: 'From March 1, each day above 50\u00a0°F adds warmth. Hotter days add more.' },
          { title: 'Warm spring, early moths', text: 'With enough warmth it emerges. Warm springs mean earlier moths.' },
        ],
        spotIntro: `${matchMedia('(hover: hover) and (pointer: fine)').matches ? 'Click' : 'Tap'} a hexagon to see its season.`,
        spot: (lngLat, t, name, example) => spotStory(lngLat, t, name, example),
        score: {
          title: 'How sure is it?',
          // Plain sentences, each standing on its own.
          points: [
            !sc.n
              ? `${mode} had too few sightings, so these numbers cover all years.`
              : `Checked against real sightings: first-moth and peak dates, on ${mode === TYPICAL || mode === LIVE ? 'years' : mode} it never learned from.` +
                (mode !== TYPICAL && sc.n < 3 ? ` Only ${sc.n} strip${sc.n > 1 ? 's' : ''} of the map had enough sightings.` : ''),
            ...(isLive()
              ? ['Those checks knew the real weather. This year\u2019s forecast guesses ahead, so expect bigger early misses.']
              : []),
            ...(isLive() ? (seasonCheck() ? [`${seasonCheck()} One season is a rough check.`] : []) : [windowCheck(data)].filter((w): w is string => !!w)),
            holdoutPass
              ? 'Good on Wisconsin and Minnesota, which it never learned from, but we picked this version after seeing that test.'
              : 'Weak spot: without Wisconsin and Minnesota in training, it did worse there than the usual date.',
            'The final test is 2026, once its final weather data is out in mid-2027. The live check below comes sooner.',
          ],
          bars: [
            { label: 'This forecast', days: all.heat, best: all.heat < all.calendar },
            { label: 'Usual date', days: all.calendar, best: all.calendar < all.heat },
          ],
          scope: sc.n && mode !== TYPICAL && mode !== LIVE ? `in ${mode}` : 'on past years',
          checks: modelChecks(data, scoreSummary(), HOLDOUT_BAND_YEARS),
          checksThrough: data.years[data.years.length - 1],
        },
        finePrintLabel: 'Fine print',
        notice: isLive() ? liveNotice(live!) : undefined,
      };
    },

    record() {
      const { heat, calendar } = scoreSummary();
      return { days: heat, calendar, firstTry: false };
    },

    legend(): LegendSpec {
      return {
        title: 'Forecast',
        items: [
          ...STAGES.map((s) => ({
            color: onPaper(STAGE_COLOR[s]),
            label: STAGE_LABEL[s],
            shape: 'hex' as const,
          })),
          { color: css(palette.front), label: 'front: first ones out', shape: 'line' },
          { color: css(STAGE_COLOR.peak), label: 'untested: no sightings', shape: 'striped' },
          { color: css(palette.moth), label: 'seen, last 10 days', shape: 'dot' },
          ...(isLive() ? [{ color: `rgba(${palette.moth[0]},${palette.moth[1]},${palette.moth[2]},0.59)`, label: 'pending (not yet confirmed)', shape: 'dot' as const }] : []),
          { color: css(palette.second), label: 'seen, 2nd wave', shape: 'dot' },
          { color: css(palette.rough), label: 'rough location', shape: 'dot' },
        ],
      };
    },

    credits() {
      const weather = isLive()
        ? [
            { text: 'Observed weather this season: PRISM Climate Group, Oregon State University, via RCC-ACIS.', href: 'https://www.rcc-acis.org/' },
            { text: 'Weather forecast: Open-Meteo.com (CC BY 4.0).', href: 'https://open-meteo.com/' },
          ]
        : [];
      return [
        ...weather,
        { text: 'Sightings: iNaturalist observers (CC0, CC BY and CC BY-NC records only). Photos are linked, never copied.', href: `https://www.inaturalist.org/taxa/${data.species.inat_taxon}` },
        { text: 'Temperatures: Daymet v4 daily 1 km, Thornton et al., ORNL DAAC.', href: 'https://daymet.ornl.gov/' },
        { text: 'State outlines, town names and populations: US Census Bureau (outlines via us-atlas). Public domain.', href: 'https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html' },
        { text: 'Lakes, rivers, highways and national parks: Natural Earth. Public domain.', href: 'https://www.naturalearthdata.com/' },
        { text: 'National forests: US Forest Service. Public domain.', href: 'https://data.fs.usda.gov/geodata/edw/datasets.php' },
        { text: 'Woods: USGS National Land Cover Database 2021. Public domain.', href: 'https://www.mrlc.gov/' },
      ];
    },
  };
}

