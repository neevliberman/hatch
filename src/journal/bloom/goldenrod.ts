import { ease, lerp } from '../rules/maths.ts';
import { bent, chance, GOLDEN, hump } from './grow.ts';
import { about, add, type Bloom, cross, hex, Mesh, mix, mul, norm, type Placed, put, STILL, sub, TAU, type V3 } from './mesh.ts';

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
      const w = 1.7 * hump(0.03 + 0.95 * u ** 0.8) ** 0.9;
      return add(p, about(-a - (Math.sin(a + 0.3) > 0.5 ? 1.7 : 0.3), [s, s * 0.55 - s * s * 0.035 * sag - 1.5 + 0.2 * c * c * w, c * w]));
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
  return { parts: [...heads.map((at, k) => ({ mesh: goldenHead(9 + ((k * 2) % 3), k + 1), at })), { mesh: bud, at: buds }, { mesh: wood, at: [STILL] }, { mesh: foot, at: [STILL], foot: true }], middle: [0, 0, 0], reach: 66, wide: 74, seat, ball: 0.6 };
}

