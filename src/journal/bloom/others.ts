// The rest of the prairie's flowers that insects sit on. Built after the photos that their flat pictures were drawn from.
import { ease, lerp } from '../rules/maths.ts';
import { bent, blend, chance, each, egg, face, GOLDEN, hump, place, ray, shift, stalk } from './grow.ts';
import { about, add, type Bloom, cross, hex, Mesh, mix, mul, norm, type Placed, put, type Skin, STILL, sub, TAU, type V3 } from './mesh.ts';

const GREEN: Skin = { pens: 26, col: (u) => mix(hex('#b3bf84'), hex('#93a566'), u), deep: (u) => 0.55 * (1 - ease(0, 0.08, u)) };
/** Wild bergamot: a round head of narrow lavender flowers, each with a slim hood, two long stamens and a broad lip rolled back;
 *  the middle ones have fallen and left their ribbed cups. */
export function bergamot(): Bloom {
  const [lilac, pale, deep, blush] = ['#a884c6', '#cfb4e2', '#8763aa', '#e6d3ef'].map(hex) as [V3, V3, V3, V3];
  /** along Y; its lip hangs to the x side */
  const flower = (seed: number): Mesh => {
    const [m, c] = [new Mesh(), chance(seed)];
    const mid = (u: number): V3 => [1.5 * u * u, u * 13, 0];
    m.tube(mid, (u) => lerp(0.62, 1.55, u ** 1.3), 9, 10, { pens: 16, thin: 0.35, col: (u) => mix(blush, lilac, u), deep: (u) => 0.7 * (1 - ease(0, 0.6, u)) });
    const [bow, roll] = [0.5 + 0.4 * c(), 1.9 + 0.8 * c()];
    const top = mid(1);
    let n = m.corners.length;
    m.sheet((u, v) => { // the hood: narrow, arched up and over
      const [x, y] = bent(u, 12.5, [-1.1, -0.6], (q) => 1.75 - bow * 1.5 * q * q);
      const s = (v * 2 - 1) * 1.35;
      const w = 1.5 * hump(0.36 + 0.6 * u) ** 0.7;
      return [x + w * 0.8 * (1 - Math.cos(s)), y, w * Math.sin(s)];
    }, 12, 6, { pens: 9, thin: 0.55, col: (u) => mix(lilac, pale, u) });
    m.sheet((u, v) => { // the lip: three lobes, the middle one longest
      const e = v * 2 - 1;
      const q = u * (1 - 0.2 * Math.abs(e) - 0.24 * (0.5 - 0.5 * Math.cos(e * TAU)));
      const [x, y] = bent(q, 12, [1, -0.4], (t) => 0.75 - roll * t ** 0.8);
      const w = lerp(1.75, 4.2, ease(0.1, 0.8, u)) * (1 - 0.35 * ease(0.8, 1, u));
      return [x + 0.5 * e * e, y + 0.9 * e * e * (1 - u) + 0.25 * Math.sin(u * 9) * e, e * w];
    }, 14, 10, { pens: 16, thin: 0.55, col: (u, v) => mix(mix(lilac, pale, ease(0.1, 1, u)), deep, 0.6 * (1 - ease(0, 0.35, u)) + (Math.sin(u * 40 + v * 9) > 0.86 && u < 0.7 ? 0.35 : 0)) });
    for (const z of [-0.4, 0.4]) {
      const over = (u: number): V3 => { const [x, y] = bent(u, 15.5 + z, [-0.7, 0], (q) => 1.7 - bow * 1.4 * q * q); return [x + 0.5, y, z * (1 + u)]; };
      m.tube(over, () => 0.2, 9, 4, { pens: 3, col: () => blush });
      const [p, d] = [over(1), norm(sub(over(1), over(0.95)))];
      m.tube((u) => add(p, mul([d[1], -d[0], 0.2], (u - 0.5) * 2)), (u) => 0.38 * hump(u * 0.9 + 0.05) ** 0.5, 4, 6, { pens: 4, col: () => hex('#7a5a86') });
    }
    shift(m, n, top);
    return m;
  };
  const cup = new Mesh();
  cup.tube((u) => [0, u * 8.5, 0], (u) => 0.75 + 0.35 * u, 6, 10, { pens: 15, col: (u) => mix(hex('#a9b27c'), hex('#8f7390'), ease(0.3, 1, u)), deep: (u) => 0.85 * (1 - ease(0.2, 0.95, u)) });
  cup.sheet((u, v) => about(v * TAU, [1.08 * (1 - u), 8.5 - u * 2, 0]), 3, 10, { pens: 10, col: () => hex('#4d3a4e'), deep: (u) => 0.4 + 0.5 * u });
  for (let k = 0; k < 5; k++) cup.sheet((u, v) => about((k * TAU) / 5, [1.05 + 0.55 * u, 8.4 + 1.5 * u, (v * 2 - 1) * 0.5 * (1 - u)]), 2, 1, { pens: 3, col: () => hex('#b890b4') });
  const r = chance(29);
  const [cups, a, b]: Placed[][] = [[], [], []] as unknown as [Placed[], Placed[], Placed[]];
  for (let k = 0; k < 74; k++) {
    const s = Math.sqrt(k / 74);
    const [p, n] = egg(6.4, 4.4, s * 1.75, k * GOLDEN);
    cups!.push(put(sub(p, mul(n, 1)), add(n, mul([r() - 0.5, r() - 0.5, r() - 0.5], 0.2)), r() * TAU, 0.9 + 0.15 * r(), 0.9 + 0.2 * r()));
  }
  for (let k = 0; k < 34; k++) {
    const row = k % 3;
    const tilt = [0.95, 1.3, 1.62][row]! + 0.16 * (r() - 0.5);
    const g = (k * TAU) / 34 + 0.1 * (r() - 0.5);
    const [p, n] = egg(6.4, 4.4, tilt, g);
    const d = norm(add(n, mul([r() - 0.5, r() - 0.5, r() - 0.5], 0.22)));
    const out: V3 = [Math.cos(g) * Math.cos(tilt), -Math.sin(tilt) - 0.2, Math.sin(g) * Math.cos(tilt)];
    (k % 2 ? a : b)!.push(face(add(p, mul(n, 5.5)), d, add(out, mul(cross(d, out), 0.9 * (r() - 0.5))), 0.9 + 0.2 * r(), 0.92 + 0.16 * r()));
  }
  const leaves = new Mesh();
  for (let k = 0; k < 9; k++) ray(leaves, (k * TAU) / 9 + 0.3 * r(), { from: [3.5, -2.5], long: 17 + 5 * r(), wide: 4, angle: (q) => 0.1 - 1.1 * q, shape: (q) => hump(0.26 + 0.72 * q) ** 0.8, cup: 0.25 }, 12, 8, { pens: 18, thin: 0.35, col: (u, v) => mix(mix(hex('#9aac6c'), hex('#cbb7c0'), 0.55 * (1 - u)), hex('#c9d3a4'), Math.abs(v - 0.5) < 0.07 ? 0.8 : 0) });
  const heart = new Mesh().sheet((u, v) => egg(8.5, 7, u * 1.6, -v * TAU)[0], 8, 20, { pens: 30, col: () => hex('#7d6a72'), deep: () => 0.8 });
  const by = put([0, 0, 0], [0.04, 0.45, 0.89], 0, 1);
  const stem = new Mesh();
  stalk(stem, place(by, [0, -3, 0]), norm([-0.04, -0.45, -0.89]), 190, [1.6, 1.8], GREEN);
  return { parts: [...each([{ mesh: heart, at: [STILL] }, { mesh: cup, at: cups! }, { mesh: flower(3), at: a! }, { mesh: flower(8), at: b! }, { mesh: leaves, at: [STILL] }], [by]), { mesh: stem, at: [STILL], foot: true }], middle: [0, 0, 0], reach: 44, wide: 82, seat: place(by, [0, 13.5, 0]), ball: 0.35 };
}

