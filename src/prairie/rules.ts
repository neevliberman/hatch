// What a mower or a fire does to each insect on a given day. One idea: a stage of life is caught when the cut or the flames reach the place it is in and it cannot leave.
import { CAST, type Kind, type Stage } from './cast.ts';

/**
 * air: grown, and able to fly off. high: on plants above a high cut (10 inches). low: on plants below that, but above a low cut (4 inches).
 * litter: in dead grass and leaves on the ground. surface: in a nest on the ground. soil: underground.
 */
export type Place = 'air' | 'high' | 'low' | 'litter' | 'surface' | 'soil';
export type Act = 'high' | 'low' | 'burn';
export type Fate = 'caught' | 'leaves' | 'safe';
/** all: every stage that cannot fly off is caught. some: a part of those. none: all out of reach. away: not in this prairie now. */
export type Verdict = 'all' | 'some' | 'none' | 'away';

export const REACH: Record<Act, readonly Place[]> = {
  high: ['high'],
  low: ['high', 'low', 'surface'],
  burn: ['high', 'low', 'litter', 'surface'],
};
export const fate = (place: Place, act: Act): Fate => (place === 'air' ? 'leaves' : REACH[act].includes(place) ? 'caught' : 'safe');

const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** '03-01' is day 60; leap days are left out */
export const dayOf = (date: string): number => {
  const [m, d] = date.split('-').map(Number) as [number, number];
  return LENGTHS.slice(0, m - 1).reduce((a, b) => a + b, 0) + d;
};
export const within = ({ from, to }: Pick<Stage, 'from' | 'to'>, day: number): boolean => {
  const [a, b] = [dayOf(from), dayOf(to)];
  return a <= b ? day >= a && day <= b : day >= a || day <= b;
};
export const here = (kind: Kind, day: number): readonly Stage[] => kind.stages.filter((s) => within(s, day));

/** What can fly off is left out: a kind whose butterflies escape still loses every caterpillar in the path. */
export function verdict(kind: Kind, day: number, act: Act): Verdict {
  const now = here(kind, day);
  if (!now.length) return 'away';
  const fates = now.filter((s) => s.place !== 'air').map((s) => fate(s.place, act));
  if (!fates.includes('caught')) return 'none';
  return fates.includes('safe') ? 'some' : 'all';
}
export interface Tally {
  all: readonly Kind[];
  some: readonly Kind[];
  none: readonly Kind[];
  away: readonly Kind[];
}
export function tally(day: number, act: Act, cast: readonly Kind[] = CAST): Tally {
  const by = (v: Verdict) => cast.filter((k) => verdict(k, day, act) === v);
  return { all: by('all'), some: by('some'), none: by('none'), away: by('away') };
}

/** What a day costs: a kind that loses all its young counts one, a kind that loses some of them a half. */
export const cost = (day: number, act: Act, cast: readonly Kind[] = CAST): number => {
  const { all, some } = tally(day, act, cast);
  return all.length + some.length / 2;
};
const next = (day: number, by = 1): number => ((day - 1 + by + 730) % 365) + 1;
export interface Stretch { from: number; to: number; cost: number }
/** The longest stretch of the year at the least cost, if two weeks or more: when a crew that can come once should come. */
export function best(act: Act, cast: readonly Kind[] = CAST): Stretch {
  const costs = Array.from({ length: 365 }, (_, d) => cost(d + 1, act, cast));
  for (const c of [...new Set(costs)].sort((a, b) => a - b)) {
    const ok = (day: number) => costs[day - 1]! <= c;
    if (costs.every((q) => q <= c)) return { from: 1, to: 365, cost: c };
    let found: Stretch & { long: number } = { from: 0, to: 0, cost: c, long: 0 };
    for (let d = 1; d <= 365; d++) {
      if (!ok(d) || ok(next(d, -1))) continue;
      let long = 1;
      while (ok(next(d, long))) long++;
      if (long > found.long) found = { from: d, to: next(d, long - 1), cost: c, long };
    }
    if (found.long >= 14) return { from: found.from, to: found.to, cost: c };
  }
  throw new Error('every year has a least cost');
}
