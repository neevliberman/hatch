// What an insect that has the page to itself rests on: the flower it is most often recorded at, a leaf, or a stalk (rules/home.ts). Those of
// the ground and of trunks have soil or bark behind them instead (around.ts). The 3D ones
// take off from it and come back. Drawn by draw/burin/rests.py and, the milkweed leaf, perch.py.
import type { PlantKind } from '../art/flora.ts';
import { reachOf } from '../art/pictures.ts';
import type { Species } from '../art/species.ts';
import { bind, placeMatrix, program, type Program, unitSquare } from '../gl/gl.ts';
import { pictureTexture } from '../gl/picture.ts';
import { homeOf } from '../rules/home.ts';
import { clamp, ease } from '../rules/maths.ts';
import { S } from '../rules/zoom.ts';
import type { Site } from '../creature/exo/exo.js';
import type { View } from '../view.ts';
import type { Insect } from './insect.ts';
import { VERTEX } from './painter.ts';
import type { Turn } from '../bloom/turns.ts';
import type { Under } from '../bloom/ledge.ts';
import type { Stand, Standing } from '../bloom/stand.ts';

type Rest = 'neck' | 'neck-dry' | 'milkleaf' | 'milkleaf-dry' | 'cherry' | 'stem' | 'stem-dry' | 'stalk' | PlantKind;
interface Shape {
  /** height to width */
  tall: number;
  /** where on it the insect's middle comes, 0-1 from the top left */
  at: readonly [x: number, y: number];
  /** how long it is, millimetres; none: a leaf or a stalk, which is as large as its insect needs */
  mm?: number;
  tilt?: number;
}
const LEAF = { tilt: 0.13 };
const SHAPES: Partial<Record<Rest, Shape>> = {
  milkleaf: { tall: 1792 / 853, at: [0.5, 0.45], ...LEAF }, 'milkleaf-dry': { tall: 1792 / 853, at: [0.5, 0.45], ...LEAF }, cherry: { tall: 2570 / 938, at: [0.5, 0.45], tilt: 0.24 },
  stem: { tall: 1040 / 604, at: [0.47, 0.5], tilt: 0.1 }, 'stem-dry': { tall: 1040 / 604, at: [0.47, 0.5], tilt: 0.1 }, stalk: { tall: 916 / 116, at: [0.82, 0.012], tilt: 0.42 },
  alexanders: { tall: 1009 / 1240, at: [0.54, 0.44], mm: 60 }, aster: { tall: 1091 / 1240, at: [0.33, 0.67], mm: 65 }, bergamot: { tall: 1039 / 1240, at: [0.5, 0.52], mm: 45 },
  blazingstar: { tall: 1240 / 436, at: [0.45, 0.24], mm: 130 }, compass: { tall: 1240 / 1182, at: [0.5, 0.5], mm: 75 }, coneflower: { tall: 1200 / 1240, at: [0.5, 0.24], mm: 90 },
  palecone: { tall: 1200 / 1240, at: [0.5, 0.24], mm: 90 }, goldenrod: { tall: 1240 / 1019, at: [0.44, 0.46], mm: 80 }, lupine: { tall: 1240 / 427, at: [0.55, 0.4], mm: 120 },
  milkweed: { tall: 1127 / 1240, at: [0.5, 0.48], mm: 80 }, phlox: { tall: 1055 / 1240, at: [0.5, 0.5], mm: 60 }, pods: { tall: 1240 / 518, at: [0.5, 0.45], mm: 90 },
  shootingstar: { tall: 1240 / 660, at: [0.42, 0.25], mm: 60 }, spiderwort: { tall: 1121 / 1240, at: [0.46, 0.52], mm: 40 }, susan: { tall: 1236 / 1240, at: [0.47, 0.5], mm: 65 }, violet: { tall: 1111 / 1240, at: [0.5, 0.5], mm: 25 },
};
/** The stems a flower head stands on, which its picture leaves out: from where on it, 0-1 from the top left, and how thick, of its width. */
const NECKS: Partial<Record<Rest, readonly (readonly [x: number, y: number, wide: number])[]>> = {
  alexanders: [[0.555, 0.5, 0.022]], aster: [[0.33, 0.68, 0.022], [0.73, 0.4, 0.022]], bergamot: [[0.5, 0.62, 0.04]], blazingstar: [[0.62, 0.97, 0.1]], compass: [[0.5, 0.6, 0.045]],
  coneflower: [[0.48, 0.5, 0.042]], palecone: [[0.48, 0.5, 0.042]], goldenrod: [[0.555, 0.86, 0.036]], lupine: [[0.45, 0.8, 0.075]], milkweed: [[0.5, 0.75, 0.05]],
  phlox: [[0.58, 0.5, 0.026]], pods: [[0.5, 0.96, 0.1]], spiderwort: [[0.5, 0.5, 0.045]], susan: [[0.5, 0.6, 0.035]], violet: [[0.52, 0.5, 0.035]],
};
/** How thick the stem is, of its picture's width. */
const STEM = 0.045;
const NECK = 979 / 20; // height to width of its picture
/** A flower is as large beside its insect as in life, as far as the page allows: this many times the insect's own length. */
const [LEAST, MOST] = [1.1, 2.5];
const FADE = 0.3; // seconds
const KEEP = 5; // pictures
const REST = 12; // seconds, before the pictures are given back
const AGAIN = 20_000; // ms, after a picture could not be had

