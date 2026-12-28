// Where on a plant an insect can really stand. It wants a place that faces the way its kind stands, level enough for six feet, with nothing in
// the way of its body and nothing of the plant in front of it. The plant's own surface is felt for: how high it stands under each point,
// seen from the side the insect comes from. Millimetres of the plant.
import { clamp } from '../rules/maths.ts';
import { add, type Bloom, CORNER, cross, dot, mul, norm, type Placed, sub, type V3 } from './mesh.ts';
import { flat } from './turns.ts';

export interface Stance {
  on: 'flower' | 'leaf' | 'stem';
  /** which way its back points, and its head */
  up: V3;
  head: V3;
  /** where the reader is */
  eye: V3;
  /** how high its body is over its feet */
  low: number;
  /** its wings lie out over the plant, so no foot can come up past them */
  wide: boolean;
}
export interface Seat {
  at: V3;
  low: number;
  /** the way the plant faces there, which is where its back will point */
  up: V3;
  /** what a foot so far ahead of the seat and so far to its left has to do to touch the plant: ahead, left, up */
  hold(ahead: number, left: number): V3;
  /** half as thick as the stem it holds */
  fat?: number;
}

/** Six feet on a level place: how far ahead and to the side, in heights of the body. */
const FEET = [[0.85, 0.52], [0.05, 0.6], [-0.92, 0.53]].flatMap(([a, s]) => [[a!, s!], [a!, -s!]]) as [number, number][];

/** How high something stands over a flat place, by squares. */
class Heights {
  private readonly cells: Float32Array;
  /** where in its square the highest point is */
  private readonly spots: Float32Array;
  readonly many: number;
  private readonly side: number;
  private readonly half: number;
  constructor(half: number, side: number) {
    this.half = half;
    this.side = side;
    this.many = Math.ceil((2 * half) / side);
    this.cells = new Float32Array(this.many * this.many).fill(-Infinity);
    this.spots = new Float32Array(this.many * this.many * 2);
  }
  middle = (k: number): number => (k + 0.5) * this.side - this.half;
  put(x: number, y: number, h: number): void {
    const [i, j] = [Math.floor((x + this.half) / this.side), Math.floor((y + this.half) / this.side)];
    if (i < 0 || j < 0 || i >= this.many || j >= this.many) return;
    const k = i * this.many + j;
    if (h <= this.cells[k]!) return;
    this.cells[k] = h;
    this.spots[2 * k] = x;
    this.spots[2 * k + 1] = y;
  }
  private square(x: number, y: number): number {
    const [i, j] = [Math.floor((x + this.half) / this.side), Math.floor((y + this.half) / this.side)];
    return i < 0 || j < 0 || i >= this.many || j >= this.many ? -1 : i * this.many + j;
  }
  at(x: number, y: number): number {
    return this.cells[this.square(x, y)] ?? -Infinity;
  }
  /** that very point */
  spot(x: number, y: number): V3 | null {
    const k = this.square(x, y);
    return k < 0 || this.cells[k] === -Infinity ? null : [this.spots[2 * k]!, this.spots[2 * k + 1]!, this.cells[k]!];
  }
  /** the highest within r */
  near(x: number, y: number, r: number): number {
    let h = -Infinity;
    for (let a = -r; a <= r + 1e-6; a += this.side) for (let b = -r; b <= r + 1e-6; b += this.side) h = Math.max(h, this.at(x + a, y + b));
    return h;
  }
}

/** Every corner of the plant, where it is. */
function corners(bloom: Bloom, each: (x: number, y: number, z: number) => void): void {
  for (const { mesh, at } of bloom.parts)
    for (const m of at)
      for (let k = 0; k < mesh.corners.length; k += CORNER) {
        const [x, y, z] = [mesh.corners[k]!, mesh.corners[k + 1]!, mesh.corners[k + 2]!];
        each(m[0]! * x + m[3]! * y + m[6]! * z + m[9]!, m[1]! * x + m[4]! * y + m[7]! * z + m[10]!, m[2]! * x + m[5]! * y + m[8]! * z + m[11]!);
      }
}

