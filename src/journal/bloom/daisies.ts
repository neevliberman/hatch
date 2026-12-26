// The daisy family, heads of many florets with a ring of petals. Built after the photos that their flat pictures were drawn from.
import { ease, lerp } from '../rules/maths.ts';
import { blend, chance, each, egg, eye, hump, place, ray, shift, stalk } from './grow.ts';
import { about, add, type Bloom, hex, Mesh, mix, mul, norm, type Part, put, type Skin, STILL, TAU, type V3 } from './mesh.ts';

/** One floret of the eye: a tube with five small points turned out, and what stands in it. */
function floret(high: number, wide: number, cup: readonly [V3, V3], point: V3, middle: V3 | null, open = 1): Mesh {
  const m = new Mesh();
  m.tube((u) => [0, u * high, 0], (u) => wide * (0.45 + 0.55 * u * u), 3, 7, { pens: 7, col: (u) => mix(cup[0], cup[1], u), deep: (u) => 0.7 * (1 - u) });
  for (let k = 0; k < 5; k++) m.sheet((u, v) => about((k * TAU) / 5, [wide * (0.9 + 0.95 * u * open), high + wide * (0.75 * u - 0.55 * u * u * open), (v * 2 - 1) * wide * 0.52 * (1 - u * 0.92)]), 3, 1, { pens: 3, col: () => point });
  if (middle) m.tube((u) => [0, high * (0.9 + 0.55 * u), 0], (u) => wide * 0.36 * (1 - 0.5 * u * u), 3, 5, { pens: 4, col: () => middle });
  return m;
}
const under = (wide: number, high: number, col: V3, deep: number): Mesh =>
  new Mesh().sheet((u, v) => egg(wide, high, u * 1.62, -v * TAU)[0], 12, 30, { pens: 60, col: () => col, deep: () => deep });
/** The green scales behind the petals. */
function scales(m: Mesh, many: number, r: readonly [number, number], long: number, wide: number, green: V3, tip: V3, angle: readonly [number, number], seed: number): void {
  const c = chance(seed);
  for (let k = 0; k < many; k++) ray(m, (k * TAU) / many + 0.2 * c(), { from: r, long: long * (0.85 + 0.3 * c()), wide, angle: (q) => lerp(angle[0], angle[1], q) + 0.1 * c() * q, shape: (q) => hump(0.3 + 0.68 * q) ** 0.8, cup: 0.25 }, 7, 4, { pens: 9, thin: 0.3, col: (u) => mix(green, tip, u) });
}
const GREEN: Skin = { pens: 30, col: (u) => mix(hex('#b3bf84'), hex('#93a566'), u), deep: (u) => 0.6 * (1 - ease(0, 0.08, u)) };

