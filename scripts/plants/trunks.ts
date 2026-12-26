// The dead trunks that stand in the meadow, each in the bark of its tree, and the logs. Like whole.ts: a plant one unit tall is 100 mm, its foot at 0.
import { chance, ray, shift } from '../../src/journal/bloom/grow.ts';
import { add, cross, hex, Mesh, mix, mul, norm, type Part, put, STILL, type V3 } from '../../src/journal/bloom/mesh.ts';
import { clamp, ease, lerp } from '../../src/journal/rules/maths.ts';
import { type Bark, BARKS, noise, roll } from './bark.ts';

const [HEART, SAP, SHADE] = ['#d9b98a', '#f3e4c2', '#8f7352'].map(hex) as [V3, V3, V3];
const TURN = Math.PI * 2;

export type TreeKind = keyof typeof BARKS;
interface Shape { x: number; half: number; high: number; lean: number; slope: number; s: number }
/** three of each: where it stands, how wide and high, and which way its top broke */
const SHAPES: readonly Shape[] = [
  { x: 1.5, half: 11.6, high: 84, lean: 2.2, slope: 0.7, s: 3 },
  { x: 0, half: 14.6, high: 70, lean: -1.8, slope: -0.8, s: 8 },
  { x: -1, half: 10.4, high: 90, lean: -2.4, slope: 0.35, s: 13 },
];

/** Its bark from the ground to where it broke, and the split wood inside. `a` = 0 is its right side, a quarter turn on is the reader's. */
function stump(tree: Bark, { x, half, high, lean, slope, s }: Shape): Part[] {
  const mid = (y: number) => x + lean * Math.sin((y / high) * 2.4) + 0.5 * Math.sin(y * 0.09 + s);
  const flare = (y: number, a: number) => 1 + 0.62 * Math.exp(-(y + 1.2) / 5) * (1 + 0.4 * Math.cos(a * 5 + s)) + 0.035 * Math.sin(y * 0.11 + s) - 0.1 * (y / high);
  const splinter = (a: number) => { // long shards, no two alike
    const q = (a / TURN) * 17;
    const k = Math.floor(q);
    const f = q - k;
    return Math.max(0, roll(k % 17, 1, s) ** 1.7 * (0.7 + 0.8 * roll(2, 2, s)) * (1 - Math.abs(f - 0.5) * 2) ** 0.7);
  };
  // it broke lower on the reader's side, so the wood inside is seen
  const shard = { a: Math.PI * (1.15 + 0.7 * roll(3, 2, s)), high: Math.min(12, 96 - high) * roll(4, 2, s) }; // and one that held longest, at the back
  const top = (a: number) => shard.high * Math.max(0, 1 - Math.abs((((a % TURN) + TURN) % TURN) - shard.a) / 0.3) ** 0.8 + high * (1 - 0.13 * (0.5 + 0.5 * Math.sin(a)) + 0.09 * slope * Math.cos(a)) + 5 * splinter(a) + 1.2 * noise(Math.cos(a) * 6, Math.sin(a) * 6, s);
  const unit = 1.6 / half; // of bark, to a millimetre
  const skin = (y: number, a: number, h: number): V3 => {
    const r = half * (flare(y, a) - tree.deep / 2 + tree.deep * h);
    return [mid(y) + Math.cos(a) * r, y, Math.sin(a) * r * 0.92];
  };
  const place = (u: number, v: number) => { const a = -v * TURN; const y = lerp(-1.5, top(a), u); return [a, y, 5 * (((a % TURN) + TURN) % TURN), y * unit] as const; };
  const high0 = (u: number, v: number) => { const [, , q, l] = place(u, v); return tree.high(q, l, s) * (1 - 0.5 * ease(0.985, 1, u)); };
  const outside = new Mesh().sheet((u, v) => { const [a, y] = place(u, v); return skin(y, a, high0(u, v)); }, 460, 520, {
    run: tree.pens === 0 ? (u, v) => place(u, v)[1] * 1.15 + 0.5 * noise(v * 40, u * 9, s) : (u, v) => v * 150 + 2 * noise(v * 18, u * 14, s),
    out: () => 0, thin: tree.pens === 0 ? 0.5 : 0,
    col: (u, v) => { const [, , q, l] = place(u, v); return tree.col(tree.high(q, l, s), q, l, s); },
    deep: (u, v) => 0.4 * (1 - ease(0.05, 0.5, high0(u, v))) + 0.5 * (1 - ease(0, 0.05, u)),
  }, true);
  const inside = new Mesh().sheet((u, v) => { // down from the rim to a rotten middle
    const a = -v * TURN;
    const y = top(a) - 0.2 - (26 * u ** 1.4 + 2.4 * noise(v * 60, u * 1.5, s)) * ease(0, 0.12, u);
    const [px, , pz] = skin(y, a, 0.5);
    const k = 0.965 * (1 - 0.82 * u ** 1.6);
    return [lerp(mid(y), px, k), y, pz * k];
  }, 60, 420, { run: (u, v) => v * 210 + noise(v * 40, u * 4, s), out: () => 0, col: (u, v) => mix(mix(mix(SAP, HEART, 0.35 + 0.65 * ease(0, 0.4, u) + 0.2 * noise(v * 50, u * 3, s)), hex('#b5ab9b'), 0.4), SHADE, ease(0.2, 0.9, u)), deep: (u) => 0.75 * ease(0.1, 0.8, u) }, true);
  return [{ mesh: outside, at: [STILL] }, { mesh: inside, at: [STILL], fine: true }, ...stubs(tree, (y, a) => skin(y, a, 0.4), s, high)];
}

