// Leaves and stalks that insects rest on. The veins are where they are on the leaf: each side vein runs from the midrib to the edge and the blade
// stands up a little between them.
import { clamp, ease, lerp } from '../rules/maths.ts';
import { chance, hump, ray, shift } from './grow.ts';
import { add, type Bloom, hex, Mesh, mix, STILL, type V3 } from './mesh.ts';

interface Blade {
  long: number;
  /** half its width after u of it */
  half: (u: number) => number;
  veins: number;
  /** how far up the leaf a side vein has come at the edge, 0-1 of it */
  rise: number;
  col: V3;
  edge: V3;
  vein: V3;
  rib: V3;
  /** how thick the midrib */
  thick: number;
  /** how many teeth on a side, and how deep, mm */
  teeth?: readonly [number, number];
  /** how much its edge waves, mm */
  wave: number;
  /** how far its sides are folded up, and how far they roll in when it is dead */
  fold: number;
  roll?: number;
  twig: V3;
}

function leaf({ long, half, veins, rise, col, edge, vein, rib, thick, teeth, wave, fold, roll = 0, twig }: Blade): Bloom {
  const m = new Mesh();
  const seat = 0.56;
  const ground = (u: number, e: number): V3 => {
    const w = half(u);
    const y = (u - seat) * long;
    const s = Math.abs(e);
    const up = fold + roll * s; // the sides come up, and over
    const tip = Math.max(0, u - 0.6);
    const wag = (0.35 + 0.65 * s) * wave * s * s * (Math.sin(u * 11 + (e > 0 ? 1.7 : 0)) + 0.5 * Math.sin(u * 23 + (e > 0 ? 0 : 2)));
    const lean = roll * 0.35 * (u - seat); // a dead one is twisted
    const [x, z] = [e * w * Math.cos(up), s * w * Math.sin(up) + wag];
    return [x * Math.cos(lean) - z * Math.sin(lean) + 0.012 * long * Math.sin(u * 3.4), y, x * Math.sin(lean) + z * Math.cos(lean) - (y * y) / (long * 3.4) - 1.1 * long * tip ** 3];
  };
  /** The side veins, counted from the foot; each half has its own, a little uneven, and near the edge each bends up to meet the next. */
  const first = -(rise + 1.4 / veins) * veins;
  const count = (u: number) => lerp(first, veins, u);
  const at = (n: number, e: number) => {
    const s = Math.abs(e);
    const own = (e < 0 ? 0.42 : 0) * ease(0, 0.06, s) + 0.17 * Math.sin(n * 2.1 + (e < 0 ? 2 : 0)) * ease(0, 0.1, s);
    const a = (n + own) / veins;
    return clamp(a + (rise * s ** 1.3 + (0.95 / veins) * ease(0.72, 1, s) ** 2) * (1 - clamp(a)) ** 0.6);
  };
  const rows = teeth ? teeth[0] * 2 : 110;
  m.sheet((u, v) => {
    const [n, e] = [count(u), v * 2 - 1];
    const s = Math.abs(e);
    const q = u >= 1 ? 1 : at(n, e);
    const p = ground(q, e * (teeth && s > 0.97 ? 1 - (teeth[1] * ((u * teeth[0]) % 1)) / Math.max(2, half(q)) : 1));
    const between = Math.sin(Math.PI * (n - Math.floor(n)));
    return [p[0], p[1], p[2] + 0.0055 * long * between ** 0.7 * hump(s ** 0.7) * hump(0.06 + 0.9 * q) ** 0.5];
  }, rows, 34, {
    thin: 0.5,
    run: count,
    out: (_, v) => Math.abs(v * 2 - 1),
    col: (u, v) => { const s = Math.abs(v * 2 - 1); return mix(mix(col, edge, s ** 3), roll ? edge : col, roll ? 0.7 * Math.max(0, Math.sin(u * 19 + v * 7) * Math.sin(v * 13 - u * 6)) : 0); },
    deep: (_, v) => 0.2 * (1 - ease(0, 0.12, Math.abs(v * 2 - 1))),
  });
  const wood = new Mesh();
  wood.tube((u) => add(ground(u * 0.985, 0), [0, 0, 0.12 * thick]), (u) => thick * (1 - 0.86 * u ** 0.8), 44, 9, { pens: 9, col: () => rib });
  // its stalk leans back to the twig it grows on
  const foot = add(ground(0, 0), [0, 0, 0.12 * thick]);
  const [knee, hip]: [V3, V3] = [add(foot, [0, -0.09 * long, -0.02 * long]), add(foot, [-0.05 * long, -0.2 * long, -0.17 * long])];
  wood.tube((u) => mix(mix(foot, knee, u), mix(knee, hip, u), u), (u) => thick * (1 + 0.35 * u), 16, 10, { pens: 12, col: (u) => mix(rib, twig, ease(0, 0.4, u)) });
  wood.tube((u) => add(hip, [0.012 * long * Math.sin(u * 4) - thick * 1.6, lerp(1.5, -1.5, u) * long, -thick]), () => thick * 2.1, 40, 14, { pens: 26, col: () => twig });
  const widest = Math.max(...Array.from({ length: 40 }, (_, k) => half(k / 40)));
  return { parts: [{ mesh: m, at: [STILL], leaf: vein }, { mesh: wood, at: [STILL] }], middle: [0, 0, 0], reach: long * 0.72, wide: 2 * widest, seat: add(ground(seat, 0), [0, 0, 0.9]), ball: 0 };
}
/** Common milkweed: broad, blunt, with a wide pale midrib; its side veins leave it almost level and join in loops before the edge. */
const milk = (dry: boolean): Bloom => {
  const [col, edge, vein, rib, twig] = (dry ? ['#cbb083', '#9c7c50', '#e8d9b4', '#ead9b8', '#b59a70'] : ['#94b771', '#83a862', '#d9e4b6', '#eedccb', '#a9bb7c']).map(hex) as [V3, V3, V3, V3, V3];
  return leaf({ long: 165, half: (u) => 38.5 * hump(0.07 + 0.84 * u ** 0.95) ** 0.78 * Math.sqrt(1 - ease(0.72, 1, u) ** 2) * (0.1 + 0.9 * Math.sqrt(ease(0, 0.17, u))), veins: 14, rise: 0.1, col, edge, vein, rib, thick: 2.1, wave: dry ? 4 : 2.2, fold: dry ? 0.35 : 0.22, roll: dry ? 0.42 : 0, twig });
};
export const milkleaf = () => milk(false);
export const milkleafDry = () => milk(true);
/** Wild cherry: narrow, drawn out to a point, many faint veins and fine teeth hooked towards the tip. */
export const cherry = (): Bloom => {
  const [col, edge, vein, rib, twig] = ['#6fa058', '#5f914d', '#a9c986', '#c9d8a0', '#8b6c58'].map(hex) as [V3, V3, V3, V3, V3];
  return leaf({ long: 118, half: (u) => 23 * hump(u ** 0.86) ** 0.9 * (1 - 0.5 * ease(0.66, 0.92, u) * (1 - 0.4 * ease(0.92, 1, u))), veins: 22, rise: 0.13, col, edge, vein, rib, thick: 0.95, teeth: [105, 0.55], wave: 0.9, fold: 0.3, twig });
};

