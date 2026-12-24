// How Exo's animals are laid exactly over the meadow's drawings when they are picked up: by their line in the Atlas, measured on screen for
// each, wandering no further than a monarch (creature.ts, sway). A new Exo species needs its own numbers (scripts/take-exo.mjs says which).
// The differential grasshopper (37) has none: it is seen from above, and the meadow draws it from the side.

/** how long Exo draws it for one length of the drawing */
export const SIZES: Readonly<Record<number, number>> = {
  0: 2.21, 1: 6.37, 4: 2.18, 6: 2.52, 7: 3.32, 10: 4.15, 11: 6.23, 13: 4.26, 16: 3.8, 20: 4.01, 23: 8.13, 24: 7.87, 26: 2.81, 29: 2.36,
  31: 2.48, 33: 4.63, 34: 3.59, 35: 7.64, 36: 3.22, 38: 5.97, 41: 4.79, 42: 9.4, 49: 6.86, 51: 5.39, 52: 3.63, 53: 3.05, 54: 1.68,
  55: 4.5, 56: 5.29, 57: 4.04, 60: 2.21, 64: 15.23, 65: 2.21, 66: 6.15, 69: 7.65, 74: 3.57, 80: 5.77, 82: 3.05, 83: 6.58, 85: 5.54,
  87: 4.41, 88: 1.98, 91: 3.51, 93: 3.78, 95: 2.74, 96: 6.96, 97: 7.54, 99: 5.71, 101: 3.38, 104: 4.88, 108: 4.51, 109: 3.13, 118: 6.1,
  121: 5.12, 133: 6.78, 135: 3.77, 136: 4.32, 142: 4.4, 151: 3.03, 154: 6.01, 160: 2.16, 164: 10, 192: 5.58, 201: 1.65, 214: 4.16,
  215: 4.28, 283: 2.94, 308: 5.95, 454: 9.34, 542: 7.57, 616: 2.94, 767: 4.18, 810: 6.16, 894: 5.37,
};

/** how far below the drawing's middle it lies, in lengths of the drawing */
export const LOW: Readonly<Record<number, number>> = {
  0: 0.13, 1: -0.06, 4: 0.08, 6: 0.09, 7: -0.01, 10: 0.01, 11: 0.1, 13: 0.02, 16: 0.01, 20: 0, 23: 0.04, 24: -0.07, 26: 0.05, 29: 0.07,
  31: 0.08, 33: 0, 34: 0, 35: -0.06, 36: 0.12, 38: 0, 41: 0.09, 42: 0.05, 49: -0.02, 51: 0.12, 52: -0.04, 53: -0.07, 54: 0.13, 55: 0.09,
  56: -0.11, 57: 0.07, 60: 0.2, 64: 0.13, 65: 0.03, 66: 0, 69: 0.22, 74: 0.1, 80: 0.17, 82: -0.02, 83: 0.17, 85: -0.02, 87: 0.11,
  88: 0.11, 91: 0.04, 93: 0.08, 95: 0.16, 96: 0.02, 97: -0.08, 99: -0.11, 101: 0.06, 104: -0.17, 108: 0.13, 109: 0.09, 118: 0, 121: 0.07,
  133: 0.07, 135: 0.07, 136: 0.09, 142: 0.14, 151: -0.11, 154: 0.1, 160: 0.14, 164: 0.21, 192: 0.03, 201: 0.1, 214: 0.08, 215: 0,
  283: -0.02, 308: -0.05, 454: 0.16, 542: 0.08, 616: 0.19, 767: 0.03, 810: 0.13, 894: 0.09,
};

/** in the air, how much wider than their own length some are: beetles, with their wing cases open */
export const SPREAD: Readonly<Record<number, number>> = { 42: 2, 64: 2.4, 164: 2 };

/** the young that have a body of their own, by line and life stage (art/life.ts): both numbers, and the length to make room for, mm */
export const YOUNG: Readonly<Record<string, { size: number; low: number; mm: number }>> = {
  '0 young2': { size: 1.75, low: 0.12, mm: 60 }, // the monarch's caterpillar: 45 mm, and room to walk
};
