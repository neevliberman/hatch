// The winter scene: one engraved picture of the ground cut open, and the sleepers in it, small from one sheet and sharp once opened
// (scripts/take-drawings.mjs). It is moved about like the map. Without a signal the meadow falls back to rows of single beds.
import { fileUrl } from '../../core/files.ts';
import type { Art, Part } from '../art/shelf.ts';
import type { Species } from '../art/species.ts';
import { make } from '../art/studio.ts';
import { bind, drawingTexture, program, type Program, unitSquare } from '../gl/gl.ts';
import { pictureTexture } from '../gl/picture.ts';
import { type At, type BedKind, type Box4, DOOR, hold, pixels, type Place, settle } from '../rules/beds.ts';
import { clamp, ease, follow, lerp } from '../rules/maths.ts';
import { S, type Screen } from '../rules/zoom.ts';
import type { View } from '../view.ts';
import { Around } from './around.ts';
import data from './beds.json';

type Entry = [kind: BedKind, x: number, y: number, w: number, h: number, bx: number, by: number, bw: number, bh: number, tall: number, stem?: number];
const OF = data.of as unknown as Record<string, Entry | undefined>;
/** Those that hang from a twig or a stem: the same drawing with its twig going on past the page, from the lower left corner of the other. */
const NEAR = data.near as unknown as Record<string, [tall: number, box: [number, number, number, number]] | undefined>;
const PLACES = data.slots as unknown as Place[];
const BOX = data.box as unknown as Box4;

/** One sleeper's place in the scene. */
export interface Bed {
  kind: BedKind;
  x: number;
  y: number;
  /** meters to one unit of its drawing */
  scale: number;
  /** its longer side, meters */
  long: number;
  /** on a twig or a blade that goes on past the page, with air behind it */
  open: boolean;
  /** how far under its place its name goes, and how far it hangs below it */
  name: number;
  hang: number;
}

const VERTEX = `layout(location=0) in vec2 at;uniform mat4 uCam;uniform vec3 uAt;uniform vec4 uBox;out vec2 vU;
void main(){vU=at;gl_Position=uCam*vec4(uAt+vec3(uBox.xy+at*uBox.zw,0.)*${S.toFixed(2)},1.);}`;
const FRAGMENT = `uniform sampler2D uScene,uCap;uniform float uSnow,uA,uNight;in vec2 vU;
void main(){vec2 q=vec2(vU.x,1.-vU.y);vec4 c=texture(uScene,q),s=texture(uCap,q)*smoothstep(0.,.5,uSnow);c=s+c*(1.-s.a);
 c.rgb=mix(c.rgb,c.rgb*vec3(.34,.40,.62)+vec3(.02,.03,.07)*c.a,uNight);
 colour=c*uA*smoothstep(0.,.02,vU.x)*smoothstep(0.,.02,1.-vU.x)*smoothstep(0.,.09,vU.y)*smoothstep(0.,.07,1.-vU.y);}`;

const REST = 12; // seconds after winter, when its pictures are given up
const SINK = 3; // seconds from the branches to the ground
const AGAIN = 20_000; // ms, after the pictures could not be had

export class Beds {
  /** 0-1: how far the scene has come up */
  shown = 0;
  /** where the middle of the screen looks */
  at: At = { ...DOOR };
  /** the visitor has looked around */
  moved = false;
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly square: { draw(): void };
  private readonly still: boolean;
  private readonly cast: readonly Species[];
  private state: 'unasked' | 'coming' | 'ready' | 'lost' = 'unasked';
  private scene: WebGLTexture | null = null;
  private cap: WebGLTexture | null = null;
  private readonly arts = new Map<number, Art>();
  private speed = { x: 0, y: 0 };
  private to: At | null = null;
  /** the way in: from the branches to the ground */
  private sink: { from: number; to: number; t: number } | null = null;
  private dragged = false;
  /** for how long nobody has seen it, seconds */
  private unused = 0;
  private others = 1;
  private readonly around: Around;
  private readonly beds = new Map<number, Bed>();
  private sharp: { s: number; art: Art | null; k: number } | null = null;
  private screen: Screen = { w: 1, h: 1 };
  private foot = 0;

  constructor(gl: WebGL2RenderingContext, cast: readonly Species[], still: boolean) {
    this.gl = gl;
    this.cast = cast;
    this.still = still;
    this.prog = program(gl, VERTEX, FRAGMENT);
    this.square = unitSquare(gl);
    this.around = new Around(gl, still);
  }