/** Wild lupine: pea flowers in loose rings up a spike, the banner folded back, the two wings closed over the keel; buds at the tip. */
export function lupine(): Bloom {
  const [blue, violet, white, navy] = ['#6f78cf', '#8f86dc', '#e4e2f6', '#4a4a9a'].map(hex) as [V3, V3, V3, V3];
  const pea = new Mesh(); // out along x, up along y
  for (const z of [-1, 1])
    pea.sheet((u, v) => { // a wing
      const g = v * Math.PI;
      const w = 3.3 * hump(0.1 + 0.9 * u ** 0.85) ** 0.62;
      return [1 + 11.5 * u, -0.4 - 2.6 * u * u + w * 0.85 * Math.cos(g) + 0.5 * w * u, z * (0.12 + 0.62 * w * Math.sin(g))];
    }, 12, 8, { pens: 8, thin: 0.45, col: (u, v) => mix(mix(blue, violet, v), navy, 0.35 * ease(0.6, 1, u)), deep: (u) => 0.3 * (1 - ease(0, 0.3, u)) });
  pea.sheet((u, v) => { // the banner, its sides folded back
    const c = v * 2 - 1;
    const [x, y] = bent(u, 13, [0.6, 1], (q) => 1.15 + 0.75 * ease(0, 0.7, q));
    const w = 6.4 * hump(0.14 + 0.72 * u) ** 0.6 * Math.sqrt(1 - ease(0.8, 1, u) ** 2 * 0.9);
    return [x - Math.abs(c) ** 1.6 * w * 0.6 + 0.5 * (1 - ease(0, 0.12, Math.abs(c))), y, c * w * 0.72];
  }, 14, 14, { pens: 13, thin: 0.5, col: (u, v) => { const c = Math.abs(v * 2 - 1); return mix(mix(violet, blue, u), white, 0.85 * hump(clampTo(u * 1.25)) * (1 - ease(0.08, 0.42, c))); } });
  pea.tube((u) => [-1.6 + 4 * u, 0.1, 0], (u) => 1.5 * hump(0.2 + 0.6 * u) ** 0.6, 5, 9, { pens: 9, col: () => hex('#a099b8'), deep: () => 0.1 });
  const bud = new Mesh().tube((u) => [u * 7.5, 1.6 * u * u, 0], (u) => 1.7 * hump(0.12 + 0.88 * u) ** 0.7, 9, 9, { pens: 14, col: (u) => mix(hex('#a4ad86'), blue, ease(0.3, 0.75, u)) });
  const [r, wood] = [chance(41), new Mesh()];
  const line = (u: number): V3 => [3 * Math.sin(u * 2.4) - 1, lerp(-72, 66, u), 1.5 * Math.sin(u * 3)];
  const tint = (u: number) => mix(hex('#a0ad72'), hex('#8f7f92'), u);
  wood.tube(line, (u) => 1.7 * (1 - 0.6 * u), 30, 10, { pens: 20, col: tint, deep: () => 0.2 });
  const [flowers, buds]: [Placed[], Placed[]] = [[], []];
  const rings = 14;
  for (let k = 0; k < rings; k++) {
    const h = lerp(0.12, 0.97, (k / (rings - 1)) ** 0.92);
    const [n, far] = [k > 9 ? 5 : 6, lerp(9.5, 1.6, ease(0.35, 1, h))];
    for (let j = 0; j < n; j++) {
      const g = ((j + 0.5 * (k % 2)) * TAU) / n + 0.55 * r() + k * 0.4;
      const p = line(h + 0.032 * (r() - 0.5));
      const up = lerp(0.1, 1.1, ease(0.5, 1, h)) + 0.5 * (r() - 0.6);
      const out = norm([Math.cos(g), up, Math.sin(g)]);
      const end = add(p, mul(norm([Math.cos(g), 0.42, Math.sin(g)]), far + 1.4));
      wood.tube((u) => add(mix(p, end, u), [0, 1.8 * hump(u), 0]), () => 0.36, 10, 6, { pens: 5, col: () => tint(0.6), deep: () => 0.25 });
      const size = lerp(1, 0.5, ease(0.55, 1, h)) * (0.93 + 0.14 * r());
      const y = norm(sub([0, 1, 0], mul(out, out[1])));
      const at: Placed = [...mul(out, size), ...mul(y, size), ...mul(cross(out, y), size), ...end, 0.93 + 0.14 * r(), 0];
      (h > 0.68 ? buds : flowers).push(at);
    }
  }
  const foot = new Mesh().tube((u) => add(line(0), [0, -160 * u, 0]), (u) => 1.7 + 0.5 * u, 14, 12, { ...GREEN, deep: () => 0 });
  return { parts: [{ mesh: pea, at: flowers }, { mesh: bud, at: buds }, { mesh: wood, at: [STILL] }, { mesh: foot, at: [STILL], foot: true }], middle: [0, 0, 0], reach: 78, wide: 44, seat: [line(0.6)[0], 12, 19], ball: 0.2 };
}
const clampTo = (x: number) => Math.min(1, Math.max(0, x));

