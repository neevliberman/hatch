// The plant under an open insect, drawn straight into the insect's own picture (Exo's canvas), so that a petal in front of a foot hides it and a
// wing in front of a petal hides that. The insect throws its real shadow on it, and whatever of the plant would stand between it and the reader
// thins out to a trace: from underneath, or with a spray of flowers in the way, one still sees the insect. The sun stays where it is while one
// walks round. The meadow's copy (stand.ts) lies exactly under this one when it begins, and rests while it is up.
import type { Site, Space, Standing } from '../creature/exo/exo.js';
import { bind, multiply, program, type Program, unitSquare } from '../gl/gl.ts';
import { clamp, ease, lerp } from '../rules/maths.ts';
import { Desk, Ink, rows, type Scene } from './ink.ts';
import { type Built, BLOOMS, grown } from './kinds.ts';
import { add, cross, dot, mix, mul, norm, sub, type V3 } from './mesh.ts';
import { type Seat, seatOn } from './seat.ts';
import { back, between, blend, flat, leaned, NONE, onto, then, type Turn, turned } from './turns.ts';

/** The meadow's plant, as it is drawn there now. */
export interface Under {
  kind: Built;
  /** leaning on the page, radians against the clock */
  lean: number;
  /** where its seat is on the screen, and one of its millimetres: pixels */
  x: number;
  y: number;
  mm: number;
  /** across the insect, pixels: the shadow it casts */
  over: number;
  /** the insect as it lies in the meadow, pixels to a millimetre */
  insect: number;
  alpha: number;
  light: V3;
  night: number;
  /** the page ends here, pixels */
  foot: number;
}

// reads how far off the insect is out of a depth map, for a program that can only read colours
const VERTEX = 'layout(location=0) in vec2 at;void main(){gl_Position=vec4(at*2.-1.,0.,1.);}';
const FRAGMENT = 'uniform sampler2D uFar;void main(){float d=texelFetch(uFar,ivec2(gl_FragCoord.xy),0).r;vec3 e=fract(d*vec3(1.,255.,65025.));e.xy-=e.yz/255.;colour=vec4(e,step(d,.9999));}';
const VEIL = 0.06;
const FADE = 0.2; // seconds
const FACE: V3 = [0, 0, 1];
const MAP = 768; // pixels a side, the insect's shadow
const HALF = 64; // mm, half of what fits on it
const REACH = 48; // mm, from the insect's middle to its wingtips

/** By columns: a place in the plant, turned about its seat, scaled, put where the insect stands. */
const placed = (turn: Turn, seat: V3, mm: number, to: V3): Float32Array => {
  const R = rows(turn);
  const at = [0, 1, 2].map((i) => to[i]! - mm * dot(R[i]!, seat));
  return new Float32Array([...[0, 1, 2].flatMap((c) => [R[0][c]! * mm, R[1][c]! * mm, R[2][c]! * mm, 0]), ...at, 1]);
};

/** A picture of how far off things are, and nothing else. */
function depthMap(gl: WebGL2RenderingContext, w: number, h: number, compare: boolean): { frame: WebGLFramebuffer; map: WebGLTexture } {
  const map = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
  const smooth = compare ? gl.LINEAR : gl.NEAREST;
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, smooth], [gl.TEXTURE_MAG_FILTER, smooth], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  if (compare) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const frame = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.drawBuffers([gl.NONE]);
  gl.bindTexture(gl.TEXTURE_2D, null);
  return { frame, map };
}

interface Layer {
  kind: Built;
  k: number;
  ink: Ink | null;
  seat: Seat | null;
  /** which way that seat faces and its insect looks, in the plant's own space */
  up: V3;
  ahead: V3;
}

