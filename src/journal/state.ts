// What the page is showing, in one object. The map, the meadow, the ribbon, the words and the address bar all read it from here and
// change it only through `set`, so they cannot disagree. (Today's Hatch keeps these in some 80 variables inside main.ts.)
//
// The camera's distance is not here: it is on its way to whatever `level` says, and only the drawing loop cares.
import { EVENINGS } from './data/evenings.ts';
import { clamp } from './rules/maths.ts';
import { darkness, DAWN, NEXT_DAWN, sunHeight } from './rules/hour.ts';
import { clampDay, COLD, dayFromIso, isoOf } from './rules/season.ts';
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
  /** the hour in the meadow, 4 to 28 (rules/hour.ts), or null: simply day, or night */
  hour: number | null;
  /** which screenful of the meadow */
  leaf: number;
  /** the radar evening open on the night map (data/evenings.ts), or null */
  evening: string | null;
  /** the at-risk insect whose areas are circled on the map (its line in data/risk.ts), or null */
  risk: number | null;
  /** the search guide of one of those areas (its place in the list), or null */
  guide: number | null;
  /** the map is about the insects the visitor waits for */
  waiting: boolean;
  /** the map and the meadow are about what this insect needs (rules/needs.ts; its line in the cast), or null */
  needs: number | null;
  /** the branch of the family tree that covers everything (kin/kin.json), or null */
  tree: string | null;
  /** the open insect has its company with it: "Flies with" */
  mates: boolean;
}
/** Nothing on the label but the place and the day. */
export const PLAIN = { insect: null, follow: null, night: false, hour: null, evening: null, risk: null, guide: null, waiting: false, needs: null, tree: null, mates: false } as const satisfies Partial<State>;

export const levelOf = (s: State): Level => (s.insect !== null ? 'portrait' : s.spot ? 'meadow' : 'map');

type Listener = (now: State, was: State) => void;
export interface Store {
  get(): State;
  set(change: Partial<State>): void;
  watch(fn: Listener): void;
}

/** Keeps the parts consistent, whatever was asked for: no portrait or leaf without a meadow, no radar evening but on the night map, and at-risk
 *  areas or the waiting list only by day, with nothing else on the label. */
export function settleState(s: State): State {
  const out = { ...s, day: clampDay(s.day) };
  if (out.tree !== null) out.insect = null;
  if (out.needs !== null && (out.tree !== null || (out.spot ? out.insect !== null && out.insect !== out.needs : out.follow !== out.needs))) out.needs = null;
  if (!out.spot || out.day >= COLD) out.hour = null; // asleep, they keep no hours
  if (out.spot && out.hour !== null) {
    out.hour = clamp(out.hour, DAWN, NEXT_DAWN);
    out.night = darkness(sunHeight(out.hour, out.day, out.spot)) > 0.5;
  }
  if (out.spot) return { ...out, follow: null, evening: null, risk: null, guide: null, waiting: false, mates: out.mates && out.insect !== null };
  const free = out.follow === null && (!out.night || out.guide !== null); // the guide can be seen at night
  const risk = free ? out.risk : null;
  return {
    ...out,
    insect: null,
    leaf: 0,
    mates: false,
    evening: out.night && out.follow === null && risk === null ? out.evening : null,
    risk,
    guide: risk === null || out.tree !== null ? null : out.guide,
    waiting: free && risk === null && !out.night && out.waiting,
  };
}

export function makeStore(first: State): Store {
  let now = settleState(first);
  const listeners: Listener[] = [];
  const queue: State[] = [];
  return {
    get: () => now,
    watch: (fn) => void listeners.push(fn),
    set(change) {
      const next = settleState({ ...now, ...('night' in change ? { hour: null } : {}), ...change }); // plain day or night lets go of the hour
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
  if (s.hour !== null) q.set('hour', s.hour.toFixed(1));
  else if (s.night) q.set('night', '1');
  if (s.insect !== null) q.set('insect', slugs[s.insect]!);
  if (s.follow !== null) q.set('follow', slugs[s.follow]!);
  if (s.needs !== null) q.set('needs', slugs[s.needs]!);
  if (s.evening !== null) q.set('evening', s.evening);
  if (s.tree !== null) q.set('tree', s.tree);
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
  if (/^\d{1,2}(\.\d)?$/.test(q.get('hour') ?? '')) out.hour = (Number(q.get('hour')) + (Number(q.get('hour')) < DAWN ? 24 : 0)); // 1 is one in the morning, at the end of the day's row
  const named = (key: string) => slugs.indexOf(q.get(key) ?? '');
  if (named('insect') >= 0) out.insect = named('insect');
  if (named('follow') >= 0) out.follow = named('follow');
  if (named('needs') >= 0) out.needs = named('needs');
  const evening = EVENINGS.find((e) => e.id === q.get('evening'));
  if (evening) [out.evening, out.night] = [evening.id, true];
  const tree = q.get('tree');
  if (tree && /^[a-z]{1,20}$/.test(tree)) out.tree = tree; // the tree knows its own branches (ui/tree.ts)
  return out;
}

export const slugOf = (name: string) => name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-');
