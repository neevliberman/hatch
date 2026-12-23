// The map's pen lines: shores, borders and rivers, a steady width on screen however close the map is.
import { program, type Program } from '../gl/gl.ts';
import { xOf, zOf } from '../rules/space.ts';
import type { View } from '../view.ts';
import type { BaseMap } from './ground.ts';

// One stroke is one thin rectangle; the graphics card stretches the same four corners over each piece of line.
const VERTEX = `layout(location=0) in vec2 at;layout(location=1) in vec4 ends;layout(location=2) in vec3 pen;
uniform mat4 uCam;uniform vec2 uHalf;uniform float uThick,uDraw;out float vA,vSide,vHalf,vLake;out vec2 vW;
void main(){
 vec4 a=uCam*vec4(ends.x,0.,ends.y,1.),b=uCam*vec4(ends.z,0.,ends.w,1.);
 if(a.w<.01||b.w<.01){gl_Position=vec4(9.,9.,9.,1.);return;}
 vec2 d=(b.xy/b.w-a.xy/a.w)*uHalf;float l=length(d);d=l>0.?d/l:vec2(1.,0.);
 float half_=pen.x*uThick*.5,reach=half_+.7;vec4 p=mix(a,b,at.x);
 vec2 off=(vec2(-d.y,d.x)*(at.y*2.-1.)*reach+d*(at.x*2.-1.)*.35+pen.z*uThick*vec2(1.,-.8))/uHalf;
 vW=mix(ends.xy,ends.zw,at.x);vA=pen.y;vLake=float(pen.y<.8);vSide=(at.y*2.-1.)*reach;vHalf=half_;
 /* the opening: the pen starts at Lake Michigan and works outwards, further ahead in some places than in others */
 if(uDraw<1.)vA*=1.-smoothstep(-.5,.3,length((vW-vec2(1.3,-.2))*vec2(.85,1.))+sin(vW.x*1.7+1.)*sin(vW.y*1.9)-uDraw*17.);
 gl_Position=vec4(p.xy+off*p.w,p.zw);}`;
const FRAGMENT = `uniform float uA,uNight;in float vA,vSide,vHalf,vLake;in vec2 vW;
/* the drawing stops at the edge of the sheet, and the eastern lakes fade out before it */
void main(){if(abs(vW.y)>7.3||abs(vW.x)>7.3)discard;float a=vA*uA*(1.-vLake*smoothstep(6.05,6.55,vW.x))*(1.-smoothstep(vHalf-.5,vHalf+.7,abs(vSide)));a*=1.-.3*uNight;colour=vec4(mix(vec3(.13,.12,.15),vec3(.70,.76,.92),uNight)*a,a);}`;

type Stroke = [lines: [number, number][][], width: number, dark: number, shift: number, closed: boolean];

export class PenLines {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly array: WebGLVertexArrayObject;
  private readonly count: number;

  constructor(gl: WebGL2RenderingContext, base: BaseMap) {
    this.gl = gl;
    this.prog = program(gl, VERTEX, FRAGMENT);
    const strokes: Stroke[] = [
      [base.near, 1, 0.2, 0, true],
      [base.rivers, 0.8, 0.26, 0, false],
      [base.water, 0.9, 0.36, 0, true],
      [base.core, 1.35, 0.8, 0, true],
      [base.core, 0.8, 0.38, 1.5, true], // the pen goes round twice
    ];
    const data: number[] = [];
    for (const [lines, width, dark, shift, closed] of strokes)
      for (const line of lines)
        for (let k = closed ? 0 : 1; k < line.length; k++) {
          const a = line[(k || line.length) - 1]!;
          const b = line[k]!;
          if (a[0] !== b[0] || a[1] !== b[1]) data.push(xOf(a[0]), zOf(a[1]), xOf(b[0]), zOf(b[1]), width, dark, shift);
        }
    this.count = data.length / 7;
    this.array = gl.createVertexArray();
    gl.bindVertexArray(this.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    for (const [at, size, from] of [[1, 4, 0], [2, 3, 16]] as const) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 28, from);
      gl.vertexAttribDivisor(at, 1);
    }
    gl.bindVertexArray(null);
  }

  draw(v: View): void {
    if (v.dive > 0.98) return;
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.prog.use();
    this.prog.set({ uCam: v.camera, uHalf: [(v.w * v.ratio) / 2, (v.h * v.ratio) / 2], uThick: v.ratio * 0.62 * Math.min(2, (30 / v.R) ** 0.35), uA: 1 - v.dive, uNight: v.night, uDraw: v.drawn });
    gl.bindVertexArray(this.array);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
  }
}
