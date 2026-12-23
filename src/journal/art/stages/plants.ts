// Leaves, stems and grass for the stage drawings: quiet, so that the animal stays first.

import { mix, type Point } from '../pen.ts';
import type { Hand, SolidStyle } from './hand.ts';
import { area, everyNth, INK, oval, poly, type Ribbon, ribbon, SIDES, toward } from './paths.ts';

export const MILKWEED = '#8db878';
export const CHERRY = '#7fa650';
export const WILLOW = '#93b55a';
export const CABBAGE = '#9dc0a4';
export const BIRCH = '#8fb553';
export const DILL = '#8fb35c';
export const PLANTAIN = '#8aae5a';

interface LeafStyle {
  /** Where along the leaf it is widest. */
  peak?: number;
  /** How bluntly it ends. */
  blunt?: number;
  /** Pairs of side veins. */
  veins?: number;
  /** Colour of the midrib and veins. */
  rib?: string;
  /** Size of the saw edge. */
  teeth?: number;
  /** How far the edge ripples. */
  wave?: number;
  /** Width of the shadow along the edge. */
  shade?: number;
  /** How far each vein runs towards the tip. */
  slant?: number;
  /** Extra shadow on the lower half. */
  under?: number;
  /** Bites, each at a place on the leaf. One past 0.8 takes the whole tip. */
  eaten?: readonly (readonly [t: number, v: number, radius: number])[];
}

/** A leaf along `points`, from its stalk to its tip, `wide` from midrib to edge. */
export function leaf(pen: Hand, points: readonly Point[], wide: number, colour: string, style: LeafStyle = {}): Ribbon {
  const { peak = 0.4, blunt = 0.75, veins = 7, teeth = 0, wave = 0, shade = 0.018, slant = 0.16, under = 0 } = style;
  const { rib = mix(colour, '#fffbe0', 0.55), eaten = [] } = style;
  const browned = mix(colour, '#5a4020', 0.55);
  const profile = (t: number) => {
    const quarter = t < peak
      ? Math.sin(t / peak * Math.PI / 2)
      : Math.cos((t - peak) / (1 - peak) * Math.PI / 2);
    return Math.max(0.0008, wide * quarter ** blunt);
  };
  const blade = ribbon(points, profile);

  const steps = teeth ? 34 : 18;
  const tipGone = eaten.some(([t]) => t > 0.8);
  const end = tipGone ? 0.77 : 1;
  const edge = (side: number) => Array.from({ length: steps + 1 }, (_, k) => {
    const tooth = teeth && k && k < steps ? (k % 2 ? teeth : -teeth) : 0;
    return blade.at(k / steps * end, side * (1 + tooth + wave * Math.sin(k * 1.9 + side)));
  });
  // Where the tip was: two round bites side by side.
  const cut = tipGone
    ? Array.from({ length: 25 }, (_, k) => {
      const v = 1 - k / 12;
      return blade.at(end + 0.07 * (1 - Math.abs(Math.cos(v * Math.PI)) ** 0.7), v);
    })
    : [];
  const rim = [...edge(1), ...cut, ...edge(-1).reverse().slice(tipGone ? 0 : 1, -1)];
  const outline = teeth || tipGone ? poly(rim) : area(rim);

  pen.clear(outline);
  pen.tint(outline, colour, pen.ink ? 0.88 : 0.6);
  pen.clip(outline, () => {
    pen.tint(blade.band(0, 1, -1.3, 0), mix(colour, '#24405a', 0.5), 0.2 + under);
    pen.round(outline, colour, shade);
    for (let k = 1; k <= veins; k++) {
      for (const side of SIDES) {
        const t = k / (veins + 1.4) * 0.92;
        const vein = (shift: number, reach: number) => [
          blade.at(t + shift, 0),
          blade.at(t + slant * 0.5 + shift, 0.42 * side),
          blade.at(Math.min(0.99, t + slant + shift), reach * side),
        ];
        pen.stroke(vein(0, 0.97), 0.8, rib, pen.ink ? 0.8 : 0.5);
        if (pen.ink) pen.stroke(vein(0.012, 0.95), 0.4, mix(colour, '#1b2a20', 0.6), 0.45); // its shadow
      }
    }
    pen.stroke(blade.side(0, 0, 0.98, 8), 2.6, rib, pen.ink ? 0.95 : 0.7, { lift: 0.8 });
    if (pen.ink) pen.stroke(blade.side(-0.03, 0, 0.98, 8), 0.6, mix(colour, '#1b2a20', 0.65), 0.6);
  });
  pen.stroke(rim, 0.95, INK, 0.82, { closed: true });
  if (tipGone) pen.clip(outline, () => pen.stroke(cut, 3.4, browned, 0.95, { lift: 0 }));
  for (const [t, v, r] of eaten) if (t <= 0.8) bite(pen, blade, t, v, r, browned);
  return blade;
}

