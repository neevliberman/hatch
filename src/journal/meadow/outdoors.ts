// Beyond the meadow: a far line of oaks and hedge, and what drifts in the air. One flat picture and a few hundred points.
import { rng } from '../art/pen.ts';
import { bind, drawingTexture, program, type Program, unitSquare } from '../gl/gl.ts';
import { NOISE } from '../gl/noise.ts';
import { type Falling, falling, leaves } from '../rules/outdoors.ts';
import { S } from '../rules/zoom.ts';
import type { View } from '../view.ts';

// ---- the trees ----
/** The picture, pixels; it repeats along the horizon. */
const W = 2048;
const H = 170;
/** How far off the trees stand, and how much of the horizon they cover, metres. */
const FAR = 26;
const WIDE = 76;
const TALL = 2.66;

const TREES_VERTEX = `layout(location=0) in vec2 at;uniform mat4 uCam;uniform vec3 uAt;uniform float uRise;out vec2 vU;
void main(){vU=at;gl_Position=uCam*vec4(uAt+vec3((at.x-.5)*${WIDE}.,at.y*uRise*${TALL}-.02,-${FAR}.)*${S.toFixed(2)},1.);}`;
// The leaves are one soft cloud a tree; the lower `uOut` is, the fewer places are thick enough to show.
const TREES = `uniform sampler2D uTree;uniform float uOut,uNight,uRise,uSnow,uSeed;uniform vec3 uLeaf;in vec2 vU;${NOISE}
void main(){
 vec4 t=texture(uTree,vec2(vU.x*${((WIDE * H) / (W * TALL)).toFixed(2)}+uSeed*.31,vU.y));if(t.r+t.g<.004)discard;
 float n=fbm(vU*vec2(560.,18.)),big=vn(vU*vec2(120.,3.)+uSeed);
 float leaf=uOut>0.?smoothstep(0.,.16,t.g-(1.-uOut)*(.75+.5*n)):0.,line=t.b*leaf;
 vec3 c=mix(vec3(.40,.35,.35),uLeaf*mix(vec3(1.),vec3(.78,.82,.86),big)*(.92+.2*n),leaf);
 c=mix(c,vec3(.2,.2,.24),line*.7);c=mix(c,vec3(.93,.95,.985),(1.-leaf)*uSnow*.35);
 float a=clamp(max(leaf*.38,t.r*(1.-.75*leaf)*.42)+line*.2,0.,.55)*smoothstep(0.,.05,vU.y)*uRise;
 c=mix(c,c*vec3(.20,.25,.42)+vec3(.02,.03,.07),uNight);colour=vec4(c*a,a);}`;

/** Trunks and twigs in red; leaves in green, densest in the middle of each crown; the crown's pen line in blue. */
function treeLine(): HTMLCanvasElement {
  const sheet = (width: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = H;
    const g = canvas.getContext('2d', { alpha: false })!;
    g.fillRect(0, 0, width, H);
    g.globalCompositeOperation = 'lighter';
    return { canvas, g };
  };
  const edge = 100; // room for a crown that hangs over either end
  const { canvas: long, g } = sheet(W + 2 * edge);
  g.lineCap = 'round';
  const random = rng(77);
  const bough = (x: number, y: number, angle: number, length: number, order: number): void => {
    const toX = x + Math.cos(angle) * length;
    const toY = y - Math.sin(angle) * length;
    g.strokeStyle = `rgba(255,0,0,${0.35 + 0.1 * order})`;
    g.lineWidth = 0.6 + order * 0.75;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo((x + toX) / 2 + (random() - 0.5) * length * 0.3, (y + toY) / 2, toX, toY);
    g.stroke();
    if (order) for (let k = 0; k < 3; k++) bough(toX, toY, angle + (random() - 0.5) * 1.7, length * (0.55 + random() * 0.2), order - 1);
  };
  const foot = H - 4;
  for (let x = edge; x < W + edge; ) {
    const oak = random() < 0.5;
    const height = (oak ? 78 : 34) + random() * (oak ? 62 : 30);
    const width = height * (oak ? 0.62 : 0.8);
    bough(x, foot, Math.PI / 2 + (random() - 0.5) * 0.2, height * 0.36, 3);
    for (let k = 0; k < 15; k++) {
      const angle = random() * 7;
      const out = Math.sqrt(random());
      const cx = x + Math.cos(angle) * width * 0.42 * out;
      const cy = foot - height * 0.62 + Math.sin(angle) * height * 0.3 * out;
      const r = height * (0.12 + random() * 0.1);
      g.fillStyle = 'rgba(0,255,0,.34)';
      g.beginPath();
      g.ellipse(cx, cy, r * 1.2, r, 0, 0, 7);
      g.fill();
      if (cy < foot - height * 0.6 && random() < 0.8) {
        g.strokeStyle = 'rgba(0,0,255,.8)';
        g.lineWidth = 1.1;
        g.beginPath();
        g.arc(cx, cy, r, 3.5 + random() * 0.6, 5.4 + random() * 0.8);
        g.stroke();
      }
    }
    x += width * (random() < 0.16 ? 1.9 : 0.55 + random() * 0.45); // now and then a gap
  }
  // what hangs over one end comes in at the other, so the repeat has no seam
  const { canvas, g: tile } = sheet(W);
  for (const shift of [-W, 0, W]) tile.drawImage(long, shift - edge, 0);
  long.width = long.height = 0;
  return canvas;
}

