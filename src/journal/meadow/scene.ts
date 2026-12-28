// The meadow at one spot: who is out, where they stand, and drawing them.
import { reachOf } from '../art/pictures.ts';
import hours from '../art/hours.json' with { type: 'json' };
import type { Art, Shelf } from '../art/shelf.ts';
import type { Species } from '../art/species.ts';
import { WINTER } from '../art/winter.ts';
import type { Air } from '../data/weather.ts';
import { type CameTrue, countLately, type Meadow } from '../data/journal.ts';
import { type Mat4, project } from '../gl/gl.ts';
import { clamp, ease, follow, lerp } from '../rules/maths.ts';
import { isTrunk, type PlantKind } from '../art/flora.ts';
import { GRASSES, headDown, homeOf, isAloft, treeOf } from '../rules/home.ts';
import { type Doing, doing, lean } from '../rules/doing.ts';
import { awake, darkness, DROWSY, evenHour, flashing, isMorning, sunHeight } from '../rules/hour.ts';
import type { Turn } from '../bloom/turns.ts';
import { canFly } from '../rules/flight.ts';
import { isOut, lineup } from '../rules/meadow.ts';
import { COLD } from '../rules/season.ts';
import type { Point } from '../rules/space.ts';
import { makeStage, type Seat, seat as seatsFor, type Stage } from '../rules/stage.ts';
import { asleep } from '../rules/winter.ts';
import { S, type Screen, unitsPerPixel } from '../rules/zoom.ts';
import type { State } from '../state.ts';
import type { View } from '../view.ts';
import type { Sleeper } from './around.ts';
import type { Beds } from './beds.ts';
import { Insect } from './insect.ts';
import type { Landscape } from './landscape.ts';
import { LifeStory } from './life.ts';
import type { Outdoors } from './outdoors.ts';
import type { Painter } from './painter.ts';
import type { Stance } from './around.ts';
import { onOf, type Perch, rests } from './perch.ts';
import type { Site } from '../creature/exo/exo.js';
import { type Garden, type Laid, VARIANTS } from './plants.ts';

export interface Open {
  spot: Point;
  data: Meadow;
  /** never recorded on this page when the predictions were made, with the chance someone will */
  firsts: ReadonlyMap<number, number>;
  /** those that have been, since */
  found: ReadonlyMap<number, CameTrue>;
}
const HOURS = hours as Record<number, string>;
/** A guess that came true stands in front for this many days around the photo. */
const NEWS = 12;
/** No insect is drawn wider than this, metres. */
const WIDE = 0.24;

/** Moved to the lower right, where its shadow falls. */
function beside(m: Mat4, by: number): Mat4 {
  const to = m.slice() as typeof m;
  to[12]! += by;
  to[13]! -= by * 1.2;
  return to;
}

export class Scene {
  open: Open | null = null;
  stage: Stage | null = null;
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
  /** everyone has a place in the winter scene */
  private inBed = false;
  /** the last one that was in the portrait */
  private alone = -1;
  /** 0-1: how far the others have faded back for the insect in the portrait */
  private apart = 0;
  private warmed = false;
  private readonly cast: readonly Species[];
  private readonly painter: Painter;
  private readonly garden: Garden;
  private readonly outdoors: Outdoors;
  private readonly perch: Perch;
  /** the bark or soil under the one that is open */
  private lies: { s: number; on: Sleeper } | null = null;
  readonly land: Landscape;
  readonly beds: Beds;
  /** a picture came, or will not: the page has to look again */
  private readonly wake: () => void;
  private readonly shelf: Shelf;
  private readonly lately: number;
  private readonly still: boolean;

  constructor(
    cast: readonly Species[], draws: { painter: Painter; garden: Garden; perch: Perch; outdoors: Outdoors; land: Landscape; beds: Beds }, lately: number, still: boolean,
    yours: (s: number, spot: Point) => boolean, wake: () => void,
  ) {
    this.cast = cast;
    this.painter = draws.painter;
    this.garden = draws.garden;
    this.perch = draws.perch;
    this.outdoors = draws.outdoors;
    this.land = draws.land;
    this.beds = draws.beds;
    this.wake = wake;
    this.shelf = draws.painter.shelf;
    this.lately = lately;
    this.still = still;
    this.yours = yours;
    this.life = new LifeStory(this.shelf, still);
  }

