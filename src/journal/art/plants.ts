// The meadow's plants, in the pen and wash of the insects (pen.ts). Scenery: they follow the season of a northern Illinois
// and southern Wisconsin prairie, but carry no data. Every seed is another plant: another height, lean and number of heads,
// some in bud, some spent.
//
// Units: the ground is y = 0, the plant's top about y = 1, and x runs from -0.42 to 0.42.

import { type Box, ell, mix, Pen, type Point, rgba, smooth } from './pen.ts';

/** Drawn here, by drawPlant. */
export type GrowingKind =
  | 'straw' | 'shoots' | 'violet'
  | 'grass' | 'shootingstar' | 'alexanders' | 'phlox' | 'lupine' | 'spiderwort' | 'palecone' | 'milkweed'
  | 'coneflower' | 'bergamot' | 'susan' | 'compass' | 'blazingstar' | 'bigbluestem'
  | 'goldenrod' | 'aster' | 'copper' | 'pods' | 'seedhead' | 'stalks'
  | 'tuft' | 'drytuft';
/** What still stands above the snow. Drawn in hides.ts, which loads only in winter. */
export type WinterPlantKind = 'bluestem' | 'snowcap' | 'twigs';
export type PlantKind = GrowingKind | WinterPlantKind;

const { PI, sin, cos, min, max, abs, sqrt, hypot, atan2, round, floor } = Math;

const INK = '#2a2523';
const SHADOW = '#2a2036';
const PAPER = '#fffaf0';
/** The sheet every plant is drawn on. */
export const PLANT_BOX: Box = { x: -0.42, y: -0.02, w: 0.84, h: 1.06 };
export const PLANT_PIXELS = 560;
/** Weight of the pen on a plant as tall as an insect's drawing. */
export const PLANT_NIB = 0.42;

const SIDES = [-1, 1] as const;
/** Up is a quarter turn from the x axis. */
const UP = PI / 2;
/** The angle between neighboring seeds in a head, near enough. */
const SPIRAL = 2.4;

/** Leaves up a stem take turns: left, right, left. */
const turn = (k: number) => (k % 2 ? 1 : -1);
/** An angle above the ground, measured on the right (side 1) or mirrored to the left (side -1). */
const toSide = (side: number, angle: number) => (side > 0 ? angle : PI - angle);

/** A smooth line through points (Catmull-Rom), as many short steps. Closed: back to the start. */
function trace(points: readonly Point[], closed: boolean): Point[] {
  const steps = 5;
  const n = points.length;
  const at = (i: number) => points[closed ? (i + n) % n : max(0, min(n - 1, i))]!;
  const out: Point[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const before = at(i - 1);
    const from = at(i);
    const to = at(i + 1);
    const after = at(i + 2);
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const along = (axis: 0 | 1) => 0.5 * (
        2 * from[axis] + (to[axis] - before[axis]) * t
        + (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis]) * t2
        + (3 * from[axis] - before[axis] - 3 * to[axis] + after[axis]) * t3
      );
      out.push([along(0), along(1)]);
    }
  }
  out.push(at(closed ? 0 : n - 1));
  return out;
}

/** How wide a leaf or petal is, from its base (0) to its tip (1). */
const FORMS = {
  lance: (t: number) => sin(PI * t ** 0.72) ** 0.9,
  ovate: (t: number) => sin(PI * t ** 0.55) ** 0.85,
  blunt: (t: number) => (1 - abs(2 * t - 1) ** 3.2) ** 0.55,
  blade: (t: number) => min(1, 0.55 + t * 3) * (1 - t) ** 0.55,
  spoon: (t: number) => (t < 0.66 ? 0.3 + 0.7 * sin(PI / 2 * t / 0.66) : sqrt(max(0, 1 - ((t - 0.66) / 0.34) ** 2))),
  ray: (t: number) => (t < 0.8 ? 0.45 + 0.55 * sin(PI / 2 * t / 0.8) : sqrt(max(0, 1 - ((t - 0.8) / 0.2) ** 2 * 0.8))),
};

interface StrokeLook {
  colour?: string;
  strength?: number;
  closed?: boolean;
  /** How likely the line is to break once. */
  gap?: number;
  /** How far the pen lifts towards the far end: 0 not at all, 1 to a hair. */
  lift?: number;
}

interface ShapeLook {
  /** Of the wash. */
  strength?: number;
  /** Colour of the outline. */
  line?: string;
  lineStrength?: number;
  gap?: number;
  /** Rub out what lies behind first. */
  clear?: boolean;
  /** Palest at the top rather than at the foot. Left out: by chance. */
  up?: boolean;
}

interface LeafLook extends Omit<ShapeLook, 'up'> {
  form?: keyof typeof FORMS;
  /** How far it curls on the way, in radians. */
  bend?: number;
  /** Weight of the midrib; 0 for none. */
  rib?: number;
  /** Pairs of side veins. */
  veins?: number;
  /** Weight of the outline. */
  weight?: number;
  /** Depth of a toothed edge. */
  teeth?: number;
  /** Darkness of the lower half. */
  shade?: number;
}

interface StemLook {
  /** Height of its foot. */
  foot?: number;
  /** How far the middle swings out. */
  bow?: number;
  /** 1 leans evenly; higher keeps the foot upright and leans at the top. */
  curve?: number;
  weight?: number;
}

interface Stem {
  /** The point a share t of the way up. */
  at(t: number): Point;
  /** The stem's direction there. */
  angle(t: number): number;
}

/** A leaf's midrib, base to tip. */
interface Leaf {
  mid: Point[];
  tip: Point;
}

/** The Pen, with a hand that presses and lifts, lets some outlines break, and never lays the wash quite on the line. */
export class Brush extends Pen {
  /** How far this plant's washes miss their outlines. */
  private readonly slip: Point;

  constructor(seed: number, nib: number) {
    super(PLANT_BOX, PLANT_PIXELS, true, seed, nib);
    this.slip = [this.jitter(0.0045) + 0.002, -0.003 + this.jitter(0.003)];
  }

  between(a: number, b: number): number {
    return a + this.random() * (b - a);
  }

  /** A whole number from a to b, both included. */
  count(a: number, b: number): number {
    return floor(this.between(a, b + 1));
  }

  pick<T>(list: readonly T[]): T {
    return list[floor(this.random() * list.length)]!;
  }

  odds(chance: number): boolean {
    return this.random() < chance;
  }

  /** A pen stroke, thick and thin along its length. It is a filled shape, since a canvas line has only one width. */
  stroke(points: readonly Point[], weight = 1, look: StrokeLook = {}): void {
    const { colour = INK, strength = 0.88, closed = false, gap = 0.15, lift = 0.75 } = look;
    const { ctx } = this;
    const path = trace(points, closed);
    const last = path.length - 1;
    const waves = this.between(3, 8);
    const phase = this.random() * 6;
    const half = 0.00475 * weight * this.nib;
    const breakFrom = this.odds(gap) ? this.between(0.12, 0.72) : 2;
    const breakTo = breakFrom + this.between(0.07, 0.16);
    let left: Point[] = [];
    let right: Point[] = [];
    const fill = () => {
      if (left.length > 1) {
        ctx.beginPath();
        ctx.moveTo(...left[0]!);
        for (const p of left) ctx.lineTo(...p);
        for (const p of right.reverse()) ctx.lineTo(...p);
        ctx.closePath();
        ctx.fill();
      }
      left = [];
      right = [];
    };
    ctx.fillStyle = rgba(colour, strength);
    path.forEach(([x, y], k) => {
      const t = k / last;
      if (t > breakFrom && t < breakTo) return fill();
      const [x0, y0] = path[max(0, k - 1)]!;
      const [x1, y1] = path[min(last, k + 1)]!;
      const length = hypot(x1 - x0, y1 - y0) || 1;
      const press = closed
        ? 1 + 0.5 * sin(t * waves + phase)
        : (1.15 - lift * t) * (1 + 0.3 * sin(t * waves * 1.6 + phase));
      const m = half * press;
      const nx = -(y1 - y0) / length * m;
      const ny = (x1 - x0) / length * m;
      left.push([x + nx, y + ny]);
      right.push([x - nx, y - ny]);
    });
    fill();
  }

  /** Watercolour in the shape through `points`: pale at one end, pooled and dark at the other, with a dried edge. */
  tint(path: Path2D, points: readonly Point[], colour: string, strength = 0.84, up = this.odds(0.7)): void {
    const { ctx } = this;
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const [x0, x1, y0, y1] = [min(...xs), max(...xs), min(...ys), max(...ys)];
    const size = max(x1 - x0, y1 - y0);
    // No two washes from one pan match: a little warmer, or a little cooler.
    const drift = this.jitter(0.13);
    const tone = drift > 0 ? mix(colour, '#fff3c4', drift) : mix(colour, '#3f5a78', -drift);
    const pool = up ? ctx.createLinearGradient(x0, y1, x1, y0) : ctx.createLinearGradient(x0, y0, x1, y1);
    pool.addColorStop(0, rgba(mix(tone, PAPER, 0.34), strength * 0.86));
    pool.addColorStop(0.45, rgba(tone, strength));
    pool.addColorStop(1, rgba(mix(tone, SHADOW, 0.24), strength));
    ctx.save();
    ctx.translate(...this.slip);
    ctx.fillStyle = pool;
    ctx.fill(path);
    if (size > 0.09) {
      // A bloom, where a wetter drop pushed the pigment out.
      const x = this.between(x0, x1);
      const y = this.between(y0, y1);
      const r = size * this.between(0.25, 0.45);
      const bloom = ctx.createRadialGradient(x, y, 0, x, y, r);
      bloom.addColorStop(0, rgba(mix(tone, PAPER, 0.6), 0.42));
      bloom.addColorStop(0.8, rgba(mix(tone, PAPER, 0.4), 0.12));
      bloom.addColorStop(1, rgba(tone, 0));
      ctx.fillStyle = bloom;
      ctx.fill(path);
    }
    ctx.strokeStyle = rgba(mix(tone, SHADOW, 0.4), 0.32 * strength);
    ctx.lineWidth = 0.007 * this.nib / PLANT_NIB;
    ctx.stroke(path);
    ctx.restore();
  }

  /** One shape in front of what is already there: rubbed clear, washed, outlined. */
  shape(points: readonly Point[], colour: string, weight = 1, look: ShapeLook = {}): void {
    const { strength = 0.84, line = INK, lineStrength = 0.85, gap = 0.15, clear = true, up } = look;
    const path = smooth(points);
    if (clear) {
      // Rubs only as hard as the last colour used was strong, so a trace of what lies behind can show through.
      this.ctx.save();
      this.ctx.globalCompositeOperation = 'destination-out';
      this.ctx.fill(path);
      this.ctx.restore();
    }
    this.tint(path, points, colour, strength, up);
    if (weight) this.stroke(points, weight, { colour: line, strength: lineStrength, closed: true, gap });
  }

