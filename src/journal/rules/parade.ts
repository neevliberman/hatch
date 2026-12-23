// The insects that stand beside the map for the season: whichever are at their height across the seven states, by day or by night.
import type { Species } from '../art/species.ts';
import { COLD } from './season.ts';

/** In winter: three that show three ways through it. */
const WINTER_CAST: Readonly<Record<string, number>> = { 'Mourning Cloak': 3, 'Isabella Tiger Moth': 2, 'Common Eastern Bumble Bee': 1 };
/** Big wings read best at this size. */
const SHOWY: Partial<Record<Species['k'], number>> = { fly: 1.7, beetle: 0.8, bug: 0.8 };

export interface Star {
  s: number;
  /** its place, 0 to 2 */
  place: number;
  /** its score when it came on */
  best: number;
}
export type Regional = (s: number, day: number) => number;

/** How much a species deserves a place on this day, or this night (`dark`); 0: not at all. `peak`: its best regional share of the year. */
export function score(sp: Species, s: number, day: number, dark: boolean, regional: Regional, peak: number): number {
  if (day >= COLD) return WINTER_CAST[sp.name] ?? 0;
  const now = regional(s, day);
  if (Boolean(sp.n) !== dark || !now) return 0;
  return now ** 0.42 * (now / peak) * (SHOWY[sp.k] ?? 1);
}

/** Who stands there now. One stays until it is well past the height it came on at, so they do not flicker. */
export function choose(cast: readonly Species[], were: readonly Star[], places: number, scoreOf: (s: number) => number): Star[] {
  const stars = were.filter((o) => o.place < places && scoreOf(o.s) >= 0.62 * o.best && scoreOf(o.s) > 0);
  const kinds = new Set(stars.map((o) => cast[o.s]!.k));
  const rest = cast
    .map((_, s) => ({ s, best: scoreOf(s) }))
    .filter((o) => o.best > 0 && !were.some((w) => w.s === o.s))
    .sort((a, b) => b.best - a.best);
  for (let place = 0; place < places; place++) {
    if (stars.some((o) => o.place === place)) continue;
    // three different kinds if there are, though two butterflies may meet
    const n = Math.max(0, rest.findIndex((o) => !kinds.has(cast[o.s]!.k) || (cast[o.s]!.k === 'fly' && kinds.size > 1)));
    const [next] = rest.splice(n, 1);
    if (!next) break;
    kinds.add(cast[next.s]!.k);
    stars.push({ ...next, place });
  }
  return stars.sort((a, b) => a.place - b.place);
}
