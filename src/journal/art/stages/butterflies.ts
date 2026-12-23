// The stages of six butterflies, from egg to fresh wings.

import type { Point } from '../pen.ts';
import { freshWings } from './adults.ts';
import { hangCase, husk, silk, slungCase, waistThread } from './cases.ts';
import {
  caterpillar,
  dotRings,
  monarchFace,
  monarchHorns,
  monarchStripes,
  type Rings,
  spine,
  swallowtailBands,
  swelling,
} from './caterpillar.ts';
import { EGGS, lens } from './eggs.ts';
import type { Hand, Stages } from './hand.ts';
import { area, INK, oval, SIDES } from './paths.ts';
import { bark } from './places.ts';
import {
  CABBAGE,
  cabbageLeaf,
  CHERRY,
  cherryLeaf,
  DILL,
  dillPlant,
  leaf,
  milkweedLeaf,
  milkweedStem,
  stem,
  twig,
  WILLOW,
  willowLeaf,
  willowTwig,
} from './plants.ts';

/** Out of a hanging chrysalis, the wings beside the empty skin. */
function outOfHanging(pen: Hand, name: string, skin: string, size: number): void {
  silk(pen, 0.1, 0.39, 0.024);
  husk(pen, 0.1, 0.23, 0.34, -Math.PI / 2, skin);
  freshWings(pen, name, -0.05, 0, size);
}

/** Out of a slung chrysalis, clinging to the stem above it. */
function outOfSlung(pen: Hand, name: string, stemColour: string, skin: string): void {
  stem(pen, [[0.02, -0.53], [0, 0], [0.03, 0.53]], 0.036, 0.028, stemColour);
  husk(pen, 0.1, -0.27, 0.36, 1.35, skin);
  waistThread(pen, [0.02, -0.24], [0.12, -0.23], [0.165, -0.27]);
  freshWings(pen, name, 0, 0.12, 0.42);
}

const CRAWLING_HORNS = [
  { ring: 2, length: 0.17, lean: -0.35, curl: 0.35 },
  { ring: 11, length: 0.1, lean: 0.35, curl: -0.35 },
];
const HANGING_HORNS = [
  { ring: 2, length: 0.13, lean: -0.9, curl: 0.5 },
  { ring: 11, length: 0.08, lean: 0.6, curl: 0.5 },
];

