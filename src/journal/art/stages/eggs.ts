// Insect eggs through a magnifying glass, drawn in the margin so that they are shown both at their true size on the
// plant and close enough to know.

import { ell, mix, type Point } from '../pen.ts';
import type { Drawing, Hand } from './hand.ts';
import { area, circle, INK, oval, toward } from './paths.ts';
import { CABBAGE, MILKWEED, WILLOW } from './plants.ts';

/** The glass, `r` in radius: a ring joined by a line to the spot it enlarges. `draw` works in units of the radius. */
export function lens(
  pen: Hand,
  x: number,
  y: number,
  r: number,
  spot: Point,
  draw: Drawing,
  background = '#eef0d4',
): void {
  const direction = Math.atan2(spot[1] - y, spot[0] - x);
  pen.stroke([toward(x, y, direction, r), spot], 0.8, INK, 0.7, { lift: 0 });
  pen.stroke(circle(...spot, 0.026, 8), 0.7, INK, 0.7, { closed: true });
  const glass = oval(x, y, r);
  pen.clear(glass);
  if (pen.ink) pen.tint(glass, background, 0.5);
  pen.clip(glass, () => pen.at(x, y, r, 0, draw));
  pen.stroke(circle(x, y, r, 12), 1.25, INK, 0.9, { closed: true });
  pen.stroke(circle(x, y, r + 0.012, 12), 0.6, INK, 0.5, { closed: true });
}