/** Woodland phlox: a loose dome of flat five-lobed flowers on slender tubes. */
export function phlox(): Bloom {
  const [lilac, pale, eyes, deep] = ['#9a80d6', '#c3aeec', '#6b4a9c', '#7a5fbd'].map(hex) as [V3, V3, V3, V3];
  const flower = (seed: number): Mesh => {
    const [m, c] = [new Mesh(), chance(seed)];
    for (let k = 0; k < 5; k++) {
      const [lift, fall] = [0.18 + 0.12 * c(), 0.3 + 0.3 * c()];
      ray(m, (k * TAU) / 5 + 0.06 * c(), { from: [0.9, 0], long: 12.6 + 0.9 * c(), wide: 5.4 + 0.5 * c(), angle: (q) => lift - fall * q, shape: (q) => (0.27 + 0.73 * ease(0.02, 0.75, q)) * (1 - 0.12 * ease(0.72, 1, q)), round: 0.3, cup: 0.22 * (c() - 0.35), furrow: -0.035, teeth: 0.05 * c(), twist: 0.35 }, 16, 12,
        { pens: 26, thin: 0.55, col: (u, v) => mix(blend([[0, eyes], [0.1, eyes], [0.2, pale], [0.55, lilac], [1, mix(lilac, pale, 0.45)]], u), deep, Math.abs(v - 0.5) < 0.05 && u < 0.8 ? 0.35 : 0) });
    }
    m.tube((u) => [0, 0.2 - 15 * u, 0], () => 0.85, 6, 9, { pens: 12, col: (u) => mix(lilac, hex('#9a8aa8'), u), deep: (u) => 0.4 + 0.3 * u });
    for (let k = 0; k < 5; k++) ray(m, k * 1.257, { from: [0.8, -15], long: 9, wide: 0.7, angle: (q) => 1.35 + 0.2 * q, shape: (q) => hump(0.3 + 0.68 * q) }, 5, 2, { pens: 4, col: () => hex('#97a765'), deep: () => 0.3 });
    m.tube((u) => [0, 0.35 - 1.2 * u, 0], () => 0.55, 2, 6, { pens: 4, col: () => hex('#3c2a55') });
    return m;
  };
  const r = chance(18);
  const [a, b, buds]: [Placed[], Placed[], Placed[]] = [[], [], []];
  const wood = new Mesh();
  const knot: V3 = [0, -22, -16];
  const axis = norm([0, 0.5, 0.87]);
  const by = put([0, 0, 0], axis, 0, 1);
  // flat to the light, each beside the next
  const spots: [number, number, number][] = [[0, 0, 5], [22, 4, 1], [-21, 7, 0], [9, -20, 0], [-14, -17, 1], [12, 23, -2], [-10, 25, -3], [31, -15, -7], [-34, -10, -8], [33, 23, -9], [-31, 27, -10]];
  spots.forEach(([x, z, y], k) => {
    const p = place(by, [x, y, z]);
    const d = norm(add(mul(axis, 1), mul(norm([x, -z * 0.7, 9]), 0.85)));
    (k % 2 ? b : a).push(put(p, add(d, mul([r() - 0.5, r() - 0.5, r() - 0.5], 0.25)), r() * TAU, 0.86 + 0.24 * r(), 0.94 + 0.12 * r(), 0));
    const foot = sub(p, mul(d, 15));
    wood.tube((u) => add(mix(foot, knot, u), mul(norm(sub(p, knot)), 3 * hump(u))), () => 0.7, 8, 7, { pens: 8, col: () => hex('#93a064'), deep: () => 0.35 });
  });
  const bud = new Mesh().tube((u) => [0, 17 * u, 0], (u) => 0.75 * (1 - ease(0.96, 1, u)) + 1.1 * hump(ease(0.5, 1, u)), 12, 9, { pens: 13, col: (u) => mix(hex('#9aa06e'), deep, ease(0.35, 0.6, u)) });
  for (let k = 0; k < 7; k++) { const g = k * GOLDEN; buds.push(put(add(knot, [4 * Math.cos(g), 6, 15 + 4 * Math.sin(g)]), norm([1.1 * Math.cos(g), 1, 0.9 + Math.sin(g)]), 0, 0.9 + 0.2 * r())); }
  for (let k = 0; k < 6; k++) {
    const n = wood.corners.length;
    ray(wood, k * 1.05 + 0.3, { from: [0.5, 0], long: 30 + 6 * r(), wide: 4.6, angle: (q) => 0.35 - 1.1 * q, shape: (q) => hump(0.18 + 0.8 * q) ** 0.8, cup: 0.3 }, 12, 8, { pens: 20, thin: 0.35, col: (_, v) => mix(hex('#8aa05a'), hex('#c0cd94'), Math.abs(v - 0.5) < 0.07 ? 0.8 : 0.1), deep: () => 0.2 });
    shift(wood, n, add(knot, [0, -4, 0]));
  }
  const foot = new Mesh().tube((u) => add(knot, [0, -180 * u, -4 * u]), (u) => 1.3 + 0.4 * u, 16, 10, GREEN);
  return { parts: [{ mesh: flower(2), at: a }, { mesh: flower(6), at: b }, { mesh: bud, at: buds }, { mesh: wood, at: [STILL] }, { mesh: foot, at: [STILL], foot: true }], middle: [0, 0, 0], reach: 56, wide: 80, seat: place(by, [0, 6, 0]), ball: 0.1 };
}

