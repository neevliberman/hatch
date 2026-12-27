// Draws the prairie: every plant, insect, tuft and flame is one square with a picture on it, sent to the graphics card in one list, the farthest first.
import { bind, program } from '../journal/gl/gl.ts';
import { chance, clamp, ease } from '../journal/rules/maths.ts';
import { type Picture, shot } from './actors.ts';
import { WIDE } from './ground.ts';
import pictures from './pictures.json';
import { growth, PLANTS, type Standing } from './plants.ts';
import { type Act, fate } from './rules.ts';
import { CUT, type Life, sway } from './sim.ts';

/** cm of the world that are always in the picture, above the ground and below it */
export const ABOVE = 138;
export const BELOW = 41;
const SHEETS = ['view', 'soil', 'green', 'bloom', 'dry', 'ground', 'insects', 'young'] as const;
type Sheet = (typeof SHEETS)[number];
/** things made in the shader, not cut from a sheet */
const FLAME = 20, GLOW = 21, RING = 22, FLOOR = 23, SMOKE = 24, LINE = 25, SPARK = 26;
const FLOATS = 24;

const VERTEX = `layout(location=0) in vec2 c;layout(location=1) in vec4 box;layout(location=2) in vec4 uv;layout(location=3) in vec4 how;layout(location=4) in vec4 cut;layout(location=5) in vec4 more;layout(location=6) in vec4 last;
uniform vec4 uCam;uniform float uT;out vec2 vC,vU;out vec4 vCut,vMore;flat out int vTex;out vec4 vLast;out float vH;
void main(){ // box: foot x, y, width, height. how: where the foot is across it, turn, wind phase, depth. cut: from, to (cm up), burnt, seed. more: haze, alpha, gray, sheet. last: up-foot, wind on, flip, glow
 vec2 l=vec2((c.x-how.x)*box.z*last.z,(c.y-last.x)*box.w);float h=max(0.,l.y+last.y);
 float s=sin(how.y),k=cos(how.y);l=vec2(l.x*k-l.y*s,l.x*s+l.y*k);
 float d=how.w,z=1.-.17*d;
 if(how.z>=0.)l.x+=(sin(uT*1.1+how.z)+.45*sin(uT*2.3+how.z*1.7))*.00016*h*h;
 vec2 p=vec2(box.x+l.x,(box.y+l.y)*z+d*15.);p.x=240.+(p.x-240.)*(1.-.06*d);
 vC=c;vU=vec2(mix(uv.x,uv.z,c.x),mix(uv.w,uv.y,c.y));vCut=cut;vMore=more;vTex=int(more.w+.5);vLast=last;vH=(c.y-last.x)*box.w;
 gl_Position=vec4((p-uCam.xy)*uCam.zw,0.,1.);}`;
