// The page's ground: x east, z south, one unit = one degree of latitude. Longitude is squeezed by one fixed factor (true at
// 43.2° N, the middle of the seven states), so a circle on the ground is a circle on the map. pipeline/journal/pack.py measures
// with the same factor.
import { clamp, lerp } from './maths.ts';

export const KX = Math.cos((43.2 * Math.PI) / 180);
const LNG0 = -89;
const LAT0 = 43;

export const xOf = (lng: number) => (lng - LNG0) * KX;
export const zOf = (lat: number) => LAT0 - lat;
export const lngOf = (x: number) => x / KX + LNG0;
export const latOf = (z: number) => LAT0 - z;

/** The map's opening centre: the middle of the seven states. */
export const HOME = { x: 0.15, z: 0.1 };
/** On a phone the map stands higher, with room under it for the insects of the season; on a small one, only a
 *  little. A tablet's map is so large that it needs the middle, clear of the label. On a
 *  desktop it stands a little higher, clear of the note. */
export const homeFor = (w: number, h: number): Point => (h > w && w < 600 ? { x: HOME.x, z: h < SMALL ? 1 : 2.4 } : w > h && h >= 560 ? { x: HOME.x, z: HOME.z + 0.5 } : HOME);
/** A phone lower than this, pixels, has room for two insects under the map. */
export const SMALL = 770;
/** How far the map can be dragged. */
export const clampToMap = (x: number, z: number) => ({ x: clamp(x, -6.6, 6.6), z: clamp(z, -6.4, 6.6) });

export interface Point {
  x: number;
  z: number;
}
/** The nearest of some points, and how far away it is. */
export function nearest(points: readonly Point[], x: number, z: number): { index: number; distance: number } {
  let index = -1;
  let best = Infinity;
  for (let k = 0; k < points.length; k++) {
    const p = points[k]!;
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) {
      best = d;
      index = k;
    }
  }
  return { index, distance: Math.sqrt(best) };
}

const REACH = 0.55; // further from every cell than this, there is no forecast: "Hatch covers seven states so far"
const SHORE = 0.33; // between the two, a tap lands on the nearest cell instead (a tap just off the coast)
/** Where a tap on the map lands, or null outside the seven states. */
export function landing(cells: readonly Point[], x: number, z: number): Point | null {
  const { index, distance } = nearest(cells, x, z);
  if (distance > REACH) return null;
  return distance > SHORE ? cells[index]! : { x, z };
}

const MILES = 69; // to a degree of latitude
const COMPASS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
export type Town = readonly [name: string, lng: number, lat: number];
/** What the label calls a spot: "near Madison, WI", or "15 mi NW of Madison, WI". */
export function placeName(towns: readonly Town[], x: number, z: number): string {
  const { index, distance } = nearest(towns.map(([, lng, lat]) => ({ x: xOf(lng), z: zOf(lat) })), x, z);
  const [name, lng, lat] = towns[index]!;
  const miles = Math.round((distance * MILES) / 5) * 5;
  if (miles < 5) return `near ${name}`;
  const turn = Math.round(Math.atan2(z - zOf(lat), x - xOf(lng)) / (Math.PI / 4));
  return `${miles} mi ${COMPASS[(turn + 8) % 8]} of ${name}`;
}

export const between = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t) });