  /** Is the scene here? Asks for it the first time. `then`: it has come, or cannot be had. */
  ready(then: () => void): 'coming' | 'ready' | 'lost' {
    if (this.state !== 'unasked') return this.state;
    this.state = 'coming';
    const get = (name: string) => pictureTexture(this.gl, `beds/${name}.webp`, { alpha: true, small: true });
    Promise.allSettled([get('section'), get('section-snow'), get('beds'), get('beds-pen')])
      .then((all) => {
        const here = all.flatMap((o) => (o.status === 'fulfilled' ? [o.value] : []));
        if (here.length === all.length) return here;
        for (const t of here) this.gl.deleteTexture(t); // half a scene is of no use, and large
        throw new Error('the winter scene');
      })
      .then(
        ([scene, cap, ink, pencil]) => {
          [this.scene, this.cap] = [scene!, cap!];
          const n = data.sheet;
          this.cast.forEach((sp, s) => {
            const e = OF[sp.i];
            if (!e) return;
            const [, x, y, w, h] = e;
            const part: Part = { box: boxOf(e), ink: ink!, pencil: pencil!, cut: [x / n, (y + h) / n, w / n, -h / n], gray: true };
            this.arts.set(s, { body: part, wing: null });
          });
          this.state = 'ready';
        },
        () => {
          this.state = 'lost';
          setTimeout(() => (this.state = 'unasked'), AGAIN);
        },
      )
      .finally(then);
    return this.state;
  }

  /** Who sleeps where. */
  settle(sleepers: readonly number[]): Map<number, Bed> {
    const out = new Map<number, Bed>();
    this.beds.clear();
    const kinds = settle(sleepers, (s) => OF[this.cast[s]!.i]?.[0], PLACES);
    for (const [s, [kind, x, y]] of kinds) {
      const e = OF[this.cast[s]!.i];
      if (!e) continue;
      const [bw, bh] = [e[7], e[8]];
      const long = kind === 'stem' ? 0.46 : kind === 'bark' ? 0.27 : kind === 'wood' || kind === 'soil' ? 0.34 : kind === 'twig' ? 0.44 : lerp(0.24, 0.32, clamp(this.cast[s]!.mm / 70));
      const scale = long / Math.max(bw, bh);
      out.set(s, { kind, x, y, scale, long, open: NEAR[this.cast[s]!.i] !== undefined, name: kind === 'stem' ? 0.23 : (scale * bh) / 2, hang: kind === 'twig' ? scale * bh * (bh > bw ? 0.42 : 0.1) : 0 });
    }
    for (const [s, bed] of out) this.beds.set(s, bed);
    return out;
  }
  /** Its drawing; `near`: sharp, once that is here. */
  art = (s: number): Art | null => this.arts.get(s) ?? null;
  /** The sharp drawing of the one that is open, and how far it lies over the small one. */
  over(s: number): { art: Art; k: number } | null {
    return this.sharp?.s === s && this.sharp.art ? { art: this.sharp.art, k: this.sharp.k } : null;
  }

  /** Come in among the branches, and sink to the ground. */
  enter(): void {
    const to = this.hold(DOOR);
    this.stop();
    this.at = to;
    if (this.still) return;
    this.at = this.hold({ x: to.x, y: to.y + 1.05 });
    this.sink = { from: this.at.y, to: to.y, t: 0 };
  }
  private stop(): void {
    this.to = this.sink = null;
    this.speed = { x: 0, y: 0 };
  }
  private hold = (p: At): At => hold(p, BOX, this.screen, this.foot);
  resize(screen: Screen, foot: number): void {
    this.screen = screen;
    this.foot = foot;
    this.at = this.hold(this.at);
  }
  /** Moved by a finger, pixels; `dt`: seconds since the last. */
  drag(dx: number, dy: number, dt: number): void {
    const px = pixels(this.screen);
    this.to = this.sink = null;
    this.dragged = this.moved = true;
    this.at = this.hold({ x: this.at.x - dx / px, y: this.at.y + dy / px });
    const each = 1 / Math.max(0.008, dt);
    this.speed = { x: lerp(this.speed.x, (-dx / px) * each, 0.4), y: lerp(this.speed.y, (dy / px) * each, 0.4) };
  }
  /** Let go. `rested`: the finger had stopped before, so the scene does too. */
  drop(rested: boolean): void {
    this.dragged = false;
    if (rested) this.speed = { x: 0, y: 0 };
  }
  /** Look at a place. */
  go(x: number, y: number): void {
    this.stop();
    const to = this.hold({ x, y });
    if (this.still) this.at = to;
    else this.to = to;
  }
  /** Look there at once. */
  jump(x: number, y: number): void {
    this.stop();
    this.at = this.hold({ x, y });
  }
  /** With the keyboard: a step to a side. */
  nudge(x: -1 | 0 | 1, y: -1 | 0 | 1): void {
    const from = this.to ?? this.at;
    this.moved = true;
    this.go(from.x + x * Math.min(1.6, (this.screen.w / pixels(this.screen)) * 0.6), from.y + y * 0.7);
  }

