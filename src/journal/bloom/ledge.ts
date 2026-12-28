// The plant under an open insect, drawn in the insect's own space (Exo's canvas), so that a petal in front of a foot hides it and a wing in
// front of a petal hides that. The meadow's copy (stand.ts) lies exactly under it when it begins, and rests while this one is up.
import type { Site, Space, Standing } from '../creature/exo/exo.js';
import { bind, program, type Program, unitSquare } from '../gl/gl.ts';
import { clamp, ease, lerp } from '../rules/maths.ts';
import { Desk, Ink } from './ink.ts';
import { type Built, BLOOMS, grown } from './kinds.ts';
import { cross, dot, mix, type V3 } from './mesh.ts';
import { type Seat, seatOn } from './seat.ts';
import { VERTEX } from './stand.ts';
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

// what is at least half there hides what is behind it. Exo tells distances apart from 150 mm before the page to 150 behind it
const FRAGMENT = `uniform sampler2D uG,uFar;uniform float uA,uNight,uVeil,uEye,uMm,uAway;uniform vec2 uRange;in vec2 vU;
void main(){vec4 c=texture(uG,vU);if(c.a<.004)discard;c.rgb=mix(c.rgb,vec3(.965,.953,.905)*c.a,uVeil*(1.-uNight));
 c.rgb=mix(c.rgb,c.rgb*vec3(.34,.40,.62)+vec3(.02,.03,.07)*c.a,uNight);colour=c*uA;
 float n=uRange.x,f=uRange.y,d=2.*f*n/(f+n-(f-n)*(2.*texture(uFar,vU).r-1.)),z=uEye-d*uMm-uAway;
 gl_FragDepth=c.a<.5||uA<.99?1.:clamp((150./uEye-z/150.)/(1.-z/uEye)*.5+.5,0.,1.);}`;
const VEIL = 0.06;
const FADE = 0.2; // seconds
const FACE: V3 = [0, 0, 1];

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
  private readonly prog: Program;
  private readonly desk: Desk;
  private readonly square: { draw(): void };
  private layers: Layer[] = [];

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.prog = program(gl, VERTEX, FRAGMENT);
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
    if (!u || u.alpha <= 0.002) return;
    const { gl, prog } = this;
    const mm = u.mm / u.insect;
    const foot = Math.min(1, lerp(u.foot + 4, v.h / v.px, ease(1.1, 1.4, v.zoom)) / (v.h / v.px));
    const k = Math.min(v.px, 2);
    const [w, h] = [Math.round((v.w / v.px) * k), Math.round((v.h / v.px) * foot * k)];
    for (const l of this.layers) {
      if (l.k <= 0) continue;
      l.ink ??= new Ink(gl, grown(l.kind), this.desk);
      const { bloom } = l.ink;
      const lean = leaned(u.lean);
      let [turn, seat, awake] = [lean, bloom.seat, 0];
      if (l.seat) {
        awake = v.life;
        seat = mix(seat, l.seat.at, awake);
        if (v.site?.on === 'leaf' && l === this.layers.at(-1)) { // laid under its feet
          const n = v.site.n as unknown as V3;
          turn = blend(lean, between(l.up, l.ahead, n, flat(turned(v.site.q as Turn, FACE), n)), awake);
        }
      }
      const sits = Math.round(v.sits * 10) / 10;
      const picture = l.ink.draw({
        w, h, x: (v.x + (u.x - v.x) * (1 - awake)) * k, y: (v.y + (u.y - v.y) * (1 - awake)) * k, scale: mm * v.mm * k,
        turn: then(v.q as Turn, turn), seat, light: u.light, eye: v.eye / mm, deep: true, edge: Math.max(0.8, Math.min(w, 1.8 * h) / 900), over: (u.over / u.mm) * lerp(1, 0.4 + 0.6 * sits, awake),
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, v.w, v.h);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.ALWAYS);
      prog.use();
      prog.set({
        uBox: [-1, 1 - 2 * foot, 2, 2 * foot], uA: ease(0, 1, l.k) * u.alpha, uNight: u.night, uVeil: VEIL, uEye: v.eye, uMm: mm, uAway: 300 * (1 - ease(0, 1, v.sits)), uRange: l.ink.range,
        uG: bind(gl, 0, picture), uFar: bind(gl, 1, l.ink.far!),
      });
      this.square.draw();
      gl.depthFunc(gl.LEQUAL);
    }
    bind(gl, 1, null as unknown as WebGLTexture);
    bind(gl, 0, null as unknown as WebGLTexture);
  }

  /** The insect is a drawing again. */
  rest(): void {
    for (const l of this.layers) l.ink?.drop();
    this.layers = [];
    this.under = null;
    this.full = false;
  }
}
