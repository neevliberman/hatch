// Chrysalises, pupae and egg cases.

import { ell, mix, type Point } from '../pen.ts';
import type { Hand } from './hand.ts';
import { area, INK, oval, SIDES } from './paths.ts';

// A chrysalis hung by its tail. The frame is 1 unit: the tail at the top (0, 0.5), the head at the bottom.
const HANGING = {
  monarch(pen: Hand) {
    const points: Point[] = [
      [0, 0.47], [0.09, 0.43], [0.2, 0.3], [0.24, 0.2], [0.235, 0.08], [0.21, -0.14], [0.14, -0.36], [0.05, -0.47],
      [-0.05, -0.47], [-0.15, -0.36], [-0.22, -0.14], [-0.245, 0.08], [-0.245, 0.2], [-0.2, 0.3], [-0.09, 0.43],
    ];
    const vein = '#3f7f5c';
    const gold = '#e9b93a';
    const shell = pen.solid(points, '#8fcf9c', { shade: 0.05, weight: 1.2 });
    pen.clip(shell, () => {
      pen.mist(-0.1, 0.12, 0.1, 0.3, '#effbe2', 0.6, true);
      for (let k = 0; k < 3; k++) {
        pen.stroke([[-0.2, 0.36 - k * 0.05], [0, 0.33 - k * 0.05], [0.2, 0.36 - k * 0.05]], 0.7, vein, 0.5);
      }
      pen.stroke([[-0.2, 0.02], [-0.08, -0.12], [-0.04, -0.44]], 0.8, vein, 0.55);
      pen.stroke([[0.2, 0.02], [0.09, -0.12], [0.05, -0.44]], 0.8, vein, 0.55);
      for (const side of SIDES) {
        for (let k = 0; k < 3; k++) {
          pen.stroke([
            [0.21 * side, -0.02 - k * 0.05], [(0.13 - k * 0.02) * side, -0.14 - k * 0.05],
            [(0.09 - k * 0.01) * side, -0.4],
          ], 0.5, vein, 0.4);
        }
      }
      pen.stroke([
        [-0.26, 0.235], [-0.12, 0.205], [0, 0.198], [0.12, 0.205], [0.26, 0.235],
      ], 3.6, '#241f22', 0.95, { lift: 0 });
    });
    for (let k = 0; k < 11; k++) {
      const x = -0.22 + k * 0.044;
      const y = 0.222 + x * x * 0.45 - 0.012;
      pen.dab(oval(x, y + 0.016, 0.013, 0.012), gold);
      pen.shine(oval(x - 0.003, y + 0.02, 0.004), 0.9);
    }
    for (const [x, y] of [
      [-0.12, -0.33], [0.11, -0.33], [-0.05, -0.42], [0.05, -0.42], [-0.17, -0.08], [0.17, -0.08],
    ] as const) {
      pen.dab(oval(x, y, 0.014), gold);
      pen.shine(oval(x - 0.003, y + 0.004, 0.005), 0.9);
    }
    pen.shine(ell(-0.13, 0.02, 0.025, 0.16, -0.05), 0.6);
  },
  cloak(pen: Hand) {
    const points: Point[] = [
      [0, 0.5], [0.05, 0.42], [0.1, 0.34], [0.17, 0.28], [0.15, 0.2], [0.22, 0.12], [0.17, 0.04], [0.2, -0.03],
      [0.1, -0.02], [0.14, -0.14], [0.24, -0.18], [0.15, -0.26], [0.13, -0.38], [0.1, -0.5], [0.05, -0.39],
      [-0.04, -0.4], [-0.09, -0.5], [-0.12, -0.36], [-0.16, -0.2], [-0.17, 0], [-0.14, 0.2], [-0.08, 0.36],
      [-0.03, 0.44],
    ];
    const shell = pen.solid(points, '#b39a86', { shade: 0.045, weight: 1.2 });
    pen.clip(shell, () => {
      pen.stroke([[-0.16, 0.02], [-0.02, -0.06], [0.05, -0.36]], 1, INK, 0.6);
      for (let k = 0; k < 4; k++) {
        pen.stroke([[-0.13 + k * 0.025, -0.02], [-0.07 + k * 0.03, -0.18], [-0.02 + k * 0.02, -0.36]], 0.6, INK, 0.45);
      }
      for (let k = 0; k < 7; k++) {
        pen.stroke([[-0.17, 0.38 - k * 0.055], [0, 0.35 - k * 0.055], [0.2, 0.38 - k * 0.055]], 0.7, INK, 0.5);
      }
      for (let k = 0; k < 40; k++) pen.dab(oval(pen.jitter(0.2), pen.jitter(0.45), 0.008, 0.006), '#6f5a4c', 0.7);
      pen.mist(-0.08, 0.1, 0.08, 0.3, '#e8dccb', 0.5, true);
    });
    for (const [x, y] of [[0.17, 0.28], [0.22, 0.12], [0.2, -0.03], [0.24, -0.18]] as const) {
      pen.dab(oval(x - 0.008, y, 0.018, 0.012), '#c4573c');
    }
  },
  /** The round keel on its back is the family's mark. */
  viceroy(pen: Hand) {
    const points: Point[] = [
      [0, 0.48], [0.05, 0.4], [0.12, 0.32], [0.17, 0.2], [0.15, 0.1], [0.25, 0.06], [0.33, -0.03], [0.28, -0.12],
      [0.14, -0.1], [0.16, -0.24], [0.12, -0.38], [0.03, -0.47], [-0.07, -0.4], [-0.15, -0.22], [-0.17, 0],
      [-0.13, 0.2], [-0.06, 0.38],
    ];
    const shell = pen.solid(points, '#6d543f', { shade: 0.045, weight: 1.2 });
    pen.clip(shell, () => {
      pen.tint(area([[-0.2, 0.12], [0.2, 0.06], [0.2, 0.2], [0.1, 0.5], [-0.1, 0.5]]), '#e9dcc6', 0.85);
      pen.tint(area([[-0.2, -0.14], [-0.06, -0.12], [-0.02, -0.5], [-0.2, -0.5]]), '#cdb595', 0.7);
      for (let k = 0; k < 6; k++) {
        pen.stroke([[-0.17, 0.36 - k * 0.055], [0, 0.33 - k * 0.055], [0.2, 0.36 - k * 0.055]], 0.7, INK, 0.5);
      }
      pen.stroke([[-0.16, 0.03], [0, -0.08], [0.05, -0.42]], 1, INK, 0.6);
      for (let k = 0; k < 3; k++) {
        pen.stroke([[-0.12 + k * 0.03, -0.04], [-0.06 + k * 0.025, -0.2], [-0.01 + k * 0.015, -0.4]], 0.6, INK, 0.45);
      }
      for (let k = 0; k < 24; k++) {
        pen.dab(oval(pen.jitter(0.18), pen.jitter(0.45), 0.012, 0.008), k % 2 ? '#3f2e24' : '#f2e8d4', 0.7);
      }
    });
    pen.shine(ell(0.2, 0.02, 0.06, 0.014, -0.4), 0.5);
  },
};

