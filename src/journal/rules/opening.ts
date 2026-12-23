// The first seconds. A new visitor sees the map drawn by pen, then the whole year run up to today while the view draws back. Someone
// who has been here before sees it drawn quickly, and goes on down to their last meadow.
import { clamp, ease, lerp } from './maths.ts';
import { FIRST_DAY } from './season.ts';
import type { Point } from './space.ts';
import type { Screen } from './zoom.ts';

export interface Scene {
  /** how far the pen has got, 0-1 */
  drawn: number;
  day: number;
  R: number;
  focus: Point;
  /** how many lines of the key are up */
  key: number;
  done: boolean;
}
const LAKE: Point = { x: 1.35, z: 0.5 }; // Lake Michigan, where the pen starts

export function openingAt(t: number, back: boolean, today: number, fit: number, home: Point, s: Screen): Scene {
  const far = back ? ease(0.2, 1.8, t) : ease(1.2, 7, t);
  return {
    drawn: ease(0, back ? 1.5 : 2.6, t),
    day: back ? today : lerp(FIRST_DAY, today, clamp((t - 2) / 7.4)),
    R: fit * lerp(s.h > s.w ? 0.56 : 0.74, 1, far),
    focus: { x: lerp(LAKE.x, home.x, far), z: lerp(LAKE.z, home.z, far) },
    key: back ? 3 : [1.2, 2.6, 3.6].filter((from) => t > from).length,
    done: t > (back ? 1.9 : 9.5),
  };
}