/** Black-eyed Susan: about thirteen gold rays with two furrows, and a dark dome that opens from the rim up. Rough hairs on the stem. */
export function susan(): Bloom {
  const c = chance(5);
  const [rays, wood] = [new Mesh(), new Mesh()];
  const [deep, gold, light] = ['#e79a12', '#fcc21c', '#ffdb55'].map(hex) as [V3, V3, V3];
  for (let k = 0; k < 13; k++) {
    const [lift, fall] = [0.12 + 0.16 * c(), 0.3 + 0.35 * c()];
    ray(rays, (k * TAU) / 13 + 0.16 * (c() - 0.5), { from: [6.4, k % 2 ? 0.2 : 0.9], long: 25 + 3.4 * c(), wide: 6 + 0.9 * c(), angle: (q) => lift - fall * q * q - 0.1 * q, shape: (q) => hump(0.13 + 0.72 * q ** 0.9) ** 0.62, round: 0.16, cup: -0.16 + 0.3 * c(), furrow: 0.055, teeth: 0.028, twist: 0.5 * (c() - 0.5), sway: 3 * (c() - 0.5) }, 18, 12,
      { pens: 30, thin: 0.55, col: (u) => blend([[0, deep], [0.3, mix(deep, gold, 0.75)], [0.55, gold], [1, light]], u), deep: (u) => 0.45 * (1 - ease(0, 0.2, u)) });
  }
  scales(wood, 16, [4, -1.5], 12, 2, hex('#8b9f58'), hex('#a7b878'), [-0.1, -0.5], 9);
  const [black, brown, red, pollen] = ['#33201d', '#5a3229', '#8a4a32', '#f0b52c'].map(hex) as [V3, V3, V3, V3];
  const open = 0.8;
  const [shut = [], ripe = []] = eye(330, 8.6, 8.4, 1.5, (s, _, r) => ({ of: Math.abs(s - open) < 0.07 && r() < 0.8 ? 1 : 0, size: 0.86 + 0.25 * r(), light: s > open ? 0.9 + 0.3 * r() : 1.05 + 0.4 * r(), deep: 0.1 }), 4);
  const bud = new Mesh().tube((u) => [0, u * 1.9, 0], (u) => 0.52 * (1 - u ** 3) ** 0.5 + 0.02, 6, 7, { pens: 7, col: (u) => mix(black, mix(brown, red, 0.5), u), deep: (u) => 0.6 * (1 - u) });
  const by = put([0, 0, 0], [0.05, 0.42, 0.9], 0.3, 1);
  const back: V3 = place(by, [0, -2, 0]);
  const away = norm(mul([0.05, 0.42, 0.9], -1));
  stalk(wood, [0, -2, 0], [0, -1, 0], 3, [2, 1.6], GREEN);
  const stem = new Mesh();
  stalk(stem, back, away, 190, [1.7, 1.9], GREEN);
  return {
    parts: [...each([{ mesh: rays, at: [STILL] }, { mesh: wood, at: [STILL] }, { mesh: under(8.2, 8, black, 0.5), at: [STILL] }, { mesh: bud, at: shut }, { mesh: floret(2.2, 0.4, [black, red], red, pollen), at: ripe }], [by]), { mesh: stem, at: [STILL], foot: true }],
    middle: [0, 0, 0], reach: 40, wide: 66, seat: place(by, [0, 9.6, 0]), ball: 0.15,
  };
}

