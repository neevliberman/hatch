// The stages of three moths, from egg to cocoon and, for the two silk moths, to fresh wings.

import type { Point } from '../pen.ts';
import { freshWings } from './adults.ts';
import { caterpillar, dotRings, knob, type Marking, spine, woollyBear } from './caterpillar.ts';
import { EGGS, lens } from './eggs.ts';
import type { Stages } from './hand.ts';
import { area, INK, oval } from './paths.ts';
import {
  BIRCH,
  birchLeaf,
  CHERRY,
  cherryLeaf,
  fallenLeaf,
  grass,
  leaf,
  PLANTAIN,
  plantainLeaf,
  twig,
} from './plants.ts';

/** Four black warts to a ring, each with three short bristles: a cecropia just out of the egg. */
const bristles: Marking = (rings, pen) => {
  for (let n = 1; n <= 13; n++) {
    for (const v of [-1, -0.35, 0.35, 1]) {
      const [x, y] = rings.on(n, v * 0.8);
      pen.dab(oval(x, y, 0.0055), '#17141a');
      for (const spread of [-0.4, 0.1, 0.5]) {
        pen.hair(x, y, rings.body.angle(rings.mid(n)) + Math.PI / 2 * v + spread, 0.026, INK, 0.7);
      }
    }
  }
};

