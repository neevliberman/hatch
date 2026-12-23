// The stages of a bumble bee, a dragonfly, two beetles, a mantis, a katydid and a cicada.

import { beetle, cicada, dragon, mantis } from '../bodies.ts';
import { mix, type Point } from '../pen.ts';
import type { BeetleSpecies, CicadaSpecies, DragonSpecies } from '../species.ts';
import { recipe, restingBee, standClear } from './adults.ts';
import { beetlePupa, eggCase } from './cases.ts';
import { EGGS, fillGlass, lens } from './eggs.ts';
import type { Hand, Stages } from './hand.ts';
import { beeCocoon, type Cocoon, grub, honeyPot, mouseNest } from './nest.ts';
import { area, everyNth, INK, oval, poly, ribbon, SIDES } from './paths.ts';
import { bark, burrow, pond, soil } from './places.ts';
import { aphidLeaf, leaf, mantisStem, oakLeaf, stem, tallGrass, twig } from './plants.ts';
import {
  aphid,
  cicadaNymph,
  dragonflyNymph,
  fireflyLarva,
  ladyBeetleLarva,
  youngKatydid,
  youngMantis,
} from './young.ts';

const BUMBLE_BEE = recipe('Common Eastern Bumble Bee', 'bee');

/** A lump of wax and pollen, for eggs and grubs. */
function waxLump(pen: Hand, x: number, y: number, rx: number, ry: number, spread = rx): void {
  const lump = pen.ball(x, y, rx, ry, '#b98a42', { shade: 0.04 });
  pen.clip(lump, () => {
    for (let k = 0; k < 30; k++) {
      pen.dab(oval(x + pen.jitter(spread), y + pen.jitter(ry), 0.014, 0.009), k % 2 ? '#8f6428' : '#e0b45c', 0.6);
    }
  });
}

export const COMMON_EASTERN_BUMBLE_BEE: Stages = {
  egg(pen) {
    mouseNest(pen);
    waxLump(pen, -0.04, -0.12, 0.19, 0.1, 0.18);
    for (const [x, y, angle] of [
      [-0.13, -0.16, 0.3], [-0.09, -0.175, -0.2], [-0.05, -0.165, 0.5], [-0.01, -0.18, 0.1], [0.03, -0.165, -0.4],
    ] as const) {
      pen.ball(x, y, 0.034, 0.0125, '#fbf6e4', { turn: angle, shade: 0.006, weight: 0.8 });
    }
    honeyPot(pen, 0.23, -0.12, 1.15);
    restingBee(pen, BUMBLE_BEE, -0.03, 0.02, 0.33, 1.45);
  },
  young1(pen) {
    mouseNest(pen);
    waxLump(pen, -0.05, -0.09, 0.24, 0.17);
    const cradle = pen.ball(-0.05, -0.09, 0.195, 0.13, '#7a5226', { shade: 0 });
    pen.clip(cradle, () => {
      pen.mist(-0.05, 0, 0.2, 0.1, '#2a1a10', 0.5, true);
      for (const [x, y, angle] of [
        [-0.17, -0.05, 0.5], [-0.05, -0.03, 2.2], [0.075, -0.06, 4], [-0.12, -0.15, 3.3], [0.01, -0.155, 1.1],
      ] as const) {
        grub(pen, x, y, 0.083, angle);
      }
    });
    honeyPot(pen, 0.25, -0.17, 1.05);
    restingBee(pen, BUMBLE_BEE, 0.12, 0.15, 0.29, 0.9);
  },
  pupa(pen) {
    mouseNest(pen);
    for (const [x, y] of [
      [-0.2, 0], [-0.09, 0.035], [0.03, 0.03], [0.14, -0.01], [-0.24, -0.11], [-0.13, -0.08], [-0.01, -0.085],
      [0.1, -0.12], [-0.17, -0.2], [-0.05, -0.21], [0.05, -0.23],
    ] as const) {
      beeCocoon(pen, x, y, 1.12);
    }
    honeyPot(pen, 0.25, -0.17, 1.05);
    restingBee(pen, BUMBLE_BEE, -0.03, 0.08, 0.31, 1.45);
  },
  nest(pen) {
    mouseNest(pen);
    for (const [x, y, state] of [
      [-0.2, 0.04, 'closed'], [-0.09, 0.08, 'empty'], [0.03, 0.07, 'closed'], [0.14, 0.03, 'honey'],
      [-0.24, -0.08, 'empty'], [-0.13, -0.05, 'honey'], [-0.01, -0.055, 'empty'], [0.1, -0.09, 'closed'],
      [0.2, -0.1, 'honey'], [-0.18, -0.18, 'empty'], [-0.06, -0.18, 'closed'], [0.05, -0.2, 'honey'],
    ] as const) {
      beeCocoon(pen, x, y, 1.12, state);
    }
    restingBee(pen, BUMBLE_BEE, -0.04, 0.06, 0.29, 1.2);
    for (const [x, y, turn] of [[-0.2, -0.12, -0.6], [0.17, -0.12, 2.5], [0.2, 0.13, 3.9]] as const) {
      restingBee(pen, BUMBLE_BEE, x, y, 0.16, turn);
    }
  },
  colony(pen) {
    mouseNest(pen);
    let count = 0;
    for (let r = 0; r < 6; r++) {
      for (let q = 0; q < 7; q++) {
        const x = -0.29 + q * 0.097 + (r % 2) * 0.045;
        const y = 0.2 - r * 0.087;
        if (Math.hypot(x / 0.33, (y + 0.02) / 0.31) >= 1) continue; // outside the nest
        const hatched = (count * 7 + r) % 5 < 3;
        count++;
        const state: Cocoon = !hatched ? 'closed' : count % 3 ? 'honey' : 'empty';
        beeCocoon(pen, x, y, 0.98, state);
      }
    }
    restingBee(pen, BUMBLE_BEE, 0.02, 0, 0.27, 0.7);
    for (const [x, y, turn] of [
      [-0.22, 0.12, 1], [-0.05, 0.2, 2.5], [0.17, 0.17, 4], [-0.24, -0.09, -0.3], [-0.09, -0.2, 0.5], [0.13, -0.19, 2],
      [0.27, -0.04, 1.2], [-0.12, 0.02, 5], [0.36, 0.27, -0.8],
    ] as const) {
      restingBee(pen, BUMBLE_BEE, x, y, pen.between(0.13, 0.165), turn);
    }
  },
};