/** New England aster: two heads of some fifty narrow violet rays round a yellow eye, and a bud. */
export function aster(): Bloom {
  const [violet, pale, dark] = ['#8a5cb8', '#b78fdc', '#6b4396'].map(hex) as [V3, V3, V3];
  const head = (seed: number): Part[] => {
    const c = chance(seed);
    const [rays, back] = [new Mesh(), new Mesh()];
    for (let k = 0; k < 64; k++) {
      const [lift, fall] = [0.05 + 0.34 * c(), 0.1 + 0.5 * c()];
      const shade = c() * 0.35;
      ray(rays, (k * TAU) / 64 + 0.07 * (c() - 0.5), { from: [4.3, (k % 3) * 0.28], long: 13 + 2.8 * c(), wide: 0.78 + 0.18 * c(), angle: (q) => lift - fall * q, shape: (q) => hump(0.14 + 0.72 * q) ** 0.5, round: 0.08, cup: 0.4 * (c() - 0.3), twist: 1.1 * (c() - 0.5), sway: 2.4 * (c() - 0.5) }, 9, 4,
        { pens: 6, thin: 0.55, col: (u) => mix(mix(violet, pale, 0.25 + 0.6 * u), dark, shade), deep: (u) => 0.45 * (1 - ease(0, 0.25, u)) });
    }
    scales(back, 26, [3, -1], 6, 0.6, hex('#7d8f52'), hex('#8d6a80'), [0.1, -0.9], 9);
    const [sun, gold, old, rust] = ['#ffd84a', '#f3b723', '#c98a1c', '#b8683a'].map(hex) as [V3, V3, V3, V3];
    const [shut = [], open = [], past = []] = eye(120, 5.2, 2.7, 1.45, (s, _, r) => ({ of: s < 0.4 ? 0 : s < 0.82 || r() < 0.4 ? 1 : 2, size: 0.85 + 0.3 * r() }), seed);
    const bud = new Mesh().tube((u) => [0, u * 1.9, 0], (u) => 0.42 * (1 - u ** 4) ** 0.5 + 0.02, 5, 6, { pens: 6, col: (u) => mix(old, mix(sun, hex('#c8c04c'), 0.35), u), deep: (u) => 0.5 * (1 - u) });
    return [{ mesh: rays, at: [STILL] }, { mesh: back, at: [STILL] }, { mesh: under(5, 2.5, old, 0.6), at: [STILL] }, { mesh: bud, at: shut }, { mesh: floret(2.3, 0.42, [old, gold], sun, sun), at: open }, { mesh: floret(2.1, 0.4, [rust, old], rust, gold), at: past }];
  };
  const one = put([0, 0, 0], [-0.12, 0.38, 0.9], 0.4, 1);
  const two = put([31, 19, -10], [0.42, 0.45, 0.78], 1.9, 0.96);
  const stem = new Mesh();
  const fork: V3 = [9, -52, -16];
  const wood: Skin = { pens: 18, col: (u) => mix(hex('#a9b070'), hex('#9a7a78'), u), deep: () => 0.12 };
  const branch = (from: V3, bow: V3, at: number) => {
    const joint = add(fork, [0.2, -at, 0]);
    stem.tube((u) => mix(mix(from, bow, u), mix(bow, joint, u), u), (u) => 0.7 + 0.25 * u, 18, 9, wood);
  };
  branch(place(one, [0, -1.5, 0]), [2, -16, -18], 0);
  branch(place(two, [0, -1.5, 0]), [26, -12, -24], 7);
  const top: V3 = [-17, 21, -12];
  branch(top, [-12, -14, -20], 15);
  stem.tube((u) => add(fork, [1.5 * u, -170 * u, 0]), (u) => 1.2 + 0.5 * u, 14, 10, { ...wood, col: () => hex('#9c8272') });
  const leaf = (at: V3, a: number, long: number) => {
    const n = stem.corners.length;
    ray(stem, a, { from: [0, 0], long, wide: 2.4, angle: (q) => 0.7 - 1.3 * q, shape: (q) => hump(0.12 + 0.85 * q) ** 0.8, cup: 0.3 }, 10, 6, { pens: 12, thin: 0.4, col: (_, v) => mix(hex('#8ba05c'), hex('#b9c88a'), Math.abs(v - 0.5) < 0.09 ? 0.9 : 0.1) });
    shift(stem, n, at);
  };
  leaf(fork, 0.5, 24);
  for (const [at, a, long] of [[[5, -30, -18], 2.7, 17], [[22, -16, -19], 0.1, 15], [[-12, -8, -18], 3.4, 13], [[10, -74, -16], 3.3, 27]] as [V3, number, number][]) leaf(at, a, long);
  const bud = new Mesh();
  const c = chance(31);
  for (let k = 0; k < 30; k++) ray(bud, k * 2.4, { from: [0.6, 1], long: 9 + 1.6 * c(), wide: 0.8, angle: (q) => lerp(0.95, 1.95, q), shape: (q) => hump(0.2 + 0.72 * q) ** 0.6, cup: 0.3 }, 7, 3, { pens: 5, thin: 0.4, col: (u) => mix(violet, dark, 0.4 * u) });
  scales(bud, 18, [0.8, 0], 6, 0.9, hex('#84965a'), hex('#8d6a80'), [0.4, 1.4], 6);
  const [h1, h2] = [head(11), head(23)];
  return { parts: [...each(h1, [one]), ...each(h2, [two]).map((p) => ({ ...p, foot: true })), { mesh: bud, foot: true, at: [put(top, [-0.3, 0.9, 0.3], 0, 1)] }, { mesh: stem, at: [STILL], foot: true }], middle: [10, 4, -4], reach: 46, wide: 66, seat: place(one, [0, 5, 0]), ball: 0 };
}