/** Golden alexanders: a dozen rays from one point, each with its own small umbel of yellow flowers, the middle flower without a stalk. */
export function alexanders(): Bloom {
  const [sun, gold, lime, green] = ['#ffe645', '#f0cb2a', '#d8d84e', '#9db04e'].map(hex) as [V3, V3, V3, V3];
  const flower = new Mesh();
  flower.tube((u) => [0, -0.9 + 1.2 * u, 0], (u) => 0.75 * hump(0.15 + 0.75 * u) ** 0.6, 4, 7, { pens: 7, col: () => lime, deep: (u) => 0.5 * (1 - u) });
  for (let k = 0; k < 5; k++) {
    ray(flower, k * 1.2566, { from: [0.45, 0.25], long: 1.9, wide: 0.72, angle: (q) => 0.35 + 3.1 * ease(0.35, 1, q), shape: (q) => hump(0.25 + 0.7 * q) ** 0.7, cup: 0.2 }, 6, 2, { pens: 4, thin: 0.5, col: (u) => mix(gold, sun, u) });
    flower.tube((u) => about((k + 0.5) * 1.2566, [0.3 + 1.2 * u, 0.4 + 1.5 * u, 0]), (u) => (u > 0.7 ? 0.27 : 0.09), 5, 4, { pens: 2, col: () => sun });
  }
  const r = chance(52);
  const [flowers, wood]: [Placed[], Mesh] = [[], new Mesh()];
  const axis = norm([0, 0.62, 0.78]);
  const by = put([0, 0, 0], axis, 0, 1);
  const knot: V3 = [0, -21, 0];
  const many = 15;
  for (let k = 0; k < many; k++) {
    const s = Math.sqrt((k + 0.35) / many);
    const [p] = egg(31, 13, s * 1.2, k * GOLDEN + 0.25 * r());
    const top = add(p, [0, -9 + 2 * r(), 0]);
    const d = norm(sub(top, add(knot, [0, -8, 0])));
    wood.tube((u) => place(by, add(mix(knot, top, u), mul([d[0], 0, d[2]], 2.2 * hump(u)))), (u) => 0.72 - 0.2 * u, 10, 7, { pens: 9, col: (u) => mix(green, hex('#b8c46c'), u), deep: () => 0.12 });
    const at = put(top, d, r() * TAU, 1);
    const n = 19;
    for (let j = 0; j < n; j++) {
      const q = Math.sqrt(j / n);
      const [e, o] = egg(6.2, 3.2, q * 1.45, j * GOLDEN);
      const end = place(at, add(e, [0, 1.6, 0]));
      wood.tube((u) => place(by, mix(top, end, u)), () => 0.2, 1, 4, { pens: 3, col: () => hex('#b8c46c'), deep: () => 0.45 });
      const up = norm(sub(place(at, add(e, o)), place(at, e)));
      flowers.push(put(place(by, end), sub(place(by, up), place(by, [0, 0, 0])), r() * TAU, 0.95 + 0.25 * r(), 0.9 + 0.18 * r()));
    }
  }
  const foot = new Mesh();
  stalk(foot, place(by, knot), mul(axis, -1), 180, [1.3, 1.5], GREEN);
  return { parts: [{ mesh: flower, at: flowers, fine: true }, { mesh: wood, at: [STILL] }, { mesh: foot, at: [STILL], foot: true }], middle: [0, 0, 0], reach: 46, wide: 74, seat: place(by, [1, 11.5, 0]), ball: 0.1 };
}

