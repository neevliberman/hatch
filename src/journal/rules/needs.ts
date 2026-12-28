// "Could it live here?": what one insect lives on through the year, and which of it has been photographed near a place.
//
// The page may say that something was photographed, or that it was not and how many plant photos there were. Never that it is absent: a
// square with no milkweed photo is mostly a square nobody has walked. Nor which gap is best to plant: plots of milkweed that lie close
// together do not have the Monarch more often than lone ones, as far as photos can tell (tested in December 2026).
import type { PlantKind } from '../art/flora.ts';
import { ease } from './maths.ts';

export interface Need {
  /** what stands in the meadow for it; also its name in the data file */
  kind: PlantKind;
  name: string;
  /** the days it is of use: `leaf`, to its caterpillars; `nectar`, to the grown insect */
  leaf?: readonly [from: number, to: number];
  nectar: readonly [from: number, to: number];
  /** its color on the map, 0-1: its flower's; milkweed's is its leaves', which are what the caterpillars need */
  colour: readonly [number, number, number];
}
export interface Needs {
  /** what its young are called */
  young: string;
  /** they eat nothing but the first plant */
  plants: readonly Need[];
}

/** By the insect's line in the Atlas. The Monarch's flowers are those people most often recorded it at (art/homes.json), and all five are on
 *  the Xerces Society's list of nectar plants for Monarchs in the Midwest. Flowering dates: the middle 80% of their photos between 41
 *  and 44 degrees north; milkweed is photographed long after it has flowered, so for it June to early August. Leaves: from the first Monarchs of May to the last eggs of early September (art/life.ts). */
const TABLE: Readonly<Record<number, Needs>> = {
  0: {
    young: 'caterpillars',
    plants: [
      { kind: 'milkweed', name: 'milkweed', leaf: [132, 250], nectar: [160, 215], colour: [0.33, 0.58, 0.29] },
      { kind: 'coneflower', name: 'coneflower', nectar: [166, 264], colour: [0.86, 0.33, 0.55] },
      { kind: 'blazingstar', name: 'blazing star', nectar: [199, 257], colour: [0.6, 0.33, 0.78] },
      { kind: 'goldenrod', name: 'goldenrod', nectar: [195, 282], colour: [0.95, 0.68, 0.1] },
      { kind: 'aster', name: 'aster', nectar: [239, 284], colour: [0.33, 0.42, 0.85] },
    ],
  },
};
export const needsOf = (i: number): Needs | null => TABLE[i] ?? null;

const within = (span: readonly [number, number] | undefined, day: number) => span !== undefined && day >= span[0] && day <= span[1];
const TURN = 5; // days over which the map's color changes
/** How much each plant counts on a day, 0-1. */
export const useOn = (n: Needs, day: number): number[] =>
  n.plants.map((p) => {
    const from = Math.min(p.leaf?.[0] ?? 999, p.nectar[0]);
    const to = Math.max(p.leaf?.[1] ?? 0, p.nectar[1]);
    return ease(from - TURN, from + TURN, day) * (1 - ease(to - TURN, to + TURN, day));
  });
/** Those of use on a day, by their place in the list. */
export const inUse = (n: Needs, day: number): number[] => n.plants.flatMap((p, k) => (within(p.leaf, day) || within(p.nectar, day) ? [k] : []));

/** Its picture on a day: milkweed is in leaf before it flowers, and in pod after. */
export const looksOn = (p: Need, day: number): PlantKind => (p.kind !== 'milkweed' ? p.kind : day < p.nectar[0] ? 'milkleaf' : day > p.nectar[1] + 14 ? 'pods' : 'milkweed');

/** What was photographed near a place, in any year. */
export interface Around {
  /** photos of any plant: how much anyone has looked */
  looked: number;
  /** of each plant on the list */
  plants: readonly number[];
  /** and of the insect */
  insect: number;
}
/** Fewer plant photos than this say nothing about what grows there. */
export const FEW = 30;
export const RADIUS = 3; // miles

const list = (l: readonly string[]) => (l.length < 3 ? l.join(' or ') : `${l.slice(0, -1).join(', ')} or ${l.at(-1)}`);

/** The next plant it needs later in the season that was not photographed here, and from when; null if there is none. */
export function nextGap(n: Needs, day: number, a: Around): { name: string; day: number } | null {
  if (a.looked < FEW) return null;
  const now = new Set(inUse(n, day));
  const gaps = n.plants.flatMap((p, k) => (a.plants[k] || now.has(k) ? [] : [{ name: p.name, day: Math.min(p.leaf?.[0] ?? 999, p.nectar[0]) + TURN }]));
  return gaps.filter((g) => g.day > day).sort((x, y) => x.day - y.day)[0] ?? null;
}
/** The first day it needs anything here. */
export const firstNeed = (n: Needs): number => Math.min(...n.plants.map((p) => Math.min(p.leaf?.[0] ?? 999, p.nectar[0]))) + TURN;

/** The answer for a place and a day; '' when the insect needs nothing here then. */
export function answer(n: Needs, name: string, day: number, a: Around): string {
  const use = inUse(n, day);
  if (!use.length) return '';
  if (a.looked < FEW) return `Nobody can say: ${a.looked ? `only ${a.looked} plant photo${a.looked > 1 ? 's' : ''}` : 'no plant photos'} within ${RADIUS} miles.`;
  const names = (some: number[]) => list(some.map((k) => n.plants[k]!.name));
  const not = use.filter((k) => !a.plants[k]);
  const among = `in ${a.looked.toLocaleString('en-US')} plant photos within ${RADIUS} miles`;
  if (not.includes(0) && within(n.plants[0]!.leaf, day)) return `Not yet, by the photos: no milkweed ${among}. The ${n.young} eat nothing else.`;
  if (not.length) return `In part: no ${names(not)} ${among}.`;
  return `It could: what it needs on this day has been photographed within ${RADIUS} miles${a.insect ? `, and so has the ${name}` : `. The ${name} has not`}.`;
}
