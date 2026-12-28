// Draws a plant that has a body: first its own shadow, as the sun sees it, then an ink edge, then its surfaces, each shaded by lines that run along it
// and swell with the dark, as an engraver's do. It goes into a picture of its own, which the meadow lays under the insect.
import { type Bloom, type Colour, CORNER, cross, dot, norm, type V3 } from './mesh.ts';
import { program, type Program } from '../gl/gl.ts';
import type { Turn } from './turns.ts';

const PLACED = 'layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 pen;layout(location=3) in vec3 col;layout(location=4) in vec2 dt;layout(location=5) in mat4x3 M;layout(location=9) in vec2 inst;';
const SHADOW = `${PLACED}uniform mat4 uSun;void main(){gl_Position=uSun*vec4(M*vec4(p,1.),1.);}`;
const VERTEX = `${PLACED}uniform mat4 uCam,uSun;uniform float uEdge,uBack;uniform vec2 uSize;out vec3 vP,vN,vC;out vec2 vPen,vD;out vec3 vS;
void main(){vec4 w=vec4(M*vec4(p,1.),1.);vP=w.xyz;vN=normalize(mat3(M)*n);vC=col*inst.x;vPen=pen;vD=vec2(max(dt.x,inst.y),dt.y);vS=(uSun*w).xyz*.5+.5;gl_Position=uCam*w;
 if(uEdge>0.){vec4 q=uCam*vec4(w.xyz+vN,1.);vec2 d=(q.xy/q.w-gl_Position.xy/gl_Position.w)*uSize;d/=max(length(d),1e-4);gl_Position.xy+=d*uEdge/uSize*2.*gl_Position.w;gl_Position.z+=uBack*gl_Position.w;}}`;
const FRAGMENT = `precision highp sampler2DShadow;in vec3 vP,vN,vC;in vec2 vPen,vD;in vec3 vS;uniform vec3 uLight,uEye;uniform float uEdge,uBall,uTexel;uniform vec4 uOver;uniform vec4 uVein;uniform sampler2DShadow uMap;
const vec3 INK=vec3(.15,.13,.17);
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float line(float x,float w){float f=fwidth(x),a=smoothstep(.5*w+f*.7,.5*w-f*.7,abs(fract(x)-.5));return mix(a,w,smoothstep(.35,.8,f))*smoothstep(0.,.05,w);} // too fine to see one by one, they are a tone
/* how far from the seams between cells, for the net of a leaf */
float net(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int k=0;k<9;k++){vec2 o=vec2(k%3,k/3)-1.;vec2 q=o+.5+.8*(vec2(h(i+o),h(i+o+31.7))-.5)-f;float d=dot(q,q);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(b)-sqrt(a);}
void main(){
 if(uEdge>0.){colour=vec4(mix(INK,vC*.35,.45),1.);return;}
 vec3 N=normalize(vN),E=normalize(uEye-vP);if(dot(N,E)<0.)N=-N;
 float raw=dot(N,uLight),sun=0.;for(int i=0;i<9;i++)sun+=texture(uMap,vec3(vS.xy+(vec2(i%3,i/3)-1.)*1.7*uTexel,vS.z-.0035));sun/=9.;
 vec3 up=uOver.xyz-vP;float along=dot(up,uLight),off=length(up-uLight*along);sun*=1.-.75*smoothstep(uOver.w*1.25,uOver.w*.5,off)*smoothstep(-uOver.w*.3,uOver.w*.2,along); // the insect's own
 float deep=vD.x,through=vD.y*clamp(-raw,0.,1.)*sun*.8;
 float light=(.40+.24*(.5+.5*N.y))*(1.-.75*deep)+.62*clamp(raw,0.,1.)*mix(.12,1.,sun)+through*.6;
 light*=mix(1.,.72+.38*smoothstep(-.7,.8,dot(normalize(vP),uLight)),uBall);light=clamp(light,0.,1.15);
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
 colour=vec4(c,1.);}`;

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
  /** how far off each part is, to be kept too: `distance` says how to read it */
  deep?: boolean;
}

