// Bodies, one function per body plan, seen from above with the head up (grasshoppers and mantises: from the side).
// Parts are drawn from the back to the front, so each outline covers the one below it.

import { ell, mix, Pen, type Point, seg, smooth } from './pen.ts';
import type {
  AntSpecies, BeeSpecies, BeetleMark, BeetleSpecies, BugSpecies, CicadaSpecies, DamselSpecies, DragonSpecies, FlySpecies,
  HopperSpecies, HoverSpecies, MantisSpecies, WaspSpecies,
} from './species.ts';

const INK = '#1d1a1e';
const SHADOW = '#1b1420';
const SIDES = [-1, 1] as const;

/** A closed shape that is the same on both sides, from its middle and right-hand points, listed from the top down. */
function symmetric(points: readonly Point[]): Path2D {
  const left = points
    .filter(([x]) => x !== 0)
    .reverse()
    .map(([x, y]): Point => [-x, y]);
  return smooth([...points, ...left]);
}

/** Everything on the abdomen from y down, with an edge that dips in the middle. Bands are painted one over another. */
const bandFrom = (y: number, dip: number, depth: number) =>
  smooth([[-0.4, y], [0, y - dip], [0.4, y], [0.4, y - depth], [-0.4, y - depth]]);

/** Three pairs of legs. `hips` is where each pair leaves the body, front to back. */
function legs(pen: Pen, hips: readonly [number, number, number], length: number, weight = 1.2, spread = 1): void {
  const pairs = [
    { hip: hips[0], drop: 0.5, reach: 1, kneeLift: 0.02, shin: 0.15, foot: 0.24 },
    { hip: hips[1], drop: 0, reach: 1.05, kneeLift: 0, shin: -0.17, foot: -0.27 },
    { hip: hips[2], drop: -0.55, reach: 1.25, kneeLift: 0, shin: -0.17, foot: -0.27 },
  ];
  for (const { hip, drop, reach, kneeLift, shin, foot } of pairs) {
    for (const side of SIDES) {
      const kneeX = (0.16 + 0.16 * length * reach) * side * spread;
      const kneeY = hip + drop * 0.22 + kneeLift;
      const ankle: Point = [kneeX * 1.36, kneeY + shin * length];
      pen.line(seg([0.08 * side, hip], [kneeX, kneeY], ankle), weight);
      pen.line(seg(ankle, [kneeX * 1.45, kneeY + foot * length]), weight * 0.7);
    }
  }
}

function feelers(pen: Pen, y: number, length: number, weight = 1, spread = 0.5): void {
  for (const side of SIDES) {
    const bend: Point = [(0.08 + 0.14 * length * spread) * side, y + 0.16 * length];
    const tip: Point = [(0.1 + 0.42 * length * spread) * side, y + 0.34 * length];
    pen.line(seg([0.04 * side, y], bend, tip), weight);
  }
}

function eyes(pen: Pen, y: number, x: number, r: number, colour = '#3a2024'): void {
  for (const side of SIDES) pen.part(ell(x * side, y, r, r * 1.3, -0.3 * side), colour, 0.9);
}

/** How stout and how long the abdomen of each kind of butterfly or moth is. */
const FLY_BODIES = {
  butterfly: { fat: 1, length: 0.5 },
  skipper: { fat: 1.7, length: 0.42 },
  moth: { fat: 1.75, length: 0.42 },
  hawk: { fat: 2.1, length: 0.58 },
  bee: { fat: 2, length: 0.5 },
};

