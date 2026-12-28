// The meadow's plants, whole: the flowers of src/journal/bloom on stems, with their leaves. Only for making the pictures in public/journal/plants/
// (scripts/plants/grow.mjs); the page never loads this. A plant one unit tall is 100 mm here, its foot at 0.
import { chance, each, face, GOLDEN, hump, ray, shift } from '../../src/journal/bloom/grow.ts';
import { BLOOMS, type Built } from '../../src/journal/bloom/kinds.ts';
import { add, type Bloom, CORNER, cross, hex, Mesh, mix, mul, norm, type Part, type Placed, put, STILL, sub, type V3 } from '../../src/journal/bloom/mesh.ts';
import { clamp, ease, lerp } from '../../src/journal/rules/maths.ts';
import { cap, grass, GRASSY, SHOOTS } from './grasses.ts';
import { earth, log, trunk, type TreeKind } from './trunks.ts';

type Line = (u: number) => V3;
export type Whole = Bloom & { top: V3; heads?: V3[] };
interface LeafLook {
  long: number;
  /** half its width, mm, after u of it */
  half: (u: number) => number;
  /** how it leaves the stem, and how it hangs at its tip, radians */
  from: number;
  to: number;
  col?: readonly [string, string];
  veins?: number;
  fold?: number;
  teeth?: number;
  stalk?: number;
  /** how far its face is turned to the reader: 0 for blades that stand up */
  show?: number;
  /** dead: its veins are brown */
  dry?: boolean;
}
const VEIN = '#a6bd7e';
/** Along x, its face up. */
function leaf({ long, half, from, to, col = ['#7fa05a', '#6c8f4b'], veins = 8, fold = 0.3, teeth = 0, stalk = 0, dry = false }: LeafLook): { blade: Mesh; rib: Mesh } {
  const [near, far] = col.map(hex) as [V3, V3];
  const spine = (u: number): [number, number, number] => {
    let [x, y] = [0, 0];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = lerp(from, to, ((i + 0.5) / n) * u);
      x += (Math.cos(a) * u * (long + stalk)) / n;
      y += (Math.sin(a) * u * (long + stalk)) / n;
    }
    return [x, y, lerp(from, to, u)];
  };
  const foot = stalk / (long + stalk);
  const at = (u: number, e: number): V3 => {
    const [x, y, a] = spine(lerp(foot, 1, clamp(u)));
    const w = half(clamp(u)) * (teeth ? 1 - 0.06 * ((u * teeth) % 1) * Math.abs(e) ** 6 : 1);
    const up = Math.abs(e) * w * Math.sin(fold) + 0.014 * long * e * e * Math.sin(u * 8 + (e > 0 ? 1.5 : 0));
    return [x - up * Math.sin(a), y + up * Math.cos(a), e * w * Math.cos(fold)];
  };
  const blade = new Mesh().sheet((u, v) => at(clamp(lerp(-0.12, 1, u) + 0.12 * Math.abs(v * 2 - 1) ** 1.3 * (1 - u)), v * 2 - 1), teeth ? teeth * 2 : 26, 12, { thin: 0.5, run: (u) => lerp(-0.12, 1, u) * veins, out: (_, v) => Math.abs(v * 2 - 1), col: (u) => mix(near, far, u), deep: (u) => 0.25 * (1 - ease(0, 0.15, u)) });
  const rib = new Mesh().tube((u) => { const [x, y] = spine(u); return [x, y + 0.1, 0]; }, (u) => long * 0.011 * (1 - 0.8 * u) + 0.06, 18, 6, { pens: 3, col: () => hex(dry ? '#c9ab7c' : '#b9cb90') });
  return { blade, rib };
}

