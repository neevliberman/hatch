// Wings: the scaled, patterned ones of butterflies and moths, and the clear, veined ones of bees, flies and dragonflies.
// Only the right side is drawn, with its root near (0, 0).

import { type Box, dark, ell, Pen, type Point, rgba, seg, smooth } from './pen.ts';
import type { FlySpecies, Species, WingMark, WingShape } from './species.ts';

const INK = '#1d1a1e';

interface WingPair {
  /** Forewing. */
  F: Point[];
  /** Hindwing. */
  H: Point[];
}

const WINGS: Record<WingShape, WingPair> = {
  brush: {
    F: [
      [0.02, 0.05], [0.34, 0.36], [0.7, 0.62], [0.92, 0.72], [1, 0.64], [0.94, 0.42], [0.85, 0.16], [0.7, -0.03],
      [0.34, -0.05],
    ],
    H: [
      [0.02, 0.03], [0.32, 0], [0.62, -0.02], [0.76, -0.15], [0.8, -0.34], [0.7, -0.54], [0.5, -0.66],
      [0.27, -0.63], [0.1, -0.44], [0.02, -0.18],
    ],
  },
  round: {
    F: [
      [0.02, 0.05], [0.32, 0.38], [0.66, 0.6], [0.88, 0.64], [0.97, 0.52], [0.94, 0.28], [0.82, 0.06], [0.64, -0.06],
      [0.3, -0.05],
    ],
    H: [
      [0.02, 0.03], [0.32, 0.01], [0.62, -0.04], [0.76, -0.18], [0.77, -0.38], [0.64, -0.56], [0.44, -0.63],
      [0.22, -0.58], [0.07, -0.38], [0.02, -0.16],
    ],
  },
  blue: {
    F: [
      [0.02, 0.05], [0.34, 0.4], [0.7, 0.62], [0.94, 0.64], [0.98, 0.54], [0.9, 0.26], [0.76, 0.02], [0.58, -0.06],
      [0.28, -0.05],
    ],
    H: [
      [0.02, 0.03], [0.32, 0.01], [0.6, -0.04], [0.74, -0.2], [0.73, -0.4], [0.6, -0.57], [0.4, -0.63], [0.2, -0.57],
      [0.06, -0.36], [0.02, -0.16],
    ],
  },
  hair: {
    F: [
      [0.02, 0.05], [0.34, 0.4], [0.7, 0.62], [0.95, 0.66], [0.98, 0.54], [0.88, 0.24], [0.74, 0], [0.56, -0.06],
      [0.28, -0.05],
    ],
    H: [
      [0.02, 0.03], [0.32, 0.01], [0.58, -0.05], [0.7, -0.22], [0.66, -0.42], [0.52, -0.56], [0.42, -0.62],
      [0.4, -0.82], [0.36, -0.64], [0.2, -0.6], [0.06, -0.38],
    ],
  },
  ragged: {
    F: [
      [0.02, 0.05], [0.34, 0.38], [0.66, 0.6], [0.9, 0.72], [0.96, 0.6], [0.84, 0.42], [0.8, 0.3], [0.9, 0.16],
      [0.84, 0.06], [0.68, -0.04], [0.32, -0.05],
    ],
    H: [
      [0.02, 0.03], [0.32, 0], [0.6, -0.02], [0.74, -0.12], [0.7, -0.26], [0.82, -0.4], [0.7, -0.48], [0.56, -0.62],
      [0.46, -0.58], [0.26, -0.66], [0.1, -0.44], [0.02, -0.18],
    ],
  },
  tail: {
    F: [
      [0.02, 0.06], [0.3, 0.38], [0.66, 0.7], [0.92, 0.86], [1, 0.8], [0.93, 0.5], [0.8, 0.18], [0.62, -0.06],
      [0.3, -0.05],
    ],
    H: [
      [0.02, 0.03], [0.3, 0], [0.56, -0.06], [0.68, -0.22], [0.68, -0.42], [0.6, -0.56], [0.52, -0.66],
      [0.54, -0.88], [0.47, -0.95], [0.42, -0.86], [0.4, -0.7], [0.24, -0.68], [0.1, -0.5], [0.02, -0.2],
    ],
  },
  longtail: {
    F: [
      [0.02, 0.06], [0.32, 0.42], [0.68, 0.74], [0.94, 0.86], [0.98, 0.76], [0.86, 0.42], [0.7, 0.1], [0.52, -0.06],
      [0.26, -0.05],
    ],
    H: [
      [0.02, 0.03], [0.28, 0], [0.46, -0.08], [0.52, -0.26], [0.5, -0.46], [0.47, -0.62], [0.5, -0.92],
      [0.47, -1.14], [0.42, -1.12], [0.4, -0.84], [0.34, -0.66], [0.18, -0.62], [0.06, -0.42],
    ],
  },
  skip: {
    F: [
      [0.02, 0.07], [0.36, 0.4], [0.74, 0.66], [0.96, 0.72], [0.98, 0.6], [0.84, 0.3], [0.66, 0.02], [0.46, -0.05],
      [0.2, -0.05],
    ],
    H: [
      [0.02, 0.04], [0.3, 0], [0.56, -0.08], [0.68, -0.26], [0.62, -0.46], [0.46, -0.58], [0.32, -0.62],
      [0.16, -0.54], [0.05, -0.32],
    ],
  },
  luna: {
    F: [
      [0.02, 0.08], [0.32, 0.44], [0.62, 0.62], [0.92, 0.66], [1, 0.56], [0.9, 0.4], [0.82, 0.14], [0.6, -0.02],
      [0.28, -0.06],
    ],
    H: [
      [0.02, 0.03], [0.3, 0], [0.58, -0.06], [0.7, -0.22], [0.66, -0.42], [0.52, -0.62], [0.42, -0.86],
      [0.4, -1.12], [0.5, -1.36], [0.44, -1.46], [0.32, -1.36], [0.26, -1.08], [0.28, -0.78], [0.2, -0.56],
      [0.05, -0.34],
    ],
  },
  silk: {
    F: [
      [0.02, 0.07], [0.3, 0.4], [0.62, 0.62], [0.9, 0.72], [1, 0.62], [0.95, 0.4], [0.88, 0.14], [0.68, -0.04],
      [0.3, -0.06],
    ],
    H: [
      [0.02, 0.03], [0.32, 0], [0.6, -0.04], [0.74, -0.2], [0.74, -0.42], [0.6, -0.6], [0.38, -0.66], [0.18, -0.56],
      [0.05, -0.32],
    ],
  },
  hawk: {
    F: [
      [0.02, 0.1], [0.34, 0.34], [0.7, 0.52], [0.98, 0.58], [0.96, 0.46], [0.74, 0.2], [0.52, 0.02], [0.36, -0.08],
      [0.12, -0.06],
    ],
    H: [
      [0.03, 0.02], [0.24, 0], [0.46, -0.06], [0.54, -0.18], [0.46, -0.3], [0.3, -0.36], [0.14, -0.32],
      [0.04, -0.18],
    ],
  },
  tri: {
    F: [
      [0.02, 0.08], [0.36, 0.32], [0.76, 0.48], [0.98, 0.48], [0.98, 0.36], [0.88, 0.1], [0.68, -0.1], [0.36, -0.08],
    ],
    H: [
      [0.03, 0.02], [0.28, -0.02], [0.54, -0.08], [0.66, -0.24], [0.62, -0.42], [0.44, -0.54], [0.22, -0.5],
      [0.06, -0.28],
    ],
  },
  geo: {
    F: [
      [0.02, 0.07], [0.34, 0.38], [0.7, 0.58], [0.95, 0.6], [0.96, 0.46], [0.9, 0.22], [0.76, -0.02], [0.36, -0.06],
    ],
    H: [
      [0.02, 0.02], [0.32, 0], [0.6, -0.06], [0.76, -0.22], [0.76, -0.36], [0.6, -0.52], [0.42, -0.62],
      [0.2, -0.54], [0.05, -0.32],
    ],
  },
};

