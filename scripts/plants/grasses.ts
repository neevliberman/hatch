// The meadow's grasses through the year, and the bare red twigs of winter. Like whole.ts: a plant one unit tall is 100 mm, its foot at 0.
import { chance, face, GOLDEN, hump, ray, shift } from '../../src/journal/bloom/grow.ts';
import { add, cross, hex, Mesh, mix, mul, norm, type Part, type Placed, put, STILL, sub, type V3 } from '../../src/journal/bloom/mesh.ts';
import { clamp, ease, lerp } from '../../src/journal/rules/maths.ts';
import { noise } from './bark.ts';

type Line = (u: number) => V3;
type Two = readonly [string, string];
const TURN = Math.PI * 2;
const HAY = ['#a88a5c', '#d9c492'] as const;

interface Tuft {
  many: number;
  long: number;
  /** how far apart they come out of the ground: across, and to the front */
  foot: readonly [number, number];
  col: Two;
  /** how steeply the middle ones and the outer ones rise, radians, and how far they arch over */
  up?: readonly [number, number];
  arch?: number;
  wide?: number;
  dead?: number;
}
/** Blades from one foot, the outer ones lying lower; each folded along its middle, and twisted a little. */
export function tuft(r: () => number, { many, long, foot, col, up = [1.5, 0.75], arch = 1, wide = 0.75, dead = 0.1 }: Tuft, m = new Mesh()): Mesh {
  const [a, b] = col.map(hex) as [V3, V3];
  const [c, d] = HAY.map(hex) as [V3, V3];
  for (let k = 0; k < many; k++) {
    const n = m.corners.length;
    const out = Math.sqrt((k + 0.5) / many); // 0 in the middle, 1 outside
    const way = k * GOLDEN + 0.6 * r();
    const l = long * lerp(1, 0.72, out) * (0.68 + 0.42 * r());
    const rise = lerp(up[0], up[1], out * (0.6 + 0.4 * r()));
    const over = arch * (0.35 + 0.95 * r());
    const dry = r() < dead;
    const shade = 0.82 + 0.3 * r();
    ray(m, way, { from: [0, 0], long: l, wide: wide * (0.75 + 0.5 * r()), angle: (q) => rise - over * q ** 1.8, shape: (q) => (0.62 + 0.38 * ease(0, 0.3, q)) * (1 - q ** 2.4) ** 0.9 + 0.02, cup: 0.55, twist: 1.5 * (r() - 0.5), sway: 5 * (r() - 0.5) }, 22, 4, {
      pens: 4, thin: 0.35, col: (u) => mul(dry ? mix(c, d, u) : mix(mix(a, b, ease(0, 0.8, u)), d, 0.5 * ease(0.86, 1, u)), shade), deep: (u) => 0.75 * (1 - ease(0, 0.4, u)),
    });
    shift(m, n, [Math.cos(way) * out * foot[0], -1.5, Math.sin(way) * out * foot[1]]);
  }
  return m;
}
/** A stem of grass, with its joints. */
export function culm(m: Mesh, foot: V3, top: V3, thick: number, [low, high]: Two, bow = 0, joints = 3): Line {
  const mid = add(mix(foot, top, 0.55), [bow, 0, 0]);
  const line: Line = (u) => mix(mix(foot, mid, u), mix(mid, top, u), u);
  const [a, b] = [hex(low), hex(high)];
  const at = (u: number) => Math.min(...Array.from({ length: joints }, (_, k) => Math.abs(u - (0.07 + 0.16 * k))));
  m.tube(line, (u) => thick * (1 - 0.5 * u) * (1 + 0.3 * ease(0.014, 0.003, at(u))), 90, 8, { pens: 6, thin: 0.3, col: (u) => mix(mix(a, b, u), hex('#6b4a34'), 0.35 * ease(0.012, 0.003, at(u))), deep: (u) => 0.5 * (1 - ease(0, 0.2, u)) });
  return line;
}
/** One husk, a unit long, its tip along y. */
export const husk = ([low, high]: Two, wide = 0.2, awn = 0): Mesh => {
  const [a, b] = [hex(low), hex(high)];
  const m = new Mesh().tube((u) => [0.06 * Math.sin(u * 3), u, 0], (u) => wide * hump(0.05 + 0.93 * u ** 0.75) ** 0.8, 9, 8, { pens: 5, col: (u) => mix(a, b, u), deep: (u) => 0.45 * (1 - ease(0, 0.4, u)) });
  if (awn) m.tube((u) => [0.12 * u * u, 0.9 + u * awn, 0.05 * u], () => 0.022, 6, 4, { pens: 1, col: () => b });
  return m;
};
/** Along a line, round about it, each leaning `open` away from it. */
export function along(line: Line, from: number, to: number, many: number, open: number, size: (h: number) => number, off: (h: number) => number, r: () => number): Placed[] {
  return Array.from({ length: many }, (_, k) => {
    const h = k / Math.max(1, many - 1);
    const u = lerp(from, to, h);
    const axis = norm(sub(line(Math.min(1, u + 0.02)), line(u - 0.02)));
    const s0 = norm(cross(axis, [0, 0, 1]));
    const a = k * GOLDEN + 0.4 * r();
    const side = norm(add(mul(s0, Math.cos(a)), mul(cross(axis, s0), Math.sin(a))));
    return put(add(line(u), mul(side, off(h))), add(axis, mul(side, open * (0.8 + 0.4 * r()))), r() * TURN, size(h) * (0.88 + 0.24 * r()), 0.86 + 0.26 * r());
  });
}
/** Where the stems of a clump end: fanned out, the middle ones highest. */
export const fan = (r: () => number, many: number, wide: number, low: number, high: number): V3[] =>
  Array.from({ length: many }, (_, k) => {
    const q = many > 1 ? (k / (many - 1)) * 2 - 1 : 0;
    return [q * wide + 3 * (r() - 0.5), lerp(high, low, Math.abs(q) ** 1.4 * 0.7 + 0.3 * r()), 14 * (r() - 0.5)];
  });