  /** A leaf, blade or petal, from its base at (x, y). */
  leaf(x: number, y: number, angle: number, length: number, halfWidth: number, colour: string, look: LeafLook = {}): Leaf {
    const {
      form = 'lance', bend = 0, rib = 0.7, veins = 0, weight = 1, line = INK, lineStrength, strength, teeth = 0, shade = 0.2, gap,
      clear,
    } = look;
    const n = max(5, min(9, round(length * 26)));
    const mid: Point[] = [[x, y]];
    const left: Point[] = [];
    const right: Point[] = [];
    let tip: Point = [x, y];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const way = angle + bend * t;
      const tooth = teeth ? 1 + (k % 2 ? teeth : -teeth) : 1;
      const half = halfWidth * FORMS[form](t) * tooth * (k === 0 ? 0.5 : 1);
      const [px, py] = tip;
      left.push([px - sin(way) * half, py + cos(way) * half]);
      right.push([px + sin(way) * half, py - cos(way) * half]);
      const next = angle + bend * ((k + 1) / n);
      tip = [px + cos(next) * length / n, py + sin(next) * length / n];
      mid.push(tip);
    }
    this.shape([...left, tip, ...[...right].reverse()], colour, weight, { line, lineStrength, strength, gap, clear });
    if (shade) {
      const low = cos(angle) >= 0 ? right : left;
      this.ctx.fillStyle = rgba(mix(colour, '#24304a', 0.55), shade);
      this.ctx.save();
      this.ctx.translate(...this.slip);
      this.ctx.fill(smooth([...mid, ...low.slice(1).reverse()]));
      this.ctx.restore();
    }
    if (rib) this.stroke(mid.slice(0, n), rib, { colour: line, strength: 0.7, gap: 0.25 });
    for (let k = 1; k <= veins; k++) {
      for (const edge of [left, right]) {
        const root = floor(k / (veins + 1) * 0.86 * n);
        const [mx, my] = mid[root]!;
        const [ex, ey] = edge[min(n - 1, root + 2)]!;
        const vein: Point[] = [[mx, my], [(mx + ex) / 2, (my + ey) / 2 + 0.002], [mx + (ex - mx) * 0.86, my + (ey - my) * 0.86]];
        this.stroke(vein, 0.42, { colour: line, strength: 0.55, gap: 0 });
      }
    }
    return { mid, tip };
  }

  /** A stem from the ground up, leaning `lean` to the side at its top. */
  stem(x: number, lean: number, height: number, colour: string, width = 0.011, look: StemLook = {}): Stem {
    const { foot = 0, bow = this.jitter(0.03), curve = 1.5, weight = 1.25 } = look;
    const at = (t: number): Point => [x + lean * t ** curve + bow * sin(PI * t), foot + height * t];
    const angle = (t: number) => {
      const [x0, y0] = at(max(0, t - 0.02));
      const [x1, y1] = at(min(1, t + 0.02));
      return atan2(y1 - y0, x1 - x0);
    };
    const edge = (side: number) => [0, 0.2, 0.4, 0.6, 0.8, 1].map((t): Point => {
      const [sx, sy] = at(t);
      return [sx + width * (1 - 0.45 * t) * side, sy];
    });
    const left = edge(-1);
    const right = edge(1);
    this.shape([...left, ...[...right].reverse()], colour, 0, { up: true });
    this.stroke(right, weight, { gap: 0.12, lift: 0.5 });
    // A thread of a stem gets one line; two would fill it in.
    if (width > 0.006) this.stroke(left, weight * 0.6, { strength: 0.7, gap: 0.5, lift: 0.4 });
    return { at, angle };
  }

  /** Colour with no edge at all, let go into wet paper. */
  mist(x: number, y: number, rx: number, ry: number, colour: string, strength: number): void {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    cloud.addColorStop(0, rgba(colour, strength));
    cloud.addColorStop(0.55, rgba(colour, strength * 0.6));
    cloud.addColorStop(1, rgba(colour, 0));
    ctx.fillStyle = cloud;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  /** A dab with a thin edge, for florets, buds and seeds too small for the full treatment. */
  dab(path: Path2D, colour: string, strength = 0.9, weight = 0.5, line = INK, lineStrength = 0.65): void {
    const { ctx } = this;
    ctx.fillStyle = rgba(colour, strength);
    ctx.fill(path);
    if (!weight) return;
    ctx.strokeStyle = rgba(line, lineStrength);
    ctx.lineWidth = 0.0095 * weight * this.nib * this.between(0.6, 1.35);
    ctx.stroke(path);
  }

  /** One quick hair of the pen. */
  flick(x: number, y: number, angle: number, length: number, colour: string, weight = 0.6, strength = 0.8, bend = 0): void {
    const { ctx } = this;
    const tip = angle + bend;
    ctx.strokeStyle = rgba(colour, strength);
    ctx.lineWidth = 0.0095 * weight * this.nib;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + cos(angle) * length * 0.55, y + sin(angle) * length * 0.55, x + cos(tip) * length, y + sin(tip) * length,
    );
    ctx.stroke();
  }

  /** A few blades and a stain at the foot of a plant, so that no stem ends on bare paper. */
  foot(greens: readonly string[], blades: number, wide: number, high: number): void {
    this.mist(0, 0.012, wide * 1.7, 0.045, mix(greens[0]!, '#8a7348', 0.45), 0.5);
    for (let k = 0; k < blades; k++) {
      const x = this.jitter(wide);
      const angle = UP - x * 3.2 + this.jitter(0.35);
      this.leaf(x, -0.004, angle, high * this.between(0.5, 1.15), 0.0055, this.pick(greens), {
        form: 'blade', bend: -x * 3 + this.jitter(0.5), rib: 0, weight: 0.75, shade: 0, clear: false,
      });
    }
  }

  /** Let whatever reaches the paper's edge fade there, not stop. */
  fadeSides(): void {
    const { ctx, box } = this;
    const fade = ctx.createLinearGradient(box.x, 0, box.x + box.w, 0);
    for (const [at, strength] of [[0, 0], [0.05, 1], [0.95, 1], [1, 0]] as const) {
      fade.addColorStop(at, `rgba(0,0,0,${strength})`);
    }
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.globalCompositeOperation = 'source-over';
  }
}

const GREEN = ['#8fb060', '#7ea355', '#a9bf6c', '#6d9455'] as const;
const SPRING_GREEN = ['#a8c766', '#bcd07a', '#8fb95c', '#c9d58a'] as const;
const TAN = ['#d9bd82', '#c7a566', '#e6d3a4', '#b8925a'] as const;
const COPPER = ['#c4743c', '#a9542f', '#d99a5a', '#8f4a34', '#e0b47a'] as const;

// ---- parts that several plants share ----

interface GrassLook {
  /** Middle and half-width of the foot. */
  x?: number;
  spread: number;
  /** How far the outer blades lean out. */
  fan?: number;
  shortest: number;
  longest: number;
  halfWidth: number;
  droop?: number;
}

/** Grass from a tight foot. The blades behind go first, thin and pale. */
function blades(pen: Brush, count: number, colours: readonly string[], look: GrassLook): void {
  const { x: middle = 0, spread, fan = 1.6, shortest, longest, halfWidth, droop = 1.1 } = look;
  for (let k = 0; k < count; k++) {
    const x = pen.jitter(spread);
    const near = k / count;
    const angle = UP - x / spread * fan * 0.32 + pen.jitter(0.16);
    const length = pen.between(shortest, longest) * (1 - 0.25 * abs(x) / spread);
    const inward = cos(angle) >= 0 ? -1 : 1;
    pen.leaf(middle + x, -0.006, angle, length, halfWidth * pen.between(0.7, 1.25), pen.pick(colours), {
      form: 'blade',
      bend: inward * pen.between(0.15, 1) * droop,
      rib: near > 0.5 && pen.odds(0.5) ? 0.4 : 0,
      weight: 0.85 * (0.65 + 0.5 * near),
      shade: near > 0.4 ? 0.16 : 0,
      strength: 0.72 + 0.14 * near,
      clear: near > 0.35,
    });
  }
}

/** A flowering stalk of early grass. */
function seedStalk(pen: Brush, x: number, lean: number, height: number): void {
  const stem = pen.stem(x, lean, height, '#a9b46c', 0.0045, { weight: 0.9 });
  for (let k = 0; k < 11; k++) {
    const t = 0.72 + k * 0.027;
    const [sx, sy] = stem.at(t);
    const angle = stem.angle(t) - turn(k) * 0.5;
    pen.leaf(sx, sy, angle, 0.035, 0.0055, pen.pick(['#bdb878', '#a7ad68', '#c9b98a']), { rib: 0, weight: 0.55, shade: 0 });
  }
}

interface DaisyLook {
  count: number;
  rays: readonly string[];
  /** 0: the rays lie flat; 1: they hang. */
  droop: number;
  /** Half-width of a ray, in ray lengths. */
  wide: number;
  /** How round the head looks: 1 from straight above, less from the side. */
  squash: number;
  weight: number;
  line: string;
}

/** A daisy head seen a little from above. `middle` draws its disk or cone. */
function daisy(pen: Brush, x: number, y: number, r: number, look: DaisyLook, middle: () => void): void {
  const { count, rays, droop, wide, squash, weight, line } = look;
  const ray = (a: number) => {
    pen.random(); // decides nothing, but every later number depends on it
    const c = cos(a);
    const s = sin(a) * squash;
    const reach = r * pen.between(0.86, 1.1);
    const endX = c * reach;
    const endY = s * reach - droop * r * (0.55 + 0.4 * abs(c));
    const angle = atan2(endY + droop * r * 0.75 * abs(c), endX);
    // Rays that point at us or away look shorter.
    const foreshortened = 1 - 0.28 * abs(sin(a)) * (1 - droop);
    const curl = droop * 1.15 * (c >= 0 ? -1 : 1) * abs(c) ** 0.5;
    const length = hypot(endX, endY) * foreshortened;
    const { mid } = pen.leaf(
      x + c * r * 0.16, y + s * r * 0.2, angle - curl * 0.1, length, r * wide * pen.between(0.85, 1.15), pen.pick(rays),
      { form: 'ray', bend: curl + pen.jitter(0.15), rib: 0, weight, line, shade: 0.1 },
    );
    pen.stroke(mid.slice(1, -1), 0.38, { colour: line, strength: 0.5, gap: 0 });
  };
  const angles = Array.from({ length: count }, (_, k) => (k + pen.jitter(0.28)) / count * 2 * PI);
  const front = angles.filter((a) => sin(a) < 0);
  angles.filter((a) => sin(a) >= 0).sort((a, b) => abs(cos(b)) - abs(cos(a))).forEach(ray);
  // Hanging rays start under the cone, so it is drawn again over their roots.
  if (droop >= 0.5) middle();
  front.forEach(ray);
  middle();
}

/** The spiny cone of a coneflower. */
function cone(pen: Brush, x: number, y: number, rx: number, ry: number, colour: string, tips: string, spines = 44): void {
  const outline: Point[] = [
    [x - rx, y - ry * 0.1], [x - rx * 0.82, y + ry * 0.55], [x - rx * 0.35, y + ry], [x + rx * 0.35, y + ry * 1.02],
    [x + rx * 0.85, y + ry * 0.5], [x + rx, y - ry * 0.12], [x + rx * 0.55, y - ry * 0.5], [x - rx * 0.55, y - ry * 0.5],
  ];
  pen.shape(outline, colour, 1.1, { gap: 0.05, up: true });
  for (let k = 0; k < spines; k++) {
    const out = sqrt((k + 0.5) / spines);
    const a = k * SPIRAL;
    const px = x + cos(a) * rx * out * 0.92;
    const py = y + ry * 0.22 + sin(a) * ry * 0.72 * out;
    const angle = atan2(py - y + ry * 0.7, px - x);
    const lit = k % 3 > 0;
    pen.flick(px, py, angle, rx * 0.3, lit ? tips : mix(colour, '#1b1010', 0.62), lit ? 0.95 : 0.8, 0.9);
  }
}

/** Two leaves from one joint of a stem, `rise` above level. */
function leafPair(
  pen: Brush, stem: Stem, t: number, length: number, halfWidth: number, colour: string, look: LeafLook = {}, rise = 0.5,
): void {
  const [x, y] = stem.at(t);
  for (const side of pen.odds(0.5) ? [-1, 1] : [1, -1]) {
    const l = length * pen.between(0.88, 1.1);
    const angle = rise + pen.jitter(0.14);
    const base = y + pen.jitter(0.004);
    pen.leaf(x, base, toSide(side, angle), l, halfWidth, colour, { bend: -side * pen.between(0.15, 0.7), ...look });
  }
}

/** One globe of common milkweed: small crowned flowers, those at the rim hanging back. */
function milkweedGlobe(pen: Brush, x: number, y: number, r: number): void {
  const { ctx } = pen;
  const pinks = ['#d79fc0', '#c987b0', '#e4b8cf', '#b97ba6', '#ecccd9'];
  const line = '#4d2a42';
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = 0.9;
  ctx.fill(ell(x, y, r * 0.86, r * 0.8));
  ctx.restore();
  pen.mist(x, y, r * 1.25, r * 1.15, '#c78fb2', 0.8);
  const n = 26;
  for (let k = n - 1; k >= 0; k--) {
    const a = k * SPIRAL + 0.4;
    const out = sqrt((k + 0.4) / n);
    const fx = x + cos(a) * out * r;
    const fy = y + sin(a) * out * r * 0.93;
    const size = r * 0.235;
    const phase = pen.random() * 6;
    const colour = mix(pen.pick(pinks), '#8a5a8a', max(0, -sin(a) * out) * 0.35);
    if (out > 0.55) pen.flick(x + cos(a) * r * 0.45, y + sin(a) * r * 0.42, a, r * out * 0.5, '#8a7a5a', 0.6, 0.7);
    const star = Array.from({ length: 10 }, (_, i): Point => {
      const b = phase + i * 0.628;
      const arm = i % 2 ? size * 0.55 : size;
      return [fx + cos(b) * arm, fy + sin(b) * arm];
    });
    pen.dab(smooth(star), colour, 0.95, 0.62, line, 0.75);
    pen.dab(ell(fx, fy, size * 0.34, size * 0.3), '#f6e3ea', 0.9, 0.35, line, 0.6);
  }
}

interface PlumeLook {
  /** Length of the lowest branches. */
  reach: number;
  branches: number;
  /** The way the very top nods. */
  side: number;
  dry?: boolean;
}