/** Colour the whole glass, for eggs in soil, water or wood. */
export const fillGlass = (pen: Hand, colour: string, strength: number) =>
  pen.tint(area([[-1.2, 1.2], [1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]), colour, strength);

/** The surface an egg stands on: a piece of leaf with a few veins. */
function ground(pen: Hand, colour: string, y: number): void {
  const surface: Point[] = [[-1.2, y], [-0.4, y + 0.05], [0.4, y - 0.02], [1.2, y + 0.05]];
  const leaf = area([...surface, [1.2, -1.3], [-1.2, -1.3]]);
  pen.tint(leaf, colour, 0.85);
  pen.clip(leaf, () => {
    for (const x of [-0.7, -0.1, 0.5]) {
      pen.stroke([[x, -1.1], [x + 0.12, -0.75], [x + 0.34, y]], 1, mix(colour, '#fffbe0', 0.5), 0.7);
    }
  });
  pen.stroke(surface, 1, INK, 0.85);
}

/** Each egg as the lens shows it: the glass is 1 in radius. */
export const EGGS = {
  /** Ribbed, like a tiny lemon squeezer. */
  monarch(pen: Hand) {
    ground(pen, MILKWEED, -0.5);
    const egg = pen.solid([
      [-0.27, -0.52], [-0.34, -0.3], [-0.35, -0.02], [-0.28, 0.28], [-0.13, 0.52], [0, 0.6], [0.13, 0.52], [0.28, 0.28],
      [0.35, -0.02], [0.34, -0.3], [0.27, -0.52],
    ], '#f4ecc6', { shade: 0.06, weight: 1.3 });
    pen.clip(egg, () => {
      for (let k = -6; k <= 6; k++) {
        const f = Math.sin(k / 6.6 * Math.PI / 2);
        pen.stroke([[f * 0.29, -0.56], [f * 0.36, -0.05], [f * 0.2, 0.42], [f * 0.03, 0.6]], 0.9, '#a58c4c', 0.75);
      }
      for (let r = 0; r < 15; r++) {
        pen.stroke([
          [-0.36, -0.44 + r * 0.068], [0, -0.48 + r * 0.068], [0.36, -0.44 + r * 0.068],
        ], 0.4, '#a58c4c', 0.4);
      }
    });
    pen.shine(ell(-0.15, 0.08, 0.04, 0.2, -0.12), 0.75);
  },
  /** Smooth and round. */
  globe:
    (colour: string, leaf: string): Drawing =>
    (pen) => {
      ground(pen, leaf, -0.46);
      pen.ball(0, -0.02, 0.47, 0.45, colour, { shade: 0.08, weight: 1.3 });
      pen.mist(-0.14, 0.12, 0.2, 0.18, '#ffffff', 0.6, true);
      pen.shine(oval(-0.17, 0.17, 0.09, 0.06, -0.5), 0.85);
      pen.stroke([[-0.24, -0.42], [0, -0.47], [0.24, -0.42]], 1.2, INK, 0.6);
    },
  /** Honeycombed, with short hairs. */
  pitted(pen: Hand) {
    ground(pen, WILLOW, -0.46);
    const egg = pen.ball(0, -0.02, 0.46, 0.46, '#b9c98c', { shade: 0.08, weight: 1.3 });
    pen.clip(egg, () => {
      for (let r = -5; r <= 5; r++) {
        for (let k = -5; k <= 5; k++) {
          const a = k * 0.3 + (r & 1) * 0.15;
          const b = r * 0.28;
          const x = Math.sin(a) * Math.cos(b) * 0.46;
          const y = Math.sin(b) * 0.46 - 0.02;
          const f = Math.cos(a) * Math.cos(b);
          if (f < 0.12) continue;
          pen.dab(oval(x, y, 0.05 * f + 0.008, 0.05 * Math.cos(b) + 0.006), '#7f9258', 0.75);
          pen.stroke([[x - 0.05 * f, y], [x, y + 0.048], [x + 0.05 * f, y]], 0.5, INK, 0.5);
        }
      }
    });
    for (let k = 0; k < 40; k++) {
      const angle = k / 40 * 6.283;
      pen.hair(Math.cos(angle) * 0.46, Math.sin(angle) * 0.46 - 0.02, angle, 0.06, '#5f6b3c', 0.7);
    }
    pen.mist(-0.15, 0.15, 0.2, 0.2, '#fbffe6', 0.5, true);
  },
  /** The cabbage white's: tall, ribbed, on end. */
  white(pen: Hand) {
    ground(pen, CABBAGE, -0.6);
    const egg = pen.solid([
      [-0.17, -0.6], [-0.24, -0.35], [-0.24, -0.05], [-0.17, 0.3], [-0.07, 0.58], [0, 0.63], [0.07, 0.58], [0.17, 0.3],
      [0.24, -0.05], [0.24, -0.35], [0.17, -0.6],
    ], '#f0cf52', { shade: 0.06, weight: 1.3 });
    pen.clip(egg, () => {
      for (let k = -3; k <= 3; k++) {
        const f = Math.sin(k / 3.6 * Math.PI / 2);
        pen.stroke([[f * 0.2, -0.62], [f * 0.25, -0.15], [f * 0.13, 0.4], [f * 0.04, 0.62]], 1.1, '#9c7a1c', 0.75);
      }
      for (let r = 0; r < 18; r++) {
        pen.stroke([
          [-0.25, -0.54 + r * 0.062], [0, -0.57 + r * 0.062], [0.25, -0.54 + r * 0.062],
        ], 0.35, '#9c7a1c', 0.4);
      }
    });
    pen.shine(ell(-0.1, -0.05, 0.025, 0.2, -0.05), 0.8);
  },
  /** A few speckled eggs side by side. */
  row:
    (colour: string, speck: string, leaf: string, count: number): Drawing =>
    (pen) => {
      ground(pen, leaf, -0.32);
      for (let k = 0; k < count; k++) {
        const x = (k - (count - 1) / 2) * 0.47;
        const egg = pen.ball(
          x, -0.12 + (k % 2) * 0.05, 0.255, 0.215, colour, { shade: 0.05, weight: 1.2, turn: pen.jitter(0.2) },
        );
        pen.clip(egg, () => {
          for (let q = 0; q < 34; q++) {
            pen.dab(
              oval(
                x + pen.jitter(0.26), -0.1 + pen.jitter(0.22), pen.between(0.012, 0.035), pen.between(0.01, 0.022),
                pen.jitter(1),
              ),
              speck, 0.75,
            );
          }
          pen.mist(x - 0.07, 0, 0.1, 0.08, '#fffdf0', 0.6, true);
        });
      }
    },
  /** A patch of small round eggs. */
  patch:
    (colour: string, leaf: string): Drawing =>
    (pen) => {
      ground(pen, leaf, 0.5);
      for (let r = 0; r < 5; r++) {
        for (let k = 0; k < 6; k++) {
          const x = -0.62 + k * 0.25 + (r % 2) * 0.125;
          const y = 0.32 - r * 0.21;
          if (Math.hypot(x, y + 0.08) > 0.74) continue;
          pen.ball(x + pen.jitter(0.015), y + pen.jitter(0.015), 0.118, 0.112, colour, { shade: 0.02, weight: 0.9 });
          pen.shine(oval(x - 0.035, y + 0.04, 0.03, 0.02), 0.8);
        }
      }
    },
  /** Upright, like a pack of small lemons. */
  stood(pen: Hand) {
    ground(pen, '#9dbb62', -0.55);
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < 6 - (r % 2); k++) {
        const x = -0.6 + k * 0.24 + (r % 2) * 0.12;
        const y = -0.14 - r * 0.18;
        const t = x * 0.1;
        const points: Point[] = [
          [x - 0.08, y - 0.3], [x - 0.118, y - 0.05], [x - 0.095 + t, y + 0.18], [x + t, y + 0.28],
          [x + 0.095 + t, y + 0.18], [x + 0.115, y - 0.05], [x + 0.08, y - 0.3],
        ];
        pen.solid(points, r === 1 ? '#f0c03c' : '#f3cb52', { shade: 0.025, weight: 1 });
        pen.shine(ell(x - 0.045 + t * 0.5, y + 0.08, 0.016, 0.09, -0.05), 0.7);
      }
    }
  },
  /** Round and pale in the dark soil, with a faint glow. */
  soil(pen: Hand) {
    fillGlass(pen, '#6f5440', 0.8);
    for (let k = 0; k < 90; k++) {
      pen.dab(
        oval(pen.jitter(1), pen.jitter(1), pen.between(0.015, 0.06), pen.between(0.012, 0.04), pen.jitter(1.5)),
        k % 3 ? '#4a3527' : '#a98a68', 0.65,
      );
    }
    for (const [x, y] of [
      [-0.4, 0.2], [-0.08, 0.34], [0.27, 0.24], [-0.24, -0.12], [0.1, -0.04], [0.42, -0.12], [-0.05, -0.4],
      [0.3, -0.44], [-0.46, -0.4],
    ] as const) {
      if (pen.ink) pen.mist(x, y, 0.24, 0.24, '#d8e878', 0.4);
      pen.ball(x, y, 0.145, 0.14, '#f3ecca', { shade: 0.035, weight: 1 });
      pen.shine(oval(x - 0.045, y + 0.05, 0.035, 0.022), 0.85);
    }
  },
  /** Each in its own coat of jelly. */
  pond(pen: Hand) {
    fillGlass(pen, '#8fb5a4', 0.5);
    for (let k = 0; k < 7; k++) {
      const x = -0.9 + k * 0.3;
      pen.stroke([[x, -1], [x + 0.16, -0.3], [x - 0.06, 0.3], [x + 0.12, 0.95]], 1.6, '#6d8f4a', 0.7);
    }
    for (const [x, y, angle] of [
      [-0.42, 0.3, 0.4], [-0.12, 0.42, -0.3], [0.2, 0.3, 0.9], [0.46, 0.16, 0.1], [-0.3, 0.02, -0.5], [0.02, 0.08, 0.5],
      [0.3, -0.12, -0.2], [-0.46, -0.28, 0.7], [-0.12, -0.26, 0], [0.14, -0.44, 0.8],
    ] as const) {
      pen.ball(x, y, 0.19, 0.155, '#e9efd8', { turn: angle, shade: 0.01, weight: 0.5, strength: 0.55 });
      pen.ball(x, y, 0.115, 0.085, '#cfa765', { turn: angle, shade: 0.025, weight: 0.9 });
      pen.shine(oval(x - 0.03, y + 0.03, 0.03, 0.015), 0.8);
    }
  },
};
