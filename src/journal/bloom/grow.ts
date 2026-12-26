// How plants grow, for those that are built: the angle between leaves, chance that is the same every time, petals that bend, heads of a hundred florets.
import { clamp, lerp } from '../rules/maths.ts';
import { about, add, cross, mix, type Mesh, mul, norm, type Part, type Placed, put, type Skin, type V3 } from './mesh.ts';

export const GOLDEN = 2.39996; // the angle from one leaf, or flower, to the next
/** The same every time: a plant must not change from one visit to the next. */
export function chance(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Follow a direction that changes on the way: how far out and how far up after u of `long`. */
export function bent(u: number, long: number, [x, y]: readonly [number, number], angle: (q: number) => number): [out: number, up: number] {
  const n = 12;
  let [r, h] = [x, y];
  for (let i = 0; i < n; i++) {
    const a = angle((u * (i + 0.5)) / n);
    r += (Math.cos(a) * long * u) / n;
    h += (Math.sin(a) * long * u) / n;
  }
  return [r, h];
}
export const hump = (x: number) => Math.sin(Math.PI * clamp(x));


/** One of its parts, carried along with the whole. */
export function carry(p: Placed, by: Placed): Placed {
  const axis = (x: number, y: number, z: number, k: number): number => by[k]! * x + by[3 + k]! * y + by[6 + k]! * z;
  const out: number[] = [];
  for (let c = 0; c < 4; c++) for (let k = 0; k < 3; k++) out.push(axis(p[c * 3]!, p[c * 3 + 1]!, p[c * 3 + 2]!, k) + (c === 3 ? by[9 + k]! : 0));
  return [...out, p[12]! * by[12]!, Math.max(p[13]!, by[13]!)];
}
/** The same flower at each of these places. */
export const each = (parts: readonly Part[], at: readonly Placed[]): Part[] => parts.map((p) => ({ ...p, at: at.flatMap((by) => p.at.map((q) => carry(q, by))) }));
export const place = (p: Placed, [x, y, z]: V3): V3 => [0, 1, 2].map((k) => p[k]! * x + p[3 + k]! * y + p[6 + k]! * z + p[9 + k]!) as unknown as V3;

/** On half an egg, `a` out to `wide` and `high`: a place and which way is out. */
export function egg(wide: number, high: number, tilt: number, a: number): [V3, V3] {
  const [s, c] = [Math.sin(tilt), Math.cos(tilt)];
  return [[wide * s * Math.cos(a), high * c, wide * s * Math.sin(a)], norm([(s * Math.cos(a)) / wide, c / high, (s * Math.sin(a)) / wide])];
}
/** The florets of a daisy's eye, in the spirals they grow in. `each`: what stands `s` of the way out from the middle. */
export function eye(many: number, wide: number, high: number, widest: number, each: (s: number, k: number, r: () => number) => { of: number; size: number; light?: number; deep?: number; lean?: number } | null, seed: number): Placed[][] {
  const r = chance(seed);
  const out: Placed[][] = [];
  for (let k = 0; k < many; k++) {
    const s = Math.sqrt((k + 0.5) / many);
    const what = each(s, k, r);
    if (!what) continue;
    const [p, n] = egg(wide, high, s * widest, k * GOLDEN);
    (out[what.of] ??= []).push(put(p, add(n, [0, what.lean ?? 0, 0]), r() * 6.28, what.size, what.light ?? 0.9 + 0.2 * r(), what.deep ?? 0));
  }
  return out;
}

export interface Ray {
  /** from the middle, and how high */
  from: readonly [number, number];
  long: number;
  /** half of it */
  wide: number;
  angle: (q: number) => number;
  /** how wide after q of it, 0-1 */
  shape: (q: number) => number;
  /** its edges higher than its middle, of its width */
  cup?: number;
  /** two furrows along it */
  furrow?: number;
  /** how far the tip is cut into teeth, of its length */
  teeth?: number;
  /** how round its end is, of its length */
  round?: number;
  twist?: number;
  /** sideways, at the tip, mm */
  sway?: number;
}
/** A petal that leaves the middle at `a`. */
export function ray(m: Mesh, a: number, { from, long, wide, angle, shape, cup = 0.2, furrow = 0, teeth = 0, round = 0, twist = 0, sway = 0 }: Ray, nu: number, nv: number, skin: Skin): void {
  m.sheet((u, v) => {
    const c = v * 2 - 1;
    const q = u * (1 - teeth * (0.5 - 0.5 * Math.cos(c * Math.PI * 3)) * (1 - 0.4 * Math.abs(c)) - round * (1 - Math.sqrt(Math.max(0, 1 - 0.98 * c * c))));
    const [x, y] = bent(q, long, from, angle);
    const w = wide * shape(u);
    const h = cup * w * c * c + furrow * w * Math.cos(c * Math.PI * 2.4);
    const t = twist * u;
    const [z, up] = [c * w * Math.cos(t) - h * Math.sin(t), c * w * Math.sin(t) + h * Math.cos(t)];
    const g = angle(q); // thickness stands off the petal, not off the ground
    return about(a, [x - up * Math.sin(g), y + up * Math.cos(g), z + sway * u * u]);
  }, nu, nv, skin);
}
/** Move what was added to it since. */
export function shift(m: Mesh, from: number, by: V3): void {
  for (let i = from; i < m.corners.length; i += 13) for (let k = 0; k < 3; k++) m.corners[i + k]! += by[k]!;
}
/** A stem that leaves `from` backwards along `out` and hangs down off the page, thicker as it goes. */
export function stalk(m: Mesh, from: V3, out: V3, long: number, thick: readonly [number, number], skin: Skin, sway = 0): void {
  const line = (u: number): V3 => {
    const s = u * long;
    const k = 1 - Math.exp(-s / 14);
    return [from[0] + out[0] * 14 * k + sway * Math.sin(u * 3), from[1] + out[1] * 14 * k - (s - 14 * k), from[2] + out[2] * 14 * k];
  };
  m.tube(line, (u) => lerp(thick[0], thick[1], clamp(u * 3)), 34, 14, skin);
}
/** Standing at p along `up`, its x side turned towards `side`. */
export function face(p: V3, up: V3, side: V3, size: number, light = 1, deep = 0): Placed {
  const y = norm(up);
  const z = norm(cross(side, y));
  return [...mul(cross(y, z), size), ...mul(y, size), ...mul(z, size), ...p, light, deep];
}
export const blend = (stops: readonly (readonly [number, V3])[], t: number): V3 => {
  const k = stops.findIndex(([at]) => t < at);
  if (k <= 0) return stops[k === 0 ? 0 : stops.length - 1]![1];
  const [[a, x], [b, y]] = [stops[k - 1]!, stops[k]!];
  return mix(x, y, (t - a) / (b - a));
};