/** What is left of two branches, broken off short. */
function stubs(tree: Bark, on: (y: number, a: number) => V3, s: number, high: number): Part[] {
  const m = new Mesh();
  const ends = new Mesh();
  const many = [2, 1, 2, 0, 1, 3][Math.floor(roll(1, 5, s) * 6)]!;
  for (let k = 0; k < many; k++) {
    const right = (k + (roll(2, 5, s) > 0.5 ? 1 : 0)) % 2;
    const h = 0.3 + (0.42 * (k + roll(k, 6, s))) / many;
    const a = right ? 0.1 + 0.9 * roll(k, 7, s) : Math.PI - 0.1 - 0.9 * roll(k, 7, s);
    const long = 2.5 + 7 * roll(k, 8, s) ** 1.5;
    const thick = 0.95 + 0.7 * roll(k, 9, s);
    const from = on(h * high, a);
    const way = norm([Math.cos(a), 0.35 + 0.8 * roll(k, 10, s), 0.45]);
    const start = add(from, mul(way, -2.4));
    const line = (u: number): V3 => add(add(start, mul(way, u * (long + 2.4))), [0, 0.9 * u * u, 0]);
    const n = 6;
    const rough = (u: number, v: number) => noise(v * 9, u * 7, s + k);
    m.tube(line, (u) => thick * (1 + 0.55 * (1 - ease(0, 0.45, u))) * (1 - 0.16 * u), 40, 26, { pens: 14, col: (u, v) => tree.col(0.62 + 0.3 * rough(u, v), v * 9 + 60, u * 3, s), deep: (u) => 0.5 * (1 - ease(0.1, 0.5, u)) });
    for (let j = 0; j < n; j++) { // splinters
      const t = (j / n) * TURN;
      const side = norm(cross(way, [Math.cos(t), 0.1, Math.sin(t)]));
      const p = add(line(0.97), mul(side, thick * 0.45));
      ends.tube((u) => add(p, mul(way, u * (0.8 + 1.7 * roll(j, k, s)))), (u) => thick * 0.36 * (1 - u) + 0.03, 6, 5, { pens: 3, col: () => SAP });
    }
  }
  return [{ mesh: m, at: [STILL] }, { mesh: ends, at: [STILL] }];
}

const GRASS = ['#6f8f4d', '#a3b873'] as const;
/** Blades in front of a foot, from x0 to x1. */
function blades(r: () => number, x0: number, x1: number, many: number, long: number, z: number, m = new Mesh()): Mesh {
  const [a, b, c] = [...GRASS, '#b99c66'].map(hex) as [V3, V3, V3];
  for (let k = 0; k < many; k++) {
    const n = m.corners.length;
    const dead = r() < 0.2;
    const [up, fall] = [1.2 + 0.3 * r(), 0.3 + 1.2 * r() ** 2];
    ray(m, r() * TURN, { from: [0, 0], long: long * (0.45 + 0.75 * r()), wide: 0.42 + 0.3 * r(), angle: (q) => up - fall * q * q, shape: (q) => (1 - q) ** 0.7, cup: 0.4 }, 12, 3, { pens: 3, thin: 0.4, col: (u) => (dead ? mix(c, hex('#dcc797'), u) : mix(a, b, u)), deep: (u) => 0.6 * (1 - ease(0, 0.35, u)) });
    shift(m, n, [lerp(x0, x1, (k + r()) / many), -1.5, z + 5 * (r() - 0.5)]);
  }
  return m;
}
/** Cushions of moss: short green shoots, close together. */
function moss(r: () => number, on: (t: number, side: number) => V3, from: number, to: number, many: number): Part {
  const shoot = new Mesh();
  for (let k = 0; k < 7; k++) ray(shoot, k * 2.4, { from: [0, 0], long: 1, wide: 0.17, angle: (q) => 1.35 - 0.5 * q - 0.11 * k, shape: (q) => (1 - q) ** 0.5 }, 4, 2, { pens: 2, thin: 0.3, col: (u) => mix(hex('#5c7436'), hex('#a5b765'), u) });
  return { mesh: shoot, at: Array.from({ length: many }, () => { const t = (r() + r() + r()) / 3; return put(on(lerp(from, to, t), (r() - 0.5) * 1.5), norm([0.7 * (r() - 0.5), 1, 0.5 * r()]), r() * TURN, 0.8 + 1.1 * r(), 0.75 + 0.4 * r()); }) };
}