/** Shooting star: flowers that nod from arched stalks, five petals swept back, the anthers a dark beak pointing down. */
export function shootingstar(): Bloom {
  const [white, pink, plum, sun, dark] = ['#fbeef6', '#e9b8da', '#8a2f5e', '#f2d13c', '#5a2a3c'].map(hex) as [V3, V3, V3, V3, V3];
  const flower = new Mesh(); // its beak along y
  const c = chance(4);
  for (let k = 0; k < 5; k++)
    ray(flower, k * 1.2566 + 0.1 * c(), { from: [1.5, 0.4], long: 19 + 1.5 * c(), wide: 2.5 + 0.4 * c(), angle: (q) => 0.9 - 2.35 * ease(0, 0.3, q) + 0.1 * q, shape: (q) => (0.55 + 0.45 * ease(0, 0.4, q)) * (1 - 0.35 * ease(0.6, 1, q)), round: 0.1, cup: 0.22, twist: 0.5 + 0.9 * c(), sway: 3 * (c() - 0.5) }, 18, 8,
      { pens: 17, thin: 0.6, col: (u) => blend([[0, plum], [0.05, plum], [0.08, sun], [0.14, sun], [0.2, white], [0.6, white], [1, pink]], u) });
  flower.tube((u) => [0, u * 10.5, 0], (u) => 1.75 * (1 - u) ** 0.6 + 0.12, 10, 15, { pens: 15, col: (u, v) => mix(blend([[0, sun], [0.22, sun], [0.32, plum], [1, dark]], u), sun, Math.abs(((v * 5) % 1) - 0.5) < 0.12 && u < 0.8 ? 0.5 : 0) });
  flower.tube((u) => [0, 10 + 3 * u, 0], () => 0.2, 2, 5, { pens: 3, col: () => plum });
  flower.tube((u) => [0, -4.2 + 4.6 * u, 0], (u) => 1.1 + 0.8 * u, 5, 10, { pens: 12, col: () => hex('#a6b46c') });
  for (let k = 0; k < 5; k++) ray(flower, k * 1.2566 + 0.6, { from: [1.8, 0.2], long: 5, wide: 0.9, angle: () => -1.35, shape: (q) => 1 - 0.85 * q, cup: 0.3 }, 4, 2, { pens: 5, col: () => hex('#a6b46c') });
  const bud = new Mesh().tube((u) => [0, 9 * u, 0], (u) => 2.2 * hump(0.12 + 0.88 * u) ** 0.8, 10, 12, { pens: 16, col: (u) => mix(hex('#a6b46c'), pink, ease(0.5, 0.9, u)) });
  const r = chance(14);
  const wood = new Mesh();
  const [flowers, buds]: [Placed[], Placed[]] = [[], []];
  const knot: V3 = [0, 0, 0];
  const arms = 10;
  for (let k = 0; k < arms; k++) {
    const g = 1.35 + k * GOLDEN;
    const isBud = k % 4 === 3;
    const [out, up] = [isBud ? 9 : 18 + 11 * r(), isBud ? 20 : 14 + 24 * ((k * 0.618) % 1)];
    const at = (u: number): V3 => { const [x, y] = isBud ? [out * u, up * u] : [out * Math.sin(u * 1.75), up * 1.15 * Math.sin(u * 2.35)]; return [x * Math.cos(g), y, x * Math.sin(g)]; };
    wood.tube((u) => add(knot, at(u)), (u) => 0.68 - 0.26 * u, 24, 7, { pens: 9, col: (u) => mix(hex('#a08a62'), hex('#a7885f'), u) });
    const d = norm(sub(at(1), at(0.96)));
    if (isBud) buds.push(put(at(1), d, r() * 6, 1));
    else flowers.push(put(add(at(1), mul(norm(add(d, [0, -0.5, 0])), 4)), add(d, [0, -0.5, 0]), r() * 6, 0.94 + 0.12 * r(), 0.95 + 0.1 * r()));
  }
  for (let k = 0; k < 6; k++) ray(wood, k * 1.05, { from: [0.8, -0.5], long: 4.5, wide: 1, angle: () => 0.9, shape: (q) => 1 - 0.9 * q, cup: 0.3 }, 4, 2, { pens: 5, col: () => hex('#93a35e') });
  const foot = new Mesh().tube((u) => [2 * Math.sin(u * 2), -200 * u, 0], (u) => 1.45 + 0.5 * u, 18, 11, { pens: 22, col: (u) => mix(hex('#a58a68'), hex('#8c9a5e'), u) });
  const seat = flowers.reduce((a, b) => (b[11]! - Math.abs(b[9]!) > a[11]! - Math.abs(a[9]!) ? b : a));
  return { parts: [{ mesh: flower, at: flowers }, { mesh: bud, at: buds }, { mesh: wood, at: [STILL] }, { mesh: foot, at: [STILL], foot: true }], middle: [0, 6, 0], reach: 58, wide: 72, seat: [seat[9]!, seat[10]! + 7, seat[11]! + 5], ball: 0 };
}

