// Draws a plant that has a body: first its own shadow, as the sun sees it, then an ink edge, then its surfaces, each shaded by lines that run along it
// and swell with the dark, as an engraver's do. It goes into a picture of its own, which the meadow lays under the insect.
import { type Bloom, type Colour, CORNER, cross, dot, norm, type Placed, type V3 } from './mesh.ts';
import { program, type Program } from '../gl/gl.ts';
import type { Turn } from './turns.ts';

const PLACED = 'layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 pen;layout(location=3) in vec3 col;layout(location=4) in vec2 dt;layout(location=5) in mat4x3 M;layout(location=9) in vec2 inst;';
const SHADOW = `${PLACED}uniform mat4 uSun;void main(){gl_Position=uSun*vec4(M*vec4(p,1.),1.);}`;
const VERTEX = `${PLACED}invariant gl_Position;uniform mat4 uCam,uSun;uniform float uEdge,uBack;uniform vec2 uSize;out vec3 vP,vN,vC;out vec2 vPen,vD;out vec3 vS;
void main(){vec4 w=vec4(M*vec4(p,1.),1.);vP=w.xyz;vN=normalize(mat3(M)*n);vC=col*inst.x;vPen=pen;vD=vec2(max(dt.x,inst.y),dt.y);vS=(uSun*w).xyz*.5+.5;gl_Position=uCam*w;
 if(uEdge>0.){vec4 q=uCam*vec4(w.xyz+vN,1.);vec2 d=(q.xy/q.w-gl_Position.xy/gl_Position.w)*uSize;d/=max(length(d),1e-4);gl_Position.xy+=d*uEdge/uSize*2.*gl_Position.w;gl_Position.z+=uBack*gl_Position.w;}}`;
const CUT = `uniform vec4 uMid;uniform vec3 uCut;uniform float uGone;uniform vec2 uWide;uniform sampler2D uShape;
/* 0-1: how much of this place is taken away, so that the insect is seen past it. uMid: the insect's middle and how far it reaches; uShape: its outline as it is on the screen now; uCut: how far in front of
   that it begins, over how many mm, how much */
float cut(){if(uCut.z<=0.)return 0.;vec3 V=uEye-uMid.xyz;float L=length(V);V/=L;float f=dot(vP-uMid.xyz,V);
 float over=0.;vec2 at=gl_FragCoord.xy*uWide;for(int i=0;i<8;i++){float a=float(i)*.785;over+=textureLod(uShape,at+vec2(cos(a),sin(a))*vec2(.022,.022*uWide.y/uWide.x),1.).a;}over=max(over/8.,textureLod(uShape,at,1.).a);
 return uCut.z*max(smoothstep(.2,.7,over)*smoothstep(uCut.x,uCut.x+uCut.y,f),smoothstep(uMid.w*1.6,uMid.w*2.6,f));}`;
/** Only how far off it is, so that what lies behind is not shaded for nothing. */
const FIRST = [`${PLACED}uniform mat4 uCam;invariant gl_Position;out vec3 vP;void main(){vec4 w=vec4(M*vec4(p,1.),1.);vP=w.xyz;gl_Position=uCam*w;}`,
 `in vec3 vP;uniform vec3 uEye;${CUT}float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){if(cut()>.02||uGone>0.&&h(floor(gl_FragCoord.xy))<uGone)discard;colour=vec4(0.);}`] as const;
