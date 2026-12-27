// Eggs, caterpillars, chrysalids, grubs and nests: each 100 units long, seen from the side, its head to the right, its feet at 0.
// Colours and shapes after photos of the living animals (BugGuide and iNaturalist); sizes are in src/prairie/actors.ts.
import { chance, GOLDEN, hump } from '../../src/journal/bloom/grow.ts';
import { add, type Bloom, type Colour, hex, Mesh, mix, mul, norm, type Part, type Placed, put, STILL, TAU, type V3 } from '../../src/journal/bloom/mesh.ts';
import { clamp, ease, lerp } from '../../src/journal/rules/maths.ts';
import { noise } from '../plants/bark.ts';

const still = (parts: Part[], high = 40): Bloom => ({ parts, middle: [50, high / 2, 0], reach: 66, wide: 120, seat: [50, high / 2, 0], ball: 0 });
/** How far round from the top: 0 the middle of the back, 1 the belly. */
const round = (v: number) => Math.abs(((v * 2 + 1) % 2) - 1);
interface Crawler {
  thick: number;
  /** `s`: which ring, from the tail; `f`: how far along it, 0-1; `b`: 0 back, 1 belly */
  col: (s: number, f: number, b: number, v: number) => Colour;
  head: string;
  face?: number;
  hair?: { many: number; long: number; col: (u: number) => Colour; up?: number; stout?: number };
  spines?: { long: number; col: string; foot?: string; stout?: number };
  /** swellings on its back: where, how much */
  lumps?: readonly (readonly [u: number, by: number])[];
  horns?: readonly (readonly [u: number, long: number, lean: number])[];
  taper?: number;
  flat?: number;
  waves?: number;
}
const RINGS = 12;
function crawler({ thick, col, head, face = 0.92, hair, spines, horns = [], lumps = [], taper = 0.3, flat = 1, waves = 2.2 }: Crawler): Bloom {
  const r = chance(Math.round(thick * 90));
  const line = (u: number): V3 => [2 + u * 90, thick * flat + 3 + 0.02 * thick * Math.sin(u * waves * TAU), 0];
  const wide = (u: number) => thick * (1 - taper * (1 - hump(0.12 + 0.76 * u) ** 0.6)) * (0.94 + 0.09 * Math.abs(Math.sin(u * RINGS * Math.PI)) ** 0.55) * Math.min(1, 0.25 + 6 * u) ** 0.5;
  // round the body from its back; v = 0 is up
  const skin = (u: number, v: number, off = 1): V3 => { const [x, y] = line(u); const a = v * TAU; const w = wide(u) * off; const up = Math.max(0, Math.cos(a)) ** 1.5 * lumps.reduce((n, [at, by]) => n + by * Math.exp(-(((u - at) / 0.045) ** 2)), 0); return [x, y + Math.cos(a) * w * flat * (1 + up), Math.sin(a) * w * (1 + up * 0.4)]; };
  const body = new Mesh().sheet((u, v) => skin(u, v), 150, 34, { pens: 26, run: (u) => u * RINGS * 5, out: () => 0, col: (u, v) => { const s = Math.min(RINGS - 1, Math.floor(u * RINGS)); return col(s, u * RINGS - s, round(v), v); }, deep: (u, v) => 0.45 * ease(0.12, 0, Math.abs(((u * RINGS + 0.5) % 1) - 0.5)) + 0.25 * round(v) ** 3 }, true);
  const skull = new Mesh().sheet((u, v) => { const [t, a] = [u * Math.PI, v * TAU]; const w = thick * face; const [x, y] = line(1); return [x + 1 + Math.cos(t) * w * -0.8 + w * 0.35, y - 0.06 * w + Math.sin(t) * Math.cos(a) * w * 0.92, Math.sin(t) * Math.sin(a) * w * 0.88]; }, 18, 22, { pens: 10, col: () => hex(head) }, true);
  const legs = new Mesh();
  const foot = mix(col(5, 0.5, 0.9, 0.5), hex('#4a3a30'), 0.25);
  for (const u of [0.05, 0.36, 0.445, 0.53, 0.615]) for (const z of [-0.45, 0.45]) legs.tube((q) => [line(u)[0], line(u)[1] - thick * flat * 0.7 - q * (thick * flat * 0.3 + 3), z * thick], (q) => thick * (0.3 - 0.06 * q), 5, 9, { pens: 5, col: () => foot });
  for (const u of [0.8, 0.87, 0.94]) for (const z of [-0.35, 0.35]) legs.tube((q) => [line(u)[0] + q * 2.5, line(u)[1] - thick * flat * 0.6 - q * (thick * flat * 0.4 + 2.6), z * thick], (q) => thick * 0.15 * (1 - 0.75 * q), 6, 7, { pens: 3, col: () => hex(head) });
  const parts: Part[] = [{ mesh: body, at: [STILL] }, { mesh: skull, at: [STILL] }, { mesh: legs, at: [STILL] }];
  const out = (u: number, v: number): V3 => norm([0.1 * (r() - 0.5), Math.cos(v * TAU), Math.sin(v * TAU)]);
  if (hair) {
    const one = Array.from({ length: 36 }, (_, k) => { const c = hair.col((k + 0.5) / 36); return { mesh: new Mesh().tube((q) => [0.08 * q * q, q, 0], (q) => (hair.stout ?? 0.014) * (1 - 0.8 * q), 4, 4, { pens: 0, col: (q) => mix(mul(c, 0.8), c, q) }), at: [] as Placed[], fine: true }; });
    for (let k = 0; k < hair.many; k++) {
      const u = r();
      const v = (r() - 0.5) * 0.78;
      one[Math.min(35, Math.floor(u * 36))]!.at.push(put(skin(u, v, 0.92), add(out(u, v), [0.5 * (r() - 0.5), hair.up ?? 0.1, 0.4 * (r() - 0.5)]), r() * TAU, hair.long * (0.55 + 0.7 * r()), 0.8 + 0.4 * r()));
    }
    parts.push(...one);
  }
  if (spines) {
    const thorn = new Mesh().tube((q) => [0, q, 0], (q) => (spines.stout ?? 0.1) * (1 - q) ** 0.7 + 0.02, 6, 6, { pens: 2, col: (q) => mix(hex(spines.foot ?? spines.col), hex(spines.col), ease(0, 0.4, q)) });
    for (let k = 0; k < 7; k++) thorn.tube((q) => [Math.cos(k * GOLDEN) * 0.3 * q, 0.25 + 0.09 * k + 0.16 * q, Math.sin(k * GOLDEN) * 0.3 * q], () => 0.015, 2, 3, { pens: 0, col: () => hex(spines.col) });
    parts.push({ mesh: thorn, at: Array.from({ length: RINGS }, (_, k) => [-0.3, -0.14, 0.04, 0.17, 0.3].map((v) => put(skin((k + 0.5) / RINGS, v, 0.95), out(0, v), r() * TAU, spines.long))).flat() });
  }
  const long = new Mesh();
  for (const [u, l, lean] of horns) for (const z of [-0.4, 0.4]) { const p = skin(u, z * 0.3, 0.9); long.tube((q) => add(p, [lean * l * q * q, l * q * (1 - 0.35 * q), z * l * 0.5 * q]), (q) => thick * 0.09 * (1 - 0.6 * q), 14, 6, { pens: 3, col: () => hex('#1d1a1b') }); }
  if (horns.length) parts.push({ mesh: long, at: [STILL] });
  return still(parts, thick * 2 + 6);
}
const C = (h: string) => hex(h);
const speck = (v: number, s: number, f: number, n: number) => noise(v * 30, (s + f) * 7, n);