const FRAGMENT = `uniform sampler2D uG;uniform float uA,uNight,uVeil;uniform vec2 uOn;in vec2 vU;
void main(){vec4 c=texture(uG,vec2(vU.x,clamp((1.-vU.y)*(1.+uOn.x+uOn.y)-uOn.x,.015*step(.001,uOn.x),1.-.015*step(.001,uOn.y))));if(c.a<.004)discard;
 c.rgb=mix(c.rgb,vec3(.965,.953,.905)*c.a,uVeil*(1.-uNight)); // under paper, so that the insect stands out
 c.rgb=mix(c.rgb,c.rgb*vec3(.34,.40,.62)+vec3(.02,.03,.07)*c.a,uNight);colour=c*uA;}`;
/** Of its height: how far a stalk runs on over the picture and under it, out of sight. */
const runsOn = (r: Rest): [over: number, under: number] => (r.startsWith('stem') ? [1, 1] : r in NECKS ? [0, 0] : [0, 1.5]);

/** Not for one asleep in its winter bed. */
export const rests = (b: Insect): boolean => !b.bed && !b.winter;

/** Whether it has a tall plant in the meadow. */
export const onOf = (b: Insect): 'tall' | 'low' => (b.seat?.on === 'tall' ? 'tall' : 'low');

/** What a species rests on that day; none for those of the ground and of trunks. `stands`: the plant it sits on in the meadow. */
export function restOf(sp: Species, day: number, on: 'tall' | 'low' = 'low', stands: PlantKind | null = null): Rest | null {
  const { at, plant } = homeOf(sp, day, 0, on, stands);
  if (at === 'flower' || at === 'pods') return plant;
  if (at === 'milkleaf') return day > 278 ? 'milkleaf-dry' : 'milkleaf';
  if (at === 'leaf' || at === 'treeleaf') return 'cherry';
  if (at !== 'stem' && at !== 'grass') return null;
  // a dragonfly keeps to the very tip; darners hang on a stem, as those that climb do
  if ((sp.k === 'dragon' || sp.k === 'damsel') && sp.mm < 70) return 'stalk';
  return day < 118 || day > 278 ? 'stem-dry' : 'stem';
}