export function flyBody(sp: FlySpecies, ink: boolean): Pen {
  const kind = sp.body ?? (sp.w === 'skip' ? 'skipper' : 'butterfly');
  const { fat, length } = FLY_BODIES[kind];
  const pen = new Pen({ x: -0.36, y: -0.66, w: 0.72, h: 1.32 }, 300, ink, sp.i + 3);
  const fur = sp.furry ?? mix(sp.f, '#4a3a30', kind === 'butterfly' ? 0.72 : 0.18);

  for (const side of SIDES) {
    if (kind === 'moth') mothFeeler(pen, side, sp.w === 'luna' || sp.w === 'silk');
    else {
      pen.line(seg([0.02 * side, 0.3], [0.08 * side, 0.45], [0.18 * side, 0.6]), 1);
      pen.line(seg([0.165 * side, 0.578], [0.185 * side, 0.61]), 3.4); // the club at the tip
    }
  }

  const abdomen = symmetric([
    [0, 0.02], [0.045 * fat, -0.02], [0.05 * fat, -length * 0.45], [0.03 * fat, -length * 0.85], [0, -length],
  ]);
  pen.wash(abdomen, kind === 'moth' || kind === 'hawk' ? mix(fur, '#ffffff', 0.1) : fur);
  pen.clip(abdomen, () => {
    for (let k = 1; k < 7; k++) {
      const y = -length * k / 7;
      if (sp.stripe && k % 2) pen.wash(ell(0, y, 0.2, 0.028), sp.stripe);
      pen.line(seg([-0.12, y + 0.012], [0, y - 0.012], [0.12, y + 0.012]), 0.8, INK, 0.7);
    }
  });
  pen.line(abdomen, 1.1);

  pen.part(ell(0, 0.12, 0.058 * fat ** 0.8, 0.125), fur);
  pen.hairs(0, 0.12, 0.055 * fat ** 0.8, 0.12, 60, fur, kind === 'butterfly' ? 0.035 : 0.06);
  pen.part(ell(0, 0.275, 0.042 * fat ** 0.5, 0.042), sp.head ?? mix(fur, SHADOW, 0.3));
  for (const side of SIDES) pen.part(ell(0.036 * fat ** 0.5 * side, 0.285, 0.021, 0.025), '#2a2024', 0.8);
  return pen;
}

/** A moth's antenna: a plain thread, or a feather on the giant silk moths. */
function mothFeeler(pen: Pen, side: number, feathered: boolean): void {
  pen.line(seg([0.025 * side, 0.3], [0.1 * side, 0.42], [0.2 * side, 0.5]), 1);
  if (!feathered) return;
  for (let k = 0; k < 11; k++) {
    const t = k / 10;
    const x = (0.025 + 0.175 * t) * side;
    const y = 0.3 + 0.21 * t - 0.05 * t * t;
    const l = 0.055 * Math.sin(0.4 + t * 2.5);
    pen.line(seg([x, y], [x + l * side, y - l * 0.7]), 0.8);
    pen.line(seg([x, y], [x - l * 0.35 * side, y + l]), 0.8);
  }
}

export function bee(pen: Pen, sp: BeeSpecies): void {
  const w = sp.slim ? 0.78 : 1.05;
  const bandY = (k: number) => 0.08 - 0.135 * k;
  legs(pen, [0.24, 0.1, -0.02], 0.8, 1.8);
  feelers(pen, 0.56, sp.long ? 1.5 : 0.62, 1.4, 0.8);

  const abdomen = symmetric([[0, 0.06], [0.2 * w, 0], [0.25 * w, -0.24], [0.17 * w, -0.5], [0, -0.62]]);
  pen.clip(abdomen, () => sp.bands.forEach((colour, k) => pen.wash(bandFrom(bandY(k), 0.02, 0.75), colour)));
  if (sp.slim) {
    pen.clip(abdomen, () => {
      for (let k = 1; k < 5; k++) {
        const y = bandY(k);
        pen.line(seg([-0.4, y], [0, y - 0.03], [0.4, y]), 1.2, sp.pale ? '#e8dcc6' : INK);
      }
    });
  } else {
    sp.bands.forEach((colour, k) => {
      const width = 0.22 * w * Math.sqrt(1 - ((k - 1.6) / 4) ** 2);
      pen.hairs(0, 0.02 - 0.135 * k, width, 0.05, 34, colour, 0.06);
    });
  }
  pen.line(abdomen, 1.3);

  const thorax = ell(0, 0.24, 0.2 * w, 0.18);
  pen.wash(thorax, sp.f);
  if (!sp.slim) pen.wash(ell(0, 0.24, 0.08, 0.07), '#231f1f', 0.9);
  pen.hairs(0, 0.24, 0.19 * w, 0.17, 110, sp.f, 0.07);
  pen.line(thorax, 0.7, INK, 0.5);

  pen.part(symmetric([[0, 0.6], [0.12 * w, 0.55], [0.13 * w, 0.44], [0, 0.4]]), '#26222a', 1.1);
  eyes(pen, 0.51, 0.11 * w, 0.035);
}