  /** `on`: the meadow is asleep. `held`: the one that is open; it has the page to itself. */
  step(dt: number, on: boolean, held: number | null, rise: number): void {
    this.shown = this.still ? Number(on) : clamp(this.shown + (on ? dt : -dt) * 0.9);
    this.unused = on || this.shown ? 0 : this.unused + dt;
    if (this.unused > REST && this.state === 'ready') this.forget();
    const alone = Number(held === null);
    this.others = this.still ? alone : lerp(this.others, alone, follow(4, dt));
    this.around.step(dt, (on && held !== null && this.beds.get(held)) || null);
    const { at, speed: v } = this;
    if (on && !this.dragged) {
      if (this.sink) {
        if (rise > 0.9) this.sink.t = Math.min(1, this.sink.t + dt / SINK);
        this.at = { x: at.x, y: lerp(this.sink.from, this.sink.to, ease(0, 1, this.sink.t)) };
        if (this.sink.t === 1) this.sink = null;
      } else if (this.to) {
        const k = follow(4.5, dt);
        this.at = { x: lerp(at.x, this.to.x, k), y: lerp(at.y, this.to.y, k) };
        if (Math.hypot(this.at.x - this.to.x, this.at.y - this.to.y) < 0.003) this.to = null;
      } else if (held === null && Math.hypot(v.x, v.y) > 0.01) {
        this.at = this.hold({ x: at.x + v.x * dt, y: at.y + v.y * dt });
        const slower = Math.exp(-dt * 4.2);
        this.speed = { x: v.x * slower, y: v.y * slower };
      }
    }
    if (held !== null && on && this.sharp?.s !== held) this.sharpen(held);
    const { sharp } = this;
    if (!sharp?.art) return;
    const open = sharp.s === held;
    sharp.k = this.still ? Number(open) : clamp(sharp.k + (open ? dt : -dt) * 4);
    if (!open && !sharp.k) this.blur();
  }
  private sharpen(s: number): void {
    this.blur();
    const sp = this.cast[s]!;
    const e = OF[sp.i];
    if (!e) return;
    const it: NonNullable<typeof this.sharp> = { s, art: null, k: 0 };
    this.sharp = it;
    const { x, y, w, h } = boxOf(e);
    const near = NEAR[sp.i];
    const tall = near ? near[0] : e[9];
    const box: Box4 = near ? [x + near[1][0], y + near[1][1], near[1][2], near[1][3]] : [x, y, w, h];
    make({ make: 'picture', url: fileUrl(`journal/beds/${sp.i}-${near ? 'near' : 'bed'}.webp`), height: tall, parts: [[0, 0, 0, tall, ...box]] }).then(
      ([ink, pencil]) => {
        if (this.sharp === it) it.art = { body: { box: ink!.box, ink: drawingTexture(this.gl, ink!), pencil: drawingTexture(this.gl, pencil!) }, wing: null };
      },
      () => setTimeout(() => this.sharp === it && !it.art && (this.sharp = null), AGAIN),
    );
  }
  /** Winter is over: its pictures take 100 MB, which a phone would rather have back. */
  private forget(): void {
    const { body } = this.arts.values().next().value!;
    for (const t of [this.scene, this.cap, body.ink, body.pencil]) this.gl.deleteTexture(t);
    this.around.forget();
    this.scene = this.cap = null;
    this.arts.clear();
    this.state = 'unasked';
  }
  private blur(): void {
    const part = this.sharp?.art?.body;
    if (part) {
      this.gl.deleteTexture(part.ink);
      this.gl.deleteTexture(part.pencil);
    }
    this.sharp = null;
  }
  /** Gone: the next meadow starts afresh. */
  leave(): void {
    this.stop();
    this.shown = 0;
    this.blur();
  }

  /** The way it draws the camera along, 0-1. */
  get pull(): number {
    return ease(0, 1, this.shown);
  }
  /** How clearly a sleeper shows: they come up with the scene. */
  opacity = (rise: number) => ease(0.3, 0.95, rise) * ease(0.2, 1, this.shown);

  draw(v: View): void {
    if (!this.scene || !this.cap || this.shown <= 0) return;
    const here = this.pull * ease(0.15, 0.8, v.rise);
    if (!this.around.covers()) this.section(v, here * this.others, this.scene, this.cap);
    this.around.draw(v, here);
  }
  private section(v: View, alpha: number, scene: WebGLTexture, cap: WebGLTexture): void {
    if (alpha <= 0.002) return;
    const { gl, prog } = this;
    const [x0, y0, x1, y1] = BOX;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    prog.use();
    prog.set({
      uCam: v.camera, uAt: [v.spot.x, 0, v.spot.z], uBox: [x0, y0, x1 - x0, y1 - y0], uSnow: v.snow, uA: alpha, uNight: v.night,
      uScene: bind(gl, 0, scene), uCap: bind(gl, 1, cap),
    });
    this.square.draw();
  }
}

const boxOf = ([, , , , , , , w, h, , stem]: Entry) => ({ x: -w * (stem ?? 0.5), y: -h / 2, w, h });
