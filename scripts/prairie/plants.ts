// The plants of the cut-open prairie, each in three states: green, in bloom, dry. Most are the meadow's own (scripts/plants); four are drawn here.
// Units as there: a plant one unit tall is 100, its foot at 0. src/prairie/plants.ts says how tall each really is.
import { chance, GOLDEN, hump } from '../../src/journal/bloom/grow.ts';
import { BLOOMS } from '../../src/journal/bloom/kinds.ts';
import { add, type Bloom, CORNER, hex, Mesh, mix, mul, norm, type Part, type Placed, put, STILL, sub, type V3 } from '../../src/journal/bloom/mesh.ts';
import { ease, lerp } from '../../src/journal/rules/maths.ts';
import { along, culm, fan, grass, husk, tuft } from '../plants/grasses.ts';
import { dried, lance, mood, oval, Plant, whole } from '../plants/whole.ts';

export type State = 'green' | 'bloom' | 'dry';
const still = (parts: Part[]): Bloom => ({ ...new Plant(0).whole(), parts });

/** Rattlesnake master: stiff strap leaves like a yucca's, and thimble-sized heads, each a ball of spiny white flowers. */
function rattlesnake(v: number, state: State): Bloom {
  const p = new Plant(3100 + v);
  const line = p.stem([0, -2, 0], [2 - 2 * v, 80, 0], 1.05, ['#a9b88c', '#8fa275'], 3, 0.4);
  p.leaves({ long: 46, half: (u) => 1.55 * (1 - u) ** 0.45 * (0.7 + 0.3 * ease(0, 0.1, u)), from: 1.25, to: 0.35, veins: 2, fold: 0.45, show: 0.35, col: ['#8fa883', '#7f9a72'] }, Array.from({ length: 15 }, (_, k) => ({ p: [1.6 * Math.cos(k * GOLDEN), -1, 1.6 * Math.sin(k * GOLDEN)] as V3, a: k * GOLDEN, size: 0.72 + 0.5 * p.r() })));
  p.leaves({ long: 17, half: (u) => 0.95 * (1 - u) ** 0.5, from: 1.1, to: 0.5, veins: 2, fold: 0.45, show: 0.3, col: ['#93ab86', '#7f9a72'] }, p.along(line, 0.2, 0.86, 7, false, (h) => lerp(1.2, 0.5, h), v));
  const heads: { p: V3; r: number }[] = [{ p: add(line(1), [0, 7, 0]), r: 2.7 }];
  p.stem(line(0.98), add(line(1), [0, 5, 0]), 0.5, undefined, 0);
  for (let k = 0; k < 4 + (v % 2); k++) { // branches leave the top of the stem, and fork
    const a = k * GOLDEN + v;
    const from = line(0.8 + 0.05 * k);
    const to = add(from, [15 * Math.cos(a), 13 + 3 * p.r(), 9 * Math.sin(a)]);
    p.stem(from, to, 0.5, undefined, 2);
    heads.push({ p: add(to, [0, 1.8, 0]), r: 2.4 });
    for (const s of [-1, 1]) {
      const q = add(mix(from, to, 0.72), [4.6 * s, 6.5 + 2 * p.r(), 3 * p.r()]);
      p.stem(mix(from, to, 0.7), q, 0.34, undefined, 0);
      heads.push({ p: add(q, [0, 1.4, 0]), r: 1.9 });
    }
  }
  p.heads.push(...heads.map((h) => h.p));
  const small = state === 'green' ? 0.55 : 1;
  const [low, high] = (state === 'green' ? ['#8fa66f', '#b9c79a'] : ['#a9b994', '#f3f2e2']).map(hex) as [V3, V3];
  const spine = new Mesh().tube((u) => [0, u, 0], (u) => 0.26 * (1 - u) ** 0.6, 5, 5, { pens: 0, col: (u) => mix(low, high, 0.25 + 0.75 * u), deep: (u) => 0.4 * (1 - u) });
  const ball = new Mesh().sheet((u, w) => { const [t, a] = [u * Math.PI, -w * 6.2832]; return [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]; }, 14, 18, { pens: 5, col: () => mix(low, high, 0.35), deep: () => 0.1 }, true);
  const spikes: Placed[] = heads.flatMap(({ p: c, r }) => Array.from({ length: 130 }, (_, k) => {
    const y = 1 - (2 * (k + 0.5)) / 130;
    const s = Math.sqrt(1 - y * y);
    const n: V3 = [s * Math.cos(k * GOLDEN), y, s * Math.sin(k * GOLDEN)];
    return put(add(c, mul(n, r * small * 0.86)), n, k, 0.95 * small * (0.8 + 0.4 * p.r()), 0.9 + 0.2 * p.r());
  }));
  p.parts.push({ mesh: ball, at: heads.map(({ p: c, r }) => put(c, [0, 1, 0], 0, r * small * 0.88)) }, { mesh: spine, at: spikes, fine: true });
  return p.whole();
}
/** Prairie dropseed: a fountain of hair-thin blades, and seed heads as open as smoke. */
function dropseed(v: number, state: State): Bloom {
  const r = chance(3200 + v);
  const m = tuft(r, { many: 190, long: 62, foot: [6, 4], col: state === 'dry' ? ['#b98a52', '#e2c088'] : ['#5f8a45', '#a9c873'], up: [1.5, 0.75], arch: 1.75, wide: 0.42, dead: 0.05 });
  const at: Placed[] = [];
  if (state !== 'green')
    for (const t of fan(r, 6 + v, 26, 78, 95)) {
      const line = culm(m, [t[0] * 0.15, -2, t[2] * 0.2], t, 0.32, ['#93a462', '#b9a472'], (r() - 0.5) * 6, 2);
      for (let k = 0; k < 15; k++) {
        const h = k / 14;
        const from = line(lerp(0.7, 0.99, h));
        const way = norm([Math.cos(k * GOLDEN), 0.75, 0.5 * Math.sin(k * GOLDEN)]);
        const long = lerp(8, 1.6, h);
        const twig = (u: number): V3 => add(add(from, mul(way, u * long)), [0, -0.9 * u * u, 0]);
        m.tube(twig, () => 0.11, 6, 4, { pens: 1, col: () => hex('#a98a5a') });
        at.push(...along(twig, 0.3, 1, 5, 0.6, () => 1.7, () => 0.05, r));
      }
    }
  return still([{ mesh: m, at: [STILL], fine: true }, ...(at.length ? [{ mesh: husk(['#7d6a4c', '#c9ad84'], 0.2), at, fine: true }] : [])]);
}
/** Prairie willow: many gray-brown stems from one foot, narrow leaves turned down at their edges, pale beneath. */
function willow(v: number, state: State): Bloom {
  const p = new Plant(3300 + v);
  const bark = ['#8d7a5f', '#6f5f4c'] as const;
  const at: { p: V3; a: number; size: number; light: number }[] = [];
  const tops: V3[] = [[-30, 72, 4], [-14, 90, -4], [6, 95, 3], [24, 80, -3], [34, 60, 6]];
  for (const [k, t] of tops.entries()) {
    const line = p.stem([t[0] * 0.12, -2, 0], add(t, [4 * (p.r() - 0.5), 4 * (p.r() - 0.5) - 3 * v, 0]), 1.05, bark, 9, 0.75);
    at.push(...p.along(line, 0.34, 0.99, 13, false, (h) => lerp(1.05, 0.7, h), k + v));
    for (let j = 0; j < 4; j++) {
      const from = line(0.36 + 0.14 * j);
      const s = (j + k) % 2 ? 1 : -1;
      const twig = p.stem(from, add(from, [s * (12 - 1.5 * j), 15 - j, 5 * (p.r() - 0.5)]), 0.5, bark, 3);
      at.push(...p.along(twig, 0.2, 1, 8, false, () => 0.9, j * 1.7 + k));
    }
  }
  if (state === 'dry') {
    const bud = new Mesh().tube((u) => [0, u, 0], (u) => 0.32 * hump(0.15 + 0.8 * u) ** 0.7, 6, 6, { pens: 3, col: () => hex('#8a4a34') });
    p.parts.push({ mesh: bud, at: at.map(({ p: q }) => put(add(q, [0.3, 0, 0]), [0.3, 1, 0], 0, 1.7)) });
  } else p.leaves({ long: 11.5, half: lance(1.55), from: 0.75, to: -0.25, veins: 8, fold: 0.35, col: ['#8caa72', '#6f9258'], stalk: 0.8 }, at);
  return p.whole();
}
/** White wild indigo: smooth gray-green, leaves in threes, a tall spike of white pea flowers. */
function indigo(v: number, state: State): Bloom {
  const p = new Plant(3400 + v);
  const line = p.stem([0, -2, 0], [2 - 2 * v, 64, 0], 1.35, ['#9fb191', '#8a9c7c'], 4, 0.3);
  const at: { p: V3; a: number; size: number; flat: V3 }[] = [];
  for (let k = 0; k < 7; k++) {
    const h = 0.32 + 0.09 * k;
    const a = k * GOLDEN + v;
    const from = line(h);
    const twig = p.stem(from, add(from, [(19 - 1.5 * k) * Math.cos(a), 9, 10 * Math.sin(a)]), 0.5, ['#9fb191', '#8a9c7c'], 2);
    for (let j = 0; j < 4; j++) {
      const q = twig(0.35 + 0.21 * j);
      const c = add(q, [2.5 * Math.cos(a + (j % 2 ? 1 : -1)), 2, 2]);
      p.stem(q, c, 0.22, undefined, 0);
      for (const d of [-1, 0, 1]) at.push({ p: c, a: (Math.cos(a) < 0 ? 0 : Math.PI) + d, flat: norm([0.35 * (p.r() - 0.5), 0.45, 0.95]), size: 1.05 + 0.3 * p.r() });
    }
  }
  p.leaves({ long: 6, half: oval(1.35), from: 0.1, to: -0.1, veins: 4, fold: 0.25, dry: state === 'dry', col: state === 'dry' ? ['#7d7467', '#5d564e'] : ['#8fb08a', '#7c9f78'] }, at);
  if (state === 'dry') {
    const pod = new Mesh().tube((u) => [0, u, 0], (u) => 0.33 * hump(0.06 + 0.88 * u) ** 0.6, 10, 10, { pens: 7, col: () => hex('#3a322c') });
    const top = p.stem(line(1), add(line(1), [0, 32, 0]), 0.6, undefined, 2);
    p.parts.push({ mesh: pod, at: Array.from({ length: 17 }, (_, k) => put(top(0.1 + 0.052 * k), [Math.cos(k * GOLDEN), 0.7, 0.6 * Math.sin(k * GOLDEN)], k, 4.4)) });
    return { ...p.whole() };
  }
  p.heads.push(add(line(1), [0, 4, 0]), add(line(1), [0, 18, 0]));
  const long = state === 'bloom' ? 0.285 : 0;
  if (long) {
    const white = BLOOMS.lupine().parts.filter((q) => !q.foot).map((q) => ({ ...q, mesh: pale(q.mesh) }));
    const by = put(add(line(1), [0, 13, 0]), [0, 1, 0], v, long);
    p.parts.push(...white.map((q) => ({ ...q, at: q.at.map((w) => carried(w, by)) })));
  } else p.stem(line(1), add(line(1), [0, 9, 0]), 0.8, undefined, 0);
  return p.whole();
}
/** blue flowers made white, green left green */
const pale = (from: Mesh): Mesh => {
  const m = new Mesh();
  for (const n of from.triangles) m.triangles.push(n);
  for (const n of from.corners) m.corners.push(n);
  for (let k = 8; k < m.corners.length; k += CORNER) {
    const [r, g, b] = [m.corners[k]!, m.corners[k + 1]!, m.corners[k + 2]!];
    if (b > g) mix(hex('#cfd0bd'), hex('#fdfcf4'), Math.min(1, (r + g + b) / 2)).forEach((c, j) => (m.corners[k + j] = c));
  }
  return m;
};
const carried = (p: Placed, by: Placed): Placed => {
  const out: number[] = [];
  for (let c = 0; c < 4; c++) for (let k = 0; k < 3; k++) out.push(by[k]! * p[c * 3]! + by[3 + k]! * p[c * 3 + 1]! + by[6 + k]! * p[c * 3 + 2]! + (c === 3 ? by[9 + k]! : 0));
  return [...out, p[12]! * by[12]!, Math.max(p[13]!, by[13]!)];
};
/** Little bluestem before it turns copper. */
const bluegreen = (v: number): Bloom => still([{ mesh: tuft(chance(3500 + v), { many: 110, long: 62, foot: [8, 5], col: ['#5f8463', '#a4bd8c'], up: [1.53, 0.95], arch: 0.55, wide: 0.62, dead: 0.06 }), at: [STILL], fine: true }]);
const bigleaves = (v: number): Bloom => still([{ mesh: tuft(chance(3600 + v), { many: 80, long: 68, foot: [8, 5], col: ['#5c8040', '#a6bd6e'], up: [1.5, 0.75], arch: 1.15, wide: 0.95, dead: 0.05 }), at: [STILL], fine: true }]);
const brown = (b: Bloom, low = '#5e4a30', high = '#e0c795'): Bloom => ({ ...b, parts: dried(low, high)(b.parts) });