/** A hole or a missing bite: shows bare paper, with a thin browned rim. */
function bite(pen: Hand, blade: Ribbon, t: number, v: number, radius: number, browned: string): void {
  const [x, y] = blade.at(t, v);
  const points = Array.from({ length: 9 }, (_, k) =>
    toward(x, y, k / 9 * 2 * Math.PI, radius * pen.between(0.75, 1.15)));
  pen.clip(poly(blade.outline()), () => pen.stroke(points, 3.2, browned, 0.95, { closed: true, lift: 0 }));
  pen.clear(area(points));
}

/** A stem along `points`, `from` wide at its start and `to` at its end. */
export function stem(
  pen: Hand, points: readonly Point[], from: number, to: number, colour: string, style: SolidStyle = {},
): Ribbon {
  const body = ribbon(points, (t) => (from + (to - from) * t) / 2);
  pen.solid(everyNth(body.outline(), 4), colour, { shade: from * 0.5, weight: 0.9, ...style });
  return body;
}

/** A woody twig with fine grain and pale specks. */
export function twig(pen: Hand, points: readonly Point[], from: number, to: number, colour: string): void {
  const body = stem(pen, points, from, to, colour, { weight: 1.1 });
  pen.clip(area(everyNth(body.outline(), 4)), () => {
    for (let k = 0; k < 5; k++) {
      const groove = body.side(-0.7 + k * 0.35, pen.between(0, 0.3), pen.between(0.6, 1), 8);
      pen.stroke(groove, 0.5, mix(colour, INK, 0.6), 0.5);
    }
    for (let k = 0; k < 26; k++) {
      const [x, y] = body.at(pen.random(), pen.jitter(0.8));
      pen.dab(oval(x, y, 0.005, 0.0035, body.angle(0.5)), mix(colour, '#fff0d8', 0.6), 0.85);
    }
  });
}

/** Dill or wild carrot: threads that fork, and fork again (`fine`). */
function frond(pen: Hand, x: number, y: number, angle: number, length: number, colour = '#7da44a', fine = false): void {
  const tip = toward(x, y, angle, length);
  const bend: Point = [
    x + Math.cos(angle + 0.06) * length * 0.5,
    y + Math.sin(angle + 0.06) * length * 0.5,
  ];
  pen.stroke([[x, y], bend, tip], fine ? 1.1 : 1.7, mix(colour, '#2a4020', 0.35), 0.85);
  const forks = fine ? 5 : 7;
  for (let k = 1; k <= forks; k++) {
    for (const side of SIDES) {
      const t = k / forks;
      const branch = length * (fine ? 0.42 : 0.44) * (1.12 - t * 0.75);
      const heading = angle + side * (0.75 - t * 0.35) + pen.jitter(0.1);
      const from: Point = [x + (tip[0] - x) * t, y + (tip[1] - y) * t];
      if (fine) {
        const shade = k % 2 ? colour : mix(colour, '#33501f', 0.35);
        pen.hair(...from, heading, branch * 1.25, shade, 1.15, pen.jitter(0.3), 0.95);
      } else frond(pen, ...from, heading, branch, k % 2 ? colour : mix(colour, '#c4d86a', 0.4), true);
    }
  }
}

