// The insects of the cut-open prairie and what they do. No drawing here: life.each() hands stage.ts one thing after another to draw.
//
// Everyone runs on the same few steps: pick a place that its kind goes to next, go there, do what it does there, pick again. What differs is the
// list of places (ERRANDS). How many are shown is the same for every kind, and says nothing about how many live there.
import { chance, clamp, ease, lerp } from '../journal/rules/maths.ts';
import { enlarged, type Picture, picture, prey } from './actors.ts';
import { CAST, type Kind, type Stage } from './cast.ts';
import { DIGS, type P2, WIDE } from './ground.ts';
import pictures from './pictures.json';
import { growth, PLANTS, type Standing } from './plants.ts';
import { type Act, type Fate, fate, here } from './rules.ts';

const HEADS = pictures.heads as Record<string, readonly (readonly number[])[]>;
/** How far the wind has pushed a plant `h` cm up. The vertex shader in stage.ts says the same. */
export const sway = (p: Pick<Standing, 'phase'>, h: number, t: number): number => (Math.sin(t * 1.1 + p.phase) + 0.45 * Math.sin(t * 2.3 + p.phase * 1.7)) * 0.00016 * h * h;

export interface Actor {
  kind: Kind;
  stage: Stage;
  pic: Picture;
  x: number;
  y: number;
  z: number;
  /** quarter turns are 1.57; caterpillars climb */
  turn: number;
  flip: boolean;
  size: number;
  /** wingbeat 0-1 round, or -1 when it sits */
  beat: number;
  carries: Picture | null;
  alpha: number;
  /** 0-1: how far it has been overtaken by the blade or the flames */
  lost: number;
  fate: Fate;
  /** 0-1: how bright a firefly is */
  glow: number;
  underground: boolean;
  /** the plant it is on, how far up, and its own clock */
  on: Standing | null;
  h: number;
  t: number;
}
interface Own extends Actor {
  r: () => number;
  vx: number;
  vy: number;
  goal: Goal | null;
  wait: number;
  errand: number;
  way: number;
  hit: boolean;
  gone: boolean;
  fall: number;
}
interface Goal { x: number; y: number; z: number; on: Standing | null; h: number; stay: number; then?: 'egg' | 'nest' | 'dig' | 'hunt' | 'off' }
type Errand = 'flower' | 'host' | 'nest' | 'dig' | 'hunt' | 'off' | 'rest';
const ERRANDS: Record<string, readonly Errand[]> = {
  monarch: ['flower', 'host', 'host', 'flower'], swallowtail: ['flower', 'host', 'flower'], viceroy: ['host', 'rest', 'flower'], woodnymph: ['rest', 'flower', 'rest'], peck: ['flower', 'rest', 'flower'],
  tailedblue: ['flower', 'host', 'rest'], crescent: ['flower', 'rest', 'host'], fritillary: ['flower', 'flower', 'host'], tussock: ['host', 'rest'], cycnia: ['host', 'rest'], isabella: ['rest', 'rest'],
  brownbelted: ['flower', 'flower', 'flower', 'nest'], impatiens: ['flower', 'flower', 'flower', 'dig'], digger: ['flower', 'hunt', 'dig'], cicadakiller: ['hunt', 'dig', 'rest'], paperwasp: ['hunt', 'off'], firefly: ['rest', 'rest'],
};
const NIGHT = new Set(['tussock', 'cycnia', 'isabella', 'borer', 'firefly']);
const SPEED: Record<Kind['group'], number> = { butterfly: 42, moth: 38, bee: 52, wasp: 60, hopper: 70, beetle: 20 };
const BEAT: Record<Kind['group'], number> = { butterfly: 3.1, moth: 6, bee: 11, wasp: 11, hopper: 0, beetle: 8 }; // 0: no pictures of it on the wing, it keeps the shape it sits in
/** cm above the ground that a cut leaves */
export const CUT: Record<Act, number> = { high: 25, low: 10, burn: 3 };

