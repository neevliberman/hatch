// What stands above the ground in the winter scene: two trunks with their branches, two logs cut open, last year's stems and grass. Only for making
// public/journal/beds/section.webp (scripts/plants/winter.mjs). One unit of the scene is 20 mm here; its box is that of src/journal/meadow/beds.json.
import { chance, each, face, hump, ray, shift } from '../../src/journal/bloom/grow.ts';
import { add, type Bloom, cross, hex, Mesh, mix, mul, norm, type Part, type Placed, put, STILL, sub, type V3 } from '../../src/journal/bloom/mesh.ts';
import { BLOOMS } from '../../src/journal/bloom/kinds.ts';
import { clamp, ease, lerp } from '../../src/journal/rules/maths.ts';
import { dried } from './whole.ts';

export const BOX = [-6.2, -2.95, 5.2, 2.62] as const;
export const MM = 20;
const [CX, CY] = [(BOX[0] + BOX[2]) / 2, (BOX[1] + BOX[3]) / 2];
const at = (x: number, y: number, z = 0): V3 => [(x - CX) * MM, (y - CY) * MM, z * MM];
/** the ground, as the engraved half has it */
const ground = (x: number) => 0.05 * Math.sin(x * 1.1 + 0.4) + 0.02 * Math.sin(x * 3.1 + 1);

const roll = (x: number, y: number, s: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
function noise(x: number, y: number, s: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j].map((t) => t * t * t * (t * (t * 6 - 15) + 10)) as [number, number];
  return lerp(lerp(roll(i, j, s), roll(i + 1, j, s), a), lerp(roll(i, j + 1, s), roll(i + 1, j + 1, s), a), b) * 2 - 1;
}
/** How far from the seam between two cells of a plane, 0 on it. */
function seam(x: number, y: number, s: number): number {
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
function bark(a: number, l: number, s: number): number {
  const [wx, wy] = [a + 0.35 * noise(a * 0.7, l * 0.5, s + 9) + 0.12 * noise(a * 2.3, l * 1.6, s + 4), l * 0.3 + 0.12 * noise(a * 1.1, l * 0.8, s + 2)];
  const deep = seam(wx, wy, s);
  const fork = seam(wx * 2.1 + 5, wy * 2.4, s + 5);
  const plate = 0.9 + 0.1 * noise(wx * 1.5, l * 0.9, s + 6);
  return clamp(ease(0.01, 0.26, deep) * (0.62 + 0.38 * ease(0, 0.16, fork)) * plate + 0.05 * noise(a * 9, l * 3, s));
}
const [CRACK, PLATE, PALE] = ['#7d6c5d', '#cdbfad', '#ede5d7'].map(hex) as [V3, V3, V3];
const barky = (h: number, t = 0): V3 => mix(mix(CRACK, PLATE, ease(0, 0.55, h)), PALE, ease(0.5, 1, h) * (0.75 + 0.25 * t));

function trunk(x: number, w: number, s: number): Mesh {
  const high = 3.0; // out of the picture
  const flare = (y: number, a: number) => 1 + 0.5 * Math.exp(-(y + 0.06) / 0.17) * (1 + 0.35 * Math.cos(a * 5 + s)) + 0.03 * Math.sin(y * 2.2 + s);
  const half = w / 2;
  return new Mesh().sheet((u, v) => {
    const y = lerp(-0.08, high, u);
    const a = lerp(-0.12, Math.PI + 0.12, 1 - v);
    const h = bark(a * half * 10, y * 3.2, s);
    const r = half * flare(y, a) * 0.97 + 0.034 * h;
    return at(x + Math.cos(a) * r + 0.012 * Math.sin(y * 3 + s), y, Math.sin(a) * r * 0.8);
  }, 620, 300, { run: (u, v) => v * 150 + 2.2 * noise(v * 9, u * 14, s), out: (u) => u * 24, col: (u, v) => { const [a, y] = [lerp(-0.12, Math.PI + 0.12, 1 - v), lerp(-0.08, high, u)]; return barky(bark(a * half * 10, y * 3.2, s), noise(v * 6, u * 9, s + 2)); }, deep: (u, v) => 0.34 * (1 - ease(0.05, 0.5, bark(lerp(-0.12, Math.PI + 0.12, 1 - v) * half * 10, lerp(-0.08, high, u) * 3.2, s))) + 0.35 * (1 - ease(0, 0.035, u)) });
}

type XY = readonly [number, number];
const curve = (p: readonly XY[]) => (t: number): V3 => { // through all of them
  const n = p.length - 1;
  const k = Math.min(n - 1, Math.floor(clamp(t) * n));
  const q = clamp(t) * n - k;
  const g = (i: number) => p[clamp(i, 0, n)]!;
  const [a, b, c, d] = [g(k - 1), g(k), g(k + 1), g(k + 2)];
  const one = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * q + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * q * q + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * q ** 3);
  return at(one(0), one(1), 0.06 * (1 - t));
};
const [DARK, TWIG, TIP] = ['#5d4c42', '#94806c', '#8a5f48'].map(hex) as [V3, V3, V3];
function wood(m: Mesh, line: (t: number) => V3, from: number, to: number, s: number, rough: number, nu: number, nv: number): void {
  const thick = (u: number) => (lerp(from, to, u ** 0.8) * (u > 0.97 ? 1 - 0.55 * ((u - 0.97) / 0.03) : 1)) * MM;
  const h = (u: number, v: number) => bark(Math.abs(v * 2 - 1) * 4, u * 22, s);
  m.tube(line, (u) => thick(u), nu, nv, { pens: Math.max(6, Math.round(from * 240)), col: (u, v) => mix(mix(DARK, TWIG, rough ? ease(0, 0.8, h(u, v)) : 0.8), TIP, 0.5 * u), deep: (u, v) => (rough ? 0.45 * (1 - ease(0, 0.6, h(u, v))) : 0) });
  if (!rough) return;
  // its bark stands out from it: moved along the normals once they are known
  const first = m.corners.length - (nu + 1) * (nv + 1) * 13;
  for (let a = 0; a <= nu; a++)
    for (let b = 0; b <= nv; b++) {
      const k = first + (a * (nv + 1) + b) * 13;
      const out = rough * MM * (h(a / nu, b / nv) - 0.5) * (1 - 0.7 * (a / nu));
      for (let j = 0; j < 3; j++) m.corners[k + j]! += m.corners[k + 3 + j]! * out;
    }
}
function buds(line: (t: number) => V3, where: readonly number[], size: number, r: () => number): Placed[] {
  return where.map((t, k) => {
    const d = norm(sub(line(Math.min(1, t + 0.02)), line(Math.max(0, t - 0.02))));
    const side = mul(norm(cross(d, [0, 0, 1])), k % 2 ? 1 : -1);
    return put(line(t), t === 1 ? d : norm(add(d, mul(side, 0.8))), 0, size * (0.85 + 0.3 * r()));
  });
}

