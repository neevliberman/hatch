import { NOISE } from '../gl/noise.ts';
import { bind, program, type Program, unitSquare } from '../gl/gl.ts';
import { ease } from '../rules/maths.ts';
import type { View } from '../view.ts';

const VERTEX = 'layout(location=0) in vec2 at;out vec2 vU;void main(){vU=at;gl_Position=vec4(at*2.-1.,.9999,1.);}';
const FRAGMENT = `
uniform float uT,uNight,uAsp,uUp;in vec2 vU;${NOISE}
float h21(vec2 p){return texelFetch(uNoise,ivec2(p)&255,0).x;}
void main(){vec2 p=vec2(vU.x*uAsp,vU.y);vec3 c=vec3(.972,.950,.902)+(.5-fbm(p*60.))*.02;
 float d=fbm(p*1.5+vec2(52.+uT*.006,28.));float v=d*.9+(vU.y-.86)*1.05+.16*abs(vU.x-.42);
 float gr=.8+.35*fbm(p*14.);float L=(wash(v,.46)*.2+wash(v,.55)*.34+wash(v,.7)*.34)*gr;
 c=mix(c,c*vec3(.60,.74,1.),clamp(L,0.,1.));
 float warm=1.-smoothstep(0.,.5,distance(p,vec2(uAsp*.82,.73)));c=mix(c,c*vec3(1.02,.96,.83),warm*.6);
 if(uNight>0.){
  vec3 nt=mix(vec3(.23,.27,.44),vec3(.10,.13,.27),vU.y);nt=mix(nt,nt*vec3(.72,.76,.92),clamp(L*.9,0.,1.))+(.5-fbm(p*50.))*.02;
  vec2 g=p*26.,id=floor(g);float s=h21(id);float st=smoothstep(.10,.0,length(fract(g)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6))*step(.93,s)*smoothstep(.42,.7,vU.y);
  nt+=st*(.55+.35*sin(uT*2.+s*90.));nt+=(1.-smoothstep(0.,.42,distance(p,vec2(uAsp*.82,.73))))*vec3(.14,.14,.13);
  /* down to exactly what the far ground fades to (ground.ts), so the horizon is no line */
  c=mix(c,nt,uNight);
 }
 c=mix(c,mix(vec3(.965,.945,.905),vec3(.213,.266,.45),uNight),1.-smoothstep(.53,.53+mix(.10,.3,uNight),vU.y));
 colour=vec4(mix(mix(vec3(.965,.945,.905),vec3(.23,.27,.44),uNight),c,uUp),1.);}`;

export class Sky {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly square: { draw(): void };
  private readonly noise: WebGLTexture;
  constructor(gl: WebGL2RenderingContext, noise: WebGLTexture) {
    this.gl = gl;
    this.noise = noise;
    this.prog = program(gl, VERTEX, FRAGMENT);
    this.square = unitSquare(gl);
  }
  draw(v: View): void {
    if (v.tilt < 0.3) return;
    this.gl.disable(this.gl.BLEND);
    this.prog.use();
    this.prog.set({ uT: v.time, uNight: v.night, uAsp: v.w / v.h, uUp: ease(0.86, 0.99, v.tilt), uNoise: bind(this.gl, 0, this.noise) });
    this.square.draw();
  }
}
