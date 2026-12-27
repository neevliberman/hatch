// The file behind "Could it live here?" (pipeline/journal/needs.py): photo counts on squares of 2 km, laid exactly under the map.
import { type Around, FEW, type Needs, RADIUS } from '../rules/needs.ts';
import { MAP } from '../rules/sheets.ts';
import type { Point } from '../rules/space.ts';
import { openBox } from './box.ts';

const MILES = 69; // to a map unit

export class Country {
  /** squares along each side of the map */
  readonly across: number;
  private readonly looked: Uint16Array;
  private readonly insect: Uint8Array;
  private readonly plants: Uint8Array[];

  constructor(raw: ArrayBuffer, needs: Needs) {
    const box = openBox<{ across: number }>(raw);
    const N = (this.across = box.meta.across);
    const rows = box.u16('rows');
    const cols = box.u16('cols');
    const spread = <A extends Uint8Array | Uint16Array>(from: A, to: A): A => {
      for (let y = 0, k = 0; y < N; y++) for (const end = k + rows[y]!; k < end; k++) to[y * N + cols[k]!] = from[k]!;
      return to;
    };
    this.looked = spread(box.u16('looked'), new Uint16Array(N * N));
    this.insect = spread(box.u8('insect'), new Uint8Array(N * N));
    this.plants = needs.plants.map((p) => spread(box.u8(p.kind), new Uint8Array(N * N)));
  }

  /** The squares whose middle is within reach of a place, as offsets from its own. */
  private readonly reach = (): [x: number, y: number][] => {
    const r = ((RADIUS / MILES) * this.across) / MAP;
    const out: [number, number][] = [];
    for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) if (Math.hypot(x, y) <= r) out.push([x, y]);
    return out;
  };

  /** What was photographed around a place. */
  around(at: Point): Around {
    const N = this.across;
    const [cx, cy] = [at.x, at.z].map((v) => Math.floor((v / MAP + 0.5) * N)) as [number, number];
    const near = this.reach().map(([x, y]) => (cy + y) * N + cx + x);
    const sum = (a: Uint8Array | Uint16Array) => near.reduce((t, k) => t + (a[k] ?? 0), 0);
    return { looked: sum(this.looked), plants: this.plants.map(sum), insect: sum(this.insect) };
  }

  /** The same for every square of the map at once, for the graphics card: `one`, whether each of the first four plants was photographed within
   *  reach; `two`, the fifth, and whether enough people have looked. */
  pictures(): { one: Uint8Array; two: Uint8Array } {
    const N = this.across;
    const r = Math.floor(((RADIUS / MILES) * N) / MAP);
    const wide = Array.from({ length: 2 * r + 1 }, (_, k) => Math.floor(Math.sqrt((((RADIUS / MILES) * N) / MAP) ** 2 - (k - r) ** 2)));
    const total = new Uint32Array(N + 1);
    // each row of the circle is a stretch of squares: its sum is the difference of two running totals
    const gather = (a: Uint8Array | Uint16Array): Uint32Array => {
      const out = new Uint32Array(N * N);
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) total[x + 1] = total[x]! + a[y * N + x]!;
        if (!total[N]) continue;
        for (let d = -r; d <= r; d++) {
          const to = y + d;
          if (to < 0 || to >= N) continue;
          const w = wide[d + r]!;
          for (let x = 0; x < N; x++) out[to * N + x]! += total[Math.min(N, x + w + 1)]! - total[Math.max(0, x - w)]!;
        }
      }
      return out;
    };
    const one = new Uint8Array(4 * N * N);
    const two = new Uint8Array(2 * N * N);
    this.plants.forEach((a, k) => {
      const near = gather(a);
      const [to, step, at] = k < 4 ? [one, 4, k] : [two, 2, 0];
      for (let c = 0; c < N * N; c++) if (near[c]) to[c * step + at] = 255;
    });
    const looked = gather(this.looked);
    for (let c = 0; c < N * N; c++) two[2 * c + 1] = looked[c]! >= FEW ? 255 : Math.round((looked[c]! / FEW) * 150);
    return { one, two };
  }
}