/** Ohio spiderwort: three broad petals, six yellow anthers on bearded blue stalks, a bunch of buds between long folded leaves. */
export function spiderwort(): Bloom {
  const [blue, light, deep, sun] = ['#6a6fd2', '#a0a4ee', '#4a49a8', '#ffd83e'].map(hex) as [V3, V3, V3, V3];
  const c = chance(33);
  const flower = new Mesh();
  for (let k = 0; k < 3; k++) {
    const g = (k * TAU) / 3 + 0.1;
    ray(flower, g, { from: [0.8, 0], long: 17.5, wide: 8.8, angle: (q) => 0.42 - 0.6 * q, shape: (q) => (0.18 + 0.82 * Math.sin(Math.min(1, q / 0.55) * 1.57)) * (1 - 0.3 * ease(0.6, 1, q)), round: 0.42, cup: 0.16, furrow: 0.035, twist: 0.12, sway: 1 }, 24, 20,
      { pens: 46, thin: 0.6, col: (u, v) => mix(mix(blue, light, 0.15 + 0.55 * u), deep, (Math.abs(v - 0.5) < 0.03 ? 0.4 : 0) + 0.35 * (1 - ease(0, 0.3, u))) });
    ray(flower, g + 1.05, { from: [0.8, -0.8], long: 11, wide: 3, angle: (q) => 0.1 - 0.3 * q, shape: (q) => hump(0.25 + 0.72 * q) ** 0.8, cup: 0.35 }, 9, 6, { pens: 13, col: (u) => mix(hex('#9fb06e'), hex('#8a7fa0'), u) });
  }
  const beard = new Mesh().tube((u) => [0.5 * u * u, u * 3.4, 0], (u) => 0.1 * (1 - 0.6 * u), 3, 3, { pens: 1, col: () => light });
  const hairs: Placed[] = [];
  for (let k = 0; k < 6; k++) {
    const [g, long] = [(k * TAU) / 6 + 0.3 + 0.3 * (c() - 0.5), c()];
    const line = (u: number): V3 => about(g, [0.6 + (4 + 1.2 * long) * u, 0.6 + (5.4 + 1.6 * long) * u - 1.2 * u * u, 0]);
    flower.tube(line, () => 0.36, 8, 6, { pens: 4, col: () => light });
    const p = line(1);
    flower.tube((u) => add(p, about(g, [0.2, 0, (u - 0.5) * 3.2])), (u) => 0.85 * hump(0.12 + 0.76 * u) ** 0.5, 6, 9, { pens: 8, col: (u) => mix(sun, hex('#e6a51e'), Math.abs(u - 0.5) < 0.12 ? 0.7 : 0) });
    for (let j = 0; j < 26; j++) hairs.push(put(line(0.1 + 0.62 * c()), norm([c() - 0.5, c() * 0.8, c() - 0.5]), 0, 0.7 + 0.5 * c()));
  }
  flower.tube((u) => [0, u * 6.5, 0], (u) => (u < 0.35 ? 1.15 * hump(0.2 + 0.7 * (u / 0.35)) : 0.24), 14, 9, { pens: 9, col: (u) => mix(hex('#cfd8a8'), light, u) });
  const by = put([0, 0, 0], [-0.05, 0.3, 0.95], 0.52, 1);
  const [wood, r] = [new Mesh(), chance(9)];
  const knot: V3 = [2, -13, -17];
  const bud = new Mesh().tube((u) => [0, 7.6 * u, 0], (u) => 2.4 * hump(0.1 + 0.9 * u) ** 0.75, 11, 12, { pens: 18, col: (u) => mix(hex('#94a664'), hex('#8c86b0'), ease(0.5, 1, u)) });
  const buds: Placed[] = [];
  for (let k = 0; k < 9; k++) {
    const g = k * GOLDEN + 0.4;
    const d = norm([Math.cos(g), k < 4 ? -0.4 : 0.8, 0.5 + 0.9 * Math.sin(g)]);
    const end = add(knot, mul(d, 12 + 3 * r()));
    wood.tube((u) => add(mix(knot, end, u), [0, 2.5 * hump(u), 0]), () => 0.65, 7, 7, { pens: 8, col: () => hex('#9aab6a'), deep: () => 0.2 });
    buds.push(put(end, add(d, [0, -0.3, 0]), 0, 0.85 + 0.25 * r()));
  }
  const back = place(by, [0, -1, 0]);
  wood.tube((u) => mix(back, knot, u), () => 0.7, 6, 7, { pens: 8, col: () => hex('#9aab6a'), deep: () => 0.4 });
  for (const [g, long, up] of [[-0.35, 96, 0.8], [3.4, 82, 1.05], [2.3, 60, 0.35]] as const) {
    const n = wood.corners.length;
    ray(wood, g, { from: [0.4, 0], long, wide: 4, angle: (q) => up - 1.7 * q * q, shape: (q) => (1 - q) ** 0.6 * (0.8 + 0.2 * q), cup: 0.75 }, 24, 8, { pens: 18, thin: 0.35, col: (_, v) => mix(hex('#8fa662'), hex('#bccb92'), Math.abs(v - 0.5) < 0.06 ? 0.8 : 0.12), deep: (u) => 0.4 * (1 - ease(0, 0.1, u)) });
    shift(wood, n, add(knot, [0, -3, 0]));
  }
  const foot = new Mesh().tube((u) => add(knot, [-3 * u, -180 * u, -2 * u]), (u) => 1.9 + 0.5 * u, 16, 12, GREEN);
  return { parts: [...each([{ mesh: flower, at: [STILL] }, { mesh: beard, at: hairs, fine: true }], [by]), { mesh: bud, at: buds }, { mesh: wood, at: [STILL] }, { mesh: foot, at: [STILL], foot: true }], middle: [0, 0, 0], reach: 60, wide: 44, seat: place(by, [0, 7.5, 0]), ball: 0 };
}

