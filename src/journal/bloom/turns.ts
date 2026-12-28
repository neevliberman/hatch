// Turns in space, as quaternions [x, y, z, w]: what the seat (seat.ts) and the plant under an open insect (ledge.ts) are worked out with.
import { add, cross, dot, mul, norm, sub, type V3 } from './mesh.ts';

export type Turn = readonly [x: number, y: number, z: number, w: number];
export const NONE: Turn = [0, 0, 0, 1];

/** b first, then a. */
export const then = (a: Turn, b: Turn): Turn => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const back = ([x, y, z, w]: Turn): Turn => [-x, -y, -z, w];
export function turned([x, y, z, w]: Turn, v: V3): V3 {
  const c = add(cross([x, y, z], v), mul(v, w));
  return add(v, mul(cross([x, y, z], c), 2));
}
/** On the page, against the clock. */
export const leaned = (a: number): Turn => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
/** The shortest way that brings a to b. */
export function onto(a: V3, b: V3): Turn {
  const w = 1 + dot(a, b);
  if (w < 1e-6) return [1, 0, 0, 0];
  const c = cross(a, b);
  const l = Math.hypot(...c, w);
  return [c[0] / l, c[1] / l, c[2] / l, w / l];
}
/** The part of v that lies flat on a surface facing n, one long. */
export const flat = (v: V3, n: V3): V3 => norm(sub(v, mul(n, dot(v, n))));
/** What brings one pair of directions at right angles (up, ahead) to another. */
export function between(up: V3, ahead: V3, toUp: V3, toAhead: V3): Turn {
  const first = onto(up, toUp);
  const now = turned(first, ahead);
  const a = Math.atan2(dot(cross(now, toAhead), toUp), dot(now, toAhead));
  const s = Math.sin(a / 2);
  return then([toUp[0] * s, toUp[1] * s, toUp[2] * s, Math.cos(a / 2)], first);
}
export function blend(a: Turn, b: Turn, t: number): Turn {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const o = Math.acos(Math.min(1, Math.abs(d)));
  const [p, q] = o < 1e-3 ? [1 - t, t] : [Math.sin((1 - t) * o) / Math.sin(o), Math.sin(t * o) / Math.sin(o)];
  const m = d < 0 ? -q : q;
  const c = [0, 1, 2, 3].map((i) => a[i]! * p + b[i]! * m);
  const l = Math.hypot(...c);
  return [c[0]! / l, c[1]! / l, c[2]! / l, c[3]! / l];
}