type Make = (v: number, state: State) => Bloom;
/** One of the meadow's: green without its flowers, and dried, or gone to `seed`. */
const known = (kind: string, seed?: string, size = 1): Make => (v, state) => {
  Object.assign(mood, { green: state === 'green', size: state === 'dry' && kind === 'milkweed' ? 1 : size, rays: state !== 'dry' || kind !== 'compass' });
  const b = state === 'dry' ? (seed ? whole(seed, v) : brown(whole(kind, v))) : whole(kind, v);
  Object.assign(mood, { green: false, size: 1, rays: true });
  return b;
};
export const MAKE: Record<string, Make> = {
  bigbluestem: (v, s) => (s === 'green' ? bigleaves(v) : s === 'bloom' ? still(grass('bigbluestem', v)) : brown(still(grass('bigbluestem', v)), '#7d4a30', '#e0b98c')),
  littlebluestem: (v, s) => (s === 'green' ? bluegreen(v) : still(grass(s === 'bloom' ? 'copper' : 'bluestem', v))),
  dropseed, willow,
  rattlesnake: (v, s) => (s === 'dry' ? brown(rattlesnake(v, 'bloom'), '#4d3a28', '#c9ab7e') : rattlesnake(v, s)),
  indigo: (v, s) => (s === 'dry' ? brown(indigo(v, s), '#1f1a18', '#9a8f80') : indigo(v, s)),
  milkweed: known('milkweed', 'pods', 0.8), goldenrod: known('goldenrod', 'stalks'), susan: known('susan', 'seedhead', 0.75),
  aster: known('aster', undefined, 0.85), compass: known('compass', undefined, 0.58), blazingstar: known('blazingstar'), alexanders: known('alexanders'), bergamot: known('bergamot', undefined, 0.75),
  phlox: known('phlox'), shootingstar: known('shootingstar'), spiderwort: known('spiderwort'), violet: known('violet'),
  straw: (v) => still(grass('straw', v)),
};