export const CECROPIA_MOTH: Stages = {
  egg(pen) {
    twig(pen, [[-0.53, 0.3], [-0.3, 0.4], [-0.05, 0.5]], 0.034, 0.024, '#7a4a3c');
    cherryLeaf(pen, [[-0.34, 0.39], [-0.4, 0.1], [-0.32, -0.22]], 0.1);
    cherryLeaf(pen, [[-0.24, 0.42], [0.08, 0.34], [0.42, 0.16]], 0.14);
    lens(pen, 0.15, -0.2, 0.31, [0.09, 0.33], EGGS.row('#efe2cc', '#9a4a34', CHERRY, 4));
    for (let k = 0; k < 4; k++) {
      pen.ball(0.06 + k * 0.021, 0.34 - k * 0.008, 0.011, 0.01, '#efe2cc', { weight: 0.6, shade: 0.002 });
    }
  },
  young1(pen) {
    twig(pen, [[0.3, 0.53], [0.42, 0.42], [0.53, 0.26]], 0.03, 0.022, '#7a4a3c');
    cherryLeaf(
      pen, [[0.42, 0.42], [0.05, 0.08], [-0.46, -0.34]], 0.27,
      { eaten: [[0.97, 0.2, 0.05], [0.9, 0.7, 0.045], [0.9, -0.7, 0.045]] },
    );
    for (const [along, across] of [[0.2, 0.55], [0.36, 0.05], [0.24, -0.5], [0.52, 0.6], [0.6, -0.45]] as const) {
      const x = 0.36 - along * 0.84 - across * 0.15;
      const y = 0.36 - along * 0.72 + across * 0.17;
      const angle = 0.86 + pen.jitter(0.3);
      const back = angle + 0.15;
      const line: Point[] = [
        [x + 0.085 * Math.cos(angle), y + 0.085 * Math.sin(angle)], [x, y],
        [x - 0.085 * Math.cos(back), y - 0.085 * Math.sin(back)],
      ];
      caterpillar(pen, line, 0.03, '#2b272a', { top: true, head: '#17141a', headSize: 0.9, over: bristles });
    }
  },
  young2(pen) {
    twig(pen, [[-0.52, -0.28], [-0.1, -0.22], [0.52, -0.2]], 0.04, 0.03, '#7a4a3c');
    cherryLeaf(pen, [[0.36, -0.2], [0.46, 0.04], [0.4, 0.34]], 0.1);
    cherryLeaf(pen, [[-0.4, -0.26], [-0.5, -0.02], [-0.46, 0.24]], 0.08);
    caterpillar(
      pen, [[-0.3, -0.115], [-0.13, -0.09], [0.04, -0.09], [0.19, -0.06], [0.28, 0.02]], 0.08, '#d9cf52',
      {
        head: '#c9c04a',
        headSize: 0.72,
        bump: 0.13,
        foot: '#c9c558',
        skin: (rings) => {
          for (let n = 1; n < 14; n++) {
            for (const v of [0.3, -0.2]) pen.dab(oval(...rings.body.at(rings.mid(n) + 0.02, v), 0.0065), INK);
          }
        },
        over: (rings) => {
          for (let n = 1; n < 14; n++) {
            for (const v of [0.95, 0.45, -0.35]) {
              knob(pen, rings, n, v, 0.035, 0.013, v < 0.9 ? '#4a68a8' : n < 4 ? '#e0762a' : '#eaa92e');
            }
          }
        },
      },
    );
  },
  young3(pen) {
    twig(pen, [[-0.52, -0.31], [-0.1, -0.27], [0.52, -0.25]], 0.05, 0.036, '#7a4a3c');
    cherryLeaf(pen, [[0.4, -0.25], [0.5, -0.02], [0.46, 0.3]], 0.08, { eaten: [[0.85, 0.5, 0.05], [0.97, 0, 0.04]] });
    cherryLeaf(pen, [[-0.44, -0.3], [-0.38, -0.42], [-0.18, -0.5]], 0.06);
    cherryLeaf(pen, [[0.1, -0.27], [0.24, -0.42], [0.44, -0.47]], 0.06);
    caterpillar(
      pen, [[-0.4, -0.115], [-0.22, -0.09], [0, -0.085], [0.21, -0.06], [0.33, 0.04]], 0.118, '#8fc58a',
      {
        head: '#9ccb74',
        headSize: 0.6,
        bump: 0.11,
        foot: '#a3cf80',
        skin: (rings) => {
          pen.tint(rings.body.band(0, 1, 0.3, 1.2), '#a9d3b4', 0.7);
          pen.dab(rings.body.band(0, 1, -0.62, -0.56), '#5f93a8', 0.5);
          for (let n = 4; n < 13; n++) {
            pen.dab(oval(...rings.body.at(rings.mid(n) + 0.012, -0.42), 0.005, 0.009), '#3f5f6a');
          }
        },
        over: (rings) => {
          for (let n = 1; n < 14; n++) {
            const crown = n === 2 || n === 3; // two rings of red ones, larger than the yellow row behind them
            knob(pen, rings, n, -0.38, 0.03, 0.012, '#6f9fd0');
            knob(pen, rings, n, 0.12, 0.032, 0.013, n < 2 ? '#6f9fd0' : '#7fb0dc');
            const colour = n === 1 || n > 12 ? '#7fb0dc' : crown ? '#e0502f' : '#f2c93c';
            knob(pen, rings, n, 0.93, crown ? 0.066 : 0.05, crown ? 0.025 : n === 11 ? 0.021 : 0.0165, colour);
            if (crown) knob(pen, rings, n, 0.5, 0.055, 0.021, '#e0502f');
          }
        },
      },
    );
  },
  cocoon(pen) {
    twig(pen, [[-0.52, -0.14], [-0.2, -0.03], [0.15, 0.06], [0.52, 0.24]], 0.046, 0.032, '#7a4a3c');
    cherryLeaf(pen, [[0.34, 0.14], [0.44, -0.04], [0.38, -0.28]], 0.09);
    cherryLeaf(pen, [[-0.36, -0.07], [-0.46, 0.12], [-0.4, 0.36]], 0.09);
    pen.at(-0.02, -0.09, 0.8, 0.34, () => {
      leaf(pen, [[-0.4, 0.1], [-0.1, 0.34], [0.34, 0.38]], 0.16, CHERRY, { veins: 8, teeth: 0.035 });
      const points: Point[] = [
        [-0.52, 0.06], [-0.38, 0.14], [-0.12, 0.235], [0.14, 0.22], [0.36, 0.13], [0.54, 0.06], [0.38, -0.06],
        [0.12, -0.2], [-0.14, -0.225], [-0.36, -0.11],
      ];
      const silkCase = pen.solid(points, '#c2a077', { shade: 0.06, weight: 1.3 });
      pen.clip(silkCase, () => {
        for (let k = 0; k < 40; k++) {
          const q = pen.jitter(0.23);
          pen.stroke([
            [-0.55, 0.05 + q * 0.12], [-0.15 + pen.jitter(0.1), q * 1.04], [0.16 + pen.jitter(0.1), q],
            [0.55, 0.05 + q * 0.1],
          ], 0.55, k % 3 ? '#7a5838' : '#f6e8c8', k % 3 ? 0.55 : 0.8);
        }
        for (let k = 0; k < 12; k++) {
          const x = -0.4 + k * 0.07;
          pen.stroke([[x, 0.24], [x + pen.jitter(0.08), 0], [x + pen.jitter(0.08), -0.24]], 0.4, '#fbf0d8', 0.6);
        }
      });
      leaf(pen, [[0.42, -0.12], [0.1, -0.16], [-0.34, -0.12]], 0.12, CHERRY, { veins: 8, teeth: 0.035 });
      for (let k = 0; k < 16; k++) {
        const x = -0.3 + k * 0.042;
        pen.stroke([
          [x, 0.06 + pen.jitter(0.03)], [x + 0.02, -0.05], [x + pen.jitter(0.05), -0.16],
        ], 0.5, '#fffaf0', 0.7);
      }
      for (const x of [-0.47, -0.43, -0.39, 0.39, 0.43, 0.47]) {
        pen.stroke([[x, 0.13], [x + 0.02, 0.06], [x + 0.005, -0.02]], 1.2, '#efdcb8', 0.95);
      }
    });
  },
  emerging(pen) {
    twig(pen, [[-0.52, 0.3], [-0.2, 0.36], [0.15, 0.38], [0.52, 0.47]], 0.044, 0.032, '#7a5540');
    pen.at(0.26, 0.33, 0.42, 0.2, () => {
      const points: Point[] = [[-0.5, 0.04], [-0.12, 0.22], [0.2, 0.2], [0.52, 0.04], [0.2, -0.18], [-0.14, -0.2]];
      const silkCase = pen.solid(points, '#a9825a', { shade: 0.04, weight: 1.2 });
      pen.clip(silkCase, () => {
        for (let k = 0; k < 16; k++) {
          const q = pen.jitter(0.2);
          pen.stroke([[-0.55, 0.03], [0, q], [0.55, 0.03]], 0.6, k % 2 ? '#5a3820' : '#e8cfa0', 0.6);
        }
      });
      pen.ball(-0.45, 0, 0.07, 0.09, '#3a261a', { shade: 0 });
    });
    freshWings(pen, 'Cecropia Moth', -0.06, 0, 0.48);
  },
};