const GRASSES = ['#8fb060', '#7ea355', '#a9bf6c'] as const;

/** Grass blades from a line of ground. */
export function grass(pen: Hand, x0: number, x1: number, y: number, blades: number, height: number): void {
  for (let k = 0; k < blades; k++) {
    const colour = GRASSES[k % GRASSES.length]!;
    const x = pen.between(x0, x1);
    const h = height * pen.between(0.5, 1.1);
    const lean = pen.jitter(0.35) * h;
    const points: Point[] = [[x, y], [x + lean * 0.3, y + h * 0.55], [x + lean, y + h]];
    const blade = ribbon(points, (t) => 0.0062 * (1 - t) ** 0.6 + 0.0006);
    pen.tint(area(everyNth(blade.outline(), 8)), colour, 0.85);
    pen.stroke(points, 0.7, mix(colour, INK, 0.6), 0.75);
  }
}

// The plants each species needs.

export const milkweedLeaf = (pen: Hand, points: readonly Point[], wide: number, style: LeafStyle = {}) =>
  leaf(pen, points, wide, MILKWEED, { peak: 0.45, blunt: 0.7, veins: 9, rib: '#ead9c4', slant: 0.1, ...style });

export const cherryLeaf = (pen: Hand, points: readonly Point[], wide: number, style: LeafStyle = {}) =>
  leaf(pen, points, wide, CHERRY, { peak: 0.42, blunt: 0.8, veins: 8, teeth: 0.035, ...style });

export const willowLeaf = (pen: Hand, points: readonly Point[], wide: number, style: LeafStyle = {}) =>
  leaf(pen, points, wide, WILLOW, { peak: 0.38, blunt: 0.9, veins: 9, slant: 0.14, ...style });

export const birchLeaf = (pen: Hand, points: readonly Point[], wide: number, style: LeafStyle = {}) =>
  leaf(pen, points, wide, BIRCH, { peak: 0.3, blunt: 0.95, veins: 7, teeth: 0.07, slant: 0.22, ...style });

export const cabbageLeaf = (pen: Hand, points: readonly Point[], wide: number, style: LeafStyle = {}) =>
  leaf(pen, points, wide, CABBAGE, {
    peak: 0.55, blunt: 0.55, veins: 6, wave: 0.07, rib: '#eef3dc', slant: 0.24, shade: 0.026, ...style,
  });

/** The leaf that aphids, and so lady beetles, live on. */
export const aphidLeaf = (pen: Hand, points: readonly Point[], wide: number) =>
  leaf(pen, points, wide, '#94b85e', { peak: 0.42, blunt: 0.75, veins: 7, slant: 0.2, teeth: 0.02 });

/** A leaf given by where it starts, which way it points and how long it is, a little arched. */
const arched = (x: number, y: number, angle: number, length: number, arch: number): Point[] => [
  [x, y],
  [x + Math.cos(angle) * length * 0.5, y + Math.sin(angle) * length * 0.5 + arch],
  toward(x, y, angle, length),
];

export const plantainLeaf = (
  pen: Hand, x: number, y: number, angle: number, length: number, wide: number, style: LeafStyle = {},
) =>
  leaf(pen, arched(x, y, angle, length, 0.02), wide, PLANTAIN, {
    peak: 0.5, blunt: 0.7, veins: 4, slant: 0.4, ...style,
  });

/** A dry leaf on the ground. */
export const fallenLeaf = (pen: Hand, x: number, y: number, angle: number, length: number, colour: string) =>
  leaf(pen, arched(x, y, angle, length, 0.015), length * 0.24, colour, {
    peak: 0.45, blunt: 0.8, veins: 7, rib: mix(colour, '#4a2d1c', 0.5), teeth: 0.03,
  });