/** how large it is in the picture, cm */
const across = (a: Actor): number => (a.pic.sheet === 'insects' ? enlarged(a.kind.mm) : a.size);

export class Life {
  readonly actors: Own[] = [];
  day = 200;
  night = false;
  t = 0;
  /** where the blade or the flames have come to, cm, and where they stop; null when nothing is being done */
  front: { act: Act; x: number; to: number } | null = null;
  /** the insects of this site */
  cast: readonly Kind[] = CAST;
  constructor(readonly plants: readonly Standing[]) {}

  /** Everyone who is here on this day. */
  set(day: number): void {
    this.day = day;
    this.front = null;
    this.actors.length = 0;
    for (const [k, kind] of CAST.entries()) {
      if (!this.cast.includes(kind)) continue;
      let n = 0;
      for (const stage of here(kind, day)) {
        const pic = picture(kind, stage);
        if (!pic) continue;
        const many = stage.form === 'nest' ? 1 : stage.form === 'adult' ? (kind.id === 'firefly' ? 9 : kind.group === 'bee' ? 3 : 2) : 2;
        for (let j = 0; j < many; j++) this.actors.push(this.born(kind, stage, pic, 1000 * k + 37 * n++ + 5));
      }
    }
  }

  private born(kind: Kind, stage: Stage, pic: Picture, seed: number): Own {
    const r = chance(seed);
    const a: Own = { kind, stage, pic, x: 0, y: 0, z: 0.1, turn: 0, flip: r() < 0.5, size: pic.size * (stage.form === 'young' ? 0.72 + 0.4 * r() : 1), beat: -1, carries: null, alpha: 1, lost: 0, fate: 'safe', glow: 0, underground: false, r, on: null, h: 0, vx: 0, vy: 0, goal: null, wait: 2 + 6 * r(), errand: Math.floor(r() * 4), way: 0, t: r() * 50, hit: false, gone: false, fall: 0 };
    if (stage.place === 'soil') this.bury(a);
    else if (stage.place === 'surface') Object.assign(a, { x: 163, y: 0, z: 0.06, flip: false });
    else if (stage.place === 'litter') {
      const p = this.host(kind, r, 0.3);
      Object.assign(a, { x: clamp((p?.x ?? r() * WIDE) + 26 * (r() - 0.5), 8, WIDE - 8), y: 0.6, z: 0.02 + 0.1 * r() });
      if (pic.held === 'top') a.turn = 1.5;
    } else if (stage.place === 'air') {
      const g = this.pick(a, 'rest');
      Object.assign(a, { x: g.x, y: g.y, z: g.z, on: g.on, h: g.h });
      a.goal = null;
    } else this.settle(a, stage.place);
    return a;
  }
  private bury(a: Own): void {
    a.underground = true;
    a.z = 0;
    const { id } = a.kind;
    if (id === 'borer') {
      const p = this.plants.filter((q) => q.kind === 'rattlesnake' && q.z < 0.3)[0]!;
      Object.assign(a, { x: p.x + 0.6 * (a.r() - 0.5), y: -5 - 7 * a.r(), turn: -1.45, flip: false });
      return;
    }
    const digs = DIGS.filter((d) => d.of === (a.stage.form === 'adult' ? 'queen' : id));
    const d = digs[Math.floor(a.r() * digs.length)] ?? digs[0]!;
    if (d.rooms.length) {
      const [x, y, , ry] = d.rooms[Math.floor(a.r() * d.rooms.length)]!;
      Object.assign(a, { x, y: y - (a.stage.form === 'nest' ? ry * 0.8 : a.pic.held === 'foot' ? ry * 0.7 : 0), flip: a.r() < 0.5 });
      a.size = Math.min(a.size, a.stage.form === 'nest' ? 17 : a.stage.form === 'adult' ? a.size * 0.62 : 5.6);
    } else {
      a.way = a.r();
      this.along(a, d.way, a.way);
    }
  }
  private along(a: Own, way: readonly P2[], u: number): void {
    const n = way.length - 1;
    const k = Math.min(n - 1, Math.floor(u * n));
    const [[ax, ay], [bx, by]] = [way[k]!, way[k + 1]!];
    const t = u * n - k;
    Object.assign(a, { x: lerp(ax, bx, t), y: lerp(ay, by, t), turn: Math.atan2(by - ay, bx - ax) });
  }
  /** One of the plants its young live on, near the front. */
  private host(kind: Kind, r: () => number, deep = 0.2): Standing | null {
    const list = this.plants.filter((p) => p.kind === kind.eats && p.z < deep && this.high(p) > 9);
    const any = list.length ? list : this.plants.filter((p) => p.kind === kind.eats && this.high(p) > 9);
    const all = any.length ? any : this.plants.filter((p) => p.z < deep && this.high(p) > (kind.eats === 'anything' ? 40 : 9));
    return all[Math.floor(r() * all.length)] ?? null;
  }
  high(p: Standing): number {
    return PLANTS[p.kind]!.tall * p.size * growth(p.kind, this.day).high;
  }
  /** How much room there is around a place, in cm; below 0 it would sit on another insect. */
  private room(a: Own, x: number, y: number): number {
    let least = 99;
    for (const b of this.actors) {
      if (b === a || b.gone || b.underground) continue;
      const at = b.goal ?? b;
      least = Math.min(least, Math.hypot(at.x - x, at.y - y) - (across(a) + across(b)) * 0.45);
    }
    return least;
  }
  /** Of a few places, the first with nobody on it, or else the roomiest. */
  private free<T extends { x: number; y: number }>(a: Own, place: () => T): T {
    let found = place();
    let most = this.room(a, found.x, found.y);
    for (let k = 0; k < 12 && most < 0; k++) {
      const next = place();
      const room = this.room(a, next.x, next.y);
      if (room > most) [found, most] = [next, room];
    }
    return found;
  }
  /** A place on its plant, above or below the height of a high cut. */
  private settle(a: Own, place: 'high' | 'low'): void {
    Object.assign(a, this.free(a, () => this.perch(a, place)));
    a.turn = a.pic.held === 'along' ? (a.r() < 0.7 ? 1.4 : -1.4) + 0.2 * (a.r() - 0.5) : 0;
  }
  private perch(a: Own, place: 'high' | 'low'): Pick<Own, 'on' | 'h' | 'x' | 'y' | 'z'> {
    const p = this.host(a.kind, a.r, a.r() < 0.5 ? 0.2 : 0.5);
    const top = p ? this.high(p) : 30;
    const h = place === 'low' ? Math.min(top * 0.8, 12 + 9 * a.r()) : clamp(lerp(29, Math.max(32, top * 0.62), a.r()), 4, top * 0.85);
    const grass = p && !HEADS[`${p.kind}-${p.v}`]?.length;
    return { on: p, h, x: (p?.x ?? 200) + (grass ? (a.r() - 0.5) * 10 : this.stemAt(p, h)), y: h, z: (p?.z ?? 0.1) - 0.004 };
  }
  /** How far the stem is to the side of its foot, `h` up. */
  private stemAt(p: Standing | null, h: number): number {
    const head = p && HEADS[`${p.kind}-${p.v}`]?.[0];
    if (!head) return 0;
    return head[0]! * 0.01 * 1.05 * PLANTS[p.kind]!.tall * p.size * clamp(h / this.high(p)) ** 1.3 * (p.flip ? -1 : 1) * 0.6;
  }
  private open(r: () => number): Goal | null {
    const list = this.plants.filter((p) => p.z < 0.62 && growth(p.kind, this.day).state === 'bloom' && HEADS[`${p.kind}-${p.v}`]?.length && this.stands(p));
    const p = list[Math.floor(r() * list.length)];
    if (!p) return null;
    const heads = HEADS[`${p.kind}-${p.v}`]!;
    const [hx, hy] = heads[Math.floor(r() * heads.length)]! as unknown as [number, number];
    const cm = (PLANTS[p.kind]!.tall * p.size * growth(p.kind, this.day).high) / 95;
    return { x: p.x + hx * cm * (p.flip ? -1 : 1), y: hy * cm + 1.5, z: p.z - 0.006, on: p, h: hy * cm + 1.5, stay: 3 + 6 * r() };
  }
  /** Not cut or burned yet. */
  stands(p: Standing): boolean {
    return !this.front || p.x > this.front.x;
  }
  private pick(a: Own, errand: Errand): Goal {
    return ['rest', 'flower', 'host'].includes(errand) ? this.free(a, () => this.place(a, errand)) : this.place(a, errand);
  }
  private place(a: Own, errand: Errand): Goal {
    const { r } = a;
    if (errand === 'flower') { const g = this.open(r); if (g) return g; }
    if (errand === 'nest') return { x: 160 + 6 * (r() - 0.5), y: 7, z: 0.05, on: null, h: 0, stay: 4 + 4 * r(), then: 'nest' };
    if (errand === 'dig') { const d = DIGS.find((q) => q.of === a.kind.id); if (d) return { x: d.way[0]![0], y: 1, z: 0.02, on: null, h: 0, stay: 1.2, then: 'dig' }; }
    if (errand === 'hunt' && a.kind.id === 'paperwasp') {
      const small = this.actors.find((q) => q.kind.id === 'monarch' && q.stage.form === 'young' && !q.lost && !q.gone);
      if (small) return { x: small.x, y: small.y, z: small.z, on: small.on, h: small.h, stay: 2, then: 'hunt' };
    }
    if (errand === 'hunt' || errand === 'off') return { x: r() < 0.5 ? -40 : WIDE + 40, y: 70 + 50 * r(), z: 0.3, on: null, h: 0, stay: 3 + 5 * r(), then: errand };
    const p = errand === 'host' ? this.host(a.kind, r) : (this.plants.filter((q) => q.z < 0.6 && this.stands(q) && this.high(q) > 16)[Math.floor(r() * 30)] ?? this.host(a.kind, r));
    if (!p || !this.stands(p)) return { x: this.front ? lerp(this.front.x, WIDE, 0.2 + 0.7 * r()) : r() * WIDE, y: 60 + 40 * r(), z: 0.3 * r(), on: null, h: 0, stay: 0.1 };
    const top = this.high(p);
    const h = top * lerp(0.35, 0.8, r());
    return { x: p.x + this.stemAt(p, h), y: h, z: p.z - 0.006, on: p, h, stay: errand === 'host' ? 2.5 + 2 * r() : 5 + 9 * r(), ...(errand === 'host' ? { then: 'egg' as const } : {}) };
  }

