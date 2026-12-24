// What the page is showing, in one object. The map, the meadow, the ribbon, the words and the address bar all read it from here and
// change it only through `set`, so they cannot disagree. (Today's Hatch keeps these in some 80 variables inside main.ts.)
//
// The camera's distance is not here: it is on its way to whatever `level` says, and only the drawing loop cares.
import { EVENINGS } from './data/evenings.ts';
import { clampDay, dayFromIso, isoOf } from './rules/season.ts';
import { latOf, lngOf, type Point, xOf, zOf } from './rules/space.ts';
import type { Level } from './rules/zoom.ts';

export interface State {
  /** day of the year; a fraction while the season plays */
  day: number;
  /** the meadow's spot, or null on the map */
  spot: Point | null;
  /** the insect in the portrait (its line in the cast), or null */
  insect: number | null;
  /** the insect the map follows, or null for all */
  follow: number | null;
  night: boolean;
  /** which screenful of the meadow */
  leaf: number;
  /** the radar evening open on the night map (data/evenings.ts), or null */
  evening: string | null;
  /** the at-risk insect whose areas are circled on the map (its line in data/risk.ts), or null */
  risk: number | null;
}

export const levelOf = (s: State): Level => (s.insect !== null ? 'portrait' : s.spot ? 'meadow' : 'map');

type Listener = (now: State, was: State) => void;
export interface Store {
  get(): State;
  set(change: Partial<State>): void;
  watch(fn: Listener): void;
}

/** Keeps the parts consistent, whatever was asked for: no portrait or leaf without a meadow, no radar evening but on the night map, and at-risk
 *  areas only by day, with nothing else on the label. */
export function settleState(s: State): State {
  const out = { ...s, day: clampDay(s.day) };
  if (out.spot) return { ...out, follow: null, evening: null, risk: null };
  return { ...out, insect: null, leaf: 0, evening: out.night && out.follow === null ? out.evening : null, risk: out.night || out.follow !== null ? null : out.risk };
}

export function makeStore(first: State): Store {
  let now = settleState(first);
  const listeners: Listener[] = [];
  const queue: State[] = [];
  return {
    get: () => now,
    watch: (fn) => void listeners.push(fn),
    set(change) {
      const next = settleState({ ...now, ...change });
      if ((Object.keys(next) as (keyof State)[]).every((k) => Object.is(next[k], now[k]))) return;
      const was = now;
      now = next;
      queue.push(was);
      if (queue.length > 1) return; // a listener changed something: the loop below picks it up, after everyone has heard the first
      for (let k = 0; k < queue.length; k++) {
        const to = queue[k + 1] ?? now;
        for (const fn of listeners) fn(to, queue[k]!);
      }
      queue.length = 0;
    },
  };
}

/** A link to what is on screen. Places are rounded to about a kilometre, so sharing a meadow never shares a doorstep.
 *  `slugs`: one short name per species. */
export function toLink(s: State, year: number, slugs: readonly string[]): string {
  const q = new URLSearchParams();
  if (s.spot) q.set('at', `${latOf(s.spot.z).toFixed(2)},${lngOf(s.spot.x).toFixed(2)}`);
  q.set('date', isoOf(year, s.day));
  if (s.night) q.set('night', '1');
  if (s.insect !== null) q.set('insect', slugs[s.insect]!);
  if (s.follow !== null) q.set('follow', slugs[s.follow]!);
  if (s.evening !== null) q.set('evening', s.evening);
  return `?${q.toString().replace('%2C', ',')}`;
}

/** What a link asks for; anything it cannot make sense of is left out. */
export function fromLink(search: string, slugs: readonly string[]): Partial<State> {
  const q = new URLSearchParams(search);
  const out: Partial<State> = {};
  const at = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(q.get('at') ?? '');
  if (at) out.spot = { x: xOf(Number(at[2])), z: zOf(Number(at[1])) };
  const day = dayFromIso(q.get('date') ?? '');
  if (day !== null) out.day = day;
  if (q.get('night') === '1') out.night = true;
  const named = (key: string) => slugs.indexOf(q.get(key) ?? '');
  if (named('insect') >= 0) out.insect = named('insect');
  if (named('follow') >= 0) out.follow = named('follow');
  const evening = EVENINGS.find((e) => e.id === q.get('evening'));
  if (evening) [out.evening, out.night] = [evening.id, true];
  return out;
}

export const slugOf = (name: string) => name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-');
