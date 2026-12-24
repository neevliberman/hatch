// The pen every journal drawing is made with. A drawing is a list of strokes, and the pen decides the medium: ink with
// watercolour, or pencil. Shapes only ever ask it to `wash` an area, `line` an edge or add `hairs`.
//
// Units are the drawing's own, with y pointing up; the pen turns them into pixels.

export type Point = readonly [x: number, y: number];

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const INK = '#1d1a1e';
const SHADOW = '#1b1420';

/** A repeatable stream of numbers from 0 to 1. The drawings depend on the order in which they are taken. */
export function rng(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0 || 1;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
  };
}

/** '#rrggbb' as three numbers from 0 to 255. */
export function hex(colour: string): [number, number, number] {
  const channel = (at: number) => parseInt(colour.slice(at, at + 2), 16);
  return [channel(1), channel(3), channel(5)];
}

export const rgba = (colour: string, alpha: number) => `rgba(${hex(colour).join(',')},${alpha})`;

/** The colour a share `t` of the way from `a` to `b`. */
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  const channel = (from: number, to: number) => Math.round(from + (to - from) * t).toString(16).padStart(2, '0');
  return `#${channel(r1, r2)}${channel(g1, g2)}${channel(b1, b2)}`;
}

/** How dark a colour is: 0 is white, 1 is black. */
export function dark(colour: string): number {
  const [r, g, b] = hex(colour);
  return 1 - (0.3 * r + 0.59 * g + 0.11 * b) / 255;
}

/** A closed or open smooth path through points (Catmull-Rom to Bézier). */
export function smooth(points: readonly Point[], closed = true): Path2D {
  const path = new Path2D();
  const n = points.length;
  const at = (i: number) => points[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]!;
  path.moveTo(...at(0));
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const before = at(i - 1);
    const from = at(i);
    const to = at(i + 1);
    const after = at(i + 2);
    path.bezierCurveTo(
      from[0] + (to[0] - before[0]) / 6,
      from[1] + (to[1] - before[1]) / 6,
      to[0] - (after[0] - from[0]) / 6,
      to[1] - (after[1] - from[1]) / 6,
      to[0],
      to[1],
    );
  }
  if (closed) path.closePath();
  return path;
}

/** An open stroke through the points. */
export const seg = (...points: Point[]) => smooth(points, false);

export function ell(x: number, y: number, rx: number, ry: number, rotation = 0): Path2D {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, rotation, 0, 7);
  return path;
}