export class Ledge {
  /** it covers the meadow's plant, which need not be drawn */
  full = false;
  under: Under | null = null;
  private readonly gl: WebGL2RenderingContext;
  private readonly desk: Desk;
  private reader: { prog: Program; far: ReturnType<typeof depthMap>; frame: WebGLFramebuffer; colour: WebGLRenderbuffer; w: number; h: number } | null = null;
  private shape: { map: WebGLTexture; frame: WebGLFramebuffer; depth: WebGLRenderbuffer; h: number } | null = null;
  private shade: ReturnType<typeof depthMap> | null = null;
  /** what was drawn last, for what is laid over the insect */
  private drawn: { ink: Ink; scene: Scene }[] = [];
  private readonly square: { draw(): void };
  private layers: Layer[] = [];

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.square = unitSquare(gl);
    this.desk = new Desk(gl);
  }

  has = (kind: string): kind is Built => kind in BLOOMS;

  private layer(kind: Built): Layer {
    let l = this.layers.find((o) => o.kind === kind);
    if (!l) this.layers.push((l = { kind, k: this.layers.length ? 0 : 1, ink: null, seat: null, up: FACE, ahead: [0, 1, 0] }));
    return l;
  }

  /** Finds the insect its place on this plant: asked by Exo, which says how its kind stands. */
  fit(under: Under, on: Site['on'], s: Standing): Partial<Site> {
    const l = this.layer(under.kind);
    const mm = under.mm / under.insect; // of the insect, to one of the plant
    const n = s.n as unknown as V3;
    const head = turned(s.q as Turn, FACE);
    const leaf = on === 'leaf';
    // a leaf is held to its insect, whichever way that stands; a flower stands as it grows, and the insect finds its place on it
    const rest = back(leaned(under.lean));
    [l.up, l.ahead] = leaf ? [FACE, [0, 1, 0]] : [turned(rest, n), turned(rest, flat(head, n))];
    const seat = seatOn(grown(l.kind), { on: on === 'leaf' || on === 'stem' ? on : 'flower', up: l.up, head: l.ahead, eye: turned(rest, FACE), low: s.low / mm, wide: (s.rest?.flap[0] ?? 1) < 0.4 });
    l.seat = seat;
    const tip = leaf ? NONE : onto(n, turned(leaned(under.lean), seat.up));
    const hold = (v: readonly number[], site: Standing) => {
      const up = site.n as unknown as V3;
      const a = flat(turned(site.q as Turn, FACE), up);
      const p = v as unknown as V3;
      const left = cross(up, a);
      const [da, dl, h] = seat.hold(dot(p, a) / mm, dot(p, left) / mm);
      return [0, 1, 2].map((i) => (a[i]! * da + left[i]! * dl + up[i]! * h) * mm);
    };
    return { tip, ...(seat.fat ? { fat: seat.fat * mm } : { hold }) };
  }

  step(dt: number, up: boolean): void {
    const { under } = this;
    if (!under) {
      this.full = false;
      return;
    }
    const top = this.layer(under.kind);
    for (const l of this.layers) l.k = clamp(l.k + ((l === top ? 1 : -1) * dt) / FADE);
    for (const l of this.layers) if (!l.k && l !== top) l.ink?.drop();
    this.layers = this.layers.filter((l) => l === top || l.k > 0);
    this.full = up && top.ink !== null && top.k === 1;
  }

  /** All that its picture depends on. */
  key(v: Space): string {
    const u = this.under;
    if (!u) return '';
    return [...this.layers.map((l) => `${l.kind}${l.k.toFixed(2)}${l.seat ? 1 : 0}`), ...[v.x, v.y, u.x, u.y, u.foot].map((x) => x.toFixed(1)), (u.mm / u.insect * v.mm).toFixed(3), u.lean.toFixed(4), ...v.q.map((x) => x.toFixed(4)),
      v.life.toFixed(3), v.sits.toFixed(2), u.alpha.toFixed(2), u.night.toFixed(2), ...u.light.map((x) => x.toFixed(3)), ...(v.site ? [...v.site.n, ...v.site.q].map((x) => x.toFixed(3)) : [])].join();
  }

  draw(v: Space): void {
    const u = this.under;
    this.drawn = [];
    if (!u || u.alpha <= 0.002) return;
    const { gl } = this;
    const mm = u.mm / u.insect;
    const sits = ease(0, 1, v.sits);
    const eye: V3 = [0, 0, v.eye];
    const n = (v.site ? turned(v.q as Turn, v.site.n as unknown as V3) : FACE) as V3;
    const mid = add(v.mid as unknown as V3, mul(n, 6));
    // how much of its underside one sees, and so how much of what it stands on is in the way
    const below = ease(-0.12, 0.35, -dot(n, norm(sub(eye, mid))));
    const light = turned(v.q as Turn, norm(u.light));
    const fall = sits > 0 && v.site ? this.fall(v, light, mid) : null;
    const shape = this.outline(v);
    const foot = Math.min(1, lerp(u.foot + 4, v.h / v.px, ease(1.1, 1.4, v.zoom)) / (v.h / v.px));
    for (const l of this.layers) {
      if (l.k <= 0) continue;
      l.ink ??= new Ink(gl, grown(l.kind), this.desk);
      const lean = leaned(u.lean);
      let [turn, seat, awake] = [lean, l.ink.bloom.seat, 0];
      if (l.seat) {
        awake = v.life;
        seat = mix(seat, l.seat.at, awake);
        if (v.site?.on === 'leaf' && l === this.layers.at(-1)) { // laid under its feet
          const up = v.site.n as unknown as V3;
          turn = blend(lean, between(l.up, l.ahead, up, flat(turned(v.site.q as Turn, FACE), up)), awake);
        }
      }
      turn = then(v.q as Turn, turn);
      const to: V3 = [((u.x - v.x) * (1 - awake)) / v.mm, ((v.y - u.y) * (1 - awake)) / v.mm, 0];
      const model = placed(turn, seat, mm, to);
      const own = (p: V3): V3 => add(seat, mul(turned(back(turn), sub(p, to)), 1 / mm));
      const over = lerp(1, 0.4 + 0.6 * v.sits, awake) * (u.over / u.mm);
      const scene: Scene = {
        w: v.w, h: v.h, cam: multiply(v.cam as Float32Array, model), from: fall ? multiply(fall, model) : model, cast: fall && this.shade!.map, real: fall ? sits : 0,
        over: [...own([to[0], to[1], (2 + over * 0.2) * mm]), over / 2 || 0.001], eye: own(eye), light: norm(turned(back(turn), light)), edge: Math.max(0.8, Math.min(v.w, 1.8 * v.h) / 900) * (0.8 + 0.2 * v.zoom ** 0.5),
        night: u.night, veil: VEIL, gone: 1 - ease(0, 1, l.k) * u.alpha, mid: [...own(mid), REACH / mm], cut: [lerp(22, 0.5, below) / mm, lerp(9, 3, below) / mm, awake * lerp(0.85, 1, below)], shape,
      };
      // while the insect is in the air, all of the plant is behind it
      gl.depthRange(lerp(0.9, 0, sits), 1);
      gl.scissor(0, Math.round(v.h * (1 - foot)), v.w, v.h);
      l.ink.into(scene);
      this.drawn.push({ ink: l.ink, scene });
    }
    gl.depthRange(0, 1);
    gl.disable(gl.SCISSOR_TEST);
  }

  /** What stands before the insect, as a trace over it. */
  over(): void {
    const { gl, drawn } = this;
    if (!drawn.length) return;
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    for (const { ink, scene } of drawn) if (scene.cut[2] > 0.02) ink.into(scene, true);
  }

  /** The insect's own shadow, as the sun sees it. @returns from the insect's space to that map's */
  private fall(v: Space, light: V3, mid: V3): Float32Array {
    const { gl } = this;
    this.shade ??= depthMap(gl, MAP, MAP, true);
    const x = norm(cross(Math.abs(light[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], light));
    const y = cross(light, x);
    const turn = new Float32Array([x[0], y[0], light[0], 0, x[1], y[1], light[1], 0, x[2], y[2], light[2], 0, -dot(x, mid), -dot(y, mid), -dot(light, mid), 1]);
    const flatly = new Float32Array([1 / HALF, 0, 0, 0, 0, 1 / HALF, 0, 0, 0, 0, -1 / HALF / 2, 0, 0, 0, 0, 1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shade.frame);
    gl.viewport(0, 0, MAP, MAP);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    v.cast(flatly, (m) => multiply(turn, m));
    return multiply(flatly, turn);
  }

  /** The insect as it is on the screen now, small. */
  private outline(v: Space): WebGLTexture {
    const { gl } = this;
    const [w, h] = [160, Math.round((160 * v.h) / v.w)];
    if (this.shape?.h !== h) {
      if (this.shape) this.unshape();
      const map = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.texStorage2D(gl.TEXTURE_2D, 3, gl.RGBA8, w, h);
      for (const [k, to] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, to);
      const frame = gl.createFramebuffer()!;
      const depth = gl.createRenderbuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      this.shape = { map, frame, depth, h };
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shape!.frame);
    gl.viewport(0, 0, w, h);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    v.cast(v.cam as Float32Array);
    bind(gl, 1, this.shape!.map);
    gl.generateMipmap(gl.TEXTURE_2D);
    return this.shape!.map;
  }
  private unshape(): void {
    const { gl, shape } = this;
    gl.deleteFramebuffer(shape!.frame);
    gl.deleteRenderbuffer(shape!.depth);
    gl.deleteTexture(shape!.map);
    this.shape = null;
  }

  /** What one goes round: what of the insect lies nearest the middle of the screen, seen from where one started, in millimetres. */
  focus(v: Space, wide: number, tall: number): V3 | null {
    const { gl } = this;
    if (!v.cam) return null;
    const [w, h] = [72, Math.round((72 * tall) / wide)];
    if (this.reader?.h !== h) {
      if (this.reader) this.unread();
      const frame = gl.createFramebuffer()!;
      const b = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, b);
      this.reader = { prog: program(gl, VERTEX, FRAGMENT), far: depthMap(gl, w, h, false), frame, colour: b, w, h };
    }
    const { prog, far, frame } = this.reader!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, far.frame);
    gl.viewport(0, 0, w, h);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    v.cast(v.cam as Float32Array);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    prog.use();
    prog.set({ uFar: bind(gl, 0, far.map) });
    this.square.draw();
    const seen = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, seen);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, v.w, v.h);
    let [best, least] = [-1, Infinity];
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const away = Math.hypot(i + 0.5 - w / 2, j + 0.5 - h / 2);
        if (seen[(j * w + i) * 4 + 3]! > 128 && away < least) [best, least] = [j * w + i, away];
      }
    if (best < 0) return null;
    const [r, g, b] = [0, 1, 2].map((k) => seen[best * 4 + k]! / 255) as [number, number, number];
    const d = 2 * (r + g / 255 + b / 65025) - 1;
    const c = v.cam;
    // back through the camera, whose matrix is known to be a plain one
    const z = (d - c[14]!) / (c[10]! - c[11]! * d);
    const one = 1 + c[11]! * z;
    const x = ((2 * ((best % w) + 0.5)) / w - 1) * one - c[8]! * z - c[12]!;
    const y = ((2 * (Math.floor(best / w) + 0.5)) / h - 1) * one - c[9]! * z - c[13]!;
    // from a little way off one goes round its body; up close, round the very thing one looks at
    return turned(back(v.q as Turn), mix(v.mid as unknown as V3, [x / c[0]!, y / c[5]!, z], ease(2.4, 7, v.zoom)));
  }
  private unread(): void {
    const { gl, reader } = this;
    gl.deleteFramebuffer(reader!.frame);
    gl.deleteRenderbuffer(reader!.colour);
    gl.deleteFramebuffer(reader!.far.frame);
    gl.deleteTexture(reader!.far.map);
    this.reader = null;
  }

  /** The insect is a drawing again. */
  rest(): void {
    for (const l of this.layers) l.ink?.drop();
    this.layers = [];
    this.drawn = [];
    this.under = null;
    this.full = false;
  }
}