/** Common blue violet: two petals up, two to the sides with a white beard, one down with dark lines to the throat; heart-shaped leaves below. */
export function violet(): Bloom {
  const [blue, light, white, ink] = ['#7e62c4', '#ab93e4', '#f4eefb', '#432a78'].map(hex) as [V3, V3, V3, V3];
  const flower = new Mesh();
  const petal = (g: number, long: number, wide: number, lift: number, fall: number, low: number) =>
    ray(flower, g, { from: [0.7, 0], long, wide, angle: (q) => lift - fall * q, shape: (q) => (0.2 + 0.8 * Math.sin(Math.min(1, q / 0.62) * 1.57)) * (1 - 0.1 * ease(0.68, 1, q)), round: 0.34, cup: 0.14, furrow: 0.03, twist: 0.25 * Math.sin(g) }, 22, 42,
      { pens: 34, thin: 0.6, col: (u, v) => {
        const c = Math.abs(v * 2 - 1);
        const body = mix(mix(blue, light, 0.15 + 0.6 * u), white, low * (1 - ease(0.18, 0.55, u)) * (1 - 0.35 * c));
        const row = Math.round(v * 42);
        const vein = low && row % 6 === 3 && u < 0.6 - 0.22 * c - (row % 12 === 3 ? 0.1 : 0);
        return vein ? mix(body, ink, 0.85 * (1 - ease(0.2, 0.6, u))) : body;
      }, deep: (u) => 0.35 * (1 - ease(0, 0.2, u)) });
  // about() turns from x towards the reader's far side, so up on the page is -90 degrees here
  petal(-1.57 - 0.42, 11.5, 4.4, 0.55, 0.5, 0);
  petal(-1.57 + 0.42, 11.5, 4.4, 0.6, 0.5, 0);
  petal(0.28, 12.5, 4.1, 0.3, 0.35, 0.85);
  petal(Math.PI - 0.28, 12.5, 4.1, 0.3, 0.35, 0.85);
  petal(1.57, 12, 5.6, 0.12, 0.3, 1);
  flower.tube((u) => [0, -0.2 + 1.9 * u, 0.4 * u], (u) => 1.05 * (1 - 0.45 * u) * Math.sqrt(1 - ease(0.7, 1, u) ** 2 * 0.99), 9, 9, { pens: 8, col: (u) => mix(hex('#e8a83a'), hex('#d5dda0'), ease(0.35, 0.8, u)) });
  const beard = new Mesh().tube((u) => [0.3 * u, u * 1.9, 0], (u) => 0.075 * (1 - 0.6 * u), 3, 4, { pens: 1, col: () => white });
  const c = chance(6);
  const hairs: Placed[] = [];
  for (const side of [0.28, Math.PI - 0.28]) for (let k = 0; k < 80; k++) hairs.push(put(about(side + 0.5 * (c() - 0.5), [1.5 + 2.8 * c(), 0.6 + 0.4 * c(), 0]), add(about(side, [-0.8, 1, 0]), [0.4 * (c() - 0.5), 0, 0.4 * (c() - 0.5)]), 0, 0.7 + 0.5 * c()));
  const by = put([0, 0, 0], [0, 0.18, 0.98], Math.PI, 1);
  const wood = new Mesh();
  wood.tube((u) => { const s = u * 130; const k = Math.sin(Math.min(1, s / 13) * Math.PI * 0.9); return [2.5 * Math.sin(u * 2), 6.5 * k - s * 0.98 * ease(0.03, 0.3, u) - 1, -3 - 8 * Math.min(1, s / 13)]; }, () => 0.95, 40, 9, { pens: 12, col: (u) => mix(hex('#a08aa0'), hex('#9cae6c'), ease(0, 0.4, u)) });
  // heart-shaped, scalloped, the veins fanning out from the foot
  const leaf = new Mesh();
  const heart = (u: number, v: number): V3 => {
    const g = lerp(-3.02, 3.02, v); // round from one lobe to the other
    const s = Math.abs(g) / 3.02;
    const far = (14.5 + 17 * (1 - ease(0, 0.55, s)) ** 1.7 + 4 * hump(ease(0.5, 1, s)) - 13 * ease(0.76, 1, s) ** 1.5) * (1 + 0.022 * Math.cos(v * 34 * TAU));
    const r = far * u;
    return [r * Math.cos(g), 0.16 * Math.abs(r * Math.sin(g)) - 0.006 * r * r + 0.5 * u * Math.sin(g * 3), r * Math.sin(g)];
  };
  leaf.sheet(heart, 14, 136, { run: (_, v) => v * 9, out: (u) => u, thin: 0.4, col: (u) => mix(hex('#86a65a'), hex('#7a9c50'), u) });
  const leaves: Placed[] = [];
  for (const [at, tip, normal, size] of [[[15, -26, -13], [0.75, 0.5, 0.1], [-0.25, 0.5, 0.83], 0.95], [[-15, -30, -14], [-0.85, 0.35, 0.1], [0.2, 0.55, 0.8], 1.1], [[4, -48, -4], [0.3, -0.8, 0.4], [0.05, 0.6, 0.8], 1]] as [V3, V3, V3, number][]) {
    const y = norm(normal);
    leaves.push(face(at, y, norm(sub(tip, mul(y, tip[0] * y[0] + tip[1] * y[1] + tip[2] * y[2]))), size));
    wood.tube((u) => add(at, [-at[0] * 0.8 * u, -95 * u, -5 * u - 1]), () => 1, 10, 8, { pens: 9, col: () => hex('#9cae6c') });
  }
  return { parts: [...each([{ mesh: flower, at: [STILL] }, { mesh: beard, at: hairs, fine: true }], [by]), { mesh: leaf, at: leaves, leaf: hex('#c6d79c'), foot: true }, { mesh: wood, at: [STILL], foot: true }], middle: [0, -16, 0], reach: 56, wide: 28, seat: place(by, [0, 2.6, 0]), ball: 0 };
}

