// Caterpillars. Every one is built the same way as the real thing: thirteen rings, true legs on the first three, soft
// legs on the sixth to ninth and the last.

import { mix, type Point } from '../pen.ts';
import type { Drawing, Hand } from './hand.ts';
import { everyNth, INK, oval, poly, type Ribbon, ribbon, SIDES, toward } from './paths.ts';

/** Places on a caterpillar. Rings count from 1, behind the head, to 13 at the tail. */
export interface Rings {
  body: Ribbon;
  /** The middle of a ring, as a share of the body from the tail. */
  mid(ring: number): number;
  /** A place on a ring at height v: 1 is the back, -1 the belly. */
  on(ring: number, v: number): Point;
}

export type Marking = (rings: Rings, pen: Hand) => void;

interface CaterpillarStyle {
  /** The pattern, painted inside the outline. */
  skin?: Marking;
  /** Spines and the like, drawn on top. */
  over?: Marking;
  head?: string;
  /** Size of the head against half the body's width. */
  headSize?: number;
  /** A head of its own, 1 in radius, in place of the plain one. */
  face?: Drawing;
  /** Seen from above, so without legs. */
  top?: boolean;
  /** How deep the folds between the rings are. */
  bump?: number;
  /** Swells the body where it is above 1; t runs from tail to head. */
  shape?: (t: number) => number;
  /** Colour of the soft legs. */
  foot?: string;
}

const RINGS = 13;

/** A bell-shaped swelling of the body around `at`, for `shape`. */
export const swelling = (t: number, at: number, width: number) => Math.exp(-(((t - at) / width) ** 2));

/** A caterpillar along `points`, tail first. Its back is on the left of the way it goes, unless `top`. `wide` is half
 *  its width. */
export function caterpillar(
  pen: Hand, points: readonly Point[], wide: number, colour: string, style: CaterpillarStyle,
): void {
  const { skin, over, face, top = false, bump = 0.09, shape = () => 1 } = style;
  const { head = '#4a3a30', headSize = 0.74, foot = mix(colour, '#4a3a30', 0.3) } = style;
  const mid = (ring: number) => 1 - (ring - 0.5) / RINGS;
  const body = ribbon(points, (t) => {
    const tail = 0.5 + 0.5 * Math.min(1, t / 0.16) ** 0.7;
    const neck = 1 - 0.24 * Math.max(0, (t - 0.72) / 0.28) ** 1.4;
    const folds = 1 + bump * (Math.abs(Math.sin(Math.PI * RINGS * t)) ** 0.7 - 0.6);
    return wide * tail * neck * shape(t) * folds;
  });
  const rings: Rings = { body, mid, on: (ring, v) => body.at(mid(ring), v) };

  if (!top) {
    for (const ring of [13, 9, 8, 7, 6]) softLeg(pen, rings, ring, wide, foot);
    for (const ring of [1, 2, 3]) trueLeg(pen, rings, ring, wide);
  }

  const rim = body.outline();
  const outline = poly(rim);
  pen.clear(outline);
  pen.tint(outline, colour);
  if (skin) pen.clip(outline, () => skin(rings, pen));
  pen.clip(outline, () => {
    for (let n = 1; n < RINGS; n++) {
      const t = 1 - n / RINGS;
      const fold = [body.at(t + 0.004, -1), body.at(t - 0.008, -0.3), body.at(t - 0.008, 0.3), body.at(t + 0.004, 1)];
      pen.stroke(fold, 0.75, mix(colour, INK, 0.75), 0.5);
    }
  });
  pen.round(outline, colour, wide * 0.55 * pen.zoom, 0.8);
  pen.stroke(everyNth(rim, 2), 1.1 * Math.min(1, wide / 0.05) ** 0.6, INK, 0.9, { closed: true });
  over?.(rings, pen);

  const [x, y] = body.at(1, top ? 0 : -0.12);
  const angle = body.angle(1);
  const r = wide * headSize;
  const drawHead = face ?? (() => plainHead(pen, head, r, top));
  pen.at(x + Math.cos(angle) * r * 0.5, y + Math.sin(angle) * r * 0.5, r, angle, drawHead);
}

/** A stump with a gripping foot. */
function softLeg(pen: Hand, rings: Rings, ring: number, wide: number, colour: string): void {
  const [x, y] = rings.on(ring, -0.72);
  const down = rings.body.angle(rings.mid(ring)) - Math.PI / 2;
  const w = wide * 0.34;
  const l = wide * 0.72;
  const at = (across: number, along: number): Point => [
    x + Math.cos(down) * along - Math.sin(down) * across,
    y + Math.sin(down) * along + Math.cos(down) * across,
  ];
  pen.solid([
    at(-w, 0), at(-w * 0.85, l * 0.7), at(-w * 0.95, l), at(w * 0.95, l), at(w * 0.85, l * 0.7), at(w, 0),
  ], colour, { shade: wide * 0.2 * pen.zoom, weight: 0.8 });
}