export const MONARCH: Stages = {
  egg(pen) {
    milkweedStem(pen, -0.36);
    milkweedLeaf(pen, [[-0.36, 0.36], [-0.44, 0.1], [-0.42, -0.2]], 0.1);
    milkweedLeaf(pen, [[-0.35, 0.1], [-0.02, 0.36], [0.46, 0.32]], 0.17, { under: 0.1 });
    lens(pen, 0.17, -0.19, 0.31, [0.1, 0.26], EGGS.monarch);
    pen.dab(oval(0.1, 0.262, 0.008, 0.012), '#fff6d0');
    pen.stroke([[0.092, 0.256], [0.1, 0.276], [0.108, 0.256]], 0.6);
  },
  young1(pen) {
    milkweedLeaf(pen, [[-0.52, -0.24], [-0.1, 0.02], [0.5, 0.26]], 0.25);
    // The arc it has chewed, beaded with white sap.
    const arc: Point[] = [[0.02, 0.15], [0.07, 0.09], [0.05, 0.02], [-0.01, -0.01]];
    pen.stroke(arc, 5, '#fbf6ea', pen.ink ? 1 : 0.3, { lift: 0 });
    pen.stroke(arc.map(([x, y]): Point => [x + 0.012, y]), 0.8, '#5a6a3a', 0.8);
    for (const [x, y] of [[0.025, 0.15], [0.07, 0.06], [0, -0.012]] as const) {
      pen.ball(x, y, 0.013, 0.012, '#ffffff', { weight: 0.8 });
    }
    caterpillar(
      pen, [[-0.22, -0.05], [-0.13, -0.022], [-0.04, 0.012], [0.03, 0.045]], 0.027, '#d9dcc0',
      {
        head: INK,
        headSize: 1,
        skin: (rings) => {
          for (let n = 1; n <= 13; n++) {
            pen.dab(rings.body.band(rings.mid(n) - 0.008, rings.mid(n) + 0.012), '#4a4a44', 0.55);
            pen.dab(rings.body.band(rings.mid(n) + 0.02, rings.mid(n) + 0.03), '#e6d267', 0.5);
          }
        },
      },
    );
  },
  young2(pen) {
    milkweedStem(pen, 0.36);
    milkweedLeaf(pen, [[0.36, 0.22], [0.44, 0.4], [0.4, 0.54]], 0.07);
    milkweedLeaf(
      pen, [[0.37, -0.2], [0.02, -0.27], [-0.5, -0.16]], 0.19,
      { eaten: [[0.9, 0.7, 0.05], [0.8, 0.95, 0.05], [0.98, 0.1, 0.05]] },
    );
    caterpillar(
      pen, [[-0.3, -0.1], [-0.14, -0.085], [0.05, -0.075], [0.22, -0.05], [0.33, 0.03]], 0.088, '#f6f2da',
      {
        head: '#f3efd6',
        headSize: 0.72,
        skin: monarchStripes,
        foot: '#2a2528',
        over: (rings) => monarchHorns(pen, rings, 3.6, CRAWLING_HORNS, 6, 0.55),
        face: monarchFace,
      },
    );
  },
  hang(pen) {
    milkweedLeaf(pen, [[-0.5, 0.3], [-0.06, 0.4], [0.5, 0.34]], 0.15);
    silk(pen, 0.06, 0.3, 0.034);
    caterpillar(
      pen, [[0.06, 0.27], [0.09, 0.08], [0.06, -0.14], [-0.03, -0.29], [-0.16, -0.3], [-0.22, -0.19]], 0.078, '#f6f2da',
      {
        face: monarchFace,
        headSize: 0.7,
        skin: monarchStripes,
        foot: '#2a2528',
        over: (rings) => monarchHorns(pen, rings, 3.2, HANGING_HORNS, 0, 0.5),
      },
    );
  },
  pupa(pen) {
    milkweedLeaf(pen, [[-0.5, 0.26], [-0.1, 0.4], [0.5, 0.4]], 0.15);
    hangCase(pen, 'monarch', 0.04, 0.33, 0.72);
  },
  emerging(pen) {
    milkweedLeaf(pen, [[-0.5, 0.34], [-0.06, 0.44], [0.5, 0.38]], 0.12);
    outOfHanging(pen, 'Monarch', '#e6ece4', 0.46);
  },
};

export const BLACK_SWALLOWTAIL: Stages = {
  egg(pen) {
    dillPlant(pen, -0.3, 5);
    lens(pen, 0.19, -0.13, 0.32, [-0.1, 0.16], EGGS.globe('#f2e6a0', DILL));
    pen.dab(oval(-0.1, 0.16, 0.01), '#f6e88a');
  },
  young1(pen) {
    dillPlant(pen, -0.2, 4);
    stem(pen, [[-0.2, -0.3], [0.05, -0.12], [0.4, 0.16]], 0.022, 0.012, DILL);
    caterpillar(
      pen, [[-0.09, -0.12], [0.02, -0.045], [0.13, 0.045], [0.24, 0.14]], 0.058, '#2f2a2c',
      {
        head: INK,
        headSize: 0.8,
        bump: 0.16,
        skin: (rings) => {
          pen.tint(rings.body.band(rings.mid(8) - 0.02, rings.mid(6) + 0.03, -1.2, 1.2, 0.02), '#f6f1e2', 1);
        },
        over: (rings) => {
          for (let n = 1; n <= 13; n++) {
            for (const v of [0.85, 0.3]) {
              const colour = n > 5 && n < 9 ? '#d9cfb8' : '#d9772c';
              pen.dab(oval(...rings.on(n, v * 0.8), 0.008), colour);
              spine(pen, rings, n, v, 0.03, { colour: INK, weight: 1.2 });
            }
          }
        },
      },
    );
  },
  young2(pen) {
    dillPlant(pen, 0.2, 6);
    caterpillar(
      pen, [[0.115, -0.44], [0.105, -0.24], [0.095, -0.02], [0.075, 0.18], [0.04, 0.33]], 0.088, '#9ccb5e',
      {
        head: '#a9d068',
        headSize: 0.74,
        skin: swallowtailBands,
        foot: '#a9cf72',
        face: () => {
          const head = pen.ball(0, 0, 0.86, 1, '#b2d673', { shade: 0.02 });
          pen.clip(head, () => {
            for (const x of [-0.3, 0.25]) pen.stroke([[x, 0.9], [x + 0.16, 0.2], [x, -0.7]], 2.6, INK, 0.95);
          });
        },
      },
    );
  },
  pupa(pen) {
    dillPlant(pen, 0.16, 5);
    const shell = slungCase(
      pen, -0.02, -0.06, 0.74, 1.86, { kind: 'swallowtail', colour: '#a3c765', wing: '#c4dc84', spots: '#ecd35a' },
    );
    waistThread(pen, [0.15, 0.08], shell.at(0.06, -0.2), shell.at(0.1, 0.19));
  },
  pupabrown(pen) {
    stem(pen, [[0.16, -0.53], [0.15, 0], [0.18, 0.52]], 0.036, 0.026, '#b59660');
    for (const [y, s] of [[0.26, 1], [0.36, -1]] as const) {
      stem(pen, [[0.17, y], [0.17 + 0.1 * s, y + 0.12], [0.17 + 0.16 * s, y + 0.18]], 0.016, 0.009, '#b59660');
      for (let k = -3; k <= 3; k++) {
        const angle = Math.PI / 2 - s * 0.4 + k * 0.3;
        const x = 0.17 + 0.16 * s;
        const v = y + 0.18;
        pen.hair(x, v, angle, 0.1, '#8a6a3c', 1.1);
        pen.dab(oval(x + Math.cos(angle) * 0.1, v + Math.sin(angle) * 0.1, 0.008, 0.011), '#7a5a34');
      }
    }
    const shell = slungCase(
      pen, -0.02, -0.08, 0.74, 1.86, { kind: 'swallowtail', colour: '#9a7a54', wing: '#b8986c', spots: '#54402f' },
    );
    waistThread(pen, [0.15, 0.06], shell.at(0.06, -0.2), shell.at(0.1, 0.19));
  },
  emerging(pen) {
    outOfSlung(pen, 'Black Swallowtail', '#a9a862', '#e2d8bd');
  },
};

