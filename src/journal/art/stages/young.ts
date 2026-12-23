// Young that are not caterpillars, and the aphids some of them eat.

import { mix, type Point } from '../pen.ts';
import type { Hand } from './hand.ts';
import { INK, oval, SIDES } from './paths.ts';

/** A stout dragonfly nymph from above, head up, about 1 long. */
export function dragonflyNymph(pen: Hand, colour: string, small = false): void {
  // Six hairy legs, each reaching out to x and forward or back to `reach`.
  for (const side of SIDES) {
    for (const [y, x, reach] of [[0.3, 0.3, 0.46], [0.17, 0.37, 0.1], [0.04, 0.33, -0.3]] as const) {
      pen.stroke([
        [0.08 * side, y], [x * 0.7 * side, y + (reach > 0 ? 0.12 : 0.03)], [x * side, reach * 0.85],
      ], 3.4, mix(colour, INK, 0.55), 0.95, { lift: 0.4 });
      pen.stroke([[x * side, reach * 0.85], [(x + 0.06) * side, reach * 1.05]], 1.6, mix(colour, INK, 0.55));
      for (let k = 1; k < 6; k++) {
        pen.hair(
          x * (0.4 + k * 0.1) * side, y + 0.06 * k / 5, 0.2 * side + (side < 0 ? Math.PI : 0), 0.035, '#5a4a30', 0.5,
        );
      }
    }
  }
  const abdomen = pen.solid([
    [0, 0.1], [0.14, 0.06], [0.225, -0.14], [0.2, -0.36], [0.09, -0.54], [0.03, -0.61], [-0.03, -0.61], [-0.09, -0.54],
    [-0.2, -0.36], [-0.225, -0.14], [-0.14, 0.06],
  ], colour, { shade: 0.04, weight: 1.2 });
  pen.clip(abdomen, () => {
    for (let k = 0; k < 8; k++) {
      const y = -k * 0.072;
      pen.stroke([[-0.24, y - 0.02], [0, y - 0.038], [0.24, y - 0.02]], 0.9, INK, 0.6);
      pen.dab(oval(0, y - 0.005, 0.035, 0.018), mix(colour, '#3a2a18', 0.6), 0.8);
      for (const side of SIDES) pen.dab(oval(0.12 * side, y - 0.005, 0.03, 0.014), mix(colour, '#3a2a18', 0.45), 0.6);
    }
  });
  // Hairs that hold the silt.
  for (let k = 0; k < 46; k++) {
    const side = k % 2 ? 1 : -1;
    const y = 0.02 - pen.random() * 0.52;
    pen.hair((0.21 - Math.abs(y + 0.18) * 0.25) * side, y, side > 0 ? -0.4 : Math.PI + 0.4, 0.05, '#6a5838', 0.5);
  }
  if (!small) {
    // Two pairs of wing pads, the hind pair first.
    for (const side of SIDES) {
      for (const hind of [1, 0]) {
        pen.solid(
          [
            [0.03 * side, 0.2 - hind * 0.02], [0.115 * side, 0.16 - hind * 0.02], [0.13 * side, -0.08 - hind * 0.07],
            [0.07 * side, -0.17 - hind * 0.06], [0.025 * side, 0.02],
          ],
          mix(colour, '#3a2a18', 0.32 - hind * 0.14), { shade: 0.015, weight: 0.9 },
        );
      }
    }
  }
  // The thorax with its two seams, then the head with its eyes and feelers.
  pen.solid([
    [0, 0.42], [0.11, 0.39], [0.145, 0.25], [0.11, 0.1], [-0.11, 0.1], [-0.145, 0.25], [-0.11, 0.39],
  ], colour, { shade: 0.03, weight: 1.1 });
  pen.stroke([[-0.05, 0.38], [-0.05, 0.13]], 0.8, INK, 0.6);
  pen.stroke([[0.05, 0.38], [0.05, 0.13]], 0.8, INK, 0.6);
  pen.solid([
    [0, 0.6], [0.08, 0.58], [0.14, 0.5], [0.1, 0.4], [-0.1, 0.4], [-0.14, 0.5], [-0.08, 0.58],
  ], mix(colour, '#fff0d0', 0.1), { shade: 0.025, weight: 1.1 });
  for (const side of SIDES) {
    pen.ball(0.12 * side, 0.535, 0.042, 0.052, '#3a2a1e', { weight: 0.8, shade: 0.008 });
    pen.shine(oval(0.11 * side, 0.555, 0.012), 0.8);
    pen.stroke([[0.045 * side, 0.59], [0.09 * side, 0.7]], 0.9);
  }
}