export function wasp(pen: Pen, sp: WaspSpecies): void {
  const w = sp.stout ? 1.15 : 0.82;
  const waist = sp.thin ? -0.12 : -0.02;
  legs(pen, [0.3, 0.16, 0.06], 1.05, 1.5);
  feelers(pen, 0.6, 0.8, 1.5, 0.7);
  if (sp.thin) pen.line(seg([0, 0.1], [0, -0.14]), 5, '#3a2a26');

  const abdomen = symmetric([
    [0, waist + 0.04], [0.09 * w, waist - 0.05], [0.2 * w, waist - 0.2],
    [0.17 * w, waist - 0.42], [0.06 * w, waist - 0.62], [0, waist - 0.7],
  ]);
  pen.clip(abdomen, () => {
    sp.bands.forEach((colour, k) => {
      const y = waist + 0.05 - 0.15 * k;
      pen.wash(bandFrom(y, 0.04, 0.8), colour);
      pen.line(seg([-0.3, y], [0, y - 0.045], [0.3, y]), 1.2);
    });
  });
  pen.line(abdomen, 1.3);

  const thorax = symmetric([[0, 0.44], [0.13 * w, 0.38], [0.15 * w, 0.22], [0.08, 0.06]]);
  pen.part(thorax, sp.f, 1.2);
  pen.clip(thorax, () => {
    const stripe = sp.stout ? '#f0d040' : '#c98a3c';
    for (const side of SIDES) pen.line(seg([0.06 * side, 0.42], [0.05 * side, 0.1]), 1.4, stripe, 0.8);
  });

  pen.part(ell(0, 0.53, 0.13 * w ** 0.6, 0.08), sp.head ?? mix(sp.f, '#e0a040', 0.25), 1.1);
  eyes(pen, 0.54, 0.115 * w ** 0.6, 0.03);
}

export function ant(pen: Pen, sp: AntSpecies): void {
  legs(pen, [0.24, 0.14, 0.04], 1.35, 1.6);
  for (const side of SIDES) {
    pen.line(seg([0.05 * side, 0.52], [0.2 * side, 0.62]), 1.6);
    pen.line(seg([0.2 * side, 0.62], [0.14 * side, 0.8]), 1.6);
  }

  const abdomen = ell(0, -0.34, 0.17, 0.25);
  pen.wash(abdomen, sp.f);
  pen.clip(abdomen, () => {
    for (let k = 0; k < 4; k++) {
      const y = -0.2 - k * 0.1;
      pen.line(seg([-0.2, y], [0, -0.24 - k * 0.1], [0.2, y]), 1, '#cbbfae', 0.5);
    }
  });
  pen.line(abdomen, 1.2);

  pen.part(ell(0, -0.04, 0.035, 0.04), sp.f);
  pen.part(symmetric([[0, 0.34], [0.09, 0.28], [0.06, 0.12], [0.05, 0]]), sp.f, 1.2);
  pen.part(symmetric([[0, 0.6], [0.11, 0.56], [0.14, 0.44], [0.07, 0.34]]), sp.f, 1.2);
}

/** Hover flies, drone flies and bee flies. */
export function hover(pen: Pen, sp: HoverSpecies): void {
  const w = sp.slim ? 0.72 : 1;
  const [first, second, third, fourth] = sp.bands;
  legs(pen, [0.24, 0.14, 0.04], 0.6, 1.2);

  const abdomen = symmetric([[0, 0.06], [0.15 * w, 0.02], [0.22 * w, -0.2], [0.16 * w, -0.46], [0, -0.6]]);
  pen.clip(abdomen, () => {
    [first, second, third, fourth, first].forEach((colour, k, bands) => {
      const y = 0.08 - 0.135 * k;
      pen.wash(bandFrom(y, 0.03, 0.7), colour);
      if (k) pen.wash(ell(0, y - 0.02, 0.3, 0.02), bands[k + 1] ?? second);
    });
  });
  pen.line(abdomen, 1.2);
  if (sp.fluffy) pen.hairs(0, -0.2, 0.22, 0.3, 150, first, 0.1);

  const thorax = ell(0, 0.22, 0.17 * w ** 0.5, 0.18);
  pen.wash(thorax, sp.f);
  if (sp.stripe) {
    const { stripe } = sp;
    pen.clip(thorax, () => {
      for (const x of [-0.09, 0, 0.09]) pen.line(seg([x, 0.4], [x, 0.05]), 3, stripe);
    });
  }
  pen.line(thorax, 1.2);
  if (sp.fluffy) pen.hairs(0, 0.22, 0.17, 0.18, 90, sp.f, 0.09);

  eyes(pen, 0.48, 0.085, 0.075, '#8a3a2c');
  feelers(pen, 0.54, 0.28, 1.2);
  if (sp.fluffy) pen.line(seg([0, 0.54], [0, 0.92]), 1.6); // the long tongue
}

