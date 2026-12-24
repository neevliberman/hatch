// The meadow at one spot: who is out, where they stand, and drawing them.
import type { Shelf } from '../art/shelf.ts';
import type { Species } from '../art/species.ts';
import { WINTER } from '../art/winter.ts';
import { type CameTrue, countLately, type Meadow } from '../data/journal.ts';
import { project } from '../gl/gl.ts';
import { type Grid, makeGrid } from '../rules/grid.ts';
import { follow, lerp } from '../rules/maths.ts';
import { flies, lineup } from '../rules/meadow.ts';
import { COLD } from '../rules/season.ts';
import type { Point } from '../rules/space.ts';
import { asleep } from '../rules/winter.ts';
import { S, type Screen, unitsPerPixel } from '../rules/zoom.ts';
import type { State } from '../state.ts';
import type { View } from '../view.ts';
import { Insect } from './insect.ts';
import { LifeStory } from './life.ts';
import type { Outdoors } from './outdoors.ts';
import type { Painter } from './painter.ts';
import type { Garden } from './plants.ts';

export interface Open {
  spot: Point;
  data: Meadow;
  /** never recorded on this page when the predictions were made, with the chance someone will */
  firsts: ReadonlyMap<number, number>;
  /** those that have been, since */
  found: ReadonlyMap<number, CameTrue>;
}
/** A guess that came true stands in front for this many days around the photo. */
const NEWS = 12;

export class Scene {
  open: Open | null = null;
  grid: Grid | null = null;
  insects: Insect[] = [];
  /** everyone out here today (or asleep here, in winter), and how many screenfuls that takes */
  here: number[] = [];
  leaves = 1;
  /** does this one stay a drawing in its portrait? Then it needs a fine one. */
  flat: (b: Insect) => boolean = () => true;
  /** seconds before anyone arrives: an empty meadow first */
  hush = 0;
  /** the year of the insect in the portrait */
  readonly life: LifeStory;
  /** did the visitor see it here themselves? */
  private readonly yours: (s: number, spot: Point) => boolean;
  private rows: { fliers: Insect[]; crawlers: Insect[] } = { fliers: [], crawlers: [] };
  /** is the meadow on screen the winter one? */
  private cold: boolean | null = null;
  /** 0-1: how far the others have faded back for the insect in the portrait */
  private apart = 0;
  private warmed = false;
  private readonly cast: readonly Species[];
  private readonly painter: Painter;
  private readonly garden: Garden;
  private readonly outdoors: Outdoors;
  private readonly shelf: Shelf;
  private readonly lately: number;
  private readonly still: boolean;

  constructor(
    cast: readonly Species[], draws: { painter: Painter; garden: Garden; outdoors: Outdoors }, lately: number, still: boolean,
    yours: (s: number, spot: Point) => boolean,
  ) {
    this.cast = cast;
    this.painter = draws.painter;
    this.garden = draws.garden;
    this.outdoors = draws.outdoors;
    this.shelf = draws.painter.shelf;
    this.lately = lately;
    this.still = still;
    this.yours = yours;
    this.life = new LifeStory(this.shelf, still);
  }

  enter(spot: Point, data: Meadow, screen: Screen, top: number, gap: number): void {
    this.leave();
    const found = new Map(data.found.map((f) => [f.s, f]));
    const guesses = [...data.likely, ...data.rare, ...data.found].filter((o) => o.s >= 0);
    this.open = { spot, data, firsts: new Map(guesses.map((o) => [o.s, o.chance])), found };
    this.resize(screen, top, gap);
  }
  leave(): void {
    this.open = null;
    this.here = [];
    this.leaves = 1;
    this.empty();
  }
  resize(screen: Screen, top: number, gap: number): void {
    this.grid = makeGrid(screen, top, gap);
    this.empty();
  }
  private empty(): void {
    this.insects = [];
    this.rows = { fliers: [], crawlers: [] };
    this.cold = null;
    this.garden.clear();
  }