/** The rows of a turn: what each axis of the screen is in the plant's own. */
const rows = ([x, y, z, w]: Turn): [V3, V3, V3] => [
  [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
];

/** What draws them all, and the one map of shadows they take turns with. */
export class Desk {
  readonly shade: Program;
  readonly pen: Program;
  readonly map: WebGLTexture;
  readonly sun: WebGLFramebuffer;
  /** whose shadow is on the map */
  owner: Ink | null = null;

  constructor(gl: WebGL2RenderingContext) {
    this.shade = program(gl, SHADOW, 'void main(){colour=vec4(1.);}');
    this.pen = program(gl, VERTEX, FRAGMENT);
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

export class Ink {
  private readonly gl: WebGL2RenderingContext;
  readonly bloom: Bloom;
  private readonly parts: { array: WebGLVertexArrayObject; buffers: WebGLBuffer[]; corners: number; many: number; fine: boolean; leaf: Colour | null }[];
  private readonly desk: Desk;
  private canvas: { w: number; h: number; frame: WebGLFramebuffer; out: WebGLFramebuffer; colour: WebGLRenderbuffer; depth: WebGLRenderbuffer; picture: WebGLTexture; far: { frame: WebGLFramebuffer; map: WebGLTexture } | null } | null = null;
  /** the nearest and the furthest that `far` tells apart, mm from the reader */
  range: readonly [number, number] = [1, 2];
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
      const buffers = [fill(gl.ARRAY_BUFFER, new Float32Array(mesh.corners))];
      row(0, [3, 3, 2, 3, 2], CORNER, 0);
      buffers.push(fill(gl.ARRAY_BUFFER, new Float32Array(at.flat())));
      row(5, [3, 3, 3, 3, 2], 14, 1);
      buffers.push(fill(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mesh.triangles)));
      gl.bindVertexArray(null);
      return { array, buffers, corners: mesh.triangles.length, many: at.length, fine, leaf };
    });
  }

  private show(pass?: 'edges' | 'faces'): void {
    const { gl } = this;
    for (const p of this.parts) {
      if (pass === 'edges' && p.fine) continue;
      if (pass === 'edges') this.desk.pen.set({ uBack: p.leaf ? 0.02 : 0.0012 }); // a leaf's own ripples have no edge
      if (pass === 'faces') this.desk.pen.set({ uVein: p.leaf ? [...p.leaf, 1] : [0, 0, 0, 0] });
      gl.bindVertexArray(p.array);
      gl.drawElementsInstanced(gl.TRIANGLES, p.corners, gl.UNSIGNED_INT, 0, p.many);
    }
    gl.bindVertexArray(null);
  }

  /** Four samples a pixel, then one picture of them. */
  private room(w: number, h: number, deep: boolean): NonNullable<Ink['canvas']> {
    if (this.canvas?.w === w && this.canvas.h === h && deep === (this.canvas.far !== null)) return this.canvas;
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
    let far = null;
    if (deep) {
      const map = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
      far = { frame: gl.createFramebuffer()!, map };
      gl.bindFramebuffer(gl.FRAMEBUFFER, far.frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
      gl.drawBuffers([gl.NONE]);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no room for how far off a plant is');
    }
    return (this.canvas = { w, h, frame, out, colour, depth, picture, far });
  }

  /** How far off each part of the last picture is, if that was asked for. */
  get far(): WebGLTexture | null {
    return this.canvas?.far?.map ?? null;
  }

  /** The plant, premultiplied, its foot at the bottom of the picture. Drawn again only when something has moved. */
  draw(look: Look): WebGLTexture {
    const { w, h, x, y, scale, turn, light, over, eye: EYE = AWAY, edge = Math.max(0.8, w / 900), deep = false } = look;
    const room = this.room(w, h, deep);
    const said = [w, h, x.toFixed(1), y.toFixed(1), scale.toFixed(3), ...turn.map((t) => t.toFixed(4)), ...light.map((t) => t.toFixed(3)), over.toFixed(1), EYE.toFixed(1), ...(look.seat ?? []).map((t) => t.toFixed(2))].join();
    if (said === this.last) return room.picture;
    const { gl, bloom: { middle, reach, ball } } = this;
    const seat = look.seat ?? this.bloom.seat;
    const R = rows(turn);
    const own = (v: V3): V3 => [R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2], R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2], R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
    const L = norm(own(light));
    const { desk } = this;
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    if (desk.owner !== this || dot(L, this.lit) < 0.9994) { // turned two degrees: its shadow falls elsewhere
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

    gl.bindFramebuffer(gl.FRAMEBUFFER, room.frame);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const [NEAR, FAR] = (this.range = [Math.max(EYE - 270, EYE * 0.18), EYE + 770]);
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
      uCam, uSun: this.uSun, uLight: L, uEye: [eye[0] + seat[0], eye[1] + seat[1], eye[2] + seat[2]], uBall: ball, uSize: [w, h], uMap: 0, uTexel: 1 / MAP,
      uOver: [seat[0] + shadow[0], seat[1] + shadow[1], seat[2] + shadow[2], over / 2 || 0.001], uEdge: edge,
    });
    this.show('edges');
    desk.pen.set({ uEdge: 0 });
    this.show('faces');
    if (room.far) { // drawn again and not copied: a copy of four samples a pixel is not to be had on every phone
      gl.bindFramebuffer(gl.FRAMEBUFFER, room.far.frame);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      desk.pen.set({ uEdge: edge });
      this.show('edges');
      desk.shade.use();
      desk.shade.set({ uSun: uCam });
      this.show();
    }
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
    if (c.far) {
      gl.deleteFramebuffer(c.far.frame);
      gl.deleteTexture(c.far.map);
    }
    this.canvas = null;
    this.last = '';
  }

  drop(): void {
    const { gl } = this;
    this.clear();
    if (this.desk.owner === this) this.desk.owner = null;
    for (const p of this.parts) {
      gl.deleteVertexArray(p.array);
      for (const b of p.buffers) gl.deleteBuffer(b);
    }
  }
}