const FRAGMENT = `in vec2 vC,vU;in vec4 vCut,vMore,vLast;in float vH;flat in int vTex;uniform sampler2D uS0,uS1,uS2,uS3,uS4,uS5,uS6,uS7;uniform float uT,uNight,uFront,uWarm;uniform vec3 uSky;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 dusk(vec3 c){return mix(c,c*vec3(.30,.37,.56)+vec3(.012,.016,.035),uNight);}
void main(){vec2 a=dFdx(vU),b=dFdy(vU);vec4 t;
 if(vTex==0)t=textureGrad(uS0,vU,a,b);else if(vTex==1)t=textureGrad(uS1,vU,a,b);else if(vTex==2)t=textureGrad(uS2,vU,a,b);else if(vTex==3)t=textureGrad(uS3,vU,a,b);
 else if(vTex==4)t=textureGrad(uS4,vU,a,b);else if(vTex==5)t=textureGrad(uS5,vU,a,b);else if(vTex==6)t=textureGrad(uS6,vU,a,b);else if(vTex==7)t=textureGrad(uS7,vU,a,b);
 else if(vTex==${FLAME}){ // a sheet of fire: tongues that rise and part, with fine lines along them as the plants have veins
  float x=vC.x*vLast.w,y=vC.y,q=vCut.w*31.,T=uT*1.5;
  float bend=(soft(vec2(x*.055+q,y*2.2-T))-.5)*16.*y+(soft(vec2(x*.16-q,y*5.-T*1.9))-.5)*6.*y;
  float X=x+bend,tall=.06+.8*soft(vec2(X*.11+q,T*.45))+.5*(soft(vec2(X*.3+q,T*.9))-.5);
  tall=max(tall,.05)*smoothstep(0.,.3,vC.x+.12*(soft(vec2(q,y*7.-T))-.5))*(1.-smoothstep(.75,1.,vC.x+.12*(soft(vec2(y*7.-T,q))-.5)));
  float f=(tall-y)/max(tall,.02);if(f<=0.)discard;
  float in_=smoothstep(0.,.14,f)*(.5+.5*smoothstep(0.,.4,f))*smoothstep(0.,.05,y+.02*soft(vec2(X*.6,q)));
  vec3 c=mix(vec3(.80,.22,.05),vec3(.96,.47,.09),smoothstep(0.,.3,f));c=mix(c,vec3(1.,.74,.26),smoothstep(.25,.62,f));c=mix(c,vec3(1.,.93,.68),smoothstep(.6,.98,f));
  float line=abs(fract(X*.42+soft(vec2(X*.2,y*3.-T))*1.4)-.5)*2.;c*=1.-.22*(1.-smoothstep(.0,.34,line))*smoothstep(.02,.2,f);
  colour=vec4(c,1.)*in_*vMore.y;return;}
 else if(vTex==${GLOW}){float d=length(vC-.5)*2.;float g=pow(max(0.,1.-d),2.2)*vMore.y;colour=vec4(vec3(.93,.98,.42)*g,g*.35);return;}
 else if(vTex==${RING}){float d=length(vC-.5)*2.,f=fwidth(d);float r=(1.-smoothstep(.93,.93+f,d))*smoothstep(.93-3.*f,.93-2.*f,d);colour=vec4(mix(vec3(.76,.17,.10),vec3(.16,.15,.17),vCut.w),1.)*r*vMore.y;return;}
 else if(vTex==${SPARK}){float d=length(vC-.5)*2.;if(d>1.)discard;colour=vec4(1.,.62,.2,1.)*(1.-d*d)*vMore.y;return;}
 else if(vTex==${FLOOR}){float n=soft(vC*vec2(240.,5.)),m=soft(vC*vec2(900.,16.)+7.);vec3 c=mix(vec3(.50,.52,.31),vec3(.70,.63,.41),uWarm)*(.72+.4*n)*(.86+.28*m);
  float x=(vC.x-.5)*${WIDE * 1.08}+${WIDE / 2}.,burnt=(1.-smoothstep(uFront-34.,uFront+4.,x+26.*(n-.5)+22.*(soft(vC*vec2(60.,9.))-.5)))*vCut.z;
  float ash=soft(vC*vec2(150.,22.)+3.),pen=smoothstep(.55,.8,abs(fract(vC.y*17.+.8*soft(vC*vec2(46.,3.)))-.5)*2.);vec3 k=mix(vec3(.20,.18,.17),vec3(.60,.57,.53),smoothstep(.35,.85,ash))*(1.-.3*pen);
  c=mix(c,k,burnt*.95);float top=mix(.86,.40+.22*soft(vC*vec2(70.,1.))+.10*soft(vC*vec2(420.,1.)),burnt);colour=vec4(dusk(c),1.)*(1.-smoothstep(top-mix(.14,.05,burnt),top+mix(.14,.03,burnt),vC.y))*mix(1.,smoothstep(0.,.5,burnt),vCut.z);return;}
 else if(vTex==${SMOKE}){float d=length(vC-.5)*2.,n=soft(vC*4.+vCut.w*20.-vec2(0.,uT*.5));float g=(1.-smoothstep(.1,1.,d+.5*(n-.5)))*.55*vMore.y;float l=.5+.5*sin((vC.y+n*.25)*70.);colour=vec4(mix(vec3(.62,.60,.58),vec3(.84,.82,.78),l),1.)*g;return;}
 else{float d=fract(vC.x*${WIDE / 5}.);if(d>.55)discard;t=vec4(.13,.11,.13,1.)*vMore.y;colour=t;return;}
 if(vTex==0){vec3 c=mix(t.rgb,uSky,.24);colour=vec4(dusk(c),1.);return;}
 float edge=(h(vec2(floor(vU.x*1700.),vCut.w))-.5)*2.6;
 if(vH<vCut.x||vH>vCut.y+edge)discard;
 float B=vCut.z;vec3 c=t.rgb;float A=t.a;
 if(B>0.){float up=vC.y,n=soft(vC*vec2(26.,34.)+vCut.w*40.);float left=1.-1.02*smoothstep(.12,1.,B)+.13*(n-.5)*step(B,.999);float stub=soft(vec2(vC.x*vLast.w*2.2+vCut.w*40.,vCut.w*9.));if(up>max(left,.008+.075*stub*stub))discard;
  vec3 k=(vec3(.09,.08,.075)+dot(t.rgb,vec3(.33))*vec3(.40,.37,.34))*A*(.75+.5*n);c=mix(c,k,smoothstep(0.,.35,B+.3*(n-.5)));float e=(1.-smoothstep(0.,.07,left-up))*step(B,.97)*step(.12,B);c=mix(c,vec3(1.,.55,.16)*A,e*.85);}
 c=mix(c,uSky*A,vMore.x*(1.-.75*step(.001,B)));
 if(vMore.z<0.)c*=vec3(.62,.80,.50);else c=mix(c,vec3(dot(c,vec3(.33)))*.55+vec3(.50,.47,.45)*A*.45,vMore.z);
 colour=vec4(vTex==1?c*mix(1.,.62,uNight):dusk(c),A);
 if(vTex!=1)colour.rgb=mix(colour.rgb,min(colour.rgb,vec3(A)),1.);
 colour*=vMore.y;}`;