export const TIGER_SWALLOWTAIL: Stages = {
  egg(pen) {
    twig(pen, [[-0.53, 0.32], [-0.3, 0.4], [-0.05, 0.5]], 0.034, 0.024, '#7a4a3c');
    cherryLeaf(pen, [[-0.36, 0.38], [-0.4, 0.1], [-0.3, -0.22]], 0.1);
    cherryLeaf(pen, [[-0.24, 0.42], [0.08, 0.34], [0.42, 0.14]], 0.14);
    lens(pen, 0.16, -0.2, 0.3, [0.1, 0.33], EGGS.globe('#b9cf5e', CHERRY));
    pen.dab(oval(0.1, 0.335, 0.012), '#d9e88a');
  },
  young1(pen) {
    twig(pen, [[0.3, 0.53], [0.42, 0.4], [0.52, 0.22]], 0.03, 0.022, '#7a4a3c');
    cherryLeaf(pen, [[0.4, 0.4], [0.05, 0.08], [-0.44, -0.3]], 0.23);
    caterpillar(
      pen, [[-0.2, -0.12], [-0.1, -0.035], [0, 0.045], [0.1, 0.12]], 0.048, '#6b4a34',
      {
        top: true,
        head: '#6b4a34',
        headSize: 0.7,
        bump: 0.14,
        shape: (t) => 1 + 0.35 * swelling(t, 0.8, 0.13),
        skin: (rings) => {
          pen.tint(rings.body.band(rings.mid(9), rings.mid(6), -1.2, 1.2, 0.02), '#f4eee0', 1);
          pen.tint(rings.body.band(0, 0.08), '#e9dcc8', 0.9);
          dotRings(pen, rings, 0.45, 0.008, '#c9a884');
          dotRings(pen, rings, -0.45, 0.008, '#c9a884');
        },
      },
    );
  },
  young2(pen) {
    twig(pen, [[0.34, 0.54], [0.44, 0.4], [0.53, 0.2]], 0.034, 0.024, '#7a4a3c');
    cherryLeaf(
      pen, [[0.42, 0.4], [0.05, 0.1], [-0.5, -0.3]], 0.27, { eaten: [[0.93, 0.5, 0.045], [0.84, 0.95, 0.05]] },
    );
    pen.mist(0, 0.02, 0.3, 0.2, '#fbfaea', 0.5, true);
    caterpillar(
      pen, [[-0.3, -0.2], [-0.16, -0.09], [0, 0.03], [0.16, 0.14], [0.24, 0.2]], 0.098, '#86b84c',
      {
        top: true,
        head: '#b08a7c',
        headSize: 0.5,
        shape: (t) => 1 + 0.32 * swelling(t, 0.8, 0.13),
        skin: (rings) => {
          pen.dab(rings.body.band(rings.mid(4) - 0.035, rings.mid(4) - 0.017, -1.2, 1.2, 0.012), '#efd75a');
          pen.dab(rings.body.band(rings.mid(4) - 0.052, rings.mid(4) - 0.035, -1.2, 1.2, 0.012), INK);
          for (const v of [0.4, -0.4]) {
            dotRings(pen, rings, v, 0.0075, '#5a7fb8', 5, 11);
          }
          // The false eyes, each with a dark lid.
          for (const v of [0.5, -0.5]) {
            const [x, y] = rings.body.at(rings.mid(3) + 0.004, v);
            const angle = rings.body.angle(rings.mid(3));
            pen.dab(oval(x, y, 0.046, 0.036, angle), INK);
            pen.dab(oval(x, y, 0.039, 0.029, angle), '#f0dc66');
            pen.dab(oval(x, y, 0.026, 0.021, angle), INK);
            pen.dab(oval(x + 0.002, y, 0.017, 0.013, angle), '#5f86c8');
            pen.shine(oval(x - 0.006, y + 0.007, 0.004), 0.9);
            pen.stroke([
              rings.body.at(rings.mid(3) + 0.047, v * 0.7), rings.body.at(rings.mid(3) + 0.054, v),
              rings.body.at(rings.mid(3) + 0.043, v * 1.3),
            ], 1, INK, 0.8);
          }
        },
      },
    );
  },
  pupa(pen) {
    bark(pen, -0.02, 0.5);
    pen.mist(-0.02, 0, 0.06, 0.5, '#4a3a34', 0.3, true);
    const shell = slungCase(
      pen, -0.1, -0.05, 0.78, 1.9, { kind: 'swallowtail', colour: '#8f7452', wing: '#a98d66', spots: '#4a3828' },
    );
    // Bark-coloured: a dark streak along the side and flecks of lichen.
    shell.detail(() => {
      pen.stroke([[-0.46, -0.02], [-0.1, 0.01], [0.42, 0.02]], 5, '#3a2a20', 0.6);
      for (let k = 0; k < 24; k++) {
        pen.dab(oval(pen.jitter(0.45), pen.jitter(0.15), 0.014, 0.009), k % 2 ? '#5a4632' : '#b7c09a', 0.6);
      }
    });
    waistThread(pen, [0.03, 0.08], shell.at(0.06, -0.2), shell.at(0.1, 0.18));
  },
  emerging(pen) {
    bark(pen, -0.14, 0.26);
    husk(pen, 0.1, -0.28, 0.4, 1.45, '#d6c7a8');
    freshWings(pen, 'Tiger Swallowtail', 0, 0.1, 0.44);
  },
};

