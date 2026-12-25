// One insect's season as dated lines across the map, the way a weather map draws a front: how far it has got by a day.
//
// It has reached a place when it is half as common there as at the height of its first wave there. "Common" is its share of insect photos
// times the square root of how many are taken that week, so a lone photo in March does not count as arriving. The dates are smoothed onto a
// fine grid, and a line is where that surface stands at one day.
//
// Lines are drawn only for a front: a tilted plane explains 60% of the dates, and numbers climb to their height within 40 days. An insect
// that trickles in and builds up all summer, as the monarch does, has no edge to draw. Nor is a spring front that comes from the north:
// warmth climbs northwards, so that one only means many other insects are out in the south. Chosen on the 329 insects with 1,200 photos or
// more, against the day 1 in 20 of their photos had been taken in each 1.5 degree band of latitude: 180 make a front, and those are 4.6 days
// off (median), neither early nor late.
import { clamp } from './maths.ts';
import type { Point } from './space.ts';

/** The fine grid, and which cells speak for each of its points. */
export interface Lattice {
  x: number;
  z: number;
  w: number;
  h: number;
  /** for each point the cells near it, with their weight; null outside the seven states */
  at: (readonly (readonly [cell: number, weight: number])[] | null)[];
}
export interface Front {
  /** the day it reaches each point of the grid; NaN where that is not known */
  days: Float32Array;
  lo: number;
  hi: number;
  from: 'south' | 'north' | '';
  /** it is a front, with lines to draw */
  moves: boolean;
  /** the dates to draw lines for */
  levels: number[];
  /** the day it reaches each cell, before smoothing */
  reached: ReadonlyMap<number, number>;
}

const STEP = 0.16; // map units
const REACH = 1.5; // how far a cell is heard
const LAND = 0.34; // a point further than this from every cell is outside

export function lay(cells: readonly Point[]): Lattice {
  const xs = cells.map((c) => c.x);
  const zs = cells.map((c) => c.z);
  const x = Math.min(...xs) - 0.3;
  const z = Math.min(...zs) - 0.3;
  const w = Math.ceil((Math.max(...xs) + 0.3 - x) / STEP) + 1;
  const h = Math.ceil((Math.max(...zs) + 0.3 - z) / STEP) + 1;
  const near = Array.from({ length: w * h }, (): [number, number][] => []);
  const land = new Uint8Array(w * h);
  const far = Math.ceil(REACH / STEP);
  cells.forEach((c, cell) => {
    const [a0, b0] = [Math.round((c.x - x) / STEP), Math.round((c.z - z) / STEP)];
    for (let b = Math.max(0, b0 - far); b <= Math.min(h - 1, b0 + far); b++)
      for (let a = Math.max(0, a0 - far); a <= Math.min(w - 1, a0 + far); a++) {
        const d = Math.hypot(c.x - x - a * STEP, c.z - z - b * STEP);
        if (d >= REACH) continue;
        near[b * w + a]!.push([cell, Math.exp((-d * d) / 0.5)]);
        if (d < LAND) land[b * w + a] = 1;
      }
  });
  return { x, z, w, h, at: near.map((l, k) => (land[k] ? l : null)) };
}