/** A goldenrod's top: branches that arch and carry their flowers on the upper side. Dry: the fluff left in fall. */
function plume(pen: Brush, stem: Stem, from: number, colours: readonly string[], look: PlumeLook): void {
  const { reach, branches, side: nod, dry = false } = look;
  for (let k = 0; k < branches; k++) {
    const u = k / (branches - 1);
    const top = u > 0.93;
    const [x, y] = stem.at(from + (1 - from) * u);
    const side = top ? nod : turn(k);
    const length = reach * (1 - u) ** 0.75 * pen.between(0.82, 1.12) + 0.035;
    const rise = top ? 1.1 : 0.75;
    const branch = Array.from({ length: 6 }, (_, i): Point => {
      const v = i / 5;
      return [x + side * length * v, y + length * rise * (v - 0.82 * v * v)];
    });
    if (!dry) {
      const above = branch.map(([a, b], i): Point => [a, b + 0.012 + 0.012 * sin(i / 5 * PI)]);
      const below = branch.map(([a, b]): Point => [a, b - 0.006]).reverse();
      const haze = [...above, ...below];
      pen.tint(smooth(haze), haze, colours[0]!, 0.6);
    }
    pen.stroke(branch, 0.9, { colour: dry ? '#6a5238' : '#6c7238', gap: 0 });

    const florets = round(length * 95) + 3;
    for (let i = 0; i < florets; i++) {
      const v = (i + 0.8) / florets;
      const joint = min(4, floor(v * 5));
      const f = v * 5 - joint;
      const [ax, ay] = branch[joint]!;
      const [bx, by] = branch[joint + 1]!;
      const fx = ax + (bx - ax) * f;
      const fy = ay + (by - ay) * f;
      const r = 0.0098 * (1.1 - 0.45 * v);
      const lift = pen.between(0.004, 0.014);
      if (dry) {
        for (let n = 0; n < 4; n++) pen.flick(fx, fy, UP + pen.jitter(1.3), 0.017, pen.pick(colours), 0.8, 0.9);
        pen.dab(ell(fx, fy + 0.004, 0.0045, 0.0045), colours[1]!, 0.8, 0.4);
        continue;
      }
      pen.dab(ell(fx, fy + lift, r, r * 0.95), pen.pick(colours), 0.95, 0.42, '#6a4c10', 0.55);
      if (i % 2) for (const n of [-1, 0, 1]) pen.flick(fx, fy + lift + r * 0.4, UP + n * 0.7, r * 0.95, '#c98e18', 0.55, 0.8);
    }
  }
}

/** Low, wide clumps that root the rest. Green 1 is June, 0 is November. */
function clump(pen: Brush, green: number): void {
  const colour = mix('#c0935a', '#93a65e', green);
  const dead = green > 0.5 ? TAN : [...TAN, '#b9753f', '#a96a40', '#cf9458'];
  pen.mist(0, 0.03, 0.41, 0.1, colour, 0.62);
  pen.mist(pen.jitter(0.12), 0.02, 0.25, 0.07, mix(colour, '#5a4630', 0.35), 0.4);
  for (let k = 0; k < 46; k++) {
    const near = k / 46;
    const x = ((k * 0.618) % 1 - 0.5) * 0.64;
    const angle = UP - x * 1.9 + pen.jitter(0.5);
    const inward = cos(angle) >= 0 ? -1 : 1;
    const alive = pen.random() < green * 0.92 + 0.02;
    const length = pen.between(0.16, 0.46) * (1 - 1.1 * abs(x));
    pen.leaf(x, -0.008 + (1 - near) * 0.03, angle, length, 0.0078, pen.pick(alive ? GREEN : dead), {
      form: 'blade',
      bend: inward * pen.between(0.2, 1.5),
      rib: 0,
      weight: 0.6 + 0.35 * near,
      shade: near > 0.6 ? 0.14 : 0,
      strength: 0.66 + 0.18 * near,
      clear: near > 0.5,
    });
  }
}

type Drawings<Kind extends string> = Record<Kind, (pen: Brush) => void>;

// ---- March and April ----

const EARLY: Drawings<'straw' | 'shoots' | 'violet'> = {
  /** Last year's grass, pressed flat by snow. */
  straw(pen) {
    pen.mist(0, 0.06, 0.4, 0.13, '#d3b67c', 0.5);
    for (let k = 0; k < 44; k++) {
      const side = pen.odds(0.62) ? 1 : -1;
      const near = k / 44;
      const x = pen.jitter(0.22) - side * 0.08;
      const angle = pen.between(0.12, 0.75) * (1 - 0.25 * near);
      const length = pen.between(0.2, 0.46) * (x * side > 0.1 ? 0.6 : 1);
      pen.leaf(x, pen.between(-0.005, 0.06) * (1 - near), toSide(side, angle), length, 0.0085, pen.pick(TAN), {
        form: 'blade', bend: -side * pen.between(0.5, 1.5), rib: 0, weight: 0.6 + 0.35 * near, shade: 0.1, strength: 0.72,
      });
    }
    // Stalks that stayed up, and some that snapped.
    for (let left = pen.count(2, 4); left > 0; left--) {
      const x = pen.jitter(0.13);
      const height = pen.between(0.45, 1);
      const lean = pen.jitter(0.26);
      const broken = pen.odds(0.45);
      const stalk = pen.stem(x, lean, height * (broken ? 0.55 : 1), '#b99a63', 0.008);
      if (broken) {
        const [ex, ey] = stalk.at(1);
        const side = lean > 0 ? 1 : -1;
        pen.stroke([[ex, ey], [ex + side * 0.1, ey - 0.02], [ex + side * 0.2, ey - 0.13]], 1.6, { colour: '#7a5f3c' });
        continue;
      }
      for (let k = 0; k < 7; k++) {
        const [sx, sy] = stalk.at(0.72 + k * 0.045);
        pen.flick(sx, sy, stalk.angle(0.9) + turn(k) * 0.6, 0.055, '#8a6a42', 1.1, 0.8, -turn(k) * 0.3);
      }
    }
  },

  /** The first green through the straw. */
  shoots(pen) {
    pen.mist(0, 0.05, 0.34, 0.12, '#c9ac72', 0.45);
    for (let k = 0; k < 16; k++) {
      const side = turn(k);
      const angle = pen.between(0.1, 0.7);
      pen.leaf(pen.jitter(0.18), 0.01, toSide(side, angle), pen.between(0.18, 0.36), 0.009, pen.pick(TAN), {
        form: 'blade', bend: -side * pen.between(0.4, 1.2), rib: 0, weight: 0.6, shade: 0, strength: 0.66,
      });
    }
    const tufts = pen.count(2, 4);
    for (let k = 0; k < tufts; k++) {
      blades(pen, pen.count(7, 11), SPRING_GREEN, {
        x: (k - (tufts - 1) / 2) * 0.17 + pen.jitter(0.04), spread: 0.055, fan: 1.3, shortest: 0.3,
        longest: k === 1 ? 0.98 : 0.72, halfWidth: 0.0135, droop: 0.7,
      });
    }
    if (!pen.odds(0.6)) return;
    // A red-tinged forb unrolling.
    const x = pen.jitter(0.2);
    const height = 0.3 + pen.random() * 0.2;
    const [ex, ey] = pen.stem(x, pen.jitter(0.05), height, '#a9804c', 0.011).at(1);
    for (let k = 0; k < 3; k++) {
      pen.leaf(
        ex, ey - k * 0.06, UP + (k - 1) * 0.5, 0.13, 0.022, k % 2 ? '#b98a78' : '#9fae68', { bend: (1 - k) * 0.4, shade: 0.1 },
      );
    }
  },

  /** Bird's-foot violet. */
  violet(pen) {
    pen.foot(SPRING_GREEN, 7, 0.2, 0.24);
    const greens = ['#8cb05c', '#7ba556', '#a2bf6a'];
    /** A leaf on its own stalk, cut into fingers like a bird's foot. */
    const birdsFoot = (x: number, angle: number, length: number) => {
      const stalk = pen.leaf(x, 0, angle, length, 0.008, '#94b464', { form: 'blade', rib: 0, bend: pen.jitter(0.3), shade: 0 });
      const [ex, ey] = stalk.mid.at(-2)!;
      const fingers = pen.count(5, 7);
      for (let k = 0; k < fingers; k++) {
        const out = k - (fingers - 1) / 2;
        pen.leaf(
          ex, ey, angle + out * 0.42, pen.between(0.12, 0.17), 0.0135, pen.pick(greens),
          { bend: out * -0.12, rib: 0.5, weight: 0.9 },
        );
      }
    };
    const leaves = pen.count(6, 8);
    for (let k = 0; k < leaves; k++) {
      const f = (k + 0.5) / leaves;
      birdsFoot((f - 0.5) * 0.1, PI * (0.9 - 0.8 * f) + pen.jitter(0.1), pen.between(0.22, 0.4));
    }

    const upper = ['#8a74c4', '#7a63b8', '#9c86d2'];
    const lower = ['#a48fd8', '#8f7ac9', '#b7a5e2'];
    const flowers = pen.count(3, 6);
    for (let k = 0; k < flowers; k++) {
      const f = k / (flowers - 1) - 0.5;
      const height = pen.between(0.56, 0.9);
      const [x, y] = pen.stem(f * 0.08, f * 0.5 + pen.jitter(0.04), height, '#a9b872', 0.0085, { curve: 1.2 }).at(1);
      const side = f + pen.jitter(0.2) >= 0 ? 1 : -1;
      if (pen.odds(0.18)) {
        // Still in bud.
        pen.leaf(x, y, -UP + side * 0.5, 0.09, 0.02, '#8a72b8', { rib: 0 });
        pen.leaf(x, y + 0.005, -UP + side * 0.4, 0.05, 0.013, '#8fb060', { rib: 0 });
        continue;
      }
      pen.stroke([[x, y], [x + side * 0.015, y + 0.025], [x + side * 0.03, y + 0.012]], 1.6, { colour: '#6d7a48' });
      const cx = x + side * 0.03;
      const r = pen.between(0.085, 0.105);
      for (const angle of [UP + 0.42, UP - 0.42]) {
        pen.leaf(cx, y, angle, r * 1.08, r * 0.4, pen.pick(upper), { form: 'spoon', rib: 0 });
      }
      for (const angle of [PI + 0.12, -0.12]) pen.leaf(cx, y, angle, r, r * 0.36, pen.pick(lower), { form: 'spoon', rib: 0.4 });
      pen.leaf(cx, y, -UP + pen.jitter(0.15), r * 1.12, r * 0.5, pen.pick(lower), { form: 'spoon', rib: 0 });
      // The lines that lead a bee in.
      for (const angle of [-0.25, 0, 0.25]) pen.flick(cx, y - 0.008, -UP + angle, r * 0.55, '#4d3a86', 0.7);
      pen.dab(ell(cx, y - 0.004, 0.014, 0.02), '#eaa02e', 1, 0.7);
    }
  },
};

// ---- May and June ----

const LATE_SPRING: Drawings<
  'grass' | 'shootingstar' | 'alexanders' | 'phlox' | 'lupine' | 'spiderwort' | 'palecone' | 'milkweed'
