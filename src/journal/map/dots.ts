// Every photo: a drop of orange that lands, spreads and dries over three weeks. All oranges, as in the key: a map of 148 colours says
// nothing. Neighbouring species differ a little, so that a crowd of drops keeps its grain.
import type { Species } from '../art/species.ts';
import type { Dots } from '../data/journal.ts';
import { program, type Program } from '../gl/gl.ts';
import { clamp, ease } from '../rules/maths.ts';
import { xOf, zOf } from '../rules/space.ts';
import type { View } from '../view.ts';

const VERTEX = `layout(location=0) in uvec4 dot_;uniform mat4 uCam;uniform vec4 uBox;uniform float uDay,uPx,uNight,uAtlas;uniform int uOnly;out vec3 vC;out float vA,vS;
void main(){int s=int(dot_.w&255u);bool dark=dot_.w>255u;float jit=fract(float(gl_VertexID)*.618),age=uDay-float(dot_.z)-jit;bool on=age>=0.&&age<21.&&(uOnly==-1||s==uOnly||(uOnly==-2&&dark));
 if(!on){gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=0.;return;}
 vC=mix(vec3(.867,.455,.200),(s&1)==1?vec3(.725,.314,.165):vec3(.914,.627,.290),mod(float(s)*.37,.5));vC=mix(vC,vec3(1.,.88,.58),uNight*.72);vS=fract(jit*7.31+float(s)*.13);vA=(1.-smoothstep(5.,21.,age))*mix(.72,.55,uAtlas);
 vec2 p=uBox.xy+vec2(dot_.xy)/4095.*uBox.zw;gl_Position=uCam*vec4(p.x,0.,p.y,1.);
 gl_PointSize=uPx*(.65+vS*.8)*(1.+1.3*exp(-age*1.6))*(uOnly<0?1.-.42*uAtlas:1.7);}`;
const FRAGMENT = `uniform float uA;in vec3 vC;in float vA,vS;
void main(){vec2 p=gl_PointCoord-.5;float a=atan(p.y,p.x),r=length(p)*2.*(1.+.13*sin(a*3.+vS*40.)+.07*sin(a*5.+vS*90.));if(r>1.)discard;
 float e=smoothstep(.62,.95,r),o=vA*uA*(.62+.38*e)*(1.-smoothstep(.93,1.,r));colour=vec4(vC*(1.-.24*e)*o,o);}`;

export class DotLayer {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly box: number[];
  private readonly parts: { array: WebGLVertexArrayObject; count: number; from: number; to: number }[] = [];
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
  }

  add(d: Dots): void {
    const { gl } = this;
    const n = d.day.length;
    if (!n) return;
    const packed = new Uint16Array(n * 4);
    for (let k = 0; k < n; k++) {
      packed[4 * k] = d.x[k]!;
      packed[4 * k + 1] = d.y[k]!;
      packed[4 * k + 2] = d.day[k]!;
      packed[4 * k + 3] = d.sp[k]! + (this.cast[d.sp[k]!]!.n ? 256 : 0);
      this.byWeek[d.sp[k]!]![Math.floor(d.day[k]! / 7)]!++;
    }
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, packed, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribIPointer(0, 4, gl.UNSIGNED_SHORT, 0, 0);
    gl.bindVertexArray(null);
    this.parts.push({ array, count: n, from: d.day[0]!, to: d.day[n - 1]! });
  }

  /** How many parts have arrived. */
  get size(): number {
    return this.parts.length;
  }
  weeks = (s: number): Uint16Array => this.byWeek[s]!;

  /** `engraved`: 0 the washes, 1 the engraved map, over which the drops are smaller. */
  draw(v: View, engraved: number): void {
    // last, once the opening has drawn the map; and gone before the snow, when the map counts who is hiding instead
    const alpha = (1 - v.dive) * ease(0.7, 1, v.drawn) * (1 - ease(336, 346, v.day));
    if (v.dive > 0.98 || alpha <= 0) return;
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.prog.use();
    this.prog.set({
      uCam: v.camera, uBox: this.box, uDay: v.day, uOnly: this.only ?? (this.dark ? -2 : -1), uNight: v.night, uAtlas: engraved, uA: alpha,
      uPx: v.ratio * clamp(3.1 * (30 / v.R) ** 0.55, 2.6, 9) * clamp(v.h / 760, 0.62, 1),
    });
    // a part is about three weeks: only those with a drop still wet
    for (const p of this.parts) {
      if (v.day < p.from || v.day > p.to + 22) continue;
      gl.bindVertexArray(p.array);
      gl.drawArrays(gl.POINTS, 0, p.count);
    }
  }
}
