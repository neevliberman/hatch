// Leaves and stalks that insects rest on. The veins are where they are on the leaf: each side vein runs from the midrib to the edge and the blade
// stands up a little between them.
import { ease, lerp } from '../rules/maths.ts';
import { chance, hump, ray, shift } from './grow.ts';
import { add, type Bloom, hex, Mesh, mix, norm, STILL, type V3 } from './mesh.ts';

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
  /** teeth between two veins, and how deep, of the width */
  teeth?: readonly [number, number];
  /** how much its edge ripples, mm */
  ripple: number;
  petiole: V3;
}
/** Rows to one vein: close together at the vein itself, so that it is sharp. */
const ROWS = [0, 0.045, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.955];

function leaf({ long, half, veins, rise, col, edge, vein, rib, thick, teeth, ripple, petiole }: Blade): Bloom {
  const m = new Mesh();
  const seat = 0.56;
  const ground = (u: number, e: number): V3 => { // the blade without its relief
    const w = half(u);
    const y = (u - seat) * long;
    const s = Math.abs(e);
    return [e * w + 0.012 * long * Math.sin(u * 3.4), y, 0.17 * w * s ** 1.3 - (y * y) / (long * 3.1) - 0.1 * y + ripple * s ** 3 * Math.sin(u * 13 + (e > 0 ? 1.4 : 0)) - 0.12 * w * s ** 4];
  };
  const nu = Math.round(veins * (1 + rise) * ROWS.length);
  const first = -rise * veins; // counted in veins from the foot
  const row = (u: number) => {
    const k = Math.min(nu, u * nu);
    const cell = Math.floor(k / ROWS.length + 1e-6);
    const j = k - cell * ROWS.length;
    const [a, b] = [ROWS[Math.floor(j)] ?? 1, ROWS[Math.floor(j) + 1] ?? 1];
    return first + cell + lerp(a, b, j - Math.floor(j));
  };
  const at = (n: number, e: number) => {
    const a = n / veins;
    return Math.min(1, Math.max(0, a + rise * Math.abs(e) ** 1.35 * (1 - Math.max(0, a)) ** 0.6 * 1.05));
  };
  const near = (n: number) => { const f = n - first - Math.floor(n - first + 1e-6); return Math.min(f, 1 - f); };
  m.sheet((u, v) => {
    const n = row(u);
    const e = v * 2 - 1;
    const q = at(n, e);
    const f = (((n - first) % 1) + 1) % 1;
    const cut = teeth ? 1 - teeth[1] * (1 - ((f * teeth[0]) % 1)) * Math.abs(e) ** 12 : 1;
    const p = ground(q, e * cut);
    const s = Math.abs(e);
    return [p[0], p[1], p[2] + 0.011 * long * Math.sin(Math.PI * f) ** 0.6 * hump(s ** 0.7) * hump(0.06 + 0.9 * q) ** 0.5];
  }, nu, 28, {
    thin: 0.5,
    run: (u, v) => row(u) * 11 + 3 * (v - 0.5), // lines alongside the veins
    col: (u, v) => { const [n, s] = [row(u), Math.abs(v * 2 - 1)]; return mix(mix(col, edge, s ** 3), vein, near(n) < 0.05 && s < 0.93 ? 0.85 * (1 - 0.5 * s) : 0); },
    deep: (_, v) => 0.18 * (1 - ease(0, 0.14, Math.abs(v * 2 - 1))),
  });
  const mid = (u: number): V3 => add(ground(u, 0), [0, 0, 0.25]);
  m.tube((u) => mid(u * 0.995), (u) => thick * (1 - 0.88 * u), 40, 8, { pens: 9, col: () => rib });
  // its stalk leans back to the stem it grows on
  const foot = mid(0);
  const [knee, hip]: [V3, V3] = [add(foot, [0, -0.09 * long, -0.02 * long]), add(foot, [-0.05 * long, -0.2 * long, -0.17 * long])];
  m.tube((u) => mix(mix(foot, knee, u), mix(knee, hip, u), u), (u) => thick * (1 + 0.35 * u), 16, 10, { pens: 12, col: (u) => mix(rib, petiole, ease(0, 0.4, u)) });
  m.tube((u) => add(hip, [0.012 * long * Math.sin(u * 4) - thick * 1.6, lerp(1.5, -1.5, u) * long, -thick]), () => thick * 2.1, 40, 14, { pens: 26, col: () => petiole });
  const widest = Math.max(...Array.from({ length: 40 }, (_, k) => half(k / 40)));
  return { parts: [{ mesh: m, at: [STILL] }], middle: [0, 0, 0], reach: long * 0.72, wide: 2 * widest, seat: add(ground(seat, 0), [0, 0, 0.8]), ball: 0 };
}
const milk = (dry: boolean): Bloom => {
  const [col, edge, vein, rib, petiole] = (dry ? ['#cbb083', '#a98a5c', '#e8d9b4', '#ead9b8', '#b59a70'] : ['#93b56e', '#7fa35c', '#d6e0b0', '#e9e2c0', '#a9bb7c']).map(hex) as [V3, V3, V3, V3, V3];
  return leaf({ long: 165, half: (u) => 39 * hump(0.085 + 0.88 * u ** 0.95) ** 0.62 * (1 + 0.025 * Math.sin(u * 17)) * Math.sqrt(1 - ease(0.86, 1, u) ** 2 * 0.97) * (0.3 + 0.7 * Math.sqrt(ease(-0.02, 0.09, u))), veins: 15, rise: 0.17, col, edge, vein, rib, thick: 1.9, ripple: dry ? 4.5 : 2, petiole });
};
export const milkleaf = () => milk(false);
export const milkleafDry = () => milk(true);
/** Wild cherry: narrow, with a long point and fine teeth. */
export const cherry = (): Bloom => {
  const [col, edge, vein, rib, petiole] = ['#6f9f58', '#5d8f4c', '#b4cf8f', '#c3d49a', '#94705a'].map(hex) as [V3, V3, V3, V3, V3];
  return leaf({ long: 110, half: (u) => 20 * hump(u ** 0.88) ** 0.85 * (1 - 0.35 * ease(0.72, 1, u)), veins: 18, rise: 0.12, col, edge, vein, rib, thick: 0.95, teeth: [3, 0.026], ripple: 0.9, petiole });
};