/** Half-width and length of the wing cases, then of the shield in front of them (the pronotum). */
const BEETLES: Record<BeetleSpecies['b'], { w: number; length: number; shieldW: number; shieldL: number }> = {
  dome: { w: 0.42, length: 0.46, shieldW: 0.3, shieldL: 0.13 },
  oval: { w: 0.29, length: 0.5, shieldW: 0.2, shieldL: 0.13 },
  long: { w: 0.2, length: 0.56, shieldW: 0.17, shieldL: 0.14 },
  tiger: { w: 0.23, length: 0.48, shieldW: 0.16, shieldL: 0.15 },
  chafer: { w: 0.33, length: 0.44, shieldW: 0.27, shieldL: 0.18 },
  stag: { w: 0.25, length: 0.52, shieldW: 0.25, shieldL: 0.17 },
};
/** Where the wing cases begin. */
const CASES_TOP = 0.16;

type Spot = readonly [across: number, down: number, size: number];

/** Spots on one wing case, by the count in the recipe. Sizes are multiples of the beetle's usual spot. */
const SPOT_LAYOUTS: Record<3 | 4 | 5 | 6 | 9, Spot[]> = {
  3: [[0, 0.13, 1.1], [0.45, 0.36, 1.15], [0.62, 0.64, 1], [0.3, 0.74, 0.95]],
  4: [[0.5, 0.12, 1], [0.45, 0.42, 1.2], [0, 0.3, 0.7], [0.4, 0.74, 1]],
  5: [[0, 0.1, 1], [0.6, 0.2, 0.9], [0.35, 0.45, 1.2], [0.75, 0.55, 0.9], [0.4, 0.8, 1]],
  6: [[0.32, 0.16, 1], [0.76, 0.16, 1], [0.32, 0.48, 1], [0.76, 0.48, 1], [0.32, 0.8, 1], [0.76, 0.8, 1]],
  9: [[0.25, 0.16, 0.9], [0.68, 0.2, 0.9], [0.4, 0.42, 0.9], [0.84, 0.46, 0.9], [0.2, 0.64, 0.9], [0.6, 0.68, 0.9], [0.34, 0.86, 0.9]],
};

const FIXED_SPOTS: Record<'edge' | 'bars' | 'side', Spot[]> = {
  edge: [[0.86, 0.3, 0.024], [0.86, 0.56, 0.024], [0.6, 0.82, 0.022]],
  bars: [[0.8, 0.18, 0.04], [0.55, 0.5, 0.05], [0.82, 0.5, 0.04], [0.55, 0.84, 0.04]],
  side: [[0.86, 0.3, 0.035], [0.92, 0.52, 0.035], [0.72, 0.76, 0.035]],
};

/** One mark on the wing cases, which the caller has clipped to `cases`. */
function beetleMark(pen: Pen, sp: BeetleSpecies, cases: Path2D, mark: BeetleMark): void {
  const { w, length } = BEETLES[sp.b];
  const down = (t: number) => CASES_TOP - length * 1.32 * t;
  const colour = mark[1];
  const spot = (across: number, t: number, r: number) => {
    for (const side of SIDES) pen.wash(ell(across * w * side, down(t), r, r * 1.1), colour, 1.15);
  };
  switch (mark[0]) {
    case 'spots': {
      const r = sp.b === 'dome' ? 0.06 : 0.042;
      for (const [across, t, size] of SPOT_LAYOUTS[mark[2]]) spot(across, t, r * size);
      break;
    }
    case 'edge':
    case 'bars':
    case 'side':
      for (const [across, t, r] of FIXED_SPOTS[mark[0]]) spot(across, t, r);
      break;
    case 'speck':
      for (let k = 0; k < mark[2]; k++) {
        const across = 0.1 + pen.random() * 0.8;
        const t = 0.08 + pen.random() * 0.86;
        const r = 0.014 + pen.random() * 0.012;
        spot(across, t, r);
      }
      break;
    case 'patch':
      pen.wash(ell(0, down(mark[2]), w * 0.72, 0.12), colour);
      break;
    case 'chev':
      for (let k = 0; k < mark[2]; k++) {
        const y = down(0.08 + k * 0.2);
        const zigzag = seg(
          [-w * 1.1, y - 0.02], [-w * 0.5, y + 0.03], [0, y - 0.07], [w * 0.5, y + 0.03], [w * 1.1, y - 0.02],
        );
        pen.line(zigzag, 4.2, colour);
      }
      break;
    case 'margin':
      pen.line(cases, 9, colour);
      pen.line(seg([0, CASES_TOP], [0, -1]), 4, colour);
      break;
    case 'grooves':
      for (const across of [0.2, 0.42, 0.64, 0.84]) {
        for (const side of SIDES) {
          const x = across * w * side;
          pen.line(seg([x * 0.9, CASES_TOP], [x, down(0.5)], [x * 0.5, down(1)]), 1.1, colour);
        }
      }
      break;
    case 'sheen':
      pen.wash(ell(-w * 0.3, down(0.3), w * 0.4, 0.2, 0.3), colour, 0.6);
      break;
    case 'scut':
      pen.wash(ell(0, CASES_TOP - 0.03, 0.035, 0.035), colour, 1.2);
      break;
    case 'tufts':
      break; // these stick out past the wing cases, so beetle() draws them outside the clip
  }
}