  enter(spot: Point, data: Meadow, screen: Screen, top: number): void {
    this.leave();
    const found = new Map(data.found.map((f) => [f.s, f]));
    const guesses = [...data.likely, ...data.rare, ...data.found].filter((o) => o.s >= 0);
    this.open = { spot, data, firsts: new Map(guesses.map((o) => [o.s, o.chance])), found };
    this.resize(screen, top);
  }
  leave(): void {
    this.open = null;
    this.here = [];
    this.leaves = 1;
    this.empty();
    this.beds.leave();
  }
  resize(screen: Screen, top: number): void {
    this.stage = makeStage(screen, top);
    this.empty();
  }
  private again = false;
  private empty(): void {
    this.again = this.inBed; // the winter scene stays where the visitor had moved it
    this.insects = [];
    this.rows = { fliers: [], crawlers: [] };
    this.cold = null;
    this.inBed = false;
    this.garden.clear();
  }

  photosLately(s: number, day: number): number {
    return this.open ? countLately(this.open.data.seen[s]!, day, this.lately) : 0;
  }
  /** Never recorded on this page, as of the day shown. */
  /** the day the season is running to by itself, if it is: an insect does not go through what lies between */
  heading: number | null = null;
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

  /** The insect most worth looking for here on this day: the likeliest that nobody has ever recorded here. */
  pick(day: number): number | null {
    const { open } = this;
    if (!open) return null;
    const worth = (s: number) => (open.firsts.get(s)! * open.data.share(s, day)) / open.data.peak[s]!;
    const missing = this.here.filter((s) => this.unseen(s, day) && !this.isYours(s));
    return missing.reduce<number | null>((a, s) => (a === null || worth(s) > worth(a) ? s : a), null);
  }

  /** the weather of the hour, once it is known */
  private air: Air | null = null;
  private hour: number | null = null;
  /** How awake each species is at an hour, from when it is photographed (art/hours.json). A moth that people find asleep by day waits for dusk. */
  private awakeAt(hour: number, day: number): (s: number) => number {
    const { spot } = this.open!;
    const even = evenHour(hour, day, spot);
    const high = sunHeight(hour, day, spot);
    const [dark, warm] = [darkness(high), ease(-3, 14, high)];
    const wings = (sp: Species) => (this.air ? canFly(sp, this.air) : 1) * (sp.n ? 1 : warm);
    return (s) => {
      const sp = this.cast[s]!;
      const line = HOURS[sp.i];
      const flying = isAloft(sp) ? wings(sp) : 1;
      if ('glow' in sp) return flashing(high, isMorning(hour, day, spot)) * flying;
      if (!line) return (sp.n ? dark : 1 - dark) * flying;
      // what flies by day needs the sun on its wings first; what is found asleep on a wall by day flies after dusk
      return awake(line, even) * (sp.n ? ease(0.25, 0.6, dark) : 1) * flying;
    };
  }

  /** Everyone here on the day, in the order they line up; or the one whose needs the meadow shows, if it is out. */
  private lineup(state: State, busy: number): { fliers: number[]; crawlers: number[] } {
    if (state.needs !== null) {
      const s = state.needs;
      const now = state.day < COLD && isOut({ s, now: this.open!.data.share(s, state.day), peak: this.open!.data.peak[s]! });
      return isAloft(this.cast[s]!) ? { fliers: now ? [s] : [], crawlers: [] } : { fliers: [], crawlers: now ? [s] : [] };
    }
    return this.everyone(state, busy);
  }
  private everyone(state: State, busy: number): { fliers: number[]; crawlers: number[] } {
    const { data, firsts, found } = this.open!;
    const { room } = this.stage!;
    let line: { fliers: number[]; crawlers: number[] };
    if (state.day >= COLD) {
      const { high, low } = asleep(this.cast, data.peak, (s) => data.seen[s]!.length > 0, room);
      line = { fliers: high, crawlers: low };
    } else {
      const outlook = this.cast.map((_, s) => ({ s, now: data.share(s, state.day), peak: data.peak[s]! }));
      line = lineup({ cast: this.cast, outlook, night: state.night, busy, firsts, room, ...(state.hour === null ? {} : { awake: this.awakeAt(state.hour, state.day) }) });
    }
    const up = state.hour === null || state.day >= COLD ? null : this.awakeAt(state.hour, state.day);
    for (const [s, f] of found) {
      if (up && up(s) <= DROWSY) continue; // news, but not at this hour
      if (state.day < COLD ? Math.abs(state.day - f.day) >= NEWS : WINTER[this.cast[s]!.name]?.as === 'away') continue;
      const row = line.fliers.includes(s) || (!line.crawlers.includes(s) && isAloft(this.cast[s]!)) ? line.fliers : line.crawlers;
      if (row.includes(s)) row.splice(row.indexOf(s), 1);
      row.unshift(s);
    }
    return line;
  }

