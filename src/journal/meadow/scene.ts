// The meadow at one spot: who is out, where they stand, and drawing them.
import { GROWS, type PlantKind } from '../art/plants.ts';
import type { Shelf } from '../art/shelf.ts';
import type { Species } from '../art/species.ts';
import { countLately, type Meadow } from '../data/journal.ts';
import { bind, drawingTexture, placeMatrix, program, type Program, project, unitSquare } from '../gl/gl.ts';
import { NOISE } from '../gl/noise.ts';
import { type Grid, makeGrid } from '../rules/grid.ts';
import { clamp, follow, lerp } from '../rules/maths.ts';
import { flies, lineup } from '../rules/meadow.ts';
import type { Point } from '../rules/space.ts';
import { S, type Screen, unitsPerPixel } from '../rules/zoom.ts';
import type { State } from '../state.ts';
import type { View } from '../view.ts';
import { Insect } from './insect.ts';
import { type Plant, plantDrawing, plantOut } from './plants.ts';

const VERTEX = `layout(location=0) in vec2 at;uniform mat4 uCam,uModel;uniform vec4 uBox;uniform float uSway,uT,uRise;out vec2 vU;
void main(){vU=at;vec3 p=vec3(uBox.xy+at*uBox.zw,0.);p.y*=uRise;p.x+=uSway*sin(uT*.9+uModel[3].x*90.)*p.y*p.y;gl_Position=uCam*uModel*vec4(p,1.);}`;
// Ink spreads over the pencil in blots, with a darker wet edge. The drawings are premultiplied.
const INSECT = `uniform sampler2D uPencil,uInkT;uniform float uInk,uSeed,uNight,uA;in vec2 vU;${NOISE}
void main(){vec4 k=texture(uInkT,vU),p=texture(uPencil,vU);if(k.a+p.a<.004)discard;
 p.rgb=mix(p.rgb,vec3(.86,.89,.97)*p.a,uNight);
 k.rgb=mix(k.rgb,k.rgb*vec3(.80,.84,.98)+vec3(.05,.06,.09)*k.a,uNight);
 float n=fbm(vU*5.+uSeed),m=smoothstep(n-.09,n+.09,uInk*1.25-.12);
 vec4 c=mix(p,k,m);c.rgb*=1.-m*(1.-m);colour=c*uA;}`;
const PLANT = `uniform sampler2D uInkT;uniform float uNight,uA;in vec2 vU;
void main(){vec4 k=texture(uInkT,vU);if(k.a<.004)discard;k.rgb=mix(k.rgb,k.rgb*vec3(.80,.84,.98)+vec3(.05,.06,.09)*k.a,uNight);colour=k*uA;}`;

export interface Open {
  spot: Point;
  data: Meadow;
  /** never recorded on this page, with the chance someone will */
  firsts: ReadonlyMap<number, number>;
}

export class Scene {
  open: Open | null = null;
  grid: Grid | null = null;
  insects: Insect[] = [];
  /** everyone out here today, and how many screenfuls that takes */
  here: number[] = [];
  leaves = 1;
  private rows: { fliers: Insect[]; crawlers: Insect[] } = { fliers: [], crawlers: [] };
  private plants: Plant[] = [];
  private grown = '';
  /** 0-1: how far the others have faded back for the insect in the portrait */
  private apart = 0;
  private drewPlant = false;
  private warmed = false;
  private readonly plantArt = new Map<string, WebGLTexture>();
  private readonly gl: WebGL2RenderingContext;
  private readonly insect: Program;
  private readonly plant: Program;
  private readonly square: { draw(): void };
  private readonly noise: WebGLTexture;
  private readonly cast: readonly Species[];
  private readonly shelf: Shelf;
  private readonly lately: number;
  private readonly still: boolean;

  constructor(gl: WebGL2RenderingContext, noise: WebGLTexture, cast: readonly Species[], shelf: Shelf, lately: number, still: boolean) {
    this.gl = gl;
    this.noise = noise;
    this.cast = cast;
    this.shelf = shelf;
    this.lately = lately;
    this.still = still;
    this.insect = program(gl, VERTEX, INSECT);
    this.plant = program(gl, VERTEX, PLANT);
    this.square = unitSquare(gl);
  }

