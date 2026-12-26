// How Exo's animals are laid exactly over the meadow's drawings when they are picked up: by their line in the Atlas, measured on screen for
// each, wandering no further than a monarch (creature.ts, sway). A new Exo species needs its own numbers (scripts/take-exo.mjs says which).

/** how long Exo draws it for one length of the drawing */
export const SIZES: Readonly<Record<number, number>> = {
  0: 2.22, 1: 6.24, 2: 7.05, 4: 2.17, 5: 6.35, 6: 2.55, 7: 3.36, 8: 5.45, 10: 4.19, 11: 6.29, 13: 4.3, 16: 3.8, 19: 6.37, 20: 4.03, 23: 8, 24: 7.25, 26: 2.85, 29: 2.4,
  31: 2.52, 33: 4.67, 34: 3.58, 35: 7.76, 36: 3.22, 37: 3.37, 38: 5.72, 40: 7.4, 41: 4.55, 42: 7.61, 47: 7.1, 49: 6.92, 51: 5.72, 52: 3.71, 53: 3.11,
  54: 1.69, 55: 4.54, 56: 5.55, 57: 4.04, 60: 2.32, 64: 15.7, 65: 2.26, 66: 6.25, 69: 7.93, 72: 9, 73: 7.4, 74: 3.44, 80: 4.51, 82: 3.14, 83: 6.45,
  85: 5.62, 87: 4.42, 88: 2.03, 91: 3.53, 92: 5.42, 93: 3.8, 95: 2.82, 96: 7.02, 97: 7.31, 99: 5.41, 101: 3.39, 104: 4.94, 108: 4.58, 109: 3.16,
  116: 7.6, 118: 4.02, 121: 5.14, 133: 6.74, 135: 3.82, 136: 4.42, 142: 4.23, 151: 3.04, 154: 6.09, 160: 2.21, 164: 10.74, 183: 5.37, 192: 5.72, 201: 1.58,
  134: 8.9, 162: 6.1, 214: 3.84, 215: 4.34, 283: 2.99, 308: 6.1, 454: 8.57, 542: 7.67, 616: 2.93, 767: 4.36, 810: 5.94, 894: 5.33,
};

/** how far below the drawing's middle it lies, in lengths of the drawing */
export const LOW: Readonly<Record<number, number>> = {
  0: 0.12, 1: -0.06, 2: -0.075, 4: 0.07, 5: -0.075, 6: 0.06, 7: -0.08, 8: -0.075, 10: -0.12, 11: -0.14, 13: -0.11, 16: -0.08, 19: -0.075, 20: -0.11, 23: -0.32, 24: -0.09, 26: 0.01,
  29: 0.05, 31: 0.06, 33: -0.15, 34: -0.09, 35: -0.36, 36: 0.06, 37: 0, 38: 0.03, 40: -0.075, 41: 0.11, 42: -0.08, 47: -0.075, 49: -0.3, 51: 0.09, 52: -0.13,
  53: -0.13, 54: 0.13, 55: -0.04, 56: -0.04, 57: -0.05, 60: 0.2, 64: 0.09, 65: 0.02, 66: -0.23, 69: 0.25, 72: -0.075, 73: -0.075, 74: 0.1, 80: 0.13, 82: -0.07,
  83: 0.13, 85: -0.18, 87: -0.03, 88: 0.1, 91: -0.05, 92: -0.075, 93: -0.02, 95: 0.14, 96: -0.27, 97: -0.29, 99: -0.26, 101: -0.03, 104: -0.06,
  108: 0.03, 109: 0.02, 116: -0.075, 118: -0.21, 121: -0.11, 133: -0.2, 135: -0.03, 136: -0.04, 142: 0.05, 151: -0.16, 154: -0.1, 160: 0.13, 164: 0.13,
  134: -0.075, 162: -0.075, 183: -0.075, 192: -0.15, 201: 0.11, 214: 0.07, 215: -0.14, 283: -0.07, 308: -0.27, 454: 0.16, 542: -0.25, 616: 0.1, 767: -0.1, 810: 0.13, 894: 0.05,
};

/** in the air, how much wider than their own length some are: beetles, with their wing cases open */
export const SPREAD: Readonly<Record<number, number>> = { 42: 2, 64: 2.4, 164: 2 };

/** the young that have a body of their own, by line and life stage (art/life.ts): both numbers, and the length to make room for, mm */
export const YOUNG: Readonly<Record<string, { size: number; low: number; mm: number }>> = {
  '0 young2': { size: 2.5, low: 0, mm: 70 }, // the monarch's caterpillar: 45 mm, and room to walk
};