/** A pad of silk. */
export function silk(pen: Hand, x: number, y: number, r: number): void {
  pen.ball(x, y, r * 1.4, r * 0.8, '#f6eed8', { weight: 0.7, shade: 0.004 });
  for (let k = 0; k < 12; k++) {
    pen.hair(x + pen.jitter(r * 1.3), y + pen.jitter(r * 0.5), pen.between(0, 6.28), r * 0.9, '#a89878', 0.6);
  }
}

/** Hang one up by its tail at (x, y). */
export function hangCase(pen: Hand, kind: keyof typeof HANGING, x: number, y: number, size: number): void {
  silk(pen, x, y + 0.01, 0.026);
  pen.at(x, y - size * 0.5, size, 0, () => {
    pen.stroke([[0, 0.54], [0, 0.46]], 3.4);
    HANGING[kind](pen);
  });
}

/** Chrysalises held upright by the tail and a thread around the waist. The frame is 1 unit: the tail at -x, the back
 *  on +y. */
const SLUNG = {
  swallowtail: [
    [-0.47, -0.05], [-0.4, 0.05], [-0.22, 0.13], [-0.02, 0.125], [0.09, 0.17], [0.19, 0.12], [0.34, 0.14], [0.49, 0.14],
    [0.42, 0.03], [0.46, -0.08], [0.3, -0.12], [0.1, -0.17], [-0.14, -0.15], [-0.34, -0.11],
  ],
  white: [
    [-0.46, -0.03], [-0.36, 0.05], [-0.2, 0.08], [-0.12, 0.16], [-0.02, 0.1], [0.1, 0.18], [0.2, 0.1], [0.36, 0.06],
    [0.5, 0.02], [0.38, -0.06], [0.2, -0.12], [0, -0.13], [-0.2, -0.1], [-0.36, -0.08],
  ],
} satisfies Record<string, Point[]>;