/** `days`: those the shares are known for; `weeks`: photos of all insects, per week. Null: too little is known to say when it comes. */
export function frontOf(grid: Lattice, share: (cell: number, day: number) => number, cells: number, days: readonly number[], weeks: readonly number[]): Front | null {
  const T = days.length;
  const busy = days.map((d) => {
    let a = 0;
    for (let k = -2; k < 3; k++) a += weeks[clamp(Math.floor(d / 7) + k, 0, 51)] ?? 0;
    return Math.sqrt(a);
  });
  const common = Array.from({ length: cells }, (_, c) => Float32Array.from(days, (d, t) => share(c, d) * busy[t]!));
  const tops = common.map((y) => Math.max(...y));
  const bar = 0.08 * [...tops].sort((a, b) => a - b)[Math.floor(cells * 0.9)]!;
  const reached = new Map<number, number>();
  const climbs: number[] = [];
  common.forEach((y, c) => {
    if (tops[c]! <= 0 || tops[c]! < bar) return;
    let m = 0;
    let top = 0;
    for (let t = 0; t < T; t++)
      if (y[t]! > m) [m, top] = [y[t]!, t];
      else if (m > 0.3 * tops[c]! && y[t]! < 0.7 * m) break; // its first wave is over
    let t = 0;
    while (t < top && y[t]! < 0.5 * m) t++;
    if (!t) return;
    const [d0, d1] = [days[t - 1]!, days[t]!];
    reached.set(c, d0 + ((d1 - d0) * (0.5 * m - y[t - 1]!)) / Math.max(1e-9, y[t]! - y[t - 1]!));
    climbs.push(days[top]! - d1);
  });
  const surface = surfaceOf(grid, reached);
  if (!surface) return null;
  const climb = climbs.sort((a, b) => a - b)[climbs.length >> 1]!;
  const { hi, lo, from, days: smooth } = surface;
  const moves = hi - lo > 7 && plane(smooth, grid.w) > 0.6 && climb < 40 && !(from === 'north' && lo < 180);
  return { ...surface, moves, levels: moves ? levelsOf(lo, hi) : [], reached };
}
/** The same from dates that are given, one to a cell. */
export function frontAt(grid: Lattice, dates: readonly (number | null)[]): Front | null {
  const reached = new Map(dates.flatMap((d, c): [number, number][] => (d === null ? [] : [[c, d]])));
  const surface = surfaceOf(grid, reached);
  if (!surface) return null;
  const moves = surface.hi - surface.lo > 4;
  return { ...surface, moves, levels: moves ? levelsOf(surface.lo, surface.hi) : [], reached };
}
/** Dates smoothed onto the grid; null when too few are known. */
function surfaceOf(grid: Lattice, reached: ReadonlyMap<number, number>): Pick<Front, 'days' | 'lo' | 'hi' | 'from'> | null {
  if (reached.size < 40) return null;

  const days = Float32Array.from(grid.at, (near) => {
    if (!near) return NaN;
    let [some, sum, all] = [0, 0, 0];
    for (const [c, weight] of near) {
      all += weight;
      const d = reached.get(c);
      if (d !== undefined) {
        some += weight;
        sum += weight * d;
      }
    }
    return some > 0.5 * all ? sum / some : NaN;
  });
  const known = Array.from(days).filter((d) => !Number.isNaN(d)).sort((a, b) => a - b);
  if (known.length < 60) return null;
  const part = (f: number) => known[Math.floor(f * (known.length - 1))]!;
  const [lo, early, late, hi] = [part(0.03), part(0.25), part(0.75), part(0.97)];
  // from the south, if the places it reaches first lie south of those it reaches last
  const middle = (of: (d: number) => boolean) => {
    let [sum, n] = [0, 0];
    days.forEach((d, k) => {
      if (!of(d)) return;
      sum += Math.floor(k / grid.w) * STEP;
      n++;
    });
    return sum / Math.max(1, n);
  };
  const lean = middle((d) => d < early) - middle((d) => d > late);
  const from = lean > 1.2 ? 'south' : lean < -1.2 ? 'north' : '';
  return { days, lo, hi, from };
}
function levelsOf(lo: number, hi: number): number[] {
  const levels: number[] = [];
  const step = [5, 7, 10, 14, 21, 30].find((n) => (hi - lo) / n < 4.2) ?? 45;
  const left = (hi - lo) % step;
  for (let d = lo + left / 2 + (left < 3 ? step / 2 : 0); d < hi; d += step) levels.push(Math.round(d));
  return levels;
}

/** How much of the dates a tilted plane explains, 0-1. */
function plane(surface: Float32Array, w: number): number {
  const at: [number, number, number][] = [];
  surface.forEach((d, k) => {
    if (!Number.isNaN(d)) at.push([k % w, Math.floor(k / w), d]);
  });
  const mean = [0, 1, 2].map((i) => at.reduce((a, p) => a + p[i]!, 0) / at.length);
  const co = (i: number, j: number) => at.reduce((a, p) => a + (p[i]! - mean[i]!) * (p[j]! - mean[j]!), 0);
  const [xx, zz, xz, xd, zd] = [co(0, 0), co(1, 1), co(0, 1), co(0, 2), co(1, 2)];
  const q = xx * zz - xz * xz;
  return (((xd * zz - zd * xz) / q) * xd + ((zd * xx - xd * xz) / q) * zd) / co(2, 2);
}

