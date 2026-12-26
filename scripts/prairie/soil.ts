// The soil face, a few feet of it at a time, and the roots that hang in it. Centimetres here; the ground's surface is 0.
import { chance, GOLDEN } from '../../src/journal/bloom/grow.ts';
import { add, type Bloom, hex, Mesh, mix, norm, type Part, type Placed, put, STILL, type V3 } from '../../src/journal/bloom/mesh.ts';
import { clamp, ease, lerp } from '../../src/journal/rules/maths.ts';
import { DEEP, hollow } from '../../src/prairie/ground.ts';
import { noise } from '../plants/bark.ts';

export const TILE = 120;
/** One tile, its left edge at 0. */
export function soil(k: number): Bloom {
  const x0 = k * TILE;
  const [black, umber, clay, pit] = ['#54402e', '#6f563d', '#a28560', '#3f3024'].map(hex) as [V3, V3, V3, V3];
  const bump = (x: number, y: number) => 0.75 * noise(x * 0.07, y * 0.13, 1) + 0.42 * noise(x * 0.31, y * 0.4, 2) + 0.5 * Math.max(0, noise(x * 0.75, y * 0.95, 3)) ** 0.8 + 0.2 * Math.max(0, noise(x * 1.7, y * 2, 14)) + 0.1 * noise(x * 2.6, y * 3, 4);
  const lip = (x: number) => -0.5 + 0.5 * noise(x * 0.11, 0, 6) + 0.25 * noise(x * 0.6, 0, 7); // the surface is not level
  const at = (u: number, v: number): [number, number] => { const x = lerp(-6, TILE + 6, u) + x0; return [x, lerp(lip(x), -DEEP - 1, v)]; };
  const mesh = new Mesh().sheet((u, v) => { const [x, y] = at(u, v); const h = hollow(x, y); return [x - x0, y, (h ? -h * 1.1 : bump(x, y)) - 2.2 * (1 - ease(0, 0.03, v)) ** 2]; }, 500, 170, {
    run: (u, v) => { const [x, y] = at(u, v); return y * 0.62 + 2.6 * noise(x * 0.05, y * 0.08, 8) + 1.1 * noise(x * 0.22, y * 0.3, 9) + 0.35 * noise(x * 0.9, y * 1.1, 13); },
    out: () => 0,
    col: (u, v) => {
      const [x, y] = at(u, v);
      const h = hollow(x, y);
      const down = ease(12, 42, -y + 5 * noise(x * 0.05, y * 0.05, 10));
      const c = mix(mix(black, umber, ease(1, 16, -y + 4 * noise(x * 0.08, y * 0.1, 11))), clay, 0.75 * down);
      return h ? mix(mix(c, pit, 0.45), pit, ease(0, 1.1, h) * 0.75) : mix(c, hex('#c7ab82'), 0.16 * clamp(noise(x * 0.8, y * 1.3, 12)));
    },
    deep: (u, v) => { const [x, y] = at(u, v); return hollow(x, y) ? 0.2 : 0.3 * ease(0, 0.5, -bump(x, y)); },
  });
  const r = chance(4000 + k);
  const stone = new Mesh().sheet((u, w) => { const [t, a] = [(0.5 - u) * Math.PI, -w * 6.2832]; const q = 1 + 0.16 * noise(Math.cos(a) * 1.3 + 3 * u, Math.sin(a) * 1.3, 5); return [Math.cos(t) * Math.cos(a) * q, Math.sin(t) * 0.7 * q, Math.cos(t) * Math.sin(a) * q]; }, 14, 20, { pens: 16, col: () => hex('#b9aa92') }, true);
  const stones: Placed[] = [];
  while (stones.length < 24) {
    const [x, y, s] = [r() * TILE, -4 - r() * (DEEP - 4), lerp(0.25, 1.5, r() ** 4)];
    if ([0, 1, 2, 3].some((j) => hollow(x + x0 + 2.5 * s * Math.cos(j * 1.57), y + 2.5 * s * Math.sin(j * 1.57)))) continue;
    stones.push(put([x, y, bump(x + x0, y) - 0.1 * s], [0.4 * (r() - 0.5), 1, 0.3], r() * 6.28, s, 0.75 + 0.4 * r()));
  }
  return { parts: [{ mesh, at: [STILL], fine: true }, { mesh: stone, at: stones }], middle: [TILE / 2, -DEEP / 2, 0], reach: 64, wide: TILE, seat: [TILE / 2, -DEEP / 2, 0], ball: 0 };
}