interface Hung { wide: number; /** how wide at `u`, 0 the top, 1 the bottom */ shape: (u: number) => number; /** a knob on its back: where and how far */ knob?: readonly [number, number]; /** how far it leans out, along the way */ lean?: (u: number) => number; ears?: boolean; rough?: number }
/** Hung from a stalk, or, with `ears`, held upright by a thread. */
function chrysalis(col: (u: number, v: number) => Colour, { wide, shape, knob = [0, 0], lean = () => 0, ears = false, rough = 0 }: Hung): Bloom {
  const m = new Mesh().sheet((u, v) => {
    const a = v * TAU;
    const w = wide * shape(u) * (1 + rough * noise(u * 14, v * 6, 2) + 0.012 * Math.sin(u * 60) * (u < 0.5 && !ears ? 1 : 0));
    const out = knob[1] * Math.exp(-(((u - knob[0]) / 0.05) ** 2)) * Math.max(0, -Math.cos(a)) ** 5;
    return [50 + lean(u) + Math.cos(a) * w - out, 100 - u * 97, Math.sin(a) * w];
  }, 110, 44, { pens: 24, run: (u) => u * 40, out: () => 0, col }, true);
  const more = new Mesh();
  if (ears) for (const s of [-1, 1]) more.tube((q) => [50 + lean(0.06) + s * (wide * 0.3 + 3 * q), 91 + 11 * q, 0], (q) => 4.6 * (1 - q) ** 0.8, 8, 9, { pens: 5, col: () => col(0.03, 0.2) });
  else more.tube((q) => [50 + lean(0), 97 + q * 6, 0], () => 1.4, 4, 7, { pens: 3, col: () => C('#2b2422') });
  return { ...still([{ mesh: m, at: [STILL] }, { mesh: more, at: [STILL] }], 100), wide: 100 };
}
/** Round at both ends, straight between. */
const barrel = (q: number, k = 2.6) => Math.max(0, 1 - Math.abs(2 * q - 1) ** k) ** 0.55;
/** Hairs and silk, spun round. */
function cocoon(low: string, high: string): Bloom {
  const r = chance(7);
  const m = new Mesh().sheet((u, v) => { const [t, a] = [u * Math.PI, v * TAU]; return [50 - Math.cos(t) * 44, 19 + Math.sin(t) * Math.cos(a) * 17, Math.sin(t) * Math.sin(a) * 17]; }, 40, 40, { pens: 30, col: (u, v) => mix(C(low), C(high), clamp(0.5 + 0.8 * noise(u * 9, v * 9, 1))) }, true);
  const h = new Mesh().tube((q) => [q, 0.18 * Math.sin(q * 3), 0], () => 0.012, 6, 3, { pens: 0, col: () => C(high) });
  const at = Array.from({ length: 900 }, () => { const [t, a] = [Math.acos(1 - 2 * r()), (r() - 0.5) * 4.4]; const n: V3 = [-Math.cos(t), Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a)]; return put([50 + n[0] * 44, 19 + n[1] * 17.4, n[2] * 17.4], add(n, [r() - 0.5, r() - 0.5, r() - 0.5]), r() * TAU, 11 + 9 * r(), 0.7 + 0.5 * r()); });
  return still([{ mesh: m, at: [STILL] }, { mesh: h, at, fine: true }]);
}
const ball = (col: (u: number, v: number) => Colour, ribs = 0, high = 1): Mesh => new Mesh().sheet((u, v) => { const [t, a] = [u * Math.PI, v * TAU]; const k = 1 + (ribs ? 0.045 * Math.cos(a * ribs) : 0); return [Math.sin(t) * Math.cos(a) * k, Math.cos(t) * high, Math.sin(t) * Math.sin(a) * k]; }, 22, ribs ? ribs * 6 : 22, { pens: ribs && ribs > 9 ? ribs : 0, col }, true);
const eggs = (col: string, places: readonly V3[], size: number, ribs = 0, high = 1): Bloom => still([{ mesh: ball(() => C(col), ribs, high), at: places.map((p, k) => put(p, [0.12 * Math.sin(k * 5), 1, 0.15], k, size, 0.92 + 0.12 * Math.sin(k * 3))) }], 60);
/** Curled, white, no legs: the young of a wasp. */
const grub = (): Bloom => {
  const at = (u: number): V3 => { const a = lerp(3.6, -0.9, u); return [50 + 33 * Math.cos(a), 34 + 25 * Math.sin(a), 0]; };
  const m = new Mesh().tube(at, (u) => 13 * hump(0.1 + 0.82 * u) ** 0.5 * (0.93 + 0.1 * Math.abs(Math.sin(u * 13 * Math.PI)) ** 0.5), 130, 26, { pens: 14, run: (u) => u * 50, out: () => 0, col: (u) => mix(C('#fbf1dc'), C('#ecd7b0'), Math.abs(u - 0.5)), deep: (u) => 0.4 * ease(0.1, 0, Math.abs(((u * 13 + 0.5) % 1) - 0.5)) });
  const head = ball(() => C('#c98f55'));
  return still([{ mesh: m, at: [STILL] }, { mesh: head, at: [put(at(1), [0, 1, 0], 0, 6.5)] }], 66);
};
/** Wax pots: some for honey, open, some closed over the young. */
const pots = (): Bloom => {
  const r = chance(12);
  const at: Placed[] = [];
  const open: Placed[] = [];
  for (let k = 0; k < 34; k++) { const a = k * GOLDEN; const d = 6.6 * Math.sqrt(k); const p: V3 = [50 + d * Math.cos(a) * 1.25, 9 + 13 * (1 - (d / 40) ** 2) + 3 * r(), d * Math.sin(a) * 0.55]; (k % 5 === 2 ? open : at).push(put(p, [0.2 * (r() - 0.5), 1, 0.3], r() * TAU, 5.6 + 1.4 * r(), 0.88 + 0.25 * r())); }
  const pot = new Mesh().sheet((u, v) => { const [t, a] = [lerp(Math.PI, 0.75, Math.min(1, u * 1.25)), v * TAU]; const inn = u > 0.8 ? 1 - (u - 0.8) * 3.4 : 1; const s = Math.sin(t) * inn; return [s * Math.cos(a), Math.cos(t) * 1.15 - (u > 0.8 ? (u - 0.8) * 4 : 0), s * Math.sin(a)]; }, 26, 24, { pens: 9, col: (u) => (u > 0.86 ? C('#d8881e') : C('#a9743e')) }, true);
  return still([{ mesh: ball((u, v) => mix(C('#e8c98e'), C('#c9985a'), clamp(0.4 + noise(u * 4, v * 6, 3)))), at }, { mesh: pot, at: open }], 40);
};
/** Dead grass drawn together over a nest, as by a mouse. */
const thatch = (): Bloom => {
  const r = chance(22);
  const m = new Mesh();
  for (let k = 0; k < 420; k++) { const x = 100 * r(); const top = 42 * hump(0.04 + 0.92 * (x / 100)) ** 0.7; const y = top * Math.sqrt(r()); const a = (r() - 0.5) * 1.1 + (50 - x) * 0.012; const l = 18 + 26 * r(); const c = mix(C('#a98955'), C('#e6d2a2'), r()); const z = 16 * (r() - 0.3); m.tube((q) => [x + (q - 0.5) * l * Math.cos(a), Math.max(0.5, y + (q - 0.5) * l * Math.sin(a) - 5 * (q - 0.5) ** 2 * 4), z], () => 0.42, 7, 4, { pens: 2, col: () => c }); }
  return still([{ mesh: m, at: [STILL], fine: true }], 46);
};
/** Firefly larva: a row of dark plates, each with a pale edge. */
const plates = (): Bloom => {
  const m = new Mesh();
  for (let k = 0; k < 12; k++) { const w = 13 * hump(0.16 + 0.72 * (k / 11)) ** 0.7; m.sheet((u, v) => { const a = lerp(-1.75, 1.75, v); return [4 + (k + u * 1.18) * 7.6, 3 + Math.cos(a) * w * 0.55 * (1 + 0.1 * u) + w * 0.35, Math.sin(a) * w]; }, 9, 20, { pens: 12, col: (u, v) => mix(C('#4a372d'), C('#d9a48c'), Math.max(ease(0.34, 0.5, Math.abs(v - 0.5)), 0.35 * ease(0.8, 1, u))), deep: (u) => 0.4 * (1 - ease(0, 0.3, u)) }); }
  const legs = new Mesh();
  for (const x of [66, 74, 82]) for (const z of [-6, 6]) legs.tube((q) => [x + 5 * q, 5 * (1 - q), z * (1 + 0.8 * q)], (q) => 1.2 * (1 - 0.7 * q), 6, 6, { pens: 2, col: () => C('#5b4236') });
  return still([{ mesh: m, at: [STILL] }, { mesh: legs, at: [STILL] }, { mesh: ball(() => C('#3b2b25')), at: [put([97, 7, 0], [0, 1, 0], 0, 4)] }], 24);
};
/** A young grasshopper: no wings yet, only small pads. */
const hopper = (): Bloom => {
  const [lime, straw, black] = ['#b9bf5a', '#e2d68a', '#2f2a22'].map(hex) as [V3, V3, V3];
  const m = new Mesh();
  m.tube((u) => [6 + u * 68, 30 + 5 * u, 0], (u) => 9.5 * (0.3 + 0.7 * ease(0, 0.6, u)) * (0.95 + 0.06 * Math.abs(Math.sin(u * 27))), 70, 22, { pens: 12, run: (u) => u * 40, out: () => 0, col: (u, v) => mix(mix(lime, straw, 0.5 + 0.5 * Math.cos(v * TAU + 1)), black, 0.5 * ease(0.8, 0.95, Math.abs(Math.sin(u * 27 + 1.2)))) });
  m.tube((u) => [66 + u * 17, 35 + 1.5 * u, 0], (u) => 11.4 - 1.4 * u, 14, 22, { pens: 14, col: (_, v) => mix(lime, straw, 0.5 + 0.5 * Math.cos(v * TAU)) });
  const pad = new Mesh().sheet((u, v) => [66 - 15 * u, 38 - (v - 0.3) * 9 * (1 - u * u), 10.8], 8, 6, { pens: 5, col: () => mix(lime, black, 0.25) });
  const leg = new Mesh();
  const hind: [V3, V3, V3] = [[60, 32, 11], [28, 58, 14], [22, 1, 15]];
  leg.tube((u) => mix(hind[0], hind[1], u), (u) => 5.4 * (1 - 0.72 * u ** 0.7), 26, 14, { pens: 8, run: (u) => u * 18, out: () => 0, col: (u) => mix(straw, black, 0.55 * ease(0.5, 0.8, Math.abs(Math.sin(u * 14)))) });
  leg.tube((u) => mix(hind[1], hind[2], u), (u) => 1.3 - 0.3 * u, 26, 8, { pens: 3, col: (u) => (u < 0.1 ? black : straw) });
  leg.tube((u) => mix(hind[2], [31, 0.8, 15], u), () => 1, 6, 6, { pens: 2, col: () => straw });
  for (const [x, dx] of [[70, -9], [79, 8]] as const) { leg.tube((u) => mix([x, 28, 9], [x + dx, 20, 16], u), () => 1.5, 6, 7, { pens: 3, col: () => straw }); leg.tube((u) => mix([x + dx, 20, 16], [x + dx * 1.6, 1, 17], u), () => 1, 10, 6, { pens: 2, col: () => straw }); }
  const head = new Mesh().sheet((u, v) => { const [t, a] = [u * Math.PI, v * TAU]; return [87.5 + Math.sin(t) * Math.cos(a) * 7.5, 34 + Math.cos(t) * 13, Math.sin(t) * Math.sin(a) * 9]; }, 20, 22, { pens: 9, col: () => mix(lime, straw, 0.6) }, true);
  const horn = new Mesh();
  for (const z of [-3, 4]) horn.tube((q) => [93 + 26 * q, 43 + 17 * q - 5 * q * q, z * (1 + q)], () => 0.6, 16, 5, { pens: 2, col: () => mix(straw, black, 0.35) });
  return { ...still([{ mesh: m, at: [STILL] }, { mesh: pad, at: [STILL] }, { mesh: leg, at: [STILL] }, { mesh: head, at: [STILL] }, { mesh: ball(() => black), at: [put([90, 39, 7], [0, 1, 0], 0, 3.6)] }, { mesh: horn, at: [STILL] }], 62), wide: 130 };
};
/** Red-tailed prairie leafhopper, from the side: slim, straw, the head a long point, rows of dark dots, and only the tip of the tail red. */
const leafhopper = (): Bloom => {
  const [straw, pale, red, dark] = ['#c2ab62', '#eadcae', '#c8432f', '#4d3d25'].map(hex) as [V3, V3, V3, V3];
  const wide = (u: number) => 12 * (u < 0.62 ? lerp(0.3, 1, ease(-0.1, 0.62, u)) : Math.max(0, 1 - ((u - 0.62) / 0.385) ** 1.7));
  const skin = (u: number, a: number, off = 1): V3 => [3 + u * 95, 21 - 3.5 * ease(0.6, 1, u) + Math.cos(a) * wide(u) * 0.86 * off, Math.sin(a) * wide(u) * off];
  const body = new Mesh().sheet((u, v) => skin(u, v * TAU), 90, 36, { pens: 12, run: (u) => u * 30, out: () => 0, col: (u, v) => { const b = round(v); const dot = Math.abs(((b * 5) % 1) - 0.5) < 0.2 && Math.abs(((u * 17) % 1) - 0.5) < 0.24 && b > 0.18 && u < 0.72; return u < 0.09 ? red : dot ? dark : mix(pale, straw, 0.25 + 0.5 * Math.abs(Math.sin(b * 16))); }, deep: (_, v) => 0.3 * round(v) ** 3 }, true);
  const wing = new Mesh().sheet((u, v) => skin(0.24 + 0.46 * u, lerp(-0.1, 1.75, v), 1.05), 24, 18, { pens: 5, thin: 0.4, col: (u, v) => (Math.abs(((v * 4) % 1) - 0.5) > 0.42 ? dark : mix(pale, straw, 0.4 + 0.4 * u)) });
  const legs = new Mesh();
  for (const [x, l, back] of [[40, 24, -20], [60, 13, 4], [70, 12, 9]] as const) { legs.tube((q) => mix([x, 14, 9], [x + back * 0.5, 15, 16], q), () => 1.1, 6, 6, { pens: 2, col: () => straw }); legs.tube((q) => mix([x + back * 0.5, 15, 16], [x + back + (back < 0 ? -l * 0.4 : 0), 0.8, 17], q), () => 0.7, 9, 5, { pens: 2, col: () => mix(straw, dark, 0.4) }); }
  return still([{ mesh: body, at: [STILL] }, { mesh: wing, at: [STILL] }, { mesh: legs, at: [STILL] }, { mesh: ball(() => dark), at: [put([82, 21.5, 7.6], [0, 1, 0], 0, 2.4)] }], 36);
};
/** Rattlesnake-master borer moth at rest, from above: purple-brown, with white and yellow spots. */
const borermoth = (): Bloom => {
  const [brown, plum, tan, white, gold] = ['#7c4a30', '#5a3038', '#b67f4d', '#f7efdc', '#e6b04a'].map(hex) as [V3, V3, V3, V3, V3];
  const wing = (s: number) => new Mesh().sheet((u, v) => { const w = v; const x = s * (-1.2 + w * lerp(13, 35, Math.sin(u * 1.5) ** 0.9)); const y = 76 - u * 72 + 6 * w * (1 - u) + u ** 3 * (16 * w * w - 4 * w); return [x, y, 9 - 9 * w * w - 2 * u]; }, 46, 26, {
    pens: 20, run: (u, v) => v * 9 + u * 3, out: () => 0,
    col: (u, v) => {
      const spot = (a: number, b: number, r: number) => ease(r, r * 0.6, Math.hypot((u - a) * 1.7, v - b));
      let c = mix(mix(brown, plum, ease(0.1, 0.25, u) * (1 - ease(0.62, 0.72, u))), tan, 0.55 * ease(0.93, 0.8, u) * ease(0.72, 0.78, u));
      c = mix(c, tan, 0.5 * ease(0.03, 0, Math.abs(u - 0.28 - 0.05 * v)) + 0.5 * ease(0.03, 0, Math.abs(u - 0.7 + 0.06 * v)));
      c = mix(c, white, Math.max(spot(0.58, 0.6, 0.09), spot(0.52, 0.5, 0.055), spot(0.63, 0.5, 0.05), spot(0.4, 0.42, 0.06)));
      return mix(c, gold, spot(0.58, 0.6, 0.045));
    },
  });
  const thorax = new Mesh().sheet((u, v) => { const [t, a] = [u * Math.PI, v * TAU]; return [Math.sin(t) * Math.cos(a) * 11.5, 81 + Math.cos(t) * 13, 6 + Math.sin(t) * Math.sin(a) * 10]; }, 26, 30, { pens: 30, col: (u, v) => mix(brown, gold, 0.4 * clamp(noise(u * 6, v * 9, 4)) + 0.25 * (1 - u)) }, true);
  const horns = new Mesh();
  for (const s of [-1, 1]) horns.tube((q) => [s * (4 + 24 * q), 92 + 12 * q - 9 * q * q, 6], (q) => 0.7 * (1 - 0.6 * q), 14, 5, { pens: 2, col: () => brown });
  const [a, b] = [wing(1), wing(-1)];
  const parts = [{ mesh: a, at: [STILL] }, { mesh: b, at: [STILL] }, { mesh: thorax, at: [STILL] }, { mesh: horns, at: [STILL] }];
  return { parts, middle: [0, 50, 0], reach: 66, wide: 100, seat: [0, 50, 0], ball: 0 };
};

