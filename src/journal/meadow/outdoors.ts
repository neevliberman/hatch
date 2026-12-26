// What drifts in the air over the meadow: a few hundred points.
import { rng } from '../art/pen.ts';
import { program, type Program } from '../gl/gl.ts';
import { type Falling, falling, leaves } from '../rules/outdoors.ts';
import { S } from '../rules/zoom.ts';
import type { View } from '../view.ts';

const EACH = 160; // points of each kind, all of them for the fireflies: each is dark most of the time
/** of each kind, at its height: leaves few and large enough to be seen for what they are */
const ALL: Record<keyof Falling, number> = { snow: 60, leaves: 16, floss: 22, fireflies: EACH, rain: EACH };
const KINDS: readonly (keyof Falling)[] = ['snow', 'leaves', 'floss', 'fireflies', 'rain'];
// Every point's path is worked out from the time alone. Fireflies are the Big Dipper kind: a yellow flash of half a second, drawn
// upwards in a J, about every six seconds.
const AIR_VERTEX = `layout(location=0) in vec4 p;uniform mat4 uCam;uniform vec3 uAt;uniform float uT,uPx,uWide,uMuch;uniform int uKind;out float vA,vTurn;
void main(){float s=p.w,a=.9,z;vec3 q;
 if(uKind==0){float f=fract(p.y+uT*(.045+.03*s));q=vec3((p.x-.5)*2.*uWide+.12*sin(uT*.7+s*40.)+.25*f,2.5-2.5*f,-1.6*p.z);z=5.+4.*s;}
 else if(uKind==1){float f=fract(p.y+uT*(.05+.04*s));q=vec3((p.x-.5)*2.3*uWide+.18*sin(uT*1.1+s*40.)+.4*f,2.4-2.5*f,-1.2*p.z);z=24.+10.*s;}
 else if(uKind==2){float f=fract(p.x+uT*(.018+.012*s));q=vec3((f-.5)*2.6*uWide,.5+1.7*p.y+.12*sin(uT*.5+s*30.),-p.z);z=20.+7.*s;a=.95*sin(f*3.14);}
 else if(uKind==4){float f=fract(p.y+uT*(1.5+.5*s));q=vec3((p.x-.5)*2.5*uWide-.30*f,2.5-2.7*f,-1.3*p.z);z=64.-20.*p.z;a=.5+.4*s;}
 else{float turn=uT/(5.4+1.6*s)+p.x*7.,u=fract(turn)/.13,j=fract(sin(floor(turn)*12.9+s*78.)*43758.5);
  q=vec3((fract(p.x+j)-.5)*2.4*uWide+.09*(1.-cos(u*2.6)),.12+.75*p.y+.13*u*u,-2.6*p.z);a=u<1.?sin(u*3.14):0.;z=30.;}
 vA=a*clamp(uMuch-float(gl_VertexID%${EACH}),0.,1.);vTurn=uT*(1.+s)+s*40.;
 gl_Position=vA>.003?uCam*vec4(uAt+q*${S.toFixed(2)},1.):vec4(9.,9.,9.,1.);gl_PointSize=uPx*z;}`;
const AIR = `uniform vec3 uLeaf;uniform float uNight,uRise;uniform int uKind;in float vA,vTurn;
void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.,a;vec3 c;
 if(uKind==0){a=1.-smoothstep(.6,1.,r);c=mix(vec3(.80,.87,.96),vec3(1.),1.-smoothstep(.2,.8,r));}
 else if(uKind==1){ /* an oak leaf, turning: lobes, a midrib and the ink round its edge */
  float s=sin(vTurn*.4),k=cos(vTurn*.4);p=mat2(k,-s,s,k)*p;p.x/=.45+.55*abs(sin(vTurn*.31));float t=p.y+.46,x=abs(p.x);
  float w=t<.1?.014:.25*pow(max(0.,sin(3.14*pow(clamp((t-.1)/.82,0.,1.),.72))),.7)*(.70+.30*cos((t-.1)*25.)),d=w-x;a=smoothstep(0.,.03,d);
  float vein=max(1.-smoothstep(.006,.02,x),.6*(1.-smoothstep(.05,.13,abs(fract((p.y-x*.8)*7.8)-.5)))*step(.1,t));
  c=mix(mix(uLeaf,vec3(.96,.93,.84),.18),vec3(.25,.17,.11),max(.55*vein,.85*(1.-smoothstep(.015,.05,d))));}
 else if(uKind==2){ /* milkweed silk: fine pale rays over a small brown seed */
  vec2 q=p+vec2(0.,-.2);float g=atan(p.x,.2-p.y),o=length(p-vec2(0.,.2));
  float ray=(1.-smoothstep(.10,.30,abs(fract(g*4.2+.5)-.5)*o*3.2))*step(o,.62+.05*sin(g*31.))*step(abs(g),1.25)*smoothstep(.03,.1,o),seed=1.-smoothstep(.75,1.,length(q*vec2(26.,13.)));
  a=max(.62*ray*(1.-.5*o/.62),seed);c=mix(vec3(.66,.63,.58),vec3(.36,.22,.13),seed);}
 else if(uKind==4){ /* one long stroke of the burin, thin at both ends */
  float x=p.x+.11*p.y;a=(1.-smoothstep(.008,.022,abs(x)/(1.-1.7*abs(p.y)+.001)))*step(abs(p.y),.49);c=vec3(.36,.43,.52);}
 else{a=pow(max(0.,1.-r),2.2)*1.1+1.-smoothstep(.06,.13,r);c=mix(vec3(.93,.95,.35),vec3(1.,1.,.82),1.-smoothstep(.05,.2,r));}
 if(uKind!=3)c=mix(c,c*vec3(.42,.48,.68),uNight);
 a=clamp(a,0.,1.)*vA*uRise;colour=vec4(c*a,a);}`;

export class Outdoors {
  private readonly gl: WebGL2RenderingContext;
  /** the visitor asked for less motion: nothing drifts */
  private readonly still: boolean;
  private readonly air: Program;
  private readonly points: WebGLVertexArrayObject;

  constructor(gl: WebGL2RenderingContext, still: boolean) {
    this.gl = gl;
    this.still = still;
    this.air = program(gl, AIR_VERTEX, AIR);
    const random = rng(78);
    this.points = gl.createVertexArray();
    gl.bindVertexArray(this.points);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: KINDS.length * EACH * 4 }, random), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  warm(): void {
    this.air.use();
  }

  /** What drifts in the air: after the plants, before the insects, so that nothing covers an insect. `aside`: how far along the view
   *  has moved, metres. */
  drawAir(v: View, aside: number): void {
    if (v.rise <= 0 || this.still) return;
    const much = falling(v.day, v.night, v.rain);
    if (KINDS.every((k) => much[k] <= 0)) return;
    const { gl, air } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    air.use();
    air.set({
      uCam: v.camera, uAt: [v.spot.x + aside * S, 0, v.spot.z], uT: v.time, uRise: v.rise, uNight: v.night, uLeaf: leaves(v.day).colour,
      uPx: v.ratio * Math.min(1.25, v.h / 844 + 0.1), uWide: Math.max(1, (1.5 * v.w) / v.h),
    });
    gl.bindVertexArray(this.points);
    KINDS.forEach((kind, k) => {
      const n = much[kind] * ALL[kind];
      if (n <= 0) return;
      air.set({ uKind: k, uMuch: n });
      gl.drawArrays(gl.POINTS, k * EACH, Math.ceil(n));
    });
  }
}