const FRAGMENT = `precision highp sampler2DShadow;in vec3 vP,vN,vC;in vec2 vPen,vD;in vec3 vS;uniform vec3 uLight,uEye;uniform float uEdge,uBall,uTexel;uniform vec4 uOver;uniform vec4 uVein;uniform sampler2DShadow uMap;
/* in the insect's own picture: its real shadow, night, and what stands between the reader and the insect */
uniform sampler2DShadow uCast;uniform mat4 uFrom;uniform float uReal,uNight,uVeil,uGhost;${CUT}
const vec3 INK=vec3(.15,.13,.17);
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float line(float x,float w){float f=fwidth(x),a=smoothstep(.5*w+f*.7,.5*w-f*.7,abs(fract(x)-.5));return mix(a,w,smoothstep(.35,.8,f))*smoothstep(0.,.05,w);} // too fine to see one by one, they are a tone
/* how far from the seams between cells, for the net of a leaf */
float net(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int k=0;k<9;k++){vec2 o=vec2(k%3,k/3)-1.;vec2 q=o+.5+.8*(vec2(h(i+o),h(i+o+31.7))-.5)-f;float d=dot(q,q);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(b)-sqrt(a);}
void main(){
 float gone=0.;if(uGhost>0.){gone=cut();if(gone<=.02)discard;}else if(uEdge>0.&&(cut()>.02||uGone>0.&&h(floor(gl_FragCoord.xy))<uGone))discard;
 if(uEdge>0.){colour=vec4(mix(INK,vC*.35,.45),1.);return;}
 vec3 N=normalize(vN),E=normalize(uEye-vP);if(dot(N,E)<0.)N=-N;
 float raw=dot(N,uLight),sun=0.;for(int i=0;i<9;i++)sun+=texture(uMap,vec3(vS.xy+(vec2(i%3,i/3)-1.)*1.7*uTexel,vS.z-.0035));sun/=9.;
 vec3 up=uOver.xyz-vP;float along=dot(up,uLight),off=length(up-uLight*along);float under=smoothstep(uOver.w*1.25,uOver.w*.5,off)*smoothstep(-uOver.w*.3,uOver.w*.2,along);
 if(uReal>0.){vec3 q=(uFrom*vec4(vP,1.)).xyz*.5+.5;float s=texture(uCast,vec3(q.xy,q.z-.006));for(int i=0;i<4;i++)s+=texture(uCast,vec3(q.xy+vec2(i%2*2-1,i/2*2-1)*.003,q.z-.006));sun*=mix(1.,s/5.,.85*uReal);}
 sun*=1.-.75*under*(1.-uReal); // the insect's own
 float deep=vD.x,through=vD.y*clamp(-raw,0.,1.)*sun*.8;
 float light=(.40+.24*(.5+.5*N.y))*(1.-.75*deep)+.62*clamp(raw,0.,1.)*mix(.12,1.,sun)+through*.6;
 light*=mix(1.,.72+.38*smoothstep(-.7,.8,dot(normalize(vP),uLight)),uBall);light+=.10*uReal*max(dot(N,E),0.)-.10*uReal*under;light=clamp(light,0.,1.15);
 float dark=clamp(1.05-light,0.,1.);
 vec3 body=vC;float hatch=.075;
 if(uVein.a>0.){ /* a leaf: vPen.x counts its side veins, vPen.y runs out along them; their net between them */
  float s=vPen.y,e=abs(fract(vPen.x+.5)-.5),w=mix(.075,.018,s),f=fwidth(vPen.x);hatch=0.;
  float side=(1.-smoothstep(w,w+max(f,.02),e))*(1.-smoothstep(.86,.97,s)),fine=1.-smoothstep(.03,.03+max(.07,fwidth(vPen.x*2.6)*1.2),net(vec2(vPen.x*2.6,s*17.)));
  body=mix(body,uVein.rgb,max(side*.82,fine*.22*(1.-smoothstep(.10,.35,fwidth(vPen.x*2.6)))));body*=1.-.13*smoothstep(w+.10,w+.01,e)*(1.-side)*(1.-s);}
 vec3 c=body*mix(vec3(.74,.67,.76),vec3(1.05,1.03,.98),smoothstep(.15,1.,light));c=mix(c,body*body*.8,.35*deep);
 float wob=(soft(vP.xy*.9+vP.z)-.5)*.5;
 float a=line((uVein.a>0.?vPen.x*9.:vPen.x)+wob*.35,clamp(hatch+.56*pow(dark,1.5),0.,.7)),b=line(vPen.y*14.+vPen.x*.8+wob,clamp((dark-.62)*1.1,0.,.45));
 float ink=max(1.-(1.-a*.80)*(1.-b*.62),pow(1.-max(dot(N,E),0.),3.)*.35);
 c=mix(c,mix(INK,vC*.42,.55),ink*(uVein.a>0.?.62:.86))+vec3(.10,.098,.09)*pow(max(dot(N,normalize(uLight+E)),0.),24.)*sun;
 c=mix(c,vec3(.965,.953,.905),uVeil*(1.-uNight));c=mix(c,c*vec3(.34,.40,.62)+vec3(.02,.03,.07),uNight);
 float rim=pow(1.-abs(dot(N,E)),2.);colour=vec4(mix(c,mix(INK,vec3(.45),.6),gone*rim),uGhost>0.?mix(1.,.05+.16*rim,gone):1.);}`;