/** The same parts, dead and dry: their light and shade kept, their colours between two browns. */
export const dried = (low: string, high: string) => (parts: readonly Part[]): Part[] => {
  const [a, b] = [hex(low), hex(high)];
  return parts.map((part) => {
    const mesh = new Mesh();
    for (const n of part.mesh.triangles) mesh.triangles.push(n);
    for (const n of part.mesh.corners) mesh.corners.push(n);
    for (let k = 8; k < mesh.corners.length; k += CORNER) {
      const [r, g, l] = mesh.corners.slice(k, k + 3) as unknown as V3;
      mix(a, b, clamp(0.35 * r + 0.55 * g + 0.1 * l)).forEach((c, j) => (mesh.corners[k + j] = c));
    }
    return { ...part, mesh };
  });
};
const STEM = ['#8fa562', '#7b9150'] as const;
/** What flowers() draws: `green` leaves them out, as before a plant blooms; `size`: how large, against the meadow's; without `rays` the first part, a daisy's petals, has dropped (scripts/prairie/). */
export const mood = { green: false, size: 1, rays: true };
export class Plant {
  readonly parts: Part[] = [];
  readonly wood = new Mesh();
  readonly r: () => number;
  /** where its highest flower is, or its highest leaf */
  top: V3 = [0, 0, 0];
  /** and all of them */
  heads: V3[] = [];
  constructor(seed: number) {
    this.r = chance(seed);
  }
  /** From the ground to `top`, leaning over a little. */
  stem(foot: V3, top: V3, thick: number, col: readonly [string, string] = STEM, bow = 3, taper = 0.35): Line {
    const mid: V3 = [lerp(foot[0], top[0], 0.35) + bow * (this.r() - 0.5), lerp(foot[1], top[1], 0.55), lerp(foot[2], top[2], 0.5)];
    const line: Line = (u) => mix(mix(foot, mid, u), mix(mid, top, u), u);
    const [a, b] = col.map(hex) as [V3, V3];
    this.wood.tube(line, (u) => thick * (1 - taper * u), 30, 10, { pens: 9, col: (u) => mix(b, a, u), deep: (u) => 0.35 * (1 - ease(0, 0.12, u)) });
    return line;
  }
  flowers(kind: Built, at: readonly { p: V3; size: number; turn?: number; nod?: number; light?: number; axis?: V3 }[], change = (parts: readonly Part[]) => parts): void {
    const { parts } = BLOOMS[kind]();
    if (mood.size !== 1) at = at.map((q) => ({ ...q, size: q.size * mood.size }));
    this.top = at.reduce((a, b) => (b.p[1] > a[1] ? b.p : a), this.top);
    this.heads.push(...at.map(({ p }) => p));
    if (mood.green) return;
    const places = at.map(({ p, size, turn = 0, nod = 0, light = 1, axis }) => {
      const y = axis ?? norm([Math.sin(turn) * nod, 1, Math.cos(turn) * nod]);
      return face(p, y, norm(cross(y, [Math.sin(turn), 0, Math.cos(turn)])), size, light);
    });
    this.parts.push(...each([...change(parts.filter((q, k) => !q.foot && (k > 0 || mood.rays)))], places));
  }
  /** `at`: where on which stem, which way round, how large. */
  leaves(look: LeafLook, at: readonly { p: V3; a: number; size?: number; light?: number; flat?: V3 }[]): void {
    const { blade, rib } = leaf(look);
    const places: Placed[] = at.map(({ p, a, size = 1, light = 1, flat }) => {
      if (flat) { // one of a wheel of leaflets, `a` round it
        const x = norm(cross(flat, [0, 0, 1]));
        const y = cross(flat, x);
        return face(p, flat, add(mul(x, Math.cos(a)), mul(y, Math.sin(a))), size * (0.92 + 0.16 * this.r()), light * (0.8 + 0.16 * this.r()));
      }
      const side = norm([Math.cos(a) || 0.01, 0.5 * (this.r() - 0.5), 0.5 * Math.sin(a)]);
      const show = (look.show ?? 1.25) * (0.7 + 0.6 * this.r());
      const up: V3 = [0, 1, show]; // turned a little to the reader, so that its face is seen
      return face(p, norm(sub(up, mul(side, side[1] + show * side[2]))), side, size * (0.92 + 0.16 * this.r()), light * (0.8 + 0.16 * this.r()));
    });
    this.parts.push({ mesh: blade, at: places, leaf: hex(look.dry ? '#c4a675' : VEIN) }, { mesh: rib, at: places });
  }
  /** Leaves along a stem: opposite pairs, or one at a time. */
  along(line: Line, from: number, to: number, many: number, pairs: boolean, size: (h: number) => number, turn = 0): { p: V3; a: number; size: number; light: number }[] {
    return Array.from({ length: many }, (_, k) => {
      const h = lerp(from, to, many > 1 ? k / (many - 1) : 0);
      const a = turn + (pairs ? k * 1.35 : k * GOLDEN) + 0.3 * (this.r() - 0.5);
      const one = { p: line(h), a, size: size(h), light: lerp(0.86, 1.08, h) };
      return pairs ? [one, { ...one, a: a + Math.PI }] : [one];
    }).flat();
  }
  /** Blades of grass at its foot. */
  grass(many: number, long: number, spread: number, col: readonly [string, string] = ['#8aa35c', '#b3c480'], wide = 0.7): void {
    const [a, b] = col.map(hex) as [V3, V3];
    for (let k = 0; k < many; k++) {
      const n = this.wood.corners.length;
      const l = long * (0.6 + 0.7 * this.r());
      const fall = 0.5 + 0.9 * this.r();
      const up = 1.05 + 0.4 * this.r();
      ray(this.wood, this.r() * 6.28, { from: [0, 0], long: l, wide: wide * (0.7 + 0.6 * this.r()), angle: (q) => up - fall * q * q * 1.6, shape: (q) => (1 - q) ** 0.7, cup: 0.4 }, 12, 3, { pens: 4, thin: 0.4, col: (u) => mix(a, b, u), deep: (u) => 0.6 * (1 - ease(0, 0.35, u)) });
      shift(this.wood, n, [spread * (this.r() - 0.5), -1, 6 * (this.r() - 0.5)]);
    }
  }
  whole(): Whole {
    return { parts: [...this.parts, { mesh: this.wood, at: [STILL] }], middle: [0, 50, 0], reach: 66, wide: 84, seat: [0, 50, 0], top: this.top, ball: 0, heads: this.heads };
  }
}
export const oval = (w: number, round = 0.7) => (u: number) => w * hump(0.03 + 0.95 * u) ** round;
export const lance = (w: number) => (u: number) => w * hump(0.04 + 0.94 * u ** 0.72) ** 0.8;