> = {
  grass(pen) {
    pen.mist(0, 0.02, 0.22, 0.06, '#9aa65e', 0.5);
    blades(pen, pen.count(26, 34), GREEN, { spread: 0.12, shortest: 0.42, longest: 1.02, halfWidth: 0.0095 });
    if (!pen.odds(0.55)) return;
    for (let left = pen.count(1, 3); left > 0; left--) seedStalk(pen, pen.jitter(0.06), pen.jitter(0.3), pen.between(0.78, 0.97));
  },

  shootingstar(pen) {
    pen.foot(GREEN, 6, 0.18, 0.16);
    const greens = ['#94b866', '#86ad5e', '#a8c477'];
    const pinks = ['#dc8fb6', '#e8b0c8', '#cf7aa8', '#f0cbd8'];
    const leaves = pen.count(6, 8);
    const stems = pen.odds(0.35) ? 2 : 1;
    for (let k = 0; k < leaves; k++) {
      const f = (k + 0.5) / leaves;
      const angle = PI * (0.93 - 0.86 * f);
      if (abs(f - 0.5) < 0.12 && stems > 1) continue; // room for the second stem
      pen.leaf((f - 0.5) * 0.07, 0, angle, pen.between(0.27, 0.36) * (1 - 0.15 * sin(angle)), 0.043, pen.pick(greens), {
        form: 'spoon', bend: (angle > UP ? 1 : -1) * pen.between(0.1, 0.45), veins: 3, weight: 1.05,
      });
    }

    for (let m = 0; m < stems; m++) {
      const foot = stems > 1 ? (m - 0.5) * 0.04 : 0;
      const lean = stems > 1 ? (m - 0.5) * 0.32 : pen.jitter(0.12);
      const [x, y] = pen.stem(foot, lean, pen.between(0.76, 0.86) - m * 0.14, '#b08f74', 0.0095).at(1);
      const flowers = pen.count(6, 10) - m * 2;
      // From -1 on the left to 1 on the right, the middle ones first.
      const places = Array.from({ length: flowers }, (_, k) => k / (flowers - 1) * 2 - 1).sort((a, b) => abs(a) - abs(b));
      for (const f of places) {
        const side = f >= 0 ? 1 : -1;
        const out = abs(f) * 0.19 + 0.022;
        const arch = 0.13 * (1 - 0.75 * f * f) + pen.jitter(0.015);
        const ex = x + side * out;
        const ey = y + arch - 0.06 - abs(f) * 0.06;
        const bud = pen.odds(0.16);
        const stalk: Point[] = [
          [x, y], [x + side * out * 0.45, y + arch * 0.95], [x + side * out * 0.88, y + arch * 0.75], [ex, ey],
        ];
        pen.stroke(stalk, 1.3, { colour: '#7c5a48', lift: 0.3, gap: 0 });
        if (bud) {
          pen.leaf(ex, ey, -UP, 0.055, 0.014, '#d99ab8', { form: 'ovate', rib: 0 });
          continue;
        }
        // Petals swept up and back, the beak pointing down.
        const tilt = side * (0.12 + abs(f) * 0.35);
        const down = -UP + tilt * 0.7;
        for (const a of [-0.75, 0.75, -0.38, 0.38, 0]) {
          pen.leaf(ex, ey, UP + a + tilt * 0.5 + pen.jitter(0.08), pen.between(0.075, 0.09), 0.0135, pen.pick(pinks), {
            bend: -a * 0.5, rib: 0, weight: 0.8, line: '#5a2a44',
          });
        }
        pen.dab(ell(ex, ey + 0.003, 0.0155, 0.009), '#f4e6b4', 1, 0.7);
        pen.leaf(ex, ey, down, 0.05, 0.0105, '#e8b83a', { form: 'ovate', rib: 0, weight: 0.8 });
        pen.flick(ex + cos(down) * 0.02, ey + sin(down) * 0.02, down, 0.036, '#6a2c3a', 1.7);
      }
      pen.dab(ell(x, y, 0.014, 0.01), '#8f9a5c', 1, 0.6);
    }
  },

  /** Golden Alexanders. */
  alexanders(pen) {
    pen.foot(GREEN, 7, 0.16, 0.2);
    const greens = ['#7da653', '#8fb35e', '#6b9650'];
    const yellows = ['#f3cf3a', '#e8b828', '#f8e06a', '#d9a524'];
    const threeLeaflets = (x: number, y: number, angle: number, length: number) => {
      for (const a of [-0.75, 0.75, 0]) {
        pen.leaf(x, y, angle + a, length * (a ? 0.82 : 1), length * 0.24, pen.pick(greens), {
          form: 'ovate', teeth: 0.13, veins: 2, bend: pen.jitter(0.3), rib: 0.55,
        });
      }
    };
    for (const side of SIDES) {
      const out = pen.between(0.12, 0.22);
      const height = pen.between(0.2, 0.32);
      pen.stroke([[0, 0], [side * out * 0.6, height * 0.7], [side * out, height]], 1.7, { colour: '#5f7a3c' });
      threeLeaflets(side * out, height, UP - side * 0.75, 0.15);
    }

    /** A flat umbel made of small umbels. */
    const umbel = (x: number, y: number, r: number) => {
      const n = round(r * 110) + 2;
      const clusters = Array.from({ length: n }, (_, k): Point => {
        const u = (k + 0.5) / n * 2 - 1;
        return [x + u * r, y + r * 0.62 + (k % 2 ? 0.02 : -0.006) - u * u * r * 0.24];
      });
      for (const [cx, cy] of clusters) {
        const spoke: Point[] = [[x, y], [(x + cx) / 2 + (cx - x) * 0.14, (y + cy) / 2 - 0.006], [cx, cy - 0.008]];
        pen.stroke(spoke, 0.85, { colour: '#6b8440', gap: 0 });
      }
      pen.mist(x, y + r * 0.6, r * 1.15, r * 0.32, '#f0cf3f', 0.55);
      for (const [cx, cy] of clusters) {
        for (let k = 0; k < 9; k++) {
          const a = k * SPIRAL;
          const out = sqrt(k / 9) * 0.0215;
          pen.dab(
            ell(cx + cos(a) * out, cy + sin(a) * out * 0.62, 0.0062, 0.0056), pen.pick(yellows), 0.95, 0.42, '#5d4a14', 0.6,
          );
        }
      }
    };

    const stems = pen.count(1, 3);
    for (let m = 0; m < stems; m++) {
      const f = stems > 1 ? m / (stems - 1) - 0.5 : 0;
      const stem = pen.stem(f * 0.06, f * 0.34 + pen.jitter(0.05), pen.between(0.7, 0.84) - abs(f) * 0.1, '#93aa5c', 0.011);
      const [x, y] = stem.at(1);
      const joints = [[pen.between(0.42, 0.5), turn(m)], [pen.between(0.64, 0.72), -turn(m)]] as const;
      for (const [t, side] of joints) {
        const [a, b] = stem.at(t);
        const end: Point = [a + side * 0.05, b + 0.04];
        pen.stroke([[a, b], end], 1.3, { colour: '#5f7a3c' });
        threeLeaflets(...end, UP - side * 0.9, 0.115 - (t > 0.6 ? 0.025 : 0));
      }
      const r = 0.115 + pen.jitter(0.015);
      const sideHead = pen.odds(0.65);
      let sideEnd: Point = [x, y];
      if (sideHead) {
        const side = pen.pick(SIDES);
        const [a, b] = stem.at(0.72);
        sideEnd = [a + side * 0.12, b + 0.11];
        pen.stroke([[a, b], [a + side * 0.07, b + 0.05], sideEnd], 1.4, { colour: '#6f8a44' });
      }
      umbel(x, y, r);
      if (sideHead) umbel(...sideEnd, 0.062);
    }
  },

  phlox(pen) {
    pen.foot(GREEN, 7, 0.15, 0.17);
    const palettes = [
      ['#e08fc0', '#d078b0', '#eba9d0'], ['#c98ad2', '#b878c6', '#dba8e0'], ['#ecb4d2', '#e39cc4', '#f4cfe0'],
    ] as const;
    const stems = pen.count(2, 4);
    for (let m = 0; m < stems; m++) {
      const f = m / (stems - 1) - 0.5;
      const height = pen.between(0.66, 0.86) - abs(f) * 0.12;
      const stem = pen.stem(f * 0.08, f * 0.4 + pen.jitter(0.04), height, '#94a862', 0.008);
      const [x, y] = stem.at(1);
      for (const t of [0.16, 0.32, 0.48, 0.63, 0.78]) {
        leafPair(pen, stem, t, 0.15 - t * 0.07, 0.0125, pen.pick(GREEN), { rib: 0.5 }, 0.75);
      }

      const colours = pen.pick(palettes);
      const flowers = pen.count(6, 10);
      const r = 0.078;
      for (let k = 0; k < 4; k++) {
        const a = UP + (k - 1.5) * 0.55;
        pen.stroke([[x, y], [x + cos(a) * 0.035, y + sin(a) * 0.05]], 1.1, { colour: '#7a6a50', gap: 0 });
      }
      // Twisted buds.
      for (let k = 0; k < 3; k++) {
        const a = UP + (k - 1) * 0.7 + pen.jitter(0.2);
        const bud = mix(colours[1], '#8a3a78', 0.3);
        pen.leaf(x + cos(a) * r * 0.7, y + 0.05 + sin(a) * r * 0.75, a, 0.045, 0.0085, bud, { rib: 0, weight: 0.7 });
      }
      for (let k = flowers - 1; k >= 0; k--) {
        const a = k * SPIRAL + m;
        const out = sqrt((k + 0.3) / flowers) * r;
        const cx = x + cos(a) * out * 1.25;
        const cy = y + 0.05 + sin(a) * out * 0.8;
        const size = pen.between(0.031, 0.038);
        const squash = pen.between(0.68, 0.95);
        const phase = pen.random() * 6;
        for (let i = 0; i < 5; i++) {
          const b = phase + i * 1.2566;
          const length = size * (squash + (1 - squash) * abs(cos(b)));
          pen.leaf(cx, cy, atan2(sin(b) * squash, cos(b)), length, size * 0.37, pen.pick(colours), {
            form: 'spoon', rib: 0, weight: 0.7, shade: 0, line: '#4d2444',
          });
        }
        pen.dab(ell(cx, cy, 0.0055, 0.005), '#8c2f78', 0.95, 0.4);
      }
    }
  },

  lupine(pen) {
    pen.foot(GREEN, 6, 0.16, 0.16);
    const greens = ['#83aa6c', '#74a068', '#98b97a'];
    const blues = ['#6f7fd0', '#8a8edb', '#7a68c4', '#a19be0'];
    const line = '#2e2a58';
    /** A leaf like an open hand. */
    const palm = (x: number, y: number, angle: number, length: number) => {
      const fingers = pen.count(7, 9);
      for (let k = 0; k < fingers; k++) {
        const a = (k + 0.5) / fingers * 5.2 - 2.6;
        pen.leaf(x, y, angle + a, length * (1 - 0.22 * abs(a) / 2.6), length * 0.13, pen.pick(greens), {
          form: 'spoon', rib: 0.5, weight: 0.85, bend: -a * 0.1,
        });
      }
      pen.dab(ell(x, y, 0.006, 0.006), '#c9d49a', 1, 0.5);
    };
    /** One pea flower: the banner above, the keel below. */
    const pea = (x: number, y: number, side: number, colour: string, facing: boolean) => {
      const banner: Point[] = [
        [x - 0.013, y + 0.002], [x - 0.011, y + 0.021], [x + 0.001, y + 0.027], [x + 0.013, y + 0.02], [x + 0.013, y + 0.001],
        [x, y - 0.002],
      ];
      const keel: Point[] = [
        [x - 0.013 * side, y + 0.006], [x + 0.004 * side, y + 0.011], [x + 0.017 * side, y + 0.001],
        [x + 0.011 * side, y - 0.012], [x - 0.007 * side, y - 0.01],
      ];
      pen.shape(banner, mix(colour, '#ffffff', facing ? 0.3 : 0.12), 0.7, { line });
      pen.shape(keel, colour, 0.7, { line });
    };

    const spikes = pen.count(1, 3);
    // Stalks first, their leaves last, so the flowers stand between.
    const stalks = ([[-1, 0.2, 0.23], [1, 0.28, 0.22], [-1, 0.42, 0.17], [1, 0.47, 0.13]] as const).map(([side, height, out]) => {
      const scale = pen.between(0.85, 1.12);
      const end: Point = [side * out * scale, height * scale];
      pen.stroke([[0, 0.02], [end[0] * 0.5, end[1] * 0.62], end], 1.5, { colour: '#64804a' });
      return { end, side };
    });

    for (let m = 0; m < spikes; m++) {
      const f = spikes > 1 ? m / (spikes - 1) - 0.5 : 0;
      const height = pen.between(0.84, 0.99) - abs(f) * 0.22;
      const stem = pen.stem(f * 0.05, f * 0.36 + pen.jitter(0.04), height, '#8fa56a', 0.011);
      const rings = 11;
      for (let k = 0; k < rings; k++) {
        const u = k / (rings - 1);
        const [x, y] = stem.at(0.5 + 0.5 * u);
        const r = 0.058 * (1 - u) ** 0.6 + 0.012;
        const bud = u > 0.72;
        const spent = u < 0.1 && pen.odds(0.5);
        for (const a of bud ? [-1, 1, 0] : [-1, 1, -0.55, 0.55, 0]) {
          const px = x + a * r;
          const py = y - abs(a) * 0.006 + pen.jitter(0.004);
          const colour = pen.pick(blues);
          if (bud) {
            pen.leaf(
              x, y, UP - a, 0.026 * (1.4 - u), 0.0065, mix(colour, '#9ab07a', 0.3),
              { form: 'ovate', rib: 0, weight: 0.6, shade: 0 },
            );
          } else if (spent) {
            pen.leaf(
              px * 0.6 + x * 0.4, py, a >= 0 ? 0.7 : PI - 0.7, 0.05, 0.008, '#a9bb74', { rib: 0, weight: 0.7 },
            ); // a young pod
          } else pea(px, py, a < 0 ? -1 : 1, colour, a === 0);
        }
      }
    }
    for (const { end, side } of stalks) palm(...end, UP - side * 0.7, 0.125);
  },

  spiderwort(pen) {
    pen.foot(GREEN, 6, 0.13, 0.17);
    const greens = ['#7fa57c', '#8fb27e', '#6f9877'];
    const petals = ['#7484dc', '#8a7fdc', '#6a76cf', '#9a96e6'];
    const stalk = '#7b6a78';
    const stems = pen.count(2, 4);
    for (let k = 0; k < 7; k++) {
      const side = turn(k);
      pen.leaf(pen.jitter(0.04), 0, UP - side * pen.between(0.2, 0.75), pen.between(0.4, 0.62), 0.0135, pen.pick(greens), {
        form: 'blade', bend: -side * pen.between(0.5, 1.6), rib: 0.6,
      });
    }
    const tops: Point[] = [];
    for (let m = 0; m < stems; m++) {
      const f = m / (stems - 1) - 0.5;
      const stem = pen.stem(f * 0.06, f * 0.42 + pen.jitter(0.03), pen.between(0.68, 0.9) - abs(f) * 0.12, '#8dab70', 0.0105);
      tops.push(stem.at(1));
      for (const [k, t] of [0.3, 0.55].entries()) {
        const [x, y] = stem.at(t);
        const side = turn(m + k);
        pen.leaf(x, y, UP - side * 0.55, pen.between(0.26, 0.34), 0.012, pen.pick(greens), {
          form: 'blade', bend: -side * pen.between(1.1, 1.9), rib: 0.6,
        });
        pen.dab(ell(x, y, 0.012, 0.008), '#a9b27a', 1, 0.7);
      }
    }

    for (const [x, y] of tops) {
      for (const side of SIDES) {
        pen.leaf(x, y, toSide(side, 0.5), pen.between(0.14, 0.2), 0.0105, pen.pick(greens), {
          form: 'blade', bend: -side * pen.between(0.7, 1.4), rib: 0.6,
        });
      }
      // Buds hang around the open flowers.
      for (let left = pen.count(4, 7); left > 0; left--) {
        const a = pen.jitter(1.3);
        const length = pen.between(0.045, 0.075);
        const ex = x + sin(a) * length;
        const ey = y + 0.012 - abs(a) * 0.035;
        pen.stroke([[x, y], [x + sin(a) * length * 0.6, y + 0.024], [ex, ey]], 0.9, { colour: stalk, gap: 0 });
        const colour = pen.pick(['#a7a878', '#93789a', '#8fa56a']);
        pen.leaf(ex, ey, -UP + a * 0.3, 0.03, 0.0095, colour, { form: 'ovate', rib: 0, weight: 0.8 });
      }
      const flowers = pen.count(1, 3);
      for (let k = 0; k < flowers; k++) {
        const cx = x + (k - (flowers - 1) / 2) * 0.085 + pen.jitter(0.008);
        const cy = y + 0.058 + (k % 2 ? 0.035 : 0) + pen.jitter(0.008);
        const r = pen.between(0.05, 0.06);
        const phase = UP + pen.jitter(0.5);
        pen.stroke([[x, y], [cx, cy]], 1, { colour: stalk, gap: 0 });
        for (let i = 0; i < 3; i++) {
          pen.leaf(
            cx, cy, phase + i * 2.094, r, r * 0.56, pen.pick(petals), { form: 'spoon', rib: 0.4, weight: 0.95, line: '#2c2a5c' },
          );
        }
        for (let i = 0; i < 6; i++) {
          const a = i * 1.047 + 0.3;
          const length = 0.016;
          pen.flick(cx, cy, a, length, '#4a3f98', 0.7);
          pen.dab(ell(cx + cos(a) * length, cy + sin(a) * length, 0.0048, 0.0036), '#f6cf3c', 1, 0.45);
        }
      }
    }
  },

  /** Pale purple coneflower. */
  palecone(pen) {
    pen.foot(GREEN, 7, 0.13, 0.15);
    for (let k = 0; k < 6; k++) {
      const side = turn(k);
      const x = pen.jitter(0.03);
      const angle = UP - side * pen.between(0.2, 0.8);
      pen.leaf(x, 0, angle, pen.between(0.26, 0.42), 0.019, pen.pick(['#83a55e', '#7a9c5a', '#97b36c']), {
        bend: -side * pen.between(0.1, 0.7), rib: 0.8,
      });
    }
    const rays = ['#dba3c6', '#cf8fba', '#e6bcd4', '#c583b0'];
    const stems = pen.count(1, 3);
    const tallest = pen.between(0.84, 0.93);
    for (let m = 0; m < stems; m++) {
      const f = stems > 1 ? m / (stems - 1) - 0.5 : 0;
      const height = tallest - m * pen.between(0.07, 0.16);
      const stem = pen.stem(f * 0.05, f * 0.5 + pen.jitter(0.07), height, '#93a565', 0.0085, { bow: pen.jitter(0.04) });
      const [x, y] = stem.at(1);
      const side = f < 0 ? -1 : 1;
      for (const [t, s] of [[0.2, -side], [0.34, side]] as const) {
        pen.leaf(...stem.at(t), UP - s * 0.5, 0.2 - t * 0.2, 0.012, '#86a660', { bend: -s * 0.4 });
      }
      if (m === stems - 1 && stems > 1 && pen.odds(0.45)) {
        // A young head, its rays still short.
        for (let k = 0; k < 9; k++) {
          pen.leaf(x, y, UP + (k - 4) * 0.28, 0.045, 0.006, k % 2 ? '#a9bb78' : '#d9a7bd', { rib: 0, weight: 0.7 });
        }
        cone(pen, x, y + 0.008, 0.03, 0.02, '#8f9a5a', '#5c5a34', 20);
        continue;
      }
      const r = pen.between(0.14, 0.165);
      const look = { count: pen.count(13, 17), rays, droop: 1.02, wide: 0.075, squash: 0.34, weight: 0.8, line: '#4a2440' };
      daisy(pen, x, y, r, look, () => cone(pen, x, y + 0.012, 0.045, 0.043, '#8a4630', '#d98a44'));
    }
  },

  /** Common milkweed in flower. */
  milkweed(pen) {
    pen.foot(GREEN, 8, 0.13, 0.15);
    const greens = ['#8fb072', '#80a468', '#9dba7e', '#74996a'];
    const buds = ['#b9b887', '#c9a0a0', '#a9b47c'];
    const stems = pen.odds(0.3) ? 2 : 1;
    for (let m = stems - 1; m >= 0; m--) {
      const second = m > 0;
      const way = pen.pick(SIDES);
      const lean = second ? way * 0.17 : pen.jitter(0.07);
      const height = pen.between(0.82, 0.9) * (second ? 0.68 : 1);
      const stem = pen.stem(second ? way * 0.09 : 0, lean, height, '#a3b07c', 0.0165 * (second ? 0.8 : 1), { weight: 1.4 });

      const pairs = second ? 5 : pen.count(6, 7);
      const joints = Array.from({ length: pairs }, (_, k) => 0.13 + 0.83 * (k / (pairs - 1)) ** 0.95);
      joints.forEach((t, k) => {
        const u = k / (pairs - 1);
        const length = (0.205 - 0.13 * max(0, u - 0.35) / 0.65) * (k ? 1 : 0.8) * (second ? 0.72 : 1);
        const look: LeafLook = { form: 'blunt', veins: 4, rib: 1, weight: 1.15, shade: 0.17 };
        leafPair(pen, stem, t, length, length * 0.27, pen.pick(greens), look, 0.28 + 0.6 * u);
      });

      // Globes on stalks from the upper leaf joints, tipping over with their weight. The top one (k = 0) comes last, in front.
      const globes = second ? 1 : pen.count(3, 5);
      for (let k = globes - 1; k >= 0; k--) {
        const top = k === 0;
        const side = top ? 0 : turn(k) * way;
        const [x, y] = stem.at(joints[pairs - 1 - min(3, Math.ceil(k / 2))]!);
        const r = (top ? 0.058 : pen.between(0.06, 0.072) * (1 - (k > 2 ? 0.12 : 0))) * (second ? 0.85 : 1);
        const cx = x + side * (r + 0.04) + (top ? pen.jitter(0.025) : 0);
        const cy = y + (top ? 0.058 : pen.between(0, 0.025) - (k > 2 ? 0.02 : 0));
        const inBud = top && pen.odds(0.55);
        const stalk: Point[] = [
          [x, y], [x + side * 0.025 + (top ? (cx - x) * 0.4 : 0), y + 0.045], [cx - side * r * 0.25, cy + (top ? 0 : r * 0.3)],
        ];
        pen.stroke(stalk, 1.8, { colour: '#7c8a58', gap: 0, lift: 0.3 });
        if (!inBud) {
          milkweedGlobe(pen, cx, cy, r);
          continue;
        }
        for (let i = 0; i < 20; i++) {
          const a = i * SPIRAL;
          const out = sqrt((19.5 - i) / 20) * r * 0.72;
          pen.dab(ell(cx + cos(a) * out, cy + sin(a) * out * 0.8, 0.0105, 0.0095), pen.pick(buds), 0.95, 0.7, '#4a3a34', 0.8);
        }
      }
    }
  },
};