  photosLately(s: number, day: number): number {
    return this.open ? countLately(this.open.data.seen[s]!, day, this.lately) : 0;
  }
  /** Never recorded on this page, as of the day shown. */
  unseen(s: number, day: number): boolean {
    if (!this.open?.firsts.has(s)) return false;
    return !this.open.found.get(s)?.by(day);
  }
  isYours = (s: number) => this.open !== null && this.yours(s, this.open.spot);
  /** Seen nearby lately; in winter, at any time this year. A first for the page stays in pencil even if the next town has one. */
  inked(s: number, day: number): boolean {
    const { open } = this;
    if (!open) return false;
    if (this.isYours(s)) return true;
    if (open.firsts.has(s)) return !this.unseen(s, day);
    if (day >= COLD) return open.data.seen[s]!.length > 0 && WINTER[this.cast[s]!.name]?.as !== 'away';
    return this.photosLately(s, day) > 0;
  }

  /** Insects worth looking for here on this day: an easy one, a harder one, and one nobody has ever recorded here. */
  picks(day: number): { why: string; s: number }[] {
    const { open, here } = this;
    if (!open) return [];
    const now = (s: number) => open.data.share(s, day);
    const best = (list: number[], worth: (s: number) => number) => list.filter((s) => !this.isYours(s)).reduce((a, s) => (a < 0 || worth(s) > worth(a) ? s : a), -1);
    return [
      { why: 'Easy to find', s: best(here.filter((s) => this.inked(s, day)), now) },
      { why: 'Harder', s: best(here.filter((s) => !this.inked(s, day) && !this.unseen(s, day)), now) },
      { why: 'A first here', s: best(here.filter((s) => this.unseen(s, day)), (s) => (open.firsts.get(s)! * now(s)) / open.data.peak[s]!) },
    ].filter((o) => o.s >= 0);
  }

  /** Everyone here on the day, in the order they line up. */
  private lineup(state: State, busy: number): { fliers: number[]; crawlers: number[] } {
    const { data, firsts, found } = this.open!;
    const { room } = this.grid!;
    let line: { fliers: number[]; crawlers: number[] };
    if (state.day >= COLD) {
      const { high, low } = asleep(this.cast, data.peak, (s) => data.seen[s]!.length > 0, room);
      line = { fliers: high, crawlers: low };
    } else {
      const outlook = this.cast.map((_, s) => ({ s, now: data.share(s, state.day), peak: data.peak[s]! }));
      line = lineup({ cast: this.cast, outlook, night: state.night, busy, firsts, room });
    }
    for (const [s, f] of found) {
      if (state.day < COLD ? Math.abs(state.day - f.day) >= NEWS : WINTER[this.cast[s]!.name]?.as === 'away') continue;
      const row = line.fliers.includes(s) || (!line.crawlers.includes(s) && flies(this.cast[s]!)) ? line.fliers : line.crawlers;
      if (row.includes(s)) row.splice(row.indexOf(s), 1);
      row.unshift(s);
    }
    return line;
  }

