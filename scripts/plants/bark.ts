// Bark, by the tree: how high it stands and what colour it is, round a trunk and along it. For the pictures of trunks and logs (winter.ts, trunks.ts).
import { hex, mix, type V3 } from '../../src/journal/bloom/mesh.ts';
import { clamp, ease, lerp } from '../../src/journal/rules/maths.ts';

export const roll = (x: number, y: number, s: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
export function noise(x: number, y: number, s: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j].map((t) => t * t * t * (t * (t * 6 - 15) + 10)) as [number, number];
  return lerp(lerp(roll(i, j, s), roll(i + 1, j, s), a), lerp(roll(i, j + 1, s), roll(i + 1, j + 1, s), a), b) * 2 - 1;
}
/** How far from the seam between two cells of a plane, 0 on it. */
export function seam(x: number, y: number, s: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  let [a, b] = [9, 9];
  for (let k = 0; k < 15; k++) {
    const [p, q] = [i + (k % 5) - 2, j + Math.floor(k / 5) - 1];
    const d = Math.hypot(p + 0.1 + 0.8 * roll(p, q, s) - x, (q + 0.1 + 0.8 * roll(p, q, s + 31) - y) * 1.9);
    if (d < a) [a, b] = [d, a];
    else if (d < b) b = d;
  }
  return b - a;
}
/** How high the bark stands, 0-1: long plates with cracks between, each plate cracked again. `a` round it, `l` along it. */
export function bark(a: number, l: number, s: number): number {
  const [wx, wy] = [a + 0.35 * noise(a * 0.7, l * 0.5, s + 9) + 0.12 * noise(a * 2.3, l * 1.6, s + 4), l * 0.3 + 0.12 * noise(a * 1.1, l * 0.8, s + 2)];
  const deep = seam(wx, wy, s);
  const fork = seam(wx * 2.1 + 5, wy * 2.4, s + 5);
  const plate = 0.9 + 0.1 * noise(wx * 1.5, l * 0.9, s + 6);
  return clamp(ease(0.01, 0.26, deep) * (0.62 + 0.38 * ease(0, 0.16, fork)) * plate + 0.05 * noise(a * 9, l * 3, s));
}
const [CRACK, PLATE, PALE] = ['#7d6c5d', '#cdbfad', '#ede5d7'].map(hex) as [V3, V3, V3];
export const barky = (h: number, t = 0): V3 => mix(mix(CRACK, PLATE, ease(0, 0.55, h)), PALE, ease(0.5, 1, h) * (0.75 + 0.25 * t));

export interface Bark {
  /** 0-1. `a` round it, five to a radian; `l` along it, as long as `a` is wide where it is 1.6 */
  high: (a: number, l: number, s: number) => number;
  col: (h: number, a: number, l: number, s: number) => V3;
  /** how far it stands out, in radii */
  deep: number;
  /** engraved lines round half the trunk; 0: across it, for bark that is ringed */
  pens?: number;
}
const between = (low: string, mid: string, high: string) => {
  const [a, b, c] = [low, mid, high].map(hex) as [V3, V3, V3];
  return (h: number, t = 0): V3 => mix(mix(a, b, ease(0, 0.5, h)), c, ease(0.5, 1, h) * (0.75 + 0.25 * t));
};
/** 1 in the dashes that lie across a birch, the pores it breathes through */
function pores(a: number, l: number, s: number): number {
  let most = 0;
  for (const [tall, wide, keep, k] of [[0.62, 4.6, 0.34, 0], [0.3, 1.9, 0.2, 9]] as const) {
    const row = Math.floor(l / tall);
    for (let q = row - 1; q <= row + 1; q++) {
      const from = a / wide + roll(q, 3, s + k) * 5;
      const cell = Math.floor(from);
      if (roll(cell, q, s + k + 1) > keep) continue;
      const long = 0.18 + 0.3 * roll(cell, q, s + k + 2);
      const x = Math.abs(from - cell - 0.5) / long;
      const y = Math.abs(l / tall - q - 0.5 - 0.12 * noise(a * 0.8, q, s)) / (0.1 + 0.1 * roll(cell, q, s + 5));
      most = Math.max(most, 1 - ease(0.75, 1.1, Math.hypot(x ** 2.5, y)));
    }
  }
  return most;
}
const [PAPER, UNDER, PORE] = ['#f4efe6', '#e6cbad', '#4c413b'].map(hex) as [V3, V3, V3];
/** where a birch's outer sheet has curled off: over 0, and how near its edge */
const curl = (a: number, l: number, s: number) => noise(a * 0.11, l * 0.95, s + 21) + 0.2 * noise(a * 1.3, l * 0.7, s + 22) + 0.08 * noise(a * 4, l * 2, s + 23) - 0.6;
const pine = between('#6d5246', '#b69079', '#e2c8b0');
const box = between('#625c49', '#a59d84', '#cfc7ab');
const rope = between('#5f5342', '#b3a58a', '#ded2b8');
const cork = between('#8d8779', '#c3beb1', '#e9e2d0');

