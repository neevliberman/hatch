// The meadow's plants, in the same pen and wash as the insects. Scenery: they change with the season, but carry no data.
// Units: the ground is y = 0 and the plant's top about y = 1.

import { ell, Pen, seg, smooth, type Point } from './pen.ts';

export type PlantKind =
  | 'grass' | 'dry' | 'coneflower' | 'milkweed' | 'goldenrod' | 'aster' | 'bluebell' | 'dandelion' | 'seedhead';

const INK = '#1d1a1e';
const SIDES = [-1, 1] as const;

/** Leaves up a stem take turns: right, left, right. */
const turn = (k: number) => (k % 2 ? 1 : -1);

/** A tapering stem that leans `lean` to the side at its top. Returns the top, where the flower goes. */
function stem(pen: Pen, colour: string, lean: number, height: number): Point {
  const blade = smooth([
    [-0.011, 0], [lean * 0.4 - 0.009, height * 0.5], [lean - 0.006, height],
    [lean + 0.006, height], [lean * 0.4 + 0.009, height * 0.5], [0.011, 0],
  ]);
  pen.wash(blade, colour);
  pen.line(seg([0, 0], [lean * 0.4, height * 0.5], [lean, height]), 0.9);
  return [lean, height];
}

/** A veined leaf growing from (x, y) to the left (side -1) or right (side 1). */
function leaf(pen: Pen, x: number, y: number, length: number, side: number, colour = '#8fb062', width = 0.22): void {
  const rise = 0.35;
  const tip: Point = [x + length * side, y + length * rise];
  const outline = smooth([
    [x, y],
    [x + length * 0.4 * side, y + length * (rise * 0.4 + width)],
    tip,
    [x + length * 0.55 * side, y + length * (rise * 0.4 - width * 0.6)],
  ]);
  pen.wash(outline, colour, 0.85);
  pen.clip(outline, () => {
    pen.line(seg([x, y], [x + length * 0.5 * side, y + length * rise * 0.42], tip), 0.8);
    for (let k = 1; k < 6; k++) {
      const root: Point = [x + length * k / 6 * side, y + length * rise * k / 6.4];
      const end: Point = [x + length * (k / 6 + 0.12) * side, y + length * (rise * k / 6.4 + 0.2)];
      pen.line(seg(root, end), 0.5, INK, 0.5);
    }
  });
  pen.line(outline, 0.9);
}