export const MOURNING_CLOAK: Stages = {
  /** A collar of small ribbed barrels. */
  egg(pen) {
    twig(pen, [[-0.52, -0.2], [-0.2, -0.05], [0.15, 0.08], [0.5, 0.28]], 0.1, 0.075, '#8f7a4a');
    willowLeaf(pen, [[0.36, 0.22], [0.36, 0.36], [0.3, 0.52]], 0.045);
    willowLeaf(pen, [[-0.36, -0.1], [-0.42, 0.1], [-0.36, 0.3]], 0.045);
    const across = 13;
    for (let k = 0; k < across; k++) {
      for (let r = -2; r <= 2; r++) {
        const t = (k + (r & 1) * 0.5) / across;
        const x = -0.2 + t * 0.38;
        const y = -0.05 + t * 0.145 + r * 0.031 * Math.cos(r * 0.3);
        const f = Math.cos(r * 0.52); // flatter towards the sides of the twig
        pen.solid([
          [x - 0.014, y - 0.014 * f], [x - 0.017, y + 0.008 * f], [x, y + 0.021 * f], [x + 0.017, y + 0.008 * f],
          [x + 0.014, y - 0.014 * f], [x, y - 0.02 * f],
        ], r > 0 ? '#d9b75a' : '#c79a46', { shade: 0.006, weight: 0.8 });
        pen.shine(oval(x - 0.005, y + 0.006, 0.004), 0.8);
      }
    }
  },
  young1(pen) {
    willowTwig(pen, 0.38);
    const leafBlade = leaf(
      pen, [[0.36, 0.4], [0.1, 0.16], [-0.36, -0.36]], 0.16, WILLOW,
      { peak: 0.42, veins: 11, teeth: 0.02, eaten: [[0.94, 0.3, 0.05], [0.87, -0.6, 0.05], [0.84, 0.9, 0.05]] },
    );
    // Threads of silk across the leaf, then two rows of caterpillars side by side.
    for (let k = 0; k < 26; k++) {
      pen.stroke([
        [pen.between(-0.3, 0.2), pen.between(-0.3, 0.2)], [pen.between(-0.3, 0.2), pen.between(-0.3, 0.2)],
      ], 0.35, '#ffffff', 0.5);
    }
    for (let r = 0; r < 2; r++) {
      for (let k = 0; k < 7; k++) {
        const v = -0.86 + k * 0.29;
        const [x0, y0] = leafBlade.at(0.33 + r * 0.22 - Math.abs(v) * 0.04, v);
        const [x1, y1] = leafBlade.at(0.51 + r * 0.22 - Math.abs(v) * 0.04, v * (r ? 0.9 : 1));
        caterpillar(
          pen, [[x0, y0], [(x0 + x1) / 2 + 0.006, (y0 + y1) / 2], [x1, y1]], 0.0165, '#4a4038',
          {
            top: true,
            head: '#17141a',
            headSize: 1.05,
            over: (rings) => {
              for (let n = 2; n <= 12; n += 2) {
                for (const side of SIDES) spine(pen, rings, n, side, 0.02, { weight: 0.7 });
              }
            },
          },
        );
      }
    }
  },
  young2(pen) {
    willowTwig(pen, -0.24);
    willowLeaf(pen, [[-0.3, -0.2], [-0.44, -0.02], [-0.46, 0.24]], 0.055);
    willowLeaf(pen, [[0.34, -0.18], [0.4, 0.06], [0.34, 0.34]], 0.055, { eaten: [[0.85, 0.7, 0.04]] });
    willowLeaf(pen, [[0, -0.22], [0.16, -0.38], [0.38, -0.46]], 0.05);
    caterpillar(
      pen, [[-0.34, -0.115], [-0.16, -0.09], [0.02, -0.085], [0.18, -0.06], [0.29, 0.01]], 0.076, '#2b272b',
      {
        head: INK,
        headSize: 0.74,
        foot: '#b5552e',
        skin: (rings) => {
          for (let k = 0; k < 240; k++) {
            pen.dab(oval(...rings.body.at(pen.random(), pen.jitter(0.95)), 0.0042), '#d9d6cc', 0.85);
          }
        },
        over: (rings) => {
          for (let n = 1; n <= 13; n++) {
            for (const v of [0.98, 0.5, -0.1]) {
              if (n > 1 || v > 0.4) {
                spine(pen, rings, n, v, v > 0.9 ? 0.105 : 0.07, { colour: '#17141a', weight: 2, twigs: 3 });
              }
            }
            if (n > 2 && n < 12) {
              pen.tint(oval(...rings.on(n, 0.74), 0.02, 0.017), '#cf4a26', 1);
            }
          }
        },
      },
    );
  },
  pupa(pen) {
    willowTwig(pen, 0.38);
    willowLeaf(pen, [[-0.34, 0.4], [-0.42, 0.2], [-0.36, -0.02]], 0.05);
    willowLeaf(pen, [[0.4, 0.46], [0.45, 0.26], [0.38, 0.06]], 0.05);
    hangCase(pen, 'cloak', 0, 0.37, 0.78);
  },
  emerging(pen) {
    willowTwig(pen, 0.42);
    willowLeaf(pen, [[0.38, 0.48], [0.46, 0.3], [0.42, 0.1]], 0.045);
    outOfHanging(pen, 'Mourning Cloak', '#cfc0ae', 0.45);
  },
};