/** A prairie grass, upright, with a knot where each leaf leaves it. */
const grass = (dry: boolean): Bloom => {
  const [green, pale, knot] = (dry ? ['#b89c6c', '#d9c59a', '#8a6f48'] : ['#86a558', '#b9cc84', '#6f8a4a']).map(hex) as [V3, V3, V3];
  const [m, r] = [new Mesh(), chance(dry ? 21 : 20)];
  const thick = 1.8;
  const line = (u: number): V3 => [1.8 * Math.sin(u * 5), lerp(230, -230, u), 0];
  const knots = [152, 78, 21, -29, -96, -168].map((y) => (230 - y) / 460);
  const bulge = (u: number) => knots.reduce((s, k) => s + Math.exp(-(((u - k) * 460) ** 2) / 5), 0);
  m.tube(line, (u) => thick * (1 + 0.16 * bulge(u)), 230, 16, { pens: 22, col: (u, v) => mix(mix(green, pale, 0.35 + 0.35 * Math.sin(v * 25)), knot, 0.7 * Math.min(1, bulge(u))) });
  knots.forEach((k, i) => {
    const collar = k - (0.5 * (k - (knots[i - 1] ?? 0))); // a sheath wraps the stem from the knot up to where the blade bends away
    m.tube((u) => line(lerp(k, collar, u)), (u) => thick * (1.05 + 0.13 * ease(0, 0.05, u) + 0.12 * ease(0.94, 1, u)), 24, 14, { pens: 20, col: (u, v) => mix(mix(green, pale, 0.45 + 0.25 * Math.sin(v * 19)), pale, ease(0.93, 1, u)) });
    const n = m.corners.length;
    const [g, long, up] = [(i % 2 ? Math.PI : 0) + 0.5 * (r() - 0.5) + (i % 2 ? 0.75 : -0.75), 62 + 40 * r(), dry ? 0.75 : 1.15];
    ray(m, g, { from: [thick * 0.7, -0.6], long, wide: 3.1, angle: (q) => up - (dry ? 2.6 : 1.7) * q ** 1.4, shape: (q) => (1 - q) ** 0.65 * (0.5 + 0.5 * ease(0, 0.14, q)), cup: 0.5, twist: dry ? 2.2 : 0.4, sway: dry ? 9 * (r() - 0.5) : 0 }, 28, 8,
      { pens: 14, thin: 0.4, col: (_, v) => mix(green, pale, Math.abs(v - 0.5) < 0.07 ? 0.9 : 0.2), deep: (u) => 0.35 * (1 - ease(0, 0.08, u)) });
    shift(m, n, line(collar));
  });
  return { parts: [{ mesh: m, at: [STILL] }], middle: [0, 0, 0], reach: 120, wide: 80, seat: [line(0.5)[0], 0, thick], ball: 0, stalk: { line: (y) => line((230 - y) / 460), thick, from: -70, to: 70 } };
};
export const stem = () => grass(false);
export const stemDry = () => grass(true);