export const PLANTS: Record<PlantKind, (pen: Pen) => void> = {
  grass(pen) {
    const greens = ['#9dbb62', '#7fa552', '#b9c776'] as const;
    for (let k = 0; k < 13; k++) {
      const x = pen.jitter(0.13);
      const lean = x * 2.4 + pen.jitter(0.2);
      const h = 0.45 + pen.random() * 0.5;
      const bend = x + lean * 0.3;
      const tip: Point = [x + lean * 0.75, h];
      pen.wash(smooth([[x, 0], [bend + 0.012, h * 0.55], tip, [bend - 0.012, h * 0.55]]), greens[(k % 3) as 0 | 1 | 2], 0.8);
      pen.line(seg([x, 0], [bend, h * 0.55], tip), 0.7, INK, 0.6);
    }
  },

  dry(pen) {
    for (let k = 0; k < 10; k++) {
      const x = pen.jitter(0.1);
      const lean = pen.jitter(0.22);
      const h = 0.4 + pen.random() * 0.5;
      const bend = x + lean * 0.4;
      const tip: Point = [x + lean, h];
      pen.wash(smooth([[x, 0], [bend + 0.01, h * 0.6], tip, [bend - 0.01, h * 0.6]]), '#d8bd80', 0.7);
      pen.line(seg([x, 0], [bend, h * 0.6], tip), 0.7, INK, 0.55);
      if (k % 3 === 0) pen.hairs(x + lean, h, 0.03, 0.06, 14, '#b8955a', 0.06);
    }
  },

  coneflower(pen) {
    const [x, y] = stem(pen, '#7f9f58', 0.04, 0.82);
    leaf(pen, 0.01, 0.2, 0.24, 1);
    leaf(pen, 0.02, 0.34, 0.2, -1);
    // Drooping petals, then the cone over their roots.
    for (let k = 0; k < 11; k++) {
      const angle = -2.9 + k * 0.27;
      const l = 0.16 + pen.random() * 0.03;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle) * 0.8;
      const petal = smooth([
        [x + dx * 0.04, y],
        [x + dx * l * 0.7 - 0.02, y + dy * l * 0.55],
        [x + dx * l, y + dy * l],
        [x + dx * l * 0.7 + 0.02, y + dy * l * 0.62],
      ]);
      pen.wash(petal, k % 2 ? '#d58ab8' : '#c274a8', 0.8);
      pen.line(petal, 0.7, INK, 0.7);
    }
    pen.part(ell(x, y + 0.015, 0.06, 0.048), '#b5602c');
    pen.hairs(x, y + 0.02, 0.05, 0.035, 40, '#8a3f20', 0.035);
  },

  milkweed(pen) {
    const pinks = ['#d79cc0', '#b987b8', '#e3b0c0'] as const;
    const [x, y] = stem(pen, '#8aa564', 0.03, 0.78);
    for (let k = 0; k < 4; k++) leaf(pen, 0.01, 0.14 + k * 0.15, 0.26 - k * 0.03, turn(k), '#86a866', 0.26);
    // A loose cloud of colour, then the florets on their spokes.
    for (let k = 0; k < 7; k++) {
      const cx = x + pen.jitter(0.12);
      const cy = y + 0.07 + pen.jitter(0.05);
      const rx = 0.06 + pen.random() * 0.04;
      const ry = 0.05 + pen.random() * 0.03;
      pen.wash(ell(cx, cy, rx, ry), pinks[(k % 3) as 0 | 1 | 2], 0.5);
    }
    for (let k = 0; k < 16; k++) {
      const angle = 0.1 + k * 0.19;
      const l = 0.1 + pen.random() * 0.05;
      const fx = x + Math.cos(angle) * l * 1.15;
      const fy = y + Math.sin(angle) * l;
      pen.line(seg([x, y], [fx, fy]), 0.6);
      pen.line(ell(fx, fy, 0.013, 0.011), 0.8);
    }
  },

  goldenrod(pen) {
    const [x, y] = stem(pen, '#8d9a54', 0.09, 0.74);
    for (let k = 0; k < 7; k++) leaf(pen, x * k / 9, 0.1 + k * 0.08, 0.14, turn(k), '#93a65a', 0.12);
    // Side sprays, shorter towards the top, each with six florets.
    for (let k = 0; k < 8; k++) {
      const side = turn(k);
      const base = y - 0.1 + k * 0.035;
      const l = 0.2 - k * 0.018;
      pen.line(seg([x, base - 0.04], [x + l * 0.6 * side, base + 0.05], [x + l * side, base + 0.02]), 0.7);
      for (let n = 0; n < 6; n++) {
        const t = (n + 1) / 6;
        const fx = x + l * t * side;
        const fy = base - 0.04 + 0.09 * Math.sin(t * 2.6) + 0.02;
        pen.wash(ell(fx, fy + 0.015, 0.02, 0.022), n % 2 ? '#edc13c' : '#dba52c', 0.9);
        pen.line(ell(fx, fy + 0.015, 0.012, 0.014), 0.5, INK, 0.6);
      }
    }
  },

  aster(pen) {
    const [x, y] = stem(pen, '#87965c', -0.05, 0.62);
    const flowers: Point[] = [[0, 0.06], [0.13, -0.04], [-0.13, -0.02], [0.05, -0.16], [-0.17, -0.18]];
    for (const [dx, dy] of flowers) {
      const cx = x + dx;
      const cy = y + dy;
      pen.line(seg([x * 0.8, y - 0.28], [cx, cy]), 0.7);
      const out = (angle: number, rx: number, ry: number): Point => [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
      for (let k = 0; k < 13; k++) {
        const angle = k * 0.483;
        const petal = smooth([[cx, cy], out(angle + 0.14, 0.05, 0.042), out(angle, 0.072, 0.06), out(angle - 0.14, 0.05, 0.042)]);
        pen.wash(petal, k % 2 ? '#a58ad0' : '#8d74c2', 0.8);
        pen.line(petal, 0.5, INK, 0.5);
      }
      pen.wash(ell(cx, cy, 0.02, 0.018), '#e8b93c', 1.1);
      pen.line(ell(cx, cy, 0.02, 0.018), 0.7);
    }
    for (let k = 0; k < 4; k++) leaf(pen, x * k / 6, 0.1 + k * 0.1, 0.12, turn(k), '#8ea562', 0.12);
  },

  bluebell(pen) {
    const [x, y] = stem(pen, '#8fae68', 0.12, 0.5);
    leaf(pen, 0, 0.05, 0.24, 1, '#9cbd74', 0.24);
    leaf(pen, 0.02, 0.12, 0.22, -1, '#9cbd74', 0.24);
    for (let k = 0; k < 7; k++) {
      const bx = x + pen.jitter(0.1);
      const by = y - 0.02 + pen.jitter(0.04);
      const l = 0.07 + pen.random() * 0.03;
      const bell = smooth([
        [bx, by], [bx + 0.018, by - l * 0.6], [bx + 0.034, by - l],
        [bx, by - l * 0.93], [bx - 0.034, by - l], [bx - 0.018, by - l * 0.6],
      ]);
      pen.line(seg([x, y + 0.03], [bx, by]), 0.6);
      pen.wash(bell, k % 3 ? '#8fa5e6' : '#d5a0cc', 0.85);
      pen.line(bell, 0.7);
    }
  },

  dandelion(pen) {
    const [x, y] = stem(pen, '#a8bb78', 0.03, 0.36);
    // Two ragged leaves on each side, flat on the ground.
    for (const side of SIDES) {
      for (let k = 0; k < 2; k++) {
        const l = 0.2 + k * 0.06;
        const blade = smooth([
          [0, 0], [l * 0.3 * side, 0.06 + k * 0.04], [l * 0.5 * side, 0.05 + k * 0.04],
          [l * 0.7 * side, 0.1 + k * 0.05], [l * side, 0.08 + k * 0.07], [l * 0.6 * side, 0.02 + k * 0.03],
        ]);
        pen.wash(blade, '#8fb05e', 0.85);
        pen.line(blade, 0.8);
      }
    }
    pen.wash(ell(x, y + 0.02, 0.06, 0.045), '#f0c637');
    pen.hairs(x, y + 0.02, 0.045, 0.03, 60, '#e0a020', 0.04);
    pen.line(ell(x, y + 0.02, 0.06, 0.045), 0.7, INK, 0.5);
  },

  seedhead(pen) {
    const [x, y] = stem(pen, '#b39a70', 0.06, 0.72);
    pen.part(ell(x, y + 0.015, 0.045, 0.04), '#6b4c36');
    pen.hairs(x, y + 0.02, 0.04, 0.03, 40, '#4a3226', 0.04);
    pen.line(seg([0.01, 0.3], [0.1, 0.36], [0.13, 0.3]), 0.7);
  },
};

/** How tall each plant stands beside the others; a coneflower is 1. */
export const TALL: Record<PlantKind, number> = {
  grass: 0.55,
  dry: 0.6,
  coneflower: 1,
  milkweed: 1.05,
  goldenrod: 1.1,
  aster: 0.85,
  bluebell: 0.7,
  dandelion: 0.6,
  seedhead: 0.9,
};

/** What grows on a day of the year. A kind listed twice is planted twice as often. */
export function GROWS(day: number): PlantKind[] {
  if (day < 95 || day > 312) return ['dry', 'seedhead', 'dry'];
  if (day < 145) return ['grass', 'bluebell', 'dandelion', 'dry'];
  if (day < 222) return ['grass', 'milkweed', 'coneflower', 'grass'];
  if (day < 285) return ['grass', 'goldenrod', 'aster', 'dry'];
  return ['dry', 'seedhead', 'aster', 'dry'];
}

/** One plant, always in ink. The seed makes each one a little different. */
export function drawPlant(kind: PlantKind, seed: number): Pen {
  const pen = new Pen({ x: -0.42, y: -0.02, w: 0.84, h: 1.06 }, 560, true, seed, 0.42);
  PLANTS[kind](pen);
  return pen;
}