  enter(spot: Point, data: Meadow, screen: Screen, top: number): void {
    this.leave();
    const firsts = new Map([...data.likely, ...data.rare].filter((o) => o.s >= 0).map((o) => [o.s, o.chance]));
    this.open = { spot, data, firsts };
    this.resize(screen, top);
  }
  leave(): void {
    this.open = null;
    this.insects = [];
    this.here = [];
    this.leaves = 1;
    this.rows = { fliers: [], crawlers: [] };
    this.plants = [];
    this.grown = '';
  }
  resize(screen: Screen, top: number): void {
    this.grid = makeGrid(screen, top);
    this.insects = [];
    this.rows = { fliers: [], crawlers: [] };
    this.grown = '';
  }

  photosLately(s: number, day: number): number {
    return this.open ? countLately(this.open.data.seen[s]!, day, this.lately) : 0;
  }
  /** Seen nearby lately. A first for the page stays in pencil even if the next town has one. */
  inked(s: number, day: number): boolean {
    return !this.open?.firsts.has(s) && this.photosLately(s, day) > 0;
  }

  /** Bring the meadow in line with the page: the right insects for the day, hour and screenful. `way`: walking right (1) or left (-1).
   *  Returns the leaf really shown. */
  gather(state: State, busy: number, screen: Screen, way = 0): number {
    const { open, grid } = this;
    if (!open || !grid) return 0;
    const { data, firsts } = open;
    const { fliers, crawlers } = lineup({
      cast: this.cast,
      outlook: this.cast.map((_, s) => ({ s, now: data.share(s, state.day), peak: data.peak[s]! })),
      night: state.night,
      busy,
      firsts,
      room: grid.room,
    });
    this.here = [...fliers, ...crawlers];
    this.leaves = Math.max(1, Math.ceil(fliers.length / grid.room.fliers), Math.ceil(crawlers.length / grid.room.crawlers));
    const leaf = Math.min(state.leaf, this.leaves - 1);
    const first = !this.insects.length;

    for (const [key, line, per] of [['fliers', fliers, grid.room.fliers], ['crawlers', crawlers, grid.room.crawlers]] as const) {
      const flying = key === 'fliers';
      const want = line.slice(leaf * per, (leaf + 1) * per);
      // the insect in the portrait stays, whatever the day
      const held = state.insect;
      if (held !== null && flies(this.cast[held]!) === flying && !want.includes(held)) {
        if (want.length >= per) want.pop();
        want.push(held);
      }
      const add = want.filter((s) => !this.rows[key].some((b) => b.s === s));
      const row: Insect[] = [];
      const enter = (s: number) => {
        const b = new Insect(s, this.cast[s]!, flying, grid.size, screen.h > screen.w);
        b.side = way;
        if (first) {
          b.life = -0.02 * this.insects.length; // one after another
          b.ink = Number(this.inked(s, state.day));
        }
        this.insects.push(b);
        row.push(b);
      };
      for (const b of this.rows[key]) {
        if (want.includes(b.s)) row.push(b);
        else {
          b.leaving = true;
          b.side = -way;
          if (add.length) enter(add.shift()!); // a newcomer takes the place of one that left
        }
      }
      while (add.length) enter(add.shift()!);
      this.rows[key] = row;
      grid.places(flying, row.length).forEach((slot, k) => {
        row[k]!.slot = slot;
      });
    }

    const key = `${GROWS(state.day).join()} ${leaf}`;
    if (key !== this.grown) {
      this.grown = key;
      this.plants = plantOut(state.day, open.spot, leaf, grid, screen);
    }
    return leaf;
  }

  find = (s: number | null) => (s === null ? undefined : this.insects.find((b) => b.s === s && !b.leaving));

  step(dt: number, day: number, held: number | null): void {
    const alone = Number(held !== null);
    this.apart = this.still || Math.abs(alone - this.apart) < 0.01 ? alone : lerp(this.apart, alone, follow(6, dt));
    for (const b of this.insects) b.step(dt, this.inked(b.s, day), b.life > 0 || this.shelf.get(b.s) !== null, this.still);
    this.insects = this.insects.filter((b) => !(b.leaving && b.life <= 0));
  }
  /** Is this species' drawing still wanted? */
  needs = (s: number) => this.insects.some((b) => b.s === s);

