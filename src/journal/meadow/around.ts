// What lies round a sleeper once it is open: the soil, bark, wood, leaves or pond bed it sleeps in, or far twigs and stems behind the one
// it hangs from. Each is one engraving that repeats without a seam (draw/burin/grounds.py), paler than any animal.
import { mix, norm, type V3 } from '../bloom/mesh.ts';
import { back, flat, type Turn, turned } from '../bloom/turns.ts';
import { bind, type Mat4, program, type Program, project, unitSquare, type Value } from '../gl/gl.ts';
import { pictureTexture } from '../gl/picture.ts';
import type { Trunk } from '../art/flora.ts';
import type { BedKind } from '../rules/beds.ts';
import { clamp, ease } from '../rules/maths.ts';
import { S, unitsPerPixel } from '../rules/zoom.ts';
import type { View } from '../view.ts';

type Ground = 'soil' | 'bark' | 'wood' | 'litter' | 'mud' | 'twigs' | 'stems' | Exclude<Trunk, 'snag'>;
const GROUND: Record<BedKind, Ground> = { soil: 'soil', bark: 'bark', wood: 'wood', leafwood: 'litter', leafmead: 'litter', pond: 'mud', twig: 'twigs', stem: 'stems' };
/** how much bare paper lies over it: the darker the drawing, the more */
const VEIL: Record<Ground, number> = { soil: 0.16, bark: 0.36, wood: 0.2, litter: 0.34, mud: 0.2, twigs: 0, stems: 0, birch: 0.2, hackberry: 0.38, pine: 0.3, boxelder: 0.36, locust: 0.38 };

const REACH = 7; // sleeper's lengths, from the middle to where it ends: past the edge of any screen
const TILE = 2.3; // the picture is this many of the sleeper's lengths wide
const FADE = 0.35; // seconds
const REST = 12; // seconds, before the pictures are given back
const AGAIN = 20_000; // ms, after a picture could not be had

const VERTEX = `layout(location=0) in vec2 at;uniform mat4 uCam;uniform vec3 uAt;uniform float uLong,uLen;out vec2 vP;
void main(){vP=(at*2.-1.)*${REACH.toFixed(1)};gl_Position=uLen>0.?vec4(at*2.-1.,0.,1.):uCam*vec4(uAt+vec3(vP*uLong,0.),1.);}`;
const FRAGMENT = `uniform sampler2D uG;uniform vec2 uFrom;uniform float uVeil,uA,uNight;in vec2 vP;
/* under an insect with a body it has one too: a trunk, or open ground, seen past the insect as Exo sees it (330 mm from the reader) */
uniform float uLen,uBend;uniform vec4 uStage;uniform vec2 uOff;uniform vec3 uUp,uAlong,uEye;uniform mat4 uBack;
void main(){vec2 P=vP;float far=0.,thin=1.;
 if(uLen>0.){
  vec3 D=(uBack*vec4((gl_FragCoord.x/uStage.w-uStage.x)/uStage.z,(gl_FragCoord.y/uStage.w-uStage.y)/uStage.z,-330.,0.)).xyz,S=cross(uAlong,uUp);
  float u=dot(uEye,uUp),s=dot(uEye,S),a=dot(uEye,uAlong),du=dot(D,uUp),ds=dot(D,S),da=dot(D,uAlong);
  float A=.5*uBend*(du*du+ds*ds),B=uBend*(u*du+s*ds)+du,C=.5*uBend*(u*u+s*s)+u,q=B*B-4.*A*C;
  thin=clamp(q/max(fwidth(q),1e-6)+.5,0.,1.);if(thin<=0.||B>=0.)discard;
  float t=2.*C/(-B+sqrt(max(q,0.))),h=u+t*du,w=s+t*ds;P=vec2(uBend>1e-5?atan(uBend*w,1.+uBend*h)/uBend:w,a+t*da)/uLen+uOff;
  vec3 N=normalize(uUp*(1.+uBend*h)+S*uBend*w);far=(1.-smoothstep(.0,.75,dot(N,-normalize(D))))*step(1e-5,uBend);}
 vec2 q=P/${TILE.toFixed(1)}+uFrom;vec3 c=texture(uG,vec2(q.x,-q.y)).rgb;
 float d=length(P*vec2(.8,1.));c=mix(c,vec3(.968,.945,.898),clamp(uVeil+.30*smoothstep(.7,2.6,d)*step(.001,uVeil),0.,1.)); /* quieter away from the animal */
 c*=1.-.5*far;c=mix(c,c*vec3(.23,.275,.43)+vec3(.02,.03,.07),uNight);colour=vec4(c,1.)*uA*thin;}`;

const TRUNK = 95; // mm, half as thick as the trunk an insect with a body sits on

/** How such an insect stands, seen from where one started; and how far one has walked round it. */
export interface Stance {
  /** the way its back points */
  n: V3;
  /** on a trunk */
  round: boolean;
  turn: Turn;
  /** where on the screen its feet are, and how large a millimetre is there: now, and as it lay as a drawing */
  x: number;
  y: number;
  mm: number;
  from: { x: number; y: number; mm: number };
  /** 0-1 */
  awake: number;
}