export function trunk(kind: TreeKind, v: number): Part[] {
  const shape = SHAPES[v]!;
  const r = chance(2000 + v * 7 + kind.length * 31);
  const w = shape.half * 1.75;
  return [...stump(BARKS[kind], { ...shape, half: shape.half * (kind === 'birch' ? 0.8 : 1), s: shape.s + Object.keys(BARKS).indexOf(kind) * 17 }),
    { mesh: blades(r, shape.x - w, shape.x + w, 30, 15, shape.half * 1.25), at: [STILL], fine: true },
    moss(r, (t, side) => [shape.x + t * shape.half, 0.2 + 1.5 * Math.abs(side), shape.half * (1.5 - 0.35 * t * t) + side], -1.2, 1.1, 60)];
}

/** One that has fallen: it lies across, a cut end turned a little to the reader. */
export function log(v: number): Part[] {
  const s = 5 + v * 9;
  const r = chance(2100 + v);
  const tree = BARKS[v === 2 ? 'boxelder' : 'snag'];
  const [long, half, way, tilt] = [[72, 8.6, -1, 0.035], [70, 10.4, 1, -0.02], [76, 7.4, -1, -0.03]][v] as [number, number, number, number];
  // the way it points, from its far end to the one that shows, and what is across that
  const [c, d] = [way * Math.cos(0.5), Math.sin(0.5)];
  /** `t` 0-1 from the end that shows; `a` round it, up at a quarter turn; `k` out from its heart */
  const put3 = (t: number, a: number, k: number): V3 => {
    const along = (0.5 - t) * long;
    const q = half * k * (1 - 0.1 * t + 0.035 * Math.sin(t * 9 + s));
    return [along * c - Math.cos(a) * q * d * way, half * 0.8 + Math.sin(a) * q + along * way * tilt + 0.5 * Math.sin(t * 5 + s), along * d + Math.cos(a) * q * Math.cos(0.5)];
  };
  const unit = 1.6 / half;
  const h = (t: number, a: number) => tree.high(5 * a, t * long * unit, s);
  const skin = new Mesh().sheet((u, w) => { const a = w * TURN; return put3(u, a, 1 + tree.deep * (h(u, a) - 0.5) * ease(0, 0.012, u)); }, 420, 300, {
    run: (u, w) => w * 130 + 2 * noise(w * 16, u * 14, s), out: () => 0,
    col: (u, w) => tree.col(h(u, w * TURN), 5 * w * TURN, u * long * unit, s), deep: (u, w) => 0.4 * (1 - ease(0.05, 0.5, h(u, w * TURN))),
  }, true);
  const wob = (a: number) => 1 + 0.03 * noise(Math.cos(a) * 1.5, Math.sin(a) * 1.5, s);
  const rings = (k: number, a: number) => k * wob(a) * 9 + 0.35 * noise(Math.cos(a) * 2, Math.sin(a) * 2 + k * 2, s);
  const split = (k: number, a: number) => Math.exp(-(((((a - 2.2 + TURN) % TURN) - 0.1 * Math.sin(k * 7)) / (0.02 + 0.075 * k)) ** 2)) * ease(0.1, 0.3, k);
  const face = new Mesh().sheet((k, w) => { const a = w * TURN; const p = put3(0, a, k * 1.0); return add(p, mul([c, 0, d], (0.25 - split(k, a) * 1.3) * (1 - ease(0.94, 1, k)))); }, 90, 260, {
    run: (k, w) => rings(k, w * TURN), out: () => 0,
    col: (k, w) => { const q = rings(k, w * TURN); return k > 0.93 ? tree.col(0.35, w * 30, 0, s) : mix(mix(HEART, SAP, ease(0.35, 0.75, k)), hex('#b98f5e'), 0.35 * ease(0.55, 1, q - Math.floor(q))); },
    deep: (k, w) => 0.9 * split(k, w * TURN) + 0.5 * ease(0.9, 0.95, k) * (1 - ease(0.96, 1, k)),
  }, true);
  const back = (t: number, side: number) => put3(clamp(t), Math.PI / 2 - side * 0.7, 1.02);
  return [{ mesh: skin, at: [STILL] }, { mesh: face, at: [STILL], fine: true },
    moss(r, back, 0.2, 0.55, 110), moss(r, back, 0.7, 0.95, 60),
    { mesh: blades(r, -36, 36, 34, 11, half + 5), at: [STILL], fine: true }];
}