/** June grass: a dense silky spike on each stem. */
function june(r: () => number, tops: readonly V3[], stem: Two, ear: Two, m: Mesh, full = 1, lean = 5): Part {
  const at = tops.flatMap((t) => {
    const line = culm(m, [t[0] * 0.16, -2, t[2] * 0.2], t, 0.55, stem, (r() - 0.5) * lean);
    return along(line, 0.77, 0.995, 120, 0.34, (h) => 4.4 * full * (0.45 + 0.55 * hump(0.16 + 0.78 * h)), (h) => 0.95 * full * hump(0.14 + 0.8 * h) * (0.85 + 0.3 * Math.sin(h * 40)), r);
  });
  return { mesh: husk(ear, 0.17), at };
}

/** where the dogwood's stems end; an insect would sit on the second */
export const SHOOTS: readonly (readonly V3[])[] = [[[-24, 70, 4], [-5, 92, -4], [21, 78, 6], [9, 62, 9]], [[-20, 86, -3], [3, 76, 7], [25, 68, 2], [-9, 58, 8]], [[-26, 64, 3], [-9, 84, 5], [11, 91, -5], [27, 70, 4]]];

const MAKE = {
  grass(v: number, r: () => number): Part[] {
    const m = tuft(r, { many: 78, long: 54, foot: [8, 5], col: ['#5f8243', '#a7c072'], up: [1.5, 0.8], arch: 1.05, wide: 0.95 });
    return [june(r, fan(r, 3 + (v % 2) * 2, 17, 74, 95), ['#8ba35f', '#a9b878'], ['#a9b07a', '#e4deb4'], m), { mesh: m, at: [STILL], fine: true }];
  },
  /** last year's, beaten flat by the snow */
  straw(v: number, r: () => number): Part[] {
    const m = tuft(r, { many: 90, long: 36, foot: [14, 7], col: ['#a5865a', '#dcc896'], up: [0.75, 0.14], arch: 0.75, wide: 0.72, dead: 0.4 });
    return [june(r, fan(r, 2 + (v % 2), 21, 42, 88), ['#a98c60', '#c9b080'], ['#a5855a', '#e2cb9a'], m, 0.66, 30), { mesh: m, at: [STILL], fine: true }];
  },
  shoots(_: number, r: () => number): Part[] {
    const m = tuft(r, { many: 60, long: 34, foot: [14, 7], col: ['#a5865a', '#dcc896'], up: [0.6, 0.1], arch: 0.7, wide: 0.7, dead: 0.4 });
    tuft(r, { many: 34, long: 70, foot: [13, 6], col: ['#64893f', '#b2cc74'], up: [1.55, 1.05], arch: 0.45, wide: 1.35, dead: 0 }, m);
    return [{ mesh: m, at: [STILL], fine: true }];
  },
  /** low, and wider than high */
  tuft: (_: number, r: () => number) => low(r, ['#5f8243', '#a7c072'], 0.12),
  drytuft: (_: number, r: () => number) => low(r, ['#9a7c50', '#dcc796'], 0.35),
  /** its seeds on three fingers, like a turkey's foot */
  bigbluestem(v: number, r: () => number): Part[] {
    const m = tuft(r, { many: 62, long: 50, foot: [8, 5], col: ['#64813f', '#a9b770'], up: [1.45, 0.65], arch: 1.2, wide: 0.95, dead: 0.16 });
    const at: Placed[] = [];
    for (const t of fan(r, 5 - (v === 1 ? 1 : 0), 24, 66, 84)) {
      const line = culm(m, [t[0] * 0.16, -2, t[2] * 0.2], t, 0.6, ['#8f9a56', '#9a5a55'], (r() - 0.5) * 6, 4);
      for (const h of [0.34, 0.55]) { // a leaf from a joint
        const n = m.corners.length;
        const rise = 1.0 + 0.2 * r();
        ray(m, (t[0] > 0 ? 0 : Math.PI) + 1.6 * (r() - 0.5), { from: [0, 0], long: 24 + 8 * r(), wide: 0.95, angle: (q) => rise - 1.7 * q ** 1.4, shape: (q) => (1 - q ** 2) ** 0.8, cup: 0.5, twist: r() }, 20, 4, { pens: 4, thin: 0.35, col: (u) => mix(hex('#76904a'), hex('#b98a62'), ease(0.5, 1, u)) });
        shift(m, n, line(h));
      }
      const axis = norm(sub(line(1), line(0.95)));
      const turn = 0.5 + 0.7 * (r() - 0.5) + (r() < 0.5 ? Math.PI : 0); // so that all three are seen
      for (let k = 0; k < 3; k++) {
        const a = turn + (k / 3) * TURN;
        const way = norm(add(axis, [0.46 * Math.cos(a), 0, 0.46 * Math.sin(a)]));
        const long = 13 + 3 * r();
        const finger: Line = (u) => add(add(line(1), mul(way, u * long)), mul([Math.cos(a), 0, Math.sin(a)], 1.4 * u * u));
        m.tube(finger, (u) => 0.26 * (1 - 0.5 * u), 12, 6, { pens: 3, col: () => hex('#8e4d50') });
        at.push(...along(finger, 0.03, 0.98, 24, 0.2, () => 3, () => 0.12, r));
      }
    }
    return [{ mesh: husk(['#87505a', '#d3a49a'], 0.15, 0.7), at }, { mesh: m, at: [STILL], fine: true }];
  },
  copper: (v: number, r: () => number) => little(r, v, ['#9a4f2b', '#dd9a62'], 0.1),
  bluestem: (v: number, r: () => number) => little(r, v, ['#8c4a2c', '#cf9464'], 1),
  /** red-osier dogwood: smooth red stems, their buds in pairs */
  twigs(v: number, r: () => number): Part[] {
    const m = new Mesh();
    const buds: Placed[] = [];
    const [a, b] = ['#6e2b28', '#a8493c'].map(hex) as [V3, V3];
    const grow = (from: V3, to: V3, thick: number, deep: number) => {
      const bend = mul([to[1] - from[1], from[0] - to[0], 8 * (r() - 0.5)], 0.09 * (r() - 0.5));
      const mid = add(mix(from, to, 0.5), bend);
      const line: Line = (u) => mix(mix(from, mid, u), mix(mid, to, u), u);
      const long = Math.hypot(...sub(to, from));
      const joints = Math.max(2, Math.round(long / 11));
      const ring = (u: number) => Math.abs(u * joints - Math.round(u * joints)) / joints * long; // mm from a joint
      m.tube(line, (u) => thick * (1 - 0.55 * u) * (1 + 0.16 * ease(0.7, 0.1, ring(u))), 70, 12, { pens: 5, thin: 0.2, col: (u, w) => mix(mix(a, b, clamp(0.35 + 0.5 * u + 0.35 * noise(u * long * 0.3, w * 5, 3))), hex('#e7c2a4'), 0.75 * ease(0.62, 0.8, noise(u * long * 0.9, w * 9, 9))), deep: (u) => 0.3 * (1 - ease(0, 0.15, u)) });
      const axis = norm(sub(to, from));
      const side = norm(cross(axis, [0.2, 0, 1]));
      const across = cross(axis, side);
      buds.push(face(line(1), axis, side, 3.4));
      for (let k = 1; k < joints; k++) {
        const s = k % 2 ? side : across; // each pair crosses the one below
        for (const e of [1, -1]) {
          const way = norm(add(axis, mul(s, 0.55 * e)));
          if (deep && k > joints * 0.3 && k % 2 && r() < 0.75) grow(line(k / joints), add(line(k / joints), mul(way, long * (0.2 + 0.13 * r()))), thick * 0.5, deep - 1);
          else buds.push(face(add(line(k / joints), mul(s, e * thick * 0.5)), norm(add(axis, mul(s, 0.4 * e))), across, 1.9));
        }
      }
    };
    const tops = SHOOTS[v]!;
    for (const t of tops) grow([t[0] * 0.2, -2, t[2] * 0.3], t, 1.05, 1);
    return [{ mesh: m, at: [STILL] }, { mesh: husk(['#5f221f', '#a2463a'], 0.26), at: buds }];
  },
};
/** Several small tufts side by side. */
function low(r: () => number, col: Two, dead: number): Part[] {
  const m = new Mesh();
  for (let k = 0; k < 5; k++) {
    const n = m.corners.length;
    tuft(r, { many: 17, long: 34 + 8 * r(), foot: [5, 4], col, up: [1.5, 0.95], arch: 1, wide: 0.8, dead }, m);
    shift(m, n, [(k - 2) * 9 + 4 * (r() - 0.5), 0, 8 * (r() - 0.5)]);
  }
  return [{ mesh: m, at: [STILL], fine: true }];
}
/** Little bluestem: copper from autumn on, each side branch ending in a feathery bit of seed. */
function little(r: () => number, v: number, col: Two, white: number): Part[] {
  const m = tuft(r, { many: 84, long: 51, foot: [9, 5], col, up: [1.5, 0.62], arch: 0.7, wide: 0.72, dead: 0.08 });
  const seeds: Placed[] = [];
  const down: Placed[] = [];
  for (const t of fan(r, 7 + (v % 2), 24, 72, 94)) {
    const line = culm(m, [t[0] * 0.2, -2, t[2] * 0.25], t, 0.5, ['#97502f', '#b5744b'], (r() - 0.5) * 4);
    for (let k = 0; k < 8; k++) {
      const u = 0.46 + 0.075 * k;
      const s = k % 2 ? 1 : -1;
      const from = line(Math.min(1, u));
      const way = norm([s * 0.36, 1, 0.5 * (r() - 0.5)]);
      const long = 9.5 - 0.5 * k;
      const twig: Line = (q) => add(add(from, mul(way, q * long)), [s * 1.1 * q * q, 0, 0]);
      m.tube(twig, () => 0.2, 8, 5, { pens: 2, col: () => hex('#b5744b') });
      seeds.push(...along(twig, 0.45, 0.98, 6, 0.55, () => 2.7, () => 0.1, r));
      down.push(...along(twig, 0.5, 1, 7, 0.9, () => 3.6 * (0.35 + 0.65 * white), () => 0.25, r));
    }
  }
  const plume = new Mesh(); // hairs that catch the light
  for (let k = 0; k < 9; k++) {
    const a = k * GOLDEN;
    plume.tube((u) => [Math.cos(a) * 0.5 * u, u * (0.75 + 0.25 * Math.sin(k * 5)), Math.sin(a) * 0.5 * u], (u) => 0.055 * (1 - 0.5 * u), 3, 3, { pens: 0, col: () => mix(hex('#d9c1a2'), hex('#fdfaf2'), 0.35 + 0.65 * white), thin: 1 });
  }
  return [{ mesh: husk(['#8e5a3c', '#cf9f78'], 0.12), at: seeds, fine: true }, { mesh: plume, at: down, fine: true }, { mesh: m, at: [STILL], fine: true }];
}