export interface Sleeper {
  kind: BedKind;
  /** whose bark it is; none or a snag: of no particular tree */
  tree?: Trunk;
  x: number;
  y: number;
  long: number;
  /** on a twig or a blade, with air behind it */
  open: boolean;
  /** 0-1: still in pencil, so what lies behind it is paler */
  pencil?: number;
}
const groundOf = (s: Sleeper): Ground => (s.open && s.kind !== 'twig' ? 'stems' : s.kind === 'bark' && s.tree && s.tree !== 'snag' ? s.tree : GROUND[s.kind]);
interface Layer {
  of: Sleeper;
  texture: WebGLTexture | null;
  k: number;
}

export class Around {
  private readonly gl: WebGL2RenderingContext;
  private readonly prog: Program;
  private readonly square: { draw(): void };
  private readonly still: boolean;
  private readonly have = new Map<Ground, WebGLTexture | 'coming' | 'lost'>();
  /** the last is the one that is open; those before it are on their way out */
  private layers: Layer[] = [];
  /** for how long none was needed, seconds */
  private unused = 0;

  constructor(gl: WebGL2RenderingContext, still: boolean) {
    this.gl = gl;
    this.still = still;
    this.prog = program(gl, VERTEX, FRAGMENT);
    this.square = unitSquare(gl);
  }

  private get(ground: Ground): WebGLTexture | null {
    const it = this.have.get(ground);
    if (it) return typeof it === 'string' ? null : it;
    this.have.set(ground, 'coming');
    pictureTexture(this.gl, `beds/ground-${ground}.webp`, { small: true, repeat: true }).then(
      (t) => this.have.set(ground, t),
      () => {
        this.have.set(ground, 'lost');
        setTimeout(() => this.have.get(ground) === 'lost' && this.have.delete(ground), AGAIN);
      },
    );
    return null;
  }

  /** `open`: the sleeper that has the page to itself. */
  step(dt: number, open: Sleeper | null): void {
    this.unused = open || this.layers.length ? 0 : this.unused + dt;
    if (this.unused > REST && this.have.size) this.forget();
    const top = this.layers.at(-1);
    if (open && top?.of !== open) this.layers.push({ of: open, texture: null, k: 0 });
    this.layers.forEach((l, i) => {
      const on = l.of === open && i === this.layers.length - 1;
      if (on) l.texture = this.get(groundOf(l.of));
      const covered = i < this.layers.length - 1 && open !== null && this.have.get(groundOf(open)) !== 'lost'; // the next one comes up over it
      if (this.still) l.k = Number(on && l.texture !== null);
      else if (on ? l.texture : !covered) l.k = clamp(l.k + ((on ? 1 : -1) * dt) / FADE);
    });
    const full = this.layers.map((l) => l.k).lastIndexOf(1);
    this.layers = this.layers.filter((l, i) => i >= full && (l.k > 0 || l.of === open));
  }

  /** It hides all that is behind it. */
  covers = (): boolean => this.layers.some((l) => l.k === 1);

  draw(v: View, alpha: number, stance: Stance | null = null): void {
    const { gl, prog } = this;
    if (alpha <= 0.002 || !this.layers.some((l) => l.k)) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    prog.use();
    for (const { of, texture, k } of this.layers) {
      if (!texture || !k) continue;
      const lay = stance && of === this.layers.at(-1)!.of ? this.under(v, of, stance) : { uLen: 0 };
      // seen from behind or beneath, it would hide its insect: only a trace of it is there then
      const before = stance ? 0.22 + 0.78 * ease(-0.75, -0.2, turned(stance.turn, stance.n)[2]) : 1;
      prog.set({
        ...lay, uCam: v.camera, uAt: [v.spot.x + of.x * S, of.y * S, v.spot.z], uLong: of.long * S, uFrom: [of.x * 1.7, of.y * 2.3], uVeil: VEIL[groundOf(of)] + 0.24 * (of.pencil ?? 0),
        uA: ease(0, 1, k) * alpha * before, uNight: v.night, uG: bind(gl, 0, texture),
      });
      this.square.draw();
    }
  }

  private under(v: View, of: Sleeper, s: Stance): Record<string, Value> {
    const long = (of.long * S) / unitsPerPixel(v, v.R); // pixels
    const p = project(v.camera as Mat4, v.spot.x + of.x * S, of.y * S, v.spot.z, v.w, v.h);
    const { from } = s;
    const up = norm(mix([0, 0, 1], s.n, s.awake));
    const home = back(s.turn);
    const [a, b, c] = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as V3[]).map((e) => turned(home, e)) as [V3, V3, V3];
    return {
      uLen: long / from.mm, uBend: s.round ? s.awake / TRUNK : 0, uStage: [s.x, v.h - s.y, s.mm, v.ratio], uOff: [(from.x - p.x) / long, (p.y - from.y) / long],
      uUp: up, uAlong: flat([0, 1, 0], up), uEye: turned(home, [0, 0, 330]), uBack: new Float32Array([...a, 0, ...b, 0, ...c, 0, 0, 0, 0, 1]),
    };
  }

  /** Give the pictures back. */
  forget(): void {
    for (const [ground, t] of this.have) {
      if (typeof t === 'string') continue; // one still on its way is kept, or it would be lost sight of
      this.gl.deleteTexture(t);
      this.have.delete(ground);
    }
    this.layers = [];
  }
}