/** The pattern on the shield. A few species have one, told apart by the shield's colour (or, for one, its Atlas row). */
function shieldMark(pen: Pen, sp: BeetleSpecies, shield: Path2D): void {
  const black = '#26222a';
  if (sp.pro === '#f8f3e4') {
    // The Asian lady beetle's M.
    pen.clip(shield, () => pen.line(seg([-0.1, 0.2], [-0.05, 0.27], [0, 0.21], [0.05, 0.27], [0.1, 0.2]), 4, '#231f1f'));
  }
  if (sp.i === 64) {
    // The seven-spotted lady beetle's white corners.
    const { shieldW } = BEETLES[sp.b];
    pen.clip(shield, () => {
      for (const side of SIDES) pen.wash(ell(shieldW * 0.8 * side, CASES_TOP + 0.11, 0.06, 0.05), '#fbf8ee', 1.2);
    });
  }
  // The carrion beetle's and the fireflies' dark centre.
  if (sp.pro === '#ecd98a') pen.wash(ell(0, CASES_TOP + 0.06, 0.1, 0.08), black);
  if (['#cf6a72', '#d98a3c', '#eba0a0'].includes(sp.pro)) pen.wash(ell(0, CASES_TOP + 0.07, 0.06, 0.09), black);
}

export function beetle(pen: Pen, sp: BeetleSpecies): void {
  const { w, length, shieldW, shieldL } = BEETLES[sp.b];
  const top = CASES_TOP;
  const neck = top + shieldL;
  const dome = sp.b === 'dome';
  const tiger = sp.b === 'tiger';
  legs(pen, dome ? [0.18, 0, -0.18] : [0.26, 0.04, -0.12], tiger ? 1.5 : 1, 1.7, dome ? 1.35 : 1.1);
  if (sp.ant) {
    for (const side of SIDES) {
      const feeler = seg(
        [0.05 * side, 0.44],
        [0.26 * side, 0.44 + 0.3 * Math.min(1, sp.ant)],
        [0.52 * side, 0.5 - 0.16 * (sp.ant - 1)],
        [0.6 * side, 0.44 - 0.6 * (sp.ant - 0.9)],
      );
      pen.line(feeler, 2);
    }
  } else feelers(pen, 0.42, sp.b === 'long' ? 0.95 : 0.5, 1.4, dome ? 0.7 : 0.6);

  pen.part(ell(0, neck + 0.11, shieldW * 0.52, 0.075), tiger ? sp.f : mix(sp.pro, SHADOW, 0.55), 1.1);
  eyes(pen, neck + 0.12, shieldW * 0.5, tiger ? 0.05 : 0.03);
  if (sp.b === 'stag') {
    for (const side of SIDES) {
      const jaw = smooth([
        [0.05 * side, 0.46], [0.16 * side, 0.54], [0.13 * side, 0.68], [0.03 * side, 0.7], [0.09 * side, 0.62], [0.06 * side, 0.53],
      ]);
      pen.part(jaw, sp.pro, 1.2);
    }
  }
  // A chafer's tail shows below its wing cases.
  if (sp.b === 'chafer') pen.part(ell(0, top - length * 1.3, w * 0.6, 0.1), sp.pro, 1.1);

  const cases = symmetric([
    [0, top], [w * 0.8, top - 0.02], [w, top - length * 0.45], [w * 0.86, top - length * 0.95], [w * 0.3, top - length * 1.32],
  ]);
  pen.wash(cases, sp.f);
  pen.clip(cases, () => {
    for (const mark of sp.marks) beetleMark(pen, sp, cases, mark);
    if (pen.ink && sp.b !== 'long') {
      // A window's reflection.
      pen.ctx.fillStyle = 'rgba(255,253,246,.5)';
      pen.ctx.fill(ell(-w * 0.42, top - length * 0.3, w * 0.13, length * 0.16, -0.2));
    }
  });
  if (sp.marks.some(([what]) => what === 'tufts')) {
    for (const side of SIDES) {
      for (let k = 0; k < 5; k++) {
        pen.wash(ell(w * (1 - k * 0.05) * side, top - length * (0.5 + k * 0.17), 0.025, 0.03), '#fbf8ee', 1.2);
      }
    }
  }
  pen.line(cases, 1.4);
  pen.line(seg([0, top], [0, top - length * 1.3]), 1.2);

  const shield = symmetric([
    [0, neck + 0.06], [shieldW * 0.75, neck + 0.03], [shieldW, top + 0.03], [shieldW * 0.8, top - 0.03],
  ]);
  pen.part(shield, sp.pro, 1.3);
  shieldMark(pen, sp, shield);
  if (sp.glow && pen.ink) {
    pen.ctx.fillStyle = 'rgba(214,240,90,.95)';
    pen.ctx.fill(ell(0, top - length * 1.3, w * 0.55, 0.07));
  }
}