/** A jointed, clawed leg. */
function trueLeg(pen: Hand, rings: Rings, ring: number, wide: number): void {
  const [x, y] = rings.on(ring, -0.75);
  const down = rings.body.angle(rings.mid(ring)) - Math.PI / 2 + 0.25;
  const l = wide * 0.62;
  const knee: Point = [x + Math.cos(down) * l * 0.6, y + Math.sin(down) * l * 0.6];
  pen.stroke([[x, y], knee, toward(x, y, down + 0.5, l)], 2.4, '#2a2024', 0.95, { lift: 0.8 });
}

/** A round head, 1 in radius. `r` is its size on the page. */
function plainHead(pen: Hand, colour: string, r: number, top: boolean): void {
  pen.ball(0, 0, 0.86, 1, colour, { shade: 0.4 * r, weight: 2 });
  if (top) {
    pen.stroke([[-0.8, 0], [0.2, 0], [0.8, 0]], 0.7, INK, 0.6);
    pen.shine(oval(-0.2, 0.45, 0.2, 0.1), 0.28);
    return;
  }
  for (let k = 0; k < 5; k++) pen.dab(oval(0.42 + 0.12 * Math.sin(k * 1.2), -0.36 + k * 0.1, 0.055), '#120e10'); // eyes
  pen.stroke([[0.55, -0.62], [0.85, -0.8]], 1, INK, 0.9);
  pen.shine(oval(-0.2, 0.45, 0.2, 0.1), 0.28);
  pen.stroke([[0.2, 0.8], [0.12, 0.1], [0.3, -0.6]], 1.2, INK, 0.4);
}

// What stands on the rings.

/** Dots, one to a ring, at height v. */
export function dotRings(pen: Hand, rings: Rings, v: number, r: number, colour: string, from = 1, to = RINGS): void {
  for (let n = from; n <= to; n++) pen.dab(oval(...rings.on(n, v), r), colour);
}

interface SpineStyle {
  colour?: string;
  weight?: number;
  /** Pairs of side branches. */
  twigs?: number;
}

/** A plain or branching spine on a ring at height v. */
export function spine(
  pen: Hand, rings: Rings, ring: number, v: number, length: number,
  { colour = INK, weight = 1.5, twigs = 0 }: SpineStyle = {},
): void {
  const [x, y] = rings.on(ring, v);
  const off = 1 - (1 - Math.abs(v)) * 0.7; // straight out at the back or belly, leaning over in between
  const lean = ring > 10 ? 0.3 : ring < 4 ? -0.25 : 0;
  const angle = rings.body.angle(rings.mid(ring)) + Math.PI / 2 * (v >= 0 ? off : -off) + lean;
  const middle: Point = [x + Math.cos(angle) * length * 0.5, y + Math.sin(angle) * length * 0.5];
  pen.stroke([[x, y], middle, toward(x, y, angle, length)], weight, colour, 0.95, { lift: 0.9 });
  for (let k = 1; k <= twigs; k++) {
    for (const side of SIDES) {
      const rootX = x + Math.cos(angle) * length * k / (twigs + 1);
      const rootY = y + Math.sin(angle) * length * k / (twigs + 1);
      pen.hair(rootX, rootY, angle + side * 0.8, length * 0.32, colour, 0.8);
    }
  }
}

/** A stalked knob with a few black points: the cecropia caterpillar's ornaments. */
export function knob(
  pen: Hand, rings: Rings, ring: number, v: number, length: number, r: number, colour: string,
): void {
  const [x, y] = rings.on(ring, v);
  const angle = rings.body.angle(rings.mid(ring)) + Math.PI / 2 * (v > 0.9 ? 1 : v > 0 ? 0.8 : -0.3);
  const endX = x + Math.cos(angle) * length * 0.7;
  const endY = y + Math.sin(angle) * length * 0.7;
  const stalk: Point[] = [[x, y], [(x + endX) / 2, (y + endY) / 2], [endX, endY]];
  pen.stroke(stalk, r * 230, mix(colour, '#e9f0c8', 0.35), 0.9, { lift: 0 });
  pen.ball(endX, endY, r, r, colour, { shade: r * 0.6, weight: 0.8 });
  for (let k = -2; k <= 2; k++) {
    const out = angle + k * 0.6;
    pen.hair(endX + Math.cos(out) * r * 0.7, endY + Math.sin(out) * r * 0.7, out, r * 0.9, INK, 0.9);
  }
}

// The monarch's and the black swallowtail's own patterns, and the woolly bear.

