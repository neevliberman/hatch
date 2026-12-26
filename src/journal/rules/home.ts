// Where each insect settles: on the flowers people have recorded it at, on leaves, bark or bare ground. The table is art/homes.json,
// made from the research in the project's `resting` folder; flower counts are from Global Biotic Interactions.
import HOMES from '../art/homes.json' with { type: 'json' };
import { GROWS, type PlantKind, TALL, type Trunk } from '../art/flora.ts';
import type { Species } from '../art/species.ts';
import { flies } from './meadow.ts';

export type Place = 'flower' | 'milkleaf' | 'pods' | 'leaf' | 'treeleaf' | 'stem' | 'grass' | 'bark' | 'log' | 'ground';
export interface Home {
  at: Place;
  /** what stands in the meadow for it */
  plant: PlantKind;
}
type Row = readonly [places: readonly Place[], flowers: Readonly<Partial<Record<PlantKind, number>>>, head?: 'down' | null, tree?: Trunk];
const TABLE = HOMES as unknown as Record<string, Row>;
const rowOf = (sp: Species): Row => TABLE[sp.i] ?? [['leaf'], {}];

export const GRASSES: readonly PlantKind[] = ['bigbluestem', 'grass', 'copper', 'bluestem', 'straw', 'shoots', 'tuft', 'drytuft'];
const BLOOMS: readonly PlantKind[] = [
  'violet', 'shootingstar', 'alexanders', 'phlox', 'lupine', 'spiderwort', 'palecone', 'milkweed', 'coneflower', 'bergamot', 'susan', 'compass', 'blazingstar', 'goldenrod', 'aster',
];
/** One it is seen at this much less than at its favourite will do as well, so that a page is not all one flower. */
const NEARLY = 0.3;
/** What stands in a tall seat is at least this tall, or its insect would hang among the names of those in front. */
const REACHES = 0.6;
const inLeaf = (day: number) => day >= 118 && day <= 290;

const SPROUTS = 125; // milkweed comes up in early May

/** It spends its time on the ground or on fallen wood, so it is not hung in the air. */
export const isGrounded = (sp: Species): boolean => ['ground', 'log'].includes(rowOf(sp)[0][0]!);
/** In the air, or up on something. */
export const isAloft = (sp: Species): boolean => flies(sp) && !isGrounded(sp);
export const headDown = (sp: Species): boolean => rowOf(sp)[2] === 'down';
/** The tree it keeps to, such as white birch for the White Underwing; for most, any will do. */
export const treeOf = (sp: Species): Trunk => rowOf(sp)[3] ?? 'snag';

/** Its place on a day, the first on its list that is to be had. `nth` varies it from seat to seat; `stands`: what grows there already, kept
 *  if it will do. */
export function homeOf(sp: Species, day: number, nth = 0, on: 'tall' | 'low' = 'tall', stands: PlantKind | null = null): Home {
  const [places, visits] = rowOf(sp);
  const grown = [...new Set(GROWS(day))].filter((k) => on === 'low' || TALL[k] >= REACHES);
  const grassy = grown.find((k) => GRASSES.includes(k)) ?? (on === 'tall' ? 'stalks' : 'grass');
  // up there is no bare soil: some other place it uses, or else a dead trunk
  const some = on === 'low' ? places : places.filter((at) => at !== 'ground' && at !== 'log');
  const one = (kinds: readonly PlantKind[]) => (stands && kinds.includes(stands) ? stands : kinds[nth % kinds.length]!);
  for (const at of some) {
    if (at === 'flower') {
      // pale coneflowers are counted with the others
      const at_ = (k: PlantKind) => visits[k === 'palecone' ? 'coneflower' : k] ?? 0;
      const open = grown.filter((k) => BLOOMS.includes(k) && at_(k)).sort((a, b) => at_(b) - at_(a));
      if (open[0]) return { at, plant: one(open.filter((k) => at_(k) >= NEARLY * at_(open[0]!))) };
    } else if (at === 'milkleaf') {
      if (day >= 140 && day < 285) return { at, plant: day < 236 ? 'milkweed' : 'pods' };
      if (day >= SPROUTS && day < 140) return { at, plant: 'stalks' }; // young milkweed, at the foot of last year's stalks
    } else if (at === 'pods') {
      if (day >= 236 && day < 340) return { at, plant: 'pods' };
    } else if (at === 'leaf') {
      const leafy = grown.filter((k) => BLOOMS.includes(k)).sort((a, b) => (TALL[b] - TALL[a]) * (on === 'tall' ? 1 : -1));
      if (inLeaf(day)) return { at, plant: leafy.length ? one(leafy.slice(0, Math.ceil((leafy.length * 2) / 3))) : 'cherry' };
    } else if (at === 'treeleaf') {
      if (inLeaf(day)) return { at, plant: 'cherry' };
    } else if (at === 'stem') return { at, plant: sp.k === 'dragon' || sp.k === 'damsel' || on === 'tall' ? 'stalks' : grassy };
    else if (at === 'grass') return { at, plant: grassy };
    else if (at === 'bark') return { at, plant: on === 'tall' ? treeOf(sp) : 'log' };
    else return { at, plant: at === 'log' ? 'log' : 'earth' };
  }
  if (on === 'tall' && isGrounded(sp)) return { at: 'bark', plant: treeOf(sp) };
  // before anything is in leaf, and after
  return { at: 'grass', plant: grassy };
}