/** Water at the foot of the reeds. */
function reedWater(pen: Hand): void {
  pen.tint(area([[-0.5, -0.36], [0, -0.35], [0.5, -0.36], [0.4, -0.48], [0, -0.52], [-0.4, -0.48]]), '#9cc0b4', 0.7);
  for (let k = 0; k < 7; k++) {
    const x = -0.37 + k * 0.12;
    const y = -0.39 - (k % 3) * 0.03;
    pen.stroke([[-0.42 + k * 0.12, y], [x, -0.385 - (k % 3) * 0.03], [-0.32 + k * 0.12, y]], 0.7, '#4d7a80', 0.8);
  }
}

/** A dragonfly just out: pale, with its soft wings hanging down beside it. */
function freshDragonfly(pen: Hand, sp: DragonSpecies): void {
  for (const side of SIDES) {
    for (const [slope, length, wide] of [[-1.02, 0.84, 0.1], [-1.3, 0.78, 0.12]] as const) {
      const angle = side > 0 ? slope : Math.PI - slope;
      /** A place on the wing: t from its root to its tip, v across. */
      const at = (t: number, v: number): Point => [
        0.05 * side + Math.cos(angle) * t * length - Math.sin(angle) * v * side,
        0.36 + Math.sin(angle) * t * length + Math.cos(angle) * v * side,
      ];
      const rim = [
        at(0, 0.02), at(0.3, wide * 0.7), at(0.7, wide * 0.8), at(0.96, wide * 0.5), at(1, 0), at(0.9, -wide * 0.6),
        at(0.5, -wide * 0.7), at(0.15, -wide * 0.4),
      ];
      const wing = area(rim);
      pen.clear(wing);
      pen.tint(wing, '#e3ead9', 0.7);
      pen.stroke(rim, 1, INK, 0.85, { closed: true });
      pen.clip(wing, () => {
        for (const v of [-0.4, 0, 0.4]) pen.stroke([at(0, 0), at(0.5, wide * v), at(1, wide * v * 1.2)], 0.5, INK, 0.6);
        for (let k = 1; k < 9; k++) pen.stroke([at(k / 9, -wide), at(k / 9, wide)], 0.35, INK, 0.4);
      });
    }
  }
  pen.at(0, 0, 1, 0, () => standClear(pen, () => dragon(pen, sp)));
}