// ---- July and August ----

const SUMMER: Drawings<'coneflower' | 'bergamot' | 'susan' | 'compass' | 'blazingstar' | 'bigbluestem'> = {
  /** Purple coneflower. */
  coneflower(pen) {
    pen.foot(GREEN, 7, 0.13, 0.15);
    const greens = ['#7fa356', '#6f974f', '#92b264'];
    const rays = ['#d27aae', '#c4649e', '#e093c0', '#b95894'];
    const stems = pen.count(2, 4);
    const tallest = pen.between(0.84, 0.92);
    for (const side of SIDES) {
      pen.leaf(side * 0.01, 0.02, UP - side * pen.between(0.75, 1), pen.between(0.24, 0.3), 0.052, pen.pick(greens), {
        form: 'ovate', veins: 4, teeth: 0.06, bend: -side * pen.between(0.2, 0.6),
      });
    }
    // The main stem (m = 0) comes last, in front of its side stems.
    for (let m = stems - 1; m >= 0; m--) {
      const main = m === 0;
      const side = turn(m);
      const pairOut = (m + 1) >> 1;
      const height = main ? tallest : tallest - pen.between(0.1, 0.2) * pairOut;
      const lean = main ? pen.jitter(0.05) : side * pen.between(0.18, 0.24) * (pairOut > 1 ? 0.55 : 1);
      const stem = pen.stem(main ? 0 : side * 0.02, lean, height, '#8ea060', 0.0105);
      const [x, y] = stem.at(1);
      const leaves = main ? [[0.25, 0.23, -1], [0.42, 0.19, 1], [0.6, 0.13, -1]] as const : [[0.42, 0.15, side]] as const;
      for (const [t, length, s] of leaves) {
        const [a, b] = stem.at(t);
        pen.leaf(a, b, UP - s * pen.between(0.65, 0.95), length, length * 0.21, pen.pick(greens), {
          form: 'ovate', veins: 3, bend: -s * pen.between(0.3, 0.8), teeth: 0.05,
        });
      }
      if (m === stems - 1 && pen.odds(0.5)) {
        // A young head, green and short-rayed.
        for (let k = 0; k < 11; k++) {
          pen.leaf(x, y, PI * (0.06 + 0.88 * k / 10), 0.055, 0.0095, k % 2 ? '#c9c98a' : '#dba0b8', { rib: 0, weight: 0.7 });
        }
        cone(pen, x, y + 0.012, 0.036, 0.026, '#7f9450', '#c9733a', 26);
        continue;
      }
      const r = pen.between(0.125, 0.145) * (main ? 1 : 0.9);
      const look = {
        count: pen.count(12, 15), rays, droop: pen.between(0.4, 0.62), wide: 0.15, squash: 0.45, weight: 0.95, line: '#4a1c3c',
      };
      daisy(pen, x, y, r, look, () => cone(pen, x, y + 0.012, 0.05, 0.042, '#a9502a', '#f0a03c', 50));
    }
  },

  /** Wild bergamot. */
  bergamot(pen) {
    pen.foot(GREEN, 7, 0.13, 0.15);
    const greens = ['#86a56c', '#7a9c64', '#98b27c'];
    const bracts = ['#b9c49a', '#cdb8cc', '#a3b583'];
    const lilacs = ['#c39be0', '#b088d4', '#d6b4ea', '#a678c8'];
    const stems = pen.count(1, 2);
    const tallest = pen.between(0.83, 0.91);
    /** A shaggy head: pale bracts, a button, and a ring of curved two-lipped tubes unless they have dropped. */
    const mop = (x: number, y: number, r: number, spent: boolean) => {
      for (const a of [0.35, PI - 0.35, -0.2, PI + 0.2]) {
        pen.leaf(x, y - 0.012, a, r * 0.8, r * 0.17, pen.pick(bracts), { bend: cos(a) < 0 ? 0.5 : -0.5, rib: 0.4, weight: 0.8 });
      }
      const button: Point[] = [
        [x - r * 0.36, y], [x - r * 0.2, y + r * 0.32], [x + r * 0.2, y + r * 0.34], [x + r * 0.36, y], [x, y - r * 0.2],
      ];
      pen.shape(button, spent ? '#8f7a62' : '#a7a07c', 0.9);
      if (spent) {
        for (let k = 0; k < 16; k++) {
          pen.dab(ell(x + pen.jitter(r * 0.28), y + r * 0.08 + pen.jitter(r * 0.18), 0.0055, 0.0055), '#8a745c', 0.9, 0.55);
        }
        return;
      }
      const tubes = 24;
      for (let k = 0; k < tubes; k++) {
        const f = ((k * 7) % tubes + 0.5) / tubes; // out of order, so that neighbors overlap both ways
        const a = PI * (1.12 - 1.24 * f) + pen.jitter(0.08);
        const side = cos(a) >= 0 ? 1 : -1;
        const length = r * pen.between(0.72, 1.08);
        const bx = x + cos(a) * r * 0.25;
        const by = y + 0.008 + sin(a) * r * 0.22;
        const { tip } = pen.leaf(bx, by, a + side * 0.22, length, r * 0.066, pen.pick(lilacs), {
          form: 'ray', bend: -side * pen.between(0.3, 0.9), rib: 0, weight: 0.72, shade: 0, line: '#4a2c62',
        });
        const out = a - side * 0.5;
        pen.flick(...tip, out - 0.5, r * 0.18, '#7a4f9c', 0.8);
        pen.flick(...tip, out + 0.5, r * 0.22, '#7a4f9c', 0.8);
      }
      for (let k = 0; k < 7; k++) {
        pen.dab(ell(x + pen.jitter(r * 0.22), y + r * 0.12 + pen.jitter(r * 0.12), 0.005, 0.005), '#8a6a9a', 0.9, 0.4);
      }
    };

    for (let m = stems - 1; m >= 0; m--) {
      const main = m === 0;
      const way = pen.pick(SIDES);
      const stem = pen.stem(
        main ? 0 : way * 0.06, main ? pen.jitter(0.05) : way * 0.2, tallest * (main ? 1 : 0.8), '#93a06a', 0.009,
      );
      const heads: [x: number, y: number, r: number][] = [[...stem.at(1), 0.094]];
      for (const [t, length] of [[0.2, 0.16], [0.34, 0.155], [0.48, 0.14]] as const) {
        leafPair(pen, stem, t, length, length * 0.17, pen.pick(greens), { form: 'ovate', veins: 2, teeth: 0.04 });
      }
      for (const [t, side] of main ? [[0.6, 1], [0.6, -1], [0.76, way]] as const : []) {
        if (pen.odds(0.2)) continue;
        const [a, b] = stem.at(t);
        const length = pen.between(0.14, 0.19);
        const end: Point = [a + side * length * 0.95, b + length * (t > 0.7 ? 0.75 : 1.05)];
        pen.stroke([[a, b], [a + side * length * 0.6, b + length * 0.4], end], 1.6, { colour: '#5f7046', lift: 0.3 });
        pen.leaf(
          a + side * length * 0.6, b + length * 0.42, toSide(side, 0.1), 0.075, 0.012, pen.pick(greens), { bend: -side * 0.5 },
        );
        heads.push([...end, 0.076]);
      }
      leafPair(pen, stem, 0.76, 0.09, 0.017, pen.pick(greens), {}, 0.55);
      for (const [x, y, r] of heads.reverse()) mop(x, y, r, pen.odds(0.16));
    }
  },

  /** Black-eyed Susan. */
  susan(pen) {
    pen.foot(GREEN, 7, 0.15, 0.18);
    const greens = ['#89a85c', '#7a9c54', '#9ab56a'];
    const rays = ['#f2bd2e', '#e8a920', '#f7cf52', '#dd9a1c'];
    const stems = pen.count(3, 5);
    const tallest = pen.between(0.84, 0.92);
    for (let k = 0; k < 5; k++) {
      const side = turn(k);
      const x = pen.jitter(0.05);
      pen.leaf(x, 0, UP - side * pen.between(0.4, 1.05), pen.between(0.2, 0.3), 0.03, pen.pick(greens), {
        form: 'spoon', veins: 2, bend: -side * pen.between(0, 0.5),
      });
    }
    // The outermost first, so the middle stands in front.
    const places = Array.from({ length: stems }, (_, k) => k / (stems - 1) - 0.5).sort((a, b) => abs(b) - abs(a));
    places.forEach((f, m) => {
      const height = tallest - abs(f) * pen.between(0.25, 0.5) - pen.random() * 0.06;
      const stem = pen.stem(f * 0.1, f * 0.56 + pen.jitter(0.03), height, '#8fa060', 0.0095);
      const [x, y] = stem.at(1);
      for (const t of [0.22, 0.4, 0.58]) {
        const side = turn(m + round(t * 5));
        pen.leaf(...stem.at(t), UP - side * 0.7, 0.15 - t * 0.1, 0.018, pen.pick(greens), { bend: -side * 0.4 });
      }
      // The bristles that make the stem rough.
      for (let k = 0; k < 14; k++) {
        const [a, b] = stem.at(0.3 + k * 0.048);
        pen.flick(a + turn(k) * 0.006, b, toSide(turn(k), 0.3), 0.011, '#6a6a44', 0.5, 0.7);
      }
      if (m === 0 && pen.odds(0.55)) {
        // Still opening.
        for (let k = 0; k < 9; k++) {
          pen.leaf(x, y, PI * (0.02 + 0.96 * k / 8), 0.046, 0.009, k % 2 ? '#9ab56a' : '#e9c04a', { rib: 0, weight: 0.7 });
        }
        pen.dab(ell(x, y + 0.012, 0.02, 0.015), '#4a3024', 1, 0.9);
        return;
      }
      const r = pen.between(0.1, 0.118);
      pen.random(); // decides nothing, but every later number depends on it
      const faceUp = pen.odds(0.35);
      const look = {
        count: pen.count(12, 15), rays, droop: pen.between(0.1, 0.3), wide: 0.165, squash: faceUp ? 0.82 : 0.52, weight: 0.9,
        line: '#5a3a10',
      };
      daisy(
        pen, x, y, r, look,
        () => cone(pen, x, y + (faceUp ? 0 : 0.012), 0.032, faceUp ? 0.027 : 0.026, '#47291f', '#8a5a34', 26),
      );
    });
  },

  /** Compass plant. */
  compass(pen) {
    pen.foot(GREEN, 6, 0.13, 0.11);
    const greens = ['#7fa05e', '#6f9355', '#92ae6c'];
    const rays = ['#f4cd3e', '#ebb92c', '#f9de6c'];
    /** The great leaf, cut nearly to the rib. It stands edge-on to north and south. */
    const cutLeaf = (x: number, y: number, angle: number, length: number, bend: number) => {
      const { mid } = pen.leaf(x, y, angle, length, 0.0075, '#a9b878', { form: 'blade', bend, rib: 0, shade: 0 });
      const along = (t: number): Point => {
        const i = t * (mid.length - 1);
        const k = floor(i);
        const [ax, ay] = mid[k]!;
        const [bx, by] = mid[min(mid.length - 1, k + 1)]!;
        return [ax + (bx - ax) * (i - k), ay + (by - ay) * (i - k)];
      };
      const colour = pen.pick(greens);
      const lobes = 7;
      for (let k = 0; k < lobes; k++) {
        const t = 0.2 + 0.68 * k / (lobes - 1);
        const [a, b] = along(t);
        const way = angle + bend * t;
        const reach = length * 0.27 * sin(PI * (0.2 + 0.72 * t));
        for (const side of SIDES) {
          pen.leaf(a, b, way + side * 0.95 + pen.jitter(0.12), reach * pen.between(0.8, 1.15), reach * 0.16, colour, {
            bend: -side * 0.35, rib: 0.45, weight: 0.8,
          });
        }
      }
      pen.leaf(...along(0.86), angle + bend * 0.9, length * 0.17, length * 0.025, colour, { rib: 0.5, weight: 0.8 });
    };
    const ground = ([[-1, 0.42], [1, 0.38], [-1, 0.33], [1, 0.3]] as const).slice(0, pen.count(3, 4));
    for (const [side, length] of ground) {
      const angle = UP - side * pen.between(0.2, 0.8);
      cutLeaf(side * 0.015, 0, angle, length * pen.between(0.9, 1.1), -side * pen.between(0.1, 0.6));
    }
    const stem = pen.stem(0, pen.jitter(0.14), pen.between(0.9, 0.97), '#8f9c5e', 0.0135, { weight: 1.5 });
    const way = pen.pick(SIDES);
    cutLeaf(...stem.at(0.34), UP - way * 0.7, 0.19, -way * 0.4);

    const n = pen.count(5, 8);
    const heads = Array.from({ length: n }, (_, k) => {
      const t = 0.5 + 0.5 * k / (n - 1);
      const joint = stem.at(t);
      const top = k === n - 1;
      const out = top ? 0 : pen.between(0.05, 0.085);
      const at: Point = [joint[0] + turn(k) * out, joint[1] + (top ? 0.004 : 0.03)];
      return { at, joint, t };
    });
    heads.forEach(({ at: [x, y], joint: [a, b], t }, k) => {
      const side = turn(k);
      if (k < n - 1) {
        pen.stroke([[a, b], [a + (x - a) * 0.6, b + 0.008], [x, y]], 1.7, { colour: '#5c6a3c', lift: 0.2, gap: 0 });
        pen.leaf(a, b, toSide(side, -0.2), 0.07, 0.015, pen.pick(greens), { form: 'ovate', bend: -side * 0.4 });
      }
      // The top opens last.
      if ((t > 0.9 && k > n - 3 && pen.odds(0.7)) || pen.odds(0.12)) {
        for (let i = 0; i < 7; i++) {
          pen.leaf(
            x, y, PI * (0.05 + 0.9 * i / 6), 0.036, 0.0105, i % 2 ? '#93a860' : '#a9ba74',
            { form: 'ovate', rib: 0, weight: 0.8 },
          );
        }
        return;
      }
      const r = pen.between(0.082, 0.1);
      for (const i of [-0.9, 0, 0.9]) {
        pen.leaf(x, y, PI * 1.5 + i, 0.032, 0.011, '#8ba35c', { form: 'ovate', rib: 0, weight: 0.7 });
      }
      const look = {
        count: pen.count(12, 16), rays, droop: pen.between(0.05, 0.35), wide: 0.125, squash: pen.between(0.5, 0.85), weight: 0.8,
        line: '#5c4410',
      };
      daisy(pen, x, y, r, look, () => {
        pen.dab(ell(x, y + 0.004, 0.024, 0.018), '#a98a2c', 1, 0.9);
        for (let i = 0; i < 14; i++) {
          const floret = ell(
            x + cos(i * SPIRAL) * sqrt(i / 14) * 0.019, y + 0.004 + sin(i * SPIRAL) * sqrt(i / 14) * 0.013, 0.0035, 0.003,
          );
          pen.dab(floret, i % 2 ? '#6a4c1c' : '#e0b43c', 1, 0);
        }
      });
    });
  },

  blazingstar(pen) {
    pen.foot(GREEN, 9, 0.13, 0.2);
    const buds = ['#a9a878', '#b88aa8', '#98a86c', '#a8709c'];
    const florets = ['#b06ac0', '#9c58b0', '#c484d0'];
    const threads = ['#c06cc8', '#a452b4', '#d79ae0', '#7c3a90'];
    const stems = pen.count(1, 3);
    const tallest = pen.between(0.9, 0.99);
    for (let m = stems - 1; m >= 0; m--) {
      const main = m === 0;
      const side = turn(m);
      const height = main ? tallest : tallest - pen.between(0.1, 0.22) * m;
      const lean = main ? pen.jitter(0.07) : side * pen.between(0.14, 0.24);
      const stem = pen.stem(main ? 0 : side * 0.045, lean, height, '#93a062', 0.0095);
      const openAbove = pen.between(0.2, 0.6);
      for (let k = 0; k < 24; k++) {
        const t = 0.03 + k * 0.0185;
        const [x, y] = stem.at(t);
        const s = turn(k);
        pen.leaf(x, y, UP - s * pen.between(0.5, 0.95), 0.2 * (1 - t * 1.45) + 0.02, 0.0052, pen.pick(GREEN), {
          form: 'blade', bend: -s * pen.between(0.2, 0.9), rib: 0, weight: 0.75, shade: 0,
        });
      }
      // The wand opens from the top down.
      const tiers = 26;
      for (let k = 0; k < tiers; k++) {
        const u = k / (tiers - 1);
        const [x, y] = stem.at(0.47 + (1 - 0.47) * u);
        const open = u > openAbove;
        const r = (open ? 0.031 : 0.02) * (1 - 0.35 * max(0, u - 0.8) / 0.2) * (0.75 + 0.25 * min(1, u * 5));
        for (const across of [-1, 1, 0.15]) {
          const px = x + across * r * (open ? 0.62 : 0.75);
          const py = y + pen.jitter(0.006);
          if (!open) {
            pen.dab(ell(px, py, r * 0.42, r * 0.5, -across * 0.4), pen.pick(buds), 0.95, 0.65, '#4a2c44');
            continue;
          }
          pen.dab(ell(px, py, r * 0.5, r * 0.4), pen.pick(florets), 0.85, 0.3, '#4a1c58', 0.5);
          const outward = across < -0.5 ? PI : across > 0.5 ? 0 : UP;
          for (let j = 0; j < 7; j++) {
            const angle = outward + pen.jitter(1.35);
            const length = r * pen.between(0.65, 1.05);
            pen.flick(px, py, angle, length, pen.pick(threads), pen.between(0.7, 1.3), 0.9, pen.jitter(0.9));
          }
        }
      }
    }
  },

  bigbluestem(pen) {
    pen.mist(0, 0.015, 0.24, 0.05, '#93a062', 0.5);
    blades(
      pen, 20, ['#86a878', '#7a9c6c', '#98ac70', '#a98a70'],
      { spread: 0.1, shortest: 0.3, longest: 0.62, halfWidth: 0.009, droop: 1.4 },
    );
    const spikelets = ['#a05a68', '#8a4a5e', '#b87a78', '#7c5068'];
    const stems = pen.count(4, 7);
    for (let m = 0; m < stems; m++) {
      const f = m / (stems - 1) - 0.5;
      const height = pen.between(0.76, 0.92) - abs(f) * 0.12;
      const lean = f * 0.5 + pen.jitter(0.05);
      const colour = pen.pick(['#a8745c', '#9a8060', '#8f7a78']);
      const stem = pen.stem(f * 0.12, lean, height, colour, 0.0058, { weight: 1.2, curve: 1.8 });
      const [x, y] = stem.at(1);
      for (const t of [0.3, 0.5, 0.68]) {
        const [a, b] = stem.at(t);
        const side = pen.pick(SIDES);
        pen.dab(ell(a, b, 0.0068, 0.005), '#7a4a4a', 1, 0.5);
        const length = pen.between(0.16, 0.26) * (1.2 - t);
        pen.leaf(a, b, UP - side * 0.4, length, 0.0065, pen.pick(['#8ba676', '#a99a6c', '#b0806a']), {
          form: 'blade', bend: -side * pen.between(0.8, 2), rib: 0.4, weight: 0.8,
        });
      }
      // The turkey's foot: usually three toes.
      const toes = pen.pick([3, 3, 3, 4, 2]);
      for (let k = 0; k < toes; k++) {
        const out = k - (toes - 1) / 2;
        const a = stem.angle(1) + out * pen.between(0.36, 0.5);
        const length = pen.between(0.105, 0.145);
        const bx = x + cos(a) * 0.008;
        const by = y + sin(a) * 0.008;
        const toe = Array.from({ length: 9 }, (_, i): Point => {
          const t = i / 8;
          const way = a + out * -0.25 * t;
          return [bx + cos(way) * length * t, by + sin(way) * length * t];
        });
        pen.stroke(toe, 1.6, { colour: '#6a3444', lift: 0.4, gap: 0 });
        for (const [u, v] of toe.slice(1)) {
          for (const side of SIDES) {
            pen.leaf(u - cos(a) * 0.012, v - sin(a) * 0.012, a + side * 0.36, 0.026, 0.0046, pen.pick(spikelets), {
              rib: 0, weight: 0.55, shade: 0, clear: false,
            });
            if (pen.odds(0.45)) pen.dab(ell(u + side * 0.008, v - 0.006, 0.0022, 0.0045), '#e8b04a', 1, 0.25); // pollen
          }
        }
      }
    }
  },
};