interface SlungLook {
  kind: keyof typeof SLUNG;
  colour: string;
  /** Colour of the wing that shows through. */
  wing: string;
  spots: string;
}

/** One in its place, with the pad of silk at its tail. */
interface Slung {
  /** A place on it, in the sheet's units: for the thread, which goes around its waist. */
  at(across: number, up: number): Point;
  /** Draw more on it, clipped to its outline, in its own frame. */
  detail(draw: () => void): void;
}

export function slungCase(pen: Hand, x: number, y: number, size: number, turn: number, look: SlungLook): Slung {
  const points = SLUNG[look.kind];
  const at = (across: number, up: number): Point => [
    x + (Math.cos(turn) * across - Math.sin(turn) * up) * size,
    y + (Math.sin(turn) * across + Math.cos(turn) * up) * size,
  ];
  silk(pen, ...at(-0.48, -0.05), 0.024);
  pen.at(x, y, size, turn, () => slungShell(pen, points, look));
  return { at, detail: (draw) => pen.at(x, y, size, turn, () => pen.clip(area(points), draw)) };
}

function slungShell(pen: Hand, points: readonly Point[], { colour, wing, spots }: SlungLook): void {
  const line = mix(colour, INK, 0.6);
  const shell = pen.solid(points, colour, { shade: 0.045, weight: 1.25 });
  pen.clip(shell, () => {
    // The rings of the abdomen, each with two spots.
    for (let k = 0; k < 6; k++) {
      const x = -0.38 + k * 0.065;
      pen.stroke([[x, 0.2], [x + 0.02, 0], [x, -0.2]], 0.8, line, 0.6);
      pen.dab(oval(x + 0.03, 0.07, 0.014, 0.011), spots);
      pen.dab(oval(x + 0.03, 0, 0.009), spots, 0.8);
    }
    // The folded wing and its veins.
    const fold: Point[] = [[0.34, 0], [0.12, 0.035], [-0.05, -0.03], [-0.11, -0.12], [0.06, -0.2], [0.32, -0.14]];
    pen.tint(area(fold), wing, 0.55);
    pen.stroke(fold, 0.9, line, 0.8, { closed: true });
    for (let k = 0; k < 4; k++) {
      pen.stroke([[0.27, -0.03 - k * 0.024], [0.1, -0.02 - k * 0.034], [-0.05, -0.07 - k * 0.02]], 0.5, line, 0.55);
    }
    pen.stroke([[0.42, 0.02], [0.2, 0.07], [0, 0.08]], 0.8, line, 0.7);
    pen.mist(-0.05, 0.1, 0.3, 0.05, '#fffbe8', 0.5, true);
  });
}

/** The thread that holds one, from the stem over its back. */
export function waistThread(pen: Hand, from: Point, over: Point, to: Point): void {
  const thread = [from, over, to];
  pen.stroke(thread, 1.7, '#fffaf0', 1, { lift: 0 });
  if (pen.ink) pen.stroke(thread.map(([x, y]): Point => [x, y - 0.006]), 0.6, INK, 0.7, { lift: 0 });
}

/** An empty chrysalis skin: pale, creased, open at the head. */
export function husk(pen: Hand, x: number, y: number, size: number, turn: number, colour: string): void {
  pen.at(x, y, size, turn, () => {
    const points: Point[] = [
      [-0.46, 0], [-0.36, 0.09], [-0.14, 0.14], [0.1, 0.16], [0.3, 0.15], [0.43, 0.17], [0.33, 0.05], [0.4, -0.03],
      [0.28, -0.09], [0.34, -0.16], [0.1, -0.16], [-0.14, -0.14], [-0.36, -0.08],
    ];
    const skin = pen.solid(points, colour, { shade: 0.02, weight: 1.1, strength: 0.6 });
    pen.clip(skin, () => {
      for (let k = 0; k < 6; k++) {
        pen.stroke([[-0.36 + k * 0.065, 0.18], [-0.34 + k * 0.065, 0], [-0.36 + k * 0.065, -0.18]], 0.7, INK, 0.45);
      }
      pen.mist(0.36, 0.02, 0.14, 0.14, '#4a3a2c', 0.5, true);
      pen.stroke([[0.3, -0.02], [0.06, 0.02], [-0.1, -0.08]], 0.7, INK, 0.45);
    });
  });
}