/** The two clubbed, bristly horns behind its head. */
function viceroyHorns(pen: Hand, rings: Rings): void {
  const colour = '#4a3022';
  for (const k of [0, 1]) {
    const [x, y] = rings.body.at(rings.mid(2) - k * 0.03, 0.85);
    const angle = 1 + k * 0.75;
    const at = (t: number): Point => {
      const bent = angle + (k - 0.6) * t * 0.5;
      return [x + Math.cos(bent) * t * 0.15, y + Math.sin(bent) * t * 0.15];
    };
    pen.stroke([at(0), at(0.35), at(0.7)], 2.6, colour, 0.97, { lift: 0.1 });
    pen.stroke([at(0.55), at(0.8), at(1)], 4.6, colour, 0.97, { lift: 0.1 });
    for (let n = 2; n < 9; n++) {
      for (const side of SIDES) pen.hair(...at(n / 8), angle + side * 1.2, 0.02, '#2a1c14', 1);
    }
  }
}

export const VICEROY: Stages = {
  egg(pen) {
    willowTwig(pen, 0.4);
    willowLeaf(pen, [[-0.34, 0.4], [-0.42, 0.16], [-0.34, -0.12]], 0.05);
    willowLeaf(pen, [[-0.1, 0.4], [-0.06, 0.2], [-0.13, -0.04]], 0.055);
    lens(pen, 0.19, -0.13, 0.32, [-0.13, -0.03], EGGS.pitted);
    pen.dab(oval(-0.13, -0.035, 0.012), '#8a9a5a');
  },
  young1(pen) {
    willowTwig(pen, 0.4);
    willowLeaf(pen, [[-0.34, 0.4], [-0.44, 0.2], [-0.4, -0.04]], 0.05);
    willowLeaf(pen, [[0.34, 0.46], [0.44, 0.28], [0.42, 0.06]], 0.05);
    leaf(pen, [[0.18, 0.43], [0.06, 0.22], [-0.02, 0.02]], 0.1, WILLOW, { peak: 0.5, blunt: 0.5, veins: 8 });
    // Eaten back from the tip, but for the bare rib it rests on.
    pen.clear(area([[-0.12, 0.04], [0, 0.07], [0.1, 0], [0.1, -0.12], [-0.14, -0.12]]));
    pen.stroke([[-0.08, 0.055], [-0.03, 0.075], [0, 0.055], [0.05, 0.07]], 1, '#6a5a2a');
    pen.stroke([[0.02, 0.1], [-0.03, -0.08], [-0.12, -0.36]], 2, '#a9b56a');
    caterpillar(
      pen, [[-0.025, 0], [-0.045, -0.08], [-0.075, -0.18], [-0.105, -0.27]], 0.036, '#6d4a34',
      {
        head: '#8a6242',
        headSize: 0.95,
        bump: 0.2,
        skin: (rings) => {
          pen.tint(rings.body.band(rings.mid(9), rings.mid(7), -1.2, 1.2), '#f0e6d2', 1);
        },
        over: (rings) => {
          spine(pen, rings, 2, 0.7, 0.035, { colour: '#4a3022', weight: 2.2 });
          spine(pen, rings, 9, 0.8, 0.018, { colour: '#4a3022', weight: 2.2 });
        },
      },
    );
  },
  young2(pen) {
    willowTwig(pen, -0.24);
    willowLeaf(pen, [[-0.32, -0.2], [-0.46, -0.02], [-0.48, 0.2]], 0.055);
    willowLeaf(
      pen, [[0.36, -0.16], [0.45, 0.06], [0.42, 0.32]], 0.055, { eaten: [[0.75, 0.8, 0.04], [0.9, 0.2, 0.04]] },
    );
    willowLeaf(pen, [[0.05, -0.2], [0.2, -0.36], [0.4, -0.42]], 0.05);
    caterpillar(
      pen, [[-0.32, -0.11], [-0.14, -0.08], [0.04, -0.08], [0.2, -0.05], [0.3, 0.04]], 0.082, '#7a6844',
      {
        head: '#8a6242',
        headSize: 0.72,
        bump: 0.18,
        foot: '#8a7a56',
        shape: (t) => 1 + 0.24 * swelling(t, 0.82, 0.07) + 0.12 * swelling(t, 0.12, 0.07),
        skin: (rings) => {
          for (const [n, v, r] of [
            [9, 0.8, 0.03], [8, 0.55, 0.042], [7, 0.5, 0.045], [6, 0.75, 0.034], [7.6, 0.15, 0.026],
          ] as const) {
            pen.dab(oval(...rings.on(n, v), r, r * 0.8, 0.3), '#f4ead8', 0.95);
          }
          for (const n of [13, 12, 11, 10, 9, 8, 7, 6]) {
            pen.dab(oval(...rings.on(n, -0.7), 0.03, 0.02), '#efe4ce', 0.8);
          }
          pen.tint(rings.body.band(rings.mid(2), 1), '#8f7f52', 0.5);
          for (let k = 0; k < 70; k++) {
            pen.dab(
              oval(...rings.body.at(pen.random(), pen.jitter(0.95)), pen.between(0.004, 0.011), 0.004),
              k % 3 ? '#4a3a24' : '#c9b98a', 0.7,
            );
          }
          for (const n of [4, 5, 10, 11]) pen.dab(oval(...rings.on(n, 0.4), 0.008), '#5f86b8');
        },
        over: (rings) => {
          viceroyHorns(pen, rings);
          for (const n of [5, 11, 12]) {
            const [x, y] = rings.on(n, 0.95);
            pen.ball(x, y, 0.018, 0.02, '#6a5434', { weight: 0.8, shade: 0.006 });
          }
        },
      },
    );
  },
  pupa(pen) {
    willowTwig(pen, 0.38);
    willowLeaf(pen, [[-0.34, 0.4], [-0.42, 0.2], [-0.36, -0.02]], 0.05);
    willowLeaf(pen, [[0.4, 0.46], [0.47, 0.26], [0.42, 0.06]], 0.05);
    hangCase(pen, 'viceroy', -0.04, 0.37, 0.78);
  },
  emerging(pen) {
    willowTwig(pen, 0.42);
    willowLeaf(pen, [[-0.36, 0.42], [-0.46, 0.24], [-0.42, 0.04]], 0.045);
    outOfHanging(pen, 'Viceroy', '#d6c4a8', 0.46);
  },
  bed(pen) {
    twig(pen, [[-0.52, 0.24], [-0.2, 0.31], [0.15, 0.34], [0.52, 0.42]], 0.05, 0.034, '#96784a');
    willowLeaf(pen, [[-0.36, 0.28], [-0.46, 0.06], [-0.42, -0.24]], 0.055, { rib: '#efe0a0' });
    leaf(pen, [[0.36, 0.39], [0.46, 0.16], [0.42, -0.12]], 0.055, '#d9c04f', { veins: 9, slant: 0.14 });
    pen.stroke([[-0.01, 0.31], [0, 0.22], [-0.01, 0.14]], 3.4, '#a9a04a');
    const points: Point[] = [
      [-0.05, 0.17], [0.04, 0.17], [0.085, 0.06], [0.1, -0.08], [0.085, -0.22], [0.05, -0.32], [-0.03, -0.33],
      [-0.075, -0.23], [-0.095, -0.08], [-0.085, 0.06],
    ];
    const roll = pen.solid(points, '#a8a84c', { shade: 0.045, weight: 1.2 });
    pen.clip(roll, () => {
      pen.tint(area([[-0.12, 0.2], [0, 0.2], [0.02, -0.4], [-0.12, -0.4]]), '#c9b75a', 0.7);
      for (let k = 0; k < 8; k++) {
        pen.stroke([[0.02, 0.1 - k * 0.05], [0.06, 0.13 - k * 0.05], [0.1, 0.13 - k * 0.05]], 0.6, INK, 0.5);
      }
      pen.stroke([[0, 0.18], [0.025, -0.08], [0.01, -0.34]], 1.3, INK, 0.8);
      for (let k = 0; k < 7; k++) {
        pen.stroke([[-0.02, 0.1 - k * 0.06], [0.02, 0.09 - k * 0.06], [0.05, 0.11 - k * 0.06]], 1.1, '#fffaf0', 0.9);
      }
    });
    // Its head end in the mouth of the roll.
    pen.ball(0.012, -0.325, 0.05, 0.03, '#4a3a24', { shade: 0 });
    pen.ball(0.012, -0.325, 0.032, 0.026, '#8a6242', { shade: 0.008 });
    for (const side of SIDES) {
      pen.stroke([[0.012 + 0.014 * side, -0.34], [0.012 + 0.024 * side, -0.375]], 1.8, '#4a3022');
    }
    pen.stroke([[-0.03, -0.3], [-0.1, -0.37], [-0.11, -0.46]], 1.8, '#a9a04a');
    // Silk wound round the twig and the leaf's stem.
    for (let k = 0; k < 6; k++) {
      const x = -0.05 + k * 0.017;
      pen.stroke([[x, 0.36], [x + 0.012, 0.32], [x + 0.004, 0.27 - (k % 2) * 0.04]], 1.5, '#fffaf0', 1);
      pen.stroke([[x + 0.008, 0.36], [x + 0.02, 0.32], [x + 0.011, 0.27]], 0.5, '#6a5a48', 0.8);
    }
  },
};

