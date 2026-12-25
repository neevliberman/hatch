// The view behind the meadow, one picture for each look of the year, and where it stands on this screen.
import { clamp } from './maths.ts';
import { FOV, R_MEADOW, S, type Screen } from './zoom.ts';

export type Look = 'bare' | 'spring' | 'summer' | 'autumn' | 'winter';
/** From each day on, the look the land turns to, and how many days that takes. */
const YEAR: readonly (readonly [from: number, look: Look, days: number])[] = [
  [60, 'bare', 16], [108, 'spring', 32], [146, 'summer', 26], [262, 'autumn', 32], [300, 'bare', 24], [338, 'winter', 16], [404, 'bare', 20],
];
const THAW = 0.65; // the snow never quite goes in February: it stays in patches

/** The two looks of a day, and how far the second has come, 0-1. */
export function looksOn(day: number): { from: Look; to: Look; mix: number } {
  let k = 0;
  while (k < YEAR.length - 1 && day >= YEAR[k + 1]![0]) k++;
  const [begun, to, days] = YEAR[k]!;
  const m = clamp((day - begun) / days);
  const last = k === YEAR.length - 1;
  return { from: k ? YEAR[k - 1]![1] : 'winter', to, mix: last ? m * THAW : k ? m : THAW + (1 - THAW) * m };
}
/** The look after this one, to have it ready. */
export const nextLook = (day: number): Look => (YEAR.find(([from]) => from > day) ?? YEAR[0]!)[1];

/** The pictures, in their own pixels: the horizon is this far down, and they are drawn for eyes that far off. */
export const LAND = { w: 3300, h: 1700, horizon: 900 } as const;
/** How far behind the insects it stands, metres. */
export const BACK = 26;
/** How large the picture lies on this screen: screen pixels to one of its own. It reaches both sides and the foot. */
const scaleOn = (s: Screen) => Math.max(1 / 3, (s.w / LAND.w) * 1.1, (s.h / 2 - (s.w > s.h ? 130 : 150)) / (LAND.h - LAND.horizon - 10));
/** The middle of each picture, this wide, is a file of its own: enough for a phone. */
export const MIDDLE = 1500;
/** How much of its width a screen can ever show: a phone keeps a third of the picture. */
export const stripFor = (s: Screen) => Math.min(LAND.w, Math.ceil((s.w / scaleOn(s) + 300) / 100) * 100);
/** Its size in metres, and how high its middle stands. */
export function standsAt(s: Screen, strip: number): { wide: number; tall: number; middle: number } {
  const metre = (2 * (BACK + R_MEADOW / S) * Math.tan((FOV * Math.PI) / 360)) / s.h; // to a screen pixel, that far off
  const one = scaleOn(s) * metre;
  return { wide: strip * one, tall: LAND.h * one, middle: (LAND.horizon - LAND.h / 2) * one + 0.02 };
}