export const monarchStripes: Marking = (rings, pen) => {
  const black = '#231f22';
  for (let n = 1; n <= RINGS; n++) {
    const t = rings.mid(n);
    const stripe = (from: number, to: number) => rings.body.band(t + from, t + to, -1.2, 1.2, 0.004);
    pen.dab(stripe(0.011, 0.033), '#f2c21c', 1);
    pen.dab(stripe(-0.014, 0.01), black, 0.97);
    pen.dab(stripe(0.033, 0.04), black, 0.9);
    pen.dab(stripe(-0.026, -0.02), black, 0.8);
  }
};

export const monarchFace: Drawing = (pen) => {
  const head = pen.ball(0, 0, 0.86, 1, '#f4efd2', { shade: 0.02 });
  pen.clip(head, () => {
    for (const r of [0.93, 0.62, 0.3]) {
      const arch: Point[] = [[-0.5 + r * 0.3, r + 0.1], [r * 0.9, 0.2], [r * 0.8, -0.4], [-0.1, -r - 0.1]];
      pen.stroke(arch, 3, '#231f22', 0.95, { lift: 0 });
    }
  });
  pen.dab(oval(0.62, -0.3, 0.09), '#120e10');
};

/** The monarch's soft black horns: a long pair behind the head and a short one near the tail. A pair leans by `lean`
 *  and curls over by `curl`. */
export function monarchHorns(
  pen: Hand, rings: Rings, weight: number,
  pairs: readonly { ring: number; length: number; lean: number; curl: number }[], fan: number, rise: number,
): void {
  for (const { ring, length, lean, curl } of pairs) {
    for (const apart of [0, 0.03]) {
      const [x, y] = rings.body.at(rings.mid(ring) + apart, 0.8);
      const angle = rings.body.angle(rings.mid(ring)) + Math.PI / 2 + lean + apart * fan;
      const middle: Point = [x + Math.cos(angle) * length * 0.5, y + Math.sin(angle) * length * rise];
      pen.stroke([[x, y], middle, toward(x, y, angle - curl, length)], weight, '#231f22', 0.97, { lift: 0.75 });
    }
  }
}

export const swallowtailBands: Marking = (rings, pen) => {
  const black = '#1d1a1e';
  for (let n = 1; n <= RINGS; n++) {
    const t = rings.mid(n);
    pen.dab(rings.body.band(t - 0.014, t + 0.014, -0.75, 1.2, 0.003), black, 0.96);
    for (const v of [0.78, 0.3, -0.2, -0.6]) pen.dab(oval(...rings.body.at(t + 0.004, v), 0.0125, 0.0105), '#f0b32e');
    if (n > 1) pen.dab(rings.body.band(t + 0.031, t + 0.038, -0.9, 1.2, 0.003), black, 0.75);
  }
};

/** The woolly bear at full stretch: black at both ends, rust between. */
export function woollyBear(pen: Hand, points: readonly Point[], wide: number): void {
  const black = ['#2a2427', '#171416', '#463c40', '#2a2427'] as const;
  const rust = ['#b8602a', '#d98240', '#8a4420', '#e6a05c'] as const;
  const body = ribbon(points, (t) => wide * (0.62 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.06)) ** 0.5));
  const outline = poly(body.outline());
  pen.clear(outline);
  pen.tint(outline, '#2a2427');
  pen.clip(outline, () => pen.tint(body.band(0.33, 0.74), '#b8602a', 1));
  for (let pass = 0; pass < 3; pass++) {
    for (let k = 0; k < 330; k++) {
      const t = pen.random();
      const v = pen.between(-1, 1) * (1 - pass * 0.14);
      const [x, y] = body.at(t, v * 0.9);
      const splay = t < 0.1 ? 0.7 : t > 0.9 ? -0.7 : 0; // forwards at the head, backwards at the tail
      const angle = body.angle(t) + Math.PI / 2 * v + splay * (v < 0 ? -1 : 1) + pen.jitter(0.45);
      const where = t + pen.jitter(0.04); // so the bands have ragged edges
      const inRust = where > 0.33 && where < 0.74;
      const length = pen.between(0.045, 0.078);
      const colour = (inRust ? rust : black)[k % 4];
      pen.hair(x, y, angle, length, colour, 0.95, pen.jitter(0.3), pen.ink || !inRust ? 0.9 : 0.28);
    }
  }
  const [x, y] = body.at(1, -0.1);
  pen.ball(x + 0.014, y, 0.036, 0.042, '#1d181b', { shade: 0.012 });
  pen.shine(oval(x + 0.012, y + 0.02, 0.009), 0.7);
  for (let k = 0; k < 14; k++) pen.hair(x + pen.jitter(0.02), y + 0.03, pen.between(0.4, 2), 0.05, '#2a2427', 0.9);
}