/** A cicada nymph from the side, head right, about 1 long: tan, or nearly white when newly hatched. */
export function cicadaNymph(pen: Hand, colour: string, hatchling = false): void {
  const dark = mix(colour, '#4a2a18', 0.45);
  for (const [x, foot] of [[0.02, -0.42], [-0.12, -0.44]] as const) {
    pen.stroke([[x + 0.08, -0.1], [x + 0.14, -0.28], [x + 0.02, foot]], 3, dark, 0.95, { lift: 0.4 });
  }
  const abdomen = pen.solid([
    [0.08, 0.2], [-0.16, 0.23], [-0.4, 0.14], [-0.54, -0.04], [-0.42, -0.16], [-0.16, -0.2], [0.08, -0.15],
  ], colour, { shade: 0.05, weight: 1.2 });
  pen.clip(abdomen, () => {
    for (let k = 0; k < 7; k++) {
      pen.stroke([[-0.46 + k * 0.075, 0.27], [-0.41 + k * 0.075, 0.02], [-0.45 + k * 0.075, -0.25]], 1, INK, 0.65);
    }
  });
  // The thorax, wing pads, and the head with its eye, feeler and beak.
  pen.solid([
    [0.02, 0.21], [0.16, 0.25], [0.31, 0.18], [0.33, -0.04], [0.24, -0.16], [0.04, -0.16],
  ], mix(colour, '#7a4a24', 0.16), { shade: 0.04, weight: 1.2 });
  if (!hatchling) {
    pen.solid([
      [0.12, 0.16], [0, 0.15], [-0.2, 0], [-0.17, -0.1], [0.04, -0.05], [0.13, 0.04],
    ], mix(colour, '#6a3c1e', 0.35), { shade: 0.02, weight: 1 });
    pen.stroke([[0.08, 0.1], [-0.06, 0.03], [-0.15, -0.06]], 0.6, INK, 0.6);
  }
  pen.solid([
    [0.28, 0.17], [0.4, 0.16], [0.48, 0.03], [0.43, -0.1], [0.3, -0.11],
  ], colour, { shade: 0.03, weight: 1.2 });
  pen.ball(0.415, 0.08, 0.042, 0.048, hatchling ? '#a8423a' : '#2a1a16', { shade: 0.008, weight: 0.9 });
  pen.shine(oval(0.402, 0.1, 0.013), 0.85);
  pen.stroke([[0.46, 0.06], [0.52, 0.14], [0.58, 0.17]], 0.9);
  pen.stroke([[0.42, -0.08], [0.4, -0.2], [0.36, -0.28]], 1.6, dark);
  // The digging arm.
  pen.solid([
    [0.25, -0.05], [0.36, -0.21], [0.5, -0.19], [0.55, -0.08], [0.44, -0.08], [0.36, -0.07],
  ], dark, { shade: 0.025, weight: 1.1 });
  pen.solid([
    [0.5, -0.19], [0.61, -0.02], [0.63, 0.17], [0.54, 0.07], [0.46, -0.08],
  ], dark, { shade: 0.02, weight: 1.1 });
  for (const y of [-0.03, 0.04]) pen.stroke([[0.5, y], [0.44, y + 0.045]], 2, mix(dark, INK, 0.4));
  pen.shine(oval(-0.14, 0.16, 0.15, 0.018, 0.12), 0.45);
}