const MAP = 1536; // pixels a side, the shadow's
const AWAY = 330; // mm from the reader to the insect, as Exo has it
export interface Look {
  /** canvas pixels: the picture, where in it the insect stands, and one millimetre */
  w: number;
  h: number;
  x: number;
  y: number;
  scale: number;
  turn: Turn;
  /** where the sun is, from the reader's side */
  light: V3;
  /** how much of the insect there is to cast a shadow, mm across */
  over: number;
  /** mm from the reader, and pixels of ink round it, where a whole scene is drawn (scripts/plants/) */
  eye?: number;
  edge?: number;
  /** the point it turns about and that comes to x, y, if not the bloom's own seat */
  seat?: V3;
}

/** What `into` needs, in the plant's own space. */
export interface Scene {
  w: number;
  h: number;
  /** from the plant's space to the picture's, and to the insect's shadow */
  cam: Float32Array;
  from: Float32Array;
  cast: WebGLTexture | null;
  /** how much of that shadow is the insect's own; the rest is a round one, `over`: its middle and half its width */
  real: number;
  over: readonly number[];
  eye: V3;
  light: V3;
  edge: number;
  night: number;
  veil: number;
  /** 0-1: not there yet */
  gone: number;
  /** the insect's middle and how far it reaches; what stands in front of it is thinned from so far on, over so many mm, so much */
  mid: readonly number[];
  cut: V3;
  /** the insect as it is on the screen, small: only what covers that is thinned */
  shape: WebGLTexture;
}

/** The rows of a turn: what each axis of the screen is in the plant's own. */
export const rows = ([x, y, z, w]: Turn): [V3, V3, V3] => [
  [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
];

/** What draws them all, and the one map of shadows they take turns with. */
export class Desk {
  readonly shade: Program;
  readonly pen: Program;
  readonly first: Program;
  readonly map: WebGLTexture;
  readonly sun: WebGLFramebuffer;
  /** whose shadow is on the map */
  owner: Ink | null = null;

  constructor(gl: WebGL2RenderingContext) {
    this.shade = program(gl, SHADOW, 'void main(){colour=vec4(1.);}');
    this.pen = program(gl, VERTEX, FRAGMENT);
    this.first = program(gl, ...FIRST);
    this.map = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.map);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.sun = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sun);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.map, 0);
    gl.drawBuffers([gl.NONE]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
}

interface Laid {
  array: WebGLVertexArrayObject;
  buffers: WebGLBuffer[];
  corners: number;
  many: number;
  fine: boolean;
  leaf: Colour | null;
  /** where each stands, how far a corner is from its middle, and those one can see in this picture: the ones in front of the insect come first */
  at: Bloom['parts'][number]['at'];
  far: number;
  seen: { array: WebGLVertexArrayObject; places: Float32Array; many: number; before: number };
}

export class Ink {
  private readonly gl: WebGL2RenderingContext;
  readonly bloom: Bloom;
  private readonly parts: Laid[];
  private readonly desk: Desk;
  private canvas: { w: number; h: number; frame: WebGLFramebuffer; out: WebGLFramebuffer; colour: WebGLRenderbuffer; depth: WebGLRenderbuffer; picture: WebGLTexture } | null = null;
  private last = '';
  /** where the light came from when its shadow was drawn, and that shadow's own view */
  private lit: V3 = [0, 0, 0];
  private uSun = new Float32Array(16);

