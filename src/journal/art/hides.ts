// Winter's drawings: the hiding places in winter.ts, and the plants that still stand above the snow.
//
// Each hiding place is a setting (a twig, the ground cut open, a pond in section) with the sleeper in it. The setting is
// sketched more faintly in pencil, so that the sleeper stands out.
//
// Units: a hiding place runs from -0.55 to 0.55 both ways. Plants are as in plants.ts.

import { ant, bee, beetle, bug, wasp } from './bodies.ts';
import { type Box, ell, mix, Pen, type Point, rgba, seg, smooth } from './pen.ts';
import { PLANT_BOX, PLANT_NIB, PLANT_PIXELS, type WinterPlantKind } from './plants.ts';
import type { Species } from './species.ts';
import { type HideKind, hideOf } from './winter.ts';

const { PI, sin, cos, min, max, abs, hypot } = Math;

const INK = '#1d1a1e';
const SNOW = '#dfe8f1';
const SNOW_SHADOW = '#a9bdd4';
const SNOW_LINE = '#5c6f86';
const DUG = '#4d372c';
const SILK = '#fbf3df';
const SIDES = [-1, 1] as const;

const BOX: Box = { x: -0.55, y: -0.55, w: 1.1, h: 1.1 };
const PIXELS = 560;

const moved = (points: readonly Point[], dx: number, dy = 0) => points.map(([x, y]): Point => [x + dx, y + dy]);

/** A Pen that can draw one thing inside another. */
class HidePen extends Pen {
  /** Is there snow on it? */
  snowy = true;
  /** How strongly pencil marks are made. Under 1 for a setting. */
  faint = 1;
  /** While true, shapes only rub out what lies behind them. */
  private rubbing = false;
  /** Size of the thing being drawn, beside the sheet's own units. */
  private zoom = 1;

  /** Draw something at (x, y), scaled and turned. Lines keep the same real width, times `nib`. */
  at(x: number, y: number, scale: number, turn: number, draw: () => void, nib = 1): void {
    const { ctx, box, nib: outerNib, zoom } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(scale, scale);
    this.box = { x: -1.2, y: -1.2, w: 2.4, h: 2.4 };
    this.nib = outerNib / scale * nib;
    this.zoom = zoom * scale;
    draw();
    this.box = box;
    this.nib = outerNib;
    this.zoom = zoom;
    ctx.restore();
  }

  rubOut(path: Path2D): void {
    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.fill(path);
    ctx.restore();
  }

  /** Rub out whatever lies behind the shapes that `draw` makes. */
  rubBehind(draw: () => void): void {
    this.rubbing = true;
    draw();
    this.rubbing = false;
  }

  override wash(path: Path2D, colour: string, strength = 1): void {
    if (this.rubbing) this.rubOut(path);
    else super.wash(path, colour, this.ink ? strength : strength * this.faint);
  }

  override hairs(x: number, y: number, rx: number, ry: number, count: number, colour: string, length?: number): void {
    if (!this.rubbing) super.hairs(x, y, rx, ry, count, colour, length);
  }

  override line(path: Path2D, weight = 1, colour?: string, strength = 1): void {
    if (this.rubbing) return;
    if (this.ink) return super.line(path, weight, colour, strength);
    const firmness = strength * this.faint ** 0.7;
    if (this.zoom === 1) return super.line(path, weight, colour, firmness);
    // Inside a smaller drawing the pencil has to stay as thick as it is outside.
    const { ctx } = this;
    const shrink = this.zoom ** 0.8;
    for (let pass = 0; pass < 2; pass++) {
      ctx.save();
      ctx.translate(this.jitter(0.006 / shrink), this.jitter(0.006 / shrink));
      ctx.strokeStyle = `rgba(66,62,68,${(0.62 - 0.22 * pass) * firmness})`;
      ctx.lineWidth = 0.0085 * min(1.5, weight) / shrink;
      ctx.stroke(path);
      ctx.restore();
    }
  }

  /** An opaque shape: rubs out what is behind it, then washes and outlines. Weight 0 leaves the outline off. */
  solid(path: Path2D, colour: string, weight = 1, strength = 1): Path2D {
    this.rubOut(path);
    this.wash(path, colour, strength);
    if (weight) this.line(path, weight);
    return path;
  }