const HAZE = 0.42;
interface Fall { p: Standing; at: number; way: number }

/** red where it is caught, in ink where it is only the one asked about */
interface Ring { x: number; y: number; r: number; caught: boolean }
/** Rings that would overlap become one around both, so a crowded plant has one ring and not ten. */
export function together(rings: readonly Ring[]): readonly Ring[] {
  const out = [...rings];
  for (let i = 0; i < out.length; i++)
    for (let j = i + 1; j < out.length; j++) {
      const [a, b] = [out[i]!, out[j]!];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (a.caught !== b.caught || d > (a.r + b.r) * 0.92) continue;
      const [big, less] = a.r >= b.r ? [a, b] : [b, a];
      const r = Math.max(big.r, (d + a.r + b.r) / 2);
      const u = d ? (r - big.r) / d : 0;
      out[i] = { x: big.x + (less.x - big.x) * u, y: big.y + (less.y - big.y) * u, r, caught: a.caught };
      out.splice(j, 1);
      j = i; // the new ring may reach others
    }
  return out;
}
export class Stage {
  private readonly gl: WebGL2RenderingContext;
  private readonly draws: ReturnType<typeof program>;
  private readonly tex = new Map<Sheet, { t: WebGLTexture; w: number; h: number; is: string }>();
  private readonly wanted = new Map<Sheet, string>();
  private readonly buffer: WebGLBuffer;
  private readonly array: WebGLVertexArrayObject;
  private data = new Float32Array(FLOATS * 900);
  private n = 0;
  /** left edge of what is seen, cm, and how much of the world is seen */
  left = 0;
  view = { wide: WIDE, high: ABOVE + BELOW, px: 3 };
  night = 0;
  /** which act's reach is marked, if any */
  marks: Act | null = null;
  chosen: string | null = null;
  private falls: Fall[] = [];
  private readonly straw: { x: number; z: number; v: number; s: number; f: boolean; q: number }[] = [];
  private done: { act: Act; from: number; to: number } | null = null;