  /** The insect at a point on the screen: its whole place in the grid counts, name included, so a fingertip needs no aim. */
  under(x: number, y: number, v: View): Insect | null {
    const { grid } = this;
    if (!grid) return null;
    const metre = S / unitsPerPixel(v, v.R); // pixels
    let best: Insect | null = null;
    let nearest = Infinity;
    for (const b of this.insects) {
      if (b.leaving) continue;
      const p = this.onScreen(b.now.x, b.now.y, b.now.z, v);
      const [dx, dy] = [x - p.x, y - p.y];
      const d = Math.hypot(dx, dy);
      const inPlace = Math.abs(dx) < (grid.wide / 2) * metre && dy > -0.2 * metre && dy < grid.name * metre;
      if ((inPlace || d < 40) && d < nearest) {
        nearest = d;
        best = b;
      }
    }
    return best;
  }
  onScreen(x: number, y: number, z: number, v: View) {
    const { spot } = this.open!;
    return project(v.camera, spot.x + x * S, y * S, spot.z + z * S, v.w, v.h);
  }

  /** The plant's drawing; null until its turn, since each takes a while and one a frame is enough. */
  private plantTexture(kind: PlantKind, variant: number): WebGLTexture | null {
    const key = `${kind}${variant}`;
    const have = this.plantArt.get(key);
    if (have || this.drewPlant) return have ?? null;
    this.drewPlant = true;
    const t = drawingTexture(this.gl, plantDrawing(kind, variant).canvas);
    this.plantArt.set(key, t);
    return t;
  }
  /** Get one thing ready before anyone goes down: the shaders, then the season's plants. False when there is nothing left to do. */
  warm(day: number): boolean {
    if (!this.warmed) {
      this.plant.use();
      this.insect.use();
      this.warmed = true;
      return true;
    }
    this.drewPlant = false;
    for (const kind of new Set(GROWS(day))) for (const variant of [0, 1, 2]) if (!this.plantArt.has(`${kind}${variant}`)) return this.plantTexture(kind, variant) !== null;
    return false;
  }

  /** `held`: the insect in the portrait; the rest fade away. */
  draw(v: View, held: number | null): void {
    const { gl, open } = this;
    if (!open || v.rise <= 0) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    this.drewPlant = false;
    this.plant.use();
    this.plant.set({ uCam: v.camera, uNight: v.night, uT: v.time, uSway: this.still ? 0 : 0.02, uBox: [-0.42, -0.02, 0.84, 1.06], uInkT: 0 });
    for (const p of this.plants) {
      const rise = clamp(v.rise * 1.5 - (p.n % 7) * 0.07);
      if (rise <= 0) continue;
      const t = this.plantTexture(p.kind, p.variant);
      if (!t) continue;
      bind(gl, 0, t);
      this.plant.set({ uModel: placeMatrix(open.spot.x + p.x * S, 0, open.spot.z + p.z * S, 0, 0, 0, p.height * S), uRise: rise, uA: p.alpha * (1 - 0.75 * this.apart) });
      this.square.draw();
    }

    this.insect.use();
    this.insect.set({ uCam: v.camera, uNight: v.night, uSway: 0, uT: v.time, uRise: 1, uNoise: bind(gl, 0, this.noise), uInkT: 1, uPencil: 2 });
    for (const b of [...this.insects].sort((a, c) => a.s - c.s)) {
      const art = this.shelf.get(b.s);
      const alpha = b.opacity(v.time, v.night > 0.5) * v.rise * (b.s === held ? 1 : 1 - this.apart);
      if (!art || alpha <= 0) continue;
      this.insect.set({ uInk: b.ink, uSeed: b.noise, uA: alpha });
      for (const q of b.quads(art, v.time, b.s === held, this.still, open.spot)) {
        bind(gl, 1, q.part.ink);
        bind(gl, 2, q.part.pencil);
        const { x, y, w, h } = q.part.box;
        this.insect.set({ uModel: q.matrix, uBox: [x, y, w, h] });
        this.square.draw();
      }
    }
  }
}