/** A young mantis from the side, walking right. `pads`: half grown, with the start of wings. */
export function youngMantis(pen: Hand, colour: string, pads = false): void {
  // Walking legs: a pen line with the colour laid over it.
  const legs: [hip: Point, knee: Point, foot: Point][] = [
    [[0.1, -0.06], [0.26, 0.06], [0.38, -0.4]], [[0, -0.08], [-0.1, 0.06], [-0.02, -0.4]],
    [[-0.04, -0.08], [-0.3, 0.1], [-0.44, -0.4]],
  ];
  for (const [hip, knee, foot] of legs) {
    pen.stroke([hip, knee], 2.6, INK, 0.85);
    pen.stroke([knee, foot], 2, INK, 0.85);
    pen.stroke([foot, [foot[0] + 0.06, -0.415]], 1.4, INK, 0.85);
    if (pen.ink) {
      pen.stroke([hip, knee], 1.3, colour, 1);
      pen.stroke([knee, foot], 0.9, colour, 1);
    }
  }
  pen.solid([
    [0.1, -0.02], [-0.08, 0.02], [-0.28, 0.06], [-0.42, 0.18], [-0.46, 0.3], [-0.38, 0.27], [-0.26, 0], [-0.08, -0.1],
    [0.08, -0.1],
  ], colour, { shade: 0.025, weight: 1 });
  // The tail curled up, as the young carry it.
  for (let k = 0; k < 5; k++) {
    pen.stroke([[-0.1 - k * 0.065, 0.03 + k * 0.025], [-0.09 - k * 0.06, -0.09 + k * 0.03]], 0.7, INK, 0.55);
  }
  if (pads) {
    pen.solid([
      [0.08, 0.02], [-0.06, 0.05], [-0.2, 0.02], [-0.16, -0.03], [0.06, -0.04],
    ], mix(colour, '#7fa850', 0.5), { shade: 0.012, weight: 0.9 });
  }
  // The long neck, then the folded foreleg and its teeth.
  pen.solid([
    [0.05, -0.05], [0.18, 0.13], [0.33, 0.33], [0.38, 0.31], [0.27, 0.12], [0.13, -0.08],
  ], colour, { shade: 0.02, weight: 1 });
  pen.solid([
    [0.31, 0.27], [0.47, 0.14], [0.6, 0.17], [0.59, 0.22], [0.47, 0.21], [0.34, 0.32],
  ], mix(colour, '#8fae58', 0.25), { shade: 0.015, weight: 1 });
  pen.solid([
    [0.59, 0.22], [0.54, 0.32], [0.45, 0.4], [0.43, 0.38], [0.52, 0.27], [0.57, 0.17],
  ], mix(colour, '#8fae58', 0.25), { shade: 0.01, weight: 1 });
  for (let k = 0; k < 4; k++) pen.stroke([[0.47 + k * 0.028, 0.205], [0.475 + k * 0.028, 0.24]], 0.7);
  // Feelers, head and eye.
  pen.stroke([[0.39, 0.43], [0.52, 0.58], [0.7, 0.62]], 0.8, INK, 0.9, { lift: 0.8 });
  pen.stroke([[0.37, 0.44], [0.44, 0.63], [0.58, 0.72]], 0.8, INK, 0.9, { lift: 0.8 });
  pen.solid([
    [0.29, 0.43], [0.4, 0.45], [0.47, 0.38], [0.4, 0.32], [0.35, 0.3], [0.31, 0.36],
  ], colour, { shade: 0.015, weight: 1 });
  pen.ball(0.325, 0.415, 0.032, 0.042, '#5f6a38', { shade: 0.008, weight: 0.8 });
  pen.shine(oval(0.317, 0.43, 0.01), 0.8);
}