/** The box around some points, with a little room for the line's own width. */
function boxAround(points: readonly Point[], pad = 0.05): Box {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y };
}

/** The outline shrunk towards the wing's root: a scale of 1 is the edge itself. */
function inset(points: readonly Point[], scale: number): Point[] {
  const rootX = 0.04;
  return points.map(([x, y]) => [rootX + (x - rootX) * scale, y * scale]);
}

/** The ring between two scales of the outline, to be filled with the 'evenodd' rule. */
function ring(outer: readonly Point[], inner: readonly Point[]): Path2D {
  const path = smooth(outer);
  path.addPath(smooth(inner));
  return path;
}

/** Points along each stretch of the line, at the given shares of its length. */
function* along(points: readonly Point[], shares: readonly number[]): Generator<Point> {
  for (let k = 0; k < points.length - 1; k++) {
    const [x1, y1] = points[k]!;
    const [x2, y2] = points[k + 1]!;
    for (const t of shares) yield [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  }
}

/** Draw one mark of a recipe on one wing, clipped to the wing. */
function drawMark(pen: Pen, points: readonly Point[], fore: boolean, mark: WingMark): void {
  const outline = smooth(points);
  const margin = points.slice(fore ? 3 : 2, fore ? 8 : 10);
  pen.clip(outline, () => {
    switch (mark[1]) {
      case 'border': {
        const [, , colour, width] = mark;
        const outside = new Path2D();
        outside.rect(-2, -3, 6, 6);
        outside.addPath(smooth(inset(points, 1 - width)));
        pen.clip(outside, () => pen.wash(outline, colour), 'evenodd');
        break;
      }
      case 'tip': {
        const [, , colour, x] = mark;
        pen.wash(smooth([[x, 1], [1.2, 1], [1.2, 0.1], [x + 0.22, 0.16], [x + 0.1, 0.4], [x - 0.02, 0.62]]), colour);
        break;
      }
      case 'band': {
        const [, , colour, x, width] = mark;
        const end = x + width;
        const band = smooth([
          [x - 0.12, 0.62], [end - 0.06, 0.66], [end + 0.12, 0.3],
          [end + 0.2, -0.02], [x + 0.14, -0.06], [x + 0.04, 0.26],
        ]);
        pen.wash(band, colour);
        break;
      }
      case 'lead': {
        const [, , colour, weight] = mark;
        pen.line(seg(...points.slice(0, fore ? 4 : 3)), weight, colour);
        break;
      }
      case 'stripes': {
        const [, , colour, count] = mark;
        for (let k = 0; k < count; k++) {
          const x = 0.16 + (k + 0.4) * (fore ? 0.74 : 0.36) / count;
          const w = 0.034 - 0.012 * (k / count);
          const stripe: Point[] = fore
            ? [[x + 0.1, 1], [x + 0.1 + w * 1.6, 1], [x + w * 1.4, 0.3 - k * 0.05], [x + 0.01, 0.1 + k * 0.06]]
            : [[x + 0.1, 0.05], [x + 0.1 + w, 0.05], [x + w - 0.06, -0.56], [x - 0.07, -0.5]];
          pen.wash(smooth(stripe), colour);
        }
        break;
      }
      case 'blue': {
        // The row of blue clouds above a swallowtail's tail.
        const [, , colour] = mark;
        for (let k = 0; k < 5; k++) pen.wash(ell(0.2 + k * 0.1, -0.54 + Math.abs(k - 1.4) * 0.055, 0.045, 0.055), colour, 0.9);
        break;
      }
      case 'wash': {
        const [, , colour, x, y, radius] = mark;
        if (!pen.ink) {
          pen.wash(ell(x, y, radius * 0.7, radius * 0.7), colour, 0.7);
          break;
        }
        const glow = pen.ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, rgba(colour, 0.9));
        glow.addColorStop(0.6, rgba(colour, 0.55));
        glow.addColorStop(1, rgba(colour, 0));
        pen.ctx.fillStyle = glow;
        pen.ctx.fill(outline);
        break;
      }
      case 'arc': {
        const [, , colour, scale, width] = mark;
        const outer = inset(points, scale);
        const path = ring(outer, inset(points, scale - width));
        pen.clip(path, () => pen.wash(path, colour), 'evenodd');
        if (width > 0.03) pen.line(smooth(outer), 0.5, INK, 0.5);
        break;
      }
      case 'zig': {
        const [, , colour, scale] = mark;
        const base = inset(points, scale);
        const teeth = base.flatMap(([x, y], k) => {
          const [nextX, nextY] = base[(k + 1) % base.length]!;
          return [0, 0.33, 0.66].map((t, n): Point => {
            const out = (n + k) % 2 === 1;
            return [x + (nextX - x) * t + (out ? 0.022 : -0.012), y + (nextY - y) * t + (out ? -0.01 : 0.016)];
          });
        });
        pen.line(smooth(teeth), 1.7, colour, 0.85);
        break;
      }
      case 'rimline': {
        const [, , colour] = mark;
        pen.line(smooth(inset(points, 0.955)), 2.2, colour, 0.9);
        break;
      }
      case 'patch': {
        const [, , colour, x, y, rx, ry] = mark;
        const patch = ell(x, y, rx, ry, fore ? 0.7 : -0.3);
        pen.wash(patch, colour);
        pen.line(patch, 0.5, INK, 0.5);
        break;
      }
      case 'ray': {
        const [, , colour] = mark;
        pen.wash(smooth([[0.12, 0], [0.98, 0.53], [0.98, 0.57], [0.1, 0.06]]), colour);
        break;
      }
      case 'eye': {
        const [, , x, y, r, outer, inner] = mark;
        pen.wash(ell(x, y, r, r), outer, 1.1);
        pen.wash(ell(x, y, r * 0.58, r * 0.58), inner, 1.1);
        pen.line(ell(x, y, r, r), 0.9);
        if (pen.ink) {
          pen.ctx.fillStyle = 'rgba(255,252,244,.9)';
          pen.ctx.fill(ell(x - r * 0.2, y + r * 0.24, r * 0.16, r * 0.16));
        }
        break;
      }
      case 'dots': {
        const [, , colour, dots] = mark;
        for (const [x, y, r] of dots) {
          const dot = ell(x, y, r, r * 0.85, 0.5);
          pen.wash(dot, colour);
          pen.line(dot, 0.45, INK, 0.5);
        }
        break;
      }
      case 'rim': {
        // Rows of dots along the outer margin. 0 rows means one row of finer dots.
        const [, , colour, rows, fromEdge = 0.055] = mark;
        for (let row = 0; row < Math.max(1, rows); row++) {
          const scale = 1 - fromEdge - row * 0.045;
          const r = (rows ? 0.021 : 0.015) - row * 0.005;
          for (const [x, y] of along(margin, [0.25, 0.75])) {
            if (!fore && y < -0.74) continue; // keep the tails clear
            pen.wash(ell(0.04 + (x - 0.04) * scale, y * scale, r, r), colour, 1.1);
          }
        }
        break;
      }
      case 'spotrow': {
        const [, , colour, scale, size = 1] = mark;
        const r = 0.02 * size;
        for (const [x, y] of along(margin, [0.3, 0.8])) {
          if (!fore && y < -0.72) continue; // keep the tails clear
          pen.wash(ell(0.04 + (x - 0.04) * scale, y * scale, r, r), colour, 1.1);
        }
        break;
      }
      case 'net': {
        const [, , colour, weight] = mark;
        for (const scale of [0.34, 0.48, 0.6]) {
          const row = inset(points, scale);
          for (let k = fore ? 2 : 1; k < row.length - 1; k++) {
            const from = row[k]!;
            const to = row[k + 1]!;
            const middle: Point = [(from[0] + to[0]) / 2 + pen.jitter(0.03), (from[1] + to[1]) / 2 + pen.jitter(0.03)];
            pen.line(seg(from, middle, to), 1.9 * weight, colour, 0.85);
          }
        }
        break;
      }
      case 'speck': {
        const [, , colour, count] = mark;
        for (let k = 0; k < count * (fore ? 1 : 0.7); k++) {
          const x = 0.14 + pen.random() * 0.8;
          const y = fore ? -0.04 + pen.random() * 0.62 : -0.58 + pen.random() * 0.5;
          const r = 0.01 + pen.random() * 0.011;
          pen.wash(ell(x, y, r, r * 0.8), colour, 1.1);
        }
        break;
      }
      case 'rings': {
        // Two irrational steps spread the rings evenly without lining them up.
        const [, , colour, count, fill] = mark;
        for (let k = 0; k < count; k++) {
          const x = 0.14 + ((k * 0.618) % 1) * 0.8;
          const y = -0.06 + ((k * 0.7549 + 0.3) % 1) * 0.54;
          const r = 0.02 + pen.random() * 0.016;
          if (fill) pen.wash(ell(x, y, r * 1.3, r), fill);
          pen.line(ell(x, y, r, r * 0.85), 2, colour);
        }
        break;
      }
      case 'veins': {
        const [, , colour, weight] = mark;
        drawVeins(pen, points, fore, weight, colour);
        break;
      }
    }
  });
}