  /** Bring the meadow in line with the page: the right insects for the day, hour and screenful. `way`: walking right (1) or left (-1).
   *  Returns the leaf really shown. */
  gather(state: State, busy: number, screen: Screen, way = 0): number {
    const { open, grid } = this;
    if (!open || !grid) return 0;
    const { fliers, crawlers } = this.lineup(state, busy);
    this.here = [...fliers, ...crawlers];
    this.leaves = Math.max(1, Math.ceil(fliers.length / grid.room.fliers), Math.ceil(crawlers.length / grid.room.crawlers));
    const leaf = Math.min(state.leaf, this.leaves - 1);
    const first = !this.insects.length;
    const cold = state.day >= COLD;
    const held = this.find(state.insect);
    const turned = this.cold !== null && this.cold !== cold;
    if (turned) {
      // everyone goes to bed, or gets up; the insect in the portrait goes on through it, in the same place
      for (const b of this.insects) b.leaving = true;
      if (held) this.insects.splice(this.insects.indexOf(held), 1);
      this.rows = { fliers: [], crawlers: [] };
    }
    this.cold = cold;
    const bed = (s: number) => (cold || (open.found.has(s) && state.day > 320)) && WINTER[this.cast[s]!.name]?.as !== 'away';
    // its row in winter is where it sleeps, which says nothing about whether it flies
    const heldFlies = held && !(turned && !cold) ? held.flying : state.insect !== null && flies(this.cast[state.insect]!);

    for (const [key, line, per] of [['fliers', fliers, grid.room.fliers], ['crawlers', crawlers, grid.room.crawlers]] as const) {
      const flying = key === 'fliers';
      const want = line.slice(leaf * per, (leaf + 1) * per);
      // the insect in the portrait stays, whatever the day, and in its own row
      const s = state.insect;
      if (s !== null && heldFlies !== flying && want.includes(s)) want.splice(want.indexOf(s), 1);
      if (s !== null && heldFlies === flying && !want.includes(s)) {
        if (want.length >= per) want.pop();
        want.push(s);
      }
      const add = want.filter((n) => !this.rows[key].some((b) => b.s === n));
      const row: Insect[] = [];
      const enter = (n: number) => {
        const b = new Insect(n, this.cast[n]!, flying, bed(n), grid.size, screen.h > screen.w, grid.wide * 0.47);
        b.side = way;
        if (first) {
          b.life = -0.02 * this.insects.length; // one after another
          b.ink = Number(this.inked(n, state.day));
        }
        if (held && n === held.s) {
          b.at = held.at && [...held.at];
          b.life = 1;
          b.ink = held.ink;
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
    this.garden.tend(state.day, open.spot, leaf, grid, screen);
    return leaf;
  }

  /** Everyone leaves. */
  dismiss(): void {
    for (const b of this.insects) b.leaving = true;
    this.rows = { fliers: [], crawlers: [] };
  }
  /** The plants alone, for a year that runs too fast for the insects to keep changing. */
  tend(state: State, screen: Screen): void {
    if (this.open && this.grid) this.garden.tend(state.day, this.open.spot, state.leaf, this.grid, screen);
  }

  find = (s: number | null) => (s === null ? undefined : this.insects.find((b) => b.s === s && !b.leaving));

  step(dt: number, day: number, held: number | null): void {
    this.hush -= dt;
    const alone = Number(held !== null);
    this.apart = this.still || Math.abs(alone - this.apart) < 0.01 ? alone : lerp(this.apart, alone, follow(6, dt));
    // the one in the portrait is drawn before the others are even asked for
    const first = this.find(held);
    const rest = !first || first.life > 0 || this.shelf.get(first.s, first.look) !== null;
    if (this.hush <= 0) for (const b of this.insects) b.step(dt, this.inked(b.s, day), b.life > 0 || (rest && this.shelf.get(b.s, b.look) !== null), this.still);
    this.insects = this.insects.filter((b) => !(b.leaving && b.life <= 0));
    this.life.step(dt, this.find(held) ?? null, day);
    this.garden.step(dt);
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
      if (b.leaving || b.life <= 0) continue;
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

  /** Get one thing ready before anyone goes down: the shaders, the trees, then the day's plants. False when there is nothing left to do. */
  warm(day: number): boolean {
    if (!this.warmed) {
      this.painter.warm();
      this.warmed = true;
      return true;
    }
    return this.outdoors.warm() || this.garden.warm(day);
  }

  /** `held`: the insect in the portrait; the rest fade away. */
  draw(v: View, held: number | null): void {
    const { open, painter } = this;
    if (!open || v.rise <= 0) return;
    this.outdoors.drawTrees(v);
    this.garden.draw(v, open.spot, this.apart);
    this.outdoors.drawAir(v);
    painter.begin(v.camera, v.night);
    for (const b of [...this.insects].sort((a, c) => a.s - c.s)) {
      const mine = b.s === held;
      if (!mine && b.life <= 0) continue; // `step` asks for its drawing
      const art = this.shelf.get(b.s, b.look, mine && this.flat(b));
      const alpha = b.opacity(v.time, v.night > 0.5) * v.rise * (mine ? this.life.itself : 1 - this.apart);
      if (!art || alpha <= 0) continue;
      const quads = b.quads(art, v.time, mine, this.still, open.spot); // this moves it, too
      if (!b.covered) painter.draw(quads, b.ink, b.noise, alpha);
    }
    this.life.draw(painter, open.spot, v.rise);
  }
}