/** The surface within `half` of a place, closely: triangles, not only their corners. */
function closely(bloom: Bloom, at: V3, up: V3, ahead: V3, half: number, side: number, ceiling: number): Heights {
  const map = new Heights(half, side);
  const left = cross(up, ahead);
  const place = (m: Placed, c: number[], k: number): V3 => {
    const [x, y, z] = [c[k * CORNER]!, c[k * CORNER + 1]!, c[k * CORNER + 2]!];
    const p: V3 = [m[0]! * x + m[3]! * y + m[6]! * z + m[9]! - at[0], m[1]! * x + m[4]! * y + m[7]! * z + m[10]! - at[1], m[2]! * x + m[5]! * y + m[8]! * z + m[11]! - at[2]];
    return [dot(p, ahead), dot(p, left), dot(p, up)];
  };
  for (const { mesh, at: all } of bloom.parts) {
    let far = 0;
    for (let k = 0; k < mesh.corners.length; k += CORNER) far = Math.max(far, Math.hypot(mesh.corners[k]!, mesh.corners[k + 1]!, mesh.corners[k + 2]!));
    for (const m of all) {
      if (Math.hypot(m[9]! - at[0], m[10]! - at[1], m[11]! - at[2]) > far * Math.hypot(m[0]!, m[1]!, m[2]!) + half * 1.5 + ceiling) continue;
      const seen = Array.from({ length: mesh.corners.length / CORNER }, (_, k) => place(m, mesh.corners, k));
      for (let t = 0; t < mesh.triangles.length; t += 3) {
        const [a, b, c] = [seen[mesh.triangles[t]!]!, seen[mesh.triangles[t + 1]!]!, seen[mesh.triangles[t + 2]!]!];
        if (Math.min(a[0], b[0], c[0]) > half || Math.max(a[0], b[0], c[0]) < -half || Math.min(a[1], b[1], c[1]) > half || Math.max(a[1], b[1], c[1]) < -half) continue;
        const long = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(a[0] - c[0], a[1] - c[1]));
        const n = Math.min(40, Math.ceil(long / side) + 1);
        for (let i = 0; i <= n; i++)
          for (let j = 0; j <= n - i; j++) {
            const [u, v] = [i / n, j / n];
            const w = 1 - u - v;
            const h = a[2] * w + b[2] * u + c[2] * v;
            if (h < ceiling) map.put(a[0] * w + b[0] * u + c[0] * v, a[1] * w + b[1] * u + c[1] * v, h);
          }
      }
    }
  }
  return map;
}

/** The plane that lies best on these: height in the middle, and how it climbs both ways. */
function plane(points: [number, number, number][]): [number, number, number] {
  const n = points.length;
  const [ma, ms, mh] = [0, 1, 2].map((i) => points.reduce((t, p) => t + p[i]!, 0) / n) as [number, number, number];
  let [aa, ss, as, ah, sh] = [1e-6, 1e-6, 0, 0, 0];
  for (const [a, s, h] of points) {
    aa += (a - ma) ** 2;
    ss += (s - ms) ** 2;
    as += (a - ma) * (s - ms);
    ah += (a - ma) * (h - mh);
    sh += (s - ms) * (h - mh);
  }
  const d = aa * ss - as * as || 1e-9;
  const [ka, ks] = [(ah * ss - sh * as) / d, (sh * aa - ah * as) / d];
  return [mh - ka * ma - ks * ms, ka, ks];
}