/** Two veins around the cell in the middle of the wing, then one from the cell to each point of the margin. */
function drawVeins(pen: Pen, points: readonly Point[], fore: boolean, weight: number, colour: string): void {
  const [cellX, cellY]: Point = fore ? [0.44, 0.24] : [0.36, -0.22];
  const upper = seg([0.03, 0.03], [cellX * 0.5, cellY * 0.55 + (fore ? 0.05 : 0.03)], [cellX, cellY]);
  const lower = seg([0.03, 0.01], [cellX * 0.5, cellY * 0.42 - (fore ? 0.03 : 0.05)], [cellX * 0.92, cellY * 0.7 - 0.02]);
  pen.line(upper, weight * 0.8, colour, 0.8);
  pen.line(lower, weight * 0.8, colour, 0.8);
  const first = 2;
  const last = points.length - 2;
  for (let k = first; k <= last; k++) {
    const [x, y] = points[k]!;
    const t = (k - first) / (last - first);
    // The hindwing's last vein starts at the body instead of the cell.
    const fromBody = !fore && k === last;
    const [fromX, fromY]: Point = fromBody ? [0.06, -0.04] : [cellX * (1 - t * 0.3), cellY * (1 - t * 0.5)];
    const middle: Point = [(fromX + x) / 2 + pen.jitter(0.012), (fromY + y) / 2 + (fore ? 0.015 : -0.01)];
    pen.line(seg([fromX, fromY], middle, [x, y]), weight * 0.7, colour, 0.75);
  }
}

