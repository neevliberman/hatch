// Puts insects on the screen, in ink, in pencil, or on the way from one to the other.
import type { Shelf } from '../art/shelf.ts';
import { bind, type Mat4, program, type Program, unitSquare } from '../gl/gl.ts';
import { NOISE } from '../gl/noise.ts';
import type { Quad } from './insect.ts';

/** The quad every drawing in the meadow is stretched over; `uSway` bends it in the wind, more at the top. */
export const VERTEX = `layout(location=0) in vec2 at;uniform mat4 uCam,uModel;uniform vec4 uBox;uniform float uSway,uT,uRise;out vec2 vU;
void main(){vU=at;vec3 p=vec3(uBox.xy+at*uBox.zw,0.);p.y*=uRise;p.x+=uSway*sin(uT*.9+uModel[3].x*90.)*p.y*p.y;gl_Position=uCam*uModel*vec4(p,1.);}`;
// Ink spreads over the pencil in blots, with a darker wet edge. The drawings are premultiplied.
const INSECT = `uniform sampler2D uPencil,uInkT;uniform float uInk,uSeed,uNight,uA,uGray,uShade;uniform vec4 uCut;in vec2 vU;${NOISE}
void main(){vec2 q=uCut.xy+vU*uCut.zw;vec4 k=texture(uInkT,q),p=texture(uPencil,q);if(uGray>0.)p=vec4(.267,.255,.275,1.)*p.r;if(k.a+p.a<.004)discard;
 if(uShade>0.){colour=vec4(.10,.13,.07,1.)*k.a*uShade*uA;return;}
 p*=min(1.35+.75*uNight,1./max(p.a,.01)); // firm enough to read against the grass, and at night among the stars
 p.rgb=mix(p.rgb,vec3(.86,.89,.97)*p.a,uNight);
 p+=vec4(.965,.953,.905,1.)*k.a*.82*(1.-uNight)*(1.-p.a)*(1.-uGray); // paper within its outline, or the grass would show through
 k.rgb=mix(k.rgb,k.rgb*vec3(.80,.84,.98)+vec3(.05,.06,.09)*k.a,uNight);
 float n=fbm(vU*5.+uSeed),m=smoothstep(n-.09,n+.09,uInk*1.25-.12);
 vec4 c=mix(p,k,m);c.rgb*=1.-m*(1.-m);colour=c*uA;}`;

// A firefly's lamp: under its last segments, so most of the light falls round its tail.
const LAMP = `uniform float uA;in vec2 vU;void main(){vec2 p=vU*2.-1.;float r=length(p);float a=(pow(max(0.,1.-r),2.4)*.9+1.-smoothstep(.05,.30,length(p*vec2(1.35,1.))))*uA;
 a=clamp(a,0.,1.);colour=vec4(mix(vec3(.80,.90,.25),vec3(1.,1.,.80),1.-smoothstep(.04,.24,r))*a,a*.75);}`;

const ALL = [0, 0, 1, 1] as const;

export class Painter {
  readonly shelf: Shelf;
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly light: Program;
  private readonly square: { draw(): void };
  private readonly noise: WebGLTexture;
  constructor(gl: WebGL2RenderingContext, noise: WebGLTexture, shelf: Shelf) {
    this.gl = gl;
    this.noise = noise;
    this.shelf = shelf;
    this.prog = program(gl, VERTEX, INSECT);
    this.light = program(gl, VERTEX, LAMP);
    this.square = unitSquare(gl);
  }

  /** Get the shader ready before it is needed. */
  warm(): void {
    this.light.use();
    this.prog.use();
  }
  begin(camera: Mat4, night: number): void {
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.prog.use();
    this.prog.set({ uCam: camera, uNight: night, uSway: 0, uT: 0, uRise: 1, uNoise: bind(gl, 0, this.noise), uInkT: 1, uPencil: 2 });
  }
  /** The light at a firefly's tail, `low` in its own units; before the insect, which stands in it. */
  lamp(camera: Mat4, matrix: Mat4, low: number, bright: number): void {
    this.light.use();
    this.light.set({ uCam: camera, uModel: matrix, uBox: [-1.15, low - 1.02, 2.3, 2.3], uSway: 0, uT: 0, uRise: 1, uA: bright });
    this.square.draw();
    this.prog.use();
  }
  /** `ink`: 0 pencil, 1 ink. `seed`: where its blots fall. `shade`: only its shadow, this dark. */
  draw(quads: readonly Quad[], ink: number, seed: number, alpha: number, shade = 0): void {
    const { gl } = this;
    this.prog.set({ uInk: ink, uSeed: seed, uA: alpha, uShade: shade });
    for (const { part, matrix } of quads) {
      this.prog.set({ uCut: part.cut ?? ALL, uGray: Number(part.gray ?? false) });
      bind(gl, 1, part.ink);
      bind(gl, 2, part.pencil);
      const { x, y, w, h } = part.box;
      this.prog.set({ uModel: matrix, uBox: [x, y, w, h] });
      this.square.draw();
    }
  }
}