// ---- September to November ----

const FALL: Drawings<'goldenrod' | 'aster' | 'copper' | 'pods' | 'seedhead' | 'stalks'> = {
  goldenrod(pen) {
    pen.foot(GREEN, 8, 0.14, 0.17);
    const greens = ['#7f9c56', '#8ea65e', '#6f8f50', '#a0ab62'];
    const stems = pen.count(1, 3);
    const tallest = pen.between(0.88, 0.98);
    for (let m = stems - 1; m >= 0; m--) {
      const main = m === 0;
      const side = turn(m);
      const height = main ? tallest : tallest - pen.between(0.12, 0.24) * m;
      const lean = main ? pen.jitter(0.09) : side * pen.between(0.14, 0.22);
      const stem = pen.stem(main ? 0 : side * 0.04, lean, height, '#94934f', 0.0098);
      const plumeFrom = pen.between(0.6, 0.68);
      for (let k = 0; k < 20; k++) {
        const t = 0.05 + k * (plumeFrom - 0.02) / 20;
        const [x, y] = stem.at(t);
        const s = turn(k);
        const length = 0.155 * sin(PI * (0.25 + 0.6 * t / plumeFrom)) * (main ? 1 : 0.8);
        const angle = UP - s * pen.between(0.75, 1.15);
        const colour = t < 0.15 && pen.odds(0.6) ? '#b89a5a' : pen.pick(greens); // the lowest leaves go first
        pen.leaf(x, y, angle, length, length * 0.1, colour, { bend: -s * pen.between(0.2, 0.8), rib: 0.55, weight: 0.85 });
      }
      const inBud = pen.odds(0.14);
      const colours = inBud ? ['#c9c45c', '#b3b458', '#d9d078'] : ['#efc43a', '#e2a924', '#f7d968', '#d6981c'];
      plume(pen, stem, plumeFrom, colours, {
        reach: pen.between(0.15, 0.2) * (main ? 1 : 0.72), branches: main ? 15 : 11, side: lean >= 0 ? 1 : -1,
      });
    }
  },

  aster(pen) {
    pen.foot(GREEN, 7, 0.14, 0.17);
    const greens = ['#7c9a5c', '#8ba464', '#6d8d56'];
    const palettes = [['#9a72c8', '#845cb6', '#ae8cd6'], ['#8a5fbe', '#7550ac', '#a27cd0'], ['#b878bc', '#a463ae', '#cc98cc']];
    const stems = pen.count(2, 3);
    const tallest = pen.between(0.84, 0.93);
    const purples = pen.pick(palettes);
    const heads: { x: number; y: number; top: boolean }[] = [];
    for (let m = 0; m < stems; m++) {
      const f = m / (stems - 1) - 0.5;
      const height = tallest - abs(f) * pen.between(0.05, 0.25);
      const stem = pen.stem(f * 0.07, f * 0.36 + pen.jitter(0.04), height, '#8f8456', 0.0095);
      for (let k = 0; k < 15; k++) {
        const t = 0.06 + k * 0.042;
        const [x, y] = stem.at(t);
        const side = turn(k);
        const angle = UP - side * pen.between(0.6, 1);
        pen.leaf(x, y, angle, 0.115 - t * 0.06, 0.0125, t < 0.16 ? '#b89a5e' : pen.pick(greens), {
          bend: -side * pen.between(0.1, 0.7), rib: 0.5, weight: 0.85,
        });
      }
      const [topX, topY] = stem.at(1);
      heads.push({ x: topX, y: topY, top: true });
      const branches = pen.count(4, 6);
      for (let k = 0; k < branches; k++) {
        const t = 0.52 + 0.4 * k / branches;
        const [x, y] = stem.at(t);
        const side = turn(k + m);
        const length = pen.between(0.1, 0.19) * (1.25 - t * 0.6);
        const end: Point = [x + side * length * 0.85, y + length * pen.between(0.7, 1.05)];
        if (abs(end[0]) > 0.35) continue; // off the paper
        pen.stroke([[x, y], [x + side * length * 0.5, y + length * 0.32], end], 1.3, { colour: '#64603c', lift: 0.4 });
        pen.leaf(
          x + side * length * 0.5, y + length * 0.33, toSide(side, 0.3), 0.042, 0.0075, pen.pick(greens),
          { rib: 0, weight: 0.7 },
        );
        heads.push({ x: end[0], y: end[1], top: false });
      }
    }

    heads.sort((a, b) => b.y - a.y).forEach(({ x, y, top }) => {
      const bud = pen.odds(top ? 0 : 0.22);
      const r = pen.between(0.056, 0.07);
      for (let k = 0; k < 4; k++) {
        pen.leaf(x, y, -UP + (k - 1.5) * 0.6, 0.017, 0.005, '#7c9456', { rib: 0, weight: 0.5, shade: 0 });
      }
      if (bud) {
        for (let k = 0; k < 7; k++) {
          pen.leaf(x, y, UP + (k - 3) * 0.2, 0.032, 0.004, pen.pick(purples), { form: 'ray', rib: 0, weight: 0.55, shade: 0 });
        }
        pen.leaf(x, y - 0.008, UP, 0.02, 0.009, '#8ba464', { form: 'ovate', rib: 0, weight: 0.7 });
        return;
      }
      const squash = pen.between(0.6, 0.95);
      const rays = pen.count(24, 30);
      for (let k = 0; k < rays; k++) {
        const a = ((k * 11) % rays + pen.jitter(0.3)) / rays * 2 * PI;
        const length = r * pen.between(0.82, 1.08);
        const rootX = x + cos(a) * r * 0.15;
        const rootY = y + sin(a) * r * 0.15 * squash;
        const angle = atan2(sin(a) * squash, cos(a));
        pen.leaf(rootX, rootY, angle, length * hypot(cos(a), sin(a) * squash), r * 0.072, pen.pick(purples), {
          form: 'ray', rib: 0, weight: 0.55, shade: 0, line: '#36204e', lineStrength: 0.75, bend: pen.jitter(0.2), gap: 0,
        });
      }
      pen.dab(ell(x, y + 0.002, r * 0.27, r * 0.24 * (0.4 + squash * 0.6)), '#e9ae2e', 1, 0.8);
      for (let k = 0; k < 11; k++) {
        const out = sqrt(k / 11);
        const floret = ell(x + cos(k * SPIRAL) * out * r * 0.22, y + 0.002 + sin(k * SPIRAL) * out * r * 0.18, 0.0032, 0.003);
        pen.dab(floret, k % 2 ? '#a8641c' : '#f9dc70', 1, 0);
      }
    });
  },

  /** Little bluestem after frost, with the small white tufts that catch low sun. */
  copper(pen) {
    pen.mist(0, 0.015, 0.22, 0.05, '#b98650', 0.5);
    blades(pen, pen.count(26, 32), pen.odds(0.3) ? [...COPPER, '#a99a5c'] : COPPER, {
      spread: 0.095, shortest: 0.32, longest: 0.7, halfWidth: 0.0085, droop: 0.9,
    });
    const stems = pen.count(7, 12);
    for (let m = 0; m < stems; m++) {
      const f = m / (stems - 1) - 0.5;
      const height = pen.between(0.72, 0.98) - abs(f) * 0.16;
      const stem = pen.stem(f * 0.1, f * 0.52 + pen.jitter(0.05), height, pen.pick(COPPER), 0.0045, { weight: 1, curve: 1.7 });
      for (let k = 0; k < 6; k++) {
        const t = 0.5 + k * 0.09;
        const [x, y] = stem.at(t);
        const side = turn(k + m);
        const angle = stem.angle(t) - side * 0.32;
        const length = 0.062;
        const twig: Point[] = [
          [x, y], [x + cos(angle) * length * 0.5, y + sin(angle) * length * 0.5],
          [x + cos(angle - side * 0.2) * length, y + sin(angle - side * 0.2) * length],
        ];
        pen.stroke(twig, 0.95, { colour: '#8a4a2c', gap: 0, lift: 0.5 });
        for (let j = 1; j < 6; j++) {
          const u = j / 5 * length;
          const a = x + cos(angle) * u;
          const b = y + sin(angle) * u;
          pen.flick(a, b, angle - side, 0.02, '#fdf6e6', 1.35, 0.95, 0.3);
          pen.flick(a, b, angle + 0.9 * side, 0.013, '#b98a62', 0.5, 0.8);
        }
      }
    }
  },

  /** Common milkweed in October: split pods, seeds on their silk. */
  pods(pen) {
    pen.foot(TAN, 9, 0.14, 0.17);
    const stems = pen.count(1, 2);
    for (let m = stems - 1; m >= 0; m--) {
      const main = m === 0;
      const way = pen.pick(SIDES);
      const lean = main ? pen.jitter(0.1) : way * 0.2;
      const height = pen.between(0.82, 0.94) * (main ? 1 : 0.72);
      const stem = pen.stem(main ? 0 : way * 0.08, lean, height, '#a98f68', 0.0135, { weight: 1.5 });
      for (const t of [0.22, 0.36, 0.5]) {
        for (const side of SIDES) {
          const [x, y] = stem.at(t);
          if (pen.odds(0.55)) {
            pen.flick(x, y, toSide(side, 0.4), 0.02, '#5a4632', 1.3); // the leaf has dropped
            continue;
          }
          pen.leaf(x, y, toSide(side, -0.3), pen.between(0.1, 0.16), 0.022, pen.pick(['#c9a45e', '#b08a50', '#d6bb78']), {
            form: 'blunt', bend: -side * pen.between(0.8, 1.6), veins: 2,
          });
        }
      }
      const pods = main ? pen.count(3, 5) : 2;
      for (let k = 0; k < pods; k++) {
        const side = turn(k) * way;
        const open = !(k === pods - 1 && pen.odds(0.5));
        pod(pen, stem.at(0.98 - 0.13 * k), side, open);
      }
    }
    // Seeds under way.
    for (let left = pen.count(1, 3); left > 0; left--) {
      const x = pen.pick(SIDES) * pen.between(0.22, 0.34);
      const y = pen.between(0.62, 0.95);
      pen.dab(ell(x, y, 0.009, 0.0055, 0.6), '#6a4024', 1, 0.5);
      for (let i = 0; i < 13; i++) {
        pen.flick(x, y + 0.005, UP + (i - 6) * 0.16, 0.052, i % 3 ? '#cfc6b2' : '#8f8674', 0.5, 0.85, pen.jitter(0.3));
      }
    }
  },

  /** Coneflower or bergamot, gone to seed. */
  seedhead(pen) {
    pen.foot(TAN, 9, 0.13, 0.17);
    const browns = ['#a9834e', '#8f6c42', '#c09a60'];
    const stems = pen.count(2, 4);
    const bergamot = pen.odds(0.35);
    const tallest = pen.between(0.86, 0.95);
    /** A bergamot's head: a ball of empty tubes. */
    const ball = (x: number, y: number, r: number) => {
      for (let i = 0; i < 5; i++) {
        pen.leaf(
          x, y - r * 0.3, -UP + (i - 2) * 0.6, r * 0.9, r * 0.16, pen.pick(browns), { bend: (i - 2) * 0.3, rib: 0, weight: 0.7 },
        );
      }
      pen.mist(x, y, r * 1.2, r * 1.1, '#8a6a4c', 0.7);
      for (let i = 33; i >= 0; i--) {
        const out = sqrt(i / 34) * r;
        const a = i * SPIRAL;
        const tx = x + cos(a) * out;
        const ty = y + sin(a) * out * 0.92;
        pen.dab(ell(tx, ty, r * 0.155, r * 0.19, a), i % 3 ? '#94714c' : '#b89468', 1, 0.6);
        pen.dab(ell(tx, ty, r * 0.065, r * 0.08), '#33241a', 0.95, 0);
      }
    };

    for (let m = stems - 1; m >= 0; m--) {
      const f = m / (stems - 1) - 0.5;
      const height = tallest - pen.between(0, 0.26) * (m ? 1 : 0);
      const lean = f * 0.5 + pen.jitter(0.05);
      const stem = pen.stem(f * 0.08, lean, height, pen.pick(['#a48558', '#94754c', '#b0966a']), 0.009);
      const [x, y] = stem.at(1);
      for (const t of [0.2, 0.36, 0.52]) {
        const side = turn(m + round(t * 6));
        if (pen.odds(0.3)) continue;
        pen.leaf(...stem.at(t), toSide(side, 0.3), pen.between(0.08, 0.14), 0.013, pen.pick(browns), {
          bend: -side * pen.between(1.4, 2.6), rib: 0.5,
        });
      }
      if (bergamot) {
        ball(x, y, 0.046);
        if (pen.odds(0.6)) {
          const side = f < 0 ? -1 : 1;
          const [a, b] = stem.at(0.7);
          const end: Point = [a + side * 0.09, b + 0.13];
          pen.stroke([[a, b], [a + side * 0.06, b + 0.05], end], 1.5, { colour: '#6a5236' });
          ball(...end, 0.034);
        }
        continue;
      }
      // What is left of the rays.
      for (let k = 0; k < 6; k++) {
        const side = turn(k);
        if (!pen.odds(0.4)) continue;
        const angle = -UP + side * pen.between(0.2, 0.9);
        pen.leaf(x + side * 0.02, y - 0.012, angle, pen.between(0.04, 0.075), 0.006, '#b99a72', {
          bend: side * pen.jitter(0.8), rib: 0, weight: 0.7,
        });
      }
      const r = pen.between(0.042, 0.054);
      const eaten = m === 0 && pen.odds(0.4); // goldfinches have been at it
      cone(pen, x, y + 0.014, r, r * 0.98, '#55382a', '#a87a4c', eaten ? 26 : 62);
      if (!eaten) continue;
      for (let k = 0; k < 5; k++) {
        pen.dab(ell(x + pen.jitter(r * 0.7), y + 0.03 + pen.jitter(r * 0.4), 0.007, 0.006), '#cdb18a', 0.9, 0.4);
      }
    }
  },

  /** Goldenrod and aster stalks, gray-brown, some snapped. */
  stalks(pen) {
    pen.foot(TAN, 11, 0.16, 0.2);
    const browns = ['#a48a62', '#8d7450', '#b8a27a'];
    const fluff = ['#d8c8a4', '#bda67c', '#efe4c8', '#a08a64'];
    const stems = pen.count(3, 5);
    for (let m = 0; m < stems; m++) {
      const f = m / (stems - 1) - 0.5;
      const side = f < 0 ? -1 : 1;
      const snapped = m !== stems >> 1 && pen.odds(0.3);
      const height = pen.between(0.72, 0.97) - abs(f) * 0.16;
      const stem = pen.stem(f * 0.12, f * 0.46 + pen.jitter(0.06), snapped ? height * 0.56 : height, pen.pick(browns), 0.0085);
      const [x, y] = stem.at(1);
      for (let k = 0; k < 6; k++) {
        const s = turn(k);
        if (pen.odds(0.45)) continue;
        const length = pen.between(0.05, 0.1);
        const colour = pen.pick(['#b08f5c', '#96764a', '#8a6a4a']);
        pen.leaf(...stem.at(0.15 + k * 0.085), toSide(s, 0.1), length, 0.0065, colour, {
          bend: -s * pen.between(1.4, 3), rib: 0, weight: 0.8,
        });
      }
      if (snapped) {
        const tip: Point = [x + side * 0.19, y - 0.24];
        pen.stroke(
          [[x, y], [x + side * 0.05, y + 0.008], [x + side * 0.13, y - 0.06], tip], 2, { colour: '#6a5438', gap: 0, lift: 0.5 },
        );
        for (let k = 0; k < 9; k++) {
          const angle = -UP + pen.jitter(1.1);
          pen.flick(tip[0] - side * 0.004 * k, tip[1] + k * 0.012, angle, 0.03, '#c9b48c', 1, 0.9, pen.jitter(0.6));
        }
      } else if (m % 2) plume(pen, stem, 0.68, fluff, { reach: 0.13, branches: 10, side, dry: true });
      else asterStalk(pen, stem);
    }
  },
};