export class Perch {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly square: { draw(): void };
  private readonly have = new Map<Rest, WebGLTexture | null>();
  /** the last is the one it sits on; those before it are on their way out, as when the day moves on to another flower */
  private layers: { s: number; rest: Rest; k: number }[] = [];
  /** draws the plants with a body (bloom/); 'flat': this browser could not, and has their pictures instead */
  private stand: Stand | 'coming' | 'flat' | null = null;
  /** its insect has a plant that turns with it */
  get bodied(): boolean {
    return this.layers.length > 0 && typeof this.stand === 'object';
  }
  /** how far the visitor has turned the insect, and its plant with it; none: it has no body now */
  turn: Turn | null = null;
  /** the one under the open insect, as it is drawn now, for the insect to take over (bloom/ledge.ts) */
  shown: Omit<Under, 'insect'> | null = null;
  /** it has: nothing to draw here */
  taken = false;
  /** since it was last drawn, seconds */
  private dt = 0;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.prog = program(gl, VERTEX, FRAGMENT);
    this.square = unitSquare(gl);
  }

  /** Load what draws those with a body. */
  private body(): Stand | null {
    if (this.stand === null) {
      this.stand = 'coming';
      import('../bloom/stand.ts').then(({ Stand }) => (this.stand = new Stand(this.gl))).catch(() => (this.stand = 'flat'));
    }
    return typeof this.stand === 'string' ? null : this.stand;
  }

  warm(): void {
    this.body();
  }

  /** There is something to sit on. */
  private ready(rest: Rest): boolean {
    return this.body() !== null || (this.stand === 'flat' && this.get(rest) !== null);
  }

  private get(rest: Rest): WebGLTexture | null {
    if (!this.have.has(rest)) {
      this.have.set(rest, null);
      pictureTexture(this.gl, `rests/${rest === 'palecone' ? 'coneflower' : rest}.webp`, { alpha: true, small: true }).then(
        (t) => {
          this.have.set(rest, t);
          for (const [old, texture] of this.have) {
            if (this.have.size <= KEEP) break;
            if (!texture || old.startsWith('neck') || this.layers.some((l) => l.rest === old)) continue;
            this.gl.deleteTexture(texture);
            this.have.delete(old);
          }
        },
        () => setTimeout(() => this.have.delete(rest), AGAIN),
      );
    }
    return this.have.get(rest)!;
  }

  /** The same, for the body it has in 3D. `metre`: pixels. */
  siteOf(b: Insect, day: number, stands: PlantKind | null, metre: number, lean = 0): Site | null {
    const rest = restOf(b.sp, day, onOf(b), stands);
    if (!rest || !this.ready(rest)) return null; // not before there is something to sit on
    const { tilt = 0, tall } = SHAPES[rest] ?? { tall: 1 };
    const on = rest === 'stalk' || rest.startsWith('stem') ? 'stem' : rest.startsWith('milkleaf') || rest === 'cherry' ? 'leaf' : 'flower';
    if (this.body()?.has(rest)) return { on, kind: rest, dir: Math.round((-tilt * (b.s % 2 ? 1 : -1) * 1800) / Math.PI) / 10 }; // too heavy for the wind
    const dir = Math.round((-(tilt * (b.s % 2 ? 1 : -1) + lean) * 1800) / Math.PI) / 10;
    if (rest === 'stalk') return { on: 'stem', dir };
    if (rest.startsWith('stem')) return { on: 'stem', dir, wide: Math.round((((2.3 * (b.high - b.low)) / tall) * STEM * metre) / 2) };
    return { on, dir };
  }

  step(dt: number): void {
    this.dt += dt;
    if (this.dt < REST || (!this.layers.length && !this.have.size)) return;
    this.body()?.rest();
    this.layers = [];
    for (const [rest, texture] of this.have) {
      if (!texture) continue; // still on its way
      this.gl.deleteTexture(texture);
      this.have.delete(rest);
    }
  }

  /** Says whether there is something under the insect, so that it can cast its shadow on it. `stands`: the plant it had in the meadow. */
  draw(v: View, b: Insect, alpha: number, stands: PlantKind | null, lean = 0): boolean {
    this.shown = null;
    const { gl, prog } = this;
    const want = restOf(b.sp, v.day, onOf(b), stands);
    if (!want || alpha <= 0) return false;
    this.layers = this.layers.filter((l) => l.s === b.s);
    if (this.layers.at(-1)?.rest !== want) {
      this.layers = this.layers.filter((l) => l.rest !== want);
      this.layers.push({ s: b.s, rest: want, k: this.layers.length ? 0 : 1 });
    }
    const [dt, here] = [this.dt, this.ready(want)];
    this.dt = 0;
    const top = this.layers.at(-1)!;
    if (here) for (const l of this.layers) l.k = clamp(l.k + ((l === top ? 1 : -1) * dt) / FADE);
    this.layers = this.layers.filter((l) => l === top || l.k > 0);
    let under = false;
    for (const l of this.layers) {
      const shape = SHAPES[l.rest];
      if (!shape || !l.k || !this.ready(l.rest)) continue;
      under = l.rest !== 'stalk'; // nothing but air behind most of a dragonfly
      const { tall, at, mm, tilt = 0 } = shape;
      const wide = 2 * reachOf(b.sp.i).wide * b.length;
      const long = b.high - b.low;
      const span = Math.max(wide, long);
      let width: number;
      if (mm) width = (span * clamp(mm / b.sp.mm, LEAST, MOST)) / Math.max(1, tall);
      else if (l.rest === 'stalk') width = (span * 1.15) / tall;
      else if (l.rest.startsWith('stem')) width = (2.3 * long) / tall;
      else {
        // as large as in life beside a butterfly; larger than that would hide its edges
        const k = clamp((l.rest === 'cherry' ? 46 : 80) / b.sp.mm, 0.86, 1.45);
        width = Math.max(k * wide, (k * 1.2 * long) / tall / 0.86);
      }
      const height = width * tall;
      const [over, on] = runsOn(l.rest);
      const side = b.s % 2 ? 1 : -1;
      const { x, y } = b.aim;
      // a dragonfly holds the tip under its thorax, not under its middle
      const grip = l.rest === 'stalk' ? b.low + long * (b.sp.k === 'damsel' ? 0.8 : 0.72) : (b.low + b.high) / 2;
      const stand = this.body();
      if (stand?.has(l.rest)) {
        try {
          const standing: Standing = { kind: l.rest, at: [v.spot.x + x * S, (y + grip) * S, v.spot.z], width, lean: tilt * side, turn: this.turn ?? [0, 0, 0, 1], over: !this.turn ? 0 : l.rest === 'cherry' || l.rest.startsWith('milkleaf') ? wide * 0.9 : Math.min(wide, long) * 0.6, alpha: alpha * l.k };
          if (l === top) this.shown = stand.where(v, standing, alpha);
          if (this.taken) stand.pause();
          else stand.draw(v, standing);
        } catch {
          this.stand = 'flat'; // too much for this graphics card
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.disable(gl.DEPTH_TEST);
          gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        }
        continue;
      }
      const texture = this.get(l.rest);
      if (!texture) continue;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      prog.use();
      const put = (box: number[], ends: number[], picture: WebGLTexture) => {
        prog.set({
          uCam: v.camera, uModel: placeMatrix(v.spot.x + x * S, (y + grip) * S, v.spot.z, 0, 0, tilt * side + lean, S, side),
          uBox: box, uSway: 0, uT: 0, uRise: 1, uA: ease(0, 1, alpha) * l.k, uNight: v.night, uOn: ends, uVeil: l.rest === 'goldenrod' ? 0.26 : mm || l.rest === 'cherry' ? 0.42 : 0.24, uG: bind(gl, 0, picture),
        });
        this.square.draw();
      };
      const necks = NECKS[l.rest];
      const neck = necks && this.get(l.rest === 'pods' ? 'neck-dry' : 'neck');
      if (neck)
        for (const [nx, ny, wide] of necks) {
          const long = wide * width * NECK;
          const more = Math.max(0, (4 * span) / long - 1); // down past the foot of the page
          put([width * (nx - at[0] - wide / 2), height * (at[1] - ny) - long * (1 + more), wide * width, long * (1 + more)], [0, more], neck);
        }
      put([-width * at[0], -height * (1 - at[1] + on), width, height * (1 + over + on)], [over, on], texture);
    }
    return under;
  }
}
