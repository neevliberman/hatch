// "Flies with": the insects one is most often out with. Those whose expected season here overlaps its own the most, the commoner ones
// first, of several kinds: from the same numbers as the season line.
import type { Species } from '../art/species.ts';
import { GROWS, type PlantKind, TALL } from '../art/flora.ts';
import { group } from './meadow.ts';
import { COLD } from './season.ts';

/** These keep to the ground, dead wood or water, never a flower. */
const LOW = new Set(['Six-spotted Tiger Beetle', 'Bronzed Tiger Beetle', 'Black Carpenter Ant', 'Winter Ant', 'Horned Passalus', 'Reddish-brown Stag Beetle', 'American Carrion Beetle', 'White-spotted Sawyer', 'Chalk-fronted Corporal']);

export const matesTitle = ({ k }: Species) => (k === 'ant' || k === 'mantis' || k === 'bug' || k === 'hopper' ? 'Found with' : 'Flies with');

/** Up to five, the largest first. */
export function matesOf(cast: readonly Species[], s: number, days: readonly number[], share: (s: number, day: number) => number, peak: ArrayLike<number>): number[] {
  const season = (o: number): number[] | null => {
    const y = days.map((d) => (d < COLD ? share(o, d) : 0));
    const all = y.reduce((a, b) => a + b, 0);
    return all ? y.map((v) => v / all) : null;
  };
  const own = season(s);
  if (!own) return [];
  const night = Boolean(cast[s]!.n);
  const left = cast.flatMap((sp, o) => {
    if (o === s || Boolean(sp.n) !== night || LOW.has(sp.name) || peak[o]! < 1 / 900) return [];
    const y = season(o);
    if (!y) return [];
    const overlap = y.reduce((a, v, k) => a + Math.sqrt(v * own[k]!), 0);
    const air = sp.k === 'dragon' || sp.k === 'damsel' ? 0.6 : 1; // they rest on a flower less often
    return [{ s: o, kind: group(sp), worth: overlap ** 4 * Math.min(1, peak[o]! * 60) ** 0.35 * air }];
  });
  const out: number[] = [];
  const kinds = new Map<string, number>();
  while (out.length < 5 && left.length) {
    const value = (o: (typeof left)[number]) => o.worth * 0.72 ** (kinds.get(o.kind) ?? 0);
    const best = left.reduce((a, b) => (value(b) > value(a) ? b : a));
    left.splice(left.indexOf(best), 1);
    kinds.set(best.kind, (kinds.get(best.kind) ?? 0) + 1);
    out.push(best.s);
  }
  return out.sort((a, b) => cast[b]!.mm - cast[a]!.mm);
}

/** The day's plants to sit on: the three tallest behind, two in bloom in front, each with one of its three pictures. */
export function seatsOn(day: number): string[] {
  const grown = GROWS(day);
  const kinds = [...new Set(grown)].filter((k) => !/tuft|grass|straw|shoots/.test(k) || grown.length < 6).sort((a, b) => TALL[b] - TALL[a]);
  const bloom = kinds.filter((k) => !/stem|stalks|twigs|pods|seedhead/.test(k));
  const back: PlantKind[] = [...bloom, ...kinds.filter((k) => !bloom.includes(k))].slice(0, 3);
  const front = bloom.filter((k) => !back.includes(k)).sort((a, b) => TALL[a] - TALL[b]).slice(0, 2);
  while (back.length < 3) back.push(back[0] ?? 'grass');
  while (front.length < 2) front.push(bloom.at(-1) ?? kinds.at(-1) ?? 'grass');
  return [back[1]!, back[0]!, back[2]!, front[0]!, front[1]!].map((k, n) => k + ((n * 2 + 1) % 3));
}
