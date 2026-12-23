// How long Exo draws each animal for one length of the meadow's drawing, so that the one lies exactly over the other when it is picked
// up. By its line in the Atlas; measured on screen for each. A new Exo species needs its own number (scripts/take-exo.mjs says which).
export const SIZES: Readonly<Record<number, number>> = {
  0: 2.27, 1: 6.4, 4: 2.29, 6: 2.71, 7: 3.3, 10: 4.09, 11: 6.61, 13: 4.41, 16: 4.16, 20: 3.77, 23: 8.23, 26: 2.8, 29: 2.42, 31: 2.65,
  33: 4.46, 34: 3.64, 35: 8.08, 36: 3.16, 49: 7.26, 52: 3.73, 53: 3.14, 54: 1.73, 55: 5.37, 57: 3.99, 60: 2.32, 65: 2.5, 66: 6.68, 82: 3.03,
  85: 4.65, 87: 4.47, 88: 2.15, 91: 3.39, 93: 3.7, 95: 2.68, 96: 7.42, 101: 3.55, 108: 4.69, 109: 3.25, 121: 5.35, 133: 6.13, 135: 3.63, 136: 4.17,
  151: 2.87, 154: 5.89, 160: 2.32, 192: 5.57, 201: 1.63, 215: 4.57, 283: 3.03, 308: 5.9, 542: 7.32, 616: 2.65, 767: 4.21,
};