export const LUNA_MOTH: Stages = {
  egg(pen) {
    twig(pen, [[-0.53, 0.34], [-0.3, 0.42], [-0.05, 0.5]], 0.03, 0.02, '#e0d6c4');
    birchLeaf(pen, [[-0.36, 0.4], [-0.42, 0.18], [-0.38, -0.1]], 0.1);
    birchLeaf(pen, [[-0.2, 0.45], [0.08, 0.34], [0.42, 0.18]], 0.16);
    lens(pen, 0.15, -0.2, 0.31, [0.1, 0.32], EGGS.row('#d9c7a4', '#5a3f2c', BIRCH, 3));
    for (let k = 0; k < 3; k++) {
      pen.ball(0.08 + k * 0.021, 0.33 - k * 0.008, 0.011, 0.01, '#cdb890', { weight: 0.6, shade: 0.002 });
    }
  },
  young1(pen) {
    twig(pen, [[0.28, 0.53], [0.42, 0.42], [0.53, 0.28]], 0.026, 0.02, '#e0d6c4');
    birchLeaf(
      pen, [[0.42, 0.41], [0.06, 0.08], [-0.46, -0.36]], 0.3, { eaten: [[0.93, 0.4, 0.05], [0.86, 0.85, 0.05]] },
    );
    caterpillar(
      pen, [[-0.17, -0.1], [-0.07, -0.02], [0.03, 0.055], [0.12, 0.11]], 0.04, '#a9cf5e',
      {
        head: '#8a6a3c',
        headSize: 0.85,
        bump: 0.13,
        foot: '#8fb84a',
        skin: (rings) => pen.dab(rings.body.band(0, 1, -0.35, -0.18), '#eee28a', 0.8),
        over: (rings) => {
          for (let n = 1; n < 14; n++) {
            for (const v of [1, 0.45]) {
              pen.dab(oval(...rings.on(n, v * 0.85), 0.006), '#8a5a2c');
              spine(pen, rings, n, v, 0.035, { colour: '#5a4a2c', weight: 0.7 });
              spine(pen, rings, n, v * 0.9, 0.024, { colour: '#5a4a2c', weight: 0.6 });
            }
          }
        },
      },
    );
  },
  young2(pen) {
    twig(pen, [[-0.52, -0.3], [-0.1, -0.26], [0.52, -0.24]], 0.04, 0.03, '#e6dccb');
    for (const x of [-0.34, -0.02, 0.2]) {
      pen.stroke([[x, -0.27], [x + 0.03, -0.265], [x + 0.06, -0.268]], 1.5, INK, 0.7);
    }
    birchLeaf(pen, [[0.38, -0.24], [0.48, -0.02], [0.44, 0.26]], 0.1, { eaten: [[0.9, 0.4, 0.05]] });
    birchLeaf(pen, [[-0.42, -0.29], [-0.34, -0.42], [-0.14, -0.5]], 0.08);
    birchLeaf(pen, [[0.06, -0.26], [0.2, -0.4], [0.42, -0.46]], 0.08);
    caterpillar(
      pen, [[-0.36, -0.11], [-0.2, -0.085], [0, -0.08], [0.19, -0.055], [0.3, 0.04]], 0.112, '#a6d25c',
      {
        head: '#8fae4e',
        headSize: 0.58,
        bump: 0.22,
        foot: '#9a7a4c',
        skin: (rings) => {
          pen.dab(rings.body.band(0, rings.mid(3), -0.44, -0.33), '#fbf3a2', 0.95);
          for (let n = 4; n < 13; n++) {
            pen.dab(rings.body.band(rings.mid(n) - 0.044, rings.mid(n) - 0.031, -0.35, 0.95, -0.006), '#fbf3a2', 1);
          }
          pen.dab(rings.body.band(0, 0.03, -1, 1), '#8a5a3c', 0.7);
        },
        over: (rings) => {
          for (let n = 1; n < 14; n++) {
            for (const v of [0.9, 0.2, -0.5]) {
              const [x, y] = rings.on(n, v);
              pen.dab(oval(x, y, 0.0115), '#c9462f');
              pen.shine(oval(x - 0.003, y + 0.004, 0.0035), 0.8);
              spine(pen, rings, n, v, 0.032, { colour: '#5a4a34', weight: 0.7 });
            }
          }
        },
      },
    );
  },
  cocoon(pen) {
    pen.mist(0, -0.1, 0.55, 0.4, '#8a6f4c', 0.4);
    for (const [x, y, angle, length, colour] of [
      [-0.48, -0.28, 0.3, 0.5, '#b08a56'], [0.5, -0.3, 2.8, 0.5, '#a5743f'], [-0.4, 0.22, -0.4, 0.46, '#b9955c'],
      [0.46, 0.24, 3.5, 0.5, '#9c7a48'], [-0.2, -0.42, 0.1, 0.5, '#a5743f'],
    ] as const) {
      fallenLeaf(pen, x, y, angle, length, colour);
    }
    pen.mist(0, -0.08, 0.42, 0.3, '#3a2a1c', 0.5, true);
    pen.at(0, -0.04, 0.84, 0.2, () => {
      const points: Point[] = [
        [-0.44, 0], [-0.34, 0.19], [-0.04, 0.27], [0.28, 0.22], [0.45, 0.03], [0.36, -0.17], [0.06, -0.26],
        [-0.28, -0.2],
      ];
      const silkCase = pen.solid(points, '#d6bd8f', { shade: 0.06, weight: 1.3 });
      pen.clip(silkCase, () => {
        for (let k = 0; k < 34; k++) {
          pen.stroke([
            [-0.5, pen.jitter(0.2)], [pen.jitter(0.2), pen.jitter(0.28)], [0.5, pen.jitter(0.2)],
          ], 0.45, k % 2 ? '#7a5c36' : '#fff4d8', 0.55);
        }
      });
      leaf(
        pen, [[-0.56, 0.1], [-0.1, 0.2], [0.44, 0.12]], 0.2, '#93ad55',
        { veins: 7, teeth: 0.05, peak: 0.35, slant: 0.22 },
      );
      leaf(
        pen, [[0.5, -0.2], [0.1, -0.2], [-0.34, -0.14]], 0.13, '#a9b45c',
        { veins: 7, teeth: 0.05, peak: 0.35, slant: 0.22 },
      );
      for (let k = 0; k < 18; k++) {
        const x = -0.3 + k * 0.04;
        pen.stroke([
          [x, 0.07 + pen.jitter(0.04)], [x + 0.02, -0.02], [x + pen.jitter(0.05), -0.12],
        ], 0.5, '#fffaf0', 0.8);
      }
    });
    fallenLeaf(pen, -0.46, -0.34, 0.35, 0.34, '#c29a63');
    grass(pen, 0.2, 0.46, -0.44, 12, 0.3);
    grass(pen, -0.5, -0.36, -0.4, 8, 0.3);
  },
  emerging(pen) {
    twig(pen, [[-0.52, 0.33], [-0.2, 0.39], [0.15, 0.41], [0.52, 0.49]], 0.034, 0.026, '#e0d6c4');
    for (const x of [-0.4, -0.24, 0.3]) pen.stroke([[x, 0.37], [x + 0.03, 0.38], [x + 0.05, 0.375]], 1.4, INK, 0.7);
    birchLeaf(pen, [[0.36, 0.46], [0.47, 0.28], [0.44, 0.04]], 0.1);
    birchLeaf(pen, [[-0.4, 0.36], [-0.5, 0.18], [-0.46, -0.02]], 0.08);
    freshWings(pen, 'Luna Moth', 0, 0.08, 0.5, 0.95);
  },
};

