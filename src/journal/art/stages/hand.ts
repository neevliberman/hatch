// The pen for the stage drawings: a Pen with a wrist. Its lines swell and taper, and its washes are lit from the upper
// left whichever way a shape is turned.

import type { DrawnStage } from '../life.ts';
import { dark, mix, Pen, type Point, rgba } from '../pen.ts';
import { type Area, area, type Bounds, boundsOf, INK, trace } from './paths.ts';

/** Every stage is drawn on the same square sheet. */
const SHEET = { x: -0.55, y: -0.55, w: 1.1, h: 1.1 };
const SHADOW = '#1b1420';
const LIGHT = '#fffaf0';

export type Drawing = (pen: Hand) => void;

/** The drawings of one species, by stage. */
export type Stages = Partial<Record<DrawnStage, Drawing>>;

interface StrokeStyle {
  /** How much thinner the stroke ends than it began. */
  lift?: number;
  closed?: boolean;
}

export interface SolidStyle {
  /** Weight of the outline; 0 leaves it out. */
  weight?: number;
  /** Width of the shadow and light along the edges; 0 leaves the shape flat. */
  shade?: number;
  /** Strength of the colour. */
  strength?: number;
}

export class Hand extends Pen {
  /** While true, everything drawn rubs out instead: a figure drawn once this way stands clear of what is behind it. */
  rubbing = false;
  /** Size of the present frame against the sheet (see `at`). */
  zoom = 1;
  /** The sheet's own frame, and the way back to it from pixels. */
  private readonly home: DOMMatrix;
  private readonly back: DOMMatrix;

  constructor(ink: boolean, seed: number) {
    super(SHEET, 640, ink, seed, 0.8);
    this.home = this.ctx.getTransform();
    this.back = this.home.inverse();
  }

  between(low: number, high: number): number {
    return low + this.random() * (high - low);
  }

  // The adult insects (bodies.ts) are drawn through these three. Pencil keeps its own fine width here.

  override wash(path: Path2D, colour: string, strength = 1): void {
    if (this.rubbing) this.clear(path);
    else if (this.ink) super.wash(path, colour, strength);
    else this.hatch(path, colour, Math.min(1, strength));
  }

  override line(path: Path2D, weight = 1, colour?: string, strength = 1): void {
    if (this.rubbing) return;
    if (this.ink) {
      super.line(path, weight, colour, strength);
      return;
    }
    const { ctx } = this;
    for (let pass = 0; pass < 2; pass++) {
      ctx.save();
      ctx.translate(this.jitter(0.004 / this.zoom), this.jitter(0.004 / this.zoom));
      ctx.strokeStyle = `rgba(62,58,64,${(0.72 - 0.3 * pass) * strength})`;
      ctx.lineWidth = 0.0058 * Math.min(2.4, weight) ** 0.8 / this.zoom;
      ctx.stroke(path);
      ctx.restore();
    }
  }

  override hairs(...where: Parameters<Pen['hairs']>): void {
    if (!this.rubbing) super.hairs(...where);
  }

  /** Draw inside a moved, turned and scaled frame. Lines keep their real width. `flip` mirrors left to right. */
  at(x: number, y: number, scale: number, turn: number, draw: Drawing, flip = false): void {
    const { ctx, box, nib, zoom } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(flip ? -scale : scale, scale);
    this.box = { x: -1.2, y: -1.2, w: 2.4, h: 2.4 };
    this.nib = nib / scale * 0.8;
    this.zoom = zoom * scale;
    draw(this);
    this.box = box;
    this.nib = nib;
    this.zoom = zoom;
    ctx.restore();
  }