/** A dead stalk, broken off at the top: a lookout. */
export function stick(): Bloom {
  const [tan, grey, wood] = ['#b99c70', '#8c7a60', '#e6d3a6'].map(hex) as [V3, V3, V3];
  const [m, r] = [new Mesh(), 1.1];
  const line = (u: number): V3 => [1.5 * Math.sin(u * 9) + 0.8 * Math.sin(u * 23) + 2.5 * u, -190 * u, 0];
  m.tube(line, (u) => r * (1 + 0.45 * u + 0.35 * Math.exp(-(((u - 0.27) * 60) ** 2)) + 0.4 * Math.exp(-(((u - 0.62) * 60) ** 2))), 120, 16, { pens: 20, col: (u, v) => mix(tan, grey, 0.35 + 0.3 * Math.sin(v * 19 + u * 14)) });
  const c = chance(44);
  for (let k = 0; k < 15; k++) { // snapped: splinters, longest on one side
    const g = (k * Math.PI * 2) / 15;
    const [w, long] = [r * (k % 3 ? 0.8 : 0.4), 0.4 + 0.9 * c() + 0.8 * Math.max(0, Math.cos(g - 0.6))];
    m.tube((u) => [Math.cos(g) * w * (1 - 0.15 * u), -0.6 + (long + 0.6) * u, Math.sin(g) * w], (u) => 0.34 * (1 - u ** 1.5) + 0.02, 4, 5, { pens: 4, col: (u) => mix(tan, wood, 0.4 + 0.6 * u) });
  }
  for (const [k, g, long] of [[0.27, 0.5, 13], [0.62, 3.3, 22]] as const) {
    const p = line(k);
    m.tube((u) => add(p, [Math.cos(g) * long * u * 0.75, long * u * (0.55 + 0.4 * u), Math.sin(g) * long * u * 0.5]), (u) => 0.6 * (1 - 0.5 * u), 10, 8, { pens: 9, col: (u) => mix(tan, grey, u) });
  }
  return { parts: [{ mesh: m, at: [STILL] }], middle: [0, -40, 0], reach: 70, wide: 9.2, seat: [0, -0.8, 1], ball: 0, stalk: { line: (y) => line(-y / 190), thick: r, from: -14, to: -3 } };
}