export const COMMON_WHITETAIL: Stages = {
  egg(pen) {
    pond(pen, 0.3);
    for (const r of [0.03, 0.06, 0.1]) {
      pen.stroke([
        [-0.24 - r, 0.305], [-0.24, 0.305 + r * 0.22], [-0.24 + r, 0.305], [-0.24, 0.305 - r * 0.22],
      ], 0.8, '#3f6a72', 0.8, { closed: true });
    }
    for (const [x, y] of [
      [-0.24, 0.24], [-0.22, 0.17], [-0.26, 0.12], [-0.21, 0.06], [-0.25, 0], [-0.28, -0.07], [-0.22, -0.12],
      [-0.26, -0.18], [-0.2, -0.22],
    ] as const) {
      pen.ball(x, y, 0.01, 0.008, '#f0dca0', { weight: 0.6, shade: 0.002 });
    }
    lens(pen, 0.17, -0.03, 0.3, [-0.23, -0.15], EGGS.pond, '#cfe2d0');
  },
  /** Water fleas: the first prey. */
  young1(pen) {
    pond(pen, 0.36, -0.2);
    pen.mist(0, -0.15, 0.2, 0.08, '#3a2c20', 0.35, true);
    pen.at(0.02, -0.02, 0.34, -0.7, () => dragonflyNymph(pen, '#b8a676', true));
    for (const [x, y] of [[-0.3, 0.1], [0.24, 0.16], [-0.2, 0.2], [0.33, 0]] as const) {
      pen.ball(x, y, 0.011, 0.016, '#e6d2a8', { weight: 0.6, shade: 0.003 });
      pen.hair(x, y + 0.012, 0.6, 0.03, INK, 0.5);
      pen.hair(x, y + 0.012, 2.5, 0.03, INK, 0.5);
    }
  },
  /** Silt settles over it. */
  young2(pen) {
    pond(pen, 0.42, -0.04);
    pen.mist(0, -0.22, 0.36, 0.2, '#33261c', 0.5, true);
    pen.at(0, -0.12, 0.64, -0.5, () => dragonflyNymph(pen, '#8d7850'));
    const silt: Point[] = [
      [-0.5, -0.36], [-0.3, -0.3], [-0.12, -0.35], [0.06, -0.33], [0.3, -0.38], [0.42, -0.42], [0.2, -0.6],
      [-0.4, -0.6],
    ];
    for (let k = 0; k < 40; k++) {
      pen.dab(
        oval(-0.05 + pen.jitter(0.34), -0.2 + pen.jitter(0.2), pen.between(0.008, 0.02), 0.006, pen.jitter(0.5)),
        k % 2 ? '#84705a' : '#6a5744', 0.75,
      );
    }
    pen.clip(area([[-0.5, -0.2], [0.45, -0.2], [0.4, -0.42], [0.2, -0.48], [-0.2, -0.48], [-0.45, -0.4]]), () =>
      pen.tint(area(silt), '#84705a', 0.7),
    );
  },
  emerging(pen) {
    for (const [x, lean, height] of [[-0.34, -0.05, 0.74], [0.38, 0.06, 0.8], [0.3, -0.03, 0.6]] as const) {
      const blade: Point[] = [[x, -0.5], [x + lean * 0.5, -0.5 + height * 0.5], [x + lean, -0.5 + height]];
      leaf(pen, blade, 0.016, '#9cba6a', { veins: 0 });
    }
    reedWater(pen);
    stem(pen, [[0.03, -0.45], [0, 0], [0.02, 0.53]], 0.034, 0.022, '#a3b86a');
    // The split skin, white threads and all.
    pen.at(0, -0.2, 0.36, 0.05, () => {
      dragonflyNymph(pen, '#cdb88c');
      pen.solid([
        [0, 0.4], [0.035, 0.28], [0.03, 0.1], [0, 0.02], [-0.03, 0.1], [-0.035, 0.28],
      ], '#4a3828', { shade: 0, weight: 0.9 });
      for (const side of SIDES) {
        pen.stroke([[0.02 * side, 0.3], [0.05 * side, 0.2], [0.02 * side, 0.08]], 0.6, '#fffaf0', 0.8);
      }
    });
    pen.at(0, 0.17, 0.4, -0.04, () =>
      freshDragonfly(pen, { ...recipe('Common Whitetail', 'dragon'), f: '#c9b27e', thx: '#a58f66' }),
    );
  },
};

