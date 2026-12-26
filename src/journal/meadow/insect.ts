// One insect in the meadow: where it is, how it moves, how far it has turned from pencil to ink.
import type { Art, Look, Part } from '../art/shelf.ts';
import { reachOf } from '../art/pictures.ts';
import type { Species } from '../art/species.ts';
import { type Mat4, multiply, placeMatrix } from '../gl/gl.ts';
import { clamp, ease, follow, lerp } from '../rules/maths.ts';
import type { Point } from '../rules/space.ts';
import type { Seat, Slot } from '../rules/stage.ts';
import { S } from '../rules/zoom.ts';
import type { Bed } from './beds.ts';

export interface Quad {
  part: Part;
  matrix: Mat4;
}

const BIGGEST = 130; // mm, the giant swallowtail
const BED = 0.28; // metres across: a winter picture, with its twig or its patch of soil

export class Insect {
  readonly s: number;
  readonly sp: Species;
  readonly flying: boolean;
  /** metres across, as drawn: small ones are drawn larger than life */
  readonly length: number;
  /** how much of that a portrait frames */
  readonly frame: number;
  /** how far it reaches down and up from its middle, metres */
  readonly low: number;
  readonly high: number;
  /** asleep in its winter bed */
  readonly winter: boolean;
  /** its place in the winter scene; without one it has a picture of its own */
  readonly bed: Bed | null;
  /** its seat in the meadow */
  seat: Seat | null = null;
  /** which way it points there: as its flower leans, or up or down along a trunk or a stalk */
  head: 'lean' | 'up' | 'down' = 'lean';
  /** the middle of its place, and where it is on its way there */
  slot: Slot = [0, 0];
  at: [number, number] | null = null;
  /** 0 pencil, 1 ink */
  ink = 0;
  /** 0 not here yet, 1 here */
  life = 0;
  leaving = false;
  /** its 3D body lies over it (creature/creature.ts), so it is not drawn */
  covered = false;
  /** in winter: it is somewhere else, and only drawn from memory */
  absent = false;
  /** it spreads its wings flat, the pose in which it and its body in three dimensions are the same picture */
  lying = false;
  private flat = 0;
  /** which side it comes and goes by when walking along the meadow; 0: the nearer one */
  side = 0;
  /** where it is drawn this frame, metres from the spot */
  readonly now = { x: 0, y: 0, z: 0 };
  /** how far that is from where it will settle */
  private readonly off = { x: 0, y: 0 };
  private readonly seed: number;

  /** `size`: the screen's; `most`: as wide as its place allows. */
  constructor(s: number, sp: Species, flying: boolean, winter: boolean, size: number, tall: boolean, most = Infinity, bed: Bed | null = null) {
    this.s = s;
    this.sp = sp;
    this.flying = flying;
    this.seed = ((s * 0.618) % 1) * 40;
    this.winter = winter;
    this.bed = bed;
    if (bed) {
      this.slot = [bed.x, bed.y];
      [this.now.x, this.now.y] = [bed.x, bed.y - bed.hang]; // known before it is first drawn: whoever is off the screen is not drawn at all
    }
    const kind = sp.k === 'fly' ? (tall ? 0.2 : 0.235) : sp.k === 'mantis' ? 0.176 : 0.215;
    const length = kind * (Math.min(sp.mm, 98) / BIGGEST) ** 0.27 * size;
    const long = sp.k === 'hopper' || sp.k === 'mantis' || sp.k === 'cicada';
    // an engraved body carries detail worth the room
    this.length = bed ? bed.scale : winter ? BED * size : sp.k === 'fly' ? Math.min(length, most) : Math.min(length * (long ? 1.1 : 1.32), most * 1.19);
    const reach = reachOf(sp.i);
    [this.low, this.high] = [reach.low * this.length, reach.high * this.length];
    this.frame = bed ? bed.long * 0.6 : winter ? 0.19 : this.length;
  }

  /** Where its portrait looks: where it settles, also while it is still flying in or waiting for its drawing. */
  get aim(): { x: number; y: number; z: number } {
    return { x: this.now.x - this.off.x, y: this.now.y - this.off.y, z: this.now.z };
  }
  /** Its turn there, radians. */
  private get stance(): number {
    const lean = this.seat!.lean;
    return this.head === 'lean' ? lean : (this.head === 'down' ? Math.PI : 0) + lean * 0.25;
  }
  get noise(): number {
    return this.seed;
  }
  get look(): Look {
    return this.winter ? 'winter' : 'itself';
  }

  /** `ready`: its drawing is. `still`: the person asked for less motion. */
  step(dt: number, inked: boolean, ready: boolean, still: boolean): void {
    this.at ??= [...this.slot];
    const near = still ? 1 : follow(4, dt);
    this.at[0] += (this.slot[0] - this.at[0]) * near;
    this.at[1] += (this.slot[1] - this.at[1]) * near;
    if (!ready) [this.now.x, this.now.y] = [this.at[0], this.at[1] - (this.bed?.hang ?? 0)];
    const arrive = ready ? dt * 1.1 : 0;
    this.life = still && ready && !this.leaving ? 1 : clamp(this.life + (this.leaving ? -dt * 1.6 : arrive), -1);
    this.flat += (Number(this.lying) - this.flat) * (still ? 1 : follow(this.lying ? 18 : 5, dt));
    this.ink += (Number(inked) - this.ink) * (still ? 1 : follow(2.2, dt));
  }