/** Compass plant: some two dozen narrow yellow rays in two rows, a rough yellow eye, broad green scales behind. */
export function compass(): Bloom {
  const c = chance(12);
  const [rays, wood] = [new Mesh(), new Mesh()];
  const [deep, sun, light] = ['#dca61a', '#f7d02c', '#ffe773'].map(hex) as [V3, V3, V3];
  for (let k = 0; k < 25; k++) {
    const [lift, fall] = [(k % 2 ? 0.28 : 0.06) + 0.1 * c(), 0.15 + 0.35 * c()];
    ray(rays, (k * TAU) / 25 + 0.12 * (c() - 0.5), { from: [7.4, k % 2 ? 1.2 : 0], long: 26 + 5 * c(), wide: 3.5 + 0.7 * c(), angle: (q) => lift - fall * q, shape: (q) => hump(0.17 + 0.68 * q) ** 0.55, round: 0.1, cup: 0.12, furrow: 0.07, teeth: 0.03, twist: 0.7 * (c() - 0.5), sway: 4 * (c() - 0.5) }, 16, 10,
      { pens: 20, thin: 0.55, col: (u) => blend([[0, deep], [0.35, sun], [1, light]], u), deep: (u) => 0.45 * (1 - ease(0, 0.2, u)) });
  }
  scales(wood, 9, [5, -2.4], 15, 4.6, hex('#8fa25c'), hex('#aebd80'), [0.25, -0.35], 2);
  scales(wood, 9, [4, -3.4], 13, 5, hex('#8fa25c'), hex('#aebd80'), [0.05, -0.8], 5);
  const [gold, brown] = ['#eab526', '#8d5a26'].map(hex) as [V3, V3];
  const [open = [], shut = []] = eye(95, 8.4, 3.6, 1.45, (s, _, r) => ({ of: s > 0.45 && r() < 0.75 ? 0 : 1, size: 0.85 + 0.35 * r(), lean: 0.3 }), 6);
  const bud = new Mesh().tube((u) => [0, u * 3.4, 0], (u) => 0.75 * (1 - u ** 3) ** 0.5 + 0.02, 6, 8, { pens: 9, col: (u) => mix(hex('#a8a840'), hex('#e6d04a'), u), deep: (u) => 0.6 * (1 - u) });
  const by = put([0, 0, 0], [-0.08, 0.36, 0.93], 0, 1);
  const stem = new Mesh();
  const [back, away] = [place(by, [0, -3, 0]), norm([0.08, -0.36, -0.93])];
  stalk(stem, back, away, 190, [2.6, 3], GREEN);
  return {
    parts: [...each([{ mesh: rays, at: [STILL] }, { mesh: wood, at: [STILL] }, { mesh: under(8, 3.4, hex('#a8862c'), 0.6), at: [STILL] }, { mesh: floret(4.6, 0.75, [gold, sun], light, brown), at: open }, { mesh: bud, at: shut }], [by]), { mesh: stem, at: [STILL], foot: true }],
    middle: [0, 0, 0], reach: 45, wide: 76, seat: place(by, [0, 7.4, 0]), ball: 0.1,
  };
}

