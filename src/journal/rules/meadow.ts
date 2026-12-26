// Who is out at one spot on one day, and in what order they line up.
import type { Species } from '../art/species.ts';
import { isAloft } from './home.ts';
import { DROWSY } from './hour.ts';

/** A stored chance back to a share of insect photos; 0 means under 1 in 100,000. */
export const shareOf = (q: number) => (q < 1 ? 0 : 10 ** ((q / 255) * 5 - 5));

const FLIERS = new Set<Species['k']>(['fly', 'bee', 'wasp', 'hover', 'dragon', 'damsel']);
export const flies = (sp: Species) => FLIERS.has(sp.k);
/** Look-alikes: two of one group side by side make a dull row. */
export function group(sp: Species): string {
  if (sp.k === 'damsel') return 'dragon';
  if (sp.k === 'beetle') return sp.b;
  if (sp.k === 'fly') return sp.body ?? sp.w;
  return sp.k;
}

export interface Outlook {
  /** the species' line in the cast */
  s: number;
  /** its expected share here today */
  now: number;
  /** and on its best day of the year here */
  peak: number;
}
/** Is it about at all, as far as Hatch can tell? */
export const isOut = (o: Outlook) => o.now > 1 / 4000 && o.now > 0.12 * o.peak;

/** The day of the year when most of them are photographed, going by its share of the photos and how many are taken; 0: it is not expected
 *  at all. `days`: those the shares are known for. */
export function bestDay(share: (day: number) => number, days: readonly number[], weeks: readonly number[]): number {
  let most = 0;
  let best = 0;
  for (const d of days) {
    const v = share(d) * weeks[Math.min(weeks.length - 1, Math.floor(d / 7))]!;
    if (v > most) [most, best] = [v, d];
  }
  return best;
}

export interface Lineup {
  cast: readonly Species[];
  outlook: readonly Outlook[];
  night: boolean;
  /** how awake each is at this hour, 0-1; none: by day all of the day's, by night all of the night's */
  awake?: (s: number) => number;
  /** 0-1, season.ts busyness */
  busy: number;
  /** insects never recorded on this page, with the chance someone will */
  firsts: ReadonlyMap<number, number>;
  /** places on one screen */
  room: { fliers: number; crawlers: number };
}

/** Every insect out here today, in stretches of one screen each. In each stretch a third of the places go to insects never recorded
 *  here; then the likeliest come first, though a second of the same group has to be likelier. Early and late in the year fewer are
 *  about. */
export function lineup(l: Lineup): { fliers: number[]; crawlers: number[] } {
  const out = l.outlook
    .filter((o) => isOut(o) && (l.awake ? l.awake(o.s) > DROWSY : Boolean(l.cast[o.s]!.n) === l.night))
    .map((o) => ({ ...o, worth: o.now * (o.now / o.peak) ** 0.4 * (l.awake?.(o.s) ?? 1) ** 2 }))
    .sort((a, b) => b.worth - a.worth);

  const line = (flying: boolean, per: number): number[] => {
    const left = out.filter((o) => isAloft(l.cast[o.s]!) === flying);
    const total = Math.ceil(left.length * l.busy ** 1.5);
    const row: number[] = [];
    while (per > 0 && row.length < total) {
      const end = Math.min(total, row.length + per);
      const groups = new Map<string, number>();
      const take = (o: (typeof left)[number]) => {
        left.splice(left.indexOf(o), 1);
        row.push(o.s);
        const g = group(l.cast[o.s]!);
        groups.set(g, (groups.get(g) ?? 0) + 1);
      };
      const hope = (o: Outlook) => (l.firsts.get(o.s) ?? 0) * (o.now / o.peak);
      const firsts = left.filter((o) => l.firsts.has(o.s)).sort((a, b) => hope(b) - hope(a));
      for (const o of firsts.slice(0, Math.floor(per / 3))) if (row.length < end) take(o);
      const value = (o: (typeof left)[number]) => o.worth / (1 + 0.7 * (groups.get(group(l.cast[o.s]!)) ?? 0));
      while (row.length < end) take(left.reduce((a, b) => (value(b) > value(a) ? b : a)));
    }
    return row;
  };
  return { fliers: line(true, l.room.fliers), crawlers: line(false, l.room.crawlers) };
}

/** A chance in words: "about 3 in 10". */
export function odds(chance: number): string {
  if (chance > 0.94) return 'almost certain';
  return chance >= 0.15 ? `about ${Math.round(chance * 10)} in 10` : `about 1 in ${Math.round(1 / chance)}`;
}