/** The two right wings of a butterfly or moth, the forewing over the hindwing. */
export function scaledWings(sp: FlySpecies, ink: boolean): Pen {
  const shape = WINGS[sp.w];
  const pen = new Pen(boxAround([...shape.F, ...shape.H]), 420, ink, sp.i + 7);
  for (const part of ['H', 'F'] as const) {
    const points = shape[part];
    const outline = smooth(points);
    const fore = part === 'F';
    const base = fore ? sp.f : sp.h ?? sp.f;
    if (fore && !sp.clear) {
      // Washes are see-through, so first cut the forewing out of the hindwing.
      pen.ctx.save();
      pen.ctx.globalCompositeOperation = 'destination-out';
      pen.ctx.fillStyle = '#000';
      pen.ctx.fill(outline);
      pen.ctx.restore();
    }
    pen.wash(outline, base, sp.clear ? 0.28 : 1);
    // Light dots go on last, over the dark edge and the veins.
    const marks = sp.marks.filter(([where]) => where === part || where === 'A');
    const onTop = (mark: WingMark) => mark[1] === 'rim' || mark[1] === 'dots';
    for (const mark of marks.filter((m) => !onTop(m))) drawMark(pen, points, fore, mark);
    if (sp.edge) drawMark(pen, points, fore, [part, 'border', sp.edge, sp.ew]);
    const veinColour = ink && dark(base) > 0.72 ? '#0d0b10' : INK;
    pen.clip(outline, () => drawVeins(pen, points, fore, sp.vein ?? 0.85, veinColour));
    for (const mark of marks.filter(onTop)) drawMark(pen, points, fore, mark);
    pen.line(outline, 1.25);
    if (fore) pen.line(seg(...points.slice(0, 4)), 2);
  }
  return pen;
}