  /** Bring the meadow in line with the page: the right insects for the day, hour and screenful. `way`: walking right (1) or left (-1).
   *  Returns the leaf really shown. */
  gather(state: State, busy: number, screen: Screen, way = 0, air: Air | null = null): number {
    this.air = air;
    this.hour = state.hour;
    this.garden.fading = state.hour !== null;
    const { open, stage } = this;
    if (!open || !stage) return 0;
    if (state.day >= COLD) {
      const scene = this.beds.ready(this.wake);
      if (scene === 'ready') return this.bedtime(state, screen);
      if (scene === 'coming') {
        this.here = [];
        this.leaves = 1;
        return 0;
      }
    }
    const { fliers, crawlers } = this.lineup(state, busy);
    this.here = [...fliers, ...crawlers];
    this.leaves = Math.max(1, Math.ceil(fliers.length / stage.room.fliers), Math.ceil(crawlers.length / stage.room.crawlers));
    const leaf = Math.min(state.leaf, this.leaves - 1);
    const first = !this.insects.length;
    const cold = state.day >= COLD;
    const held = this.find(state.insect);
    const turned = (this.cold !== null && this.cold !== cold) || this.inBed;
    this.inBed = false;
    if (turned) {
      // everyone goes to bed, or gets up; the insect in the portrait goes on through it, in the same place
      for (const b of this.insects) b.leaving = true;
      if (held) this.insects.splice(this.insects.indexOf(held), 1);
      this.rows = { fliers: [], crawlers: [] };
    }
    this.cold = cold;
    const bed = (s: number) => (cold || (open.found.has(s) && state.day > 320)) && WINTER[this.cast[s]!.name]?.as !== 'away';
    // its row in winter is where it sleeps, which says nothing about whether it flies
    const heldFlies = held && !(turned && !cold) ? held.flying : state.insect !== null && isAloft(this.cast[state.insect]!);

    for (const [key, line, per] of [['fliers', fliers, stage.room.fliers], ['crawlers', crawlers, stage.room.crawlers]] as const) {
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
        const b = new Insect(n, this.cast[n]!, flying, bed(n), stage.size, screen.h > screen.w, WIDE * stage.size);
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
    }
    // whoever stays keeps their seat; a newcomer takes the best of those left
    const all = [...this.rows.fliers, ...this.rows.crawlers];
    const free = stage.seats.filter((o) => !all.some((b) => b.seat === o));
    const fresh = all.filter((b) => !b.seat);
    seatsFor(fresh.map((b) => b.sp), free, fresh.map((b) => b.flying), state.day).forEach((o, k) => {
      fresh[k]!.seat = o ?? null;
    });
    this.garden.tend(state.day, open.spot, leaf, stage, screen);
    this.highs = this.garden.seat(state.day, leaf, stage, new Map(all.flatMap((b) => (b.seat ? [[b.seat, b.sp] as const] : []))));
    const { highs } = this;
    for (const b of all) {
      if (!b.seat) continue;
      const [x, y] = stage.slot(b.seat);
      const under = this.garden.under(b.seat);
      b.head = isTrunk(under) ? (headDown(b.sp) ? 'down' : 'up') : under && (under === 'stalks' || GRASSES.includes(under)) ? 'up' : 'lean';
      const edge = Math.max(0, screen.w / 2 / stage.px - reachOf(b.sp.i).wide * b.length - 0.03); // both its wings on the page
      b.slot = [b.seat.on === 'air' ? clamp(x, -edge, edge) : x, b.seat.on === 'air' ? y - (b.low + b.high) / 2 : highs.get(b.seat)! - b.low * 0.6 - b.high * 0.4];
    }
    return leaf;
  }

  private highs: ReadonlyMap<Seat, number> = new Map();
  /** What the insect on the label needs, or null for the whole meadow (rules/needs.ts). */
  set table(laid: readonly Laid[] | null) {
    this.garden.table = laid;
  }
  /** Where the names of those plants go, metres. */
  *plantNames(): Iterable<{ kind: PlantKind; seat: Seat; x: number; y: number }> {
    if (this.stage) for (const { seat, kind } of this.garden.onTable()) if (!this.insects.some((b) => b.seat === seat)) yield { kind, seat, x: this.stage.slot(seat)[0], y: this.highs.get(seat) ?? 0 };
  }

