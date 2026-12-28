// Lays a plant that has a body under the open insect. Loaded, and built, when the first one is wanted; until then its flat picture stands in.
import type { Mat4 } from '../gl/gl.ts';
import { bind, program, type Program, project, unitSquare } from '../gl/gl.ts';
import { clamp, ease } from '../rules/maths.ts';
import { S, unitsPerPixel } from '../rules/zoom.ts';
import type { View } from '../view.ts';
import { Desk, Ink } from './ink.ts';
import type { Under } from './ledge.ts';
import { BLOOMS, type Built, grown } from './kinds.ts';
import type { V3 } from './mesh.ts';
import { leaned, then, type Turn } from './turns.ts';

export type { Built };

/** Lays the picture of a plant on the page. */
export const VERTEX = `layout(location=0) in vec2 at;uniform vec4 uBox;out vec2 vU;void main(){vU=at;gl_Position=vec4(uBox.xy+at*uBox.zw,0.,1.);}`;
const FRAGMENT = `uniform sampler2D uG;uniform float uA,uNight,uVeil;in vec2 vU;
void main(){vec4 c=texture(uG,vU);if(c.a<.004)discard;c.rgb=mix(c.rgb,vec3(.965,.953,.905)*c.a,uVeil*(1.-uNight)); // a breath of paper
 c.rgb=mix(c.rgb,c.rgb*vec3(.34,.40,.62)+vec3(.02,.03,.07)*c.a,uNight);colour=c*uA;}`;
const VEIL = 0.06;
const STEP = 64; // CSS pixels

export interface Standing {
  kind: Built;
  /** where its insect stands, in the meadow */
  at: V3;
  /** how wide it is drawn, in lengths of the meadow's drawings */
  width: number;
  turn: Turn;
  /** leaning on the page, radians */
  lean: number;
  /** the insect's own size, the same way, once it has a body to cast a shadow */
  over: number;
  alpha: number;
}

/** The low sun of an hour comes from its own side. */
const lightOf = ({ gold: low, side }: View): V3 => [-0.45 + low * (0.45 + 0.95 * side), 0.72 - 0.42 * low, 0.55];

export class Stand {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly desk: Desk;
  private readonly square: { draw(): void };
  private readonly inks = new Map<Built, Ink>();

  has(kind: string): kind is Built {
    return kind in BLOOMS;
  }

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.prog = program(gl, VERTEX, FRAGMENT);
    this.square = unitSquare(gl);
    this.desk = new Desk(gl);
  }

  /** The same on the screen, for who draws it there instead: the insect's own size counts whether or not it casts a shadow here. */
  where(v: View, s: Standing, alpha: number): Omit<Under, 'insect'> {
    const metre = S / unitsPerPixel(v, v.R);
    const { x, y } = project(v.camera as Mat4, ...(s.at as [number, number, number]), v.w, v.h);
    return { kind: s.kind, lean: s.lean, x, y, mm: (s.width * metre) / grown(s.kind).wide, over: s.over * metre, alpha: ease(0, 1, clamp(alpha)), light: lightOf(v), night: v.night, foot: v.foot };
  }

  draw(v: View, s: Standing): void {
    const { gl, prog } = this;
    let ink = this.inks.get(s.kind);
    if (!ink) {
      for (const [kind, old] of [...this.inks].slice(0, -1)) { // the one before is still on its way out
        old.drop();
        this.inks.delete(kind);
      }
      this.inks.set(s.kind, (ink = new Ink(gl, grown(s.kind), this.desk)));
    }
    const metre = S / unitsPerPixel(v, v.R); // CSS pixels
    const p = project(v.camera as Mat4, ...(s.at as [number, number, number]), v.w, v.h);
    const { reach, seat } = ink.bloom;
    const scale = (s.width * metre) / ink.bloom.wide;
    // as much of the page as it can reach, down to the caption
    const wide = (reach * 1.25 + Math.hypot(...seat)) * scale;
    // in steps, so that its room is not cleared and made anew as it grows
    const [x0, x1] = [Math.max(0, STEP * Math.floor((p.x - wide) / STEP)), Math.min(v.w, STEP * Math.ceil((p.x + wide) / STEP))];
    const [y0, y1] = [Math.max(0, STEP * Math.floor((p.y - wide) / STEP)), Math.min(v.h, STEP * Math.ceil((v.foot + 4) / STEP))];
    if (x1 - x0 < 8 || y1 - y0 < 8) return;
    const k = Math.min(v.ratio, 2);
    const picture = ink.draw({ w: Math.round((x1 - x0) * k), h: Math.round((y1 - y0) * k), x: (p.x - x0) * k, y: (p.y - y0) * k, scale: scale * k, turn: then(s.turn, leaned(s.lean)), light: lightOf(v), over: (s.over * metre) / scale });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    prog.use();
    prog.set({ uBox: [(2 * x0) / v.w - 1, 1 - (2 * y1) / v.h, (2 * (x1 - x0)) / v.w, (2 * (y1 - y0)) / v.h], uA: ease(0, 1, clamp(s.alpha)), uNight: v.night, uVeil: VEIL, uG: bind(gl, 0, picture) });
    this.square.draw();
  }

  /** Another draws it for now (ledge.ts), so its picture is not needed. */
  pause(): void {
    for (const ink of this.inks.values()) ink.clear();
  }
  /** Nothing has been drawn for a while. */
  rest(): void {
    for (const ink of this.inks.values()) ink.drop();
    this.inks.clear();
  }
}