type ClearWinged = Extract<Species, { k: 'bee' | 'wasp' | 'hover' | 'cicada' | 'dragon' | 'damsel' }>;

/** Clear wings, forewing first. Flies have only one pair. */
const CLEAR_WINGS: Record<ClearWinged['k'], Point[][]> = {
  bee: [
    [[0.06, 0.28], [0.42, 0.44], [0.74, 0.4], [0.78, 0.3], [0.5, 0.16], [0.12, 0.18]],
    [[0.06, 0.2], [0.34, 0.18], [0.54, 0.04], [0.44, -0.04], [0.14, 0.1]],
  ],
  wasp: [
    [[0.06, 0.34], [0.44, 0.5], [0.82, 0.44], [0.86, 0.34], [0.5, 0.22], [0.1, 0.26]],
    [[0.06, 0.24], [0.36, 0.22], [0.58, 0.08], [0.46, 0], [0.12, 0.14]],
  ],
  hover: [[[0.06, 0.28], [0.4, 0.4], [0.8, 0.28], [0.82, 0.16], [0.5, 0.04], [0.12, 0.14]]],
  cicada: [
    [[0.12, 0.44], [0.4, 0.4], [0.66, 0.06], [0.74, -0.42], [0.62, -0.56], [0.4, -0.3], [0.14, 0.1]],
    [[0.12, 0.2], [0.34, 0.02], [0.44, -0.24], [0.34, -0.32], [0.14, -0.04]],
  ],
  dragon: [
    [[0.05, 0.44], [0.4, 0.52], [0.86, 0.54], [1, 0.48], [0.96, 0.4], [0.6, 0.36], [0.1, 0.38]],
    [[0.05, 0.32], [0.36, 0.34], [0.8, 0.26], [0.95, 0.16], [0.86, 0.08], [0.5, 0.06], [0.16, 0.14]],
  ],
  damsel: [
    [[0.03, 0.4], [0.4, 0.54], [0.72, 0.62], [0.8, 0.58], [0.66, 0.48], [0.3, 0.4]],
    [[0.03, 0.32], [0.4, 0.36], [0.72, 0.36], [0.78, 0.3], [0.62, 0.24], [0.3, 0.26]],
  ],
};