  /** Winter, in the scene of beds.ts: everyone who sleeps here has a place in it, and keeps it. */
  private bedtime(state: State, screen: Screen): number {
    this.garden.tend(state.day, this.open!.spot, 0, this.stage!, screen);
    if (this.inBed) {
      this.visit(state, screen);
      return 0;
    }
    const { fliers, crawlers } = this.lineup(state, 0);
    const line: number[] = [];
    for (let k = 0; k < Math.max(fliers.length, crawlers.length); k++) line.push(...fliers.slice(k, k + 1), ...crawlers.slice(k, k + 1));
    const held = this.find(state.insect);
    if (state.insect !== null && !line.includes(state.insect) && WINTER[this.cast[state.insect]!.name]?.as !== 'away') line.unshift(state.insect);
    for (const s of this.open!.found.keys()) if (line.includes(s)) line.unshift(...line.splice(line.indexOf(s), 1));
    const first = !this.insects.length;
    for (const b of this.insects) b.leaving = true;
    if (held) this.insects.splice(this.insects.indexOf(held), 1);
    this.rows = { fliers: [], crawlers: [] };
    this.cold = this.inBed = true;
    this.leaves = 1;
    const places = this.beds.settle(line);
    this.here = [...places.keys()];
    for (const [s, bed] of places) {
      const b = new Insect(s, this.cast[s]!, false, true, 1, screen.h > screen.w, Infinity, bed);
      if (first) {
        b.life = 1; // the scene brings them with it
        b.ink = Number(this.inked(s, state.day));
      }
      if (s === held?.s) {
        // its bed and its body differ in size, so the camera moves with it: it goes on through the turn of the season
        b.at = held.at && [...held.at];
        b.life = 1;
        b.ink = held.ink;
      }
      this.insects.push(b);
    }
    const open = state.insect === null ? undefined : places.get(state.insect);
    if (open) this.beds.jump(open.x, open.y);
    else if (!this.again) this.beds.enter();
    this.again = false;
    this.visit(state, screen);
    return 0;
  }
  /** One that spends the winter elsewhere, opened all the same: it is drawn in pencil, and is not one of the scene. */
  private visit({ insect: s }: State, screen: Screen): void {
    for (const b of this.insects) if (b.absent && b.s !== s) b.leaving = true;
    if (s === null || this.find(s)) return;
    const b = new Insect(s, this.cast[s]!, isAloft(this.cast[s]!), false, this.stage!.size, screen.h > screen.w, WIDE * this.stage!.size);
    b.absent = true;
    b.slot = [this.beds.at.x, 1.1];
    this.insects.push(b);
  }
  /** Its drawing, once it is here. `fine`: for the portrait. */
  private artOf = (b: Insect, fine = false): Art | null => (b.bed ? this.beds.art(b.s) : this.shelf.get(b.s, b.look, fine));

  /** Everyone leaves. */
  dismiss(): void {
    for (const b of this.insects) b.leaving = true;
    this.rows = { fliers: [], crawlers: [] };
  }
  /** The plants alone, for a year that runs too fast for the insects to keep changing. */
  tend(state: State, screen: Screen): void {
    if (!this.open || !this.stage) return;
    this.garden.tend(state.day, this.open.spot, state.leaf, this.stage, screen);
    if (!this.inBed) this.garden.seat(state.day, state.leaf, this.stage, new Map(this.insects.flatMap((b) => (b.seat && !b.leaving ? [[b.seat, b.sp] as const] : []))));
  }

  /** The opening runs through the whole year: one picture of each plant will do. */
  passing(yes: boolean): void {
    this.garden.variants = yes ? 1 : VARIANTS;
  }

  find = (s: number | null) => (s === null ? undefined : this.insects.find((b) => b.s === s && !b.leaving));

