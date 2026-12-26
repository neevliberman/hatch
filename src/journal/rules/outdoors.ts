// The look of the outdoors on a day: snow, the height of the sun, leaves, what drifts in the air, the moon. Typical for the middle of
// the seven states, not measured. Days run on past the new year: 60 is 1 March, 424 is 28 February.
import { ease, clamp, lerp } from './maths.ts';
import type { Point } from './space.ts';

type Rgb = [number, number, number];
type Stop = readonly [day: number, r: number, g: number, b: number];

/** 0 bare ground, 1 snow everywhere: down in December, going from mid February, the last of it gone by mid March. */
export const snowOn = (day: number) => Math.max(ease(338, 354, day) * (1 - 0.65 * ease(404, 424, day)), 0.35 * (1 - ease(60, 76, day)));

/** 0 high summer sun, 0.9 the low, warm light of winter. */
export const low = (day: number) => ease(230, 330, day) * 0.9 + (1 - ease(60, 130, day)) * 0.6;

const LEAF: readonly Stop[] = [
  [60, 0xb9, 0xa1, 0x84],
  [118, 0xc9, 0xcf, 0x74],
  [140, 0x8f, 0xb3, 0x5e],
  [200, 0x5f, 0x91, 0x52],
  [262, 0x7f, 0x9a, 0x4e],
  [285, 0xc9, 0x8a, 0x3c],
  [305, 0xa8, 0x5f, 0x38],
  [330, 0x8d, 0x62, 0x48],
];
/** The leaves of the far oaks. `out`, 0-1: how many are on the trees; they open in early May and fall in November, and an oak keeps a
 *  few all winter. `colour`, 0-1. */
export function leaves(day: number): { out: number; colour: Rgb } {
  let k = 0;
  while (k < LEAF.length - 2 && day > LEAF[k + 1]![0]) k++;
  const [a, b] = [LEAF[k]!, LEAF[k + 1]!];
  const t = clamp((day - a[0]) / (b[0] - a[0]));
  const colour: Rgb = [lerp(a[1], b[1], t) / 255, lerp(a[2], b[2], t) / 255, lerp(a[3], b[3], t) / 255];
  return { out: ease(112, 146, day) * (1 - 0.93 * ease(292, 324, day)), colour };
}

export interface Falling {
  snow: number;
  leaves: number;
  /** milkweed's */
  floss: number;
  fireflies: number;
  rain: number;
}
/** What drifts in the air, each 0-1. `night`: 0 day, 1 night. */
export function falling(day: number, night: number, rain = 0): Falling {
  return {
    snow: ease(344, 356, day) * (1 - ease(405, 420, day)),
    leaves: 0.5 * ease(278, 296, day) * (1 - ease(318, 332, day)),
    floss: 0.3 * ease(268, 282, day) * (1 - ease(312, 326, day)),
    fireflies: 0.8 * ease(152, 176, day) * (1 - ease(200, 222, day)) * ease(0.35, 0.8, night) * (1 - rain),
    rain: ease(0, 0.15, rain) * (0.25 + 0.75 * rain),
  };
}

/** Which sky a spot has: the clouds stand differently over the next town, and the same every visit. */
export const skySeed = (spot: Point) => (((spot.x * 7.3 + spot.z * 11.7) % 6) + 6) % 6;

/** How much of a sunset: only on the way between day and night. */
export const dusk = (night: number) => 4 * night * (1 - night);

/** The colour the far ground and the lowest sky both fade to, so that the horizon is no line. */
export function haze(night: number): Rgb {
  const glow = 0.6 * dusk(night);
  const at = (day: number, dark: number, fire: number) => {
    const plain = lerp(day, dark, night);
    return lerp(plain, lerp(plain, fire, 0.8) * (1 - 0.25 * night), glow);
  };
  return [at(0.965, 0.213, 1), at(0.945, 0.266, 0.66), at(0.905, 0.45, 0.42)];
}

const MS = 864e5;
const wrap = (v: number) => v - Math.floor(v);
/** The moon that evening (ten o'clock, Central): 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. From the mean moon plus its six
 *  largest swings (Meeus, Astronomical Algorithms, 48), good to an hour or so in any year of this century. */
export function moonPhase(year: number, day: number): number {
  const t = Date.UTC(year, 0, Math.round(day), 28) / MS - 10957.5; // days since noon on 1 January 2000
  const angle = (at: number, perDay: number) => ((at + perDay * t) * Math.PI) / 180;
  const D = angle(297.85, 12.190749); // from the sun to the moon
  const M = angle(357.53, 0.9856003); // the sun along its own path
  const N = angle(134.963, 13.064993); // and the moon along its
  const swing =
    6.289 * Math.sin(N) - 2.1 * Math.sin(M) + 1.274 * Math.sin(2 * D - N) + 0.658 * Math.sin(2 * D) + 0.214 * Math.sin(2 * N) + 0.11 * Math.sin(D);
  return wrap((D * 180) / Math.PI / 360 + swing / 360);
}
