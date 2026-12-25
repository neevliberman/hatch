// The nightly forecast. From 2 March a job (pipeline/live) works out every night when three insects will be out this year, from the weather so
// far, and writes live/latest.json; once a week it scores itself in live/scorecard.json. Here a file is read, and put into words. An insect
// without a forecast keeps its average dates.
import { clamp } from '../rules/maths.ts';
import { dateOf, dayOf } from '../rules/season.ts';

/** The insects it is made for, by their number in species.ts, and their names in the file. */
const KEYS: Readonly<Record<number, string>> = { 60: 'luna', 164: 'firefly', 22: 'japanese-beetle' };
export const isForecast = (i: number) => i in KEYS;

/** The day the first 1 in 20 are out in one cell: the middle run, and the likely range. */
export interface Expect {
  at: number;
  from: number;
  to: number;
}
export interface Part {
  /** for each cell of the map; null where it is not expected */
  cells: (Expect | null)[];
}
type Quantiles = (readonly (number | null)[] | null)[];
interface Layer {
  median?: unknown;
  lo?: unknown;
  hi?: unknown;
}
export interface Score {
  summary: { scored: number; miss: number | null; calendar_miss: number | null };
  bands: { band: string; status: string; onset?: { real: number; forecast: number } }[];
}

export class Nightly {
  readonly season: number;
  private readonly file: Layer & { species?: Record<string, Layer> };
  private readonly made: number;
  private readonly stale: number;
  private readonly rebuilt: boolean;
  private readonly weather: number;
  private readonly ahead: boolean;
  private readonly cells: number;
  private readonly parts = new Map<number, Part | null>();

  /** Throws when the file is not one of ours. */
  constructor(file: unknown, cells: number) {
    const f = file as Nightly['file'] & Record<string, unknown>;
    if (f?.version !== 1 || f.kind !== 'live' || f.stub || !Number.isInteger(f.season) || !Array.isArray(f.cells) || f.cells.length !== cells) throw new Error('not a forecast');
    this.file = f;
    this.cells = cells;
    this.season = f.season as number;
    this.made = Date.parse(String(f.generated));
    this.weather = Date.parse(String(f.as_of));
    if (Number.isNaN(this.made) || Number.isNaN(this.weather)) throw new Error('a forecast without a date');
    this.ahead = String(f.forecast_through) > String(f.as_of);
    this.stale = Number(f.stale_after_hours) || 36;
    this.rebuilt = f.backfill === true;
  }
  /** It speaks for the year on the calendar. */
  speaks = (now: Date): boolean => now.getFullYear() === this.season && now >= new Date(this.season, 2, 1);
  over = (now: Date): boolean => now >= new Date(this.season, 9, 1);
  /** In season, and no new file for a day and a half. How old the weather in it is says nothing: always three or four days. */
  late = (now: Date): boolean => !this.rebuilt && !this.over(now) && now.getTime() - this.made > this.stale * 36e5;

  /** One insect's forecast; null if it has none. A broken part costs only that insect its own. */
  of(i: number): Part | null {
    let part = this.parts.get(i);
    if (part === undefined) this.parts.set(i, (part = this.read(KEYS[i])));
    return part;
  }
  private read(key: string | undefined): Part | null {
    const layer = key === undefined ? undefined : key === 'luna' ? this.file : this.file.species?.[key];
    if (!layer) return null;
    const all = [layer.median, layer.lo, layer.hi];
    if (!all.every((a): a is Quantiles => Array.isArray(a) && a.length === this.cells)) return null;
    const cells = all[0]!.map((_, c): Expect | null => {
      const [at, from, to] = all.map((a) => (a as Quantiles)[c]?.[0]);
      return isDay(at) && isDay(from) && isDay(to) ? { at, from, to } : null;
    });
    return cells.some(Boolean) ? { cells } : null;
  }

  private day = (ms: number) => {
    const t = new Date(ms);
    return dateOf(this.season, dayOf(this.season, t.getUTCMonth() + 1, t.getUTCDate()));
  };
  /** "Forecast for your area: Jun 3, likely May 29 to Jun 9." `place`: "your area", "Chicago". */
  say(e: Expect | null, place: string, today: number, now: Date): string {
    if (!e) return `Not expected in ${place}.`;
    const date = (d: number) => dateOf(this.season, d);
    if (this.over(now)) return `Season over. The forecast for ${place} was ${date(e.at)}.`;
    const late = this.late(now) ? `No new forecast since ${this.day(this.made)}. ` : '';
    const range = `likely ${spanOf(date(e.from), date(e.to))}`;
    return `${late}${today > e.to ? `Forecast to reach ${place} on ${date(e.at)}` : `Forecast for ${place}: ${date(e.at)}`}, ${range}.`;
  }
  /** How it was made, and how it has done. `lines`: its range is drawn on the map now. */
  sayHow(i: number, score: Scorecard | null, lines: boolean): string {
    const made = `The middle of 121 runs with weather to ${this.day(this.weather)}${this.ahead ? ', the 7-day forecast' : ''} and 11 past years for the rest.${lines ? ' Thin gold lines: the likely range.' : ''}`;
    return `${made} ${sayScore(i, score, this.season)}`;
  }
}
const isDay = (d: unknown): d is number => typeof d === 'number' && d >= 1 && d <= 366;
/** "May 29 to Jun 9", "Jun 3 to 9". */
const spanOf = (a: string, b: string) => `${a} to ${a.slice(0, 3) === b.slice(0, 3) ? b.slice(4) : b}`;

export interface Scorecard {
  season: number;
  layers?: Record<string, Score>;
  /** the seasons before */
  seasons?: { season: number; rehearsal?: boolean; layers?: Record<string, Score> }[];
}
/** How far off it was, against the average dates; worse, too. */
export function sayScore(i: number, card: Scorecard | null, season: number): string {
  const key = KEYS[i];
  if (!card || key === undefined) return '';
  const tell = (when: string, s: Score['summary'] | undefined) =>
    s?.scored && s.miss !== null && s.calendar_miss !== null ? `${when} it was ${s.miss} days off on average; average dates were ${s.calendar_miss} off.` : '';
  const before = (Array.isArray(card.seasons) ? card.seasons : []).filter((o) => o?.season < season && o.layers?.[key]?.summary?.scored).sort((a, b) => b.season - a.season)[0];
  return (card.season === season && tell('So far this year', card.layers?.[key]?.summary)) || (before ? tell(before.rehearsal ? `Tried on ${before.season},` : `In ${before.season}`, before.layers![key]!.summary) : 'Not scored yet.');
}

/** The days its average dates move by in each cell, so that the first are out on the day forecast. Where nothing is known, by the
 *  middle of the others. */
export function shiftTo(part: Part, usual: readonly (number | undefined)[]): number[] {
  const by = part.cells.map((e, c) => (e && usual[c] !== undefined ? e.at - usual[c] : null));
  const known = by.filter((d) => d !== null).sort((a, b) => a - b);
  const middle = known[known.length >> 1] ?? 0;
  // where an insect flies twice a year its average date can be the second time: such a cell moves no further than its neighbors might
  return by.map((d) => (d === null ? middle : clamp(d, middle - 20, middle + 20)));
}