  step(dt: number, v: View, held: number | null): void {
    const { day } = v;
    this.hush -= dt;
    this.beds.step(dt, this.open !== null && this.inBed, held, v.rise, held === null ? null : (this.life.asleep ?? this.ground(held, day)));
    this.perch.step(dt);
    this.land.step(dt, v, this.open !== null && v.rise > 0, Math.max(this.apart, this.beds.pull));
    const alone = Number(held !== null);
    this.apart = this.still || Math.abs(alone - this.apart) < 0.01 ? alone : lerp(this.apart, alone, follow(6, dt));
    // the one in the portrait is drawn before the others are even asked for
    const first = this.find(held);
    const rest = !first || first.life > 0 || this.artOf(first) !== null;
    if (this.hush <= 0) for (const b of this.insects) b.step(dt, this.inked(b.s, day), b.life > 0 || (rest && this.artOf(b) !== null), this.still);
    this.insects = this.insects.filter((b) => !(b.leaving && b.life <= 0));
    const one = this.find(held) ?? null;
    const then = this.heading ?? day;
    this.life.step(dt, one, then, one !== null && this.inked(one.s, then));
    this.garden.step(dt);
  }

  /** What the open insect does at the hour that was chosen; null without one: it is simply out. */
  doing(b: Insect, day: number): Doing | null {
    const { hour, open } = this;
    if (hour === null || !open || this.inBed) return null;
    const now = doing(b.sp, this.awakeAt(hour, day)(b.s), sunHeight(hour, day, open.spot), isMorning(hour, day, open.spot), this.air);
    return this.still ? { ...now, shivers: false } : now; // the quickest of its movements
  }
  /** The wind in the plant under the open insect. Only a body can lean with it, so a flat drawing keeps still, and its plant too. */
  private leaning(b: Insect, v: View): number {
    return this.still || !b.covered ? 0 : lean(v.time - this.calm, this.air?.wind ?? 6) * ease(0, 2, v.time - this.calm);
  }
  private calm = 0;

  /** For the body it has in 3D: what it sits on, and whether it sleeps there. */
  siteOf(b: Insect, day: number, v: View): Site | null {
    if (this.inBed || !rests(b)) return null;
    const now = this.doing(b, day);
    if (now?.flashes) return null;
    const site = this.placeOf(b, day, v);
    return site && now?.asleep ? { ...site, asleep: true } : site;
  }
  private placeOf(b: Insect, day: number, v: View): Site | null {
    const { at } = homeOf(b.sp, day, 0, onOf(b));
    if (at === 'bark' || at === 'log') return { on: 'bark' };
    if (at === 'ground') return { on: 'ground' };
    return this.perch.siteOf(b, day, b.seat ? this.garden.under(b.seat) : null, S / unitsPerPixel(v, v.R), this.leaning(b, v));
  }
  /** The bark or the soil it lives on, to go behind it once it has the page to itself. */
  private ground(held: number, day: number): Sleeper | null {
    const b = this.find(held);
    if (!b || this.inBed || !rests(b) || this.life.itself < 0.5) return null;
    const { at } = homeOf(b.sp, day, 0, onOf(b));
    if (at !== 'bark' && at !== 'log' && at !== 'ground') return null;
    const kind = at === 'ground' ? 'soil' : 'bark';
    if (this.lies?.s !== b.s || this.lies.on.kind !== kind) this.lies = { s: b.s, on: { kind, tree: at === 'bark' ? treeOf(b.sp) : 'snag', x: 0, y: 0, long: 0, open: false } };
    const { x, y } = b.aim;
    return Object.assign(this.lies.on, { pencil: 1 - b.ink, x, y: y + (b.low + b.high) / 2, long: Math.max(b.high - b.low, 2 * reachOf(b.sp.i).wide * b.length) });
  }

  /** Is this species' drawing still wanted? */
  needs = (s: number) => this.insects.some((b) => b.s === s && !b.bed);
  /** the winter scene is up, to be moved about */
  get wintry(): boolean {
    return this.inBed;
  }