  /** Leave the present frame for the sheet's own, so that light and hatching keep one direction however a shape is
   *  turned. Returns where the path falls on the sheet, with a margin. */
  private toSheet(path: Path2D | Area): Bounds {
    const m = this.back.multiply(this.ctx.getTransform());
    const [left, bottom, right, top] = 'bounds' in path ? path.bounds : [-1, -1, 1, 1];
    const corners: Point[] = [[left, bottom], [right, bottom], [right, top], [left, top]];
    const [x0, y0, x1, y1] = boundsOf(corners.map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]));
    const margin = 0.02 + 0.1 * Math.max(x1 - x0, y1 - y0);
    this.ctx.setTransform(this.home);
    return [x0 - margin, y0 - margin, x1 + margin, y1 + margin];
  }

  /** The present frame, shifted on the sheet itself. */
  private shifted(frame: DOMMatrix, dx: number, dy: number): DOMMatrix {
    return this.home.translate(dx, dy).multiply(this.back).multiply(frame);
  }

  private hatch(path: Path2D, colour: string, strength = 1): void {
    const { ctx } = this;
    const darkness = Math.min(1, dark(colour) * strength);
    if (darkness < 0.1) return;
    ctx.save();
    ctx.clip(path);
    const [x0, y0, x1, y1] = this.toSheet(path);
    const height = y1 - y0 + 0.02;
    const gap = 0.027 - 0.016 * darkness;
    ctx.strokeStyle = `rgba(74,70,74,${0.17 + 0.43 * darkness})`;
    ctx.lineWidth = 0.0046;
    ctx.beginPath();
    for (let x = Math.floor((x0 - height * 0.75) / gap) * gap; x < x1; x += gap) {
      ctx.moveTo(x + this.jitter(0.003), y0 - 0.01);
      ctx.lineTo(x + height * 0.75 + this.jitter(0.005), y1 + 0.01);
    }
    ctx.stroke();
    ctx.restore();
  }

  /** Colour a shape: a wash that runs from light to shade in ink, hatching in pencil. */
  tint(path: Path2D, colour: string, strength = 0.88): void {
    const { ctx } = this;
    if (!this.ink) {
      this.hatch(path, colour, Math.min(1, strength * 1.1));
      return;
    }
    const frame = ctx.getTransform();
    ctx.save();
    ctx.setTransform(this.shifted(frame, 0.0022, -0.0026)); // colour never quite meets the line
    ctx.clip(path);
    const moved = ctx.getTransform();
    const [x0, y0, x1, y1] = this.toSheet(path);
    const size = Math.max(x1 - x0, y1 - y0);
    const light = ctx.createLinearGradient(x0, y1, x1, y0);
    light.addColorStop(0, rgba(mix(colour, LIGHT, 0.24), strength));
    light.addColorStop(0.45, rgba(colour, strength));
    light.addColorStop(1, rgba(mix(colour, '#2a2036', 0.2), strength));
    ctx.fillStyle = light;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);

    // Pools of pigment and thin places, by turns.
    const pools = size > 0.34 ? 8 : size > 0.09 ? 3 : 0;
    for (let k = 0; k < pools; k++) {
      const x = this.between(x0, x1);
      const y = this.between(y0, y1);
      const r = size * this.between(0.16, 0.4);
      const tone = k % 2 ? mix(colour, SHADOW, 0.32) : mix(colour, LIGHT, 0.55);
      const pool = ctx.createRadialGradient(x, y, 0, x, y, r);
      pool.addColorStop(0, rgba(tone, 0.4 * strength));
      pool.addColorStop(0.78, rgba(tone, 0.17 * strength));
      pool.addColorStop(1, rgba(tone, 0));
      ctx.fillStyle = pool;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }

    // Paint dries darker at its edge.
    ctx.setTransform(moved);
    ctx.strokeStyle = rgba(mix(colour, SHADOW, 0.4), 0.34 * strength);
    ctx.lineWidth = 0.013 / this.zoom;
    ctx.stroke(path);
    ctx.restore();
  }

  /** Roundness: a shadow along the lower right edge and a little light along the upper left, `width` wide. */
  round(path: Path2D, colour: string, width = 0.03, strength = 1): void {
    const { ctx } = this;
    const frame = ctx.getTransform();
    ctx.save();
    if (this.ink) {
      ctx.clip(path);
      ctx.lineJoin = 'round';
      const edges = [
        { shift: width * 0.38, tone: mix(colour, '#3a2430', 0.55), alpha: 0.056 },
        { shift: -width * 0.34, tone: '#fffbee', alpha: 0.052 },
      ];
      for (const { shift, tone, alpha } of edges) {
        ctx.setTransform(this.shifted(frame, -shift, shift));
        ctx.strokeStyle = rgba(tone, alpha * strength);
        // Nine strokes, each wider than the last, fade the edge inwards.
        for (let k = 1; k <= 9; k++) {
          ctx.lineWidth = 2 * width * k / 9 / this.zoom;
          ctx.stroke(path);
        }
      }
    } else {
      const shift = width * 0.55;
      const outside = new Path2D();
      outside.rect(-9, -9, 18, 18);
      outside.addPath(path, frame.inverse().multiply(this.shifted(frame, -shift, shift)));
      ctx.clip(outside, 'evenodd');
      this.hatch(path, '#5a5458', 0.85 * strength);
    }
    ctx.restore();
  }

  /** A pen stroke that swells and tapers. In pencil the colour is left out and the line is gone over twice. */
  stroke(
    points: readonly Point[], weight = 1, colour = INK, strength = 0.9,
    { lift = 0.5, closed = false }: StrokeStyle = {},
  ): void {
    const { ctx } = this;
    const line = trace(points, 7, closed);
    const last = line.length - 1;
    const waves = this.between(3, 7);
    const phase = this.random() * 6;
    const w = weight * Math.min(1, 1.15 * this.zoom ** 0.3); // small things get a finer pen
    // Now and then the nib skips.
    const skipFrom = this.ink && last > 20 && this.random() < 0.4 ? this.between(0.1, 0.8) : 2;
    const skipTo = skipFrom + this.between(0.012, 0.035);
    const half = (this.ink ? 0.0037 * w : 0.0034 * Math.min(2.4, w) ** 0.8) / this.zoom;
    const swell = (t: number) =>
      closed
        ? 1 + 0.42 * Math.sin(t * waves * 2 + phase)
        : (1.12 - lift * t) * (1 + 0.22 * Math.sin(t * waves + phase));

    for (let pass = 0; pass < (this.ink ? 1 : 2); pass++) {
      const stray = this.ink ? 0 : 0.0042 / this.zoom;
      const dx = this.jitter(stray);
      const dy = this.jitter(stray);
      const left: Point[] = [];
      const right: Point[] = [];
      line.forEach(([x, y], k) => {
        const t = k / last;
        const [x0, y0] = line[closed ? (k - 1 + last) % last : Math.max(0, k - 1)]!;
        const [x1, y1] = line[closed ? (k + 1) % last : Math.min(last, k + 1)]!;
        const length = Math.hypot(x1 - x0, y1 - y0) || 1;
        const out = half * swell(t) * (t > skipFrom && t < skipTo ? 0.12 : 1);
        const nx = -(y1 - y0) / length * out;
        const ny = (x1 - x0) / length * out;
        left.push([x + dx + nx, y + dy + ny]);
        right.push([x + dx - nx, y + dy - ny]);
      });
      ctx.fillStyle = this.ink ? rgba(colour, strength) : `rgba(62,58,64,${(0.72 - 0.3 * pass) * strength})`;
      ctx.beginPath();
      left.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      for (const [x, y] of right.reverse()) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  /** A single hair or bristle. `bend` turns its tip. */
  hair(
    x: number, y: number, angle: number, length: number, colour = INK, weight = 0.7, bend = 0, strength = 0.85,
  ): void {
    const { ctx } = this;
    ctx.strokeStyle = this.ink ? rgba(colour, strength) : `rgba(66,62,68,${0.6 * strength})`;
    ctx.lineWidth = 0.0062 * weight / this.zoom;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(angle) * length * 0.55,
      y + Math.sin(angle) * length * 0.55,
      x + Math.cos(angle + bend) * length,
      y + Math.sin(angle + bend) * length,
    );
    ctx.stroke();
  }

  /** Rub an area out, back to bare paper. */
  clear(path: Path2D): void {
    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.fill(path);
    ctx.restore();
  }

  /** One solid shape in front of the rest: rubbed clear, washed, rounded, outlined. Returns it, for details on top. */
  solid(points: readonly Point[], colour: string, { weight = 1, shade = 0.02, strength = 0.9 }: SolidStyle = {}): Area {
    const outline = area(points);
    this.clear(outline);
    this.tint(outline, colour, strength);
    if (shade) this.round(outline, colour, shade);
    if (weight) this.stroke(points, weight, INK, 0.9, { closed: true });
    return outline;
  }

  /** A solid oval. */
  ball(
    x: number, y: number, rx: number, ry: number, colour: string,
    { turn = 0, ...style }: SolidStyle & { turn?: number } = {},
  ): Area {
    const points = Array.from({ length: 10 }, (_, k): Point => {
      const t = k / 10 * 2 * Math.PI;
      const a = Math.cos(t) * rx;
      const b = Math.sin(t) * ry;
      return [x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn)];
    });
    return this.solid(points, colour, { shade: Math.min(rx, ry) * this.zoom * 0.7, ...style });
  }

  /** A flat dab of colour, for spots too small for the full treatment. A pale one shows as bare paper in pencil. */
  dab(path: Path2D, colour: string, strength = 0.95): void {
    const darkness = dark(colour);
    if (!this.ink && darkness <= 0.16) {
      this.clear(path);
      return;
    }
    this.ctx.fillStyle = this.ink ? rgba(colour, strength) : `rgba(66,62,68,${darkness ** 1.4 * 0.72 * strength})`;
    this.ctx.fill(path);
  }

  shine(path: Path2D, strength = 0.55): void {
    if (!this.ink) {
      this.clear(path);
      return;
    }
    this.ctx.fillStyle = `rgba(255,253,246,${strength})`;
    this.ctx.fill(path);
  }

  /** Soft colour let into wet paper. `onPaint` keeps it to what is already painted. */
  mist(x: number, y: number, rx: number, ry: number, colour: string, strength: number, onPaint = false): void {
    const { ctx } = this;
    const tone = this.ink ? colour : '#5a5458';
    const alpha = this.ink ? strength : strength * 0.42;
    ctx.save();
    if (onPaint) ctx.globalCompositeOperation = 'source-atop';
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    cloud.addColorStop(0, rgba(tone, alpha));
    cloud.addColorStop(0.55, rgba(tone, alpha * 0.55));
    cloud.addColorStop(1, rgba(tone, 0));
    ctx.fillStyle = cloud;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
}
