// The radar's evenings on the night map, at their true place: each runs on a loop of about twelve seconds, or stands where the line is
// held. What the radar measured is drawn as it was measured, one step per half degree and 250 m; only the time between two sweeps is
// filled in.
import { canReplay, type Evening, EVENINGS, fetchEvening, type Sweeps } from '../data/evenings.ts';
import { bind, program, type Program, unitSquare } from '../gl/gl.ts';
import { NOISE } from '../gl/noise.ts';
import { clamp } from '../rules/maths.ts';
import { KX, type Point, xOf, zOf } from '../rules/space.ts';
import type { View } from '../view.ts';

const LOOP = 12; // seconds
const REST = 1.5; // sweeps it waits at the end before it begins again
const KM = 1 / 111.32; // in degrees of latitude

const VERTEX = `layout(location=0) in vec2 at;uniform mat4 uCam;uniform vec4 uPlace;out vec2 vP;
void main(){vP=at*2.-1.;gl_Position=uCam*vec4(uPlace.x+vP.x*uPlace.z,0.,uPlace.y+vP.y*uPlace.w,1.);}`;
const FRAGMENT = `uniform sampler2D uA,uB;uniform float uMix,uO,uKm;uniform vec3 uBin;in vec2 vP;${NOISE}
void main(){vec2 p=vec2(vP.x,-vP.y)*uKm;float g=(length(p)-uBin.x)/uBin.y;if(g<0.||g>=uBin.z)discard;
 ivec2 t=ivec2(int(g),int(fract(atan(p.x,p.y)/6.28318)*720.));
 float v=mix(texelFetch(uA,t,0).r,texelFetch(uB,t,0).r,uMix);if(v<.02)discard;
 float o=smoothstep(.0,.55,v+(fbm(p*.9)-.5)*.18)*uO*(.55+.45*v);
 vec3 c=mix(vec3(.45,.56,.86),vec3(1.,.90,.62),smoothstep(.18,.62,v));c=mix(c,vec3(1.,.98,.90),smoothstep(.62,.95,v));colour=vec4(c*o,o);}`;

export class Night {
  readonly evening: Evening;
  readonly sweeps: Sweeps;
  /** where the hatch is */
  readonly spot: Point;
  /** where the radar is */
  readonly radar: Point;
  /** the sweep shown, with fractions */
  k: number;
  readonly pictures: [WebGLTexture, WebGLTexture];
  readonly shown = [-1, -1];
  constructor(gl: WebGL2RenderingContext, evening: Evening, sweeps: Sweeps) {
    this.evening = evening;
    this.sweeps = sweeps;
    this.k = sweeps.start;
    this.spot = { x: xOf(evening.at[0]), z: zOf(evening.at[1]) };
    this.radar = { x: xOf(sweeps.lng), z: zOf(sweeps.lat) };
    const picture = () => {
      const t = gl.createTexture();
      bind(gl, 0, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, sweeps.gates, sweeps.rays);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
      return t;
    };
    this.pictures = [picture(), picture()];
  }
  get last(): number {
    return this.sweeps.frames.length - 1;
  }
}

export class Nights {
  /** those that have arrived */
  readonly list: Night[] = [];
  private readonly gl: WebGL2RenderingContext;
  private readonly noise: WebGLTexture;
  private prog: Program | null = null;
  private square: { draw(): void } | null = null;
  private asking: Promise<void> | null = null;

  constructor(gl: WebGL2RenderingContext, noise: WebGLTexture) {
    this.gl = gl;
    this.noise = noise;
  }
  find = (id: string | null) => this.list.find((n) => n.evening.id === id) ?? null;

  /** Fetch them, the first time the map turns to night: about a megabyte, `first` before the others. One that fails is asked for again
   *  the next time. `came`: after each. */
  ask(first: string | null, came: () => void): Promise<void> {
    if (!canReplay()) return Promise.resolve();
    this.asking ??= (async () => {
      for (const e of [...EVENINGS].sort((a, b) => Number(b.id === first) - Number(a.id === first))) {
        if (this.find(e.id)) continue;
        try {
          this.list.push(new Night(this.gl, e, await fetchEvening(e.id)));
          came();
        } catch {
          // no signal: the night map is only darker
        }
      }
      this.asking = null;
    })();
    return this.asking;
  }
  get complete(): boolean {
    return this.list.length === EVENINGS.length;
  }

  /** `open`: the one on the label; it runs only when `playing`. */
  step(dt: number, open: Night | null, playing: boolean, still: boolean): void {
    for (const n of this.list) {
      if (n === open ? !playing : still) continue;
      n.k += (dt * (n.last - n.sweeps.start)) / LOOP;
      if (n.k > n.last + REST) n.k = n.sweeps.start;
    }
  }

  draw(v: View, open: Night | null): void {
    const dark = v.night * (1 - v.dive);
    if (dark < 0.02 || !this.list.length) return;
    const { gl } = this;
    this.prog ??= program(gl, VERTEX, FRAGMENT);
    this.square ??= unitSquare(gl);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.prog.use();
    for (const n of this.list) {
      const { sweeps } = n;
      const k = clamp(n.k, 0, n.last);
      const i = Math.min(n.last - 1, Math.floor(k));
      if (n.shown[1] === i) {
        n.pictures.reverse(); // the later sweep has become the earlier one
        n.shown.reverse();
      }
      this.show(n, 0, i);
      this.show(n, 1, i + 1);
      const reach = sweeps.first + sweeps.gates * sweeps.step;
      const tall = reach * KM;
      this.prog.set({
        uCam: v.camera, uPlace: [n.radar.x, n.radar.z, (tall * KX) / Math.cos((sweeps.lat * Math.PI) / 180), tall],
        uMix: k - i, uO: dark * (open && open !== n ? 0.25 : 1), uKm: reach, uBin: [sweeps.first, sweeps.step, sweeps.gates],
        uNoise: bind(gl, 0, this.noise), uA: bind(gl, 1, n.pictures[0]), uB: bind(gl, 2, n.pictures[1]),
      });
      this.square.draw();
    }
  }
  private show(n: Night, which: 0 | 1, k: number): void {
    if (n.shown[which] === k) return;
    n.shown[which] = k;
    const { frames, gates, rays } = n.sweeps;
    const out = new Uint8Array(gates * rays);
    frames[k]!.forEach((b, i) => {
      out[2 * i] = (b >> 4) * 17;
      out[2 * i + 1] = (b & 15) * 17;
    });
    const { gl } = this;
    bind(gl, 1 + which, n.pictures[which]);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gates, rays, gl.RED, gl.UNSIGNED_BYTE, out);
  }
}