/** A coneflower: stiff orange-tipped scales in spirals on a high cone, the petals hanging from its foot. */
function cone({ rays: many, long, half, hang, pinks, axis, wide, tips }: { rays: number; long: number; half: number; hang: readonly [number, number]; pinks: readonly [V3, V3, V3]; axis: V3; wide: number; tips: readonly [V3, V3, V3] }): Bloom {
  const c = chance(many);
  const [rays, wood] = [new Mesh(), new Mesh()];
  for (let k = 0; k < many; k++) {
    const [a, b] = [hang[0] + 0.2 * (c() - 0.5), hang[1] + 0.24 * (c() - 0.5)];
    const shade = c() * 0.3;
    ray(rays, (k * TAU) / many + 0.14 * (c() - 0.5), { from: [11.5, k % 2 ? -2 : -0.4], long: long * (0.92 + 0.16 * c()), wide: half * (0.9 + 0.2 * c()), angle: (q) => lerp(a, b, ease(0, 0.75, q)), shape: (q) => hump(0.17 + 0.62 * q) ** 0.5, round: half / long / 1.6, cup: -0.22, furrow: 0.075, teeth: 0.035, twist: 0.4 * (c() - 0.5), sway: 5 * (c() - 0.5) }, 20, 12,
      { pens: Math.round(half * 5), thin: 0.55, col: (u) => mix(blend([[0, pinks[0]], [0.4, pinks[1]], [1, pinks[2]]], u), pinks[0], shade), deep: (u) => 0.5 * (1 - ease(0, 0.18, u)) });
  }
  scales(wood, 22, [6, -3], 9, 1.4, hex('#8a9c58'), hex('#a9b87c'), [-0.2, -1], 2);
  const [root, red, tip] = tips;
  const spike = new Mesh().tube((u) => [0, u * 7.4, 0], (u) => 0.78 * (1 - u) ** 0.75 + 0.05, 7, 7, { pens: 7, col: (u) => blend([[0, root], [0.35, red], [0.72, mix(red, tip, 0.6)], [1, tip]], u), deep: (u) => 0.85 * (1 - ease(0.05, 0.6, u)) });
  const [spikes = [], florets = []] = eye(340, 12.2, 13, 1.62, (s, k, r) => ({ of: s > 0.55 && s < 0.85 && k % 4 === 0 ? 1 : 0, size: (0.72 + 0.36 * ease(0, 0.5, s)) * (0.92 + 0.16 * r()), lean: 0.12 }), 6);
  const by = put([0, 0, 0], axis, 0.2, 1);
  const stem = new Mesh();
  const [back, away] = [place(by, [0, -3, 0]), norm(mul(axis, -1))];
  stalk(stem, back, away, 210, [2.6, 2.3], GREEN);
  return {
    parts: [...each([{ mesh: rays, at: [STILL] }, { mesh: wood, at: [STILL] }, { mesh: under(12, 12.8, root, 0.8), at: [STILL] }, { mesh: spike, at: spikes }, { mesh: floret(5, 0.6, [hex('#8c5a5a'), hex('#b98a78')], hex('#c79c86'), hex('#f0d27a')), at: florets }], [by]), { mesh: stem, at: [STILL], foot: true }],
    middle: [0, -8, 0], reach: 62, wide, seat: place(by, mul(norm([0.05, 0.78, 0.5]), 19)), ball: 0.12,
  };
}
export const coneflower = (): Bloom => cone({ rays: 14, long: 42, half: 6.7, hang: [-0.35, -1.05], pinks: [hex('#b8488c'), hex('#dc74ae'), hex('#eea0ca')], axis: [0.06, 0.78, 0.62], wide: 90, tips: [hex('#5c2f36'), hex('#c4482a'), hex('#f7a13c')] });
/** Pale purple coneflower: thinner, paler petals that hang straight down. */
export const palecone = (): Bloom => cone({ rays: 14, long: 58, half: 2.9, hang: [-0.7, -1.5], pinks: [hex('#c88aae'), hex('#e6b3cd'), hex('#f3d0df')], axis: [0.06, 0.82, 0.57], wide: 92, tips: [hex('#4e2c34'), hex('#a24834'), hex('#dd8a45')] });

