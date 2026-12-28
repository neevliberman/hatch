// Surfaces a plant is built of, in true millimetres: X right, Y up, Z to the reader. ink.ts draws them.
import { clamp, lerp } from '../rules/maths.ts';

export type V3 = readonly [number, number, number];
export type Colour = V3;
type Vary<T> = (u: number, v: number) => T;
export interface Skin {
  /** how many of the burin's lines lie across it */
  pens?: number;
  /** where those lines run, when not along it: their number at each place */
  run?: Vary<number>;
  out?: Vary<number>;
  col: Vary<Colour>;
  /** 0 open to the sky, 1 buried among the others */
  deep?: Vary<number>;
  /** 0-1: how much light comes through */
  thin?: number;
}
export const TAU = Math.PI * 2;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => mul(a, 1 / (Math.hypot(...a) || 1));
export const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** Turned about the upright. */
export const about = (a: number, [x, y, z]: V3): V3 => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
export const hex = (h: string): Colour => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

const NUDGE = 1e-3;
/** Numbers a corner takes: place, normal, the two ways the pen can run, colour, how deep, how thin. */
export const CORNER = 13;

export class Mesh {
  readonly corners: number[] = [];
  readonly triangles: number[] = [];

  /** `at`: a place for every u (along it) and v (across it), 0-1. */
  sheet(at: Vary<V3>, nu: number, nv: number, { pens = 8, run, out, col, deep = () => 0, thin = 0 }: Skin, closed = false): this {
    const first = this.corners.length / CORNER;
    const normal = (u: number, v: number): V3 => {
      const [v0, v1] = closed ? [v - NUDGE, v + NUDGE] : [Math.max(0, v - NUDGE), Math.min(1, v + NUDGE)];
      return cross(sub(at(Math.min(1, u + NUDGE), v), at(Math.max(0, u - NUDGE), v)), sub(at(u, v1), at(u, v0)));
    };
    for (let a = 0; a <= nu; a++)
      for (let b = 0; b <= nv; b++) {
        const [u, v] = [a / nu, b / nv];
        let n = normal(u, v);
        if (Math.hypot(...n) < 1e-12) n = normal(clamp(u, 0.02, 0.98), v); // where it comes to a point
        this.corners.push(...at(u, v), ...norm(n), run ? run(u, v) : v * pens, out ? out(u, v) : u, ...col(u, v), deep(u, v), thin);
      }
    for (let a = 0; a < nu; a++)
      for (let b = 0; b < nv; b++) {
        const p = first + a * (nv + 1) + b;
        const q = p + nv + 1;
        this.triangles.push(p, q, p + 1, p + 1, q, q + 1);
      }
    return this;
  }

  /** Round, along a line, as thick as `r` says. */
  tube(line: (u: number) => V3, r: (u: number) => number, nu: number, nv: number, skin: Skin): this {
    let side: V3 | null = null;
    const rings: [V3, V3, V3][] = [];
    for (let a = 0; a <= nu; a++) {
      const u = a / nu;
      const t = norm(sub(line(Math.min(1, u + 0.01)), line(Math.max(0, u - 0.01))));
      side = norm(side ? sub(side, mul(t, dot(side, t))) : cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      rings.push([line(u), side, cross(t, side)]);
    }
    const at = (u: number, v: number): V3 => {
      const k = Math.min(nu - 1, Math.floor(u * nu));
      const t = u * nu - k;
      const [p, s, c] = [0, 1, 2].map((j) => mix(rings[k]![j]!, rings[k + 1]![j]!, t)) as [V3, V3, V3];
      return add(p, add(mul(s, Math.cos(v * TAU) * r(u)), mul(c, Math.sin(v * TAU) * r(u))));
    };
    return this.sheet(at, nu, nv, skin, true);
  }
}

/** One of many alike: three axes, a place, how light, how deep. */
export type Placed = readonly number[];
export const STILL: Placed = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0];
/** Standing at p along `up`, turned by `spin`, `size` times as large. */
export function put(p: V3, up: V3, spin: number, size: number, light = 1, deep = 0): Placed {
  const y = norm(up);
  const x0 = norm(cross(Math.abs(y[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], y));
  const x = add(mul(x0, Math.cos(spin)), mul(cross(x0, y), Math.sin(spin)));
  return [...mul(x, size), ...mul(y, size), ...mul(cross(x, y), size), ...p, light, deep];
}
export interface Part {
  mesh: Mesh;
  at: Placed[];
  /** too fine for an ink edge */
  fine?: boolean;
  /** its stem down off the page, which a whole plant does without (scripts/plants/) */
  foot?: boolean;
  /** a leaf, and the colour of its veins: its lines count them, and u runs out along them */
  leaf?: Colour;
}
export interface Bloom {
  parts: Part[];
  /** as wide as its flat picture is drawn */
  wide: number;
  /** what its shadow falls within */
  middle: V3;
  reach: number;
  /** where its insect's feet come */
  seat: V3;
  /** a stem to sit along: its middle at each height between two, and half its thickness */
  stalk?: { line: (y: number) => V3; thick: number; from: number; to: number };
  /** it is one ball, darker as a whole on the side away from the sun: 0-1 */
  ball: number;
}
