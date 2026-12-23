// Shapes for the stage drawings: outlines that know how large they are, and long bodies that bend along a line.

import { ell, type Point, smooth } from '../pen.ts';

export const INK = '#1d1a1e';
export const SIDES = [-1, 1] as const;

export type Bounds = readonly [left: number, bottom: number, right: number, top: number];

/** A path that carries its own bounds, so that hatching and gradients need not cover the whole page. */
export type Area = Path2D & { bounds: Bounds };

export function boundsOf(points: readonly Point[]): Bounds {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

const withBounds = (path: Path2D, bounds: Bounds): Area => Object.assign(path, { bounds });

/** A closed smooth shape through the points. */
export const area = (points: readonly Point[]) => withBounds(smooth(points), boundsOf(points));

/** A closed shape with straight sides. */
export function poly(points: readonly Point[]): Area {
  const path = new Path2D();
  points.forEach(([x, y], k) => (k ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return withBounds(path, boundsOf(points));
}

export function oval(x: number, y: number, rx: number, ry = rx, turn = 0): Area {
  const r = Math.max(rx, ry);
  return withBounds(ell(x, y, rx, ry, turn), [x - r, y - r, x + r, y + r]);
}

/** The point a distance away from (x, y), in the direction of `angle`. */
export const toward = (x: number, y: number, angle: number, distance: number): Point => [
  x + Math.cos(angle) * distance,
  y + Math.sin(angle) * distance,
];

/** Points evenly round a circle. */
export const circle = (x: number, y: number, r: number, count: number): Point[] =>
  Array.from({ length: count }, (_, k) => toward(x, y, k / count * 2 * Math.PI, r));

export const everyNth = <T>(list: readonly T[], n: number): T[] => list.filter((_, k) => k % n === 0);

/** Points along a smooth line, `per` to each stretch (Catmull-Rom): what both pen strokes and bodies are built from. */
export function trace(points: readonly Point[], per = 7, closed = false): Point[] {
  const n = points.length;
  const at = (i: number) => points[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]!;
  const between = (a: number, b: number, c: number, d: number, u: number) =>
    0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3);
  const line: Point[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let step = 0; step < per; step++) {
      const u = step / per;
      line.push([between(a[0], b[0], c[0], d[0], u), between(a[1], b[1], c[1], d[1], u)]);
    }
  }
  line.push(closed ? at(0) : at(n - 1));
  return line;
}

/** A long shape along a line: caterpillars, leaves, stems. A place on it is (t, v): t runs along from 0 to 1, v across
 *  from -1 (right of the way it goes) to 1 (left of it), so stripes, spots and veins follow every bend. */
export interface Ribbon {
  at(t: number, v: number): Point;
  /** Which way it heads at t. */
  angle(t: number): number;
  /** A line along it at height v. */
  side(v: number, from?: number, to?: number, steps?: number): Point[];
  /** The piece from t0 to t1, for painting inside the outline. `bow` pushes the middle of both ends forward. */
  band(t0: number, t1: number, v0?: number, v1?: number, bow?: number): Area;
  outline(): Point[];
}

/** `halfWidth` gives half the width at t. */
export function ribbon(points: readonly Point[], halfWidth: (t: number) => number): Ribbon {
  const STEPS = 72;
  const line = trace(points, 14);
  const distance = [0];
  for (let k = 1; k < line.length; k++) {
    const [x0, y0] = line[k - 1]!;
    const [x1, y1] = line[k]!;
    distance.push(distance[k - 1]! + Math.hypot(x1 - x0, y1 - y0));
  }
  const length = distance.at(-1)!;

  // The middle of the ribbon, in steps of equal length.
  const middle: Point[] = [];
  let i = 0;
  for (let k = 0; k <= STEPS; k++) {
    const d = length * k / STEPS;
    while (i < distance.length - 2 && distance[i + 1]! < d) i++;
    const u = (d - distance[i]!) / (distance[i + 1]! - distance[i]! || 1);
    const [x0, y0] = line[i]!;
    const [x1, y1] = line[i + 1]!;
    middle.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]);
  }
  const angles = middle.map((_, k) => {
    const [x0, y0] = middle[Math.max(0, k - 2)]!;
    const [x1, y1] = middle[Math.min(STEPS, k + 2)]!;
    return Math.atan2(y1 - y0, x1 - x0);
  });

  const angle = (t: number) => angles[Math.max(0, Math.min(STEPS, Math.round(t * STEPS)))]!;
  const at = (t: number, v: number): Point => {
    const step = Math.max(0, Math.min(STEPS - 0.001, t * STEPS));
    const n = Math.floor(step);
    const [x0, y0] = middle[n]!;
    const [x1, y1] = middle[n + 1]!;
    const heading = angle(t);
    const out = halfWidth(Math.max(0, Math.min(1, t))) * v;
    return [
      x0 + (x1 - x0) * (step - n) - Math.sin(heading) * out,
      y0 + (y1 - y0) * (step - n) + Math.cos(heading) * out,
    ];
  };
  const side = (v: number, from = 0, to = 1, steps = 40) =>
    Array.from({ length: steps + 1 }, (_, k) => at(from + (to - from) * k / steps, v));
  const band = (t0: number, t1: number, v0 = -1.2, v1 = 1.2, bow = 0) => {
    const across = Array.from({ length: 7 }, (_, k) => v0 + (v1 - v0) * k / 6);
    const end = (t: number) => across.map((v) => at(t + bow * (1 - v * v), v));
    return poly([...end(t0), ...end(t1).reverse()]);
  };
  return { at, angle, side, band, outline: () => [...side(1), ...side(-1).reverse()] };
}