/** 0-1: grain, and the cracks that open along it as it dries */
function grain(a: number, l: number, s: number): number {
  const x = a + 0.5 * noise(a * 0.35, l * 0.16, s + 9);
  const crack = Math.abs(noise(x * 0.85, l * 0.075, s + 3));
  return clamp(0.5 + 0.1 * noise(x * 4.2, l * 0.14, s) - 0.5 * ease(0.055, 0.0, crack) * ease(-0.25, 0.15, noise(a * 0.5, l * 0.2, s + 7)));
}
/** where the bark has not come off yet */
const left = (a: number, l: number, s: number) => ease(0.2, 0.235, noise(a * 0.3, l * 0.17, s + 31) + 0.16 * noise(a * 1.5, l * 0.9, s + 32) + 0.05 * noise(a * 5, l * 3, s + 33));
const silver = between('#6f675e', '#c4bdb1', '#e6e1d8');
export const BARKS: Record<'snag' | 'birch' | 'hackberry' | 'pine' | 'boxelder' | 'locust', Bark> = {
  snag: { // long dead: grey bare wood, split along its grain, with some bark still on
    high: (a, l, s) => lerp(grain(a, l, s), 0.45 + 0.55 * bark(a, l, s), left(a, l, s)),
    col: (h, a, l, s) => mix(silver(h, noise(a * 0.9, l * 0.2, s + 2)), barky(ease(0.45, 1, h), 0.4), left(a, l, s)), deep: 0.09,
  },
  birch: {
    high: (a, l, s) => { const c = curl(a, l, s); return clamp(0.62 + 0.3 * ease(0.035, 0, Math.abs(c)) - 0.22 * ease(0, 0.03, c) - 0.3 * pores(a, l, s) + 0.03 * noise(a * 1.5, l * 9, s)); },
    col: (_, a, l, s) => { const c = curl(a, l, s); return mix(mix(PAPER, UNDER, 0.75 * ease(-0.005, 0.02, c)), PORE, 0.92 * pores(a, l, s)); },
    deep: 0.045, pens: 0,
  },
  hackberry: { // smooth, with corky ridges and warts that stand up from it in steps
    high: (a, l, s) => {
      const [x, y] = [a + 0.8 * noise(a * 0.5, l * 0.3, s + 1), l + 0.5 * noise(a * 0.9, l * 0.7, s + 11)];
      const ridge = ease(0.13, 0.03, Math.abs(noise(x * 0.5, y * 0.11, s))) * ease(-0.05, 0.12, noise(x * 0.8, y * 0.55, s + 3)); // short, narrow, broken
      const wart = ease(0.4, 0.5, noise(x * 1.7, y * 1.5, s + 6));
      const cork = Math.max(ridge, wart);
      return clamp(0.4 + 0.5 * cork * (0.8 + 0.2 * noise(a * 2.4, l * 4.5, s + 4)) + 0.03 * noise(a * 3, l * 6, s + 8));
    },
    col: (h, a, l, s) => cork(ease(0.02, 0.95, h), noise(a, l, s)), deep: 0.17,
  },
  pine: { // broad red plates of thin flakes, one over another
    high: (a, l, s) => {
      const [wx, wy] = [a * 0.95 + 0.42 * noise(a * 0.7, l * 0.5, s + 9) + 0.14 * noise(a * 2.6, l * 1.9, s + 4), l * 0.4 + 0.24 * noise(a * 1.1, l * 0.8, s + 2)];
      const crack = seam(wx, wy, s) + 0.1 * noise(a * 1.3, l * 0.9, s + 12); // it closes up here and there
      const plate = 0.35 + 0.65 * ease(-0.02, 0.16, crack);
      const leafs = 3.4 * (noise(a * 0.9, l * 0.62, s + 5) + 0.5 * noise(a * 2.3, l * 1.7, s + 6)) + 3;
      return clamp(plate * (0.56 + 0.13 * (Math.floor(leafs) + ease(0.8, 1, leafs - Math.floor(leafs)) - 2)));
    },
    col: (h, a, l, s) => { const f = noise(a * 0.55, l * 0.5, s + 5); return mix(pine(h, noise(a * 1.2, l, s + 7)), hex('#c9a98f'), 0.35 * ease(0, 0.4, f)); }, deep: 0.075,
  },
  boxelder: { high: (a, l, s) => { const h = bark(a * 1.45, l * 1.25, s + 40); return 0.25 + 0.75 * h; }, col: (h, a, l, s) => box(h, noise(a * 0.6, l * 0.5, s)), deep: 0.055 },
  locust: { // thick ropes that part and meet again
    high: (a, l, s) => {
      const [wx, wy] = [a * 0.72 + 0.34 * noise(a * 0.5, l * 0.42, s + 9), l * 0.2 + 0.16 * noise(a * 0.9, l * 0.5, s + 2)];
      const d = seam(wx + 0.9 * wy, wy, s);
      return clamp(ease(0, 0.55, d) ** 0.8 * (0.86 + 0.14 * noise(a * 3.2, l * 0.7, s + 5)) + 0.05 * noise(a * 7, l * 2, s));
    },
    col: (h, a, l, s) => rope(h, noise(a * 0.6, l * 0.5, s)), deep: 0.13,
  },
};