export const ASIAN_LADY_BEETLE: Stages = {
  egg(pen) {
    aphidLeaf(pen, [[-0.5, 0.02], [-0.1, 0.28], [0.46, 0.36]], 0.17);
    for (const [x, y, angle] of [
      [-0.28, 0.16, 0.4], [-0.22, 0.22, 1.3], [-0.17, 0.15, 2.4], [-0.3, 0.24, -0.4],
    ] as const) {
      aphid(pen, x, y, 0.035, angle);
    }
    lens(pen, 0.15, -0.18, 0.32, [0.12, 0.3], EGGS.stood);
    for (let k = 0; k < 11; k++) {
      pen.ball(
        0.09 + (k % 4) * 0.017, 0.285 + Math.floor(k / 4) * 0.017, 0.0065, 0.009, '#f3cb52',
        { weight: 0.5, shade: 0.001 },
      );
    }
  },
  young1(pen) {
    aphidLeaf(pen, [[-0.52, -0.3], [-0.02, 0.02], [0.52, 0.26]], 0.32);
    for (const [x, y, angle] of [
      [0.2, 0.12, 0.4], [0.27, 0.2, 1.4], [0.17, 0.22, 2.6], [0.33, 0.11, -0.6], [-0.3, -0.04, 0.9], [-0.26, -0.2, 2],
      [0.06, 0.26, 0.4],
    ] as const) {
      aphid(pen, x, y, 0.062, angle);
    }
    pen.at(-0.03, 0, 0.27, -0.95, () => ladyBeetleLarva(pen, false));
  },
  young2(pen) {
    aphidLeaf(pen, [[-0.52, -0.34], [-0.02, -0.04], [0.52, 0.22]], 0.36);
    for (const [x, y, angle] of [
      [0.33, 0.12, 0.4], [0.36, 0.25, 1.4], [0.22, 0.28, 2.6], [-0.36, -0.05, 0.9], [-0.22, 0.12, 2], [0.1, -0.27, 2.2],
    ] as const) {
      aphid(pen, x, y, 0.062, angle);
    }
    pen.at(-0.03, -0.01, 0.6, -0.95, () => ladyBeetleLarva(pen, true));
  },
  pupa(pen) {
    aphidLeaf(pen, [[-0.52, -0.34], [-0.02, -0.04], [0.52, 0.22]], 0.36);
    pen.mist(0.02, -0.06, 0.26, 0.2, '#3f5a2a', 0.4, true);
    pen.at(0, 0, 0.52, 0.5, () => {
      for (let k = 0; k < 14; k++) {
        pen.hair(pen.jitter(0.14), -0.36 + pen.jitter(0.04), -Math.PI / 2 + pen.jitter(1.4), 0.12, '#2a262a', 1.1);
      }
      pen.ball(0, -0.38, 0.15, 0.07, '#3a353a', { shade: 0.01 });
      beetlePupa(pen, '#ec8a34', true);
    });
  },
  emerging(pen) {
    aphidLeaf(pen, [[-0.52, -0.34], [-0.02, -0.04], [0.52, 0.22]], 0.36);
    pen.at(-0.2, -0.12, 0.34, 0.9, () => {
      pen.ball(0, -0.38, 0.15, 0.07, '#3a353a', { shade: 0.01 });
      beetlePupa(pen, '#e6cda0', false);
      pen.solid([
        [0, 0.42], [0.07, 0.25], [0.05, 0], [0, -0.08], [-0.05, 0], [-0.07, 0.25],
      ], '#5a4632', { shade: 0, weight: 0.9 });
    });
    // Its spots come later, as it hardens.
    const pale: BeetleSpecies = { ...recipe('Asian Lady Beetle', 'beetle'), f: '#f3c96a', marks: [] };
    pen.at(0.13, 0.08, 0.42, -0.9, () => standClear(pen, () => beetle(pen, pale)));
  },
};

