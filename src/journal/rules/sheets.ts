// Which sheets of the finer map are in view (map/sheets.ts draws them).
import { ease } from './maths.ts';
import type { Point } from './space.ts';
import { type Screen, unitsPerPixel } from './zoom.ts';

/** The map picture's side, map units, centered on the origin. */
export const MAP = 14.6;
const ACROSS = 4;
const MOST = 6;
/** Out in the corners there is no land: these two were never drawn. */
const BLANK = new Set(['03', '30']);

/** 1 far out, 0 where the finer drawing has taken over. `zoom`: the distance as a share of the one that fits the whole map. */
export const finer = (zoom: number) => ease(0.36, 0.5, zoom);

/** "12" is the second column from the left and the third row from the top. The nearest to the middle of the screen come first. */
export function sheetsNear(v: Screen & { R: number; focus: Point }): string[] {
  const u = unitsPerPixel(v, v.R) / 2;
  const at = (p: number) => (p / MAP + 0.5) * ACROSS;
  const { x, z } = v.focus;
  const list: { name: string; far: number }[] = [];
  for (let i = Math.max(0, Math.floor(at(x - v.w * u))); i <= Math.min(ACROSS - 1, at(x + v.w * u)); i++)
    for (let j = Math.max(0, Math.floor(at(z - v.h * u))); j <= Math.min(ACROSS - 1, at(z + v.h * u)); j++)
      if (!BLANK.has(`${i}${j}`)) list.push({ name: `${i}${j}`, far: Math.hypot(i + 0.5 - at(x), j + 0.5 - at(z)) });
  return list.sort((a, b) => a.far - b.far).slice(0, MOST).map((o) => o.name);
}