/** A young katydid from the side, facing right. `pads`: nearly grown, with the start of wings. */
export function youngKatydid(pen: Hand, colour: string, pads = false): void {
  const dark = mix(colour, '#3f6a24', 0.5);
  // Feelers longer than itself, then the front and middle legs.
  pen.stroke([[0.42, 0.18], [0.2, 0.5], [-0.3, 0.62], [-0.72, 0.5]], 0.8, INK, 0.85, { lift: 0.7 });
  pen.stroke([[0.42, 0.18], [0.5, 0.52], [0.3, 0.78], [-0.1, 0.9]], 0.8, INK, 0.85, { lift: 0.7 });
  const legs: [hip: Point, knee: Point, foot: Point][] = [
    [[0.24, -0.1], [0.36, -0.02], [0.42, -0.34]], [[0.1, -0.12], [0.04, 0.02], [0.02, -0.36]],
  ];
  for (const [hip, knee, foot] of legs) {
    pen.stroke([hip, knee], 2, dark);
    pen.stroke([knee, foot], 1.5, dark);
  }
  const abdomen = pen.solid([
    [0.12, 0.16], [-0.08, 0.2], [-0.3, 0.12], [-0.44, -0.02], [-0.32, -0.14], [-0.1, -0.19], [0.14, -0.14],
  ], colour, { shade: 0.05, weight: 1.15 });
  pen.clip(abdomen, () => {
    for (let k = 0; k < 7; k++) {
      pen.stroke([[-0.38 + k * 0.07, 0.2], [-0.35 + k * 0.07, 0], [-0.38 + k * 0.07, -0.2]], 0.8, INK, 0.5);
    }
    pen.stroke([[-0.44, 0.02], [-0.1, 0.14], [0.12, 0.13]], 1.4, '#d9e08a', 0.7);
  });
  pen.stroke([[-0.42, -0.02], [-0.5, 0.06], [-0.56, 0.16]], 2.4, dark); // the start of her egg blade
  if (pads) {
    const pad = pen.solid([
      [0.16, 0.2], [-0.02, 0.25], [-0.2, 0.18], [-0.24, 0.06], [-0.06, 0.02], [0.12, 0.04],
    ], mix(colour, '#5f9a38', 0.5), { shade: 0.025, weight: 1 });
    pen.clip(pad, () => {
      for (let k = 0; k < 4; k++) {
        pen.stroke([[0.12, 0.1 + k * 0.02], [-0.06, 0.1 + k * 0.035], [-0.22, 0.06 + k * 0.05]], 0.5, INK, 0.5);
      }
    });
  }
  pen.solid([
    [0.08, 0.22], [0.24, 0.23], [0.34, 0.15], [0.33, -0.06], [0.22, -0.13], [0.08, -0.08],
  ], mix(colour, '#cfe08a', 0.2), { shade: 0.03, weight: 1.1 });
  pen.solid([
    [0.32, 0.18], [0.42, 0.18], [0.47, 0.06], [0.42, -0.09], [0.34, -0.07],
  ], colour, { shade: 0.025, weight: 1.1 });
  pen.ball(0.41, 0.11, 0.028, 0.034, '#6a3a24', { shade: 0.006, weight: 0.8 });
  // The jumping leg.
  const thigh = pen.solid([
    [0.08, -0.12], [-0.04, 0.1], [-0.26, 0.36], [-0.32, 0.37], [-0.24, 0.12], [-0.06, -0.14],
  ], colour, { shade: 0.025, weight: 1.1 });
  pen.clip(thigh, () => {
    for (let k = 0; k < 6; k++) {
      pen.stroke([[-0.02 - k * 0.04, -0.06 + k * 0.07], [-0.1 - k * 0.035, 0.02 + k * 0.06]], 0.6, INK, 0.45);
    }
  });
  pen.stroke([[-0.3, 0.37], [-0.35, 0], [-0.4, -0.36]], 2, dark);
  pen.stroke([[-0.4, -0.36], [-0.29, -0.38]], 1.5, dark);
}