/** An empty canvas. A worker's has everything the pen uses of a page's. */
export function sheetOfPaper(w: number, h: number): HTMLCanvasElement {
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h) as unknown as HTMLCanvasElement;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export class Pen {
  /** What the sheet covers. A pen that draws one thing inside another changes it on the way (hides.ts). */
  box: Box;
  readonly ink: boolean;
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  /** The next number of this drawing's own random stream, 0 to 1. */
  readonly random: () => number;
  /** Weight of the ink lines. */
  protected nib: number;

  /** A blank sheet covering `box`, its longer side `pixels` long. */
  constructor(box: Box, pixels: number, ink: boolean, seed: number, nib = 1) {
    this.box = box;
    this.ink = ink;
    this.nib = nib;
    this.random = rng(seed);
    const scale = pixels / Math.max(box.w, box.h);
    this.canvas = sheetOfPaper(Math.ceil(box.w * scale), Math.ceil(box.h * scale));
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: typeof document === 'undefined' })!;
    this.ctx.setTransform(scale, 0, 0, -scale, -box.x * scale, (box.y + box.h) * scale);
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
  }

  /** A random nudge of up to `reach` either way. */
  jitter(reach: number): number {
    return (this.random() - 0.5) * 2 * reach;
  }

  clip(path: Path2D, draw: () => void, rule: CanvasFillRule = 'nonzero'): void {
    this.ctx.save();
    this.ctx.clip(path, rule);
    draw();
    this.ctx.restore();
  }

  /** Colour an area: a pooled, uneven wash in ink; hatching, heavier for darker colours, in pencil. */
  wash(path: Path2D, colour: string, strength = 1): void {
    if (this.ink) this.clip(path, () => this.watercolour(path, colour, strength));
    else this.hatching(path, dark(colour) * strength);
  }

  private watercolour(path: Path2D, colour: string, strength: number): void {
    const { ctx, box } = this;
    ctx.fillStyle = rgba(colour, 0.86 * strength);
    ctx.fillRect(box.x, box.y, box.w, box.h);
    // Pools of pigment and thin places, by turns.
    for (let k = 0; k < 9; k++) {
      const x = box.x + this.random() * box.w;
      const y = box.y + this.random() * box.h;
      const r = (0.12 + this.random() * 0.3) * Math.max(box.w, box.h) * 0.6;
      const thin = k % 2 === 1;
      const tone = thin ? mix(colour, '#fffaf0', 0.5) : mix(colour, SHADOW, 0.32);
      const pool = ctx.createRadialGradient(x, y, 0, x, y, r);
      pool.addColorStop(0, rgba(tone, (thin ? 0.5 : 0.34) * strength));
      pool.addColorStop(0.75, rgba(tone, 0.16 * strength));
      pool.addColorStop(1, rgba(tone, 0));
      ctx.fillStyle = pool;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    // Paint dries darker at its edge.
    ctx.strokeStyle = rgba(mix(colour, SHADOW, 0.4), 0.5 * strength);
    ctx.lineWidth = 0.035 * this.nib;
    ctx.stroke(path);
  }

  private hatching(path: Path2D, darkness: number): void {
    if (darkness < 0.12) return;
    const { ctx, box } = this;
    const gap = 0.075 - 0.045 * darkness;
    const tilt = 0.75;
    const span = box.w + box.h;
    this.clip(path, () => {
      ctx.strokeStyle = `rgba(74,70,74,${0.16 + 0.42 * darkness})`;
      ctx.lineWidth = 0.009;
      for (let offset = -span; offset < span; offset += gap) {
        ctx.beginPath();
        ctx.moveTo(box.x + offset + this.jitter(0.01), box.y);
        ctx.lineTo(box.x + offset + box.h * tilt + this.jitter(0.02), box.y + box.h);
        ctx.stroke();
      }
    });
  }

  /** An edge: a firm pen line that thickens and thins, or two light passes of pencil that do not quite agree. */
  line(path: Path2D, weight = 1, colour = INK, strength = 1): void {
    const { ctx } = this;
    if (this.ink) {
      ctx.strokeStyle = rgba(colour, 0.92 * strength);
      ctx.lineWidth = 0.0095 * weight * this.nib;
      ctx.stroke(path);
      // A second, slightly shifted stroke makes the line swell where it runs across the shift.
      ctx.save();
      ctx.translate(0.006, -0.007);
      ctx.strokeStyle = rgba(colour, 0.5 * strength);
      ctx.lineWidth = 0.0065 * weight * this.nib;
      ctx.stroke(path);
      ctx.restore();
      return;
    }
    for (let pass = 0; pass < 2; pass++) {
      ctx.save();
      ctx.translate(this.jitter(0.009), this.jitter(0.009));
      ctx.rotate(this.jitter(0.008));
      ctx.strokeStyle = `rgba(66,62,68,${(0.62 - 0.22 * pass) * strength})`;
      ctx.lineWidth = 0.0095 * Math.min(1.6, weight);
      ctx.stroke(path);
      ctx.restore();
    }
  }

  /** One coloured, outlined part. Returns its path, for details drawn on top. */
  part(path: Path2D, colour: string, weight = 1): Path2D {
    this.wash(path, colour);
    this.line(path, weight);
    return path;
  }

  /** Short hairs around the rim of an ellipse, pointing outwards. */
  hairs(x: number, y: number, rx: number, ry: number, count: number, colour: string, length = 0.06): void {
    const { ctx } = this;
    for (let k = 0; k < count; k++) {
      const angle = this.random() * 6.283;
      const reach = 0.55 + this.random() * 0.5;
      const rootX = x + Math.cos(angle) * rx * reach;
      const rootY = y + Math.sin(angle) * ry * reach;
      const l = length * (0.6 + this.random() * 0.7);
      ctx.strokeStyle = this.ink ? rgba(k % 3 ? colour : mix(colour, SHADOW, 0.5), 0.8) : 'rgba(70,66,70,.42)';
      ctx.lineWidth = 0.009 * this.nib;
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      ctx.lineTo(rootX + Math.cos(angle) * l + this.jitter(0.015), rootY + Math.sin(angle) * l - l * 0.35);
      ctx.stroke();
    }
  }
}