  /** Mow or burn from the left, as far as `to` of the way across. */
  begin(act: Act, leave: number): void {
    this.front = { act, x: -20, to: leave ? WIDE * (1 - leave) : WIDE + 90 };
    for (const a of this.actors) { a.fate = fate(a.stage.place, act); a.hit = false; }
  }

  step(dt: number): void {
    this.t += dt;
    if (this.front) this.front.x = Math.min(this.front.to, this.front.x + dt * (this.front.act === 'burn' ? 34 : 62));
    for (const a of this.actors) this.move(a, dt);
  }
  private move(a: Own, dt: number): void {
    a.t += dt;
    if (a.gone) return;
    const f = this.front;
    if (f && !a.hit && a.x < f.x + (a.fate === 'leaves' ? 26 : 0) && a.x < f.to) {
      a.hit = true;
      if (a.fate === 'leaves') { // up and off, to what is left standing or out of the picture
        const stay = f.to < WIDE - 30;
        a.goal = { x: stay ? lerp(f.to + 12, WIDE - 8, a.r()) : WIDE + 60, y: 50 + 50 * a.r(), z: 0.2 * a.r(), on: null, h: 0, stay: 1, ...(stay ? {} : { then: 'off' as const }) };
        a.wait = 0;
        a.on = null;
        a.underground = false;
      }
    }
    if (a.hit && a.fate === 'caught') {
      a.lost = Math.min(1, a.lost + dt / 2.2);
      if (f?.act !== 'burn' && a.y > 1.5) { a.fall += 260 * dt; a.y = Math.max(1.2, a.y - a.fall * dt); a.turn += dt * 2.2 * (a.flip ? 1 : -1); }
      if (a.lost === 1) a.gone = true;
      return;
    }
    const { group, id } = a.kind;
    if (a.stage.place === 'air' && (group !== 'hopper' || a.hit)) return this.fly(a, dt); // a grasshopper only jumps, until the mower comes
    if (a.underground) {
      if (id === 'firefly' && a.stage.form === 'young') { a.way = 0.5 + 0.48 * Math.sin(a.t * 0.06 + a.r.length); const d = DIGS.filter((q) => q.of === 'firefly')[a.flip ? 0 : 1]!; this.along(a, d.way, a.way); }
      return;
    }
    if (a.on) {
      const top = this.high(a.on);
      if (a.stage.form === 'young' && a.pic.held === 'along' && group !== 'hopper') { // it feeds, and walks on a little
        const walks = Math.sin(a.t * 0.35 + a.size) > 0.55;
        if (walks) { const up = a.turn > 0 ? 1 : -1; const [low, high] = a.stage.place === 'low' ? [7, 22] : [Math.min(28, top * 0.4), top * 0.75]; a.h += up * dt * 1.6; if (a.h > high || a.h < low) { a.h = clamp(a.h, low, high); a.turn = -a.turn; } }
        a.x = a.on.x + this.stemAt(a.on, a.h);
        a.size += 0.012 * Math.sin(a.t * (walks ? 9 : 0)) * 0.4;
      }
      if (group === 'hopper') {
        a.wait -= dt;
        if (a.vy || a.y > a.h) { // in the middle of a jump
          a.vy -= 330 * dt; a.x += a.vx * dt; a.y += a.vy * dt;
          if (a.vy < 0 && a.y <= a.h) { a.y = a.h; a.vy = a.vx = 0; }
          return;
        }
        if (a.wait < 0) {
          a.wait = 7 + 12 * a.r();
          const near = this.plants.filter((p) => p.z < 0.5 && Math.abs(p.x - a.x) < 60 && p !== a.on && this.high(p) > 34 && this.stands(p) && (id !== 'leafhopper' || p.kind === 'dropseed'));
          const p = near[Math.floor(a.r() * near.length)];
          if (p) { const T = 0.62; a.on = p; a.h = id === 'leafhopper' ? 14 : Math.min(this.high(p) * 0.6, 34 + 14 * a.r()); a.z = p.z - 0.006; a.vx = (p.x - a.x) / T; a.flip = a.vx < 0; a.vy = (a.h - a.y) / T + 165 * T; }
        }
      }
      a.y = a.vy ? a.y : a.h;
    }
  }
  private fly(a: Own, dt: number): void {
    const { kind } = a;
    const awake = NIGHT.has(kind.id) === this.night;
    const fleeing = a.hit && a.fate === 'leaves';
    if (kind.id === 'firefly') a.glow = this.night ? ease(0, 0.12, a.t % 5.8) * (1 - ease(0.4, 1.3, a.t % 5.8)) : 0;
    if (kind.id === 'borer' && !fleeing) return;
    if (a.goal) {
      const g = a.goal;
      a.on = null;
      const [dx, dy] = [g.x - a.x, g.y - a.y];
      const d = Math.hypot(dx, dy);
      const near = clamp(d / 34);
      const speed = SPEED[kind.group] * (kind.id === 'peck' ? 1.5 : 1) * (fleeing ? 1.5 : 1) * (0.25 + 0.75 * near);
      const loose = kind.group === 'butterfly' ? 34 : kind.group === 'moth' ? 26 : 9; // how much it wanders off its line
      const wx = loose * near * Math.sin(a.t * 2.1 + a.errand * 2) + 0.6 * loose * near * Math.sin(a.t * 3.7);
      const wy = loose * near * Math.sin(a.t * 2.9 + a.errand) + (d > 60 ? 16 : 0);
      const pull = 1 - Math.exp(-3.4 * dt);
      a.vx += ((dx / (d || 1)) * speed + wx - a.vx) * pull;
      a.vy += ((dy / (d || 1)) * speed + wy - a.vy) * pull;
      a.x += a.vx * dt;
      a.y = Math.max(2, a.y + a.vy * dt);
      a.z += (g.z - a.z) * (1 - Math.exp(-1.6 * dt));
      a.beat = BEAT[kind.group] ? (a.t * BEAT[kind.group]) % 1 : -1;
      if (Math.abs(a.vx) > 5) a.flip = a.vx < 0;
      a.turn = clamp(a.vy / 130, -0.45, 0.45);
      if (d < 3.2 || (d < 12 && near < 0.2 && a.t % 9 < dt)) this.land(a, g);
      return;
    }
    if (a.on) { a.x += 0; a.y = a.h; }
    if (kind.id === 'impatiens' && a.underground) { // at home: along the tunnel to the nest and back
      const d = DIGS[0]!;
      a.way = clamp(a.way + dt * 0.22 * (a.errand % 2 ? 1 : 1));
      const u = a.way < 0.45 ? a.way / 0.45 : a.way > 0.6 ? 1 - (a.way - 0.6) / 0.4 : 1;
      this.along(a, d.way, clamp(u) * 0.999);
      a.turn = -0.5; a.flip = a.way > 0.6;
      if (a.way >= 1) { a.underground = false; a.way = 0; a.wait = 0; }
      return;
    }
    if (a.underground && (kind.id === 'digger' || kind.id === 'cicadakiller')) { // down with it, lay an egg, and up again
      const d = DIGS.find((q) => q.of === kind.id)!;
      a.way = clamp(a.way + dt * 0.15);
      const u = a.way < 0.45 ? a.way / 0.45 : a.way > 0.6 ? 1 - (a.way - 0.6) / 0.4 : 1;
      this.along(a, d.way, clamp(u) * 0.999);
      a.turn = 0; a.beat = -1;
      if (a.way > 0.52) a.carries = null;
      if (a.way >= 1) { a.underground = false; a.way = 0; a.wait = 0.4; }
      return;
    }
    a.beat = -1;
    a.wait -= dt;
    if (!awake && !fleeing) { a.wait = Math.max(a.wait, 0.5); return; }
    if (a.wait > 0) return;
    const list = ERRANDS[kind.id] ?? ['rest'];
    a.goal = this.pick(a, list[a.errand++ % list.length]!);
  }
  private land(a: Own, g: Goal): void {
    a.goal = null;
    a.wait = g.stay;
    a.vx = a.vy = 0;
    a.turn = 0;
    if (g.then === 'off' || (g.then === 'hunt' && !g.on)) {
      a.hit && a.fate === 'leaves' && this.front && (a.gone = true);
      a.carries = g.then === 'hunt' && a.kind.id !== 'paperwasp' ? prey(a.kind.id === 'digger' ? 'katydid' : 'cicada') : null;
      return;
    }
    if (g.then === 'dig') { a.underground = true; a.way = 0; a.z = 0; return; }
    if (g.then === 'hunt') { // a small caterpillar goes with it; another hatches later
      const small = this.actors.find((q) => q.kind.id === 'monarch' && q.stage.form === 'young' && Math.abs(q.x - a.x) < 8 && !q.lost);
      if (small && small.size < enlarged(45) * 0.9) { a.carries = { ...small.pic, size: small.size * 0.6 }; small.size = enlarged(45) * 0.45; }
      return;
    }
    a.on = g.on;
    a.h = g.h;
    a.x = g.x;
    a.y = g.y;
  }
  /** Everyone still here. */
  *each(): Generator<Actor> {
    for (const a of this.actors) if (!a.gone) yield a;
  }
}