  /** The insect at a point on the screen: its whole place counts, name included, so a fingertip needs no aim. */
  under(x: number, y: number, v: View): Insect | null {
    const { stage } = this;
    if (!stage) return null;
    const metre = S / unitsPerPixel(v, v.R); // pixels
    let best: Insect | null = null;
    let nearest = Infinity;
    for (const b of this.insects) {
      if (b.leaving || b.life <= 0) continue;
      if (b.absent) continue;
      const p = this.onScreen(b.now.x, b.now.y, b.now.z, v);
      const [dx, dy] = [x - p.x, y - p.y];
      const d = Math.hypot(dx, dy);
      const o = b.seat;
      const below = o?.on === 'air' ? 1 : -1; // where its name is
      const inPlace = o !== null && Math.abs(dx) < Math.max(44, o.label / 2) && dy * below > -0.17 * metre && dy * below < stage.name * metre;
      if ((inPlace || d < (b.bed ? Math.max(54, b.bed.long * metre * 0.5 + 28) : 40)) && d < nearest) {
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

  get bodied(): boolean {
    return this.perch.bodied;
  }
  /** the plant under the open insect, for the insect's own canvas to draw; `taken` when it does */
  get shown(): Perch['shown'] {
    return this.perch.shown;
  }
  set taken(yes: boolean) {
    this.perch.taken = yes;
  }

  /** Get one thing ready before anyone goes down: the shaders, the trees, then the day's plants. False when there is nothing left to do. */
  warm(day: number): boolean {
    if (!this.warmed) {
      this.painter.warm();
      this.outdoors.warm();
      this.land.warm(day);
      this.perch.warm();
      this.warmed = true;
      return true;
    }
    return this.garden.warm(day);
  }

  /** `held`: the insect in the portrait; the rest fade away. `company`: 0-1, how far those it flies with have come up under it. */
  draw(v: View, held: number | null, company = 0, turn: Turn | null = null, stance: Stance | null = null): void {
    this.perch.turn = turn;
    const { open, painter } = this;
    if (!open || v.rise <= 0) return;
    const aside = this.beds.pull * this.beds.at.x;
    this.land.draw(v, aside, turn, stance !== null && !stance.round);
    const inside = this.beds.pull > 0.5; // snow falls behind the trunks, not in the wood or the soil
    if (inside) this.outdoors.drawAir(v, aside);
    this.beds.draw(v);
    if (this.beds.pull < 1) this.garden.draw(v, open.spot, this.apart, 1 - this.beds.pull); // the winter scene has its own
    this.beds.around.draw(v, ease(0.15, 0.8, v.rise) * (1 - company), stance);
    if (!inside) this.outdoors.drawAir(v, aside);
    if (held !== null) this.alone = held;
    if (!this.insects.some((b) => b.covered)) this.calm = v.time;
    const one = this.apart > 0 ? this.insects.find((b) => b.s === this.alone && !b.leaving) : undefined;
    const leaf = one && rests(one) && !this.inBed ? this.apart * v.rise * this.life.itself * (1 - company) * one.opacity : 0;
    const onLeaf = leaf > 0 && (this.ground(one!.s, v.day) ? this.beds.around.covers() : this.perch.draw(v, one!, leaf, one!.seat ? this.garden.under(one!.seat) : null, this.leaning(one!, v)));
    painter.begin(v.camera, v.night);
    for (const b of [...this.insects].sort((a, c) => a.s - c.s)) {
      const mine = b.s === held;
      if (!mine && b.life <= 0) continue; // `step` asks for its drawing
      const art = this.artOf(b, mine && this.flat(b));
      let alpha = b.opacity * (b.bed ? this.beds.opacity(v.rise) : v.rise) * (mine ? this.life.itself : 1 - this.apart) * (b.absent ? 0.6 : 1);
      if (b.bed && !mine) {
        const p = this.onScreen(b.now.x, b.now.y, 0, v);
        if (p.x < -80 || p.x > v.w + 80 || p.y < -80) alpha = 0;
        else alpha *= 1 - ease(v.foot - 8, v.foot + 26, p.y); // gone before it meets the caption
      }
      if (!art || alpha <= 0) continue;
      const quads = b.quads(art, v.time, mine, this.still, open.spot, b.s === this.alone ? ease(0, 1, this.apart) : 0); // this moves it, too
      if (b.covered) continue;
      const lit = v.night > 0.05 ? b.lamp(v.time, this.still) * v.night * alpha : 0;
      if (lit > 0.01) painter.lamp(v.camera, quads.at(-1)!.matrix, b.low / b.length, lit);
      if (onLeaf && b === one) painter.draw(quads.map((q) => ({ part: q.part, matrix: beside(q.matrix, b.length * 0.022 * S) })), 1, 0, leaf * alpha, 0.34);
      painter.draw(quads, b.ink, b.noise, alpha);
      const sharp = b.bed && this.beds.over(b.s);
      if (sharp) painter.draw([{ part: sharp.art.body, matrix: quads[0]!.matrix }], b.ink, b.noise, alpha * sharp.k);
    }
    this.life.draw(painter, open.spot, v.rise);
  }
}