const BRANCHES: readonly (readonly XY[])[] = [
  [[-0.98, 1.28], [-0.2, 1.62], [0.45, 1.74], [1.0, 1.7], [1.55, 1.8]],
  [[-3.66, 1.34], [-2.95, 1.72], [-2.4, 1.8], [-1.85, 1.92]],
  [[-3.84, 1.3], [-4.6, 1.72], [-5.2, 1.8], [-5.75, 1.95]],
];
const TWIGS: readonly XY[] = [[-0.05, 0], [0.52, 0], [1.12, 0], [-2.85, 1], [-2.25, 1], [-4.72, 2], [-5.35, 2]];
const height = (b: number, x: number): number => {
  const q = [...BRANCHES[b]!].sort((p, o) => p[0] - o[0]);
  const k = clamp(q.findIndex((p) => p[0] > x), 1, q.length - 1);
  const [[x0, y0], [x1, y1]] = [q[k - 1]!, q[k]!];
  return lerp(y0, y1, clamp((x - x0) / (x1 - x0)));
};

const LOGS: readonly (readonly [left: number, right: number, high: number])[] = [[-0.34, 1.18, 0.98], [-3.04, -1.72, 0.54]];
/** A log with a window cut into it. `a` runs round: where its edge is, and the window's. */
function log([l, r, t]: (typeof LOGS)[number], s: number): Part[] {
  const [cx, cy, hx, hy] = [(l + r) / 2, t / 2 - 0.03, (r - l) / 2 + 0.13, t / 2 + 0.045];
  const [wx, wy] = [(r - l) / 2 - 0.02, t / 2 - 0.085];
  const squircle = (a: number, x: number, y: number, n: number): XY => { const [c, q] = [Math.cos(a), Math.sin(a)]; const k = (Math.abs(c) ** n + Math.abs(q) ** n) ** (-1 / n); return [c * k * x, q * k * y]; };
  const outer = (a: number): XY => { const [x, y] = squircle(a, hx, hy, 5); const torn = 0.05 * ease(0.72, 0.98, Math.abs(Math.cos(a))) * (noise(y * 9, 2, s) + 0.7 * noise(y * 27, 5, s)); return [x * (1 + 0.012 * noise(a * 2, 1, s)) - Math.sign(x) * (0.03 + torn), y * (1 + 0.02 * noise(a * 3, 4, s))]; };
  const inner = (a: number): XY => { const [x, y] = squircle(a, wx, wy, 4.5); const k = 1 + 0.02 * noise(a * 3, 9, s); return [x * k, y * k]; };
  const lift = (y: number) => 0.4 * hy * Math.sqrt(Math.max(0, 1 - (y / (hy * 1.02)) ** 2)); // it is round
  const skin = new Mesh();
  const rim = (u: number, v: number): V3 => {
    const a = -v * Math.PI * 2;
    const [p, q] = [inner(a), outer(a)];
    const [x, y] = [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
    const h = bark(y * 11, x * 3.4, s);
    const end = 1 - ease(hx - 0.2, hx + 0.02, Math.abs(x)) ** 2 * 0.8;
    return at(cx + x, cy + y, lift(y) * end + 0.032 * h * ease(0, 0.12, u) * (1 - ease(0.94, 1, u)));
  };
  const h = (u: number, v: number) => { const a = -v * Math.PI * 2; const [p, q] = [inner(a), outer(a)]; return bark(lerp(p[1], q[1], u) * 11, lerp(p[0], q[0], u) * 3.4, s); };
  skin.sheet(rim, 60, 700, { run: (u, v) => { const a = -v * Math.PI * 2; const [p, q] = [inner(a), outer(a)]; return lerp(p[1], q[1], u) * 58 + 0.8 * noise(lerp(p[0], q[0], u) * 5, v * 9, s); }, out: (u) => u * 2, col: (u, v) => barky(h(u, v)), deep: (u, v) => 0.34 * (1 - ease(0.05, 0.5, h(u, v))) }, true);
  const cut = new Mesh(); // through bark and sapwood, down to the face
  const floor = -0.02;
  cut.sheet((u, v) => { const [x, y] = inner(-v * Math.PI * 2); const k = 1 - 0.035 * u; return at(cx + x * k, cy + y * k, lerp(lift(y), floor, u)); }, 8, 300, { run: () => 0, out: () => 0, col: (u) => mix(hex('#a88a66'), hex('#ecd9b0'), ease(0.05, 0.3, u)) }, true);
  const grain = (x: number, y: number) => y * 9 + 0.5 * noise(x * 1.2, y * 5, s) + 0.9 * Math.exp(-(((x - 0.12) / 0.16) ** 2) - ((y + 0.12) / 0.07) ** 2);
  cut.sheet((u, v) => { const [x, y] = [lerp(-wx, wx, v) * 0.995, lerp(-wy, wy, u) * 0.995]; return at(cx + x, cy + y, floor + 0.0012 * Math.sin(grain(x, y) * 6.283)); }, 260, 90, { run: (u, v) => grain(lerp(-wx, wx, v), lerp(-wy, wy, u)) * 5, out: () => 0, col: (u, v) => { const g = grain(lerp(-wx, wx, v), lerp(-wy, wy, u)); return mix(hex('#efe3c6'), hex('#dcc598'), 0.6 * ease(0.3, 0.95, g - Math.floor(g)) + 0.12 * noise(v * 5, u * 30, s)); } });
  return [{ mesh: skin, at: [STILL] }, { mesh: cut, at: [STILL], fine: true }];
}

export function winter(): Bloom {
  const r = chance(61);
  const parts: Part[] = [{ mesh: trunk(-1.08, 1.0, 3), at: [STILL] }, { mesh: trunk(-3.75, 1.1, 8), at: [STILL] }];
  const [limbs, twigs] = [new Mesh(), new Mesh()];
  const bud = new Mesh().tube((u) => [0.25 * u * u, 2.6 * u, 0], (u) => 0.62 * hump(0.16 + 0.82 * u) ** 0.8, 12, 9, { pens: 5, col: (u) => mix(hex('#7a4a35'), hex('#a87050'), u) });
  const tips: Placed[] = [];
  BRANCHES.forEach((p, k) => {
    const line = curve(p);
    wood(limbs, line, 0.074, 0.015, k + 20, 0.018, 360, 40);
    tips.push(...buds(line, [0.62, 0.74, 0.85, 0.94, 1], 0.62, r));
  });
  for (const [k, [x, b]] of TWIGS.entries()) {
    const p = BRANCHES[b]!;
    const s = p.at(-1)![0] > p[0]![0] ? 1 : -1;
    const y = height(b, x - 0.2 * s);
    const bend = 0.03 * (r() - 0.5);
    const line = curve([[x - 0.23 * s, y - 0.01], [x - 0.1 * s + bend, y + 0.09], [x + bend, y + 0.2], [x + 0.13 * s, y + 0.39]]);
    wood(twigs, line, 0.019, 0.007, k, 0, 40, 10);
    tips.push(...buds(line, [0.45, 0.62, 0.79, 0.92, 1], 0.42, r));
  }
  parts.push({ mesh: limbs, at: [STILL] }, { mesh: twigs, at: [STILL] }, { mesh: bud, at: tips });
  LOGS.forEach((l, k) => parts.push(...log(l, k + 40)));

  // last year's stems, straight, because something may be tied to them
  const stems = new Mesh();
  const heads: Placed[] = [];
  const plumes: Placed[] = [];
  for (const [k, [x, y]] of ([[1.46, 0.32], [1.72, 0.86], [1.98, 0.32], [2.24, 0.86], [2.5, 0.32], [2.76, 0.86], [3.0, 0.32]] as const).entries()) {
    const tall = y > 0.5;
    const top = tall ? 1.2 + 0.07 * (k % 3) : 0.6 + 0.035 * ((k * 5) % 7);
    // straight as far as something is tied to it, and above that it leans, each its own way
    const lean = [-0.22, 0.13, 0.3, -0.1, -0.34, 0.2, 0.24][k]!;
    const free = tall ? 1.02 : 0.42;
    const over = (h: number) => lean * Math.max(0, h - free) ** 1.5;
    stems.tube((u) => { const h = lerp(-0.06, top, u); return at(x + 0.004 * Math.sin(u * 7 + k) + over(h), h, 0.06); }, (u) => (0.0165 - 0.006 * u + 0.002 * Math.max(0, Math.sin(u * 31 + k)) ** 12) * MM, 90, 10, { pens: 8, col: (u) => mix(hex('#8a6c48'), hex('#b99a6c'), u), deep: (u) => 0.4 * (1 - ease(0, 0.2, u)) });
    if (tall) heads.push(face(at(x + over(top), top, 0.06), norm([lean * 0.7, 1, 0.12]), [Math.cos(0.5 * (k - 3)), 0, Math.sin(0.5 * (k - 3))], [0.092, 0.104, 0.084][k % 3]!));
    else plumes.push(face(at(x + over(top - 0.02), top - 0.02, 0.06), norm([lean * 2.1, 1, 0.15 * (k % 2)]), [Math.cos(k * 1.9), 0, Math.sin(k * 1.9)], 0.066 + 0.007 * (k % 3)));
  }
  parts.push({ mesh: stems, at: [STILL] });
  const cone = dried('#1e1511', '#b08e68')(BLOOMS.coneflower().parts.filter((p) => !p.foot).slice(1));
  const plume = dried('#5c4222', '#f6e3b4')(BLOOMS.goldenrod().parts.filter((p) => !p.foot));
  parts.push(...each(cone, heads), ...each(plume, plumes));

  const grass = new Mesh();
  const blades = (x0: number, x1: number, many: number, low: number, high: number) => {
    for (let k = 0; k < many; k++) {
      const x = lerp(x0, x1, r());
      const n = grass.corners.length;
      const shade = r();
      const [up, fall] = [1.25 + 0.3 * r(), 0.3 + 1.3 * r() ** 2];
      ray(grass, r() * 6.28, { from: [0, 0], long: lerp(low, high, r()) * MM, wide: 0.13 + 0.09 * r(), angle: (q) => up - fall * q * q, shape: (q) => (1 - q) ** 0.6, cup: 0.4 }, 12, 3, { pens: 3, thin: 0.5, col: (u) => mix(mix(hex('#9a7a48'), hex('#c9a869'), shade), hex('#ead7a4'), u * 0.8), deep: (u) => 0.6 * (1 - ease(0, 0.4, u)) });
      shift(grass, n, at(x, ground(x) - 0.03, 0.3 * (r() - 0.4)));
    }
  };
  blades(1.28, 3.02, 420, 0.12, 0.55);
  blades(-6.2, -4.4, 170, 0.07, 0.24);
  parts.push({ mesh: grass, at: [STILL], fine: true });
  return { parts, middle: [0, at(0, 1.2)[1], 0], reach: 122, wide: 228, seat: [0, 0, 0], ball: 0 };
}

/** A long soft heap from x `a` to `b`, lying on `under`: thick at the crown, run down a little in front, rounded off at open ends. `hang`: how far it does. */
function heap(m: Mesh, [a, b]: XY, under: (x: number) => number, high: (x: number) => number, wide: number, s: number, front = 0, hang = 1): void {
  const long = b - a;
  const thick = (x: number) => high(x) * (0.86 + 0.3 * noise(x * 2.3, 0, s) + 0.1 * noise(x * 7, 3, s)) * clamp(Math.min(x - a, b - x) / 0.17 + 0.0004) ** 0.5;
  m.sheet((u, v) => {
    const x = lerp(a, b, v);
    const t = lerp(-0.62, Math.PI * 0.8, u); // from under its front lip, over the crown, to the back
    const h = thick(x);
    const lip = 0.42 + 0.5 * noise(x * 4, 7, s) + 0.2 * noise(x * 13, 2, s);
    const up = Math.sin(t) > 0 ? Math.sin(t) ** 0.85 : (Math.sin(t) / 0.58) * Math.max(0.05, lip) * 0.55 * hang;
    return at(x, under(x) + h * up + 0.006 * noise(x * 9, u * 5, s) * Math.sin(u * Math.PI), front + Math.cos(t) * wide * (0.35 + 0.65 * (h / (high(x) + 1e-6))));
  }, 40, Math.round(long * 90), { run: (u, v) => u * 9 + 1.1 * noise(v * long * 1.4, u * 2, s), out: () => 0, thin: 0.6, col: () => hex('#fbfcfd'), deep: (u) => 0.12 * (1 - ease(0, 0.2, u)) });
}

/** The snow that lies on all of it when it is cold enough. */
export function snow(): Bloom {
  const m = new Mesh();
  heap(m, [-6.5, 3.05], (x) => ground(x) + 0.0, (x) => 0.15 - 0.07 * ease(-4.7, -4.3, x) * (1 - ease(1.2, 1.5, x)), 0.3, 5, 0.62);
  LOGS.forEach(([a, b, t], k) => heap(m, [a - 0.03, b + 0.02], () => t - 0.018, () => 0.17, 0.3, 11 + k, 0, 0.45));
  BRANCHES.forEach((p, k) => {
    const [from, to] = [p[0]![0], p.at(-1)![0]];
    const s = to > from ? 1 : -1;
    const ends = [from + 0.4 * s, to - 0.12 * s].sort((q, w) => q - w) as unknown as XY;
    heap(m, ends, (x) => height(k, x) + lerp(0.05, 0.012, Math.abs((x - from) / (to - from))), () => 0.085, 0.06, 17 + k, 0.03);
  });
  return { parts: [{ mesh: m, at: [STILL] }], middle: [0, at(0, 1.2)[1], 0], reach: 122, wide: 228, seat: [0, 0, 0], ball: 0 };
}
