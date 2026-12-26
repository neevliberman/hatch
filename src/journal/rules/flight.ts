// Whether the weather lets an insect fly. Rain keeps wings folded, and so does the cold: flight muscles have to be warm.
import type { Air } from '../data/weather.ts';
import type { Species } from '../art/species.ts';
import { ease } from './maths.ts';

/** 0 grounded, 1 as good as any day; halfway at the temperatures below, Fahrenheit.
 *  Butterflies: monarchs need air of 50 in sun and 60 under cloud (Journey North), taken for all of them.
 *  Bumble bees: down to 41, 5 °C (Corbet et al. 1993). They warm themselves by shivering, so clouds do not matter.
 *  All others: 55, an estimate. */
export function canFly(sp: Species, { warm, rain, cloud }: Air): number {
  const dry = 1 - ease(0.1, 1, rain);
  const butterfly = sp.k === 'fly' && !sp.body && !sp.n;
  const least = /Bumble/.test(sp.name) ? 41 : butterfly ? 50 + 10 * ease(0.5, 0.9, cloud) : 55;
  return dry * ease(least - 6, least + 6, warm);
}