/** A milkweed pod in autumn, split down its front: grey warty skin, brown seeds laid like shingles, silk spilling out. */
export function pods(): Bloom {
  const [skin, pale, buff, seed, rim] = ['#a39a8c', '#cfc6b4', '#e9dcc0', '#8a5a34', '#5d3a22'].map(hex) as [V3, V3, V3, V3, V3];
  const [pod, wood, r] = [new Mesh(), new Mesh(), chance(77)];
  const long = 92;
  const axis = (u: number): V3 => [3.5 * Math.sin(u * 2.6) - 1, (u - 0.45) * long, -3 * hump(u)];
  const girth = (u: number) => 14.5 * hump(0.06 + 0.9 * u ** 0.92) ** 0.72 * (1 - 0.38 * u);
  const gape = (u: number) => 0.12 + 1.15 * hump(u ** 0.8 * 1.02) ** 0.8; // half the slit, radians
  const wall = (inner: number) => (u: number, v: number): V3 => {
    const g = lerp(gape(u), TAU - gape(u), v);
    const wart = inner ? 0 : 1.5 * Math.max(0, Math.sin(u * 62 + 2.2 * Math.sin(v * 11)) * Math.sin(v * 40 + u * 7)) ** 2 * hump(u);
    const w = girth(u) - inner + wart;
    return add(axis(u), [Math.sin(g) * w, 0, Math.cos(g) * w]);
  };
  pod.sheet(wall(0), 90, 64, { pens: 80, col: (u, v) => mix(mix(skin, pale, 0.35 + 0.3 * Math.sin(u * 9 + v * 6)), hex('#7f7a6c'), 0.3 * u) });
  pod.sheet(wall(1.1), 40, 40, { pens: 60, col: () => buff, deep: (_, v) => 0.25 + 0.5 * hump(v) });
  for (const side of [0, 1]) pod.sheet((u, v) => mix(wall(0)(u, side), wall(1.1)(u, side), v), 60, 1, { pens: 2, col: () => mix(pale, buff, 0.5) });
  const flat = new Mesh();
  flat.sheet((u, v) => { const e = v * 2 - 1; const w = 2.6 * hump(0.08 + 0.86 * u) ** 0.6; return [e * w, u * 7.6, 0.55 - 0.5 * e * e * (Math.abs(e) > 0.75 ? 0.4 : 1) + 0.2 * Math.sin(u * 9)]; }, 10, 8, { pens: 13, col: (u, v) => mix(seed, rim, Math.abs(v * 2 - 1) > 0.72 || u < 0.08 || u > 0.92 ? 0.75 : 0.15) });
  const seeds: Placed[] = [];
  const silk = new Mesh();
  const [shine, dull] = ['#fffef8', '#d9cfbb'].map(hex) as [V3, V3];
  for (let k = 0; k < 96; k++) { // laid like shingles from the foot up, each with its tuft at the upper end, combed towards the tip
    const u = lerp(0.13, 0.76, (k / 95) ** 0.9);
    const g = (((k * 0.618) % 1) * 2 - 1) * (0.25 + gape(u) * 0.95);
    const d: V3 = [Math.sin(g), 0, Math.cos(g)];
    const p = add(axis(u), mul(d, girth(u) * (0.58 + 0.1 * r())));
    const y = norm([0.3 * (r() - 0.5), -1, 0.12]);
    seeds.push([...cross(y, d), ...y, ...d, ...p, 0.85 + 0.35 * r(), 0.05]);
    const [loose, sheen] = [u > 0.5 ? r() : 0.12 * r(), r()];
    for (let j = 0; j < 22; j++) {
      const [a, b, l] = [r() - 0.5, r() - 0.5, (13 + 12 * r()) * (1 + 0.5 * loose)];
      const root = add(p, [a * 1.6, 0.4, 0]);
      silk.tube((q) => add(root, [l * q * q * (a * (0.35 + 1.3 * loose) + d[0] * 0.5 * loose), l * q * (1 - 0.35 * loose * q), 0.5 * hump(q) + l * q * q * (0.06 + 0.75 * loose * (0.5 + b))]), (q) => 0.075 * (1 - 0.6 * q), 6, 3, { pens: 1, thin: 0.8, col: () => mix(dull, shine, 0.35 + 0.65 * (sheen + b * 0.6)) });
    }
  }
  wood.tube((u) => add(axis(0), [27 * u * u, -9 * Math.sin(u * 3.1), -15 * u]), (u) => 2 + 0.6 * (1 - u), 16, 10, { pens: 18, col: () => hex('#a08e70') });
  const foot = new Mesh().tube((u) => add(axis(0), [28, 190 - 380 * u, -17]), () => 2.4, 20, 12, { pens: 26, col: (u) => mix(hex('#b3a182'), hex('#94825f'), u) });
  return { parts: [{ mesh: pod, at: [STILL] }, { mesh: flat, at: seeds }, { mesh: silk, at: [STILL], fine: true }, { mesh: wood, at: [STILL], foot: true }, { mesh: foot, at: [STILL], foot: true }], middle: [0, 0, 0], reach: 62, wide: 40, seat: add(axis(0.5), [0, 0, girth(0.5)]), ball: 0.2 };
}
