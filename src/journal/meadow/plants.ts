// The meadow's plants: scenery, and kept as such. Nothing grows over an insect or its name.
//
// They stand in twelve drifts, each with its own year (GROWS), so a day's step changes one drift and leaves the rest standing.
import type { Sheet } from '../art/easel.ts';
import { GROWS, PLANT_BOX, type PlantKind, TALL } from '../art/flora.ts';
import { rng } from '../art/pen.ts';
import { make } from '../art/studio.ts';
import { bind, drawingTexture, placeMatrix, program, type Program, unitSquare } from '../gl/gl.ts';
import type { Grid } from '../rules/grid.ts';
import { clamp, ease, lerp } from '../rules/maths.ts';
import type { Point } from '../rules/space.ts';
import { EYE, R_MEADOW, S, type Screen } from '../rules/zoom.ts';
import type { View } from '../view.ts';
import { VERTEX } from './painter.ts';

const PLANT = `uniform sampler2D uInkT;uniform float uNight,uA;in vec2 vU;
void main(){vec4 k=texture(uInkT,vU);if(k.a<.004)discard;k.rgb=mix(k.rgb,k.rgb*vec3(.80,.84,.98)+vec3(.05,.06,.09)*k.a,uNight);colour=k*uA;}`;

interface Place {
  n: number;
  x: number;
  z: number;
  /** its height beside others of its kind */
  grown: number;
  near: boolean;
  mirror: 1 | -1;
}
interface Plant extends Place {
  kind: PlantKind;
  /** which of the kind's three drawings */
  variant: number;
  drift: number;
  height: number;
  alpha: number;
  /** 0 in the ground, 1 standing */
  up: number;
  going: boolean;
}
const VARIANTS = 3;
const AT_ONCE = 4; // drawings on order: the season may have moved on before a longer list is done
const A_FRAME = 2;
const WAITING = 6;
const KEEP = 48; // drawings, over 1 MB each: a whole year in one meadow would come to 90
const SHORTER = [1.12, 1, 0.88, 0.76, 0.66, 0.56, 0.47, 0.38];

/** Where each drift's plants may stand. Grass grows everywhere; flowers keep company: a drift in front, and its echo further off. The
 *  same spot and leaf always give the same meadow. */
function drifts(count: number, spot: Point, leaf: number, s: Screen): Place[][] {
  const random = rng(Math.round((spot.x + 9) * 97 + (spot.z + 9) * 13) + leaf * 7919);
  const wide = Math.max(1.1, (1.75 * s.w) / s.h);
  return Array.from({ length: count }, (_, k) => {
    const grass = k < 3 || k === 8;
    const m = k > 8 ? k - 4 : k - 3; // the flower drifts, from left to right
    const middle = (((m + 0.5) / 8) * 2 - 1 + (random() - 0.5) * 0.16) * wide * 1.02;
    const echo = ((((m * 5) % 8) + 0.5) / 8 * 2 - 1) * wide * 1.7;
    return Array.from({ length: grass ? 11 : 9 }, (_, n): Place => {
      const near = n < (grass ? 8 : 6);
      const z = near ? (s.h < 700 ? -0.3 : 0.02) - random() * (grass ? 1.1 : 0.8) : -1.2 - 6.5 * random();
      const off = (random() + random() + random()) / 1.5 - 1;
      const x = grass ? (random() - 0.5) * 2.3 * wide * (1 - z * 0.3) : near ? middle + off * wide * 0.3 : echo + off * wide * 0.8;
      return { x, z, grown: 0.78 + random() * 0.5, n: k * 16 + n, near, mirror: random() < 0.5 ? -1 : 1 };
    });
  });
}

/** The tallest this plant can stand here with its outline, as the camera sees it, clear of every place in the grid; or undefined. */
export function heightFor(x: number, z: number, full: number, grid: Grid): number | undefined {
  const camera = R_MEADOW / S; // metres from the insects
  const q = camera / (camera - z);
  const foot = EYE - EYE * q;
  return SHORTER.map((f) => f * full).find((height) => {
    const half = 0.4 * height * q; // the widest heads lean well out
    const top = EYE + (height - EYE) * q;
    return !grid.cells.some(([px, py]) => Math.abs(px - x * q) < half + grid.wide * 0.52 && foot < py + 0.17 && top > py - grid.name);
  });
}

export class Garden {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly square: { draw(): void };
  private readonly still: boolean;
  private readonly art = new Map<string, WebGLTexture>();
  /** drawings ordered, and those that came and wait for their turn to go to the graphics card */
  private readonly sheets = new Map<string, Sheet | 'coming'>();
  private busy = 0;
  private plants: Plant[] = [];
  private places: Place[][] = [];
  private kinds: (PlantKind | null)[] = [];
  private leaf = -1;
  /** put on the graphics card this frame */
  private drew = 0;