/** A prairie grass, upright, with a knot where each leaf leaves it. */
const grass = (dry: boolean): Bloom => {
  const [green, pale, knot] = (dry ? ['#b89c6c', '#d9c59a', '#8a6f48'] : ['#86a558', '#b9cc84', '#6f8a4a']).map(hex) as [V3, V3, V3];
  const [m, r] = [new Mesh(), chance(dry ? 21 : 20)];
  const thick = 1.8;
  const line = (u: number): V3 => [1.8 * Math.sin(u * 5), lerp(230, -230, u), 0];
  const knots = [152, 78, 21, -29, -96, -168].map((y) => (230 - y) / 460);
  const bulge = (u: number) => knots.reduce((s, k) => s + Math.exp(-(((u - k) * 460) ** 2) / 5), 0);
  m.tube(line, (u) => thick * (1 + 0.3 * bulge(u)), 230, 16, { pens: 22, col: (u, v) => mix(mix(green, pale, 0.35 + 0.35 * Math.sin(v * 25)), knot, 0.7 * Math.min(1, bulge(u))) });
  knots.forEach((k, i) => {
    const n = m.corners.length;
    const [g, long, up] = [(i % 2 ? Math.PI : 0) + 0.5 * (r() - 0.5) + (i % 2 ? 0.75 : -0.75), 62 + 40 * r(), dry ? 0.75 : 1.15];
    ray(m, g, { from: [thick * 0.6, 0], long, wide: 3.1, angle: (q) => up - (dry ? 2.6 : 1.7) * q ** 1.4, shape: (q) => (1 - q) ** 0.65 * (0.75 + 0.25 * ease(0, 0.2, q)), cup: 0.5, twist: dry ? 2.2 : 0.4, sway: dry ? 9 * (r() - 0.5) : 0 }, 28, 8,
      { pens: 14, thin: 0.4, col: (_, v) => mix(green, pale, Math.abs(v - 0.5) < 0.07 ? 0.9 : 0.2), deep: (u) => 0.35 * (1 - ease(0, 0.08, u)) });
    shift(m, n, line(k));
  });
  return { parts: [{ mesh: m, at: [STILL] }], middle: [0, 0, 0], reach: 120, wide: 80, seat: [line(0.5)[0], 0, thick], ball: 0 };
};
export const stem = () => grass(false);
export const stemDry = () => grass(true);

/** A dead stalk, broken off at the top: a lookout. */
export function stick(): Bloom {
  const [tan, grey, wood] = ['#b99c70', '#8c7a60', '#e6d3a6'].map(hex) as [V3, V3, V3];
  const [m, r] = [new Mesh(), 1.1];
  const line = (u: number): V3 => [1.2 * Math.sin(u * 9) + 2.5 * u, -190 * u, 0];
  m.tube(line, (u) => r * (1 + 0.45 * u + 0.35 * Math.exp(-(((u - 0.27) * 60) ** 2)) + 0.4 * Math.exp(-(((u - 0.62) * 60) ** 2))), 120, 16, { pens: 20, col: (u, v) => mix(tan, grey, 0.35 + 0.3 * Math.sin(v * 19 + u * 14)) });
  const n = norm([0.25, 1, 0.2]);
  m.sheet((u, v) => { const g = v * Math.PI * 2; const w = r * u; return [Math.cos(g) * w, 0.3 * Math.sin(g * 3 + 1) * u - 0.2 * (n[0] * Math.cos(g) + n[2] * Math.sin(g)) * w, -Math.sin(g) * w]; }, 4, 16, { pens: 8, col: () => wood });
  for (const [k, g, long] of [[0.27, 0.5, 13], [0.62, 3.3, 22]] as const) {
    const p = line(k);
    m.tube((u) => add(p, [Math.cos(g) * long * u * 0.75, long * u * (0.55 + 0.4 * u), Math.sin(g) * long * u * 0.5]), (u) => 0.6 * (1 - 0.5 * u), 10, 8, { pens: 9, col: (u) => mix(tan, grey, u) });
  }
  return { parts: [{ mesh: m, at: [STILL] }], middle: [0, -40, 0], reach: 70, wide: 9.2, seat: [0, 0.4, 0], ball: 0 };
}