/** The pattern on a true bug's folded wings, which the caller has clipped to `back`. */
function bugPattern(pen: Pen, sp: BugSpecies, back: Path2D, w: number): void {
  if (sp.x === 0) {
    pen.line(back, 5, sp.line);
    if (!sp.shield) {
      pen.line(seg([-w, 0.12], [0, -0.2]), 2, sp.line);
      pen.line(seg([w, 0.12], [0, -0.2]), 2, sp.line);
    }
  } else if (sp.x === 1) {
    pen.wash(ell(0, -0.12, 0.4, 0.09), sp.dark);
    pen.wash(ell(0, -0.52, 0.2, 0.14), sp.dark);
    pen.wash(ell(0, 0.14, 0.07, 0.07), sp.dark);
  } else {
    pen.line(seg([-0.24, 0.2], [0, -0.12], [0.24, 0.2]), 7, sp.dark);
    pen.line(seg([-0.2, -0.34], [0, -0.14], [0.2, -0.34]), 7, sp.dark);
  }
}

/** True bugs. Their crossed wings leave a triangle behind the shoulders. */
export function bug(pen: Pen, sp: BugSpecies): void {
  const w = sp.shield ? 0.36 : sp.thin ? 0.13 : 0.22;
  const narrowHead = sp.thin || sp.wheel;
  legs(pen, [0.22, 0.06, -0.1], sp.thin ? 1.5 : 1.1, 1.6, 1.1);
  if (sp.leaf && !sp.wheel) {
    for (const side of SIDES) pen.part(ell(0.4 * side, -0.22, 0.045, 0.11, 0.25 * side), sp.f, 1.1);
  }
  for (const side of SIDES) pen.line(seg([0.04 * side, 0.5], [0.16 * side, 0.66], [0.15 * side, 0.8], [0.24 * side, 0.94]), 2);

  const back = symmetric(sp.shield
    ? [[0, 0.26], [w * 0.95, 0.18], [w, -0.1], [w * 0.72, -0.42], [0, -0.6]]
    : [[0, 0.24], [w * 0.9, 0.14], [w, -0.2], [w * 0.82, -0.5], [0, -0.64]]);
  pen.wash(back, sp.f);
  pen.clip(back, () => {
    bugPattern(pen, sp, back, w);
    pen.line(smooth([[-w * 0.5, 0.2], [w * 0.5, 0.2], [0, -0.14]]), 1.2);
    pen.line(seg([0, -0.14], [w * 0.55, -0.5]), 1);
    pen.line(seg([-w * 0.8, 0.1], [w * 0.2, -0.42]), 1);
    for (let k = 0; k < 5; k++) pen.line(seg([-0.12 + k * 0.06, -0.34], [-0.1 + k * 0.05, -0.62]), 0.7, INK, 0.5);
  });
  pen.line(back, 1.4);

  const shoulders = symmetric(sp.shield
    ? [[0, 0.42], [w * 0.55, 0.38], [w * 1.08, 0.2], [w * 0.7, 0.14]]
    : [[0, 0.4], [w * 0.55, 0.38], [w * 1.05, 0.18], [w * 0.8, 0.13]]);
  pen.wash(shoulders, sp.f);
  pen.clip(shoulders, () => {
    if (sp.x === 0 && !sp.shield) {
      pen.line(seg([0, 0.42], [0, 0.1]), 3, sp.line);
      pen.line(shoulders, 5, sp.line);
    }
    if (sp.x === 1) pen.wash(ell(0, 0.3, 0.1, 0.1), sp.dark);
  });
  pen.line(shoulders, 1.3);
  if (sp.wheel) {
    pen.part(ell(0, 0.28, 0.05, 0.13), sp.f, 1.2);
    for (let k = 0; k < 8; k++) pen.line(seg([0.04, 0.18 + k * 0.027], [0.085, 0.185 + k * 0.03]), 1.5);
  }

  pen.part(ell(0, 0.46, narrowHead ? 0.045 : 0.075, 0.075), mix(sp.f, SHADOW, 0.2), 1.2);
  eyes(pen, 0.48, narrowHead ? 0.05 : 0.08, 0.024);
}

