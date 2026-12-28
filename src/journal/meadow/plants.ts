// The meadow's plants. Those in front hold the insects up, one each (rules/stage.ts); the rest is scenery, pale, and nothing of it grows
// over an insect or its name.
//
// Each kind has three engraved pictures; where one cannot be had, that plant does not grow.
// They stand in twelve drifts, each with its own year (GROWS), so a day's step changes one drift and leaves the rest standing.
import { GROWS, PLANT_BOX, type PlantKind, TALL } from '../art/flora.ts';
import type { Species } from '../art/species.ts';
import { rng } from '../art/pen.ts';
import { bind, placeMatrix, program, type Program, unitSquare } from '../gl/gl.ts';
import { pictureTexture } from '../gl/picture.ts';
import { clamp, ease, lerp } from '../rules/maths.ts';
import type { Point } from '../rules/space.ts';
import { hold, plantFor, tableFor, type Seat, type Stage } from '../rules/stage.ts';
import { EYE, R_MEADOW, S, type Screen } from '../rules/zoom.ts';
import type { View } from '../view.ts';
import { VERTEX } from './painter.ts';

// grass blades stand in front of a plant's foot, so that it grows out of the meadow and not out of thin air
const PLANT = `uniform sampler2D uInkT;uniform float uNight,uA,uSeed,uVeil,uPencil;in vec2 vU;
float tuft(float x,float n){float i=floor(x*n),f=abs(fract(x*n)-.5)*2.;return (.25+.75*fract(sin(dot(vec2(i,uSeed),vec2(127.1,311.7)))*43758.5453))*max(0.,1.-f);}
void main(){vec4 k=texture(uInkT,vec2(vU.x,1.-vU.y));if(k.a<.004)discard;
 if(uPencil>0.){float l=dot(k.rgb,vec3(.3,.55,.15))/k.a;k.rgb=mix(k.rgb,mix(vec3(.36,.35,.39),vec3(.95,.94,.90),smoothstep(.12,.72,l))*k.a,uPencil);}
 k.rgb=mix(k.rgb,vec3(.965,.953,.886)*k.a,uVeil*(1.-uNight)); // paper over it, so that the insects stand out
 if(uNight>0.){ /* by night they are dark shapes, with the moon along their upper edges */
  float lit=max(0.,k.a-texture(uInkT,vec2(vU.x+.007,1.-vU.y-.010)).a);vec3 grey=vec3(dot(k.rgb,vec3(.3,.55,.15)));
  k.rgb=mix(k.rgb,mix(k.rgb,grey,.45)*vec3(.36,.44,.72)+vec3(.015,.025,.06)*k.a+vec3(.34,.42,.56)*lit,uNight);}

 if(vU.y<.12)k*=smoothstep(0.,.008,vU.y-.02-.085*max(max(tuft(vU.x+vU.y*.12,26.),tuft(vU.x-vU.y*.18+.37,33.)),.6*tuft(vU.x+.71,51.)));
 colour=k*uA;}`;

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
  /** where its foot is, metres */
  base: number;
  /** 0-1: how much paper lies over it */
  veil: number;
  /** the seat it holds up */
  seat: Seat | null;
  /** the one that takes its place: until that one's picture is here, it stays */
  next: Plant | null;
}
/** The table's answer and its list take more of the screen's foot than a caption: its plants stand this much higher, pixels. */
const LIST = 66;
/** One plant of an insect's table. */
export interface Laid {
  kind: PlantKind;
  /** the picture that stands for it on this day */
  looks: PlantKind;
  has: boolean;
}
/** The same plant under another name in the meadow's year. */
const SAME: Partial<Record<PlantKind, PlantKind>> = { palecone: 'coneflower', pods: 'milkweed', milkleaf: 'milkweed' };
export const VARIANTS = 3;
const AT_ONCE = 6; // pictures on order: the season may have moved on before a longer list is done
const KEEP = Math.min(innerWidth, innerHeight) < 600 ? 30 : 48; // pictures, 2 MB each: a whole year in one meadow would come to 84
const AGAIN = 20_000; // ms, after one could not be had
const TALLEST = 1.05; // metres: more would hide the land; only the compass plant stands over the rest
const SHORTER = [1.12, 1, 0.88, 0.76, 0.66, 0.56, 0.47, 0.38];

/** Where each drift's plants may stand. Grass grows everywhere; flowers keep company: a drift in front, and its echo further off. The
 *  same spot and leaf always give the same meadow. */