  constructor(readonly canvas: HTMLCanvasElement, readonly life: Life) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'default' });
    if (!gl) throw new Error('This browser has no WebGL 2');
    this.gl = gl;
    this.draws = program(gl, VERTEX, FRAGMENT);
    this.array = gl.createVertexArray()!;
    gl.bindVertexArray(this.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (let k = 0; k < 6; k++) {
      gl.enableVertexAttribArray(k + 1);
      gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, FLOATS * 4, k * 16);
      gl.vertexAttribDivisor(k + 1, 1);
    }
    gl.bindVertexArray(null);
    const r = chance(5);
    for (let k = 0; k < 74; k++) this.straw.push({ x: r() * WIDE, z: r(), v: k % 3, s: 0.6 + 0.5 * r(), f: r() < 0.5, q: r() });
  }

  async load(sheet: Sheet, url: string): Promise<void> {
    this.wanted.set(sheet, url);
    if (this.tex.get(sheet)?.is === url) return;
    const answer = await fetch(url);
    if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
    const image = await createImageBitmap(await answer.blob(), { premultiplyAlpha: 'premultiply' });
    if (this.wanted.get(sheet) !== url) return; // another was asked for meanwhile
    const { gl } = this;
    const old = this.tex.get(sheet);
    const t = gl.createTexture()!;
    bind(gl, SHEETS.indexOf(sheet), t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.tex.set(sheet, { t, w: image.width, h: image.height, is: url });
    image.close();
    if (old) gl.deleteTexture(old.t);
  }

  /** Fit the canvas to its place on the page; true when the whole width fits. */
  /** how finely it is drawn, of all this screen can show: less where the graphics card cannot keep up */
  fine = 1;
  resize(): boolean {
    const c = this.canvas;
    const [w, h] = [c.clientWidth, c.clientHeight];
    const sharp = Math.max(Math.min(1, devicePixelRatio || 1), Math.min(devicePixelRatio || 1, 2.5) * this.fine);
    if (c.width !== Math.round(w * sharp) || c.height !== Math.round(h * sharp)) { c.width = Math.round(w * sharp); c.height = Math.round(h * sharp); }
    const px = Math.max(h / (ABOVE + BELOW), w / WIDE); // CSS pixels a cm
    this.view = { px, wide: w / px, high: h / px };
    this.left = clamp(this.left, 0, WIDE - this.view.wide);
    return this.view.wide > WIDE - 1;
  }
  /** Where in the world a point on the canvas is. */
  at(x: number, y: number): [number, number] {
    return [this.left + x / this.view.px, this.view.high - BELOW - y / this.view.px];
  }
  /** Start again: nothing cut or burned. */
  fresh(): void {
    this.falls = [];
    this.done = null;
  }

  private put(x: number, y: number, w: number, h: number, tex: number, uv: readonly [number, number, number, number], { foot = 0.5, up = 0, turn = 0, wind = -1, lift = 0, z = 0, from = -99, to = 999, burnt = 0, seed = 0, haze = 0, alpha = 1, gray = 0, flip = false, fresh = 0 } = {}): void {
    if (tex < SHEETS.length && !this.tex.has(SHEETS[tex]!)) return; // still on its way
    if ((this.n + 1) * FLOATS > this.data.length) { const more = new Float32Array(this.data.length * 2); more.set(this.data); this.data = more; }
    this.data.set([x, y, w, h, ...uv, foot, turn, wind, z, from, to, burnt, seed, haze, alpha, fresh ? -fresh : gray, tex, up, lift, flip ? -1 : 1, w], this.n++ * FLOATS);
  }
  private cut(sheet: Exclude<Sheet, 'view' | 'soil' | 'insects'>, name: string): { uv: [number, number, number, number]; w: number; h: number; foot: number } {
    const { size, at } = pictures[sheet] as unknown as { size: [number, number]; at: Record<string, [number, number, number, number, number]> };
    const [x, y, w, h, foot] = at[name]!;
    return { uv: [x / size[0], y / size[1], (x + w) / size[0], (y + h) / size[1]], w, h, foot: foot / w };
  }

  private plant(p: Standing, day: number, t: number): void {
    const { state, high } = growth(p.kind, day);
    const f = this.life.front ?? this.done;
    const act = f?.act;
    const reached = f ? ('x' in f ? f.x : f.to) : -99;
    const show = (st: typeof state, k: number, cutTo: number, burnt: number, from = -99, fall?: Fall) => {
      if (k < 0.03) return;
      const c = this.cut(st, `${p.kind}-${p.v}`);
      const cm = (p.size * k) / 6; // the sheets hold 6 pixels a cm
      const haze = HAZE * ease(0.2, 1, p.z);
      const more = { foot: c.foot, z: p.z, wind: p.phase, seed: p.phase, haze, flip: p.flip };
      if (!fall) return this.put(p.x, 0.8, c.w * cm, c.h * cm, SHEETS.indexOf(st), c.uv, { ...more, to: cutTo, burnt });
      const age = t - fall.at;
      const down = Math.min(1, age / 0.75) ** 2;
      this.put(p.x + fall.way * 9 * down, from * 0.8 * (1 - down) + 0.8, c.w * cm, c.h * cm, SHEETS.indexOf(st), c.uv, { ...more, wind: -1, from, up: from / (c.h * cm), turn: -fall.way * 1.42 * down, alpha: 1 - ease(0.75, 1.5, age) });
    };
    const both = (cutTo: number, burnt: number, from = -99, fall?: Fall) => {
      // new shoots come up among last year's stems, which stand till summer
      if (state !== 'dry' && !PLANTS[p.kind]!.woody && high < 0.75 && day < 166) show('dry', 0.92 * p.size, Math.min(cutTo, 200), burnt, from, fall);
      show(state, high, cutTo, burnt, from, fall);
    };
    if (p.x > reached || !act) return both(999, 0);
    if (act === 'burn') return both(999, this.done ? 1 : clamp((reached + this.rest * 24 - p.x) / 72));
    let fall = this.falls.find((q) => q.p === p);
    if (!fall && !this.done) this.falls.push((fall = { p, at: t, way: Math.sin(p.phase * 7) > 0 ? 1 : -1 }));
    const low = CUT[act];
    both(low, 0);
    if (fall && t - fall.at < 1.5) both(999, 0, low, fall);
  }

  private picture(pic: Picture, pose: string, x: number, y: number, z: number, { flip = false, turn = 0, alpha = 1, gray = 0, wind = -1, lift = 0, size = pic.size } = {}): number {
    if (pic.sheet === 'insects') {
      const [sx, sy, w, h, cx, cy, k] = shot(pic.name, pose) as unknown as [number, number, number, number, number, number, number];
      const { w: W, h: H } = { w: 2048, h: this.insectsHigh };
      const cm = size / k;
      this.put(x, y, w * cm, h * cm, 6, [sx / W, sy / H, (sx + w) / W, (sy + h) / H], { foot: cx / w, up: 1 - cy / h, z, flip, turn, alpha, gray, wind, lift });
      return Math.max(w, h) * cm;
    }
    const c = this.cut('young', pic.name);
    const cm = size / Math.max(c.w, c.h);
    this.put(x, y, c.w * cm, c.h * cm, 7, c.uv, { foot: pic.held === 'top' && pic.name === 'swallowtail_pupa-0' ? 0.88 : c.foot, up: pic.held === 'top' ? 1 : 0, z, flip, turn, alpha, gray, wind, lift });
    return size;
  }
  insectsHigh = 1;

  draw(dt: number, still = false): void {
    const { gl, life } = this;
    if (gl.isContextLost()) return;
    const { day, t } = life;
    this.night += ((life.night ? 1 : 0) - this.night) * (still ? 1 : 1 - Math.exp(-2.2 * dt));
    if (life.front && life.front.x >= life.front.to) { this.rest += dt; if (this.rest > 5.4) { this.done = { act: life.front.act, from: 0, to: life.front.to }; } } else this.rest = 0;
    this.n = 0;
    // the land behind, moving a little less than what is near
    const { wide, high } = this.view;
    const viewHigh = WIDE * 0.92 * (1700 / 3300);
    this.put(this.left + wide / 2 + (WIDE / 2 - this.left - wide / 2) * 0.35, 14, Math.max(WIDE * 0.92, wide * 1.02), viewHigh, 0, [0, 0.06, 1, 0.62]);
    const f = life.front ?? this.done;
    this.put(WIDE / 2, -1, WIDE * 1.08, 21, FLOOR, [0, 0, 1, 1]);
    if (f?.act === 'burn') this.put(WIDE / 2, -1, WIDE * 1.08, 21, FLOOR, [0, 0, 1, 1], { burnt: 1 }); // lower and ragged: the ground beyond it shows behind
    const reached = f ? ('x' in f ? f.x : f.to) : -99;
    type Thing = [z: number, draw: () => void];
    const things: Thing[] = life.plants.map((p) => [p.z, () => this.plant(p, day, t)]);
    for (const s of this.straw) things.push([s.z + 0.002, () => {
      const c = this.cut('ground', `straw-${s.v}`);
      const cm = s.s / 6;
      const b = f?.act === 'burn' && s.x < reached ? (this.done ? 1 : clamp((reached + this.rest * 24 - s.x) / 50)) : 0;
      this.put(s.x, 0.2, c.w * cm, c.h * cm * 0.8, 5, c.uv, { foot: c.foot, z: s.z, haze: 0.24 * s.z, flip: s.f, burnt: b, seed: s.q });
    }]);
    if (f && f.act !== 'burn') { // the clippings, green at first
      const r = chance(41);
      for (let k = 0; k < 150; k++) {
        const [x, z, v, s, flip] = [r() * WIDE, r(), Math.floor(r() * 3), 0.8 + 0.7 * r(), r() < 0.5];
        const down = this.done ? 1 : ease(4, 40, reached - x);
        if (down <= 0 || x > f.to) continue;
        const c = this.cut('ground', `straw-${v}`);
        const cm = (s * (f.act === 'high' ? 1.15 : 1)) / 6;
        things.push([z - 0.03, () => this.put(x, CUT[f.act as 'high' | 'low'] * 0.45 * (0.3 + 0.7 * r()), c.w * cm * 1.25, c.h * cm * 0.42, 5, c.uv, { foot: c.foot, z, haze: 0.3 * z, flip, alpha: down, fresh: day > 120 && day < 285 ? 1 : 0 })]);
      }
    }
    const below: Thing[] = [];
    const rings: Ring[] = [];
    for (const a of life.each()) {
      const pose = a.beat >= 0 ? `fly${Math.floor(a.beat * 8) % 8}` : `sit${Math.floor(a.t * 0.4) % 2}`;
      const wind = a.on ? a.on.phase : -1;
      const show = () => {
        const gray = a.lost;
        const at = { flip: a.flip, turn: a.flip && a.beat >= 0 ? -a.turn : a.turn, alpha: a.alpha * (1 - ease(0.6, 1, a.lost)), gray, wind, lift: a.on ? a.h : 0, size: a.size };
        if (a.carries) this.picture(a.carries, '', a.x - (a.flip ? -1 : 1) * 1.2, a.y - (a.pic.size * a.kind.mm) * 0.34, a.z, { flip: a.flip, turn: a.flip ? -1.3 : 1.3, size: a.carries.size * 0.8 });
        const long = this.picture(a.pic, pose, a.x, a.y, a.z, at);
        if (a.glow > 0.02) this.put(a.x, a.y - 1, 26, 26, GLOW, [0, 0, 1, 1], { up: 0.5, z: a.z, alpha: a.glow * this.night });
        const caught = this.marks && !f && fate(a.stage.place, this.marks) === 'caught';
        if (this.chosen ? a.kind.id === this.chosen : caught) {
          const middle = a.pic.held === 'top' ? -long / 2 : a.pic.sheet === 'insects' ? 0 : a.pic.held === 'along' ? 0 : long * 0.35;
          const x = a.x + (a.on ? sway(a.on, a.h, t) : 0);
          rings.push({ x: 240 + (x - 240) * (1 - 0.06 * a.z), y: (a.y + middle) * (1 - 0.17 * a.z) + a.z * 15, r: Math.max(3.5, long * 0.56), caught: !!caught });
        }
      };
      (a.underground ? below : things).push([a.z - 0.001, show]);
    }
    if (f && f === life.front && f.x < f.to + 1 && this.rest < 1.2) things.push([0.03, () => {
      if (f.act === 'burn') {
        const r = chance(9);
        const out = 1 - ease(0, 1.2, this.rest);
        for (let k = 0; k < 9; k++) { const deep = 0.9 - 0.105 * k; this.put(f.x - 12 - 22 * r() + 3 * Math.sin(t * 2 + k), 0.4, 58 + 26 * r(), (86 + 26 * r()) * out + 1, FLAME, [0, 0, 1, 1], { z: deep, seed: r(), alpha: 0.92 }); }
        for (let k = 0; k < 40; k++) { const u = (t * (0.35 + 0.3 * r()) + r()) % 1; this.put(f.x - 34 * r() - 34 * u + 5 * Math.sin(t * 3 + k * 2), 14 + 110 * u, 1.1, 1.1, SPARK, [0, 0, 1, 1], { up: 0.5, alpha: out * (1 - u) }); }
        for (let k = 0; k < 9; k++) { const u = (t * 0.16 + k / 9) % 1; this.put(f.x - 24 - 46 * u + 9 * Math.sin(k * 5), 46 + 90 * u, 40 + 70 * u, 40 + 60 * u, SMOKE, [0, 0, 1, 1], { up: 0.5, seed: k / 9, alpha: out * ease(0, 0.2, u) * (1 - u) }); }
      }
    }]);
    things.sort((a, b) => b[0] - a[0]);
    for (const [, d] of things) d();
    const act = life.front ? (this.rest > 1 ? null : life.front.act) : this.done ? null : this.marks;
    if (act && act !== 'burn') this.put(WIDE / 2, CUT[act], WIDE, 1.1 / this.view.px, LINE, [0, 0, 1, 1], { alpha: 0.75 });
    // the ground, cut open
    this.put(WIDE / 2, -46, WIDE, 46.8, 1, [0, 0, 1, 1]);
    for (const p of life.plants) if (p.z < 0.2) {
      const { roots } = PLANTS[p.kind]!;
      const c = this.cut('ground', `${roots}${Math.floor(p.phase * 10) % 2}-0`);
      const s = clamp(PLANTS[p.kind]!.tall / 105, 0.42, 1.05);
      this.put(p.x, -c.h * (s / 6) + 0.6, c.w * (s / 6), c.h * (s / 6), 5, c.uv, { foot: c.foot, flip: p.flip, alpha: 0.86 });
    }
    for (const [, d] of below) d();
    for (const { x, y, r, caught } of together(rings)) this.put(x, y, r * 2, r * 2, RING, [0, 0, 1, 1], { up: 0.5, seed: caught ? 0 : 1 });

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.draws.use();
    const slots: Record<string, number> = {};
    SHEETS.forEach((s, k) => { slots[`uS${k}`] = k; const t_ = this.tex.get(s); if (t_) bind(gl, k, t_.t); });
    const cold = day < 100 || day > 292 ? 1 : day < 130 ? (130 - day) / 30 : day > 255 ? (day - 255) / 37 : 0;
    this.draws.set({ ...slots, uT: t, uNight: this.night, uFront: reached, uWarm: clamp(cold), uSky: [0.93, 0.915, 0.85], uCam: [this.left + wide / 2, high / 2 - BELOW, 2 / wide, 2 / high] });
    gl.bindVertexArray(this.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.n * FLOATS), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    gl.bindVertexArray(null);
  }
  private rest = 0;
  get finished(): boolean {
    return this.rest > 3.4 || !!this.done;
  }
  /** The insect nearest to a point on the canvas, if one is there. */
  touched(x: number, y: number): string | null {
    const [wx, wy] = this.at(x, y);
    let best: string | null = null;
    let least = 22 / this.view.px + 4;
    for (const a of this.life.each()) {
      const z = a.underground ? 0 : a.z;
      const ax = 240 + (a.x + (a.on ? sway(a.on, a.h, this.life.t) : 0) - 240) * (1 - 0.06 * z);
      const d = Math.hypot(ax - wx, a.y * (1 - 0.17 * z) + z * 15 - wy) - Math.min(5, a.size > 1 ? a.size * 0.3 : 3);
      if (d < least) { least = d; best = a.kind.id; }
    }
    return best;
  }
}