export function cicada(pen: Pen, sp: CicadaSpecies): void {
  legs(pen, [0.34, 0.24, 0.14], 0.5, 1.6);

  const abdomen = symmetric([[0, 0.16], [0.17, 0.1], [0.17, -0.2], [0.08, -0.5], [0, -0.58]]);
  pen.wash(abdomen, sp.dark);
  pen.clip(abdomen, () => {
    for (let k = 0; k < 6; k++) {
      const y = 0.06 - k * 0.1;
      pen.line(seg([-0.2, y], [0, 0.03 - k * 0.1], [0.2, y]), 1.2, '#cfc6b4', 0.6);
    }
  });
  pen.line(abdomen, 1.3);

  const thorax = symmetric([[0, 0.5], [0.24, 0.46], [0.23, 0.22], [0.1, 0.1]]);
  pen.wash(thorax, sp.f);
  pen.clip(thorax, () => {
    for (const side of SIDES) pen.line(seg([0.12 * side, 0.5], [0.05 * side, 0.3], [0.12 * side, 0.12]), 5, sp.dark);
  });
  pen.line(thorax, 1.3);

  pen.part(symmetric([[0, 0.64], [0.17, 0.6], [0.22, 0.5], [0, 0.46]]), sp.f, 1.2);
  eyes(pen, 0.54, 0.21, 0.04, '#4a2a2a');
}

/** Dragonflies and, much thinner, damselflies. */
export function dragon(pen: Pen, sp: DragonSpecies | DamselSpecies): void {
  const thin = sp.k === 'damsel';
  const w = thin ? 0.024 : 0.042 * (sp.stout ? 1.55 : 1);
  const chest = thin ? 0.6 : 1.2;
  legs(pen, [0.42, 0.36, 0.3], 0.5, 1.1, 0.8);

  const abdomen = symmetric([
    [0, 0.18], [w, 0.14], [w * (thin ? 0.8 : 1.15), -0.12], [w * 0.8, -0.55], [w * (thin ? 1.2 : 0.7), -0.82], [0, -0.88],
  ]);
  pen.wash(abdomen, sp.f);
  pen.clip(abdomen, () => {
    for (let k = 0; k < 9; k++) {
      const y = 0.1 - k * 0.11;
      if (!thin && sp.ringsB && k > 2) pen.wash(ell(0, y, 0.1, 0.03), '#2a2422');
      pen.line(seg([-0.1, y], [0.1, y]), 1);
    }
    if (thin && sp.tip) pen.wash(ell(0, -0.74, 0.1, 0.07), sp.tip);
  });
  pen.line(abdomen, 1.2);

  const thorax = symmetric([[0, 0.5], [0.075 * chest, 0.46], [0.09 * chest, 0.3], [0.04, 0.16]]);
  pen.wash(thorax, sp.thx);
  pen.clip(thorax, () => {
    for (const side of SIDES) pen.line(seg([0.03 * side, 0.5], [0.03 * side, 0.2]), 1.4);
  });
  pen.line(thorax, 1.2);

  if (thin) {
    pen.part(ell(0, 0.55, 0.09, 0.032), sp.thx, 1.1);
    eyes(pen, 0.55, 0.085, 0.026, '#33343a');
  } else eyes(pen, 0.56, 0.048, 0.05, mix(sp.thx, '#5a2a20', 0.5));
}