  /** A soft dark place, for depth: in a hollow, under a leaf. Falls only on what is painted, never on the paper. */
  shade(x: number, y: number, r: number, strength: number, colour = '#2b1f1c'): void {
    const { ctx } = this;
    const depth = this.ink ? strength : strength * 0.5;
    const dark = ctx.createRadialGradient(x, y, 0, x, y, r);
    dark.addColorStop(0, rgba(colour, depth));
    dark.addColorStop(0.55, rgba(colour, depth * 0.6));
    dark.addColorStop(1, rgba(colour, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = dark;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
  }

  /** A highlight. Pencil has none. */
  light(path: Path2D, strength: number): void {
    if (!this.ink) return;
    this.ctx.fillStyle = `rgba(255,253,246,${strength})`;
    this.ctx.fill(path);
  }
}

// ---- settings ----

/** A tapering limb through a few points, with its width at each end. */
function limb(points: readonly Point[], from: number, to: number): Path2D {
  const left: Point[] = [];
  const right: Point[] = [];
  const last = points.length - 1;
  points.forEach(([x, y], k) => {
    const [ax, ay] = points[max(0, k - 1)]!;
    const [bx, by] = points[min(last, k + 1)]!;
    const length = hypot(bx - ax, by - ay) || 1;
    const half = (from + (to - from) * k / last) / 2;
    const nx = -(by - ay) / length * half;
    const ny = (bx - ax) / length * half;
    left.push([x + nx, y + ny]);
    right.unshift([x - nx, y - ny]);
  });
  return smooth([...left, ...right]);
}

/** Fine lines along a limb. */
function grain(pen: Pen, path: Path2D, points: readonly Point[], width: number, count: number): void {
  pen.clip(path, () => {
    for (let k = 0; k < count; k++) {
      const across = (k + 0.5) / count * width - width / 2;
      const line = points.map(([x, y]): Point => [x + pen.jitter(0.006) + across * 0.4, y + across + pen.jitter(0.008)]);
      pen.line(seg(...line), 0.6, INK, 0.45);
    }
  });
}

/** Snow lying along the top of something. `surface` runs left to right. */
function snow(pen: HidePen, surface: readonly Point[], depth: number): void {
  if (!pen.snowy) return;
  const last = surface.length - 1;
  const top = surface.map(([x, y], k): Point => {
    const swell = sin(PI * (k + 0.35) / (last + 0.7)) ** 0.6;
    return [x, y + depth * swell * (0.8 + pen.random() * 0.45)];
  });
  const underside = surface.map(([x, y], k): Point => [x, y - ((last - k) % 2 ? 0.012 : -0.002)]).reverse();
  const bank = smooth([...top, ...underside]);
  pen.solid(bank, SNOW, 0.85);
  const shadow = smooth([...moved(surface, 0, depth * 0.32), ...moved(surface, 0, -0.03).reverse()]);
  pen.clip(bank, () => pen.wash(shadow, SNOW_SHADOW, 0.7));
}

/** The ground cut open: snow on top, a few dead stems, dark soil with stones and rootlets, fading at a ragged edge. */
function soil(pen: HidePen, y = 0.27, colour = '#8a6647'): void {
  pen.faint = 0.6;
  for (const [x, height, lean] of [
    [-0.4, 0.2, -0.05], [-0.33, 0.13, 0.04], [0.36, 0.22, 0.06], [0.42, 0.13, -0.02], [0.29, 0.11, -0.04],
  ] as const) {
    pen.line(seg([x, y - 0.02], [x + lean * 0.4, y + height * 0.6], [x + lean, y + height]), 1.3, '#9a7a45');
  }
  const earth = smooth([
    [-0.5, y], [-0.2, y + 0.02], [0.12, y - 0.012], [0.5, y + 0.01], [0.5, -0.1], [0.46, -0.37], [0.3, -0.47], [0.05, -0.52],
    [-0.24, -0.49], [-0.43, -0.37], [-0.5, -0.1],
  ]);
  pen.solid(earth, colour, 0);
  pen.clip(earth, () => {
    const topsoil = smooth([
      [-0.6, y + 0.06], [0.6, y + 0.06], [0.6, y - 0.09], [0.2, y - 0.13], [-0.2, y - 0.08], [-0.6, y - 0.12],
    ]);
    pen.wash(topsoil, '#4e382b', 0.75);
    for (let k = 0; k < 46; k++) {
      const x = pen.jitter(0.52);
      const v = y - 0.1 - pen.random() * 0.7;
      const r = 0.004 + pen.random() * 0.008;
      pen.wash(ell(x, v, r * 1.5, r), k % 3 ? '#4a3427' : '#c9a981', 0.8);
    }
    for (const [x, v, r] of [
      [-0.4, -0.02, 0.036], [0.41, -0.2, 0.045], [-0.33, -0.36, 0.04], [0.26, -0.41, 0.028], [0.44, 0.06, 0.024],
    ] as const) {
      pen.solid(ell(x, v, r * 1.3, r, pen.jitter(0.5)), '#b7a896', 0.8);
    }
    for (const x of [-0.42, -0.25, 0.2, 0.38]) {
      const s = pen.jitter(0.05);
      pen.line(seg([x, y], [x + s, y - 0.09], [x + s * 2 + pen.jitter(0.03), y - 0.2]), 0.8, '#d9bd8e', 0.9);
      pen.line(seg([x + s, y - 0.09], [x + s + 0.05, y - 0.15]), 0.6, '#d9bd8e', 0.8);
    }
  });
  pen.line(earth, 0.7, INK, 0.55);
  snow(
    pen,
    [[-0.51, y + 0.005], [-0.36, y + 0.015], [-0.18, y + 0.02], [0, y + 0.006], [0.18, y - 0.008], [0.36, y], [0.51, y + 0.012]],
    0.085,
  );
  pen.faint = 1;
}

/** A smoothed-out room in the soil, darker at the edges. */
function hollow(pen: HidePen, x: number, y: number, rx: number, ry: number, turn = 0, colour = DUG): void {
  const room = pen.solid(ell(x, y, rx, ry, turn), colour, 1.2);
  pen.clip(room, () => {
    pen.shade(x, y + ry * 0.7, rx * 1.2, 0.55);
    for (let k = 0; k < 7; k++) {
      pen.line(ell(x + pen.jitter(0.01), y, rx * (0.97 - k * 0.012), ry * (0.97 - k * 0.015), turn), 0.5, '#c9a27a', 0.28);
    }
  });
}

/** The upper edge of a leaf, stalk to tip. */
const LEAVES = {
  oak: [
    [0, 0], [0.13, 0.03], [0.2, 0.13], [0.28, 0.13], [0.31, 0.05], [0.38, 0.07], [0.44, 0.21], [0.54, 0.21], [0.55, 0.09],
    [0.63, 0.09], [0.7, 0.19], [0.79, 0.16], [0.79, 0.07], [0.9, 0.08], [1, 0],
  ],
  beech: [[0, 0], [0.12, 0.1], [0.32, 0.21], [0.55, 0.22], [0.78, 0.14], [1, 0]],
  willow: [[0, 0], [0.2, 0.07], [0.5, 0.1], [0.8, 0.06], [1, 0]],
} satisfies Record<string, Point[]>;
type LeafKind = keyof typeof LEAVES;

/** One dead leaf lying flat, its stalk at (x, y). */
function deadLeaf(pen: HidePen, x: number, y: number, length: number, turn: number, kind: LeafKind, colour: string): void {
  const rib = '#4a2d1c';
  pen.at(x, y, length, turn, () => {
    const upper: readonly Point[] = LEAVES[kind];
    const lower = upper.slice(1, -1).reverse().map(([a, b]): Point => [a + 0.015, -b * 0.94]);
    const outline = smooth([...upper, ...lower]);
    pen.line(seg([-0.16, -0.03], [0, 0]), 2.2, '#5a3a24');
    pen.solid(outline, colour);
    pen.clip(outline, () => {
      pen.wash(smooth([[0, 0], [0.5, 0.015], [1, 0], [1, -0.4], [0, -0.4]]), mix(colour, rib, 0.45), 0.45);
      pen.line(seg([0, 0], [0.5, 0.012], [1, 0]), 1.2, rib, 0.9);
      for (let k = 1; k < 7; k++) {
        for (const s of SIDES) {
          pen.line(seg([k * 0.13, 0.005], [k * 0.13 + 0.07, 0.1 * s], [k * 0.13 + 0.15, 0.22 * s]), 0.6, rib, 0.75);
        }
      }
    });
  }, 0.85);
}

/** The floor of the wood: snow scraped back from the fallen leaves. `covered`: two leaves lie half over the sleeper. */
function litter(pen: HidePen, sleeper: () => void, covered = true): void {
  const bank = smooth([
    [-0.5, -0.12], [-0.51, 0.06], [-0.45, 0.2], [-0.33, 0.27], [-0.2, 0.37], [-0.02, 0.4], [0.12, 0.37], [0.26, 0.36],
    [0.4, 0.27], [0.47, 0.12], [0.51, -0.06], [0.49, -0.24], [0.4, -0.38], [0.22, -0.46], [0.04, -0.47], [-0.14, -0.5],
    [-0.33, -0.44], [-0.46, -0.31],
  ]);
  const scrape = smooth([
    [-0.45, -0.1], [-0.37, 0.1], [-0.24, 0.17], [-0.12, 0.26], [0.04, 0.23], [0.2, 0.24], [0.31, 0.13], [0.43, 0.05],
    [0.42, -0.14], [0.35, -0.31], [0.16, -0.36], [0.02, -0.42], [-0.2, -0.37], [-0.36, -0.3],
  ]);
  pen.faint = 0.45;
  if (pen.snowy) {
    pen.solid(bank, SNOW, 0);
    pen.line(bank, 0.9, SNOW_LINE, 0.9);
    pen.clip(bank, () => {
      pen.wash(
        smooth([[-0.6, -0.15], [-0.3, -0.36], [0, -0.42], [0.3, -0.36], [0.6, -0.15], [0.5, -0.6], [-0.5, -0.6]]), SNOW_SHADOW,
        0.55,
      );
      const dimples = [
        [-0.3, 0.25], [-0.14, 0.33], [0.1, 0.33], [0.29, 0.28], [0.41, 0.14], [-0.45, 0.04], [0.46, -0.1], [-0.42, -0.2],
      ] as const;
      for (const [x, y] of dimples) pen.line(seg([x - 0.03, y], [x, y + 0.014], [x + 0.035, y + 0.004]), 0.7, '#7d93ad', 0.8);
    });
  }
  pen.solid(scrape, '#4f3a2c', 0);
  deadLeaf(pen, -0.45, -0.1, 0.46, 0.45, 'beech', '#c29a63');
  deadLeaf(pen, 0.44, -0.12, 0.5, 2.72, 'oak', '#a56b3c');
  deadLeaf(pen, -0.12, 0.05, 0.42, 0.45, 'oak', '#8f5c36');
  deadLeaf(pen, 0.1, 0.08, 0.42, 2.55, 'beech', '#b98a52');
  deadLeaf(pen, -0.42, -0.3, 0.5, 0.06, 'oak', '#a87444');
  deadLeaf(pen, 0.44, -0.34, 0.46, 3, 'beech', '#bd8f58');
  deadLeaf(pen, -0.18, -0.38, 0.4, 0.1, 'willow', '#caa468');
  pen.faint = 1;
  pen.shade(0, -0.08, 0.42, 0.62);
  sleeper();
  pen.faint = 0.7;
  if (covered) {
    deadLeaf(pen, -0.47, 0.08, 0.38, -0.62, 'beech', '#c9995a');
    deadLeaf(pen, 0.47, -0.27, 0.4, 2.72, 'oak', '#b5713d');
  }
  snow(pen, [[-0.42, 0.1], [-0.34, 0.17], [-0.24, 0.185], [-0.12, 0.245], [0.02, 0.23]], 0.075);
  snow(pen, [[0.1, 0.235], [0.21, 0.24], [0.31, 0.165], [0.42, 0.1]], 0.065);
  pen.faint = 1;
}

/** A bare twig across the page, lower left to upper right. */
function twig(pen: HidePen, points: readonly Point[], width: number, colour: string): void {
  const bark = limb(points, width, width * 0.62);
  pen.solid(bark, colour, 1.2);
  grain(pen, bark, points, width, 4);
  pen.clip(bark, () => {
    for (let k = 0; k < 14; k++) {
      const [x, y] = points[1 + (k % (points.length - 2))]!;
      pen.wash(ell(x + pen.jitter(0.13), y + pen.jitter(0.06), 0.007, 0.005), '#d8c0a0');
    }
  });
}

function bud(pen: HidePen, x: number, y: number, turn: number, length = 0.07, colour = '#8a4a36'): void {
  pen.at(x, y, length, turn, () => {
    pen.solid(smooth([[-0.1, -0.2], [0.4, -0.27], [1, 0], [0.4, 0.27], [-0.1, 0.2]]), colour);
    pen.line(seg([0.05, 0.2], [0.3, 0], [0.1, -0.2]), 0.7);
    pen.line(seg([0.4, 0.22], [0.6, 0], [0.4, -0.22]), 0.7);
  });
}

/** A slab of trunk in ridged gray bark. `behind` lifts a flake off the middle and draws what is in the dark there. */
function trunk(pen: HidePen, behind?: () => void): void {
  const slab = smooth([
    [-0.42, 0.48], [-0.1, 0.5], [0.22, 0.49], [0.43, 0.49], [0.42, 0.2], [0.45, -0.12], [0.42, -0.48], [0.1, -0.5], [-0.2, -0.48],
    [-0.43, -0.5], [-0.45, -0.2], [-0.41, 0.16],
  ]);
  pen.faint = 0.6;
  pen.solid(slab, '#8d7a69', 1.3);
  pen.clip(slab, () => {
    for (let k = 0; k < 11; k++) {
      const x = -0.42 + k * 0.084;
      for (let y = 0.56; y > -0.56;) {
        const l = 0.16 + pen.random() * 0.2;
        const w = 0.02 + pen.random() * 0.018;
        const ridge = smooth([
          [x + pen.jitter(0.012), y], [x + w, y - l * 0.3], [x + w * 0.8 + pen.jitter(0.01), y - l * 0.75], [x, y - l],
          [x - w, y - l * 0.7], [x - w * 0.8, y - l * 0.25],
        ]);
        pen.wash(ridge, k % 2 ? '#a69482' : '#786557', 0.8);
        pen.line(ridge, 0.75, INK, 0.7);
        y -= l + 0.015;
      }
    }
    // Lichen.
    for (let k = 0; k < 12; k++) {
      const spot = ell(pen.jitter(0.42), pen.jitter(0.5), 0.02 + pen.random() * 0.02, 0.012 + pen.random() * 0.012);
      pen.wash(spot, k % 2 ? '#a9b48a' : '#c4c8a6', 0.6);
    }
  });
  pen.faint = 1;
  if (behind) {
    const gap = smooth([
      [-0.23, 0.36], [0, 0.42], [0.22, 0.37], [0.29, 0.1], [0.27, -0.2], [0.18, -0.38], [-0.05, -0.42], [-0.24, -0.34],
      [-0.3, -0.08], [-0.29, 0.18],
    ]);
    pen.solid(gap, '#4a3830', 1.3);
    pen.clip(gap, () => {
      pen.shade(-0.12, 0.16, 0.5, 0.6);
      for (let k = 0; k < 8; k++) {
        const x = -0.26 + k * 0.08;
        pen.line(seg([x, 0.45], [-0.25 + k * 0.08 + pen.jitter(0.02), 0], [x, -0.45]), 0.6, '#b08d6c', 0.35);
      }
      behind();
    });
    pen.line(gap, 1.2);
    const flake = smooth([
      [-0.31, 0.37], [-0.2, 0.4], [-0.17, 0.22], [-0.2, 0.02], [-0.16, -0.18], [-0.21, -0.38], [-0.33, -0.36], [-0.4, -0.14],
      [-0.38, 0.16],
    ]);
    pen.shade(-0.14, 0.02, 0.2, 0.4);
    pen.solid(flake, '#9a8674', 1.4);
    pen.clip(flake, () => {
      for (let k = 0; k < 6; k++) {
        const x = -0.37 + k * 0.035;
        pen.line(seg([x, 0.4], [-0.36 + k * 0.035 + pen.jitter(0.015), 0.02], [x, -0.4]), 0.9, INK, 0.65);
      }
      pen.wash(ell(-0.32, 0.14, 0.035, 0.05), '#a9b48a', 0.8);
    });
  }
  snow(pen, [[-0.45, 0.455], [-0.26, 0.475], [-0.06, 0.48], [0.14, 0.465], [0.3, 0.475], [0.45, 0.455]], 0.055);
}

/** A log split lengthways to show a tunnel and who is inside. */
function splitLog(pen: HidePen, tunnel: readonly Point[], inside: () => void): void {
  pen.faint = 0.55;
  const bark = smooth([
    [-0.5, 0.31], [-0.2, 0.33], [0.2, 0.31], [0.5, 0.33], [0.47, 0.12], [0.51, -0.05], [0.48, -0.2], [0.5, -0.32], [0.2, -0.34],
    [-0.2, -0.32], [-0.5, -0.34], [-0.47, -0.16], [-0.51, 0.02], [-0.48, 0.18],
  ]);
  pen.solid(bark, '#6f5645', 1.3);
  pen.clip(bark, () => {
    for (let k = 0; k < 12; k++) pen.line(seg([-0.5 + k * 0.09, 0.34], [-0.46 + k * 0.09, 0.25]), 1.1, INK, 0.7);
    for (let k = 0; k < 12; k++) pen.line(seg([-0.5 + k * 0.09, -0.26], [-0.47 + k * 0.09, -0.37]), 1.1, INK, 0.7);
  });
  const wood = smooth([
    [-0.475, 0.235], [-0.2, 0.26], [0.2, 0.235], [0.47, 0.255], [0.45, 0.1], [0.49, -0.05], [0.47, -0.235], [0.2, -0.255],
    [-0.2, -0.24], [-0.47, -0.265], [-0.45, -0.12], [-0.49, 0.03],
  ]);
  pen.solid(wood, '#d2ae7d');
  pen.clip(wood, () => {
    for (let k = 0; k < 15; k++) {
      const y = -0.25 + k * 0.036;
      const line = seg(
        [-0.56, y + pen.jitter(0.01)], [-0.2, y + pen.jitter(0.014)], [0.2, y + pen.jitter(0.014)], [0.56, y + pen.jitter(0.01)],
      );
      pen.line(line, 0.7, '#7a5333', 0.6);
    }
  });
  pen.faint = 1;
  const hole = smooth(tunnel);
  pen.clip(wood, () => {
    pen.solid(hole, '#5a3e2c', 1.2);
    pen.clip(hole, () => {
      pen.shade(0, 0.1, 0.5, 0.5);
      for (let k = 0; k < 40; k++) {
        pen.wash(ell(pen.jitter(0.45), -0.03 + pen.jitter(0.15), 0.012, 0.006, pen.jitter(1.5)), '#d8b583', 0.8); // sawdust
      }
      inside();
    });
    pen.line(hole, 1.1);
  });
  pen.line(wood);
  snow(pen, [[-0.505, 0.3], [-0.36, 0.325], [-0.16, 0.33], [0.06, 0.32], [0.26, 0.312], [0.42, 0.325], [0.505, 0.325]], 0.1);
}

/** A pond in section: ice, cold green water, weeds, mud. */
function pond(pen: HidePen, swimmer: () => void): void {
  const iceLine = '#4d7288';
  const water = smooth([
    [-0.49, 0.33], [-0.1, 0.35], [0.3, 0.33], [0.49, 0.34], [0.5, 0], [0.45, -0.36], [0.26, -0.48], [-0.1, -0.5], [-0.4, -0.42],
    [-0.5, -0.1],
  ]);
  for (const [x, lean, top] of [[-0.42, 0.03, 0.52], [-0.36, -0.03, 0.46], [0.42, 0.04, 0.53]] as const) {
    pen.line(seg([x, 0.3], [x + lean * 0.5, 0.42], [x + lean, top]), 2.2, '#a98a54');
  }
  pen.faint = 0.6;
  pen.solid(water, '#7fa3a2', 0);
  pen.clip(water, () => {
    pen.wash(smooth([[-0.6, 0.1], [0.6, 0.06], [0.6, -0.6], [-0.6, -0.6]]), '#4c7476', 0.55);
    const weeds = [
      [-0.44, 0.5, 0.05], [-0.35, 0.34, -0.04], [0.35, 0.42, 0.05], [0.45, 0.56, -0.05], [0.27, 0.24, 0.03],
    ] as const;
    for (const [x, height, sway] of weeds) {
      pen.line(seg([x, -0.42], [x + sway, -0.42 + height * 0.5], [x + sway * 0.3, -0.42 + height]), 1.3, '#5d6e3a');
      for (let k = 1; k < 6; k++) {
        for (const side of SIDES) {
          const root: Point = [x + sway * sin(k / 6 * 3), -0.42 + height * k / 6];
          pen.line(seg(root, [x + sway + 0.045 * side, -0.4 + height * k / 6 + 0.03]), 0.9, '#6d8046', 0.9);
        }
      }
    }
    const mud = smooth([[-0.6, -0.3], [-0.3, -0.34], [0, -0.31], [0.3, -0.35], [0.6, -0.29], [0.6, -0.6], [-0.6, -0.6]]);
    pen.wash(mud, '#54463a');
    pen.line(mud, 0.8, INK, 0.6);
    for (let k = 0; k < 26; k++) {
      pen.wash(ell(pen.jitter(0.5), -0.36 - pen.random() * 0.13, 0.012, 0.006, pen.jitter(1)), '#a08a6c', 0.7);
    }
  });
  pen.line(water, 0.7, INK, 0.5);
  pen.faint = 1;
  swimmer();
  pen.faint = 0.7;
  const ice = smooth([
    [-0.5, 0.36], [-0.2, 0.37], [0.2, 0.355], [0.5, 0.365], [0.51, 0.3], [0.5, 0.245], [0.2, 0.225], [-0.16, 0.24], [-0.5, 0.23],
    [-0.515, 0.3],
  ]);
  pen.solid(ice, '#d3e4ec', 1.1);
  pen.clip(ice, () => {
    pen.wash(smooth([[-0.6, 0.28], [0.6, 0.28], [0.6, 0.2], [-0.6, 0.2]]), '#93b7c8', 0.7);
    for (const [x, d] of [[-0.3, 0.09], [0.05, -0.07], [0.34, 0.06]] as const) {
      pen.line(seg([x, 0.37], [x + d * 0.4, 0.3], [x + d, 0.235]), 0.9, iceLine, 0.9);
      pen.line(seg([x + d * 0.4, 0.3], [x + d * 0.4 + 0.05, 0.27]), 0.7, iceLine, 0.8);
    }
    const bubbles = [
      [-0.12, 0.27, 0.014], [-0.08, 0.285, 0.009], [0.2, 0.265, 0.013], [0.24, 0.28, 0.008], [-0.42, 0.27, 0.01],
    ] as const;
    for (const [x, y, r] of bubbles) pen.line(ell(x, y, r * 1.3, r), 0.7, iceLine, 0.9);
  });
  snow(pen, [[-0.5, 0.355], [-0.38, 0.37], [-0.2, 0.37], [-0.04, 0.366]], 0.06);
  snow(pen, [[0.17, 0.352], [0.34, 0.36], [0.5, 0.36]], 0.05);
  pen.faint = 1;
}

// ---- sleepers ----

/** The body of anyone who sleeps as an adult. No other body plan in the cast does. */
function adultBody(pen: Pen, sp: Species): void {
  switch (sp.k) {
    case 'bee': return bee(pen, sp);
    case 'wasp': return wasp(pen, sp);
    case 'ant': return ant(pen, sp);
    case 'beetle': return beetle(pen, sp);
    case 'bug': return bug(pen, sp);
    default: throw new Error(`${sp.name} has no drawing of a sleeping adult`);
  }
}

/** One of the cast, seen from above in its own colours, scaled and turned. */
function adult(pen: HidePen, sp: Species, x: number, y: number, scale: number, turn: number, nib = 0.62): void {
  pen.at(x, y, scale, turn, () => {
    if (sp.k !== 'ant') pen.rubBehind(() => adultBody(pen, sp));
    adultBody(pen, sp);
    if (sp.k !== 'bee' && sp.k !== 'wasp') return;
    // Wings folded back for sleep.
    for (const s of SIDES) {
      const wing = smooth([
        [0.08 * s, 0.3], [0.2 * s, 0.16], [0.26 * s, -0.22], [0.17 * s, -0.52], [0.1 * s, -0.36], [0.06 * s, 0],
      ]);
      pen.wash(wing, sp.wing ?? '#cfd0c8', 0.5);
      pen.line(wing);
      pen.line(seg([0.08 * s, 0.26], [0.15 * s, -0.05], [0.17 * s, -0.44]), 0.7);
    }
  }, nib);
}

/** A pale larva along a line, tail to head, in fat rings. `fat` is half its width. */
function larva(pen: HidePen, points: readonly Point[], fat: number, colour: string, head: string, legs: number): void {
  const along = (t: number): Point => {
    const f = t * (points.length - 1);
    const i = min(points.length - 2, Math.floor(f));
    const u = f - i;
    const before = points[max(0, i - 1)]!;
    const from = points[i]!;
    const to = points[i + 1]!;
    const after = points[min(points.length - 1, i + 2)]!;
    const on = (axis: 0 | 1) => 0.5 * (
      2 * from[axis] + (to[axis] - before[axis]) * u
      + (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis]) * u * u
      + (3 * from[axis] - before[axis] - 3 * to[axis] + after[axis]) * u ** 3
    );
    return [on(0), on(1)];
  };
  // Legs point into the curl.
  for (let k = 0; k < legs; k++) {
    const [x, y] = along(0.72 + k * 0.09);
    const [cx, cy] = along(0.5);
    const d = hypot(cx - x, cy - y) || 1;
    pen.line(seg([x, y], [x + (cx - x) / d * fat * 1.5, y + (cy - y) / d * fat * 1.5 - 0.02]), 1.4, '#7a4a28');
  }
  const rings = 11;
  for (let k = 0; k < rings; k++) {
    const t = k / (rings - 1) * 0.9;
    const [x, y] = along(t);
    const r = fat * (0.72 + 0.42 * sin(PI * min(1, t * 0.9 + 0.14)));
    pen.solid(ell(x, y, r, r), colour, 0.85);
    pen.light(ell(x - r * 0.25, y + r * 0.38, r * 0.42, r * 0.2), 0.5);
  }
  const [x, y] = along(1);
  pen.solid(ell(x, y, fat * 0.7, fat * 0.64), head, 1.1);
}

/** The bare pupa of a moth, head to the right. */
function pupa(pen: HidePen, x: number, y: number, scale: number, turn: number, colour = '#7c4326'): void {
  pen.at(x, y, scale, turn, () => {
    const body = smooth([
      [-0.52, 0], [-0.4, 0.07], [-0.2, 0.15], [0.08, 0.2], [0.34, 0.18], [0.48, 0.08], [0.5, 0], [0.48, -0.08], [0.34, -0.17],
      [0.08, -0.2], [-0.2, -0.15], [-0.4, -0.07],
    ]);
    pen.solid(body, colour, 1.5);
    pen.clip(body, () => {
      for (let k = 0; k < 6; k++) {
        const ring = -0.43 + k * 0.073;
        pen.wash(ell(ring, -0.05, 0.02, 0.2), mix(colour, '#2a130c', 0.5), 0.7);
        pen.line(seg([ring, 0.22], [ring + 0.025, 0], [ring, -0.22]), 1.1);
      }
      const wing = smooth([[0.4, 0.02], [0.2, 0.06], [-0.02, -0.02], [-0.1, -0.16], [0.1, -0.26], [0.42, -0.2]]);
      pen.wash(wing, mix(colour, '#e0a060', 0.25), 0.6);
      pen.line(wing);
      for (let k = 0; k < 4; k++) {
        pen.line(seg([0.34, -0.02 - k * 0.03], [0.12, -0.04 - k * 0.035], [-0.04, -0.1 - k * 0.02]), 0.6);
      }
      pen.line(seg([0.46, 0.04], [0.3, 0.09], [0.06, 0.08])); // the antenna, folded down
      pen.wash(ell(0.41, 0.06, 0.02, 0.025), '#1d1210');
    });
    pen.light(ell(0.14, 0.13, 0.2, 0.025, -0.05), 0.5);
    pen.line(seg([-0.52, 0], [-0.6, 0.01]), 2);
  }, 0.8);
}

/** A dragonfly's young, or a damselfly's (`slim`), from above. */
function nymph(pen: HidePen, slim: boolean): void {
  const colour = slim ? '#a08a54' : '#8b7446';
  const legLine = '#4a3a22';
  const reach = slim ? 1.15 : 1;
  for (const s of SIDES) {
    for (const [y, x, foot] of [[0.3, 0.3, 0.5], [0.16, 0.38, 0.1], [0.02, 0.36, -0.34]] as const) {
      const knee: Point = [x * 0.72 * reach * s, y + (foot > 0 ? 0.13 : 0.02)];
      const ankle: Point = [x * reach * s, foot * 0.8];
      pen.line(seg([0.06 * s, y], knee, ankle), 2.4, legLine);
      pen.line(seg(ankle, [(x + 0.07) * reach * s, foot * 1.02]), 1.4, legLine);
    }
  }
  if (slim) tailGills(pen);

  const abdomen = smooth(slim
    ? [[0, 0.12], [0.07, 0.06], [0.06, -0.25], [0.045, -0.54], [0, -0.57], [-0.045, -0.54], [-0.06, -0.25], [-0.07, 0.06]]
    : [
      [0, 0.1], [0.13, 0.06], [0.21, -0.16], [0.17, -0.42], [0.06, -0.57], [0, -0.6], [-0.06, -0.57], [-0.17, -0.42],
      [-0.21, -0.16], [-0.13, 0.06],
    ]);
  pen.solid(abdomen, colour, 1.4);
  pen.clip(abdomen, () => {
    for (let k = 0; k < 8; k++) {
      const y = 0.02 - k * 0.075;
      pen.wash(ell(0, y, 0.05, 0.02), '#5d4a28', 0.8);
      pen.line(seg([-0.25, y - 0.03], [0, y - 0.045], [0.25, y - 0.03]));
    }
  });
  // The wing pads, two on a side.
  for (const s of SIDES) {
    for (const d of [0, 1]) {
      const pad = smooth([
        [0.03 * s, 0.2 - d * 0.03], [0.12 * s, 0.16 - d * 0.03], [0.12 * s, -0.14 - d * 0.06], [0.05 * s, -0.2 - d * 0.04],
        [0.02 * s, 0],
      ]);
      pen.solid(pad, mix(colour, '#4a3620', 0.4 - d * 0.2));
    }
  }
  pen.solid(smooth([[0, 0.4], [0.1, 0.38], [0.13, 0.24], [0.1, 0.1], [-0.1, 0.1], [-0.13, 0.24], [-0.1, 0.38]]), colour, 1.3);
  pen.line(seg([0, 0.38], [0, 0.12]), 0.8);

  const head = slim
    ? ell(0, 0.47, 0.13, 0.07)
    : smooth([[0, 0.56], [0.1, 0.55], [0.14, 0.46], [0.09, 0.38], [-0.09, 0.38], [-0.14, 0.46], [-0.1, 0.55]]);
  pen.solid(head, mix(colour, '#ffffff', 0.08), 1.3);
  for (const s of SIDES) {
    pen.solid(ell(0.12 * s, 0.49, 0.045, 0.05), '#4a3424');
    pen.light(ell(0.11 * s, 0.51, 0.013, 0.013), 0.8);
    pen.line(seg([0.05 * s, 0.55], [0.09 * s, 0.68]), 1.1);
  }
}

/** The three leaf-shaped gills at the end of a damselfly nymph. */
function tailGills(pen: HidePen): void {
  for (const [angle, size] of [[-0.36, 1], [0.36, 1], [0, 1.1]] as const) {
    pen.at(0, -0.52, 0.36 * size, angle - PI / 2, () => {
      const gill = smooth([[0, 0], [0.3, 0.15], [0.7, 0.15], [1, 0], [0.7, -0.13], [0.3, -0.12]]);
      pen.solid(gill, '#b9a566', 1.1);
      pen.clip(gill, () => {
        pen.line(seg([0, 0], [1, 0]), 1.2);
        for (let k = 1; k < 7; k++) {
          for (const s of SIDES) pen.line(seg([k * 0.13, 0], [k * 0.13 + 0.08, 0.15 * s]), 0.6);
        }
      });
    });
  }
}

/** A stink bug, larger and plainer than bodies.ts draws it: broad shoulders, a shield, six legs, banded antennae. */
function shieldBug(pen: HidePen): void {
  const colour = '#a48a68';
  const legColour = '#c3a67c';
  const black = '#1d1410';
  const brown = '#2c201a';
  const limbLine = (path: Path2D, weight: number, fill: string, rim = 1.6) => {
    pen.line(path, weight + rim, black);
    pen.line(path, weight, fill);
  };
  for (const s of SIDES) {
    const legs: [hip: Point, knee: Point, foot: Point][] = [
      [[0.24, 0.22], [0.46, 0.34], [0.52, 0.56]],
      [[0.3, 0.02], [0.55, -0.02], [0.66, -0.2]],
      [[0.24, -0.18], [0.46, -0.36], [0.48, -0.62]],
    ];
    for (const leg of legs) {
      const [hip, knee, foot] = leg.map(([x, y]): Point => [x * s, y]) as typeof leg;
      const shin = (t: number): Point => [knee[0] + (foot[0] - knee[0]) * t, knee[1] + (foot[1] - knee[1]) * t];
      limbLine(seg(hip, knee), 3.4, legColour);
      limbLine(seg(knee, foot), 2.5, legColour);
      pen.line(seg(shin(0.35), shin(0.55)), 2.5, brown);
      pen.line(seg(shin(0.85), foot), 2.5, brown);
    }
    // Brown and white by turns: this species' mark.
    const antenna: Point[] = [[0.05 * s, 0.5], [0.15 * s, 0.62], [0.2 * s, 0.76], [0.3 * s, 0.87], [0.42 * s, 0.93]];
    for (let k = 0; k < 4; k++) limbLine(seg(antenna[k]!, antenna[k + 1]!), 2.5, k % 2 ? '#f4e9d0' : '#5a4030', 1.5);
  }

  const abdomen = smooth([
    [0, 0.2], [0.32, 0.16], [0.385, -0.06], [0.33, -0.3], [0.19, -0.48], [0, -0.55], [-0.19, -0.48], [-0.33, -0.3],
    [-0.385, -0.06], [-0.32, 0.16],
  ]);
  pen.solid(abdomen, '#efe4cc', 1.5);
  // The checkered rim.
  pen.clip(abdomen, () => {
    for (const s of SIDES) {
      for (let k = 0; k < 6; k++) {
        const a = 0.16 - k * 0.44;
        pen.solid(ell(cos(a) * 0.375 * s, -0.07 + sin(a) * 0.47, 0.05, 0.038, a * s), brown, 0);
      }
    }
  });

  const flecks = (path: Path2D, count: number) => pen.clip(path, () => {
    for (let k = 0; k < count; k++) {
      pen.wash(ell(pen.jitter(0.36), pen.jitter(0.5), 0.009, 0.008), k % 3 ? '#4f3a2a' : '#e6d6b4', 0.9);
    }
  });
  const wings = smooth([
    [0, 0.22], [0.27, 0.18], [0.315, -0.06], [0.24, -0.3], [0.1, -0.47], [0, -0.5], [-0.1, -0.47], [-0.24, -0.3], [-0.315, -0.06],
    [-0.27, 0.18],
  ]);
  pen.solid(wings, colour, 1.2);
  pen.clip(wings, () => {
    pen.wash(smooth([[-0.2, -0.27], [0, -0.2], [0.2, -0.27], [0.2, -0.6], [-0.2, -0.6]]), '#7a6450', 0.7);
    for (let k = 0; k < 6; k++) pen.line(seg([-0.1 + k * 0.04, -0.26], [-0.08 + k * 0.032, -0.5]), 0.7, brown, 0.7);
    pen.line(seg([0.27, 0.14], [0.12, -0.12], [-0.02, -0.24]), 0.9);
    pen.line(seg([-0.27, 0.14], [-0.12, -0.12], [0.02, -0.24]), 0.9);
  });
  flecks(wings, 90);
  const triangle = smooth([[-0.19, 0.2], [0, 0.23], [0.19, 0.2], [0.1, -0.02], [0.03, -0.17], [-0.03, -0.17], [-0.1, -0.02]]);
  pen.solid(triangle, mix(colour, '#d8c09a', 0.3), 1.4);
  flecks(triangle, 60);
  const shoulders = smooth([
    [-0.1, 0.42], [0.1, 0.42], [0.27, 0.36], [0.41, 0.25], [0.36, 0.17], [0.18, 0.165], [0, 0.17], [-0.18, 0.165], [-0.36, 0.17],
    [-0.41, 0.25], [-0.27, 0.36],
  ]);
  pen.solid(shoulders, colour, 1.6);
  flecks(shoulders, 70);
  const head = smooth([[-0.06, 0.57], [0.06, 0.57], [0.1, 0.5], [0.1, 0.41], [-0.1, 0.41], [-0.1, 0.5]]);
  pen.solid(head, mix(colour, '#5a4030', 0.2), 1.4);
  for (const s of SIDES) pen.solid(ell(0.105 * s, 0.47, 0.03, 0.034), '#3a1c18');
  pen.light(ell(-0.17, 0.3, 0.08, 0.022, 0.3), 0.4);
  pen.light(ell(-0.2, 0.02, 0.03, 0.1, -0.1), 0.3);
}

/** A butterfly with its wings shut, from the side: a mourning cloak, or one of the ragged-winged commas. */
function shutButterfly(pen: HidePen, cloak: boolean): void {
  const colour = cloak ? '#3d2a28' : '#96704a';
  const fore = smooth([
    [0.03, 0.06], [0.2, 0.3], [0.36, 0.47], [0.47, 0.5], [0.5, 0.42], [0.43, 0.33], [0.45, 0.22], [0.53, 0.1], [0.5, -0.02],
    [0.3, -0.1],
  ]);
  const hind = smooth([
    [0.02, 0.06], [0.22, 0.1], [0.4, 0.06], [0.52, -0.06], [0.5, -0.17], [0.56, -0.27], [0.47, -0.34], [0.44, -0.45],
    [0.35, -0.46], [0.31, -0.6], [0.23, -0.6], [0.21, -0.47], [0.12, -0.4], [0.05, -0.2],
  ]);
  pen.shade(0.3, -0.05, 0.7, 0.5);
  for (const wing of [fore, hind]) {
    const isHind = wing === hind;
    pen.solid(wing, colour, 1.7);
    pen.clip(wing, () => {
      if (cloak) {
        pen.line(wing, 7.5, '#ead6a0');
        for (let k = 0; k < 7; k++) {
          const spot = isHind ? ell(0.44 - k * 0.032, -0.04 - k * 0.062, 0.011, 0.011) : ell(0.41, 0.4 - k * 0.07, 0.011, 0.011);
          pen.wash(spot, '#6f8fd0');
        }
      } else {
        // The dark inner half, with its ragged border.
        const inner: Point[] = isHind
          ? [[0, 0.1], [0.3, 0.09], [0.33, -0.08], [0.24, -0.2], [0.26, -0.4], [0, -0.4]]
          : [[0, 0], [0.2, 0.34], [0.32, 0.36], [0.28, 0.2], [0.36, 0.05], [0.3, -0.1]];
        const border: Point[] = isHind ? [
          [0.32, 0.08], [0.34, -0.08], [0.25, -0.2], [0.27, -0.4],
        ] : [[0.3, 0.4], [0.28, 0.2], [0.37, 0.05]];
        pen.wash(smooth(inner), '#553828', 0.7);
        pen.line(seg(...border), 1.1, '#2a1a14');
      }
      for (let k = 0; k < 6; k++) {
        const middle: Point = isHind ? [0.18 + k * 0.028, -0.02 - k * 0.045] : [0.2 + k * 0.02, 0.22 - k * 0.035];
        const end: Point = isHind ? [0.52 - k * 0.06, 0.02 - k * 0.12] : [0.46 + k * 0.01, 0.5 - k * 0.1];
        pen.line(seg([0.05, 0.04], middle, end), 0.8, '#1f1613', 0.65);
      }
      for (let k = 0; k < 26; k++) {
        const x = 0.08 + pen.random() * 0.44;
        const y = isHind ? 0.06 - pen.random() * 0.6 : pen.random() * 0.5;
        pen.line(seg([x, y], [x + 0.04, y + pen.jitter(0.012)]), 0.6, cloak ? '#7a5a50' : '#3a261c', 0.6);
      }
    });
    pen.line(wing, 1.4);
  }
  if (!cloak) {
    // The white comma they are named for.
    const comma = seg([0.33, -0.1], [0.27, -0.12], [0.26, -0.18], [0.31, -0.215]);
    pen.line(comma, 5.5, '#2a1a14');
    pen.line(comma, 3.4, '#fffaf0');
  }

  const fur = '#4f3a2f';
  const feeler = '#e0cdb0';
  pen.solid(
    smooth([[0, 0.2], [0.05, 0.14], [0.05, 0.02], [0.07, -0.16], [0.03, -0.26], [-0.02, -0.18], [-0.05, 0.02], [-0.05, 0.13]]),
    fur, 1.4,
  );
  pen.hairs(0, 0.06, 0.035, 0.1, 46, '#a08468', 0.05);
  pen.solid(ell(-0.005, 0.235, 0.052, 0.05), fur, 1.3);
  pen.solid(ell(-0.02, 0.245, 0.022, 0.026), '#1d1412', 0.8);
  pen.line(seg([0, 0.28], [-0.02, 0.42], [0.02, 0.56]), 1.6, feeler);
  pen.line(seg([0.02, 0.28], [0.05, 0.42], [0.11, 0.53]), 1.6, feeler);
  pen.line(seg([0.02, 0.54], [0.024, 0.57]), 3.4, feeler);
  pen.line(seg([0.105, 0.52], [0.115, 0.54]), 3.4, feeler);
  for (const y of [0.12, 0.02]) pen.line(seg([-0.04, y], [-0.13, y - 0.01], [-0.17, y - 0.1]), 1.6, '#c8b090');
}

/** Caterpillars without bristles, and which of those are green rather than brown. */
const SMOOTH_CATERPILLAR = /Sulphur|Skipper|Duskywing|Blue|Emperor|Pearly|Satyr|Nymph|Lace/;
const GREEN_CATERPILLAR = /Sulphur|Skipper|Blue|Duskywing/;

// ---- the hiding places ----

/** Every hiding place by its name in winter.ts. drawHide picks the right one for a species. */
export const HIDES: Record<HideKind, (pen: HidePen, sp: Species) => void> = {
  /** A silk cocoon bound along a twig: cecropia. */
  cocoon(pen) {
    twig(pen, [[-0.51, -0.22], [-0.25, -0.08], [0.05, 0.02], [0.28, 0.15], [0.47, 0.31]], 0.05, '#7a5540');
    bud(pen, -0.42, -0.12, 1.2);
    bud(pen, 0.43, 0.27, 1.25);
    bud(pen, 0.465, 0.305, 0.75, 0.075);
    pen.at(0, -0.035, 0.78, 0.42, () => {
      const pale = '#f0dcb4';
      const cocoon = smooth([
        [-0.52, 0.05], [-0.4, 0.13], [-0.12, 0.235], [0.14, 0.22], [0.36, 0.12], [0.54, 0.04], [0.36, -0.06], [0.12, -0.2],
        [-0.14, -0.225], [-0.36, -0.11],
      ]);
      pen.solid(cocoon, '#a9794c', 1.6);
      pen.clip(cocoon, () => {
        pen.wash(smooth([[-0.6, -0.04], [0, -0.08], [0.6, 0], [0.6, -0.3], [-0.6, -0.3]]), '#6a4427', 0.7);
        for (let k = 0; k < 17; k++) {
          const y = -0.2 + k * 0.026;
          const fiber = seg(
            [-0.55, 0.03 + y * 0.12], [-0.15 + pen.jitter(0.05), y * 1.04], [0.16 + pen.jitter(0.05), y], [0.55, 0.03 + y * 0.1],
          );
          pen.line(fiber, 0.75, k % 3 ? '#5a3820' : '#e8cfa0', 0.75);
        }
        for (let k = 0; k < 9; k++) {
          const x = -0.36 + k * 0.08;
          pen.line(seg([x, 0.24], [x + 0.05 + pen.jitter(0.05), 0.02], [x + pen.jitter(0.05), -0.24]), 0.5, pale, 0.55);
        }
      });
      // The silk that binds both ends to the twig.
      for (const x of [-0.47, -0.43, -0.39, 0.37, 0.41, 0.45, 0.49]) {
        pen.line(seg([x, 0.085], [x + 0.02, 0.03], [x + 0.005, -0.035]), 1.2, pale, 0.95);
      }
      pen.light(smooth([[-0.3, 0.1], [-0.05, 0.175], [0.2, 0.15], [-0.05, 0.145]]), 0.5);
    });
    snow(pen, [[-0.5, -0.195], [-0.42, -0.15], [-0.34, -0.1]], 0.035);
    snow(pen, [[-0.2, 0.055], [-0.1, 0.11], [0.02, 0.15], [0.13, 0.165]], 0.06);
  },

  /** An oval cocoon wrapped in the leaf it fell with: luna, polyphemus. */
  leafcocoon(pen) {
    const vein = '#4a2d1c';
    litter(pen, () => pen.at(0, -0.09, 0.72, 0.22, () => {
      const cocoon = smooth([
        [-0.44, 0], [-0.34, 0.19], [-0.04, 0.27], [0.28, 0.22], [0.45, 0.03], [0.36, -0.17], [0.06, -0.26], [-0.28, -0.2],
      ]);
      pen.shade(0, -0.12, 0.62, 0.6);
      pen.solid(cocoon, '#d9c39a', 1.6);
      pen.clip(cocoon, () => {
        for (let k = 0; k < 16; k++) {
          const fiber = seg([-0.5, pen.jitter(0.2)], [pen.jitter(0.2), pen.jitter(0.27)], [0.5, pen.jitter(0.2)]);
          pen.line(fiber, 0.6, k % 2 ? '#8a6a40' : '#fff4d8', 0.6);
        }
      });
      const leaf = smooth([
        [-0.52, 0.02], [-0.38, 0.24], [-0.04, 0.32], [0.24, 0.28], [0.12, 0.12], [-0.06, 0.03], [-0.12, -0.12], [-0.02, -0.28],
        [-0.3, -0.25], [-0.46, -0.14],
      ]);
      pen.solid(leaf, '#a9693a', 1.5);
      pen.clip(leaf, () => {
        pen.wash(smooth([[-0.6, 0], [0, 0], [0.1, -0.4], [-0.6, -0.4]]), '#6b3d22', 0.6);
        pen.line(seg([-0.52, 0.02], [-0.3, 0.04], [-0.05, 0.02]), 1.7, vein);
        for (let k = 0; k < 6; k++) {
          const root: Point = [-0.42 + k * 0.07, 0.03];
          pen.line(seg(root, [-0.33 + k * 0.08, 0.16], [-0.22 + k * 0.1, 0.33]), 0.8, vein, 0.85);
          pen.line(seg(root, [-0.36 + k * 0.06, -0.12], [-0.28 + k * 0.06, -0.28]), 0.8, vein, 0.85);
        }
      });
      // The leaf's other edge, come round the far end, and its stalk.
      pen.solid(smooth([[0.3, 0.23], [0.52, 0.1], [0.5, -0.06], [0.36, -0.2], [0.4, -0.02]]), '#8f5630', 1.3);
      pen.line(seg([-0.52, 0.02], [-0.62, 0.08], [-0.68, 0.06]), 2.4, '#5a3a24');
      pen.light(ell(0.2, 0.12, 0.1, 0.03, -0.4), 0.6);
    }), false);
    deadLeaf(pen, 0.46, -0.32, 0.4, 2.82, 'oak', '#b5713d');
    deadLeaf(pen, -0.45, -0.3, 0.32, -0.05, 'beech', '#c9995a');
  },

  /** A pupa in a loose wrap of its own hairs, under the leaves: tussock and tiger moths. */
  feltcocoon(pen) {
    litter(pen, () => pen.at(0, -0.08, 0.74, -0.18, () => {
      pen.shade(0, -0.12, 0.62, 0.6);
      pen.solid(
        smooth([[-0.42, 0], [-0.3, 0.17], [0, 0.24], [0.3, 0.18], [0.43, 0.01], [0.3, -0.17], [0, -0.22], [-0.3, -0.17]]),
        '#b4a48c', 0.8,
      );
      // A thin place that shows the pupa.
      const thin = smooth([
        [-0.2, 0.03], [-0.08, 0.12], [0.12, 0.125], [0.27, 0.05], [0.24, -0.08], [0.05, -0.13], [-0.14, -0.09],
      ]);
      pen.clip(thin, () => {
        pen.wash(thin, '#5a3c2c');
        pupa(pen, 0.02, 0, 0.56, 0.08, '#8a4a28');
      });
      pen.line(thin, 0.7, INK, 0.6);
      for (let k = 0; k < 6; k++) pen.hairs(-0.3 + k * 0.12, 0, 0.11, 0.2, 44, k % 2 ? '#7a6a58' : '#efe4cc', 0.1);
      pen.hairs(0, 0, 0.38, 0.2, 90, '#5a4c42', 0.09);
    }), false);
    deadLeaf(pen, 0.47, -0.32, 0.38, 2.8, 'oak', '#b5713d');
    deadLeaf(pen, -0.46, 0.04, 0.28, -0.5, 'beech', '#c9995a');
  },

  /** A chrysalis in a silk sling: swallowtails, whites. */
  girdle(pen) {
    const straw = '#b08d55';
    const dry = '#8a6a3c';
    const stem: Point[] = [[0.1, -0.51], [0.09, -0.2], [0.1, 0.13], [0.07, 0.37]];
    // Last summer's umbel.
    for (const [a, b] of [[-0.2, 0.43], [-0.09, 0.465], [0.04, 0.475], [0.17, 0.46], [0.28, 0.42]] as const) {
      pen.line(seg([0.07, 0.35], [0.07 + (a - 0.07) * 0.55, 0.4], [a, b - 0.02]), 1.3, dry);
      for (let k = 0; k < 4; k++) pen.line(seg([a, b - 0.02], [a + (k - 1.5) * 0.022, b]), 0.8, dry);
    }
    const stalk = pen.solid(limb(stem, 0.05, 0.03), straw, 1.2);
    pen.clip(stalk, () => {
      for (const dx of [-0.012, 0, 0.012]) pen.line(seg(...moved(stem, dx)), 0.6, '#4a3620', 0.7);
    });
    pen.solid(limb([[0.1, -0.1], [0.22, 0.06], [0.36, 0.12]], 0.026, 0.012), straw);
    for (const a of [-0.4, 0, 0.4]) pen.line(seg([0.36, 0.12], [0.44, 0.14 + a * 0.1]), 0.9, dry);

    pen.at(-0.075, -0.09, 0.86, PI / 2 + 0.3, () => {
      const body = smooth([
        [-0.46, -0.05], [-0.4, 0.04], [-0.22, 0.12], [-0.02, 0.125], [0.1, 0.16], [0.2, 0.12], [0.36, 0.13], [0.47, 0.12],
        [0.42, 0.03], [0.43, -0.06], [0.3, -0.12], [0.1, -0.17], [-0.14, -0.15], [-0.34, -0.1],
      ]);
      pen.solid(body, '#9a7a50', 1.7);
      pen.clip(body, () => {
        pen.wash(smooth([[-0.5, 0], [0, -0.03], [0.5, 0], [0.5, -0.3], [-0.5, -0.3]]), '#5c4228', 0.6);
        for (let k = 0; k < 6; k++) {
          const x = -0.38 + k * 0.07;
          pen.line(seg([x, 0.16], [x + 0.02, 0], [x, -0.17]));
          pen.wash(ell(x + 0.03, 0.07, 0.013, 0.011), '#2f2018');
        }
        const wing = smooth([[0.32, 0], [0.12, 0.04], [-0.06, -0.03], [-0.1, -0.13], [0.08, -0.2], [0.32, -0.14]]);
        pen.wash(wing, '#b8955f', 0.7);
        pen.line(wing, 1.1);
        for (let k = 0; k < 4; k++) {
          pen.line(seg([0.27, -0.03 - k * 0.025], [0.1, -0.02 - k * 0.035], [-0.05, -0.08 - k * 0.02]), 0.6);
        }
        pen.line(seg([0.4, 0.02], [0.2, 0.07], [0.02, 0.08]), 0.9);
      });
      pen.light(ell(0.02, 0.1, 0.14, 0.014, 0.04), 0.55);
    });
    // The sling, and the pad that holds the tail.
    for (const d of [0, 0.006]) {
      pen.line(seg([0.09, 0.15 + d], [-0.05, 0.135 + d], [-0.235, 0.055 + d], [-0.27, 0.025]), 1.5, SILK);
    }
    pen.line(seg([0.09, 0.142], [-0.05, 0.127], [-0.24, 0.045]), 0.7);
    pen.solid(ell(0.085, -0.46, 0.045, 0.03), '#efe6d2', 0.9);
    pen.hairs(0.085, -0.46, 0.04, 0.025, 14, '#cbbd9e', 0.03);
    snow(pen, [[-0.23, 0.43], [-0.1, 0.465], [0.04, 0.475], [0.18, 0.465], [0.31, 0.42]], 0.05);
    snow(pen, [[0.2, 0.06], [0.28, 0.1], [0.36, 0.125]], 0.025);
  },

  /** A bare pupa in a room underground: imperial and rosy maple moths. */
  pupa(pen) {
    soil(pen);
    hollow(pen, 0, -0.13, 0.33, 0.175, 0.1);
    pen.shade(0, -0.23, 0.28, 0.5);
    pupa(pen, 0, -0.14, 0.54, 0.12);
  },

  /** A small round chrysalis under fallen leaves: azures, elfins, small moths. */
  litter(pen) {
    litter(pen, () => {
      pen.shade(0.02, -0.13, 0.34, 0.6);
      for (let k = 0; k < 7; k++) {
        const thread = seg(
          [-0.2 + pen.jitter(0.04), -0.14 + pen.jitter(0.1)],
          [0, -0.09 + pen.jitter(0.05)],
          [0.22 + pen.jitter(0.04), -0.05 + pen.jitter(0.1)],
        );
        pen.line(thread, 0.6, '#efe4cc', 0.8);
      }
      pen.at(0, -0.09, 0.5, 0.25, () => {
        const body = smooth([
          [-0.42, -0.02], [-0.32, 0.15], [-0.1, 0.23], [0.12, 0.17], [0.3, 0.19], [0.45, 0.06], [0.42, -0.1], [0.2, -0.17],
          [-0.14, -0.18], [-0.35, -0.13],
        ]);
        pen.solid(body, '#8d5a35', 1.7);
        pen.clip(body, () => {
          for (let k = 0; k < 5; k++) pen.line(seg([-0.33 + k * 0.075, 0.24], [-0.28 + k * 0.075, 0], [-0.32 + k * 0.075, -0.2]));
          for (let k = 0; k < 26; k++) pen.wash(ell(-0.4 + pen.random() * 0.8, pen.jitter(0.18), 0.014, 0.011), '#3a2016', 0.9);
          const wing = smooth([[0.33, 0.02], [0.1, 0.05], [-0.05, -0.06], [0, -0.25], [0.4, -0.2]]);
          pen.wash(wing, '#b07c4c', 0.6);
          pen.line(wing, 1.1);
        });
        pen.light(ell(-0.08, 0.16, 0.12, 0.025, 0.1), 0.5);
      });
    });
  },

  /** A pupa in a chamber chewed in soft wood: foresters. */
  woodpupa(pen) {
    const chamber: Point[] = [
      [-0.32, 0.02], [-0.24, 0.12], [0, 0.145], [0.26, 0.13], [0.36, 0.1], [0.55, 0.13], [0.55, 0.06], [0.37, 0.02], [0.3, -0.1],
      [0.04, -0.15], [-0.22, -0.11],
    ];
    splitLog(pen, chamber, () => {
      pen.shade(-0.02, -0.1, 0.28, 0.5);
      pupa(pen, 0, -0.01, 0.5, -0.06, '#8a3f22');
    });
  },

  /** A varnished collar of eggs on a twig: tent moth. */
  eggband(pen) {
    twig(pen, [[-0.51, -0.29], [-0.26, -0.12], [0.04, 0.02], [0.28, 0.16], [0.46, 0.33]], 0.066, '#8a5644');
    bud(pen, -0.36, -0.14, 1.35, 0.085);
    bud(pen, 0.36, 0.25, 1.45, 0.085);
    bud(pen, 0.28, 0.12, -0.7, 0.08);
    bud(pen, 0.455, 0.325, 0.8, 0.1);
    pen.at(-0.04, -0.015, 0.62, 0.47, () => {
      const collar = smooth([
        [-0.42, 0.06], [-0.32, 0.15], [-0.1, 0.2], [0.16, 0.195], [0.36, 0.13], [0.43, 0.04], [0.36, -0.13], [0.14, -0.2],
        [-0.14, -0.2], [-0.36, -0.13],
      ]);
      pen.solid(collar, '#4a3028', 1.7);
      pen.clip(collar, () => {
        for (let row = 0; row < 9; row++) {
          for (let k = 0; k < 17; k++) {
            const egg = ell(-0.42 + k * 0.054 + (row % 2) * 0.027, -0.2 + row * 0.049, 0.024, 0.022);
            pen.wash(egg, (row + k) % 3 ? '#7a5140' : '#96684e');
            pen.line(egg, 0.55);
          }
        }
        pen.shade(0, -0.2, 0.3, 0.5);
      });
      pen.light(smooth([[-0.28, 0.1], [0, 0.15], [0.24, 0.115], [0, 0.125]]), 0.75);
      pen.line(collar, 1.3);
    });
    snow(pen, [[-0.49, -0.24], [-0.42, -0.185]], 0.03);
    snow(pen, [[-0.17, 0.035], [-0.06, 0.095], [0.06, 0.14]], 0.045);
  },

  /** Eggs on bark: a neat block for the wheel bug; for the others, flat eggs slipped into a crack. */
  eggs(pen, sp) {
    trunk(pen);
    if (sp.name === 'Wheel Bug') {
      pen.shade(0.02, -0.07, 0.3, 0.5);
      for (let row = 6; row >= 0; row--) {
        const missing = abs(3 - row);
        for (let k = 0; k < 7 - missing; k++) {
          const x = (k - (6 - missing) / 2) * 0.072;
          const y = (row - 3) * 0.062;
          const bottle = smooth([
            [x - 0.03, y - 0.05], [x - 0.034, y + 0.02], [x, y + 0.038], [x + 0.034, y + 0.02], [x + 0.03, y - 0.05],
            [x, y - 0.06],
          ]);
          pen.solid(bottle, (row + k) % 2 ? '#8a6248' : '#7a5440', 1.05);
          pen.solid(ell(x, y + 0.018, 0.025, 0.018), '#e6d3ae', 0.85);
          pen.wash(ell(x, y + 0.018, 0.01, 0.007), '#6a4a34');
        }
      }
      return;
    }
    const crack = smooth([
      [-0.03, 0.36], [0.05, 0.24], [0.1, 0.05], [0.07, -0.16], [0.03, -0.36], [-0.06, -0.24], [-0.11, -0.04], [-0.09, 0.18],
    ]);
    pen.solid(crack, '#3f3029', 1.4);
    pen.clip(crack, () => pen.shade(-0.03, 0.1, 0.3, 0.5));
    for (let k = 0; k < 9; k++) {
      for (const s of SIDES) {
        const y = 0.23 - k * 0.057 - (s > 0 ? 0.026 : 0);
        const fit = 1 - (k - 4) ** 2 * 0.022; // smaller where the crack narrows
        pen.at(0.005 + s * 0.038 * fit - (k > 5 ? 0.008 : 0), y, 0.115 * (0.75 + fit * 0.25), 1.57 - s * 0.5, () => {
          pen.solid(
            smooth([[-0.5, 0], [-0.25, 0.23], [0.2, 0.24], [0.5, 0.02], [0.22, -0.2], [-0.24, -0.21]]),
            k % 2 ? '#a3a092' : '#b5b1a0', 1.3,
          );
          pen.light(ell(-0.04, 0.1, 0.2, 0.04), 0.7);
        });
      }
    }
  },

  /** A felted pad on a trunk: spongy moth. The pad hides the eggs; only one torn corner lets a few show. */
  eggmass(pen) {
    const { ctx } = pen;
    const pale = '#ecd3a0';
    const tan = '#9a6f38';
    trunk(pen);
    pen.shade(0.03, -0.05, 0.36, 0.55);
    const pad = smooth([
      [-0.03, 0.27], [0.09, 0.25], [0.17, 0.13], [0.185, -0.05], [0.13, -0.21], [0.02, -0.27], [-0.11, -0.23], [-0.19, -0.08],
      [-0.18, 0.1], [-0.12, 0.22],
    ]);
    const tear = smooth([[0.05, -0.25], [0.09, -0.15], [0.18, -0.13], [0.2, -0.2], [0.12, -0.28]]);
    pen.solid(pad, '#cfa467', 0.7);
    pen.clip(pad, () => {
      pen.shade(0.12, -0.2, 0.3, 0.42, '#7a4d1e');
      pen.light(ell(-0.06, 0.13, 0.08, 0.07), 0.2);
    });

    /** isPointInPath takes the point in pixels. */
    const inside = (path: Path2D, x: number, y: number) => {
      const scale = PIXELS / BOX.w;
      return ctx.isPointInPath(path, (x - BOX.x) * scale, (BOX.y + BOX.h - y) * scale);
    };
    // Matted hairs, all lying downward.
    const felt = (count: number, colour: string, length: number, strength: number) => {
      for (let k = 0; k < count; k++) {
        const x = pen.jitter(0.19);
        const y = pen.jitter(0.27);
        if (!inside(pad, x, y) || inside(tear, x, y)) continue;
        pen.line(
          seg([x, y], [x + pen.jitter(0.012), y - length * 0.5], [x + pen.jitter(0.025), y - length]), 0.55, colour, strength,
        );
      }
    };
    felt(pen.ink ? 420 : 150, tan, 0.035, 0.5);
    felt(pen.ink ? 380 : 60, pale, 0.032, 0.7);
    for (let k = 0; k < 90; k++) {
      const a = k / 90 * 6.283;
      const x = -0.005 + cos(a) * 0.185;
      const y = sin(a) * 0.262;
      if (x > 0.03 && y < -0.12) continue; // the tear
      pen.line(seg([x * 0.93, y * 0.94], [x * 1.05 + pen.jitter(0.012), y * 1.04 - 0.012]), 0.7, k % 3 ? '#b98a4c' : pale, 0.85);
    }

    pen.clip(pad, () => {
      pen.solid(tear, '#5e4230', 0.7);
      pen.clip(tear, () => {
        for (let row = 0; row < 4; row++) {
          for (let k = 0; k < 5; k++) {
            const x = 0.05 + k * 0.034 + (row % 2) * 0.017;
            const y = -0.155 - row * 0.03;
            pen.solid(ell(x, y, 0.0165, 0.0155), '#c3a08c', 0.6);
            pen.light(ell(x - 0.005, y + 0.005, 0.005, 0.004), 0.8);
          }
        }
      });
    });
    // The frayed lip of the tear.
    for (let k = 0; k < 16; k++) {
      const u = k / 15;
      const x = 0.05 + u * 0.13;
      const y = -0.225 + sin(u * 2.2) * 0.095;
      const hair = seg([x, y + 0.008], [x + 0.006 + pen.jitter(0.006), y - 0.014 - pen.random() * 0.012]);
      pen.line(hair, 0.75, k % 2 ? pale : tan, 0.95);
    }
  },

  /** Dried foam on a stem: mantises. The Carolina's case is long and flat, the Chinese one's round. */
  eggcase(pen, sp) {
    const flat = sp.name === 'Carolina Mantis';
    const woody = '#8a6a48';
    const line: Point[] = [[-0.12, -0.51], [-0.06, -0.2], [-0.02, 0.16], [0.06, 0.51]];
    const stem = pen.solid(limb(line, 0.05, 0.032), woody, 1.2);
    pen.clip(stem, () => {
      for (const dx of [-0.01, 0.008]) pen.line(seg(...moved(line, dx)), 0.6, INK, 0.5);
    });
    for (const [x, y, s] of [[-0.07, -0.33, -1], [0.03, 0.37, 1]] as const) {
      pen.solid(limb([[x, y], [x + 0.13 * s, y + 0.12], [x + 0.2 * s, y + 0.15]], 0.024, 0.012), woody);
      bud(pen, x + 0.2 * s, y + 0.15, s > 0 ? 0.5 : 2.6, 0.05);
    }

    const drawCase = () => {
      const outline = smooth(flat
        ? [[-0.46, 0], [-0.36, 0.1], [0, 0.15], [0.36, 0.11], [0.5, 0.02], [0.36, -0.1], [0, -0.15], [-0.36, -0.1]]
        : [
          [-0.36, 0.02], [-0.32, 0.2], [-0.12, 0.31], [0.14, 0.3], [0.34, 0.2], [0.42, 0.02], [0.34, -0.22], [0.12, -0.33],
          [-0.14, -0.32], [-0.32, -0.2],
        ]);
      pen.solid(outline, flat ? '#a5835c' : '#c39a62', 1.6);
      pen.clip(outline, () => {
        pen.wash(smooth([[-0.6, -0.08], [0, -0.12], [0.6, -0.06], [0.6, -0.5], [-0.6, -0.5]]), '#6f4a28', 0.6);
        for (let k = 0; k < 13; k++) {
          const x = -0.42 + k * 0.07;
          pen.line(
            seg([x - 0.03, 0.34], [x + 0.015, 0.14], [x + 0.03, 0], [x + 0.015, -0.14], [x - 0.03, -0.34]), 1, '#5a3a20', 0.85,
          );
          pen.line(seg([x + 0.02, 0.28], [x + 0.05, 0.1]), 0.7, '#f4dfb4', 0.8);
        }
        // The seam the young come out by.
        const seam = smooth([[-0.42, 0.035], [0, 0.06], [0.46, 0.04], [0.46, -0.04], [0, -0.06], [-0.42, -0.035]]);
        pen.wash(seam, flat ? '#ead9b8' : '#ddb983');
        pen.line(seam, 0.9);
        for (let k = 0; k < 15; k++) {
          const x = -0.4 + k * 0.058;
          pen.line(seg([x, 0.05], [-0.37 + k * 0.058, 0], [x, -0.05]), 0.8);
        }
      });
      pen.line(outline, 1.2);
    };
    if (flat) {
      pen.at(-0.005, -0.02, 0.76, 1.42, drawCase);
      snow(pen, [[-0.05, 0.33], [0.03, 0.37], [0.09, 0.34]], 0.055);
    } else {
      pen.at(0.02, 0, 0.66, 1.46, drawCase);
      snow(pen, [[-0.11, 0.23], [-0.02, 0.275], [0.08, 0.28], [0.17, 0.24]], 0.075);
    }
  },

  /** A pod of eggs pushed into the soil: grasshoppers. */
  soileggs(pen) {
    soil(pen);
    pen.wash(smooth([[-0.07, 0.28], [0.03, 0.28], [0.03, 0.14], [0.05, 0.04], [-0.12, 0.04], [-0.07, 0.14]]), '#3b2a22', 0.8);
    const pod = smooth([
      [-0.1, 0.13], [0.04, 0.14], [0.12, 0.02], [0.17, -0.16], [0.13, -0.33], [0.02, -0.4], [-0.1, -0.34], [-0.15, -0.14],
      [-0.15, 0.02],
    ]);
    pen.solid(pod, '#6b4a34', 1.4);
    pen.clip(pod, () => {
      pen.shade(0, -0.2, 0.3, 0.5);
      // The plug of dried froth above the eggs.
      for (let k = 0; k < 22; k++) {
        const bubble = ell(
          -0.03 + pen.jitter(0.1), 0.08 + pen.jitter(0.06), 0.018 + pen.random() * 0.012, 0.015 + pen.random() * 0.01,
        );
        pen.line(bubble, 0.7, '#e8d6b0', 0.9);
      }
    });
    for (let row = 5; row >= 0; row--) {
      for (const s of [-1, 0, 1]) {
        const x = 0.01 + s * 0.07 - (row - 2) ** 2 * 0.003 + (row === 5 && s ? -s * 0.015 : 0);
        pen.at(x, -0.01 - row * 0.062, 0.16, 1 - s * 0.3, () => {
          pen.solid(
            smooth([[-0.42, 0], [-0.2, 0.17], [0.16, 0.17], [0.44, 0.02], [0.2, -0.13], [-0.18, -0.13]]),
            s ? '#e3bd76' : '#d6a95e', 1.4,
          );
          pen.light(ell(0, 0.07, 0.18, 0.03), 0.7);
        });
      }
    }
  },

  /** Eggs in wet moss at the water's edge: autumn meadowhawk. */
  pondeggs(pen) {
    const mossShadow = '#1f2612';
    soil(pen, 0.2, '#6d5a48');
    pen.solid(
      smooth([[0.08, 0.235], [0.3, 0.225], [0.5, 0.23], [0.505, 0.1], [0.5, -0.05], [0.38, -0.05], [0.26, 0], [0.14, 0.07]]),
      '#6f9da6', 0.8,
    );
    snow(pen, [[0.24, 0.225], [0.36, 0.225], [0.5, 0.22]], 0.04);
    pen.solid(smooth([[0.12, 0.235], [0.3, 0.225], [0.5, 0.23], [0.5, 0.15], [0.3, 0.145], [0.14, 0.16]]), '#d3e4ec', 0.8);
    pen.line(seg([0.3, 0.225], [0.34, 0.19], [0.4, 0.15]), 0.8, '#4d7288');

    const moss = smooth([
      [-0.46, 0.16], [-0.38, 0.24], [-0.18, 0.28], [0.02, 0.26], [0.15, 0.17], [0.24, 0.04], [0.14, -0.11], [-0.1, -0.16],
      [-0.34, -0.08],
    ]);
    pen.solid(moss, '#66773f', 0.8);
    pen.faint = 0.4;
    const sprig = (x: number, y: number, height: number, colour: string) => {
      const lean = pen.jitter(0.03);
      pen.line(seg([x, y], [x + lean * 0.4, y + height * 0.6], [x + lean, y + height]), 1, colour);
      for (let k = 1; k < 7; k++) {
        for (const s of SIDES) {
          const root: Point = [x + lean * k / 7, y + height * k / 7];
          pen.line(seg(root, [root[0] + 0.02 * s, root[1] + 0.022]), 0.9, colour);
        }
      }
    };
    pen.clip(moss, () => {
      pen.shade(-0.08, -0.16, 0.34, 0.55, mossShadow);
      for (let k = 0; k < 60; k++) sprig(-0.12 + pen.jitter(0.36), 0.06 + pen.jitter(0.24), 0.06, k % 3 ? '#8fa458' : '#4a5c2c');
    });
    for (let k = 0; k < 26; k++) {
      sprig(-0.44 + k * 0.024, 0.15 + 0.1 * sin((k + 3) / 28 * PI), 0.07 + pen.random() * 0.05, k % 2 ? '#7d9348' : '#566a33');
    }
    pen.faint = 1;
    pen.shade(-0.07, 0.03, 0.2, 0.5, mossShadow);
    const eggs = [
      [-0.17, 0.09], [-0.1, 0.115], [-0.03, 0.1], [0.045, 0.085], [-0.2, 0.03], [-0.13, 0.05], [-0.06, 0.045], [0.01, 0.03],
      [0.07, 0.015], [-0.15, -0.02], [-0.08, -0.02], [-0.01, -0.035],
    ] as const;
    for (const [x, y] of eggs) {
      pen.solid(ell(x + pen.jitter(0.008), y + pen.jitter(0.008), 0.034, 0.026, pen.jitter(0.9)), '#ecd9a0');
      pen.light(ell(x - 0.01, y + 0.01, 0.011, 0.006), 0.9);
      pen.wash(ell(x + 0.008, y - 0.006, 0.012, 0.008), '#c29a58', 0.9);
    }
  },

  /** A small caterpillar in the litter: fritillaries, crescents, skippers, satyrs. */
  caterpillar(pen, sp) {
    const smoothSkin = SMOOTH_CATERPILLAR.test(sp.name);
    const colour = !smoothSkin ? '#4a3a34' : GREEN_CATERPILLAR.test(sp.name) ? '#8a9a52' : '#a5854f';
    litter(pen, () => {
      deadLeaf(pen, -0.36, -0.13, 0.74, 0.16, 'beech', '#d0a764');
      pen.shade(0, -0.1, 0.26, 0.45);
      const back: Point[] = [[-0.2, -0.125], [-0.11, -0.05], [0, -0.06], [0.1, -0.01], [0.21, 0.035]];
      const segments = 12;
      for (let k = 0; k < segments; k++) {
        const t = k / (segments - 1) * 4;
        const i = min(3, Math.floor(t));
        const [ax, ay] = back[i]!;
        const [bx, by] = back[i + 1]!;
        const x = ax + (bx - ax) * (t - i);
        const y = ay + (by - ay) * (t - i);
        const r = 0.046 * (0.72 + 0.4 * sin(PI * (k + 1.5) / 13));
        if (k % 2) pen.line(seg([x, y - r * 0.6], [x + 0.01, y - r * 1.45]), 1.5, '#3a2a22'); // a leg
        pen.solid(ell(x, y, r * 0.95, r), colour);
        pen.wash(ell(x, y + r * 0.4, r * 0.5, r * 0.22), smoothSkin ? '#e8dfae' : '#c9793a');
        if (smoothSkin) continue;
        for (const a of [0.5, 1.1, 1.7, 2.3]) {
          pen.line(seg([x, y + r * 0.5], [x + cos(a) * r * 1.7, y + sin(a) * r * 1.9]), 0.9, INK, 0.95);
        }
      }
      pen.solid(ell(0.252, 0.05, 0.034, 0.036), smoothSkin ? mix(colour, '#5a3a20', 0.55) : '#2a211f', 1.1);
      pen.light(ell(0.244, 0.064, 0.008, 0.007), 0.8);
    });
  },

  /** The woolly bear, or the giant leopard moth's black caterpillar, curled up tight. */
  woollybear(pen, sp) {
    const leopard = sp.name === 'Giant Leopard Moth';
    const radius = 0.148;
    const angle = (k: number) => 2.5 - k * 0.385;
    const colour = (k: number) => (leopard || k < 4 || k > 10 ? '#29242a' : '#b8602a');
    litter(pen, () => {
      pen.shade(0, -0.1, 0.36, 0.6);
      const rings = Array.from({ length: 15 }, (_, k) => {
        const c = cos(angle(k));
        const s = sin(angle(k));
        return { c, s, x: c * radius, y: -0.07 + s * radius * 0.9, colour: colour(k) };
      });
      rings.forEach((ring, k) => {
        const { c, s, x, y } = ring;
        pen.solid(ell(x, y, 0.072, 0.06, angle(k)), ring.colour, 0.8);
        // Red between the leopard's rings, seen only when it curls.
        if (leopard && k % 2) pen.line(seg([x + c * -0.06, y + s * -0.055], [x + c * 0.066, y + s * 0.06]), 3.2, '#c43a28');
      });
      for (const ring of rings) {
        const { c, s, x, y } = ring;
        pen.hairs(x, y, 0.05, 0.045, 26, ring.colour, 0.055);
        const tips = mix(ring.colour, '#f0b070', leopard ? 0.1 : 0.35);
        pen.hairs(x + c * 0.04, y + s * 0.035, 0.035, 0.03, leopard ? 14 : 20, tips, 0.05);
      }
      const headX = cos(angle(14.6)) * radius * 0.92;
      const headY = -0.07 + sin(angle(14.6)) * radius * 0.82;
      pen.solid(ell(headX, headY, 0.04, 0.036), '#1f1a1c', 1.1);
      pen.light(ell(headX - 0.01, headY + 0.012, 0.01, 0.008), 0.8);
    });
  },

  /** A leaf rolled into a tube and tied to the twig: viceroy, red-spotted purple. */
  rolledleaf(pen) {
    const budColour = '#b5803c';
    const vein = '#4a2d1c';
    twig(pen, [[-0.51, 0.15], [-0.25, 0.22], [0.05, 0.25], [0.28, 0.32], [0.46, 0.41]], 0.046, '#8a6a45');
    bud(pen, -0.36, 0.21, 1.3, 0.08, budColour);
    bud(pen, 0.34, 0.355, 1.3, 0.08, budColour);
    bud(pen, 0.455, 0.405, 0.55, 0.09, budColour);
    pen.at(0, 0.235, 0.7, -1.72, () => {
      const roll = smooth([
        [0.02, -0.02], [0.18, 0.02], [0.3, 0.15], [0.52, 0.19], [0.78, 0.14], [0.94, 0.03], [0.9, -0.08], [0.7, -0.17],
        [0.44, -0.18], [0.24, -0.1],
      ]);
      pen.solid(roll, '#a8773f', 1.6);
      pen.clip(roll, () => {
        pen.wash(smooth([[0, -0.02], [0.5, -0.06], [1, -0.04], [1, -0.3], [0, -0.3]]), '#5f3d22', 0.75);
        for (let k = 0; k < 8; k++) {
          pen.line(seg([0.2 + k * 0.09, 0.2], [0.25 + k * 0.09, 0.06], [0.22 + k * 0.09, -0.04]), 0.8, vein, 0.85);
        }
      });
      // The edge folded over.
      const fold = smooth([
        [0.22, 0.06], [0.36, 0.02], [0.6, -0.02], [0.9, 0], [0.93, 0.03], [0.78, 0.14], [0.52, 0.19], [0.32, 0.15],
      ]);
      pen.solid(fold, '#c4924e', 1.4);
      pen.clip(fold, () => {
        pen.line(seg([0.24, 0.08], [0.55, 0.09], [0.92, 0.03]), 1.3, vein);
        for (let k = 0; k < 7; k++) pen.line(seg([0.32 + k * 0.08, 0.085], [0.36 + k * 0.08, 0.02]), 0.7, vein, 0.85);
      });
      // The caterpillar looks out of the open end.
      pen.solid(ell(0.885, -0.02, 0.062, 0.088, 0.12), '#3f2a1e', 1.3);
      pen.solid(ell(0.885, -0.02, 0.044, 0.056), '#b58a5a');
      for (const s of SIDES) {
        pen.line(seg([0.89, -0.02 + 0.03 * s], [0.94, -0.02 + 0.062 * s]), 2, '#5a3a24');
        pen.wash(ell(0.9, -0.02 + 0.02 * s, 0.009, 0.009), '#1d1210', 1.2);
      }
    });
    // Silk, round twig and stalk.
    for (let k = 0; k < 6; k++) {
      const x = -0.055 + k * 0.02;
      pen.line(seg([x, 0.27 + k * 0.003], [x + 0.012, 0.225], [x - 0.004, 0.185 - (k % 2) * 0.03]), 1.3, SILK);
      pen.line(seg([x + 0.008, 0.27], [x + 0.018, 0.225], [x + 0.004, 0.18]), 0.5, '#6a5a48', 0.7);
    }
    snow(pen, [[-0.49, 0.175], [-0.38, 0.205], [-0.22, 0.24]], 0.045);
    snow(pen, [[0.08, 0.275], [0.18, 0.305], [0.29, 0.34]], 0.045);
  },

  /** An adult butterfly, wings shut, behind loose bark. */
  bark(pen, sp) {
    trunk(pen, () => pen.at(-0.085, 0.07, 0.56, -0.1, () => shutButterfly(pen, sp.name === 'Mourning Cloak'), 0.9));
  },

  /** A queen wasp, bug or beetle, tucked behind bark. */
  crevice(pen, sp) {
    trunk(pen, () => {
      pen.shade(0.06, -0.06, 0.34, 0.5);
      if (sp.k === 'bug' && sp.shield) return pen.at(0.05, -0.02, 0.47, 0.16, () => shieldBug(pen));
      const slender = sp.k === 'bug' || (sp.k === 'beetle' && sp.b === 'long');
      adult(pen, sp, 0.06, -0.02, slender ? 0.4 : 0.39, 0.22);
    });
  },

  /** Someone asleep in a small round room underground: bumble bee queens, tiger beetles. */
  burrow(pen, sp) {
    const queen = sp.k === 'bee';
    soil(pen);
    // The way in, filled behind her.
    const tunnel = pen.solid(limb([[0.33, 0.28], [0.31, 0.12], [0.24, -0.02], [0.12, -0.08]], 0.075, 0.1), DUG);
    pen.clip(tunnel, () => {
      for (let k = 0; k < 20; k++) {
        pen.wash(ell(0.3 + pen.jitter(0.06), 0.12 + pen.jitter(0.12), 0.018, 0.012, pen.jitter(1)), '#93704f', 0.9);
      }
    });
    hollow(pen, -0.04, -0.15, 0.25, 0.225);
    pen.shade(-0.04, -0.28, 0.2, 0.5);
    adult(pen, sp, -0.04, -0.155, queen ? 0.335 : 0.33, queen ? 1.25 : 0.9, 0.7);
  },

  /** Adults heaped together. */
  cluster(pen, sp) {
    const heap = [
      [-0.25, 0.02], [0.24, 0.05], [-0.1, 0.1], [0.1, 0.12], [-0.27, -0.15], [0.27, -0.13], [-0.13, -0.03], [0.03, 0],
      [0.16, -0.04], [-0.16, -0.2], [0, -0.15], [0.14, -0.21], [-0.02, -0.28],
    ] as const;
    const size = sp.k === 'beetle' && sp.b === 'dome' ? 0.155 : 0.2;
    litter(pen, () => {
      pen.shade(0, -0.08, 0.42, 0.5);
      for (const [x, y] of heap) adult(pen, sp, x, y, size * (0.93 + pen.random() * 0.14), pen.random() * 6.28, 0.5);
    }, false);
    deadLeaf(pen, -0.46, -0.3, 0.3, 0, 'beech', '#c9995a');
    deadLeaf(pen, 0.46, -0.33, 0.34, 2.9, 'oak', '#b5713d');
  },

  /** The honey bees' winter ball, on the comb. */
  hive(pen, sp) {
    const comb = smooth([
      [-0.46, 0.5], [0, 0.53], [0.46, 0.5], [0.48, 0.1], [0.4, -0.28], [0.2, -0.47], [-0.06, -0.52], [-0.3, -0.44],
      [-0.46, -0.18], [-0.5, 0.15],
    ]);
    pen.faint = 0.5;
    pen.solid(comb, '#d9a647', 1.4);
    pen.clip(comb, () => {
      for (let row = 0; row < 19; row++) {
        for (let k = 0; k < 15; k++) {
          const x = -0.52 + k * 0.075 + (row % 2) * 0.0375;
          const y = 0.52 - row * 0.065;
          const cell = hexagon(x, y, 0.039);
          const capped = y > 0.2; // honey, sealed with wax
          pen.wash(cell, capped ? '#f0d08a' : '#8a5a24', capped ? 0.7 : 0.55);
          pen.line(cell, 0.8, '#5f3c18', 0.9);
        }
      }
      pen.shade(0, -0.04, 0.46, 0.7);
    });
    pen.line(comb, 1.1);
    pen.faint = 1;
    // Heads in; the queen, longer, in the middle.
    for (const [bees, r] of [[14, 0.27], [10, 0.175], [5, 0.085]] as const) {
      for (let k = 0; k < bees; k++) {
        const a = k / bees * 6.283 + r * 9 + pen.jitter(0.08);
        adult(pen, sp, cos(a) * r, -0.03 + sin(a) * r, 0.15, a + PI / 2 + pen.jitter(0.3), 0.42);
      }
    }
    if (sp.k !== 'bee') return;
    adult(pen, { ...sp, bands: ['#a8642a', '#8f5222', '#a8642a', '#8f5222', '#6a3a1a'] }, 0, -0.03, 0.2, 0.5, 0.5);
  },

  /** Dragonfly young under the ice. */
  nymph(pen) {
    pond(pen, () => {
      pen.shade(0, -0.17, 0.34, 0.5, '#1d2a2a');
      pen.at(0, -0.12, 0.47, -0.5, () => nymph(pen, false), 0.72);
    });
  },

  /** Damselfly young under the ice. */
  damsel(pen) {
    pond(pen, () => {
      pen.shade(0, -0.12, 0.32, 0.4, '#1d2a2a');
      pen.at(0.06, -0.05, 0.4, -0.75, () => nymph(pen, true), 0.72);
    });
  },

  /** A pale grub in its tunnel in dead wood. */
  wood(pen) {
    const tunnel: Point[] = [
      [-0.55, -0.08], [-0.36, -0.07], [-0.25, 0.06], [0, 0.1], [0.24, 0.08], [0.38, 0], [0.36, -0.1], [0.2, -0.15],
      [-0.02, -0.12], [-0.24, -0.16], [-0.38, -0.15], [-0.55, -0.16],
    ];
    const grub: Point[] = [[-0.22, -0.045], [-0.1, 0], [0.04, 0.005], [0.17, -0.02], [0.265, -0.03]];
    splitLog(pen, tunnel, () => larva(pen, grub, 0.082, '#f0dfba', '#7a3a1c', 0));
  },

  /** Adults at home in their tunnels: carpenter bees, ants, passalus beetles. */
  gallery(pen, sp) {
    const tunnel: Point[] = [
      [-0.55, 0.12], [-0.3, 0.145], [0, 0.15], [0.3, 0.145], [0.45, 0.1], [0.5, 0], [0.44, -0.11], [0.28, -0.15], [0, -0.155],
      [-0.3, -0.15], [-0.55, -0.13],
    ];
    splitLog(pen, tunnel, () => {
      pen.shade(0, 0, 0.5, 0.4);
      if (sp.k === 'ant') {
        for (let k = 0; k < 9; k++) {
          const queen = k === 4;
          const turn = 1.57 + pen.jitter(0.7) + (k % 3 === 0 ? 3.1 : 0);
          adult(pen, sp, -0.4 + k * 0.1, k % 2 ? 0.055 : -0.065, queen ? 0.175 : 0.125, turn, 0.5);
        }
        return;
      }
      // Room for two large beetles, or for three bees.
      const pair = [[-0.24, 0, -1.5], [0.2, -0.01, 1.65]] as const;
      const row = [[-0.33, 0, -1.57], [-0.02, -0.005, -1.5], [0.29, 0.01, -1.62]] as const;
      const beetles = sp.k === 'beetle';
      for (const [x, y, turn] of beetles ? pair : row) adult(pen, sp, x, y, beetles ? 0.25 : 0.225, turn, 0.55);
    });
  },

  /** The winter ant's nest: a shaft with rooms, and someone always up. */
  antnest(pen, sp) {
    const worker = { ...sp, f: '#cf8a4e' as const }; // lighter than in the open, to show against the soil
    soil(pen);
    pen.solid(limb([[0.02, 0.34], [0, 0.1], [0.03, -0.1], [-0.02, -0.3]], 0.055, 0.05), DUG);
    for (const [x, y, rx, ry] of [[-0.19, 0.05, 0.17, 0.08], [0.22, -0.09, 0.19, 0.085], [-0.16, -0.28, 0.2, 0.09]] as const) {
      hollow(pen, x, y, rx, ry, 0, '#6b4f3d');
    }
    pen.wash(limb([[-0.05, 0.04], [0.02, 0.02]], 0.05, 0.05), DUG);
    pen.wash(limb([[0.03, -0.08], [0.09, -0.09]], 0.05, 0.05), DUG);
    const ants = [
      [-0.27, 0.05, 1.5], [-0.12, 0.045, 1.7], [0.14, -0.09, -1.5], [0.3, -0.1, -1.7], [-0.28, -0.28, 1.7], [-0.15, -0.27, -1.4],
      [-0.02, -0.28, 1.4],
    ] as const;
    for (const [x, y, turn] of ants) adult(pen, worker, x, y, 0.108, turn, 0.5);
    adult(pen, worker, 0.15, 0.345, 0.125, -1.2, 0.5);
  },

  /** A cicada nymph on a tree root. */
  root(pen) {
    const bark = '#a97f56';
    soil(pen);
    const line: Point[] = [[-0.5, 0.02], [-0.3, -0.02], [0, 0.04], [0.28, -0.04], [0.5, -0.02]];
    const root = pen.solid(limb(line, 0.1, 0.06), bark, 1.3);
    grain(pen, root, line, 0.1, 5);
    pen.solid(limb([[-0.36, -0.03], [-0.4, -0.16], [-0.36, -0.3]], 0.034, 0.01), bark);
    pen.solid(limb([[0.36, -0.05], [0.42, -0.17], [0.39, -0.31]], 0.034, 0.01), bark);
    hollow(pen, 0, -0.19, 0.3, 0.185);
    // The root again, over the top of the room.
    pen.solid(limb([[-0.31, -0.02], [-0.15, 0.02], [0, 0.04], [0.16, 0], [0.3, -0.04]], 0.09, 0.072), bark, 1.2);

    pen.at(-0.02, -0.17, 0.5, 0.5, () => {
      const colour = '#b57a45';
      const armColour = '#9a6030';
      for (const [x, y] of [[0.02, -0.42], [-0.1, -0.44]] as const) {
        pen.line(seg([x + 0.08, -0.12], [x + 0.13, -0.28], [x + 0.02, y]), 2.6, '#6f4524');
      }
      const abdomen = smooth([
        [0.08, 0.19], [-0.16, 0.22], [-0.4, 0.13], [-0.54, -0.04], [-0.42, -0.16], [-0.16, -0.2], [0.08, -0.15],
      ]);
      pen.solid(abdomen, colour, 1.7);
      pen.clip(abdomen, () => {
        for (let k = 0; k < 7; k++) {
          pen.line(seg([-0.46 + k * 0.075, 0.26], [-0.42 + k * 0.075, 0], [-0.45 + k * 0.075, -0.24]), 1.1);
        }
        pen.wash(ell(-0.2, -0.15, 0.34, 0.07), '#6f4524', 0.6);
      });
      pen.solid(
        smooth([[0.02, 0.2], [0.16, 0.24], [0.3, 0.17], [0.32, -0.04], [0.24, -0.16], [0.04, -0.16]]),
        mix(colour, '#7a4a24', 0.2), 1.6,
      );
      // A wing bud, then the head.
      pen.solid(smooth([[0.12, 0.16], [0, 0.15], [-0.16, 0.02], [-0.14, -0.08], [0.04, -0.04], [0.13, 0.04]]), '#8f5a30', 1.3);
      pen.solid(smooth([[0.28, 0.16], [0.4, 0.15], [0.47, 0.03], [0.42, -0.09], [0.3, -0.1]]), colour, 1.6);
      pen.solid(ell(0.41, 0.08, 0.042, 0.046), '#2a1a16');
      pen.light(ell(0.4, 0.1, 0.013, 0.013), 0.85);
      pen.line(seg([0.46, 0.06], [0.56, 0.12]), 1.1);
      // The digging arm.
      pen.solid(smooth([[0.26, -0.06], [0.36, -0.2], [0.5, -0.18], [0.54, -0.08], [0.44, -0.08], [0.36, -0.08]]), armColour, 1.5);
      pen.solid(smooth([[0.5, -0.18], [0.6, -0.02], [0.62, 0.16], [0.54, 0.06], [0.46, -0.08]]), armColour, 1.5);
      for (const y of [-0.02, 0.05]) pen.line(seg([0.5, y], [0.45, y + 0.045]), 1.8, '#5a3418');
      pen.light(ell(-0.14, 0.15, 0.16, 0.02, 0.15), 0.5);
    }, 0.85);
  },

  /** A grub at the milkweed roots. */
  rootgrub(pen) {
    const colour = '#c9ab7c';
    soil(pen);
    const line: Point[] = [[0.04, 0.36], [0.02, 0.16], [-0.04, -0.06], [0.02, -0.3], [-0.03, -0.5]];
    const root = pen.solid(limb(line, 0.1, 0.045), colour, 1.3);
    pen.clip(root, () => {
      for (const dx of [-0.02, 0, 0.02]) pen.line(seg(...moved(line, dx)), 0.6, '#5a4228', 0.6);
    });
    pen.solid(limb([[0, 0.08], [0.18, 0.03], [0.36, 0.05]], 0.04, 0.012), colour);
    pen.solid(limb([[-0.02, -0.02], [-0.2, -0.06], [-0.36, -0.02]], 0.04, 0.012), colour);
    pen.solid(limb([[0, -0.2], [-0.16, -0.3], [-0.28, -0.32]], 0.04, 0.012), colour);
    hollow(pen, 0.17, -0.17, 0.17, 0.15);
    larva(pen, [[0.09, -0.1], [0.075, -0.2], [0.16, -0.255], [0.25, -0.2], [0.245, -0.1]], 0.043, '#f0dfba', '#8a4a26', 0);
  },

  /** A white C-shaped grub under the lawn: Japanese and June beetles. */
  grub(pen) {
    const curl: Point[] = [
      [0.1, -0.27], [-0.02, -0.29], [-0.13, -0.22], [-0.15, -0.1], [-0.06, -0.005], [0.06, 0], [0.135, -0.06],
    ];
    soil(pen);
    hollow(pen, 0, -0.14, 0.27, 0.225);
    pen.shade(0, -0.26, 0.24, 0.5);
    larva(pen, curl, 0.072, '#f0e4c8', '#b06a30', 3);
  },

  /** A dark velvety larva in the soil: soldier beetles. */
  softgrub(pen) {
    soil(pen);
    hollow(pen, 0, -0.15, 0.36, 0.15, 0.06);
    for (let k = 0; k < 12; k++) {
      const x = -0.26 + k * 0.044;
      const y = -0.165 + sin(k * 0.55) * 0.028;
      const r = 0.05 * (0.75 + 0.35 * sin(PI * (k + 1.4) / 13));
      if (k > 7 && k < 11) {
        for (const s of SIDES) pen.line(seg([x, y], [x + 0.035, y + s * 0.075], [x + 0.06, y + s * 0.095]), 1.5, '#c99a62');
      }
      pen.solid(ell(x, y, r * 0.82, r), '#6a4a48');
      pen.hairs(x, y, r * 0.7, r * 0.8, 14, '#a9807a', 0.018);
      pen.wash(ell(x, y + r * 0.45, 0.01, 0.008), '#2a1a1c');
    }
    pen.solid(ell(0.262, -0.17, 0.034, 0.038), '#2f2422', 1.1);
    for (const s of SIDES) pen.line(seg([0.29, -0.17 + s * 0.012], [0.325, -0.17 + s * 0.02]), 1.2);
  },

  /** A firefly larva, lit at the tail. */
  glow(pen) {
    soil(pen);
    hollow(pen, 0, -0.15, 0.37, 0.17, 0.06, '#3f3029');
    if (pen.ink) pen.shade(-0.24, -0.15, 0.26, 0.75, '#c8dc50');
    for (let k = 0; k < 11; k++) {
      const t = k / 10;
      const x = -0.25 + t * 0.47;
      const y = -0.17 + sin(t * 5) * 0.025;
      const half = 0.07 * (0.62 + 0.5 * sin(PI * (t * 0.85 + 0.1)));
      const lit = k < 2;
      if (k > 6 && k < 10) {
        for (const s of SIDES) pen.line(seg([x, y], [x + 0.02, y + s * 0.085], [x + 0.055, y + s * 0.105]), 1.5, '#b98d64');
      }
      const plate = smooth([
        [x - 0.028, y - half * 0.85], [x - 0.034, y], [x - 0.028, y + half * 0.85], [x + 0.024, y + half], [x + 0.03, y],
        [x + 0.024, y - half],
      ]);
      pen.solid(plate, lit ? '#dbe66a' : '#5a4038', 1.1);
      if (lit) continue;
      pen.line(seg([x - 0.03, y], [x + 0.03, y]), 0.8, '#d59a86', 0.9);
      for (const s of SIDES) pen.wash(ell(x, y + s * half * 0.78, 0.02, 0.01), '#d08a78', 0.9);
    }
    pen.solid(ell(0.262, -0.185, 0.036, 0.03), '#3a2a26', 1.1);
    for (const s of SIDES) pen.line(seg([0.29, -0.185 + s * 0.012], [0.33, -0.185 + s * 0.034]), 1.1, '#e0c09a');
    pen.light(ell(-0.265, -0.17, 0.02, 0.03), 0.7);
  },

  /** A brood cell underground: solitary bees and digging wasps. */
  cell(pen, sp) {
    soil(pen);
    pen.solid(limb([[-0.27, 0.29], [-0.3, 0.12], [-0.27, -0.04], [-0.2, -0.1]], 0.055, 0.055), DUG);
    hollow(pen, 0.03, -0.16, 0.3, 0.19, -0.12);
    const lining = smooth([
      [-0.21, -0.13], [-0.12, -0.03], [0.06, 0], [0.24, -0.08], [0.28, -0.19], [0.2, -0.29], [0.02, -0.32], [-0.15, -0.25],
    ]);
    if (sp.name === 'Cellophane Bee') {
      // A grown bee, in a wrapper as clear as cellophane.
      pen.solid(lining, '#d9d3b4', 1.4);
      adult(pen, sp, 0.035, -0.165, 0.27, 1.35, 0.55);
      pen.light(lining, 0.22);
      pen.light(smooth([[-0.13, -0.06], [0.05, -0.025], [0.2, -0.085], [0.05, -0.045]]), 0.8);
      pen.line(lining);
      return;
    }
    pen.solid(lining, '#b57c48', 1.4);
    pen.clip(lining, () => {
      for (let k = 0; k < 12; k++) {
        const fiber = seg([-0.22, -0.16 + pen.jitter(0.09)], [0.03, -0.16 + pen.jitter(0.15)], [0.28, -0.17 + pen.jitter(0.09)]);
        pen.line(fiber, 0.6, k % 2 ? '#6a4020' : '#edc68c', 0.7);
      }
    });
    // The cocoon cut open.
    const cut = smooth([
      [-0.14, -0.13], [-0.04, -0.065], [0.12, -0.06], [0.21, -0.14], [0.15, -0.24], [0, -0.265], [-0.11, -0.21],
    ]);
    const grub: Point[] = [[-0.09, -0.18], [-0.02, -0.145], [0.06, -0.155], [0.13, -0.15], [0.165, -0.17]];
    pen.solid(cut, '#54392a', 1.1);
    pen.clip(cut, () => larva(pen, grub, 0.055, '#f2e6c8', '#d9bd8a', 0));
    pen.line(cut);
  },

  /** One adult under the leaves. */
  leafbed(pen, sp) {
    litter(pen, () => {
      pen.shade(0, -0.1, 0.36, 0.5);
      adult(pen, sp, -0.01, -0.1, sp.k === 'bug' && sp.thin ? 0.36 : 0.32, -0.6, 0.66);
    });
  },

  /** A caterpillar flat along a twig, passing for bark: pale beauty. */
  twigcaterpillar(pen) {
    twig(pen, [[-0.51, -0.28], [-0.26, -0.14], [0.04, -0.02], [0.28, 0.11], [0.46, 0.27]], 0.1, '#6d5a4c');
    bud(pen, 0.36, 0.23, 1.45, 0.08);
    bud(pen, 0.45, 0.26, 0.75, 0.1);
    bud(pen, -0.4, -0.25, -0.8, 0.08);
    // A fringe that hides its shadow, and its legs.
    for (let k = 0; k < 9; k++) {
      const hair = seg([-0.32 + k * 0.07, -0.13 + k * 0.033], [-0.325 + k * 0.07 + pen.jitter(0.015), -0.155 + k * 0.032]);
      pen.line(hair, 0.9, '#d8ccba');
    }
    for (const [x, y] of [[-0.31, -0.11], [-0.25, -0.08], [0.17, 0.1], [0.2, 0.115], [0.23, 0.13]] as const) {
      pen.solid(ell(x + 0.012, y - 0.028, 0.012, 0.024, 0.4), '#8d7c6c', 0.9);
    }
    const body = pen.solid(
      limb([[-0.34, -0.105], [-0.2, -0.035], [-0.04, 0.035], [0.12, 0.1], [0.26, 0.18]], 0.066, 0.078), '#b3a28e', 1.5,
    );
    pen.clip(body, () => {
      for (let k = 0; k < 12; k++) {
        const x = -0.32 + k * 0.05;
        const y = -0.095 + k * 0.0235;
        pen.line(seg([x - 0.022, y + 0.05], [x + 0.004, y], [x + 0.02, y - 0.05]), 0.8, '#4a3c34', 0.75);
        pen.wash(ell(x + 0.02, y + 0.016, 0.017, 0.01, 0.45), k % 3 ? '#86735f' : '#5c4a3e', 0.9);
        pen.wash(ell(x + 0.028, y - 0.016, 0.01, 0.006, 0.45), '#e2d6c0');
      }
      pen.shade(0, -0.02, 0.3, 0.15);
    });
    pen.solid(ell(0.268, 0.186, 0.04, 0.043), '#9a8672', 1.3);
    pen.line(seg([0.25, 0.22], [0.275, 0.19], [0.27, 0.15]), 0.7);
    for (const [x, y] of [[0.285, 0.2], [0.292, 0.186]] as const) pen.wash(ell(x, y, 0.007, 0.007), '#1d1412', 1.2);
    snow(pen, [[-0.49, -0.215], [-0.42, -0.17], [-0.37, -0.14]], 0.04);
    snow(pen, [[0.32, 0.19], [0.38, 0.235], [0.44, 0.29]], 0.035);
  },

  /** A young grasshopper out the winter in dead grass. */
  hopper(pen, sp) {
    deadGrass(pen, 30);
    pen.shade(0, -0.16, 0.42, 0.3);
    pen.at(0, -0.08, 0.47, 0.1, () => youngHopper(pen, sp.f, sp.k === 'hopper' ? sp.line : sp.f), 0.85);
    deadGrass(pen, 9);
    snow(pen, [[-0.5, -0.45], [-0.36, -0.42], [-0.16, -0.42], [0.04, -0.4], [0.22, -0.42], [0.38, -0.42], [0.5, -0.45]], 0.085);
  },
};

function hexagon(x: number, y: number, r: number): Path2D {
  const path = new Path2D();
  for (let k = 0; k < 6; k++) {
    const a = k * PI / 3 + PI / 6;
    path.lineTo(x + cos(a) * r, y + sin(a) * r);
  }
  path.closePath();
  return path;
}

function deadGrass(pen: Pen, blades: number): void {
  for (let k = 0; k < blades; k++) {
    const x = pen.jitter(0.42);
    const lean = pen.jitter(0.12);
    const height = 0.35 + pen.random() * 0.5;
    const bend = x + lean * 0.4;
    const middle = -0.42 + height * 0.6;
    const tip: Point = [x + lean, -0.42 + height];
    pen.wash(
      smooth([[x - 0.008, -0.38], [bend - 0.01, middle], tip, [bend + 0.01, middle], [x + 0.008, -0.38]]),
      k % 3 ? '#d3b679' : '#b8935a', 0.9,
    );
    pen.line(seg([x, -0.38], [bend, middle], tip), 0.9, '#4a3620', 0.8);
  }
}

/** A nearly grown grasshopper from the side, head to the right: wing buds only. */
function youngHopper(pen: HidePen, colour: string, stripe: string): void {
  const part = (points: Point[], fill: string) => pen.solid(smooth(points), fill, 1.6);
  // Antennae, then the front and middle legs.
  pen.line(seg([0.62, 0.16], [0.72, 0.3], [0.86, 0.36]), 1.7);
  pen.line(seg([0.6, 0.17], [0.66, 0.34], [0.76, 0.44]), 1.7);
  pen.line(seg([0.34, -0.08], [0.46, -0.24], [0.4, -0.44]), 2.2);
  pen.line(seg([0.16, -0.1], [0.22, -0.26], [0.12, -0.45]), 2.2);

  const abdomen = part(
    [[0.3, 0.1], [0, 0.12], [-0.4, 0.04], [-0.62, -0.04], [-0.4, -0.14], [0, -0.18], [0.3, -0.12]], mix(colour, '#e8d99a', 0.3),
  );
  pen.clip(abdomen, () => {
    for (let k = 0; k < 8; k++) pen.line(seg([-0.54 + k * 0.08, 0.16], [-0.52 + k * 0.08, -0.2]));
  });
  part([[0.3, 0.14], [0.12, 0.14], [-0.12, 0.04], [-0.02, -0.03], [0.24, 0]], mix(colour, '#3a4a20', 0.25)); // the wing bud
  const collar = part([[0.22, 0.16], [0.36, 0.27], [0.5, 0.19], [0.52, 0], [0.44, -0.14], [0.26, -0.13], [0.2, 0]], colour);
  pen.clip(collar, () => pen.line(seg([0.2, 0.06], [0.52, 0.08]), 3, stripe));
  part([[0.48, 0.2], [0.62, 0.19], [0.68, 0.04], [0.6, -0.15], [0.5, -0.12], [0.47, 0.04]], mix(colour, '#ffffff', 0.1));
  pen.solid(ell(0.6, 0.1, 0.036, 0.05), '#33241f');
  pen.light(ell(0.59, 0.12, 0.012, 0.014), 0.8);

  // The big hind leg.
  const thigh = part([[0.14, -0.12], [-0.1, 0.2], [-0.38, 0.43], [-0.47, 0.43], [-0.34, 0.16], [-0.05, -0.14]], colour);
  pen.clip(thigh, () => {
    for (let k = 0; k < 7; k++) {
      pen.line(seg([-0.02 - k * 0.055, -0.1 + k * 0.07], [-0.1 - k * 0.05, 0.08 + k * 0.055]), 1.2, '#3a4a20', 0.9);
    }
  });
  pen.line(seg([-0.44, 0.43], [-0.49, 0.02], [-0.56, -0.4]), 2.6, '#4f5a30');
  pen.line(seg([-0.56, -0.4], [-0.38, -0.43]), 2);
}

/** Where a species spends the winter, with the sleeper in its own colours; null for one that is away. */
export function drawHide(sp: Species, seed: number, ink: boolean, snowy = true): Pen | null {
  const kind = hideOf(sp.name);
  if (!kind) return null;
  const pen = new HidePen(BOX, PIXELS, ink, seed, 0.8);
  pen.snowy = snowy;
  HIDES[kind](pen, sp);
  return pen;
}

// ---- what still stands above the snow ----

/** The snow each plant stands in. */
function drift(pen: Pen, points: readonly Point[]): void {
  const bank = smooth(points);
  rubOut(pen, bank);
  pen.wash(bank, SNOW);
  pen.line(bank, 0.6, SNOW_LINE, 0.9);
}

function rubOut({ ctx }: Pen, path: Path2D): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill(path);
  ctx.restore();
}