export const CABBAGE_WHITE: Stages = {
  egg(pen) {
    cabbageLeaf(pen, [[-0.5, -0.46], [-0.28, -0.02], [-0.12, 0.5]], 0.24);
    lens(pen, 0.19, -0.1, 0.32, [-0.2, 0.22], EGGS.white);
    pen.dab(oval(-0.2, 0.225, 0.008, 0.014), '#f3cf3f');
    pen.stroke([[-0.206, 0.215], [-0.2, 0.24], [-0.194, 0.215]], 0.6);
  },
  young1(pen) {
    cabbageLeaf(
      pen, [[-0.52, -0.3], [-0.02, -0.04], [0.52, 0.24]], 0.36,
      { eaten: [[0.42, 0.5, 0.035], [0.52, -0.42, 0.045], [0.66, 0.42, 0.035], [0.7, -0.5, 0.03], [0.3, -0.5, 0.03]] },
    );
    caterpillar(
      pen, [[-0.12, 0.015], [-0.03, 0.055], [0.06, 0.1], [0.14, 0.145]], 0.029, '#aecb6a',
      {
        headSize: 0.92,
        head: '#b5cd74',
        skin: (rings) => pen.dab(rings.body.band(0, 1, 0.35, 0.6), '#eee28a', 0.9),
        over: (rings) => {
          for (let n = 1; n < 14; n++) {
            for (const v of [1, 0.5]) spine(pen, rings, n, v, 0.02, { colour: '#6a7a4a', weight: 0.6 });
          }
        },
      },
    );
  },
  young2(pen) {
    cabbageLeaf(
      pen, [[-0.52, -0.36], [-0.04, -0.18], [0.52, 0.02]], 0.32,
      { eaten: [[0.36, 0.62, 0.06], [0.62, 0.7, 0.05], [0.8, 0.4, 0.05], [0.3, -0.5, 0.05]] },
    );
    caterpillar(
      pen, [[-0.34, -0.17], [-0.17, -0.09], [0.02, -0.04], [0.18, 0.02], [0.31, 0.09]], 0.066, '#8fba5a',
      {
        head: '#97c063',
        headSize: 0.72,
        bump: 0.06,
        foot: '#9cc46c',
        skin: (rings) => {
          pen.dab(rings.body.band(0, 1, 0.74, 0.86), '#f0e070', 0.95);
          for (let n = 1; n < 14; n++) {
            pen.dab(oval(...rings.on(n, -0.3), 0.008, 0.005), '#f0dc5a');
            pen.dab(oval(...rings.body.at(rings.mid(n) - 0.016, -0.32), 0.005, 0.004), '#f0dc5a');
          }
          for (let k = 0; k < 200; k++) {
            pen.dab(oval(...rings.body.at(pen.random(), pen.jitter(0.95)), 0.0028), k % 2 ? '#5f8a3c' : '#d6e8a0', 0.7);
          }
        },
        over: (rings) => {
          for (let k = 0; k < 90; k++) {
            const t = pen.random();
            const v = pen.between(-0.2, 1);
            const [x, y] = rings.body.at(t, v);
            pen.hair(x, y, rings.body.angle(t) + Math.PI / 2 * v + pen.jitter(0.3), 0.02, '#6a8a4a', 0.5);
          }
        },
      },
    );
  },
  pupa(pen) {
    stem(pen, [[0.15, -0.53], [0.14, 0], [0.17, 0.53]], 0.05, 0.04, '#b59f78');
    pen.solid([
      [0.12, 0.3], [-0.02, 0.42], [-0.2, 0.43], [-0.36, 0.34], [-0.24, 0.3], [-0.06, 0.29],
    ], CABBAGE, { shade: 0.03 });
    pen.stroke([[0.13, 0.3], [-0.06, 0.36], [-0.32, 0.345]], 1.6, '#eef3dc');
    const shell = slungCase(
      pen, -0.02, -0.1, 0.7, 1.8, { kind: 'white', colour: '#b9c98a', wing: '#cdd9a2', spots: '#5a4a34' },
    );
    pen.at(-0.02, -0.1, 0.7, 1.8, () => {
      pen.stroke([[-0.4, 0.02], [-0.16, 0.1], [0.1, 0.14], [0.4, 0.03]], 1.4, '#eadf8a', 0.8);
    });
    waistThread(pen, [0.13, 0.04], shell.at(0.06, -0.16), shell.at(0.05, 0.15));
  },
  emerging(pen) {
    outOfSlung(pen, 'Cabbage White', '#b59f78', '#e6e4c8');
  },
};