  constructor(gl: WebGL2RenderingContext, bloom: Bloom, desk: Desk) {
    this.gl = gl;
    this.bloom = bloom;
    this.desk = desk;
    this.parts = bloom.parts.filter((p) => p.at.length).map(({ mesh, at, fine = false, leaf = null }) => {
      const array = gl.createVertexArray()!;
      gl.bindVertexArray(array);
      const fill = (to: number, data: BufferSource) => {
        const b = gl.createBuffer()!;
        gl.bindBuffer(to, b);
        gl.bufferData(to, data, gl.STATIC_DRAW);
        return b;
      };
      const row = (first: number, sizes: number[], stride: number, each: number) => {
        let from = 0;
        sizes.forEach((n, i) => {
          gl.enableVertexAttribArray(first + i);
          gl.vertexAttribPointer(first + i, n, gl.FLOAT, false, stride * 4, from * 4);
          gl.vertexAttribDivisor(first + i, each);
          from += n;
        });
      };
      const corners = fill(gl.ARRAY_BUFFER, new Float32Array(mesh.corners));
      const buffers = [corners];
      row(0, [3, 3, 2, 3, 2], CORNER, 0);
      buffers.push(fill(gl.ARRAY_BUFFER, new Float32Array(at.flat())));
      row(5, [3, 3, 3, 3, 2], 14, 1);
      const triangles = fill(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mesh.triangles));
      buffers.push(triangles);
      const seen = { array: gl.createVertexArray()!, places: new Float32Array(at.length * 14), many: 0, before: 0 };
      gl.bindVertexArray(seen.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, corners);
      row(0, [3, 3, 2, 3, 2], CORNER, 0);
      buffers.push(fill(gl.ARRAY_BUFFER, seen.places));
      row(5, [3, 3, 3, 3, 2], 14, 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
      gl.bindVertexArray(null);
      let far = 0;
      for (let k = 0; k < mesh.corners.length; k += CORNER) far = Math.max(far, Math.hypot(mesh.corners[k]!, mesh.corners[k + 1]!, mesh.corners[k + 2]!));
      return { array, buffers, corners: mesh.triangles.length, many: at.length, fine, leaf, at, far, seen };
    });
  }

  private show(pass?: 'edges' | 'faces', which?: 'many' | 'before'): void {
    const { gl } = this;
    for (const p of this.parts) {
      if (pass === 'edges' && p.fine) continue;
      if (pass === 'edges') this.desk.pen.set({ uBack: p.leaf ? 0.02 : 0.0012 }); // a leaf's own ripples have no edge
      if (pass === 'faces') this.desk.pen.set({ uVein: p.leaf ? [...p.leaf, 1] : [0, 0, 0, 0] });
      const many = which ? p.seen[which] : p.many;
      if (!many) continue;
      gl.bindVertexArray(which ? p.seen.array : p.array);
      gl.drawElementsInstanced(gl.TRIANGLES, p.corners, gl.UNSIGNED_INT, 0, many);
    }
    gl.bindVertexArray(null);
  }

  /** Four samples a pixel, then one picture of them. */
  private room(w: number, h: number): NonNullable<Ink['canvas']> {
    if (this.canvas?.w === w && this.canvas.h === h) return this.canvas;
    this.clear();
    const { gl } = this;
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
    const [frame, out] = [gl.createFramebuffer()!, gl.createFramebuffer()!];
    const layer = (format: number, at: number) => {
      const b = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b);
      return b;
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    const [colour, depth] = [layer(gl.RGBA8, gl.COLOR_ATTACHMENT0), layer(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT)];
    const picture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no room to draw a plant');
    return (this.canvas = { w, h, frame, out, colour, depth, picture });
  }

