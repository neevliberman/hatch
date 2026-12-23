// The stages of a life that the wings (wings.ts) and the winter pictures do not already show, 78 drawings in all.
// Large, so load it with import() when an insect is first opened; what each one is doing on a day is in life.ts.

import { hasLife, type LifeName, type Stage } from './life.ts';
import {
  BLACK_SWALLOWTAIL, CABBAGE_WHITE, MONARCH, MOURNING_CLOAK, TIGER_SWALLOWTAIL, VICEROY,
} from './stages/butterflies.ts';
import { CECROPIA_MOTH, ISABELLA_TIGER_MOTH, LUNA_MOTH } from './stages/moths.ts';
import {
  ASIAN_LADY_BEETLE, BIG_DIPPER_FIREFLY, CHINESE_MANTIS, COMMON_EASTERN_BUMBLE_BEE, COMMON_TRUE_KATYDID,
  COMMON_WHITETAIL, SCISSOR_GRINDER_CICADA,
} from './stages/others.ts';
import { Hand, type Stages } from './stages/hand.ts';

export const STAGES: Record<LifeName, Stages> = {
  Monarch: MONARCH,
  'Black Swallowtail': BLACK_SWALLOWTAIL,
  'Tiger Swallowtail': TIGER_SWALLOWTAIL,
  'Mourning Cloak': MOURNING_CLOAK,
  Viceroy: VICEROY,
  'Cabbage White': CABBAGE_WHITE,
  'Cecropia Moth': CECROPIA_MOTH,
  'Luna Moth': LUNA_MOTH,
  'Isabella Tiger Moth': ISABELLA_TIGER_MOTH,
  'Common Eastern Bumble Bee': COMMON_EASTERN_BUMBLE_BEE,
  'Common Whitetail': COMMON_WHITETAIL,
  'Asian Lady Beetle': ASIAN_LADY_BEETLE,
  'Big Dipper Firefly': BIG_DIPPER_FIREFLY,
  'Chinese Mantis': CHINESE_MANTIS,
  'Common True Katydid': COMMON_TRUE_KATYDID,
  'Scissor Grinder Cicada': SCISSOR_GRINDER_CICADA,
};

/** The same species and stage always gets the same strokes. */
function seedOf(text: string): number {
  let seed = 7;
  for (const letter of text) seed = (seed * 31 + letter.charCodeAt(0)) % 9973;
  return seed;
}

/** One stage, on a square sheet from -0.55 to 0.55, in ink or in pencil. Null if there is no such drawing: 'adult',
 *  'winter' and 'away' are drawn elsewhere. */
export function drawStage(name: string, stage: Stage, ink = true): Hand | null {
  if (!hasLife(name)) return null;
  const stages: Partial<Record<Stage, (pen: Hand) => void>> = STAGES[name];
  const draw = stages[stage];
  if (!draw) return null;
  const pen = new Hand(ink, seedOf(name + stage));
  draw(pen);
  return pen;
}
