// The plants that have a body, each built as it grows, after photos on iNaturalist (their numbers are given). Millimetres.
import { clamp, ease, lerp } from '../rules/maths.ts';
import { about, add, type Bloom, cross, hex, Mesh, mix, mul, norm, type Placed, put, STILL, sub, TAU, type V3 } from './mesh.ts';

const GOLDEN = 2.39996; // the angle from one leaf, or flower, to the next
/** The same every time: a plant must not change from one visit to the next. */
function chance(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Follow a direction that changes on the way: how far out and how far up after u of `long`. */
function bent(u: number, long: number, [x, y]: readonly [number, number], angle: (q: number) => number): [out: number, up: number] {
  const n = 12;
  let [r, h] = [x, y];
  for (let i = 0; i < n; i++) {
    const a = angle((u * (i + 0.5)) / n);
    r += (Math.cos(a) * long * u) / n;
    h += (Math.sin(a) * long * u) / n;
  }
  return [r, h];
}
const hump = (x: number) => Math.sin(Math.PI * clamp(x));

/** Common milkweed, one flower (photos 205235112, 398287226, 44279018): five mauve petals bent back along its stalk, their tips turned out again,
 *  and five plump pale hoods in a star, each with a horn curved in over the middle. */
function milkweedFlower(): Mesh {
  const m = new Mesh();
  const [mauve, rose, green, white, blush, cream, plum, seam] = ['#c4869f', '#dba9ba', '#b7b98e', '#fdf4ea', '#f3d3da', '#fbf1dc', '#a96a86', '#b28a80'].map(hex) as [V3, V3, V3, V3, V3, V3, V3, V3];
  for (let k = 0; k < 5; k++) {
    const a = (k * TAU) / 5;
    const b = a + TAU / 10;
    m.sheet((u, v) => {
      const [r, y] = bent(u, 8.2, [1.3, 0.2], (q) => -0.35 - 1.12 * ease(0, 0.35, q) + 1.05 * ease(0.5, 1, q));
      const c = v * 2 - 1;
      const w = 2 * hump((u * 0.9 + 0.09) ** 0.85) ** 0.8;
      return about(a, [r - 0.8 * c * c * (1 - 0.5 * u), y + 0.35 * c * c, c * w]);
    }, 12, 6, { pens: 15, thin: 0.6, col: (u, v) => mix(mix(mauve, rose, ease(0.25, 1, u) * 0.8 + 0.2 * Math.abs(v * 2 - 1)), green, 0.3 * ease(0.75, 1, u)), deep: (u) => 0.3 * (1 - ease(0.1, 0.6, u)) });
    m.sheet((u, v) => { // a hood: a scoop leaning out, its two edges rolled in
      const s = (v * 2 - 1) * lerp(2.75, 2.2, u);
      const w = 1.3 * hump(0.13 + 0.8 * u) ** 0.62 * (1 - 0.15 * u);
      return about(b, [1.55 + 1.75 * u ** 0.8 + w * 0.95 * Math.cos(s), 0.7 + 4.9 * u - 0.35 * (1 - Math.cos(s)) * u, w * 0.86 * Math.sin(s)]);
    }, 10, 12, { pens: 18, thin: 0.3, col: (u) => mix(mix(blush, white, ease(0.12, 0.55, u)), plum, 0.3 * (1 - ease(0, 0.25, u))), deep: (u) => 0.3 * (1 - ease(0, 0.5, u)) });
    m.tube((u) => about(b, [2.5 - 2.35 * u * u, 1.6 + 3.7 * Math.sin(u * 1.75), 0]), (u) => 0.3 * (1 - u * 0.8), 7, 5, { pens: 5, col: () => cream });
  }
  const slit = (v: number) => Math.abs(Math.sin(v * 2.5 * TAU)) < 0.2;
  m.tube((u) => [0, 0.2 + u * 3.6, 0], (u) => 1.35 * (u > 0.88 ? Math.sqrt(1 - ((u - 0.88) / 0.12) ** 2 * 0.98) : 1), 9, 20, { pens: 25, col: (u, v) => mix(cream, seam, slit(v) && u < 0.85 ? 0.6 : 0), deep: (u) => 0.45 * (1 - u) });
  return m;
}

export function milkweed(): Bloom {
  const r = chance(7);
  const [flowers, buds]: [Placed[], Placed[]] = [[], []];
  const [stalks, stem, bud] = [new Mesh(), new Mesh(), new Mesh()];
  const [tan, pink, green, pale] = ['#c3b795', '#c99aa4', '#9fae7c', '#c0c79c'].map(hex) as [V3, V3, V3, V3];
  const knot: V3 = [0, -11, 0]; // where all their stalks begin
  const [many, wide] = [92, 27];
  for (let k = 0; k < many; k++) {
    // evenly over a ball, all but its underside
    const y = 1 - ((k + 0.5) / many) * 1.72;
    const a = k * GOLDEN + 0.16 * (r() - 0.5);
    const q = Math.sqrt(1 - y * y);
    const d = norm([q * Math.cos(a) + 0.1 * (r() - 0.5), y + 0.1 * (r() - 0.5), q * Math.sin(a) + 0.1 * (r() - 0.5)]);
    const end = mul(d, wide * (1 + 0.1 * (r() - 0.5)) * (y < -0.3 ? 0.92 : 1));
    const up = add(d, [0, -0.12 * q, 0]);
    if (y < -0.45 && r() < 0.5) buds.push(put(end, up, r() * TAU, 0.92, 0.9 + 0.2 * r(), 0.3));
    else flowers.push(put(end, up, r() * TAU, 1 + 0.12 * (r() - 0.5), 0.93 + 0.14 * r()));
    const over = add(knot, mul(norm(add(d, [0, 0.55, 0])), 13));
    stalks.tube((u) => mix(mix(knot, over, u), mix(over, end, u), u), (u) => 0.55 + 0.12 * u, 9, 6, { pens: 8, col: (u) => mix(tan, pink, ease(0.4, 1, u)), deep: (u) => 0.75 * (1 - ease(0.55, 1.05, u)) });
  }
  const [rose, leaf] = [hex('#c9a0ac'), hex('#aeb48a')];
  bud.tube((u) => [0, u * 5.6, 0], (u) => 2.1 * hump(u * 0.97 + 0.015) ** 0.7 * (1 + 0.1 * u), 12, 15, { pens: 30, col: (u) => mix(leaf, rose, ease(0.2, 0.8, u)) });
  stem.tube((u) => [1.2 * Math.sin(u * 2), -11 - 200 * u, 0], (u) => 1.9 + 0.9 * ease(0, 0.2, u), 24, 14, { pens: 34, col: (u) => mix(pale, green, u), deep: (u) => 0.7 * (1 - ease(0, 0.12, u)) });
  const up = norm([0, 0.52, 0.85]);
  return { parts: [{ mesh: milkweedFlower(), at: flowers }, { mesh: bud, at: buds }, { mesh: stalks, at: [STILL] }, { mesh: stem, at: [STILL] }], middle: [0, 0, 0], reach: wide + 10, seat: mul(up, wide + 5), ball: 1 };
}

/** Canada goldenrod, one flower head (photo 322886430): a green cup, about ten narrow rays, a few small stars in the middle. Five millimetres. */
function goldenHead(rays: number, seed: number): Mesh {
  const [m, r] = [new Mesh(), chance(seed)];
  const [gold, sun, old, cup, green] = ['#fbd22e', '#ffe468', '#e0a51c', '#c3c25a', '#93a24c'].map(hex) as [V3, V3, V3, V3, V3];
  m.tube((u) => [0, u * 2.7, 0], (u) => 0.42 + 0.42 * Math.sin(u * 2.2), 5, 8, { pens: 12, col: (u) => mix(green, cup, u), deep: (u) => 0.25 * (1 - u) });
  for (let k = 0; k < rays; k++) {
    const a = ((k + 0.5 * r()) * TAU) / rays;
    const [long, up, down, wide] = [2.7 + 0.7 * r(), 0.9 + 0.35 * r(), 0.9 + 0.5 * r(), 0.4 + 0.1 * r()];
    m.sheet((u, v) => {
      const [x, y] = bent(u, long, [0.55, 2.5], (q) => up - down * q);
      const c = v * 2 - 1;
      return about(a, [x, y + 0.16 * c * c, c * wide * hump(0.16 + 0.78 * u) ** 0.6]);
    }, 5, 2, { pens: 4, thin: 0.6, col: (u) => mix(old, mix(gold, sun, u), ease(0, 0.35, u)), deep: (u) => 0.25 * (1 - ease(0, 0.5, u)) });
  }
  for (let k = 0; k < 4; k++) {
    const [a, q] = [k * GOLDEN, 0.55 * Math.sqrt(k / 4)];
    const top: V3 = [q * 1.9 * Math.cos(a), 4.3 + 0.5 * r(), q * 1.9 * Math.sin(a)];
    m.tube((u) => mix([q * Math.cos(a), 2.4, q * Math.sin(a)], top, u), (u) => 0.2 + 0.2 * u * u, 2, 5, { pens: 4, col: (u) => mix(old, sun, u) });
    for (let j = 0; j < 5; j++)
      m.sheet((u, v) => add(top, about((j * TAU) / 5 + k, [0.3 + 0.62 * u, 0.56 * u * (1 - u), (v * 2 - 1) * 0.17 * (1 - u * 0.9)])), 2, 1, { pens: 2, col: () => sun });
  }
  return m;
}

export function goldenrod(): Bloom {
  const r = chance(3);
  const heads: [Placed[], Placed[], Placed[]] = [[], [], []];
  const buds: Placed[] = [];
  const [wood, bud, foot] = [new Mesh(), new Mesh(), new Mesh()];
  const [green, pale, dark, vein] = ['#a8b46c', '#c5c987', '#8ea35f', '#b9c587'].map(hex) as [V3, V3, V3, V3];
  const main = (u: number): V3 => [3.2 * Math.sin(u * 2.3) - 1.5, lerp(-62, 52, u), 1.5 * Math.sin(u * 3)];
  wood.tube(main, (u) => 1.55 * (1 - 0.72 * u), 26, 10, { pens: 20, col: (u) => mix(green, pale, u), deep: () => 0.15 });
  /** They stand along the upper side of a branch, the youngest still shut at its end. */
  const along = (line: (u: number) => V3, from: number, many: number, shut: number) => {
    for (let k = 0; k < many; k++) {
      const u = lerp(from, 1, (k + r() * 0.7) / many);
      const p = line(u);
      const t = norm(sub(line(Math.min(1, u + 0.02)), line(Math.max(0, u - 0.02))));
      const side = norm(cross(t, [0, 1, 0]));
      const a = (r() - 0.5) * 3.6;
      const d = norm(add(add(mul(side, Math.sin(a)), mul(cross(side, t), Math.cos(a) + 0.25)), mul(t, 0.55)));
      const q = add(p, mul(d, 1.6 + 2.2 * r()));
      wood.tube((v) => mix(p, q, v), () => 0.16, 1, 4, { pens: 3, col: () => pale, deep: () => 0.35 });
      if ((u > 0.93 && r() < shut) || r() < 0.07) buds.push(put(q, add(d, mul(t, 0.5)), r() * TAU, 0.95, 1, 0.05));
      else heads[Math.floor(r() * 3)]!.push(put(q, d, r() * TAU, 0.92 + 0.28 * r(), 0.93 + 0.13 * r(), 0.22 * r() * (Math.cos(a) < 0 ? 1 : 0.3)));
    }
  };
  const branches = 17;
  for (let k = 0; k < branches; k++) {
    const h = 0.3 + (0.66 * (k + 0.3 * r())) / branches;
    const p = main(h);
    const a = k * GOLDEN + 0.4 * r();
    const long = 38 * (1 - (h - 0.3) / 0.78) ** 0.9 + 5;
    const line = (u: number): V3 => {
      const s = u * long;
      return add(p, [Math.cos(a) * s * (1 - 0.1 * u), s * 0.62 - s * s * 0.0135 * (38 / (long + 12)), Math.sin(a) * s * (1 - 0.1 * u)]);
    };
    wood.tube(line, (u) => 0.55 * (1 - 0.65 * u), 12, 6, { pens: 8, col: () => pale, deep: () => 0.3 });
    along(line, 0.16, Math.round(long * 1.25) + 3, 0.7);
    const [reach, sag] = [long * 0.55 + 7, 0.6 + r()]; // the small leaf under each branch
    wood.sheet((u, v) => {
      const [c, s] = [v * 2 - 1, u * reach];
      const w = 1.9 * hump(0.06 + 0.92 * u ** 0.8) ** 0.9;
      return add(p, about(-a - 0.3, [s, s * 0.55 - s * s * 0.035 * sag - 1.5 + 0.2 * c * c * w, c * w]));
    }, 12, 6, { pens: 14, thin: 0.5, col: (_, v) => mix(dark, vein, Math.abs(v - 0.5) < 0.06 ? 1 : 0.25), deep: () => 0.12 });
  }
  along((u) => main(lerp(0.86, 1, u)), 0, 26, 0.3);
  bud.tube((u) => [0, u * 3.4, 0], (u) => 0.85 * hump(u * 0.94 + 0.04) ** 0.75, 8, 8, { pens: 14, col: (u) => mix(hex('#a3ad52'), hex('#f0cd3c'), ease(0.35, 0.8, u)) });
  foot.tube((u) => add(main(0), [-0.4 * u, -170 * u, 0]), (u) => 1.55 + 0.6 * u, 16, 12, { pens: 22, col: () => green });
  const all = heads.flat();
  // its insect holds on to the head that stands out most towards the reader, near the middle
  const out = (h: Placed) => h[11]! + 0.4 * h[10]! - 0.05 * (h[9]! ** 2 + (h[10]! - 2) ** 2);
  const best = all.reduce((a, b) => (out(b) > out(a) ? b : a));
  const seat: V3 = [best[9]! + best[3]! * 3, best[10]! + best[4]! * 3, best[11]! + best[5]! * 3];
  return { parts: [...heads.map((at, k) => ({ mesh: goldenHead(9 + ((k * 2) % 3), k + 1), at })), { mesh: bud, at: buds }, { mesh: wood, at: [STILL] }, { mesh: foot, at: [STILL] }], middle: [0, 0, 0], reach: 66, seat, ball: 0.6 };
}

export const BLOOMS = { milkweed, goldenrod } as const;
export type Built = keyof typeof BLOOMS;
export const isBuilt = (kind: string): kind is Built => kind in BLOOMS;