  /** Its shadow on itself, with the light from L in its own space. */
  private shadow(L: V3): void {
    const { gl, desk, bloom: { middle, reach } } = this;
    if (desk.owner === this && dot(L, this.lit) > 0.9994) return; // within two degrees it falls where it did
    [desk.owner, this.lit] = [this, L];
    const X = norm(cross(Math.abs(L[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], L));
    const Y = cross(L, X);
    const r = reach * 1.05;
    this.uSun = new Float32Array([X[0] / r, Y[0] / r, -L[0] / r / 2, 0, X[1] / r, Y[1] / r, -L[1] / r / 2, 0, X[2] / r, Y[2] / r, -L[2] / r / 2, 0, -dot(X, middle) / r, -dot(Y, middle) / r, dot(L, middle) / r / 2, 1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, desk.sun);
    gl.viewport(0, 0, MAP, MAP);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    desk.shade.use();
    desk.shade.set({ uSun: this.uSun });
    this.show();
  }

  /** Leaves out the flowers past the edge of the picture, and puts those that may stand before the insect first. */
  private pick({ cam, eye, mid, cut }: Scene): void {
    const { gl } = this;
    const row = (i: number) => Math.hypot(cam[i]!, cam[i + 4]!, cam[i + 8]!);
    const [wx, wy, ww] = [row(0), row(1), row(3)];
    const m = mid as unknown as V3;
    const V = norm([eye[0] - m[0], eye[1] - m[1], eye[2] - m[2]]);
    const L = Math.hypot(eye[0] - m[0], eye[1] - m[1], eye[2] - m[2]);
    const wide = mid[3]! * 1.12;
    for (const p of this.parts) {
      const { seen } = p;
      const [before, others]: Placed[][] = [[], []];
      for (const o of p.at) {
        const [x, y, z] = [o[9]!, o[10]!, o[11]!];
        const r = p.far * Math.max(Math.hypot(o[0]!, o[1]!, o[2]!), Math.hypot(o[3]!, o[4]!, o[5]!), Math.hypot(o[6]!, o[7]!, o[8]!));
        const w = cam[3]! * x + cam[7]! * y + cam[11]! * z + cam[15]! + r * ww;
        if (w < 0 || Math.abs(cam[0]! * x + cam[4]! * y + cam[8]! * z + cam[12]!) > w + r * wx || Math.abs(cam[1]! * x + cam[5]! * y + cam[9]! * z + cam[13]!) > w + r * wy) continue;
        const f = dot([x - m[0], y - m[1], z - m[2]], V);
        const near = L / Math.max(L - f - r, 1);
        const q = Math.hypot(eye[0] + (x - eye[0]) * (L / Math.max(L - f, 1)) - m[0], eye[1] + (y - eye[1]) * (L / Math.max(L - f, 1)) - m[1], eye[2] + (z - eye[2]) * (L / Math.max(L - f, 1)) - m[2]);
        (cut[2] > 0.02 && f + r > cut[0] && (q - r * near * 1.5 < wide || f + r > mid[3]!) ? before! : others!).push(o);
      }
      let k = 0;
      for (const o of [...before!, ...others!]) seen.places.set(o, 14 * k++);
      [seen.many, seen.before] = [k, before!.length];
      gl.bindBuffer(gl.ARRAY_BUFFER, p.buffers[3]!);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, seen.places, 0, k * 14);
    }
  }

  /** Straight into the picture that is bound, in the space of whatever else is drawn there. `ghosts`: only what stands before the insect, thinned out, to be laid over it. */
  into(o: Scene, ghosts = false): void {
    const { gl, desk, bloom: { ball } } = this;
    if (!ghosts) {
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.SCISSOR_TEST);
      this.shadow(o.light);
      this.pick(o);
      gl.enable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, o.w, o.h);
    }
    desk.pen.use();
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, o.cast);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, o.shape);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, desk.map);
    desk.pen.set({
      uCam: o.cam, uSun: this.uSun, uLight: o.light, uEye: o.eye, uBall: ball, uSize: [o.w, o.h], uMap: 0, uTexel: 1 / MAP, uOver: o.over, uCast: 3, uFrom: o.from, uReal: o.real,
      uNight: o.night, uVeil: o.veil, uGone: o.gone, uMid: o.mid, uCut: o.cut, uShape: 1, uWide: [1 / o.w, 1 / o.h], uGhost: Number(ghosts), uEdge: ghosts ? 0 : o.edge,
    });
    if (!ghosts) {
      this.show('edges', 'many');
      desk.pen.set({ uEdge: 0 });
      desk.first.use();
      desk.first.set({ uCam: o.cam, uEye: o.eye, uGone: o.gone, uMid: o.mid, uCut: o.cut, uShape: 1, uWide: [1 / o.w, 1 / o.h] });
      gl.colorMask(false, false, false, false);
      this.show(undefined, 'many');
      gl.colorMask(true, true, true, true);
      gl.depthFunc(gl.EQUAL);
      desk.pen.use();
    }
    this.show('faces', ghosts ? 'before' : 'many');
    gl.depthFunc(gl.LEQUAL);
    for (const k of [3, 1, 0]) {
      gl.activeTexture(gl.TEXTURE0 + k);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
  }

  /** The plant, premultiplied, its foot at the bottom of the picture. Drawn again only when something has moved. */
  draw(look: Look): WebGLTexture {
    const { w, h, x, y, scale, turn, light, over, eye: EYE = AWAY, edge = Math.max(0.8, w / 900) } = look;
    const room = this.room(w, h);
    const said = [w, h, x.toFixed(1), y.toFixed(1), scale.toFixed(3), ...turn.map((t) => t.toFixed(4)), ...light.map((t) => t.toFixed(3)), over.toFixed(1), EYE.toFixed(1), ...(look.seat ?? []).map((t) => t.toFixed(2))].join();
    if (said === this.last) return room.picture;
    const { gl, bloom: { ball } } = this;
    const seat = look.seat ?? this.bloom.seat;
    const R = rows(turn);
    const own = (v: V3): V3 => [R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2], R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2], R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
    const L = norm(own(light));
    const { desk } = this;
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    this.shadow(L);

    gl.bindFramebuffer(gl.FRAMEBUFFER, room.frame);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const [NEAR, FAR] = [Math.max(EYE - 270, EYE * 0.18), EYE + 770];
    // the seat stays where it is, and everything turns about it
    const at = [0, 1, 2].map((i) => -dot(R[i]!, seat)) as [number, number, number];
    const [sx, sy] = [(2 * scale * EYE) / w, (2 * scale * EYE) / h];
    const [cx, cy] = [(2 * x) / w - 1, 1 - (2 * y) / h];
    const [za, zb] = [-(FAR + NEAR) / (FAR - NEAR), (-2 * FAR * NEAR) / (FAR - NEAR)];
    const column = ([a, b, c]: V3, one: number) => [sx * a - cx * c, sy * b - cy * c, za * c + zb * one, -c];
    const uCam = new Float32Array([
      ...column([R[0][0], R[1][0], R[2][0]], 0), ...column([R[0][1], R[1][1], R[2][1]], 0), ...column([R[0][2], R[1][2], R[2][2]], 0), ...column([at[0], at[1], at[2] - EYE], 1),
    ]);
    const eye = own([0, 0, EYE]);
    const shadow = own([0, 0, 2 + over * 0.2]);
    desk.pen.use();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, desk.map);
    desk.pen.set({
      uCam, uSun: this.uSun, uLight: L, uEye: [eye[0] + seat[0], eye[1] + seat[1], eye[2] + seat[2]], uBall: ball, uSize: [w, h], uMap: 0, uShape: 1, uTexel: 1 / MAP,
      uOver: [seat[0] + shadow[0], seat[1] + shadow[1], seat[2] + shadow[2], over / 2 || 0.001], uEdge: edge, uCast: 0,
    });
    this.show('edges');
    desk.pen.set({ uEdge: 0 });
    this.show('faces');
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, room.frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, room.out);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.disable(gl.DEPTH_TEST);
    this.last = said;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    return room.picture;
  }

  /** Give back the picture's memory. */
  clear(): void {
    const { gl, canvas: c } = this;
    if (!c) return;
    for (const f of [c.frame, c.out]) gl.deleteFramebuffer(f);
    for (const b of [c.colour, c.depth]) gl.deleteRenderbuffer(b);
    gl.deleteTexture(c.picture);
    this.canvas = null;
    this.last = '';
  }

  drop(): void {
    const { gl } = this;
    this.clear();
    if (this.desk.owner === this) this.desk.owner = null;
    for (const p of this.parts) {
      gl.deleteVertexArray(p.array);
      gl.deleteVertexArray(p.seen.array);
      for (const b of p.buffers) gl.deleteBuffer(b);
    }
  }
}