export const WINTER_PLANTS: Record<WinterPlantKind, (pen: Pen) => void> = {
  /** A red-stemmed shrub, bare but for its buds. */
  twigs(pen) {
    const budColour = '#6e3a30';
    const stick = (points: Point[], from: number, to: number, colour: string) => pen.part(limb(points, from, to), colour, 0.8);
    for (const [foot, lean, height, joints] of [[-0.05, -0.22, 0.74, 2], [0.04, 0.24, 0.8, 3], [0, 0.02, 0.97, 4]] as const) {
      const at = (t: number): Point => [foot + lean * t ** 1.4, height * t];
      stick([at(0), at(0.35), at(0.7), at(1)], 0.026, 0.008, '#a4503c');
      const topBud = ell(...at(1), 0.009, 0.02);
      pen.wash(topBud, budColour, 1.1);
      pen.line(topBud, 0.7);
      for (let k = 0; k < joints; k++) {
        for (const s of SIDES) {
          if (pen.random() < 0.14) continue;
          const [x, y] = at(0.34 + k * 0.16 + pen.jitter(0.03));
          const length = (0.17 - k * 0.026) * (0.7 + pen.random() * 0.55);
          const rise = 1 + pen.random() * 0.6;
          const end: Point = [x + s * length, y + length * rise];
          stick([[x, y], [x + s * length * 0.5, y + length * rise * 0.34], end], 0.012, 0.006, k % 2 ? '#b05a44' : '#9c4836');
          if (pen.random() < 0.55) {
            const fork: Point = [x + s * length * 0.55, y + length * rise * 0.4];
            const tip: Point = [fork[0] + s * length * 0.1 + pen.jitter(0.02), fork[1] + length * 0.55];
            stick([fork, tip], 0.007, 0.004, '#b05a44');
            pen.wash(ell(...tip, 0.006, 0.013), budColour, 1.1);
          }
          const endBud = ell(...end, 0.008, 0.016, -s * 0.5);
          pen.wash(endBud, budColour, 1.1);
          pen.line(endBud, 0.7);
          if (pen.random() < 0.5) {
            // A little snow in the crook.
            const [sx, sy] = [x + s * length * 0.4, y + length * rise * 0.27];
            const lump = smooth([
              [sx - 0.035, sy - 0.004], [sx - 0.02, sy + 0.022], [sx + 0.012, sy + 0.026], [sx + 0.035, sy + 0.008],
              [sx, sy + 0.004],
            ]);
            pen.wash(lump, SNOW);
            pen.line(lump, 0.6, SNOW_LINE, 0.9);
          }
        }
      }
    }
    drift(pen, [[-0.2, 0], [-0.1, 0.035], [0.03, 0.045], [0.15, 0.03], [0.22, 0], [0, -0.012]]);
  },

  /** Coneflower heads, each in a cap of snow. */
  snowcap(pen) {
    for (const [foot, lean, height, r] of [
      [-0.06, -0.13, 0.62, 0.05], [0.05, 0.17, 0.7, 0.052], [0, 0.03, 0.87, 0.064],
    ] as const) {
      const x = foot + lean;
      const y = height + 0.02;
      pen.part(limb([[foot, 0], [foot + lean * 0.4, height * 0.5], [x, height]], 0.02, 0.013), '#8a6a48', 0.8);
      // Leaves gone to curls.
      for (let k = 0; k < 3; k++) {
        const b = height * (0.22 + k * 0.16);
        const s = k % 2 ? 1 : -1;
        const a = foot + lean * (b / height) ** 1.3;
        const curl = smooth([
          [a, b], [a + 0.05 * s, b + 0.012], [a + 0.085 * s, b - 0.05], [a + 0.06 * s, b - 0.09], [a + 0.05 * s, b - 0.03],
        ]);
        pen.wash(curl, '#9a7448', 0.9);
        pen.line(curl, 0.7);
      }
      const head = smooth([
        [x, y + r * 1.15], [x + r * 0.75, y + r * 0.75], [x + r, y - r * 0.1], [x + r * 0.55, y - r * 0.7], [x, y - r * 0.85],
        [x - r * 0.55, y - r * 0.7], [x - r, y - r * 0.1], [x - r * 0.75, y + r * 0.75],
      ]);
      pen.part(head, '#54382a');
      for (let k = 0; k < 46; k++) {
        const a = pen.random() * 6.283;
        const out = pen.random() ** 0.5;
        const px = x + cos(a) * r * out;
        const py = y + sin(a) * r * out;
        const spine = seg([px, py], [px + cos(a) * r * 0.32, py + abs(sin(a)) * r * 0.3 + 0.006]);
        pen.line(spine, 0.7, k % 3 ? '#2f1e18' : '#b07a4a');
      }
      const cap = smooth([
        [x - r * 1.12, y + r * 0.42], [x - r * 0.98, y + r * 1.15], [x - r * 0.35, y + r * 1.78], [x + r * 0.45, y + r * 1.7],
        [x + r * 1.02, y + r * 1.05], [x + r * 1.1, y + r * 0.4], [x + r * 0.5, y + r * 0.62], [x, y + r * 0.46],
        [x - r * 0.5, y + r * 0.66],
      ]);
      rubOut(pen, cap);
      pen.wash(cap, '#e8eff6');
      pen.clip(cap, () => pen.wash(ell(x + r * 0.3, y + r * 0.5, r, r * 0.4), SNOW_SHADOW, 0.7));
      pen.line(cap, 0.9);
    }
    drift(pen, [[-0.2, 0], [-0.08, 0.035], [0.05, 0.04], [0.16, 0.028], [0.21, 0], [0, -0.012]]);
  },

  /** Little bluestem: the copper clump that stands all winter. */
  bluestem(pen) {
    const coppers = ['#c4743c', '#a9542f', '#d99a5a', '#8f4a34'] as const;
    for (let k = 0; k < 24; k++) {
      const x = pen.jitter(0.09);
      const lean = x * 2 + pen.jitter(0.1);
      const height = 0.32 + pen.random() * 0.32;
      const bend = x + lean * 0.3;
      const tip: Point = [x + lean * 0.9, height];
      const blade = smooth([[x - 0.006, 0], [bend - 0.009, height * 0.55], tip, [bend + 0.009, height * 0.55], [x + 0.006, 0]]);
      pen.wash(blade, coppers[(k % 4) as 0 | 1 | 2 | 3], 0.85);
      pen.line(seg([x, 0], [bend, height * 0.55], tip), 0.7, '#4a2a1e', 0.75);
    }
    for (let k = 0; k < 9; k++) {
      const x = pen.jitter(0.06);
      const lean = (k - 4) * 0.062 + pen.jitter(0.03);
      const height = 0.74 + pen.random() * 0.24;
      const at = (t: number): Point => [x + lean * t ** 1.6, height * t];
      pen.line(seg(at(0), at(0.5), at(1)), 1.3, k % 2 ? '#9c4e2e' : '#b8683a');
      for (let n = 0; n < 5; n++) {
        const [a, b] = at(0.52 + n * 0.11);
        const s = (n + k) % 2 ? 1 : -1;
        const end: Point = [a + s * 0.035, b + 0.085];
        pen.line(seg([a, b], [a + s * 0.012, b + 0.05], end), 1, '#a5593a');
        // White tufts that catch low sun.
        for (let m = 1; m <= 5; m++) {
          const [tx, ty] = [a + (end[0] - a) * (m / 5), b + (end[1] - b) * (m / 5)];
          pen.line(seg([tx, ty], [tx + s * 0.022 + pen.jitter(0.008), ty + 0.012 + pen.jitter(0.008)]), 0.7, '#f3e6cc');
        }
        pen.line(seg([a + s * 0.03, b + 0.07], [a + s * 0.048, b + 0.1]), 0.5, '#7a4630', 0.8);
      }
    }
    drift(pen, [[-0.2, 0], [-0.1, 0.04], [0.02, 0.05], [0.14, 0.036], [0.2, 0], [0, -0.012]]);
  },
};

/** Heights the winter plants were first drawn for. The meadow goes by TALL (plants.ts), which has them too. */
export const WINTER_TALL: Record<WinterPlantKind, number> = { twigs: 1, snowcap: 0.95, bluestem: 0.9 };

/** One of the winter plants, always in ink. */
export function drawWinterPlant(kind: WinterPlantKind, seed: number): Pen {
  const pen = new Pen(PLANT_BOX, PLANT_PIXELS, true, seed, PLANT_NIB);
  WINTER_PLANTS[kind](pen);
  return pen;
}