function drifts(count: number, spot: Point, leaf: number, s: Screen): Place[][] {
  const random = rng(Math.round((spot.x + 9) * 97 + (spot.z + 9) * 13) + leaf * 7919);
  const wide = Math.max(1.1, (1.75 * s.w) / s.h);
  return Array.from({ length: count }, (_, k) => {
    const grass = k < 3 || k === 8;
    const m = k > 8 ? k - 4 : k - 3; // the flower drifts, from left to right
    const echo = ((((m * 5) % 8) + 0.5) / 8 * 2 - 1) * wide * 1.7;
    return Array.from({ length: grass ? 11 : 9 }, (_, n): Place => {
      const near = grass && n < 8; // the flowers in front are the ones insects sit on
      const z = near ? (s.h < 700 ? -0.3 : 0.02) - random() * (grass ? 1.1 : 0.8) : -1.2 - 6.5 * random();
      const off = (random() + random() + random()) / 1.5 - 1;
      const x = grass ? (random() - 0.5) * 2.3 * wide * (1 - z * 0.3) : echo + off * wide * 0.8;
      return { x, z, grown: 0.78 + random() * 0.5, n: k * 16 + n, near, mirror: random() < 0.5 ? -1 : 1 };
    });
  });
}

/** The tallest this plant can stand here with its outline, as the camera sees it, clear of every insect and its name; or undefined. */
export function heightFor(x: number, z: number, full: number, stage: Stage): number | undefined {
  const camera = R_MEADOW / S; // metres from the insects
  const q = camera / (camera - z);
  const foot = EYE - EYE * q;
  return SHORTER.map((f) => f * full).find((height) => {
    const half = 0.4 * height * q; // the widest heads lean well out
    const top = EYE + (height - EYE) * q;
    return !stage.seats.some((o) => {
      const [sx, sy] = stage.slot(o);
      const air = o.on === 'air'; // its name is below it; that of one that sits, above
      return Math.abs(sx - x * q) < half + (o.label / stage.px) * 0.52 && foot < sy + (air ? 0.17 : stage.name) && top > sy - (air ? stage.name : 0.1);
    });
  });
}

