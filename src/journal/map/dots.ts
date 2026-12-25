// Every photo of the last three weeks, in one dark ink that no season uses. How they gather into marks: rules/marks.ts.
import type { Species } from '../art/species.ts';
import type { Dots } from '../data/journal.ts';
import { program, type Program } from '../gl/gl.ts';
import { comb, DRIES, Marks, radius, wet } from '../rules/marks.ts';
import { clamp, ease } from '../rules/maths.ts';
import { xOf, zOf } from '../rules/space.ts';
import { unitsPerPixel } from '../rules/zoom.ts';
import type { View } from '../view.ts';

// a drop of ink: not quite round, with a thin rim of paper that keeps it apart from the woods under it
const VERTEX = `layout(location=0) in vec4 mark_;uniform mat4 uCam;uniform float uRatio;out float vA,vS,vR;
void main(){vS=fract(sin(dot(floor(mark_.xy*64.),vec2(12.99,78.23)))*437.58);vA=mark_.w;vR=mark_.z*uRatio;
 gl_Position=uCam*vec4(mark_.x,0.,mark_.y,1.);gl_PointSize=2.*(vR+1.6*uRatio)+2.;}`;
const FRAGMENT = `uniform float uA,uNight,uRatio;in float vA,vS,vR;
void main(){vec2 p=(gl_PointCoord-.5)*(2.*(vR+1.6*uRatio)+2.);float a=atan(p.y,p.x),r=length(p)*(1.+min(.05,.25/vR)*(sin(a*3.+vS*40.)+.6*sin(a*5.+vS*90.)));
 float ink=1.-smoothstep(vR-.7,vR+.7,r),rim=(1.-smoothstep(vR+.3*uRatio,vR+1.3*uRatio,r))*.55*(1.-uNight),glow=uNight*.35*(1.-smoothstep(vR*.6,vR+1.6*uRatio,r));
 vec3 c=mix(vec3(.290,.098,.200),vec3(1.,.86,.56),uNight);float o=ink*.94;vec4 k=vec4(vec3(.984,.965,.918)*rim,rim)*(1.-o)+vec4(c*o,o);k+=vec4(c,1.)*glow*(1.-k.a);colour=k*vA*uA;}`;

/** The first photo of that day or later; they are in order. */
function from(days: Uint16Array, day: number): number {
  let low = 0;
  let high = days.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (days[mid]! < day) low = mid + 1;
    else high = mid;
  }
  return low;
}

export class DotLayer {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly box: number[];
  private readonly parts: Dots[] = [];
  private readonly array: WebGLVertexArrayObject;
  private readonly buffer: WebGLBuffer;
  private readonly marks = new Marks();
  private sent = new Float32Array(4 * 1024);
  private count = 0;
  private drawn = '';
  /** the width of the honeycomb's cells, the one before it, and how far the change is, 0-1 */
  private cell = 0;
  private before = 0;
  private turned = 1;
  /** the one species to show, or null for all */
  only: number | null = null;
  /** only the insects that fly at night */
  dark = false;
  /** photos per week, by species */
  private readonly byWeek: Uint16Array[];
  private readonly cast: readonly Species[];

  constructor(gl: WebGL2RenderingContext, cast: readonly Species[], box: readonly [s: number, n: number, w: number, e: number]) {
    this.gl = gl;
    this.prog = program(gl, VERTEX, FRAGMENT);
    this.cast = cast;
    const [s, n, w, e] = box;
    this.byWeek = cast.map(() => new Uint16Array(53));
    this.box = [xOf(w), zOf(s), xOf(e) - xOf(w), zOf(n) - zOf(s)];
    this.array = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    gl.bindVertexArray(this.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  /** `d`: a part of the year, in order of its days. */
  add(d: Dots): void {
    if (!d.day.length) return;
    for (let k = 0; k < d.day.length; k++) this.byWeek[d.sp[k]!]![Math.floor(d.day[k]! / 7)]!++;
    this.parts.push(d);
  }

  /** How many parts have arrived. */
  get size(): number {
    return this.parts.length;
  }
  weeks = (s: number): Uint16Array => this.byWeek[s]!;

  /** One honeycomb's marks, as `x, z, radius, strength`. */
  private gather(day: number, cell: number, unit: number, one: number, strength: number): void {
    const { marks, box, only, dark, cast } = this;
    marks.clear();
    for (const { day: days, x, y, sp } of this.parts) {
      const n = days.length;
      if (day < days[0]! || day > days[n - 1]! + DRIES + 1) continue;
      for (let k = from(days, day - DRIES - 1); k < n && days[k]! <= day; k++) {
        const age = day - days[k]! - ((k * 0.618) % 1); // through the day, not all at midnight
        if (age < 0 || age >= DRIES) continue;
        const s = sp[k]!;
        if (only !== null ? s !== only : dark && !cast[s]!.n) continue;
        const left = wet(age);
        if (left > 0.02) marks.add(box[0]! + (x[k]! / 4095) * box[2]!, box[1]! + (y[k]! / 4095) * box[3]!, left, cell);
      }
    }
    const size = (n: number) => radius(n, cell / unit, one);
    marks.settle(cell, (n) => size(n) * unit);
    if ((this.count + marks.count) * 4 > this.sent.length) {
      const more = new Float32Array((this.count + marks.count) * 8);
      more.set(this.sent);
      this.sent = more;
    }
    for (let k = 0; k < marks.count; k++) {
      const o = 4 * this.count++;
      this.sent[o] = marks.out[3 * k]!;
      this.sent[o + 1] = marks.out[3 * k + 1]!;
      this.sent[o + 2] = size(marks.out[3 * k + 2]!);
      this.sent[o + 3] = strength;
    }
  }

  /** still going from one honeycomb to the next */
  get busy(): boolean {
    return this.turned < 1;
  }

  /** Not drawn for now: nothing is left half done. */
  rest(): void {
    this.turned = 1;
  }

  /** `dt`: seconds */
  draw(v: View, dt: number): void {
    // last, once the opening has drawn the map; and gone before the snow, when the map counts who is hiding instead
    const alpha = (1 - v.dive) * ease(0.7, 1, v.drawn) * (1 - ease(336, 346, v.day));
    if (v.dive > 0.98 || alpha <= 0) return this.rest();
    const { gl } = this;
    gl.bindVertexArray(this.array);
    const unit = unitsPerPixel(v, v.R);
    const cell = comb(unit, this.cell);
    if (cell !== this.cell) {
      // the clearer of the two gives way: a fast zoom passes several
      if (this.turned >= 0.5) this.before = this.cell;
      this.turned = this.cell ? 0 : 1;
      this.cell = cell;
    } else this.turned = Math.min(1, this.turned + dt / 0.25);
    const now = [this.turned, Math.round(v.day * 8), v.R.toFixed(4), v.h, this.only, this.dark, this.size].join();
    if (now !== this.drawn) {
      this.drawn = now;
      this.count = 0;
      const one = clamp(1.15 * (14 / v.R) ** 0.45, 1.05, 3.4) * (this.only === null ? clamp(v.h / 760, 0.75, 1) : 1.3);
      if (this.turned > 0) this.gather(v.day, cell, unit, one, this.turned);
      if (this.turned < 1) this.gather(v.day, this.before, unit, one, 1 - this.turned);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, this.sent.subarray(0, 4 * this.count), gl.DYNAMIC_DRAW);
    }
    if (!this.count) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.prog.use();
    this.prog.set({ uCam: v.camera, uNight: v.night, uRatio: v.ratio, uA: alpha });
    gl.drawArrays(gl.POINTS, 0, this.count);
  }
}