/** A lady beetle pupa, seen from above, glued down at the lower end. `full`: not yet empty, so with its dark spots. */
export function beetlePupa(pen: Hand, colour: string, full: boolean): void {
  const shell = pen.solid([
    [0, 0.42], [0.16, 0.4], [0.29, 0.24], [0.33, 0.02], [0.25, -0.2], [0.12, -0.36], [-0.12, -0.36], [-0.25, -0.2],
    [-0.33, 0.02], [-0.29, 0.24], [-0.16, 0.4],
  ], colour, { shade: 0.06, weight: 1.25 });
  pen.clip(shell, () => {
    pen.stroke([[-0.3, 0.16], [0, 0.12], [0.3, 0.16]], 1, INK, 0.7);
    for (let k = 0; k < 5; k++) {
      pen.stroke([[-0.34, 0.04 - k * 0.08], [0, -k * 0.08], [0.34, 0.04 - k * 0.08]], 0.8, INK, 0.55);
    }
    if (full) {
      for (let k = 0; k < 5; k++) {
        for (const side of SIDES) pen.dab(oval((0.1 - k * 0.012) * side, 0.06 - k * 0.08, 0.042, 0.026), INK);
      }
      for (const side of SIDES) {
        pen.dab(oval(0.1 * side, 0.3, 0.036, 0.03), INK);
        pen.dab(oval(0.05 * side, 0.2, 0.03, 0.022), INK);
      }
    }
  });
  for (const side of SIDES) {
    pen.solid([
      [0.17 * side, 0.16], [0.3 * side, 0.14], [0.33 * side, -0.04], [0.24 * side, -0.16], [0.15 * side, -0.04],
    ], mix(colour, '#c9602a', full ? 0.2 : 0), { shade: 0.02, weight: 1 });
    if (full) pen.dab(oval(0.25 * side, 0.02, 0.03, 0.04), INK);
  }
  pen.shine(ell(-0.12, 0.26, 0.05, 0.03, 0.5), 0.6);
}

/** The mantis's egg case. `wet`: just laid, still white foam. */
export function eggCase(pen: Hand, x: number, y: number, size: number, colour: string, wet = false): void {
  pen.at(x, y, size, 1.46, () => {
    const foam = pen.solid([
      [-0.36, 0.02], [-0.32, 0.2], [-0.12, 0.31], [0.14, 0.3], [0.34, 0.2], [0.42, 0.02], [0.34, -0.22], [0.12, -0.33],
      [-0.14, -0.32], [-0.32, -0.2],
    ], colour, { shade: 0.07, weight: 1.3 });
    const line = wet ? '#b8a270' : '#5a3a20';
    pen.clip(foam, () => {
      for (let k = 0; k < 15; k++) {
        const x = -0.42 + k * 0.062;
        pen.stroke([
          [x - 0.03, 0.34], [x + 0.015, 0.14], [x + 0.03, 0], [x + 0.015, -0.14], [x - 0.03, -0.34],
        ], 0.8, line, 0.75);
        pen.stroke([[x + 0.02, 0.3], [x + 0.05, 0.1]], 0.6, '#f6e6c0', pen.ink ? 0.8 : 0.3);
      }
      // The ridge the young will leave by.
      const ridge = area([[-0.42, 0.04], [0, 0.065], [0.46, 0.045], [0.46, -0.045], [0, -0.065], [-0.42, -0.04]]);
      pen.tint(ridge, wet ? '#fbf6e6' : '#ddb983');
      pen.stroke([[-0.42, 0.04], [0, 0.065], [0.46, 0.045]], 0.8, line);
      pen.stroke([[-0.42, -0.04], [0, -0.065], [0.46, -0.045]], 0.8, line);
      for (let k = 0; k < 15; k++) {
        pen.stroke([[-0.4 + k * 0.058, 0.05], [-0.37 + k * 0.058, 0], [-0.4 + k * 0.058, -0.05]], 0.7, line, 0.8);
      }
    });
    if (wet) {
      // Bubbles round the edge.
      for (let k = 0; k < 22; k++) {
        const angle = pen.random() * 6.283;
        pen.ball(
          Math.cos(angle) * 0.37, Math.sin(angle) * 0.3, pen.between(0.02, 0.04), pen.between(0.02, 0.035), '#fdfaf0',
          { weight: 0.6, shade: 0.008 },
        );
      }
    }
  });
}