/** The branched top of a dead aster, a star of bristles on each tip. */
function asterStalk(pen: Brush, stem: Stem): void {
  for (let k = 0; k < 6; k++) {
    const t = 0.6 + k * 0.08;
    const [x, y] = stem.at(min(1, t));
    const side = turn(k);
    const top = k === 5;
    const length = top ? 0 : pen.between(0.07, 0.13) * (1.35 - t * 0.7);
    const end: Point = [x + side * length * 0.8, y + length];
    if (!top) pen.stroke([[x, y], [x + side * length * 0.5, y + length * 0.4], end], 1.2, { colour: '#6a5438' });
    pen.dab(ell(...end, 0.008, 0.007), '#a08458', 1, 0.7);
    for (let i = 0; i < 12; i++) {
      const angle = i / 12 * 6.28 + pen.jitter(0.2);
      pen.flick(...end, angle, pen.between(0.015, 0.024), i % 3 ? '#cdb994' : '#7a6240', 0.8, 0.9);
    }
  }
}

/** One milkweed pod on its hook of a stalk. Open: the far lip, the silk pouring out, then the near half of the hull over it. */
function pod(pen: Brush, [x, y]: Point, side: number, open: boolean): void {
  const length = pen.between(0.15, 0.19);
  const angle = UP - side * pen.between(0.35, 0.75);
  const rootX = x + side * 0.035;
  const rootY = y + 0.005;
  /** A place on the pod: along it from the stalk, and across it towards the opening. */
  const on = (along: number, across: number): Point => [
    rootX + cos(angle) * along * length - sin(angle) * across * length * side,
    rootY + sin(angle) * along * length + cos(angle) * across * length * side,
  ];
  const wart = angle - side * 1.4;
  const back = [on(0, 0), on(0.16, -0.13), on(0.42, -0.2), on(0.72, -0.13), on(1.06, 0.03)];
  pen.stroke([[x, y], [x + side * 0.022, y - 0.014], [rootX, rootY]], 2, { colour: '#6a5238', gap: 0, lift: 0.2 });
  if (!open) {
    pen.shape([...back, on(0.8, 0.1), on(0.45, 0.17), on(0.14, 0.11)], '#a7a07a', 1.2);
    for (let i = 0; i < 12; i++) pen.flick(...on(pen.between(0.15, 0.85), pen.jitter(0.1)), wart, 0.011, '#55472f', 0.8);
    return;
  }

  pen.shape([on(0, 0.02), on(0.2, 0.17), on(0.5, 0.27), on(0.8, 0.19), on(1.05, 0.04), on(0.6, 0.02)], '#d9c08c');
  const [mx, my] = on(0.55, 0.2);
  pen.mist(mx, my, length * 0.45, length * 0.42, '#fffdf4', 1);
  pen.mist(mx, my + 0.01, length * 0.32, length * 0.3, '#fffdf6', 1);
  for (let i = 0; i < 46; i++) {
    const root = on(pen.between(0.2, 0.92), pen.between(0.04, 0.16));
    const way = angle + side * pen.between(0.2, 1.9);
    const l = length * pen.between(0.25, 0.62);
    const lit = i % 4 > 0;
    pen.flick(...root, way, l, lit ? '#fffdf6' : '#a89f8c', lit ? 1.1 : 0.5, lit ? 0.95 : 0.75, pen.jitter(0.7));
  }
  for (let i = 0; i < 9; i++) {
    const seed = on(0.22 + (i % 5) * 0.15, 0.06 + (i > 4 ? 0.07 : 0));
    pen.dab(ell(...seed, 0.0115, 0.0068, angle + 0.3), i % 2 ? '#7a4a2c' : '#5f3820', 1, 0.6);
  }
  pen.shape([...back, on(0.72, 0.02), on(0.4, 0.03), on(0.14, 0.05)], '#a89878', 1.25);
  for (let i = 0; i < 12; i++) {
    const along = pen.between(0.14, 0.86);
    pen.flick(...on(along, -0.02 - 0.12 * sin(PI * along) * pen.random()), wart, 0.01, '#4f4230', 0.75);
  }
}