function earthworm(pen: Hand): void {
  const colour = '#cf9684';
  const body = ribbon(
    [[0.46, 0.1], [0.38, 0.06], [0.31, -0.03], [0.34, -0.13], [0.42, -0.2], [0.4, -0.3], [0.3, -0.34]],
    (t) => 0.021 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12)) ** 0.4,
  );
  const outline = poly(body.outline());
  pen.clear(outline);
  pen.tint(outline, colour);
  pen.clip(outline, () => {
    pen.dab(body.band(0.24, 0.36), '#b9705e', 0.7); // its smooth saddle
    for (let k = 1; k < 30; k++) pen.stroke([body.at(k / 30, -1), body.at(k / 30, 1)], 0.45, '#7a3f34', 0.6);
  });
  pen.round(outline, colour, 0.014);
  pen.stroke(everyNth(body.outline(), 3), 0.9, INK, 0.85, { closed: true });
}

export const BIG_DIPPER_FIREFLY: Stages = {
  egg(pen) {
    soil(pen, 0.26);
    for (const [x, y] of [[-0.26, 0.1], [-0.235, 0.095], [-0.25, 0.078], [-0.225, 0.118], [-0.275, 0.083]] as const) {
      pen.ball(x, y, 0.012, 0.012, '#f3ecca', { weight: 0.6, shade: 0.002 });
    }
    lens(pen, 0.15, -0.12, 0.3, [-0.25, 0.095], EGGS.soil, '#6f5440');
  },
  young1(pen) {
    soil(pen, 0.26);
    burrow(pen, 0, -0.06, 0.24, 0.11, 0.05);
    fireflyLarva(pen, 0, -0.06, 0.3, '#8a6a58');
  },
  /** On the heels of an earthworm. */
  young2(pen) {
    soil(pen, 0.26);
    burrow(pen, 0, -0.08, 0.38, 0.17, 0.04);
    earthworm(pen);
    fireflyLarva(pen, -0.05, -0.09, 0.56);
  },
  /** Pale and soft, legs folded, tail still alight. */
  pupa(pen) {
    soil(pen, 0.26);
    burrow(pen, 0, -0.1, 0.33, 0.2, 0.04);
    if (pen.ink) pen.mist(-0.02, -0.1, 0.3, 0.19, '#dcec7a', 0.4, true);
    pen.at(0, -0.1, 0.56, -0.12, () => {
      const colour = '#f0dfb8';
      for (const x of [0.02, 0.1, 0.18]) {
        pen.stroke([[x, -0.08], [x + 0.06, -0.21], [x - 0.06, -0.24]], 2.6, '#d9bd90');
      }
      const abdomen = pen.solid([
        [0.02, 0.16], [-0.16, 0.2], [-0.34, 0.13], [-0.46, -0.02], [-0.48, -0.16], [-0.38, -0.14], [-0.24, -0.09],
        [-0.06, -0.12], [0.06, -0.1],
      ], colour, { shade: 0.05, weight: 1.15 });
      pen.clip(abdomen, () => {
        for (let k = 0; k < 6; k++) {
          pen.stroke([[-0.42 + k * 0.07, 0.22], [-0.36 + k * 0.065, 0.04], [-0.37 + k * 0.06, -0.2]], 0.8, INK, 0.55);
        }
        if (pen.ink) pen.mist(-0.42, -0.1, 0.14, 0.12, '#d8f060', 0.9, true);
      });
      pen.solid([
        [0.06, 0.1], [-0.02, 0.02], [-0.12, -0.14], [-0.04, -0.18], [0.08, -0.08], [0.14, 0.04],
      ], mix(colour, '#c9a878', 0.35), { shade: 0.02, weight: 1 });
      pen.solid([
        [0.02, 0.17], [0.16, 0.23], [0.32, 0.2], [0.42, 0.07], [0.38, -0.06], [0.24, -0.07], [0.08, -0.06],
      ], mix(colour, '#e8a8a0', 0.35), { shade: 0.04, weight: 1.15 });
      pen.ball(0.33, -0.06, 0.07, 0.06, colour, { shade: 0.02 });
      pen.ball(0.35, -0.05, 0.032, 0.036, '#3a2a26', { shade: 0.005, weight: 0.8 });
      pen.stroke([[0.3, -0.08], [0.18, -0.12], [0.02, -0.1]], 1.3, '#c9a878');
    });
  },
};

