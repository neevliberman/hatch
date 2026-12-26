// What a mower or a fire does to each insect on a given day. One idea: a stage of life is caught when the cut or the flames reach the place it is in and it cannot leave.
import { CAST, type Kind, type Stage } from './cast.ts';

/**
 * air: grown, and able to fly off. high: on plants above a high cut (10 inches). low: on plants below that, but above a low cut (4 inches).
 * litter: in dead grass and leaves on the ground. surface: in a nest on the ground. soil: underground.
 */
export type Place = 'air' | 'high' | 'low' | 'litter' | 'surface' | 'soil';
export type Act = 'high' | 'low' | 'burn';
export type Fate = 'caught' | 'leaves' | 'safe';
/** all: every one of its kind that is here now is caught. some: a part of them. none: they fly off or are out of reach. away: not in this prairie now. */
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

export function verdict(kind: Kind, day: number, act: Act): Verdict {
  const fates = here(kind, day).map((s) => fate(s.place, act));
  if (!fates.length) return 'away';
  if (fates.every((f) => f === 'caught')) return 'all';
  return fates.includes('caught') ? 'some' : 'none';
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

/** Flowers are what the grown ones live on: months when a cut takes them all at once. */
export const FLOWERING = { from: '04-20', to: '10-10' } as const;
export const hungry = (day: number, act: Act): boolean => (act === 'burn' || act === 'high' || act === 'low') && within(FLOWERING, day);