const BROAD_DAMSEL_WINGS: Point[][] = [
  [[0.03, 0.4], [0.36, 0.62], [0.72, 0.74], [0.84, 0.66], [0.74, 0.48], [0.36, 0.36]],
  [[0.03, 0.32], [0.4, 0.4], [0.76, 0.36], [0.82, 0.24], [0.62, 0.14], [0.28, 0.18]],
];

export const hasClearWings = (sp: Species): sp is ClearWinged => sp.k in CLEAR_WINGS;

/** The right wings of a bee, wasp, fly, cicada, dragonfly or damselfly. */
export function clearWings(sp: ClearWinged, ink: boolean): Pen {
  const isDragon = sp.k === 'dragon' || sp.k === 'damsel';
  const broad = sp.k === 'damsel' && sp.broad;
  const wings = broad ? BROAD_DAMSEL_WINGS : CLEAR_WINGS[sp.k];
  const tint = isDragon ? sp.wingc : sp.wing;
  const strength = broad ? 1 : tint ? 0.62 : 0.3;
  const pen = new Pen(boxAround(wings.flat()), 340, ink, sp.i + 11);
  for (const points of [...wings].reverse()) {
    const fore = points === wings[0];
    const outline = smooth(points);
    pen.wash(outline, tint ?? '#cfd9e2', strength);
    pen.clip(outline, () => {
      if (sp.k === 'dragon') {
        for (const [colour, at, w] of sp.bandsW) {
          const x = 0.08 + at * 0.9;
          pen.wash(smooth([[x - w * 0.45, 0.8], [x + w * 0.45, 0.8], [x + w * 0.5, -0.2], [x - w * 0.5, -0.2]]), colour);
        }
      }
      // A bee fly's wings are dark along the front.
      if (sp.k === 'hover' && sp.fluffy) pen.wash(smooth([[0, 0.5], [0.8, 0.4], [0.5, 0.22], [0, 0.1]]), '#4a3224');

      const [rootX, rootY] = points[0]!;
      for (const [x, y] of points.slice(1, -1)) {
        pen.line(seg([rootX, rootY], [(rootX + x) / 2, (rootY + y) / 2 + 0.012], [x, y]), 0.8, INK, 0.7);
      }
      if (isDragon) {
        for (let x = 0.12; x < 1; x += 0.055) pen.line(seg([x, 1], [x + 0.02 + pen.jitter(0.02), -0.2]), 0.5, INK, 0.4);
      } else {
        const [tipX] = points[points.length >> 1]!;
        for (const t of [0.45, 0.65, 0.8]) pen.line(seg([tipX * t, 1], [tipX * t + 0.03, -0.5]), 0.6, INK, 0.5);
      }
      // The dark cell near the tip of a dragonfly's wing.
      if (sp.k === 'dragon') pen.wash(ell(0.82, fore ? 0.515 : 0.245, 0.045, 0.016), '#3a2c26', 1.2);
    });
    pen.line(outline, 1.1);
    pen.line(seg(...points.slice(0, 3)), 1.6);
  }
  return pen;
}