/** Young mantises dangling from their case, each on a thread. */
const HATCHLINGS = [
  { x: -0.18, y: -0.06, thread: 0.1, turn: -1.5 },
  { x: -0.09, y: -0.2, thread: 0.24, turn: -0.9 },
  { x: 0, y: -0.12, thread: 0.16, turn: -2 },
  { x: 0.08, y: -0.29, thread: 0.3, turn: -1.2 },
  { x: 0.17, y: -0.14, thread: 0.2, turn: -0.5 },
  { x: -0.24, y: -0.3, thread: 0.26, turn: -1.9 },
  { x: 0.24, y: -0.36, thread: 0.4, turn: -1 },
  { x: -0.06, y: -0.4, thread: 0.42, turn: -1.6 },
  { x: -0.33, y: -0.12, thread: 0.1, turn: -2.3 },
  { x: 0.32, y: -0.04, thread: 0.1, turn: -0.3 },
];

export const CHINESE_MANTIS: Stages = {
  egg(pen) {
    mantisStem(pen);
    eggCase(pen, 0.02, 0.02, 0.66, '#c39a62');
  },
  emerging(pen) {
    mantisStem(pen);
    eggCase(pen, 0.02, 0.16, 0.6, '#c39a62');
    HATCHLINGS.forEach(({ x, y, thread, turn }, k) => {
      pen.stroke([[x * 0.35 + 0.02, y + thread], [x * 0.8, y + thread * 0.45], [x, y + 0.05]], 0.5, '#a89468', 0.7);
      pen.at(x, y, 0.2, turn, () => youngMantis(pen, '#dcc488'), k % 2 === 1);
    });
    // Four more on their way out, still folded.
    for (const [x, y] of [[0.02, 0.16], [-0.05, 0.24], [0.08, 0.07], [0, 0.05]] as const) {
      pen.ball(x + 0.05, y, 0.03, 0.017, '#ecd9a0', { turn: -0.6, weight: 0.8, shade: 0.006 });
      pen.ball(x + 0.078, y - 0.02, 0.013, 0.013, '#ecd9a0', { weight: 0.8, shade: 0.003 });
      pen.dab(oval(x + 0.082, y - 0.018, 0.005), '#3a2a1c');
    }
  },
  young1(pen) {
    tallGrass(pen);
    pen.at(-0.02, 0.03, 0.44, 0.3, () => youngMantis(pen, '#cdb478'));
    aphid(pen, 0.3, 0.23, 0.04, 0.8);
  },
  young2(pen) {
    tallGrass(pen);
    pen.at(-0.04, 0.02, 0.8, 0.24, () => youngMantis(pen, '#a9b060', true));
  },
  laying(pen) {
    mantisStem(pen, -0.1);
    eggCase(pen, -0.1, 0.22, 0.44, '#efe2c0', true);
    pen.at(0.12, -0.05, 0.56, -1.95, () => standClear(pen, () => mantis(pen, recipe('Chinese Mantis', 'mantis'))));
  },
};

export const COMMON_TRUE_KATYDID: Stages = {
  /** Slate gray, flat, pointed at both ends. */
  egg(pen) {
    bark(pen, -0.42, 0.42);
    const crack = pen.solid([
      [-0.03, 0.38], [0.06, 0.24], [0.11, 0.05], [0.08, -0.18], [0.02, -0.38], [-0.07, -0.24], [-0.12, -0.04],
      [-0.1, 0.18],
    ], '#4a3a31', { shade: 0, weight: 1.2 });
    pen.clip(crack, () => pen.mist(-0.04, 0.12, 0.12, 0.3, '#1a1210', 0.6, true));
    for (let k = 0; k < 7; k++) {
      for (const side of SIDES) {
        const y = 0.23 - k * 0.07 - (side > 0 ? 0.035 : 0);
        pen.at(side * 0.036, y, 0.15 * (1 - (k - 3) ** 2 * 0.02), 1.57 - side * 0.5, () => {
          pen.solid([
            [-0.55, 0], [-0.25, 0.19], [0.2, 0.2], [0.55, 0.02], [0.22, -0.17], [-0.24, -0.18],
          ], k % 2 ? '#8d8f8c' : '#a3a49c', { shade: 0.014, weight: 1.05 });
          pen.stroke([[-0.4, 0.02], [0, 0.07], [0.42, 0.02]], 0.6, '#e6e6dc', 0.8);
        });
      }
    }
  },
  young1(pen) {
    oakLeaf(pen, [[-0.5, -0.36], [-0.02, -0.06], [0.5, 0.2]], 0.27);
    pen.at(0, 0.05, 0.34, 0.5, () => youngKatydid(pen, '#a9cf62'));
  },
  young2(pen) {
    oakLeaf(pen, [[-0.52, -0.42], [-0.02, -0.24], [0.52, -0.08]], 0.22);
    pen.at(0.06, 0.04, 0.74, 0.3, () => youngKatydid(pen, '#86b84c', true));
  },
};

