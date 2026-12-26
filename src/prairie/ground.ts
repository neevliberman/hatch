// The cut face of the soil: 480 cm from side to side, 46 deep. Where its burrows and nests are, for the drawing (scripts/prairie/soil.ts) and for those that live in them.
export const WIDE = 480;
export const DEEP = 46;
export type P2 = readonly [x: number, y: number];
export interface Dig {
  of: string;
  /** the tunnel, from its mouth down */
  way: readonly P2[];
  r: number;
  /** rooms: where, half as wide, half as high */
  rooms: readonly (readonly [x: number, y: number, rx: number, ry: number])[];
}
export const DIGS: readonly Dig[] = [
  // an old mouse burrow, with the bumble bees' nest at its end
  { of: 'impatiens', way: [[82, 0], [88, -7], [101, -15], [113, -21]], r: 1.7, rooms: [[121, -22, 10, 6.5]] },
  // straight down, with rooms to the sides (3 to 12 inches)
  { of: 'digger', way: [[206, 0], [207, -10], [205, -21], [206, -27]], r: 0.95, rooms: [[198.5, -20, 3.4, 1.6], [214, -23.5, 3.4, 1.6], [201, -29, 3.4, 1.6]] },
  // slanting, up to 12 inches deep
  { of: 'cicadakiller', way: [[322, 0], [331, -8], [345, -15], [360, -22]], r: 1.6, rooms: [[365.5, -23.5, 4.8, 2.4], [351, -23.5, 4.8, 2.4], [339, -17, 4.6, 2.3]] },
  // bumble bee queens, asleep for the winter
  { of: 'queen', way: [[38, 0], [39, -4], [40, -8]], r: 0.8, rooms: [[41, -9.3, 1.9, 1.6]] },
  { of: 'queen', way: [[431, 0], [430, -5], [429, -9]], r: 0.8, rooms: [[428, -10.5, 1.9, 1.6]] },
  // where firefly larvae follow worms
  { of: 'firefly', way: [[150, -9], [162, -12], [176, -10], [186, -14]], r: 0.7, rooms: [] },
  { of: 'firefly', way: [[384, -10], [396, -14], [409, -12], [418, -17]], r: 0.7, rooms: [] },
  // grasshopper egg pods, an inch or so down
  { of: 'grasshopper', way: [], r: 0, rooms: [[276, -3.2, 0.9, 1.7], [289, -3.6, 0.9, 1.7], [298, -3, 0.9, 1.7]] },
];
/** Far below 0 inside a burrow, 0 at its wall: how deep into it, cm. */
export function hollow(x: number, y: number): number {
  let best = 0;
  for (const { way, r, rooms } of DIGS) {
    for (let k = 1; k < way.length; k++) {
      const [[ax, ay], [bx, by]] = [way[k - 1]!, way[k]!];
      const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      const d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
      if (d < r) best = Math.max(best, Math.sqrt(r * r - d * d));
    }
    for (const [cx, cy, rx, ry] of rooms) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d < 1) best = Math.max(best, Math.min(rx, ry) * Math.sqrt(1 - d * d));
    }
  }
  return best;
}