export class Garden {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly square: { draw(): void };
  private readonly still: boolean;
  private readonly art = new Map<string, WebGLTexture>();
  private readonly coming = new Set<string>();
  private readonly lost = new Map<string, number>();
  /** how many of a kind's pictures are used */
  variants = VARIANTS;
  /** while the hour is turned, plants change places faster than anything grows: they fade instead */
  fading = false;
  /** "Could it live here?": the plants one insect needs on this day, and whether each was photographed nearby. Nothing else grows then. */
  table: readonly Laid[] | null = null;
  /** 0-1: how far the rest has gone */
  private bare = 0;
  private plants: Plant[] = [];
  private places: Place[][] = [];
  private kinds: (PlantKind | null)[] = [];
  private leaf = -1;
  private readonly hosts = new Map<Seat, Plant>();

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
    this.hosts.clear();
  }

  /** What should stand here on this day and screenful; what no longer does sinks away. */
  tend(day: number, spot: Point, leaf: number, stage: Stage, s: Screen): void {
    const kinds = GROWS(day);
    if (leaf !== this.leaf) {
      for (const p of this.plants) p.going = true;
      this.hosts.clear();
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
        const height = heightFor(o.x, o.z, Math.min(TALL[kind] * o.grown, kind === 'compass' ? 1.5 : o.near ? 0.62 : TALLEST), stage);
        if (height) this.plants.push({ ...o, kind, drift, height, variant: o.n % this.variants, alpha: o.near ? 0.9 : lerp(0.55, 0.3, -o.z / 8), veil: 0.35, base: 0, seat: null, next: null, up: 0, going: false });
      }
    });
    if (changed) this.order();
  }
  private order(): void {
    const depth = (p: Plant) => (p.kind === 'earth' ? 0.5 : p.seat ? (p.seat.on === 'tall' ? 1 : 2) : Math.min(0, Math.round(p.z * 4)));
    this.plants.sort((a, b) => depth(a) - depth(b) || a.n - b.n);
  }

  /** The plants the insects sit on: one for every seat that is not in the air. `who`: who sits there. Says how high each holds its flower. */
  seat(day: number, leaf: number, stage: Stage, who: ReadonlyMap<Seat, Species>): ReadonlyMap<Seat, number> {
    const highs = new Map<Seat, number>();
    const places = this.table && tableFor(stage.seats, this.table.map((o) => o.looks));
    stage.seats.forEach((seat, n) => {
      if (seat.on === 'air') return;
      const { kind, variant: best } = places ? { kind: places.get(seat) ?? 'grass', variant: n } : plantFor(day, leaf, n, seat.on, who.get(seat) ?? null, this.hosts.get(seat)?.kind ?? null);
      const variant = best % this.variants;
      const mirror = n % 2 ? -1 : 1;
      const [x, y] = stage.slot(seat);
      const up = places ? LIST / stage.px : 0;
      const at = hold(kind, variant, mirror, y + up, stage.floor + up, seat.on, stage.size);
      highs.set(seat, at.y);
      const old = this.hosts.get(seat);
      const same = old?.kind === kind && old.variant === variant && Math.abs(old.base - at.base) < 1e-6;
      if (same) return;
      const plant: Plant = {
        n: 400 + n, x: x + at.dx, z: 0, grown: 1, near: true, mirror, kind, variant, drift: -1, height: at.height, alpha: 1, veil: seat.on === 'tall' ? 0.2 : 0.08, base: at.base, seat, next: null, up: 0, going: false,
      };
      if (old) [old.going, old.next] = [true, plant];
      if (old && !old.up) for (const p of this.plants) if (p.next === old) p.next = plant; // it never stood here: the one before it waits on
      this.hosts.set(seat, plant);
      this.plants.push(plant);
      this.order();
    });
    return highs;
  }

  /** What stands in a seat. */
  under = (seat: Seat): PlantKind | null => this.hosts.get(seat)?.kind ?? null;

  /** grass stays, thinly, round a portrait; half a flower would only be a stain on it */
  private grassy = (p: Plant) => p.drift < 3 || p.drift === 8;

  step(dt: number): void {
    this.bare = this.still ? Number(this.table !== null) : clamp(this.bare + (this.table ? dt : -dt) * 1.4);
    for (const p of this.plants) {
      if (!p.going && !this.art.has(p.kind + p.variant)) continue; // not drawn yet
      if (p.next && !p.next.going && !this.art.has(p.next.kind + p.next.variant)) continue;
      p.up = this.still ? Number(!p.going) : clamp(p.up + (p.going ? -dt * 1.8 : dt * 1.3) * (this.fading ? 2 : 1));
    }
    this.plants = this.plants.filter((p) => !p.going || p.up > 0);
  }

  /** How a plant stands at the table: how much of it shows, and how far it is only pencil. */
  private laid(p: Plant): { shows: number; pencil: number } {
    if (!this.table) return { shows: 1, pencil: 0 };
    const own = this.table.find((o) => o.kind === (SAME[p.kind] ?? p.kind));
    if (own) return own.has ? { shows: 1, pencil: 0 } : { shows: 0.85, pencil: 1 };
    return { shows: this.grassy(p) && p.drift >= 0 ? 0.3 : 0, pencil: 1 };
  }
  /** Where the plants of the table hold up their flowers, for their names. */
  *onTable(): Iterable<{ seat: Seat; kind: PlantKind }> {
    if (this.table) for (const [seat, p] of this.hosts) if (p.up > 0.6 && this.table.some((o) => o.looks === p.kind)) yield { seat, kind: SAME[p.kind] ?? p.kind };
  }

  /** The plant's picture; null until it is here. */
  private texture(kind: PlantKind, variant: number): WebGLTexture | null {
    const key = kind + variant;
    const have = this.art.get(key);
    if (have) return have;
    if (this.coming.size >= AT_ONCE || this.coming.has(key) || performance.now() < (this.lost.get(key) ?? 0)) return null;
    this.coming.add(key);
    pictureTexture(this.gl, `plants/${key}.webp`, { alpha: true, small: true })
      .then(
        (t) => {
          this.art.set(key, t);
          for (const [old, texture] of this.art) {
            if (this.art.size <= KEEP) break;
            if (old === key || this.plants.some((p) => p.kind + p.variant === old)) continue;
            this.gl.deleteTexture(texture);
            this.art.delete(old);
          }
        },
        () => this.lost.set(key, performance.now() + AGAIN),
      )
      .finally(() => this.coming.delete(key));
    return null;
  }

  /** Get one thing ready before anyone goes down: the shader, then the day's plants. False when all are here. */
  warm(day: number): boolean {
    if (this.leaf < 0 && !this.art.size) this.prog.use();
    let more = false;
    for (const kind of new Set(GROWS(day))) for (let variant = 0; variant < this.variants; variant++) if (!this.texture(kind, variant) && !this.lost.has(kind + variant)) more = true;
    return more;
  }

  /** `fade`: 0-1, how far they have stepped back for a portrait. `here`: 0-1, how much of them the winter scene leaves. */
  draw(v: View, spot: Point, fade: number, here: number): void {
    const { gl, prog } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    prog.use();
    const { x, y, w, h } = PLANT_BOX;
    prog.set({ uCam: v.camera, uNight: v.night, uT: v.time, uSway: this.still ? 0 : 0.02, uBox: [x, y, w, h], uInkT: 0 });
    for (const p of this.plants) {
      const t = this.texture(p.kind, p.variant);
      const up = ease(0, 1, p.up);
      const rise = clamp(v.rise * 1.5 - (p.n % 7) * 0.07) * (this.fading ? Number(up > 0) : up);
      if (!t || rise <= 0) continue;
      const { shows, pencil } = this.laid(p);
      const left = lerp(1, shows, this.bare);
      if (left <= 0) continue;
      bind(gl, 0, t);
      prog.set({
        uPencil: pencil * this.bare,
        uModel: placeMatrix(spot.x + p.x * S, p.base * S, spot.z + p.z * S, 0, 0, 0, p.height * S, p.mirror), uRise: rise, uA: (this.fading ? up : 1) * p.alpha * (1 - (p.seat || !this.grassy(p) ? 1 : 0.7) * fade) * here * left, uSeed: p.n, uVeil: p.veil,
      });
      this.square.draw();
    }
  }
}