/** Grasshoppers and katydids, from the side with the head to the right. */
export function hopper(pen: Pen, sp: HopperSpecies): void {
  const part = (points: Point[], colour: string) => pen.part(smooth(points), colour, 1.3);
  // Antennae, then the front and middle legs.
  pen.line(seg([0.5, 0.1], [0.62, 0.34], [0.86, 0.5]), 1.5);
  pen.line(seg([0.52, 0.1], [0.7, 0.28], [0.96, 0.34]), 1.5);
  pen.line(seg([0.3, -0.08], [0.42, -0.22], [0.36, -0.42]), 2.2);
  pen.line(seg([0.14, -0.1], [0.2, -0.24], [0.08, -0.42]), 2.2);

  if (sp.leaf) part([[0.34, 0.16], [0.1, 0.26], [-0.4, 0.24], [-0.8, 0.02], [-0.5, -0.16], [0, -0.18], [0.3, -0.1]], sp.f);
  else {
    part([[0.24, -0.02], [-0.2, 0.04], [-0.62, 0], [-0.66, -0.06], [-0.2, -0.16], [0.2, -0.16]], mix(sp.f, '#e8d99a', 0.35));
    const wing = part([[0.3, 0.14], [0, 0.13], [-0.5, 0.08], [-0.84, 0], [-0.5, -0.04], [0, -0.02], [0.28, 0]], sp.f);
    pen.clip(wing, () => pen.line(seg([0.3, 0.11], [-0.3, 0.08], [-0.8, 0.01]), 5, sp.line));
  }

  part([[0.32, 0.18], [0.46, 0.16], [0.5, 0], [0.44, -0.14], [0.28, -0.14], [0.2, 0]], sp.f);
  const head = part([[0.46, 0.16], [0.6, 0.13], [0.62, 0], [0.56, -0.15], [0.46, -0.12], [0.44, 0.02]], mix(sp.f, '#ffffff', 0.08));
  const eye = ell(0.55, 0.07, 0.035, 0.05);
  pen.clip(head, () => pen.wash(eye, '#33241f'));
  pen.line(eye, 1);

  // The big hind leg.
  const thigh = part([[0.12, -0.1], [-0.12, 0.18], [-0.42, 0.4], [-0.5, 0.4], [-0.36, 0.16], [-0.06, -0.12]], sp.f);
  pen.clip(thigh, () => {
    for (let k = 0; k < 7; k++) {
      pen.line(seg([-0.02 - k * 0.055, -0.1 + k * 0.07], [-0.1 - k * 0.05, 0.08 + k * 0.055]), 1.5, sp.line, 0.9);
    }
  });
  pen.line(seg([-0.47, 0.4], [-0.52, 0], [-0.6, -0.4]), 2.4);
  pen.line(seg([-0.6, -0.4], [-0.42, -0.43]), 2);
}

/** Mantises, from the side with the head to the right. */
export function mantis(pen: Pen, sp: MantisSpecies): void {
  const part = (points: Point[], colour: string) => pen.part(smooth(points), colour, 1.2);
  // Walking legs, wings, then the long thorax.
  pen.line(seg([0.12, -0.12], [0.3, -0.26], [0.26, -0.56]), 1.5);
  pen.line(seg([-0.04, -0.14], [-0.2, -0.3], [-0.12, -0.58]), 1.5);
  pen.line(seg([-0.12, -0.16], [-0.42, -0.3], [-0.46, -0.58]), 1.5);
  const wing = part([[0.12, 0.02], [-0.1, 0.02], [-0.6, -0.16], [-0.86, -0.32], [-0.6, -0.3], [-0.1, -0.16], [0.1, -0.1]], sp.f);
  pen.clip(wing, () => pen.line(seg([0.1, 0], [-0.4, -0.08], [-0.86, -0.31]), 5, sp.line));
  part([[0.06, -0.02], [0.24, 0.2], [0.42, 0.44], [0.48, 0.42], [0.32, 0.16], [0.14, -0.08]], sp.f);

  // The folded, toothed foreleg.
  part([[0.38, 0.36], [0.6, 0.2], [0.74, 0.22], [0.72, 0.28], [0.58, 0.27], [0.42, 0.42]], sp.f);
  part([[0.72, 0.28], [0.66, 0.4], [0.56, 0.52], [0.53, 0.5], [0.64, 0.34], [0.7, 0.23]], sp.f);
  for (let k = 0; k < 5; k++) pen.line(seg([0.56 + k * 0.03, 0.27], [0.57 + k * 0.03, 0.31]), 1);

  pen.line(seg([0.5, 0.54], [0.66, 0.7], [0.86, 0.76]), 1.1);
  pen.line(seg([0.48, 0.55], [0.56, 0.76], [0.7, 0.88]), 1.1);
  part([[0.4, 0.56], [0.52, 0.57], [0.58, 0.5], [0.52, 0.43], [0.46, 0.42], [0.42, 0.48]], sp.f);
  eyes(pen, 0.53, 0, 0); // no size, so nothing shows, but it moves the random stream on
  pen.part(ell(0.44, 0.54, 0.03, 0.04), '#5a4a30');
}