/** Prairie blazing star: heads close along a spike, the top ones open first, each a handful of florets with long curled threads. */
export function blazingstar(): Bloom {
  const r = chance(17);
  const [pink, light, deep] = ['#b45cc0', '#dd9de0', '#7e3f86'].map(hex) as [V3, V3, V3];
  const open = new Mesh();
  for (let k = 0; k < 6; k++) {
    const a = (k * TAU) / 5 + 0.4;
    const lean = k === 5 ? 0 : 0.55;
    const top = (y: number): V3 => about(a, [Math.sin(lean) * y + (k === 5 ? 0 : 0.8), Math.cos(lean) * y + 3, 0]);
    open.tube((u) => top(u * 6), (u) => 0.4 + 0.45 * u, 4, 6, { pens: 7, col: (u) => mix(deep, pink, u), deep: (u) => 0.4 * (1 - u) });
    for (let j = 0; j < 5; j++) {
      const b = (j * TAU) / 5 + k;
      open.sheet((u, v) => add(top(6), about(b, [0.75 + 2.2 * u, 0.9 * Math.sin(u * 2.2), (v * 2 - 1) * 0.55 * (1 - u * 0.9)])), 4, 2, { pens: 3, thin: 0.5, col: (u) => mix(pink, light, u) });
    }
    for (const s of [-1, 1]) {
      const [w, b] = [3.5 + 3 * r(), r() * TAU];
      open.tube((u) => add(top(6 + 7 * u - 1.5 * u * u), about(b, [s * w * u * u, 0, 1.6 * Math.sin(u * 4) * u])), (u) => 0.17 * (1 - 0.35 * u), 7, 4, { pens: 2, col: (u) => mix(light, hex('#f0c6ee'), u) });
    }
  }
  const [scale, rim] = ['#8d5a74', '#b7748f'].map(hex) as [V3, V3];
  const cup = (m: Mesh, long: number) => { for (let k = 0; k < 13; k++) ray(m, k * 2.4, { from: [0.4, 0], long: long * (0.6 + (0.4 * k) / 13), wide: 1.1, angle: (q) => lerp(0.75, 1.5, q) + (q > 0.8 ? -0.9 : 0), shape: (q) => hump(0.25 + 0.7 * q) ** 0.7, cup: 0.4 }, 6, 3, { pens: 5, col: (u) => mix(mix(hex('#8b9a5e'), scale, 0.5 + 0.5 * u), rim, ease(0.7, 1, u)), deep: (u) => 0.5 * (1 - u) }); };
  cup(open, 6);
  const shut = new Mesh();
  cup(shut, 8);
  shut.tube((u) => [0, 3 + 6 * u, 0], (u) => 1.5 * hump(0.25 + 0.72 * u), 5, 8, { pens: 10, col: (u) => mix(scale, pink, u) });
  const [blown, buds]: [Placed2, Placed2] = [[], []];
  const line = (u: number): V3 => [3 * Math.sin(u * 2.2), lerp(-170, 46, u), 0];
  const many = 196;
  for (let k = 0; k < many; k++) {
    const h = lerp(0.24, 1, (k + 0.5) / many);
    const a = k * 2.39996;
    const y = (h - 0.24) / 0.76;
    const d: V3 = norm([Math.cos(a), 0.35 + 1.4 * ease(0.9, 1, y), Math.sin(a)]);
    const p = add(line(h), mul([Math.cos(a), 0, Math.sin(a)], 1.3));
    const isOpen = y > 0.52 + 0.08 * (r() - 0.5);
    (isOpen ? blown : buds).push(put(p, d, r() * TAU, (isOpen ? 0.86 : 0.62 + 0.25 * y) * (1 - 0.3 * ease(0.92, 1, y)) * (0.92 + 0.16 * r()), 0.94 + 0.12 * r()));
  }
  const stem = new Mesh().tube((u) => line(lerp(0.99, -0.3, u)), () => 1.8, 40, 10, { ...GREEN, pens: 22 });
  const leaf = new Mesh();
  for (let k = 0; k < 26; k++) {
    const y = -118 - k * 3.4;
    const n = leaf.corners.length;
    ray(leaf, k * 2.4, { from: [1.6, 0], long: 34 + k, wide: 1.3, angle: (q) => 0.95 - 1.5 * q, shape: (q) => hump(0.35 + 0.63 * q) ** 0.6, cup: 0.35 }, 10, 3, { pens: 7, thin: 0.4, col: (_, v) => mix(hex('#8ea05c'), hex('#c0cc92'), Math.abs(v - 0.5) < 0.2 ? 0.7 : 0) });
    shift(leaf, n, [0, y, 0]);
  }
  return { parts: [{ mesh: open, at: blown }, { mesh: shut, at: buds }, { mesh: stem, at: [STILL], foot: true }, { mesh: leaf, at: [STILL], foot: true }], middle: [0, -20, 0], reach: 78, wide: 46, seat: [line(0.9)[0], 21, 14], ball: 0 };
}
type Placed2 = (readonly number[])[];
