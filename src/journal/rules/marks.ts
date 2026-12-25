// Photos on the map. From far away several share one ink mark, larger for more; closer in, the same marks come apart, down to one for each
// photo. Neighbours are found on a honeycomb whose cells are as wide as a mark may grow, so marks never pile up over a city.
import { clamp, ease } from './maths.ts';

/** a photo counts for this many days */
export const DRIES = 21;
/** how much of its ink a photo has left, `age` days on */
export const wet = (age: number): number => (age < 0 || age >= DRIES ? 0 : ease(0, 0.8, age) * (1 - ease(15, DRIES, age)));

/** The width of the honeycomb's cells at this scale, map units. It halves and doubles, so that a mark's photos stay together until it comes
 *  apart in one go; and it keeps the width it `was` for a little longer, so that it cannot flicker between two. `unit`: map units to a pixel. */
export function comb(unit: number, was = 0): number {
  if (was > unit * 10.5 && was < unit * 23.5) return was;
  return 2 ** Math.ceil(Math.log2(unit * 11.5));
}

/** A mark's radius, pixels: `n` photos (a drying one counts for less than one) in a cell `cell` pixels wide. `one`: a single photo's. */
export const radius = (n: number, cell: number, one: number): number => {
  const most = Math.max(Math.min(cell * 0.44, 5.4), one);
  return n < 1 ? one * Math.sqrt(n) : one + (most - one) * (1 - Math.exp(-(Math.sqrt(n) - 1) / 13));
};

const ROW = Math.sqrt(3) / 2;

/** Gathers photos into marks. Kept between frames, so that a playing season makes no garbage. */
export class Marks {
  private readonly at = new Map<number, number>();
  /** x, z, photos, of each mark */
  out = new Float32Array(3 * 1024);
  count = 0;

  clear(): void {
    this.at.clear();
    this.count = 0;
  }
  add(x: number, z: number, n: number, cell: number): void {
    // the nearest centre of two rows of a honeycomb
    const row = z / (cell * ROW);
    let bestR = 0;
    let bestQ = 0;
    let best = Infinity;
    for (let r = Math.floor(row); r <= Math.floor(row) + 1; r++) {
      const q = Math.round(x / cell - (r & 1) / 2);
      const d = (x - (q + (r & 1) / 2) * cell) ** 2 + (z - r * cell * ROW) ** 2;
      if (d < best) {
        best = d;
        bestR = r;
        bestQ = q;
      }
    }
    const key = (bestR + 0x8000) * 0x10000 + (bestQ + 0x8000);
    let k = this.at.get(key);
    if (k === undefined) {
      k = this.count++;
      this.at.set(key, k);
      if (3 * this.count > this.out.length) {
        const more = new Float32Array(this.out.length * 2);
        more.set(this.out);
        this.out = more;
      }
      this.out.fill(0, 3 * k, 3 * k + 3);
    }
    this.out[3 * k]! += x * n;
    this.out[3 * k + 1]! += z * n;
    this.out[3 * k + 2]! += n;
  }
  /** Puts each mark where its photos are, or as near as leaves its neighbours room. `size`: a mark's radius, map units, from its photos. */
  settle(cell: number, size: (n: number) => number): void {
    for (const [key, k] of this.at) {
      const r = Math.floor(key / 0x10000) - 0x8000;
      const q = (key % 0x10000) - 0x8000;
      const n = this.out[3 * k + 2]!;
      const cx = (q + (r & 1) / 2) * cell;
      const cz = r * cell * ROW;
      const room = Math.max(0, cell / 2 - (n > 1.01 ? size(n) : 0)); // a lone photo stays where it was taken
      this.out[3 * k] = cx + clamp(this.out[3 * k]! / n - cx, -room, room);
      this.out[3 * k + 1] = cz + clamp(this.out[3 * k + 1]! / n - cz, -room, room);
    }
  }
}