// ---- the air ----
const EACH = 160; // points of each kind, all of them for the fireflies: each is dark most of the time
const KINDS: readonly (keyof Falling)[] = ['snow', 'leaves', 'floss', 'fireflies'];
// Every point's path is worked out from the time alone. Fireflies are the Big Dipper kind: a yellow flash of half a second, drawn
// upwards in a J, about every six seconds.
const AIR_VERTEX = `layout(location=0) in vec4 p;uniform mat4 uCam;uniform vec3 uAt;uniform float uT,uPx,uWide,uMuch;uniform int uKind;out float vA,vTurn;
void main(){float s=p.w,a=.9,z;vec3 q;
 if(uKind==0){float f=fract(p.y+uT*(.045+.03*s));q=vec3((p.x-.5)*2.*uWide+.12*sin(uT*.7+s*40.)+.25*f,2.5-2.5*f,-1.6*p.z);z=5.+4.*s;}
 else if(uKind==1){float f=fract(p.y+uT*(.05+.04*s));q=vec3((p.x-.5)*2.3*uWide+.18*sin(uT*1.1+s*40.)+.4*f,2.4-2.5*f,-1.2*p.z);z=9.+5.*s;}
 else if(uKind==2){float f=fract(p.x+uT*(.018+.012*s));q=vec3((f-.5)*2.6*uWide,.5+1.7*p.y+.12*sin(uT*.5+s*30.),-p.z);z=11.+5.*s;a=.95*sin(f*3.14);}
 else{float turn=uT/(5.4+1.6*s)+p.x*7.,u=fract(turn)/.13,j=fract(sin(floor(turn)*12.9+s*78.)*43758.5);
  q=vec3((fract(p.x+j)-.5)*2.4*uWide+.09*(1.-cos(u*2.6)),.12+.75*p.y+.13*u*u,-2.6*p.z);a=u<1.?sin(u*3.14):0.;z=30.;}
 vA=a*clamp(uMuch-float(gl_VertexID%${EACH}),0.,1.);vTurn=uT*(1.+s)+s*40.;
 gl_Position=vA>.003?uCam*vec4(uAt+q*${S.toFixed(2)},1.):vec4(9.,9.,9.,1.);gl_PointSize=uPx*z;}`;
