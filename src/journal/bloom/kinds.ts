// The plants that have a body, each built as it grows. Millimetres.
import { aster, blazingstar, compass, coneflower, palecone, susan } from './daisies.ts';
import { goldenrod } from './goldenrod.ts';
import { cherry, milkleaf, milkleafDry, stem, stemDry, stick } from './leaves.ts';
import type { Bloom } from './mesh.ts';
import { milkweed } from './milkweed.ts';
import { alexanders, bergamot, lupine, phlox, pods, shootingstar, spiderwort, violet } from './others.ts';

export const BLOOMS = {
  milkweed, goldenrod, susan, aster, compass, coneflower, palecone, blazingstar, alexanders, bergamot, lupine, phlox, pods, shootingstar, spiderwort, violet,
  milkleaf, 'milkleaf-dry': milkleafDry, cherry, stem, 'stem-dry': stemDry, stalk: stick,
} as const;
export type Built = keyof typeof BLOOMS;

const KEEP = 2;
const have = new Map<Built, Bloom>();
/** Built once for all who draw it or look for a seat on it. */
export function grown(kind: Built): Bloom {
  const bloom = have.get(kind) ?? BLOOMS[kind]();
  have.delete(kind);
  have.set(kind, bloom);
  for (const old of [...have.keys()].slice(0, -KEEP)) have.delete(old);
  return bloom;
}
