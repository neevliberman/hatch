import { ease, lerp } from '../rules/maths.ts';
import { bent, chance, GOLDEN, hump } from './grow.ts';
import { about, add, type Bloom, hex, Mesh, mix, mul, norm, type Placed, put, STILL, TAU, type V3 } from './mesh.ts';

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
  return { parts: [{ mesh: milkweedFlower(), at: flowers }, { mesh: bud, at: buds }, { mesh: stalks, at: [STILL] }, { mesh: stem, at: [STILL], foot: true }], middle: [0, 0, 0], reach: wide + 10, wide: 74, seat: mul(up, wide + 5), ball: 1 };
}