export const GRASSY = Object.keys(MAKE) as (keyof typeof MAKE)[];
export const grass = (kind: keyof typeof MAKE, v: number): Part[] => MAKE[kind](v, chance(2300 + GRASSY.indexOf(kind) * 10 + v));

/** Snow on a dry seed head, the head's middle at 0. */
export const cap = new Mesh().sheet((u, w) => {
  const a = -w * TURN;
  const lip = 1.18 + 0.22 * noise(Math.cos(a) * 1.8, Math.sin(a) * 1.8, 4) + 0.08 * noise(Math.cos(a) * 5, Math.sin(a) * 5, 6);
  const t = u * lip;
  const R = 7.3 * (1 + 0.05 * noise(Math.cos(a) * t * 2, Math.sin(a) * t * 2, 8)) * (1 - 0.14 * ease(0.9, 1, u));
  return [Math.sin(t) * Math.cos(a) * R, Math.cos(t) * R * 1.12, Math.sin(t) * Math.sin(a) * R];
}, 40, 90, { pens: 0, run: (u, w) => u * 3.5 + 0.4 * noise(w * 9, u * 2, 3), out: () => 0, thin: 0.6, col: () => hex('#fbfcfd'), deep: (u) => 0.25 * ease(0.85, 1, u) }, true);