/** A bare patch among the grass, seen a little from above: crumbs, pebbles, and tufts all round it, the nearest ones shortest. */
export function earth(v: number): Part[] {
  const s = 40 + v * 11;
  const r = chance(2200 + v);
  const [wide, deep] = [25 + v, 11.5];
  const lie = (x: number, z: number, h = 0): V3 => [x, 9.5 - z * 0.46 + h, z];
  const edge = (a: number) => 1 + 0.3 * noise(Math.cos(a) * 1.7, Math.sin(a) * 1.7, s) + 0.13 * noise(Math.cos(a) * 6, Math.sin(a) * 6, s + 1) + 0.04 * noise(Math.cos(a) * 17, Math.sin(a) * 17, s + 2);
  const at = (k: number, a: number) => [Math.cos(a) * k * edge(a) * wide, Math.sin(a) * k * edge(a) * deep] as const;
  const lump = (x: number, z: number) => 0.5 * noise(x * 0.16, z * 0.3, s + 3) + 0.42 * Math.max(0, noise(x * 0.8, z * 1.1, s + 4)) + 0.2 * noise(x * 2, z * 2.6, s + 5);
  const [dust, warm, damp] = ['#e6d3b0', '#d3b88f', '#8f7556'].map(hex) as [V3, V3, V3];
  const soil = new Mesh().sheet((k, w) => { const [x, z] = at(k, -w * TURN); return lie(x, z, lump(x, z) - 0.8 * ease(0.8, 1, k)); }, 150, 420, {
    run: (k, w) => { const [x, z] = at(k, -w * TURN); return z * 1.5 + 0.8 * noise(x * 0.25, z * 0.3, s + 6); }, out: () => 0, thin: 0.4,
    col: (k, w) => { const [x, z] = at(k, -w * TURN); return mix(mix(dust, warm, clamp(0.5 + 0.7 * noise(x * 0.12, z * 0.25, s + 7))), damp, 0.55 * ease(0.72, 1, k) + 0.3 * ease(0.1, 0.5, -lump(x, z))); },
    deep: (k) => 0.35 * ease(0.8, 1, k),
  }, true);
  const crumb = new Mesh().sheet((u, w) => { const [t, a] = [(0.5 - u) * Math.PI, -w * TURN]; const q = 1 + 0.2 * noise(Math.cos(a) * 1.4 + 3 * u, Math.sin(a) * 1.4, s); return [Math.cos(t) * Math.cos(a) * q, Math.sin(t) * 0.62 * q, Math.cos(t) * Math.sin(a) * 0.8 * q]; }, 20, 28, { pens: 0, run: (u) => u * 9, out: () => 0, col: () => hex('#c4b8a2'), thin: 0.3 }, true);
  const strewn = (many: number, small: number, large: number) => Array.from({ length: many }, () => {
    const [x, z] = at(0.94 * Math.sqrt(r()), r() * TURN);
    const size = lerp(small, large, r() ** 3);
    return put(lie(x, z, lump(x, z) + size * 0.25), [0.3 * (r() - 0.5), 1, 0.25], r() * TURN, size, 0.82 + 0.3 * r());
  });
  const tufts = new Mesh();
  for (let k = 0; k < 62; k++) {
    const a = ((k + 0.7 * r()) / 62) * TURN;
    const [x, z] = at((Math.sin(a) < 0 ? 0.92 : 0.97) + 0.2 * r() ** 1.5, a);
    if (noise(Math.cos(a) * 1.9, Math.sin(a) * 1.9, s + 9) < -0.06) continue; // open here and there
    const near = Math.sin(a) > 0.2 && Math.abs(Math.cos(a)) < 0.75; // it must not hide who sits here
    const n = tufts.corners.length;
    blades(r, x - 1.6, x + 1.6, 4 + Math.floor(r() * 4), (near ? 5 : 8.5) * (0.6 + 0.8 * r()), z, tufts);
    shift(tufts, n, [0, lie(x, z)[1] + 0.9, 0]);
  }
  return [{ mesh: soil, at: [STILL], fine: true }, { mesh: crumb, at: strewn(16, 0.5, 1.7) }, { mesh: crumb, at: strewn(90, 0.12, 0.4), fine: true }, { mesh: tufts, at: [STILL], fine: true }];
}