export const SCISSOR_GRINDER_CICADA: Stages = {
  young2(pen) {
    soil(pen, 0.32);
    stem(pen, [[-0.5, 0.08], [-0.3, 0.04], [0, 0.1], [0.28, 0.03], [0.5, 0.05]], 0.1, 0.06, '#a97f56');
    stem(pen, [[-0.36, 0.03], [-0.41, -0.12], [-0.37, -0.28]], 0.034, 0.01, '#a97f56');
    stem(pen, [[0.36, 0.02], [0.43, -0.12], [0.4, -0.28]], 0.034, 0.01, '#a97f56');
    burrow(pen, 0, -0.16, 0.34, 0.23);
    stem(pen, [[-0.34, 0.04], [-0.15, 0.08], [0, 0.1], [0.16, 0.07], [0.34, 0.03]], 0.09, 0.072, '#a97f56');
    for (let k = 0; k < 5; k++) {
      pen.stroke([[-0.34, 0.02 + k * 0.014], [0, 0.075 + k * 0.014], [0.34, 0.005 + k * 0.014]], 0.5, INK, 0.4);
    }
    pen.at(-0.02, -0.12, 0.53, 0.46, () => cicadaNymph(pen, '#b98048'));
  },
  young1(pen) {
    soil(pen, 0.22);
    pen.stroke([[-0.5, 0.02], [-0.2, -0.04], [0.1, 0], [0.5, -0.05]], 4.5, '#c9a578', 0.95, { lift: 0.3 });
    pen.stroke([[0.1, 0], [0.22, -0.14], [0.3, -0.3]], 2.6, '#c9a578', 0.95);
    pen.stroke([[-0.2, -0.04], [-0.28, -0.2], [-0.24, -0.36]], 2.4, '#c9a578', 0.95);
    burrow(pen, 0, -0.13, 0.19, 0.115, 0.1);
    pen.stroke([[-0.2, -0.04], [0, -0.02], [0.18, -0.01]], 4.5, '#c9a578', 0.95, { lift: 0 });
    pen.stroke([[-0.2, -0.055], [0, -0.036], [0.18, -0.025]], 0.7, INK, 0.6);
    pen.at(-0.01, -0.12, 0.28, 0.5, () => cicadaNymph(pen, '#f2e4c6', true));
  },
  egg(pen) {
    twig(pen, [[-0.52, 0.2], [-0.2, 0.28], [0.15, 0.32], [0.52, 0.44]], 0.09, 0.07, '#8a6c54');
    for (let k = 0; k < 6; k++) {
      const x = -0.28 + k * 0.1;
      const y = 0.265 + k * 0.02;
      pen.solid([
        [x - 0.022, y - 0.02], [x - 0.006, y + 0.02], [x + 0.024, y + 0.03], [x + 0.03, y + 0.008],
        [x + 0.008, y - 0.018],
      ], '#e2c594', { weight: 0.9, shade: 0 });
      for (let q = 0; q < 6; q++) {
        pen.hair(x + 0.004 + pen.jitter(0.018), y + pen.jitter(0.012), 0.9 + pen.jitter(0.8), 0.032, '#8a6438', 0.9);
      }
    }
    lens(pen, 0.1, -0.17, 0.33, [0.02, 0.33], (pen) => {
      fillGlass(pen, '#dcb988', 0.8);
      for (let k = 0; k < 15; k++) {
        pen.stroke([
          [-1.1, 0.95 - k * 0.14], [0, 1 - k * 0.14 + pen.jitter(0.03)], [1.1, 1.05 - k * 0.14],
        ], 0.7, '#8a6438', 0.6);
      }
      pen.tint(area([[-1.2, 0.72], [0, 0.78], [1.2, 0.86], [1.2, 1.3], [-1.2, 1.3]]), '#7a5c46', 0.9);
      pen.solid([
        [-0.3, 0.82], [0.1, 0.86], [0.42, 0.45], [0.66, -0.1], [0.62, -0.55], [0.2, -0.62], [-0.2, -0.4], [-0.4, 0.15],
      ], '#8a5f3a', { shade: 0.02 });
      for (let k = 0; k < 6; k++) {
        for (const s of [0, 1]) {
          pen.ball(
            -0.12 + k * 0.1 + s * 0.22, 0.36 - k * 0.15 + s * 0.06, 0.27, 0.082, '#fdf6e0',
            { turn: -1, shade: 0.014, weight: 1 },
          );
        }
      }
    });
  },
  emerging(pen) {
    bark(pen, -0.36, 0.36, '#8d7a69');
    pen.mist(0.03, -0.2, 0.2, 0.26, '#33261e', 0.45, true);
    pen.at(0, -0.2, 0.5, 0.06, () => {
      const colour = '#c08a4c';
      const legs = '#8a5a2c';
      for (const side of SIDES) {
        pen.stroke([[0.1 * side, 0.3], [0.3 * side, 0.36], [0.26 * side, 0.56]], 4, legs);
        pen.stroke([[0.13 * side, 0.12], [0.34 * side, 0.14], [0.38 * side, 0.3]], 2.6, legs);
        pen.stroke([[0.13 * side, 0.02], [0.36 * side, -0.06], [0.38 * side, -0.24]], 2.6, legs);
      }
      const shell = pen.solid([
        [0, 0.46], [0.14, 0.42], [0.2, 0.22], [0.17, 0.04], [0.2, -0.14], [0.12, -0.38], [0, -0.48], [-0.12, -0.38],
        [-0.2, -0.14], [-0.17, 0.04], [-0.2, 0.22], [-0.14, 0.42],
      ], colour, { shade: 0.04, weight: 1.2 });
      pen.clip(shell, () => {
        for (let k = 0; k < 7; k++) {
          pen.stroke([[-0.22, -0.04 - k * 0.06], [0, -0.07 - k * 0.06], [0.22, -0.04 - k * 0.06]], 0.9, INK, 0.6);
        }
      });
      for (const side of SIDES) {
        pen.solid([
          [0.07 * side, 0.16], [0.17 * side, 0.12], [0.16 * side, -0.1], [0.08 * side, -0.12],
        ], '#a87238', { shade: 0.015, weight: 0.9 });
        pen.ball(0.12 * side, 0.42, 0.04, 0.035, '#e8d2a0', { weight: 0.9, shade: 0.006 });
      }
      pen.solid([
        [0, 0.44], [0.075, 0.3], [0.06, 0.08], [0, 0], [-0.06, 0.08], [-0.075, 0.3],
      ], '#3a261a', { shade: 0, weight: 1 });
    });
    pen.at(0, 0.12, 0.46, 0.03, () => {
      const pale: CicadaSpecies = { ...recipe('Scissor Grinder Cicada', 'cicada'), f: '#b5d6b8', dark: '#dcd9ae' };
      standClear(pen, () => cicada(pen, pale));
      for (const side of SIDES) {
        const rim: Point[] = [
          [0.15 * side, 0.42], [0.27 * side, 0.36], [0.33 * side, 0.16], [0.3 * side, -0.1], [0.2 * side, -0.2],
          [0.13 * side, -0.04], [0.12 * side, 0.2],
        ];
        const wing = pen.solid(rim, '#dcefd8', { shade: 0.03, weight: 1.1 });
        pen.clip(wing, () => {
          for (let k = 0; k < 4; k++) {
            pen.stroke([
              [(0.15 + k * 0.02) * side, 0.4], [(0.2 + k * 0.03) * side, 0.14], [(0.17 + k * 0.03) * side, -0.18],
            ], 0.7, '#5f9a6a', 0.8);
          }
        });
      }
    });
  },
};