/** A lady beetle larva from above, head up, about 1 long. */
export function ladyBeetleLarva(pen: Hand, grown: boolean): void {
  const colour = '#33323a';
  for (const side of SIDES) {
    for (const [y, foot] of [[0.32, 0.46], [0.22, 0.2], [0.12, -0.02]] as const) {
      pen.stroke([
        [0.08 * side, y], [0.3 * side, y + (foot - y) * 0.4 + 0.06], [0.4 * side, foot],
      ], 2.8, '#1f1d22', 0.95, { lift: 0.4 });
    }
  }
  // Twelve plates from the tail to the neck, each with four tufts.
  for (let k = 11; k >= 0; k--) {
    const y = 0.4 - k * 0.083;
    const r = 0.1 + 0.1 * Math.sin(Math.PI * (k + 1.3) / 11.4);
    const orange = grown && k > 2 && k < 8;
    pen.solid([
      [-r, y], [-r * 0.9, y + 0.042], [0, y + 0.052], [r * 0.9, y + 0.042], [r, y], [r * 0.85, y - 0.045],
      [0, y - 0.05], [-r * 0.85, y - 0.045],
    ], colour, { shade: 0.02, weight: 0.9 });
    if (orange) {
      for (const side of SIDES) {
        pen.tint(oval(r * 0.62 * side, y, 0.055, 0.042), '#ec7a24', 0.95);
        if (k === 3) pen.tint(oval(r * 0.2 * side, y, 0.05, 0.036), '#ec7a24', 0.95);
      }
    }
    for (const x of [-0.9, -0.45, 0.45, 0.9]) {
      const angle = Math.PI / 2 - x * 1.5;
      for (const spread of [-0.35, 0, 0.35]) {
        pen.hair(
          r * x, y, angle + spread, grown ? 0.055 : 0.07, orange && Math.abs(x) > 0.5 ? '#c4561a' : '#17151a', 1,
        );
      }
    }
  }
  pen.ball(0, 0.48, 0.078, 0.056, '#1f1d22', { shade: 0.012, weight: 1 });
  for (const side of SIDES) pen.stroke([[0.03 * side, 0.53], [0.05 * side, 0.57]], 1);
}

/** A firefly larva from above: plates like roof tiles, head to the right, light at the tail. `l` is its length. */
export function fireflyLarva(pen: Hand, x: number, y: number, l: number, colour = '#5f463c'): void {
  if (pen.ink) {
    pen.mist(x - l * 0.5, y, l * 0.5, l * 0.42, '#d6ec5a', 0.75);
    pen.mist(x - l * 0.5, y, l * 0.24, l * 0.2, '#f2ffa0', 0.8);
  }
  const skin = '#c79a70';
  const at = (t: number): Point => [x - l * 0.5 + t * l, y + Math.sin(t * 5 + 0.4) * l * 0.05];
  const plates = 12;
  for (let k = 0; k < plates; k++) {
    const t = k / (plates - 1) * 0.92;
    const [a, b] = at(t);
    const w = l * 0.13 * (0.55 + 0.55 * Math.sin(Math.PI * (t * 0.82 + 0.12)));
    const h = l * 0.052;
    if (k > 7 && k < 11) {
      for (const side of SIDES) {
        pen.stroke([
          [a, b + side * w * 0.7], [a + h * 0.8, b + side * w * 1.35], [a + h * 1.8, b + side * w * 1.55],
        ], 1.8, skin);
      }
    }
    const plate = pen.solid([
      [a - h, b - w * 0.9], [a - h * 1.15, b], [a - h, b + w * 0.9], [a + h * 0.8, b + w], [a + h * 1.05, b],
      [a + h * 0.8, b - w],
    ], k < 2 ? '#e4ee78' : colour, { shade: 0.012, weight: 1 });
    if (k > 1) {
      for (const side of SIDES) {
        pen.clip(plate, () => pen.dab(oval(a, b + side * w * 0.86, h * 0.9, w * 0.24), '#c99c80', 0.85));
      }
      pen.stroke([[a - h, b], [a + h, b]], 0.7, '#d9b79a', 0.9);
    }
  }
  const [a, b] = at(1);
  pen.ball(a - l * 0.015, b, l * 0.05, l * 0.042, '#33241f', { shade: 0.006, weight: 1 });
  for (const side of SIDES) {
    pen.stroke([[a + l * 0.02, b + side * l * 0.016], [a + l * 0.07, b + side * l * 0.04]], 1, skin);
  }
}

/** An aphid from above. */
export const aphid = (pen: Hand, x: number, y: number, size: number, turn: number) =>
  pen.at(x, y, size, turn, () => {
    for (const side of SIDES) {
      for (const e of [-0.3, 0.1, 0.5]) pen.hair(0.2 * side, 0.1, Math.PI / 2 - side * (1.5 - e), 0.8, '#4a6a2a', 0.7);
    }
    pen.ball(0, 0, 0.42, 0.6, '#b5cf6a', { shade: 0.01, weight: 0.8 });
    for (const side of SIDES) pen.hair(0.2 * side, -0.4, -Math.PI / 2 + side * 0.4, 0.3, INK, 1);
  });