  /** Its pieces, back to front. `held`: it is the one in the portrait, and keeps still for it; `upright`, 0-1: how far it has turned to face up. */
  quads(art: Art, time: number, held: boolean, still: boolean, spot: Point, upright = Number(held)): Quad[] {
    const { seed: q, sp, now, bed } = this;
    if (bed) {
      const [x, y] = this.at ?? this.slot;
      [now.x, now.y, now.z] = [x, y - bed.hang, 0];
      this.off.x = this.off.y = 0;
      return [{ part: art.body, matrix: placeMatrix(spot.x + now.x * S, now.y * S, spot.z, 0, 0, 0, S * bed.scale) }];
    }
    const t = still ? 0 : time;
    const on = still ? 0 : 1;
    const sits = this.seat !== null && this.seat.on !== 'air'; // on a flower
    const air = this.flying && !this.winter && !sits ? 1 : 0;
    const calm = held ? 0.12 : 1;
    const come = ease(0, 1, this.life);
    const away = this.leaving ? (1 - clamp(this.life)) ** 2 : (1 - come) ** 2;
    const [x, y] = this.at ?? this.slot;
    const side = this.side || (x > 0 ? 1 : -1);
    this.off.x = away * side * (this.side ? 0.8 : this.flying ? 0.9 : 0);
    this.off.y = this.side || !this.flying ? 0 : away * 0.6;
    now.x = x + (Math.sin(t * 0.53 + q) * 0.014 + Math.sin(t * 1.31 + q * 2) * 0.006) * air * calm * on + this.off.x;
    now.y = y + (Math.sin(t * 0.71 + q * 3) * 0.014 + Math.sin(t * 1.9 + q) * 0.006) * air * calm * on + this.off.y;
    now.z = 0;

    const face = ((q % 1) - 0.5) * 1.1; // which way it points: each its own
    let bob = 0;
    let tip = 0;
    let roll = 0;
    let open = 0; // the wings' angle
    if (this.winter) roll = on * 0.012 * Math.sin(t * 0.6 + q);
    else if (sp.k === 'fly' && art.wing) {
      const cycle = (t * (sp.mm > 60 ? 3.1 : 5.2) + q) * 2.2;
      const glide = ease(0.25, 0.75, 0.5 + 0.5 * Math.sin(t * 0.37 + q * 5));
      const beat = on * (held ? 0.35 : lerp(1, 0.22, glide));
      open = 0.24 + beat * (0.42 + 0.5 * Math.sin(cycle));
      tip = held ? -0.18 : -0.42 - 0.1 * on * Math.sin(cycle);
      roll = held ? 0 : face + Math.sin(t * 0.5 + q) * 0.16;
      bob = (held ? 0.003 : 0.012) * Math.sin(cycle + 2.6) * beat;
    } else if (art.wing) {
      const buzz = sp.k === 'dragon' || sp.k === 'damsel' ? 0.07 : 0.22;
      if (sp.k !== 'cicada') open = 0.1 + on * buzz * Math.sin(t * 31 + q);
      tip = -0.25;
      roll = held ? 0 : face * (this.flying ? 1 : 0.5) + Math.sin(t * 0.7 + q) * 0.08 * air;
    } else if (!held) {
      roll = sp.k === 'mantis' ? face * 0.2 : face * 0.7 + Math.sin(t * 0.4 + q) * 0.02;
    }

    if (sits && !this.winter && (!held || upright < 1)) {
      // settled: it leans a little, and hardly stirs
      roll = (this.stance + on * 0.02 * Math.sin(t * 0.5 + q)) * (1 - upright);
      bob = 0;
      if (sp.k === 'fly') open = 0.3 + on * 0.16 * Math.sin(t * 0.9 + q);
    }

    const pose = 1 - this.flat;
    [open, tip, roll, bob] = [open * pose, tip * pose, roll * pose, bob * pose];
    const scale = S * this.length * (this.winter ? lerp(0.6, 1, come) : this.flying ? 1 : lerp(0.3, 1, come));
    const body = placeMatrix(spot.x + now.x * S, (now.y + bob) * S, spot.z + now.z * S, 0, tip, roll, scale);
    const quads: Quad[] = [];
    if (art.wing)
      for (const [sx, turn] of [[1, -open], [-1, open]] as const) quads.push({ part: art.wing, matrix: multiply(body, placeMatrix(0, 0, 0, turn, 0, 0, 1, sx)) });
    quads.push({ part: art.body, matrix: body });
    return sp.k === 'cicada' ? quads.reverse() : quads; // its clear wings lie over the body
  }

  /** 0-1 */
  get opacity(): number {
    return ease(0, 1, this.life);
  }
  /** 0-1: a firefly's lamp. It flashes for half a second or so, every five or six; for a visitor who asked for less motion it stays lit. */
  lamp(time: number, still: boolean): number {
    if (!('glow' in this.sp && this.sp.glow) || this.winter) return 0;
    if (still) return 0.7;
    const t = (time + this.seed) % 5.6;
    return t < 0.9 ? Math.sin((t / 0.9) * Math.PI) ** 0.7 : 0.06;
  }
}