export const YOUNG: Record<string, () => Bloom> = {
  'monarch-young': () => crawler({ thick: 7.6, head: '#f0d64a', face: 0.86, col: (_, f, b) => (b > 0.86 ? C('#2a2624') : f < 0.24 || (f > 0.5 && f < 0.64) ? C('#1f1c1d') : f < 0.38 || f > 0.86 ? C('#f6f1dd') : f < 0.5 ? C('#f2c92f') : C('#f4d23c')), horns: [[0.88, 17, 0.5], [0.09, 9, -0.6]] }),
  'swallowtail-young': () => crawler({ thick: 8.8, head: '#9dc05a', col: (_, f, b, v) => (f > 0.38 && f < 0.66 ? (Math.abs(Math.sin(v * TAU * 3.5)) > 0.94 ? C('#f2c22c') : C('#1e2119')) : b > 0.9 ? C('#d8e3b4') : mix(C('#86b84c'), C('#c4dc8a'), Math.abs(f - 0.5))) }),
  'viceroy-young': () => crawler({ thick: 8.6, head: '#6d5038', taper: 0.42, horns: [[0.85, 12, 0.35]], waves: 1, lumps: [[0.11, 0.3], [0.2, 0.25], [0.45, 0.14], [0.7, 0.2], [0.8, 0.5], [0.87, 0.3]], spines: { long: 3.4, col: '#6b5138', foot: '#a48a63', stout: 0.42 }, col: (s, f, b, v) => { const c = mix(C('#54412c'), C('#97794f'), clamp(0.5 + 1.4 * speck(v, s, f, 3))); const pale = b < 0.62 ? ease(3.9, 4.5, s + f) * ease(7.3, 6.7, s + f) : 0; return mix(mix(c, C('#ede2ce'), 0.85 * pale), C('#e6dac2'), s > 9 || s < 1 ? 0.4 : b > 0.62 && b < 0.74 ? 0.55 : 0); } }),
  'woodnymph-young': () => crawler({ thick: 7, head: '#8fae5c', taper: 0.5, col: (_, __, b) => (Math.abs(b - 0.55) < 0.05 || Math.abs(b - 0.8) < 0.04 ? C('#e8edb9') : b < 0.05 ? C('#4f7a3a') : C('#86ab57')) }),
  'peck-young': () => crawler({ thick: 7.6, head: '#1f1a19', face: 0.95, taper: 0.4, col: (s, f, b, v) => mix(mix(C('#6b4a38'), C('#94705a'), clamp(0.5 + speck(v, s, f, 5))), C('#4a3228'), b < 0.05 ? 0.6 : 0) }),
  'tailedblue-young': () => crawler({ thick: 15, flat: 0.72, taper: 0.55, head: '#6d8a45', face: 0.5, col: (_, f, b) => mix(b < 0.08 ? C('#7a9148') : C('#a9bf6f'), C('#d9e2ab'), 0.4 * ease(0.3, 0.8, f) * (1 - b)), hair: { many: 900, long: 3.2, col: () => C('#f1f0d9') } }),
  'crescent-young': () => crawler({ thick: 7.4, head: '#2a2220', col: (s, f, b, v) => (Math.abs(b - 0.72) < 0.07 ? C('#d9c78d') : mix(C('#3b2c26'), C('#7b6654'), clamp(0.2 + speck(v, s, f, 8)))), spines: { long: 4.4, col: '#7d6048', foot: '#b9966c', stout: 0.16 } }),
  'fritillary-young': () => crawler({ thick: 8, head: '#2b1c18', col: () => C('#211d20'), spines: { long: 9, col: '#1f1b1c', foot: '#e08a2c' } }),
  'tussock-young': () => crawler({ thick: 7.2, head: '#1b1819', col: () => C('#5b5652'), hair: { many: 5200, long: 13, up: 0.5, stout: 0.02, col: (u) => (u < 0.14 || u > 0.86 ? ((u * 18) % 1 < 0.5 ? C('#f1ece0') : C('#201d1e')) : (u * 9) % 1 < 0.42 ? C('#dd8a38') : C('#241f20')) } }),
  'cycnia-young': () => crawler({ thick: 6.6, head: '#e0a24e', col: () => C('#8a8984'), hair: { many: 3600, long: 12, up: 0.3, col: () => C('#c9c6bd') } }),
  'isabella-young': () => crawler({ thick: 8, head: '#171415', col: (s) => (s < 3 || s > 7 ? C('#1c1819') : C('#8a4318')), hair: { many: 7000, long: 9.5, up: 0.1, stout: 0.024, col: (u) => (u < 0.24 || u > 0.7 ? C('#231d1e') : C('#b8601f')) } }),
  'borer-young': () => crawler({ thick: 7.2, head: '#c9843c', face: 0.85, taper: 0.4, col: (s, _, b) => (b < 0.06 || (Math.abs(b - 0.34) < 0.05 && (s < 4 || s > 6)) || (Math.abs(b - 0.62) < 0.05 && (s < 4 || s > 6)) ? C('#f3e6dc') : b > 0.8 ? C('#e0c0b4') : C('#8d5a5c')) }),
  'firefly-young': plates, 'grasshopper-young': hopper, 'leafhopper-adult': leafhopper, 'borer-adult': borermoth, 'wasp-young': grub,
  'monarch-pupa': () => chrysalis((u) => (Math.abs(u - 0.3) < 0.011 ? C('#e2b93c') : Math.abs(u - 0.284) < 0.007 ? C('#22241f') : mix(C('#9bd6a4'), C('#62b184'), u)), { wide: 23, shape: (u) => barrel(0.02 + 0.96 * u ** 0.82) }),
  'swallowtail-pupa': () => chrysalis((u, v) => mix(C('#6a4f38'), C('#b59a72'), clamp(0.5 + noise(u * 12, v * 9, 5))), { wide: 15, shape: (u) => 0.12 + 0.9 * hump(0.16 + 0.82 * u ** 0.8) ** 0.8, ears: true, rough: 0.16, lean: (u) => 9 * hump(0.1 + 0.7 * u), knob: [0.24, 4] }),
  'viceroy-pupa': () => chrysalis((u, v) => (u > 0.62 ? mix(C('#5a4330'), C('#7d6245'), clamp(0.5 + noise(u * 9, v * 7, 5))) : mix(C('#d8c8a8'), C('#8b7252'), clamp(0.5 + noise(u * 9, v * 7, 5)))), { wide: 15, shape: (u) => 0.1 + (u < 0.5 ? 0.72 * ease(0, 0.42, u) : 0.72 + 0.28 * hump((u - 0.5) * 1.6)) * (1 - ease(0.8, 1.02, u)) ** 0.7, knob: [0.47, 15], lean: (u) => 5 * Math.sin(u * 5), rough: 0.1 }),
  'brown-pupa': () => chrysalis((u, v) => mix(C('#6a4630'), C('#a87c50'), clamp(0.5 + noise(u * 8, v * 6, 5))), { wide: 15, shape: (u) => 0.08 + 0.92 * hump(0.03 + 0.9 * u ** 1.15) ** 0.75, lean: (u) => 6 * Math.sin(u * 4.5), rough: 0.14 }),
  cocoon: () => cocoon('#7a5c3c', '#b89468'), cocoon2: () => cocoon('#8a4a22', '#3a2a24'),
  'monarch-egg': () => eggs('#f6f0d2', [[50, 30, 0]], 25, 20, 1.18), 'swallowtail-egg': () => eggs('#f1df86', [[50, 27, 0]], 26),
  'some-eggs': () => eggs('#dfe3bf', [[34, 14, 0], [57, 13, 4], [46, 15, -14]], 12), 'many-eggs': () => eggs('#eeeed8', Array.from({ length: 46 }, (_, k): V3 => { const [a, d] = [k * GOLDEN, 6.2 * Math.sqrt(k)]; return [50 + d * Math.cos(a), 8 + 3 * Math.sin(k), d * Math.sin(a) * 0.7]; }), 5.6),
  'egg-pod': () => eggs('#d8a95a', Array.from({ length: 28 }, (_, k): V3 => [50 + ((k % 4) - 1.5) * 11 + ((k >> 2) % 2) * 5, 10 + (k >> 2) * 11, 3 * Math.sin(k * 2)]), 7, 0, 1.7),
  pots, thatch,
};