/** The day it reaches a spot, or null where that is not known. */
export function reaches(front: Front, { x, z, w, h }: Lattice, spot: Point): number | null {
  const [a, b] = [Math.round((spot.x - x) / STEP), Math.round((spot.z - z) / STEP)];
  const d = a >= 0 && a < w && b >= 0 && b < h ? front.days[b * w + a]! : NaN;
  return Number.isNaN(d) ? null : d;
}

/** Where the front stands on a day, as strings of points on the ground. */
export function lineOn(front: Front, grid: Lattice, day: number): Point[][] {
  const { days: g } = front;
  const { w, h } = grid;
  const level = day + 0.001; // never exactly on a point
  const points = new Map<number, Point>();
  const next = new Map<number, number[]>();
  /** where it crosses the side from point i to point j; each side has a number */
  const cross = (i: number, j: number): number => {
    const id = i * 4 + (j === i + 1 ? 0 : j === i + w ? 1 : 2);
    if (!points.has(id)) {
      const t = (level - g[i]!) / (g[j]! - g[i]!);
      const [xa, za, xb, zb] = [i % w, Math.floor(i / w), j % w, Math.floor(j / w)];
      points.set(id, { x: grid.x + STEP * (xa + t * (xb - xa)), z: grid.z + STEP * (za + t * (zb - za)) });
    }
    return id;
  };
  const join = (a: number, b: number) => {
    next.set(a, [...(next.get(a) ?? []), b]);
    next.set(b, [...(next.get(b) ?? []), a]);
  };
  // each square is two triangles, and a line enters a triangle by one side and leaves it by another
  for (let b = 0; b < h - 1; b++)
    for (let a = 0; a < w - 1; a++) {
      const i = b * w + a;
      for (const [p, q, r] of [[i, i + 1, i + w + 1], [i, i + w, i + w + 1]] as const) {
        const v = [g[p]!, g[q]!, g[r]!];
        if (v.some(Number.isNaN)) continue;
        const [over, under, side] = v.map((n) => n > level) as [boolean, boolean, boolean];
        const cuts: number[] = [];
        if (over !== under) cuts.push(cross(p, q));
        if (under !== side) cuts.push(cross(q, r));
        if (over !== side) cuts.push(cross(p, r));
        if (cuts.length === 2) join(cuts[0]!, cuts[1]!);
      }
    }
  const left = new Set(next.keys());
  const walk = (from: number): Point[] => {
    const line: Point[] = [];
    for (let k: number | undefined = from; k !== undefined; k = next.get(k)!.find((n) => left.has(n))) {
      left.delete(k);
      line.push(points.get(k)!);
    }
    return line;
  };
  const lines: Point[][] = [];
  for (const k of [...left]) if (next.get(k)!.length === 1 && left.has(k)) lines.push(walk(k));
  for (const k of [...left])
    if (left.has(k)) {
      const ring = walk(k);
      lines.push([...ring, ring[0]!]);
    }
  const long = (l: Point[]) => l.reduce((sum, p, k) => sum + (k ? Math.hypot(p.x - l[k - 1]!.x, p.z - l[k - 1]!.z) : 0), 0);
  return lines.filter((l) => long(l) > (l[0] === l.at(-1) ? 3.6 : 1.3)).map(soften);
}
/** Four times round with an eraser: each point goes halfway to its neighbors. */
function soften(line: Point[]): Point[] {
  for (let round = 0; round < 4; round++)
    line = line.map((p, k) => {
      const [a, b] = [line[k - 1], line[k + 1]];
      return a && b ? { x: (a.x + 2 * p.x + b.x) / 4, z: (a.z + 2 * p.z + b.z) / 4 } : p;
    });
  return line;
}