export function seatOn(bloom: Bloom, { on, up, head, eye, low, wide }: Stance): Seat {
  if (on === 'stem' && bloom.stalk) {
    // along the stem, where no blade is in its way
    const { line, thick, from, to } = bloom.stalk;
    const ahead = flat(head, up);
    const left = cross(up, ahead);
    let [best, least] = [0, Infinity];
    const tries = Array.from({ length: 25 }, (_, k) => from + ((to - from) * k) / 24);
    const hits = new Array<number>(tries.length).fill(0);
    corners(bloom, (x, y, z) => {
      tries.forEach((t, k) => {
        const c = line(t);
        const p: V3 = [x - c[0], y - c[1], z - c[2]];
        const [a, s, h] = [dot(p, ahead), dot(p, left), dot(p, up) - thick];
        if (h > 0.4 * low && h < 5 * low && Math.abs(s) < 1.1 * low + 0.4 * h && Math.abs(a) < 2.6 * low) hits[k]!++;
      });
    });
    tries.forEach((t, k) => {
      const cost = hits[k]! + 0.02 * Math.abs(t - (from + to) / 2);
      if (cost < least) [best, least] = [t, cost];
    });
    return { at: add(line(best), mul(up, thick)), low, up, hold: () => [0, 0, 0], fat: thick };
  }
  let at = bloom.seat;
  let facing = up;
  const ahead0 = flat(head, up);
  if (on === 'flower') {
    // from far off: every place on it that faces that way
    const left = cross(up, ahead0);
    const side = clamp(low / 3, 0.8, 3);
    const over = new Heights(bloom.reach * 1.1, side);
    const before = new Heights(bloom.reach * 1.1, side); // how near the reader it comes
    const x = norm(cross([0, 1, 0], eye));
    const y = cross(eye, x);
    const mid = bloom.middle;
    const sky = mul([0, 1, 0], clamp(up[1] * 1.5)); // one that sits upright likes the top
    corners(bloom, (px, py, pz) => {
      const p: V3 = [px - mid[0], py - mid[1], pz - mid[2]];
      over.put(dot(p, ahead0), dot(p, left), dot(p, up));
      before.put(dot(p, x), dot(p, y), dot(p, eye));
    });
    let least = Infinity;
    const home = sub(bloom.seat, mid);
    for (let i = 0; i < over.many; i++)
      for (let j = 0; j < over.many; j++) {
        const [a, s] = [over.middle(i), over.middle(j)];
        if (over.at(a, s) === -Infinity) continue;
        const feet = FEET.map(([fa, fs]) => [fa * low, fs * low, over.near(a + fa * low, s + fs * low, side)] as [number, number, number]);
        const held = feet.filter((f) => f[2] > -Infinity);
        if (held.length < 5) continue;
        const [h, ka, ks] = plane(held);
        const rough = held.reduce((t, f) => t + Math.abs(f[2] - h - ka * f[0] - ks * f[1]), 0) / held.length / low;
        let bump = 0;
        for (let k = -2; k <= 1.5; k += 0.5) bump = Math.max(bump, (over.near(a + k * low, s, side) - h - ka * k * low) / low);
        let caught = 0; // what its wings would sweep through
        for (const ws of [-4, -2.4, -1, 1, 2.4, 4])
          for (const wa of [-2.4, -1.2, 0, 1.2, 2.4]) caught += clamp((over.at(a + wa * low, s + ws * low) - h) / low - 0.7 - 0.35 * Math.abs(ws), 0, 1.5);
        const p = add(add(mul(ahead0, a), mul(left, s)), mul(up, h));
        const body = add(p, mul(up, low));
        let hidden = 0;
        for (const k of [-1.2, 0, 1]) {
          const q = add(body, mul(ahead0, k * low));
          hidden += Math.max(0, before.near(dot(q, x), dot(q, y), side) - dot(q, eye)) / low;
        }
        const cost = 2.2 * rough + 1.6 * Math.max(0, bump - 0.35) + 0.8 * Math.hypot(ka, ks) + 0.7 * Math.min(4, hidden) + 2 * (6 - held.length) + 0.9 * caught - (1.2 * dot(p, sky)) / bloom.reach + (0.8 * Math.hypot(...sub(p, home))) / bloom.reach;
        if (cost < least) {
          least = cost;
          at = add(p, mid);
          facing = norm(sub(sub(up, mul(ahead0, ka)), mul(left, ks)));
        }
      }
  }
  // and closely: the very surface under each foot
  const ahead = flat(ahead0, facing);
  const half = 3.8 * low;
  const side = low / 9;
  const map = closely(bloom, at, facing, ahead, half, side, on === 'leaf' ? low : 0.8 * low);
  /** the nearest point of the plant that a foot can hold, when the insect's own feet are `ground` high */
  const reach = (a: number, s: number, ground: number): { cost: number; to: V3 } => {
    const best: { cost: number; to: V3 } = { cost: 0.8 * low, to: [a, s, ground - 0.3 * low] };
    for (let da = -7; da <= 7; da++)
      for (let ds = -7; ds <= 7; ds++) {
        const p = map.spot(a + da * side, s + ds * side);
        if (!p) continue;
        const h = p[2] - ground;
        let cost = Math.hypot(p[0] - a, p[1] - s) + (h > 0 ? 1.6 : 1) * Math.abs(h);
        if (cost >= best.cost) continue;
        for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (Math.abs(map.at(p[0] + x * side, p[1] + y * side) - p[2]) > 0.2 * low) cost += 0.09 * low; // not on the very tip of a petal
        if (cost < best.cost) [best.cost, best.to] = [cost, [p[0], p[1], ground + clamp(h, -0.6 * low, (wide ? 0.06 : 0.45) * low)]];
      }
    return best;
  };
  // it shifts about until all its feet hold on
  let [least, ma, ms, ground] = [Infinity, 0, 0, 0];
  const shift = on === 'leaf' ? 0 : 13;
  for (let i = -shift; i <= shift; i++)
    for (let j = -shift; j <= shift; j++) {
      const [a, s] = [i * side, j * side];
      const feet = FEET.map(([fa, fs]) => map.near(a + fa * low, s + fs * low, side)).filter((h) => h > -low).sort((p, q) => p - q);
      if (!feet.length) continue;
      let belly = -Infinity;
      for (let k = -1.6; k <= 1; k += 0.2) belly = Math.max(belly, map.near(a + k * low, s, side));
      const h = Math.max(feet[feet.length >> 1]!, belly - (wide ? 0.1 : 0.5) * low);
      const cost = FEET.reduce((t, [fa, fs]) => t + reach(a + fa * low, s + fs * low, h).cost ** 2, 0) + 0.15 * (a * a + s * s);
      if (cost < least) [least, ma, ms, ground] = [cost, a, s, h];
    }
  const known = new Map<string, V3>();
  return {
    at: add(add(at, mul(facing, ground)), add(mul(ahead, ma), mul(cross(facing, ahead), ms))), low, up: facing,
    hold: (a, s) => {
      const place = `${Math.round(a / side / 2)} ${Math.round(s / side / 2)}`; // a foot that shifts a little keeps its hold
      let to = known.get(place);
      if (!to) known.set(place, (to = reach(a + ma, s + ms, ground).to));
      return [to[0] - a - ma, to[1] - s - ms, to[2] - ground - 0.03 * low];
    },
  };
}