  constructor(gl: WebGL2RenderingContext, still: boolean) {
    this.gl = gl;
    this.still = still;
    this.prog = program(gl, VERTEX, PLANT);
    this.square = unitSquare(gl);
  }

  clear(): void {
    this.plants = [];
    this.places = [];
    this.kinds = [];
    this.leaf = -1;
  }

  /** What should stand here on this day and screenful; what no longer does sinks away. */
  tend(day: number, spot: Point, leaf: number, grid: Grid, s: Screen): void {
    const kinds = GROWS(day);
    if (leaf !== this.leaf) {
      for (const p of this.plants) p.going = true;
      this.places = drifts(kinds.length, spot, leaf, s);
      this.kinds = kinds.map(() => null);
      this.leaf = leaf;
    }
    let changed = false;
    kinds.forEach((kind, drift) => {
      if (this.kinds[drift] === kind) return;
      this.kinds[drift] = kind;
      changed = true;
      for (const p of this.plants) if (p.drift === drift) p.going = true;
      for (const o of this.places[drift]!) {
        const height = heightFor(o.x, o.z, TALL[kind] * o.grown, grid);
        if (height) this.plants.push({ ...o, kind, drift, height, variant: o.n % VARIANTS, alpha: o.near ? 0.95 : lerp(0.55, 0.3, -o.z / 8), up: 0, going: false });
      }
    });
    if (changed) this.plants.sort((a, b) => Math.round(a.z * 4) - Math.round(b.z * 4) || a.n - b.n);
  }

  step(dt: number): void {
    for (const p of this.plants) {
      if (!p.going && !this.art.has(p.kind + p.variant)) continue; // not drawn yet
      p.up = this.still ? Number(!p.going) : clamp(p.up + (p.going ? -dt * 1.8 : dt * 1.3));
    }
    this.plants = this.plants.filter((p) => !p.going || p.up > 0);
    this.drew = 0;
  }

  private order(key: string, kind: PlantKind, variant: number): void {
    this.sheets.set(key, 'coming');
    this.busy++;
    make({ make: 'plant', kind, seed: 31 * variant + kind.length * 7 + 1 })
      .then(
        ([sheet]) => {
          this.sheets.set(key, sheet!);
          const idle = [...this.sheets].filter(([, v]) => v !== 'coming');
          for (const [old] of idle.slice(0, -WAITING)) this.sheets.delete(old); // out of season by now
        },
        () => setTimeout(() => this.sheets.delete(key), 4000), // then it is asked for again
      )
      .finally(() => this.busy--);
  }
  /** The plant's drawing; null until it is here. A few a frame go to the graphics card. */
  private texture(kind: PlantKind, variant: number): WebGLTexture | null {
    const key = kind + variant;
    const have = this.art.get(key);
    if (have) return have;
    const sheet = this.sheets.get(key);
    if (!sheet && this.busy < AT_ONCE) this.order(key, kind, variant);
    if (!sheet || sheet === 'coming' || this.drew >= A_FRAME) return null;
    this.drew++;
    this.sheets.delete(key);
    const t = drawingTexture(this.gl, sheet);
    this.art.set(key, t);
    for (const [old, texture] of this.art) {
      if (this.art.size <= KEEP) break;
      if (old === key || this.plants.some((p) => p.kind + p.variant === old)) continue;
      this.gl.deleteTexture(texture);
      this.art.delete(old);
    }
    return t;
  }

  /** Get one thing ready before anyone goes down: the shader, then the day's plants. False when there is nothing left to do. */
  warm(day: number): boolean {
    if (this.leaf < 0 && !this.art.size) this.prog.use();
    this.drew = 0;
    let more = false;
    for (const kind of new Set(GROWS(day))) for (let variant = 0; variant < VARIANTS; variant++) if (!this.texture(kind, variant)) more = true;
    return more;
  }

  /** `fade`: 0-1, how far they have stepped back for a portrait. */
  draw(v: View, spot: Point, fade: number): void {
    const { gl, prog } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    prog.use();
    const { x, y, w, h } = PLANT_BOX;
    prog.set({ uCam: v.camera, uNight: v.night, uT: v.time, uSway: this.still ? 0 : 0.02, uBox: [x, y, w, h], uInkT: 0 });
    for (const p of this.plants) {
      const t = this.texture(p.kind, p.variant);
      const rise = clamp(v.rise * 1.5 - (p.n % 7) * 0.07) * ease(0, 1, p.up);
      if (!t || rise <= 0) continue;
      bind(gl, 0, t);
      prog.set({
        uModel: placeMatrix(spot.x + p.x * S, 0, spot.z + p.z * S, 0, 0, 0, p.height * S, p.mirror), uRise: rise, uA: p.alpha * (1 - 0.75 * fade),
      });
      this.square.draw();
    }
  }
}