const [LIGHT, DARK] = ['#dcc39a', '#a98658'].map(hex) as [V3, V3];
type Line = (u: number) => V3;
/** A root: down and out, never straight, thinner all the way. */
function root(m: Mesh, r: () => number, from: V3, way: V3, long: number, thick: number, fork: number): void {
  const [s1, s2] = [r() * 9, r() * 9];
  const line: Line = (u) => add(from, [way[0] * long * u + long * 0.07 * (noise(u * 5, s1, 1)) * u ** 0.5, way[1] * long * u - 0.12 * long * u * u, way[2] * long * u + long * 0.04 * noise(u * 5, s2, 2)]);
  const n = Math.max(8, Math.round(long * 0.9));
  m.tube(line, (u) => thick * (1 - 0.88 * u ** 0.7) + 0.03, n, thick > 0.3 ? 9 : 4, { pens: thick > 0.3 ? 7 : 2, col: (u) => mix(LIGHT, DARK, 0.35 * u + 0.2 * r()), deep: (u) => 0.3 * (1 - ease(0, 0.1, u)) });
  if (fork > 0) {
    const many = Math.round(long / (fork > 1 ? 5 : 3.4));
    for (let k = 0; k < many; k++) {
      const u = lerp(0.12, 0.95, (k + r()) / many);
      const s = k % 2 ? 1 : -1;
      root(m, r, line(u), norm([way[0] + s * (0.5 + 0.7 * r()), -0.35 - 0.6 * r(), 0.3 * (r() - 0.5)]), long * (0.16 + 0.2 * r()) * (1 - 0.45 * u), thick * 0.3 + 0.03, fork - 1);
    }
  }
}
export const ROOTS = ['fine0', 'fine1', 'tap0', 'tap1', 'side0', 'side1'] as const;
export function roots(kind: (typeof ROOTS)[number]): Bloom {
  const r = chance(4100 + ROOTS.indexOf(kind));
  const m = new Mesh();
  if (kind.startsWith('fine')) for (let k = 0; k < 34; k++) { const q = (k / 33) * 2 - 1; root(m, r, [q * 5, 0.6, 1.5 * Math.sin(k * GOLDEN)], norm([q * 0.62 + 0.2 * (r() - 0.5), -1, 0.1 * (r() - 0.5)]), 30 + 30 * r(), 0.13 + 0.06 * r(), 1); }
  else if (kind.startsWith('tap')) {
    root(m, r, [0, 0.8, 0], norm([0.08 * (r() - 0.5), -1, 0]), 62, 1.5, 2);
    root(m, r, [0.6, -3, 0.4], norm([0.5, -1, 0.1]), 40, 0.6, 1);
    root(m, r, [-0.6, -5, 0.4], norm([-0.55, -1, 0.1]), 38, 0.55, 1);
  } else for (let k = 0; k < 8; k++) { const q = (k / 7) * 2 - 1; root(m, r, [q * 3, 0.6, Math.sin(k * 3)], norm([q * 1.1 + 0.2 * (r() - 0.5), -0.75 - 0.35 * r(), 0.1]), 24 + 22 * r(), 0.32, 1); }
  const parts: Part[] = [{ mesh: m, at: [STILL], fine: true }];
  return { parts, middle: [0, -28, 0], reach: 44, wide: 80, seat: [0, -28, 0], ball: 0 };
}