export function oakLeaf(pen: Hand, points: readonly Point[], wide: number): void {
  const colour = '#85a850';
  const vein = '#d9e2a0';
  const lobe = (t: number) => 0.62 + 0.38 * Math.sin(t * Math.PI * 9 - 1.2);
  const halfWidth = (t: number) => {
    if (t < 0.1) return Math.max(0.004, wide * 0.16); // the stalk
    const leafShape = Math.sin(Math.PI * Math.min(1, (t - 0.04) / 0.98)) ** 0.55;
    return Math.max(0.004, wide * (leafShape * (0.55 + 0.45 * Math.min(1, t * 1.6)) * lobe(t)));
  };
  const blade = ribbon(points, halfWidth);
  const rim = everyNth(blade.outline(), 2);
  const outline = poly(rim);
  pen.clear(outline);
  pen.tint(outline, colour);
  pen.clip(outline, () => {
    pen.tint(blade.band(0, 1, -1.3, 0), '#4a7a4a', 0.25);
    pen.round(outline, colour, 0.03);
    for (let k = 1; k < 5; k++) {
      for (const side of SIDES) {
        const t = k * 0.2;
        const rib = [blade.at(t - 0.08, 0), blade.at(t + 0.02, 0.5 * side), blade.at(t + 0.08, 0.92 * side)];
        pen.stroke(rib, 0.9, vein, 0.75);
      }
    }
    pen.stroke(blade.side(0, 0, 0.98, 8), 2.4, vein, 0.9, { lift: 0.8 });
  });
  pen.stroke(rim, 1, INK, 0.85, { closed: true });
}

export function milkweedStem(pen: Hand, x: number): void {
  stem(pen, [[x + 0.02, -0.53], [x - 0.01, 0], [x + 0.02, 0.52]], 0.042, 0.03, '#a3bb7a');
}

export function dillPlant(pen: Hand, x: number, fronds: number): void {
  for (let k = 0; k < fronds; k++) frond(pen, x, -0.42 + k * 0.2, k % 2 ? 0.75 : Math.PI - 0.75, 0.28);
  stem(pen, [[x + 0.01, -0.53], [x - 0.008, 0], [x + 0.01, 0.52]], 0.03, 0.02, DILL);
}

/** A willow twig right across the sheet. */
export const willowTwig = (pen: Hand, y: number) =>
  twig(pen, [[-0.52, y - 0.04], [-0.2, y + 0.01], [0.15, y + 0.02], [0.52, y + 0.09]], 0.042, 0.03, '#96784a');

/** The dry stem a mantis lays on, with two side shoots. */
export function mantisStem(pen: Hand, x = 0): void {
  const colour = '#a58a5c';
  stem(pen, [[x - 0.12, -0.52], [x - 0.06, -0.2], [x - 0.02, 0.16], [x + 0.05, 0.52]], 0.036, 0.024, colour);
  for (const [root, y, side] of [[x - 0.088, -0.34, -1], [x + 0.026, 0.38, 1]] as const) {
    stem(pen, [[root, y], [root + 0.12 * side, y + 0.08], [root + 0.2 * side, y + 0.1]], 0.014, 0.006, colour);
  }
}

/** Grass and one leaning stem, for a young mantis to hunt on. */
export function tallGrass(pen: Hand): void {
  pen.mist(0, -0.4, 0.45, 0.1, '#a9bf6c', 0.4);
  grass(pen, -0.42, 0.42, -0.44, 26, 0.5);
  stem(pen, [[-0.52, -0.26], [-0.1, -0.18], [0.5, 0.06]], 0.026, 0.016, '#93b05c');
  leaf(pen, [[-0.3, -0.23], [-0.4, -0.02], [-0.44, 0.2]], 0.04, WILLOW, { veins: 4 });
  leaf(pen, [[0.3, -0.03], [0.42, -0.18], [0.5, -0.36]], 0.04, WILLOW, { veins: 4 });
}