export const PLANTS: Drawings<GrowingKind> = {
  ...EARLY,
  ...LATE_SPRING,
  ...SUMMER,
  ...FALL,
  tuft: (pen) => clump(pen, 0.95),
  drytuft: (pen) => clump(pen, 0),
};

/** Height of each plant beside the others. */
export const TALL: Record<PlantKind, number> = {
  straw: 0.42, shoots: 0.34, violet: 0.36,
  grass: 0.52, shootingstar: 0.5, alexanders: 0.64, phlox: 0.55, lupine: 0.64, spiderwort: 0.68, palecone: 0.86, milkweed: 0.98,
  coneflower: 0.9, bergamot: 0.92, susan: 0.66, compass: 1.25, blazingstar: 1.02, bigbluestem: 1.22,
  goldenrod: 1.04, aster: 0.88, copper: 0.8, pods: 0.92, seedhead: 0.84, stalks: 0.86,
  tuft: 0.42, drytuft: 0.42,
  bluestem: 0.84, snowcap: 0.82, twigs: 1.05,
};

/**
 * Twelve places in the meadow, each with its own year: from this day, this kind. No two change on the same day, so a scrub
 * through the year turns one plant in twelve at a time. First flowers are dated from Pleasant Valley Conservancy (Dane
 * County, WI) records, with durations checked against Illinois Wildflowers. The first three places are the grass, which
 * stays the most common thing.
 */
const YEAR: readonly (readonly [from: number, kind: PlantKind])[][] = [
  [[60, 'straw'], [97, 'shoots'], [123, 'grass'], [272, 'copper'], [345, 'bluestem']],
  [[60, 'straw'], [84, 'shoots'], [117, 'grass'], [265, 'copper'], [353, 'bluestem']],
  [[60, 'straw'], [91, 'shoots'], [129, 'grass'], [215, 'bigbluestem'], [283, 'copper'], [361, 'bluestem']],
  [
    [60, 'straw'], [75, 'shoots'], [106, 'violet'], [127, 'shootingstar'], [154, 'palecone'], [196, 'coneflower'],
    [234, 'goldenrod'], [277, 'pods'], [330, 'stalks'],
  ],
  [
    [60, 'seedhead'], [88, 'shoots'], [112, 'violet'], [135, 'alexanders'], [165, 'milkweed'], [206, 'blazingstar'],
    [246, 'goldenrod'], [290, 'stalks'], [348, 'snowcap'],
  ],
  [
    [60, 'straw'], [100, 'shoots'], [132, 'phlox'], [158, 'spiderwort'], [189, 'bergamot'], [237, 'goldenrod'], [280, 'pods'],
    [341, 'snowcap'],
  ],
  [
    [60, 'seedhead'], [109, 'violet'], [141, 'lupine'], [168, 'milkweed'], [198, 'compass'], [243, 'aster'], [284, 'seedhead'],
    [350, 'snowcap'],
  ],
  [
    [60, 'stalks'], [103, 'shoots'], [138, 'shootingstar'], [160, 'palecone'], [192, 'coneflower'], [221, 'blazingstar'],
    [250, 'aster'], [288, 'stalks'],
  ],
  [[60, 'drytuft'], [94, 'tuft'], [270, 'drytuft']],
  [
    [60, 'straw'], [115, 'alexanders'], [151, 'spiderwort'], [180, 'susan'], [231, 'bigbluestem'], [287, 'seedhead'],
    [356, 'twigs'],
  ],
  [
    [60, 'seedhead'], [120, 'grass'], [147, 'phlox'], [172, 'milkweed'], [203, 'bergamot'], [255, 'aster'], [292, 'copper'],
    [346, 'bluestem'],
  ],
  [[60, 'stalks'], [118, 'grass'], [186, 'susan'], [226, 'goldenrod'], [275, 'copper'], [347, 'bluestem']],
];

/**
 * What grows on a day, one kind for each of the twelve places. Days run from 60 to 424: past 365 is the next January and
 * February. A smaller number counts as day 60, not as winter.
 */
export function GROWS(day: number): PlantKind[] {
  return YEAR.map((year) => {
    const begun = year.filter(([from]) => day >= from);
    return (begun.at(-1) ?? year[0]!)[1];
  });
}

const WINTER_PLANT_KINDS: readonly PlantKind[] = ['bluestem', 'snowcap', 'twigs'];
/** True for the plants that hides.ts draws. */
export const isWinterPlant = (kind: PlantKind): kind is WinterPlantKind => WINTER_PLANT_KINDS.includes(kind);

/** One plant, always in ink. The seed makes each one different. */
export function drawPlant(kind: GrowingKind, seed: number): Pen {
  // A low plant is shown smaller, so it gets a wider nib: the pen then looks the same all over the meadow.
  const pen = new Brush(seed, PLANT_NIB * min(1.7, 1 / sqrt(TALL[kind])));
  PLANTS[kind](pen);
  pen.fadeSides();
  return pen;
}

/** A low clump for the feet of the stems, green or dry as the day has it. */
export const drawTuft = (seed: number, day: number): Pen => drawPlant(day < 94 || day >= 270 ? 'drytuft' : 'tuft', seed);