const AIR = `uniform vec3 uLeaf;uniform float uNight,uRise;uniform int uKind;in float vA,vTurn;
void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.,a;vec3 c;
 if(uKind==0){a=1.-smoothstep(.6,1.,r);c=mix(vec3(.80,.87,.96),vec3(1.),1.-smoothstep(.2,.8,r));}
 else if(uKind==1){float s=sin(vTurn),k=cos(vTurn);p=mat2(k,-s,s,k)*p;p.y*=1.4+1.6*abs(sin(vTurn*.6));float l=length(p);a=1.-smoothstep(.36,.44,l);
  c=mix(uLeaf,vec3(.25,.18,.12),smoothstep(.27,.40,l)*.7+.5*(1.-smoothstep(0.,.03,abs(p.y))));}
 else if(uKind==2){float ray=smoothstep(.55,1.,abs(cos(atan(p.y,p.x)*6.+vTurn*.2))),seed=1.-smoothstep(.08,.16,length(p+vec2(0.,-.3)));
  a=(1.-smoothstep(.75,1.,r))*(ray*.75*step(-.2,p.y)+seed);c=mix(vec3(.62,.58,.54),vec3(.38,.25,.16),seed);}
 else{a=pow(max(0.,1.-r),2.2)*1.1+1.-smoothstep(.06,.13,r);c=mix(vec3(.93,.95,.35),vec3(1.,1.,.82),1.-smoothstep(.05,.2,r));}
 if(uKind<3)c=mix(c,c*vec3(.42,.48,.68),uNight);
 a=clamp(a,0.,1.)*vA*uRise;colour=vec4(c*a,a);}`;

export class Outdoors {
  private readonly gl: WebGL2RenderingContext;
  private readonly noise: WebGLTexture;
  /** the visitor asked for less motion: nothing drifts */
  private readonly still: boolean;
  private readonly trees: Program;
  private readonly air: Program;
  private readonly square: { draw(): void };
  private readonly points: WebGLVertexArrayObject;
  private picture: WebGLTexture | null = null;
  private warmed = false;

  constructor(gl: WebGL2RenderingContext, noise: WebGLTexture, still: boolean) {
    this.gl = gl;
    this.noise = noise;
    this.still = still;
    this.trees = program(gl, TREES_VERTEX, TREES);
    this.air = program(gl, AIR_VERTEX, AIR);
    this.square = unitSquare(gl);
    const random = rng(78);
    this.points = gl.createVertexArray();
    gl.bindVertexArray(this.points);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: KINDS.length * EACH * 4 }, random), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  /** Get one thing ready before anyone goes down: the shaders, then the picture. False when there is nothing left to do. */
  warm(): boolean {
    if (!this.warmed) {
      this.trees.use();
      this.air.use();
      this.warmed = true;
      return true;
    }
    if (this.picture) return false;
    this.treePicture();
    return true;
  }
  private treePicture(): WebGLTexture {
    if (this.picture) return this.picture;
    const t = drawingTexture(this.gl, treeLine());
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.REPEAT);
    return (this.picture = t);
  }

  /** The far trees: after the ground, before the plants. */
  drawTrees(v: View): void {
    if (v.rise <= 0) return;
    const { gl, trees } = this;
    const leaf = leaves(v.day);
    const picture = this.treePicture();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    trees.use();
    trees.set({
      uCam: v.camera, uAt: [v.spot.x, 0, v.spot.z], uRise: v.rise, uNight: v.night, uSnow: v.snow, uSeed: v.seed, uOut: leaf.out, uLeaf: leaf.colour,
      uTree: bind(gl, 1, picture), uNoise: bind(gl, 0, this.noise),
    });
    this.square.draw();
  }

  /** What drifts in the air: after the plants, before the insects, so that nothing covers an insect. */
  drawAir(v: View): void {
    if (v.rise <= 0 || this.still) return;
    const much = falling(v.day, v.night);
    if (KINDS.every((k) => much[k] <= 0)) return;
    const { gl, air } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    air.use();
    air.set({
      uCam: v.camera, uAt: [v.spot.x, 0, v.spot.z], uT: v.time, uRise: v.rise, uNight: v.night, uLeaf: leaves(v.day).colour,
      uPx: v.ratio * Math.min(1.25, v.h / 844 + 0.1), uWide: Math.max(1, (1.5 * v.w) / v.h),
    });
    gl.bindVertexArray(this.points);
    KINDS.forEach((kind, k) => {
      const n = much[kind] * (kind === 'fireflies' ? EACH : 60);
      if (n <= 0) return;
      air.set({ uKind: k, uMuch: n });
      gl.drawArrays(gl.POINTS, k * EACH, Math.ceil(n));
    });
  }
}