export const ISABELLA_TIGER_MOTH: Stages = {
  egg(pen) {
    plantainLeaf(pen, -0.5, 0.02, 0.55, 0.86, 0.15);
    plantainLeaf(pen, -0.46, -0.1, -0.35, 0.46, 0.1);
    lens(pen, 0.15, -0.17, 0.32, [-0.1, 0.27], EGGS.patch('#f0e8c8', PLANTAIN));
    for (let k = 0; k < 9; k++) {
      pen.ball(
        -0.12 + (k % 3) * 0.02, 0.255 + Math.floor(k / 3) * 0.017, 0.009, 0.009, '#f0e8c8',
        { weight: 0.5, shade: 0.001 },
      );
    }
  },
  young1(pen) {
    plantainLeaf(
      pen, -0.52, -0.34, 0.6, 1.2, 0.24, { eaten: [[0.7, 0.55, 0.05], [0.8, 0.7, 0.045], [0.55, -0.6, 0.04]] },
    );
    caterpillar(
      pen, [[-0.17, -0.1], [-0.07, -0.04], [0.03, 0.03], [0.12, 0.08]], 0.036, '#b58a4e',
      {
        head: '#3a2a20',
        headSize: 0.9,
        skin: (rings) => dotRings(pen, rings, 0.4, 0.009, '#6a4a2c'),
        over: (rings) => {
          for (let n = 1; n < 14; n++) {
            for (const v of [1, 0.5, 0]) {
              for (const spread of [-0.5, -0.1, 0.4]) {
                const [x, y] = rings.on(n, v * 0.8);
                pen.hair(
                  x, y, rings.body.angle(rings.mid(n)) + Math.PI / 2 * (v || 0.2) + spread, 0.06,
                  spread < 0 ? '#3a2c24' : '#9a6a34', 0.8, pen.jitter(0.3),
                );
              }
            }
          }
        },
      },
    );
  },
  young2(pen) {
    pen.mist(0, -0.22, 0.5, 0.12, '#a08a5c', 0.4);
    grass(pen, -0.46, 0.46, -0.24, 22, 0.22);
    plantainLeaf(pen, 0.3, -0.24, 0.9, 0.4, 0.08, { eaten: [[0.9, 0.4, 0.05]] });
    plantainLeaf(pen, -0.34, -0.24, 2.3, 0.3, 0.06);
    woollyBear(pen, [[-0.33, -0.115], [-0.16, -0.085], [0.02, -0.08], [0.18, -0.095], [0.32, -0.125]], 0.1);
    grass(pen, -0.44, 0.44, -0.29, 14, 0.1);
  },
  cocoon(pen) {
    pen.mist(0, -0.14, 0.55, 0.36, '#8a6f4c', 0.4);
    for (const [x, y, angle, length, colour] of [
      [-0.48, -0.3, 0.3, 0.5, '#b08a56'], [0.5, -0.3, 2.8, 0.5, '#a5743f'], [-0.44, 0.16, -0.3, 0.42, '#b9955c'],
      [0.46, 0.16, 3.4, 0.44, '#9c7a48'],
    ] as const) {
      fallenLeaf(pen, x, y, angle, length, colour);
    }
    pen.mist(0, -0.1, 0.42, 0.28, '#3a2a1c', 0.5, true);
    // Woven from its own black and rust hairs, with a thin place that shows the pupa.
    pen.at(0, -0.05, 0.82, 0.12, () => {
      const points: Point[] = [
        [-0.43, 0], [-0.3, 0.17], [0, 0.235], [0.3, 0.18], [0.44, 0.01], [0.3, -0.17], [0, -0.22], [-0.3, -0.17],
      ];
      pen.solid(points, '#8a5f3e', { shade: 0.06, weight: 0.8 });
      const window = area([
        [-0.2, 0.02], [-0.08, 0.1], [0.12, 0.1], [0.24, 0.03], [0.2, -0.07], [0.05, -0.11], [-0.14, -0.08],
      ]);
      pen.clip(window, () => {
        pen.tint(window, '#4a2c1c');
        pen.solid([
          [-0.26, -0.01], [-0.1, 0.06], [0.14, 0.07], [0.26, 0.02], [0.14, -0.06], [-0.1, -0.06],
        ], '#7a3f24', { shade: 0.02 });
        for (let k = 0; k < 5; k++) {
          pen.stroke([[-0.18 + k * 0.045, 0.08], [-0.165 + k * 0.045, 0], [-0.18 + k * 0.045, -0.08]], 0.7);
        }
      });
      for (let k = 0; k < 420; k++) {
        const angle = pen.random() * 6.283;
        const m = pen.between(0.52, 1);
        const x = Math.cos(angle) * 0.42 * m;
        const y = Math.sin(angle) * 0.22 * m;
        pen.hair(
          x, y, angle + Math.PI / 2 + pen.jitter(1.1), pen.between(0.06, 0.13),
          ['#2a201e', '#b8602a', '#d98a4a', '#4a342a'][k % 4], 0.8, pen.jitter(0.8), 0.85,
        );
      }
    });
    fallenLeaf(pen, -0.48, -0.36, 0.3, 0.32, '#c29a63');
    fallenLeaf(pen, 0.48, -0.36, 2.85, 0.32, '#b5803f');
    grass(pen, -0.5, -0.34, -0.38, 8, 0.3);
    grass(pen, 0.3, 0.48, -0.4, 9, 0.32);
  },
};