/** Stems that spread from one foot: where each ends. */
const TOPS: readonly (readonly V3[])[] = [
  [[1, 91, 4], [-20, 72, 2], [18, 63, 8]],
  [[-13, 88, 3], [15, 70, 6]],
  [[0, 90, 2], [21, 74, 4], [-18, 60, 8]],
];

/** Places, not flowers: an insect sits where crowns.py finds the top. */
const standing = (parts: Part[]): Whole => ({ ...new Plant(0).whole(), parts });

const MAKE: Record<string, (v: number) => Whole> = {
  milkweed(v) {
    const p = new Plant(100 + v);
    const line = p.stem([0, -2, 0], [2 - 2 * v, 90, 0], 1.5, ['#9fae78', '#8a9a62'], 5);
    p.leaves({ long: 30, half: oval(6.2, 0.8), from: 0.95, to: -0.35, veins: 11, col: ['#88ab68', '#76995a'], stalk: 1.5 }, p.along(line, 0.12, 0.86, 7, true, (h) => lerp(1.12, 0.55, h ** 2), 0.2 + v));
    const tops: { p: V3; size: number; turn?: number }[] = [{ p: add(line(1), [0, 2, 1]), size: 0.25 }];
    const sides: readonly V3[] = [[-10.5, 80, 5], [11, 78, 6], [-9.5, 63, 8], [10, 61, 8]];
    for (const [k, s] of sides.slice(0, v === 1 ? 3 : 4).entries()) {
      p.stem(line(k < 2 ? 0.8 : 0.62), sub(s, [0, 5, 0]), 0.55, undefined, 0);
      tops.push({ p: s, size: 0.24 - 0.02 * (k % 2), turn: k });
    }
    p.flowers('milkweed', tops);
    p.grass(9, 15, 40);
    return p.whole();
  },
  /** milkweed in May, before its flowers: the caterpillars' food */
  milkleaf(v) {
    const p = new Plant(150 + v);
    const leaf = { long: 30, half: oval(6.4, 0.8), from: 0.95, to: -0.3, veins: 11, col: ['#93b56f', '#80a35f'] as [string, string], stalk: 1.5 };
    const line = p.stem([0, -2, 0], [2 - 2 * v, 78, 0], 1.5, ['#a5b47c', '#8f9f66'], 5);
    p.leaves(leaf, p.along(line, 0.1, 0.9, 7, true, (h) => lerp(1.1, 0.6, h ** 2), 0.3 + v));
    p.leaves({ ...leaf, from: 1.45, to: 0.9 }, p.along(line, 0.94, 1, 2, true, () => 0.36, v)); // the youngest, still upright
    p.grass(9, 15, 40);
    return p.whole();
  },
  coneflower(v) {
    const p = new Plant(200 + v);
    const tops = TOPS[v]!;
    p.leaves({ long: 23, half: oval(5, 0.85), from: 0.75, to: -0.4, veins: 7, teeth: 14, stalk: 3 }, tops.flatMap((t, k) => p.along(p.stem([t[0] * 0.18, -2, 0], sub(t, [0, 3, 4]), 0.95), 0.08, 0.74, 5, false, (h) => lerp(1.15, 0.45, h), k * 2.1 + v)));
    p.flowers('coneflower', tops.map((t, k) => ({ p: t, size: 0.33, turn: 0.5 * (k - 1), light: 1 })));
    p.grass(7, 16, 40);
    return p.whole();
  },
  palecone(v) {
    const p = new Plant(300 + v);
    const tops = TOPS[(v + 1) % 3]!.slice(0, v === 2 ? 3 : 2);
    for (const t of tops) p.stem([t[0] * 0.12, -2, 0], sub(t, [0, 3, 4]), 0.8, undefined, 6);
    p.flowers('palecone', tops.map((t, k) => ({ p: t, size: 0.3, turn: 0.6 * (k - 0.5) })));
    p.leaves({ long: 38, half: lance(1.9), from: 1.4, to: 0.75, veins: 3, fold: 0.5, show: 0.1, col: ['#83a05c', '#7a9654'] }, Array.from({ length: 17 }, (_, k) => ({ p: [2.4 * Math.cos(k * 2.4), -1, 2.4 * Math.sin(k * 2.4)] as V3, a: k * GOLDEN, size: 0.8 + 0.5 * p.r() })));
    p.grass(8, 14, 34);
    return p.whole();
  },
  bergamot(v) {
    const p = new Plant(400 + v);
    const tops = TOPS[v]!;
    p.leaves({ long: 15.5, half: lance(3.6), from: 0.6, to: -0.35, veins: 6, teeth: 9, col: ['#8aa878', '#769466'], stalk: 1.6 }, tops.flatMap((t, k) => p.along(p.stem([t[0] * 0.15, -2, 0], sub(t, [0, 2, 3]), 0.8, ['#a3ab7c', '#93906e']), 0.12, 0.88, 7, true, (h) => lerp(1.1, 0.6, h), k)));
    p.flowers('bergamot', tops.map((t, k) => ({ p: t, size: 0.29, turn: 0.7 * (k - 1), nod: 0.1 * (k - 1) })));
    p.grass(8, 15, 40);
    return p.whole();
  },
  susan(v) {
    const p = new Plant(500 + v);
    const tops = [...TOPS[v]!, ...(v === 1 ? [[-24, 58, 9] as V3] : [])];
    p.leaves({ long: 21, half: oval(3.6, 0.8), from: 0.85, to: -0.2, veins: 6, col: ['#86a35c', '#74924e'] }, tops.flatMap((t, k) => p.along(p.stem([t[0] * 0.2, -2, 0], sub(t, [0, 3, 5]), 0.75), 0.04, 0.66, 5, false, (h) => lerp(1.2, 0.5, h), k * 1.7 + v)));
    p.flowers('susan', tops.map((t, k) => ({ p: t, size: 0.36 - 0.02 * k, turn: 0.55 * (k - 1), nod: 0.12 * k })));
    p.grass(9, 15, 44);
    return p.whole();
  },
  compass(v) {
    const p = new Plant(600 + v);
    const line = p.stem([0, -2, 0], [3 - 3 * v, 94, -3], 1.4, undefined, 5);
    const heads: { p: V3; size: number; turn: number }[] = [];
    const many = v === 1 ? 5 : 6;
    for (let k = 0; k < many; k++) {
      const h = lerp(0.52, 0.94, k / (many - 1));
      const side = k === many - 1 ? 0 : k % 2 ? 1 : -1;
      const q = add(line(h), [side * lerp(12, 5, h), 4, 5]);
      p.stem(line(h - 0.05), sub(q, [0, 1.5, 3]), 0.6, undefined, 0);
      heads.push({ p: q, size: 0.265, turn: 0.45 * side });
    }
    p.flowers('compass', heads);
    // each leaf is cut nearly to its rib into long lobes, and stands upright, edge to the noon sun
    const lobed = new Mesh();
    const spine: Line = (u) => [22 * u * (0.55 + 0.45 * u), 47 * u - 8 * u * u, 0];
    lobed.tube(spine, (u) => 0.55 * (1 - 0.75 * u), 20, 6, { pens: 5, col: () => hex('#b4c48a') });
    // and the green that joins them along it
    lobed.sheet((u, w) => add(spine(lerp(0.16, 1, u)), [0.9 * (w * 2 - 1) * 2.1 * hump(0.06 + 0.86 * u) ** 0.6, -0.45 * (w * 2 - 1) * 2.1 * hump(0.06 + 0.86 * u) ** 0.6, 0.1 - 0.5 * (w * 2 - 1) ** 2]), 24, 6, { pens: 10, thin: 0.45, col: () => hex('#76964f') });
    for (let k = 0; k < 13; k++) {
      const u = lerp(0.24, 1, k / 12);
      const n = lobed.corners.length;
      const s = k % 2 ? 1 : -1;
      const l = 14.5 * hump(0.16 + 0.76 * u) ** 0.7;
      lobed.sheet((q, w) => { const e = w * 2 - 1; const a = 1.02 - 0.15 * u + (k === 12 ? 0 : s * (0.9 - 0.25 * q)); const b = 1.25 * hump(0.3 + 0.68 * q) ** 0.7; return [Math.cos(a) * l * q - Math.sin(a) * e * b, Math.sin(a) * l * q + Math.cos(a) * e * b, 0.5 * e * e + 1.6 * q * q]; }, 10, 4, { pens: 6, thin: 0.45, col: (q) => mix(hex('#6f8f4a'), hex('#7f9f58'), q) });
      shift(lobed, n, spine(u));
    }
    const at: Placed[] = Array.from({ length: 5 }, (_, k) => { const a = k * 1.3 + 0.5 * v; return face([1.5 * Math.cos(a), -2, 1.5 * Math.sin(a)], [0, 1, 0], [Math.cos(a), 0, Math.sin(a) * 0.55], 0.85 + 0.3 * p.r(), 0.9 + 0.2 * p.r()); });
    p.parts.push({ mesh: lobed, at });
    p.grass(8, 16, 34);
    return p.whole();
  },
  blazingstar(v) {
    const p = new Plant(700 + v);
    const tops: V3[] = v === 1 ? [[1, 96, 0]] : v === 0 ? [[-8, 95, 0], [13, 78, 4]] : [[7, 96, 0], [-14, 82, 5], [20, 66, 8]];
    const spikes = tops.map((t) => {
      const line = p.stem([t[0] * 0.3, -2, 0], sub(t, [0, 9, 0]), 0.75, undefined, 4);
      p.leaves({ long: 15, half: (u) => 0.72 * (1 - u) ** 0.4, from: 0.75, to: -0.1, veins: 2, fold: 0.4, show: 0.6, col: ['#88a45e', '#7c9852'] }, p.along(line, 0.06, 0.8, 42, false, (h) => lerp(1.35, 0.4, h)));
      const axis = norm(sub(line(1), line(0.9)));
      return { p: add(line(1), mul(axis, 2)), size: 0.22, axis };
    });
    p.flowers('blazingstar', spikes);
    p.grass(8, 15, 34);
    return p.whole();
  },
  goldenrod(v) {
    const p = new Plant(800 + v);
    const tops: V3[] = v === 1 ? [[0, 75, 2]] : v === 0 ? [[-14, 74, 2], [15, 67, 5]] : [[13, 75, 2], [-15, 68, 6]];
    const lines = tops.map((t) => p.stem([t[0] * 0.2, -2, 0], sub(t, [0, 14, 0]), 0.85));
    p.leaves({ long: 14.5, half: lance(1.75), from: 0.6, to: -0.4, veins: 5, teeth: 9, col: ['#83a05a', '#72904c'] }, lines.flatMap((line, k) => p.along(line, 0.08, 1, 22, false, (h) => lerp(1.2, 0.6, h), k)));
    p.flowers('goldenrod', lines.map((line, k) => {
      const axis = norm(sub(line(1), line(0.9)));
      return { p: add(line(1), mul(axis, 13)), size: v === 1 ? 0.5 : 0.41, turn: k * 1.3 + v, axis };
    }));
    p.grass(8, 15, 40);
    return p.whole();
  },
  aster(v) {
    const p = new Plant(900 + v);
    const heads: { p: V3; size: number; turn: number; nod: number }[] = [];
    const stems = v === 1 ? 2 : 3;
    for (let k = 0; k < stems; k++) {
      const x = (k - (stems - 1) / 2) * 17;
      const line = p.stem([x * 0.25, -2, 0], [x, 72 - 5 * Math.abs(k - 1), 1], 0.8, ['#9a9070', '#8a7a62']);
      p.leaves({ long: 12, half: lance(1.6), from: 0.65, to: -0.35, veins: 5, col: ['#84a05e', '#718f50'] }, p.along(line, 0.1, 1, 17, false, (h) => lerp(1.25, 0.6, h), k));
      for (let j = 0; j < 5; j++) {
        const a = j * GOLDEN + k;
        const q: V3 = add(line(1), [(j ? 7.5 : 0) * Math.cos(a), 5 + 8 * p.r() + (j ? 0 : 7), 3 + (j ? 4 : 0) * Math.sin(a)]);
        p.stem(line(0.86 + 0.02 * j), sub(q, [0, 1, 2]), 0.35, ['#9aa06e', '#8a7a62'], 1);
        heads.push({ p: q, size: 0.27 + 0.05 * p.r(), turn: 1.1 * (p.r() - 0.5) + 0.35 * Math.cos(a), nod: 0.5 * (p.r() - 0.5) });
      }
    }
    p.flowers('aster', heads);
    p.grass(8, 15, 40);
    return p.whole();
  },
  alexanders(v) {
    const p = new Plant(1000 + v);
    const tops: V3[] = v === 1 ? [[1, 90, 2], [-20, 70, 6], [20, 66, 8]] : v === 0 ? [[-13, 88, 2], [16, 72, 6]] : [[11, 89, 2], [-17, 71, 6]];
    const at: { p: V3; a: number; size?: number; flat?: V3 }[] = [];
    for (const [k, t] of tops.entries()) {
      const line = p.stem([t[0] * 0.25, -2, 0], sub(t, [0, 7, 5]), 0.8);
      for (let j = 0; j < 4; j++) { // three toothed leaflets on one stalk
        const h = 0.16 + 0.17 * j;
        const a = j * 2.7 + k * 1.3 + v;
        const end = add(line(h), [11 * Math.cos(a), 6, 7 * Math.sin(a)]);
        p.stem(line(h), end, 0.38, undefined, 0);
        const s = Math.cos(a) < 0 ? 0 : Math.PI;
        for (const d of [-1.05, 0, 1.05]) at.push({ p: end, a: s + d, flat: norm([0.35 * Math.cos(a), 0.75, 0.75]), size: (d ? 0.85 : 1) * lerp(1.1, 0.7, h) });
      }
    }
    p.leaves({ long: 13.5, half: oval(3.7, 0.8), from: 0.3, to: -0.5, veins: 6, teeth: 11, col: ['#86a65c', '#74964c'] }, at);
    p.flowers('alexanders', tops.map((t, k) => ({ p: t, size: 0.33, turn: 0.5 * (k - 0.5) })));
    p.grass(8, 15, 40);
    return p.whole();
  },
  lupine(v) {
    const p = new Plant(1100 + v);
    const tops: V3[] = v === 1 ? [[-9, 95, 0], [14, 78, 5]] : v === 0 ? [[0, 96, 0]] : [[8, 95, 0], [-13, 74, 5]];
    p.flowers('lupine', tops.map((t, k) => {
      p.stem([t[0] * 0.3, -2, 0], sub(t, [0, 40, 0]), 1);
      p.stem(sub(t, [0, 41, 0]), sub(t, [0, 34, 0]), 0.66, undefined, 0);
      return { p: sub(t, [0, 19, 0]), size: 0.285, turn: k };
    }));
    const at: { p: V3; a: number; size: number; flat: V3 }[] = [];
    for (let k = 0; k < 7; k++) { // a wheel of leaflets on a long stalk
      const a = k * 2.05 + v;
      const c: V3 = [23 * Math.cos(a), 11 + 17 * ((k * 0.618) % 1), 11 * Math.sin(a) + 3];
      p.stem([0, 0, 0], c, 0.42, undefined, 5);
      for (let j = 0; j < 9; j++) at.push({ p: c, a: (j * 6.283) / 9 + k, flat: norm([0.5 * Math.cos(a), 0.8, 0.75]), size: 0.85 + 0.2 * p.r() });
    }
    p.leaves({ long: 11, half: (u) => 1.9 * hump(0.05 + 0.86 * u ** 1.25) ** 0.7, from: 0.4, to: -0.05, veins: 5, fold: 0.35, col: ['#86a968', '#769a5a'] }, at);
    p.grass(8, 15, 40);
    return p.whole();
  },
  phlox(v) {
    const p = new Plant(1200 + v);
    const tops = TOPS[v]!.map((t) => sub(t, [0, 3, 0]));
    p.leaves({ long: 13, half: lance(1.9), from: 0.55, to: -0.35, veins: 5, col: ['#86a35e', '#769450'] }, tops.flatMap((t, k) => p.along(p.stem([t[0] * 0.22, -2, 0], sub(t, [0, 7, 5]), 0.65), 0.1, 0.92, 8, true, (h) => lerp(1.1, 0.75, h), k)));
    p.flowers('phlox', tops.map((t, k) => ({ p: t, size: 0.29, turn: 0.45 * (k - 1) })));
    p.grass(8, 14, 40);
    return p.whole();
  },
  shootingstar(v) {
    const p = new Plant(1300 + v);
    const tops: V3[] = v === 1 ? [[-8, 84, 0], [12, 70, 4]] : v === 0 ? [[-3, 84, 0], [14, 63, 6]] : [[9, 84, 0], [-11, 72, 4], [-1, 58, 9]];
    for (const t of tops) p.stem([t[0] * 0.15, -2, 0], t, 0.72, ['#a08a68', '#9a7466'], 3);
    p.flowers('shootingstar', tops.map((t, k) => ({ p: t, size: 0.4, turn: k * 1.4 })));
    p.leaves({ long: 34, half: (u) => 5.2 * hump(0.05 + 0.9 * u ** 1.35) ** 0.7, from: 1.05, to: 0.45, veins: 8, show: 0.7, col: ['#8aa963', '#789a52'] }, Array.from({ length: 10 }, (_, k) => ({ p: [Math.cos(k * 2.4), -2, Math.sin(k * 2.4)] as V3, a: k * GOLDEN + 0.4, size: 0.8 + 0.3 * p.r() })));
    p.grass(6, 13, 34);
    return p.whole();
  },
  spiderwort(v) {
    const p = new Plant(1400 + v);
    const tops: V3[] = v === 1 ? [[2, 88, 2], [-19, 70, 6], [20, 64, 8]] : v === 0 ? [[-13, 87, 2], [15, 72, 6]] : [[12, 88, 2], [-16, 74, 6]];
    p.leaves({ long: 34, half: (u) => 1.5 * (1 - u) ** 0.55, from: 0.95, to: -0.75, veins: 3, fold: 0.6, show: 0.4, col: ['#83a45e', '#76974f'] }, tops.flatMap((t, k) => p.along(p.stem([t[0] * 0.2, -2, 0], sub(t, [0, 5, 5]), 0.95), 0.06, 0.8, 6, false, (h) => lerp(1.1, 0.72, h), k * 1.4 + v)));
    p.flowers('spiderwort', tops.map((t, k) => ({ p: t, size: 0.36, turn: 0.5 * (k - 0.5) })));
    p.grass(8, 15, 40);
    return p.whole();
  },
  violet(v) {
    const p = new Plant(1500 + v);
    const tops: V3[] = [[[0, 78, 4], [-22, 66, 6], [23, 62, 6]], [[-10, 79, 3], [14, 70, 6], [-27, 56, 8], [29, 52, 8]], [[8, 78, 3], [-16, 69, 5], [27, 60, 7]]][v] as unknown as V3[];
    for (const t of tops) p.stem([t[0] * 0.1, -2, 0], sub(t, [0, 1, 3.5]), 0.62, ['#a39a90', '#93a266'], 6);
    p.flowers('violet', tops.map((t, k) => ({ p: t, size: 0.62, turn: 0.4 * (k - 1), nod: 0.15 })));
    const heart = BLOOMS.violet().parts.find((q) => q.leaf)!;
    const at: Placed[] = Array.from({ length: 11 }, (_, k) => {
      const a = k * GOLDEN + v;
      const c: V3 = [(9 + 19 * ((k * 0.37) % 1)) * Math.cos(a), 12 + 30 * ((k * 0.618) % 1), 8 * Math.sin(a)];
      p.stem([0, -1, 0], c, 0.5, undefined, 4);
      const y = norm([0.25 * Math.cos(a), 0.62, 0.75]);
      const out: V3 = [Math.cos(a), -0.15, 0.3];
      return face(c, y, norm(sub(out, mul(y, out[0] * y[0] + out[1] * y[1] + out[2] * y[2]))), 0.34 + 0.1 * p.r(), 0.76 + 0.2 * p.r());
    });
    p.parts.push({ mesh: heart.mesh, at, leaf: hex('#c6d79c') });
    p.grass(6, 13, 44);
    return p.whole();
  },
  pods(v) {
    const p = new Plant(1600 + v);
    const dry = ['#b3a07c', '#94815e'] as const;
    const line = p.stem([0, -2, 0], [3 - 3 * v, 64, 0], 1.25, dry, 4, 0.45);
    const at: { p: V3; size: number; turn: number }[] = [];
    for (const [k, h] of (v === 1 ? [1, 0.7, 0.42] : [1, 0.62]).entries()) {
      const s = (k + v) % 2 ? 1 : -1;
      const c = add(line(h), [s * 9, 16, 4]);
      p.stem(line(h - 0.01), sub(c, [0, 12.5, 0]), 0.7, dry, 0, 0);
      at.push({ p: c, size: 0.31, turn: s * 0.5 });
    }
    p.flowers('pods', at);
    p.leaves({ long: 22, half: oval(3.4), from: 0.2, to: -1.7, veins: 7, fold: 0.7, dry: true, col: ['#c0a274', '#a5875a'] }, p.along(line, 0.2, 0.52, 3, false, () => 0.9, 0.4 + v));
    p.grass(12, 17, 40, ['#b89c68', '#d6c190']);
    return p.whole();
  },
  stalks(v) { // last year's goldenrod, gone to down
    const p = new Plant(1800 + v);
    const dry = ['#a98f68', '#86704e'] as const;
    const tops: V3[] = v === 1 ? [[2, 78, 2], [-17, 60, 6]] : v === 0 ? [[-13, 70, 5], [13, 78, 2]] : [[0, 78, 2], [19, 62, 6]];
    const lines = tops.map((t) => p.stem([t[0] * 0.25, -2, 0], sub(t, [0, 14, 0]), 0.85, dry));
    p.leaves({ long: 12, half: lance(1.3), from: 0.1, to: -2.1, veins: 4, fold: 0.8, dry: true, col: ['#c2a070', '#a27c4c'] }, lines.flatMap((line, k) => p.along(line, 0.16, 0.95, 8, false, (h) => lerp(1.15, 0.7, h), k + v)));
    p.flowers('goldenrod', lines.map((line, k) => {
      const axis = norm(sub(line(1), line(0.9)));
      return { p: add(line(1), mul(axis, 13)), size: 0.41, turn: k * 1.3 + v, axis };
    }), dried('#5c4222', '#f6e3b4'));
    p.grass(10, 16, 40, ['#b0915f', '#d2ba88']);
    return p.whole();
  },
  seedhead(v) { // last year's coneflowers, their petals gone
    const p = new Plant(1900 + v);
    const dry = ['#94775a', '#76604a'] as const;
    const tops = TOPS[v]!;
    p.leaves({ long: 15, half: oval(2.4), from: 0, to: -2, veins: 5, fold: 0.8, dry: true, col: ['#bb935f', '#966f45'] }, tops.flatMap((t, k) => p.along(p.stem([t[0] * 0.18, -2, 0], sub(t, [0, 3, 3]), 0.95, dry), 0.15, 0.6, 3, false, () => 1, k * 2.1 + v)));
    p.flowers('coneflower', tops.map((t, k) => ({ p: t, size: 0.36, turn: 0.5 * (k - 1) })), (parts) => dried('#1e1511', '#b08e68')(parts.slice(1)));
    p.grass(9, 15, 40, ['#b0915f', '#d2ba88']);
    return p.whole();
  },
  snowcap(v) { // the same, with snow on them
    const p = MAKE.seedhead!(v);
    return { ...p, parts: [...p.parts, { mesh: cap, at: TOPS[v]!.map((t, k) => put(add(t, [0, 2.4, 0]), [0, 1, 0], k * 2.1 + v, 1)) }] };
  },
  cherry(v) {
    const p = new Plant(1700 + v);
    const bark = ['#8a6f5a', '#7a6250'] as const;
    const line = p.stem([0, -2, 0], [2 - 2 * v, 86, 0], 1.3, bark, 7, 0.8);
    const at = [...p.along(line, 0.45, 0.96, 6, false, () => 0.95, v), { p: line(1), a: 0.5 + v * 1.9, size: 0.9, light: 1.08, flat: norm([0.25 * (v - 1), 0.35, 1]) }];
    at[at.length - 1]!.a = v === 1 ? -1.9 : v ? -1.3 : -1.6;
    for (let k = 0; k < 5; k++) {
      const s = (k + v) % 2 ? 1 : -1;
      const twig = p.stem(line(0.24 + 0.13 * k), [s * (23 - 2.2 * k), 48 + 9 * k, 7 * (k % 3) - 6], 0.62, bark, 4);
      at.push(...p.along(twig, 0.3, 1, 5, false, () => 1, k * 1.9));
    }
    p.leaves({ long: 17, half: (u) => 4 * hump(0.02 + 0.96 * u ** 0.86) ** 0.85, from: 0.35, to: -0.55, veins: 9, teeth: 15, col: ['#7ca45c', '#6a934e'], stalk: 2 }, at);
    p.grass(9, 15, 40);
    return p.whole();
  },
  ...Object.fromEntries((['snag', 'birch', 'hackberry', 'pine', 'boxelder', 'locust'] as const satisfies readonly TreeKind[]).map((k) => [k, (v: number) => standing(trunk(k, v))])),
  log: (v) => standing(log(v)),
  earth: (v) => standing(earth(v)),
  ...Object.fromEntries(GRASSY.map((k) => [k, (v: number) => ({ ...standing(grass(k, v)), ...(k === 'twigs' ? { top: SHOOTS[v]![1]! } : {}) })])),
};
export const KINDS = Object.keys(MAKE);
export const whole = (kind: string, variant: number): Whole => MAKE[kind]!(variant);
