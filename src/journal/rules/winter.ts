// The meadow in winter: who is asleep in it, where, and when they are expected out again.
import { hasLife, LIFE, type Moment, type Stage } from '../art/life.ts';
import type { Species } from '../art/species.ts';
import { type HideKind, WINTER } from '../art/winter.ts';
import { flies } from './meadow.ts';
import { COLD } from './season.ts';

/** Hiding places up on twigs and trunks. The others are in the soil, the litter or the water, and go in the lower rows. */
const HIGH: ReadonlySet<HideKind> = new Set([
  'cocoon', 'girdle', 'rolledleaf', 'eggband', 'eggs', 'eggmass', 'eggcase', 'twigcaterpillar', 'bark', 'crevice', 'wood', 'woodpupa', 'gallery', 'hive',
]);
/** Hiding places that look much the same: a row of one kind is dull. */
const LIKE: Partial<Record<HideKind, string>> = { crevice: 'bark', pupa: 'soil', cell: 'soil', grub: 'soil', softgrub: 'soil', rootgrub: 'soil', burrow: 'soil', soileggs: 'soil' };

export interface Sleepers {
  high: number[];
  low: number[];
  /** how many went south instead */
  away: number;
}

/** Everyone who lives here, the likeliest first but every kind of hiding place early on. `peak`: the expected share on the best day;
 *  `photographed`: seen here this year. */
export function asleep(cast: readonly Species[], peak: ArrayLike<number>, photographed: (s: number) => boolean, room: { fliers: number; crawlers: number }): Sleepers {
  const kinds = new Map<string, number>();
  const here = cast
    .map((_, s) => ({ s, worth: peak[s]! * (photographed(s) ? 1.6 : 1) }))
    .filter((o) => o.worth > 1 / 900)
    .sort((a, b) => b.worth - a.worth)
    .map(({ s, worth }) => {
      const { as } = WINTER[cast[s]!.name]!;
      const kind = as === 'away' ? as : (LIKE[as] ?? as);
      const n = (kinds.get(kind) ?? 0) + 1;
      kinds.set(kind, n);
      return { s, as, worth: worth / n ** 2 };
    })
    .sort((a, b) => b.worth - a.worth);
  const out: Sleepers = { high: [], low: [], away: 0 };
  for (const { s, as } of here) {
    if (as === 'away') out.away++;
    else (HIGH.has(as) ? out.high : out.low).push(s);
  }
  // both rows run out on the same screenful: a few climb up or down
  const { high, low } = out;
  const n = Math.round(((high.length + low.length) * room.fliers) / (room.fliers + room.crawlers));
  while (high.length < n && low.length) high.push(...low.splice(Math.min(low.length - 1, room.crawlers), 1));
  while (high.length > n) low.push(high.pop()!);
  return out;
}

type Share = (s: number, day: number) => number;
/** Asleep, or not yet hatched. */
const INDOORS: ReadonlySet<Stage> = new Set(['winter', 'away', 'egg', 'pupa', 'pupabrown', 'cocoon', 'bed']);
/** The day an insect is expected out again: by its life story, if we have one (people photograph egg cases too), else when it reaches an eighth of its best week, by the photos people take. 0: never. */
export function wakes(name: string, s: number, share: Share, days: readonly number[], weeks: readonly number[]): number {
  const own = hasLife(name) && LIFE[name].find((m: Moment) => !INDOORS.has(m.stage));
  if (own) return own.from;
  const much = days.map((d) => share(s, d) * weeks[Math.min(47, Math.floor(d / 7))]!);
  const most = Math.max(...much);
  return most ? days[much.findIndex((v) => v > 0.12 * most)]! : 0;
}

/** The day butterflies start here: the third photo of one this year, or the day the first of them is expected, whichever is earlier. */
export function firstWings(cast: readonly Species[], seen: readonly Uint16Array[], share: Share, days: readonly number[], weeks: readonly number[]): number {
  const photos = cast.flatMap((sp, s) => (flies(sp) && sp.k === 'fly' && !sp.n ? [...seen[s]!] : [])).filter((d) => d >= 46).sort((a, b) => a - b);
  const cloak = cast.findIndex((sp) => sp.name === 'Mourning Cloak');
  return Math.min(photos[2] ?? 120, Math.max(75, wakes('Mourning Cloak', cloak, share, days, weeks) || 120));
}

/** The woolly bear is better known than the moth it becomes. */
export const calledOn = (name: string, day: number) => (day >= COLD && name === 'Isabella Tiger Moth' ? 'Woolly Bear' : name);
