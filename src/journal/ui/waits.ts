// The insects the visitor waits for, on the map. They come up from the south as spring does: those still to come wait under the map in
// pencil, one on its way stands at the edge of its spread, and those that have arrived are above the map in ink.
import type { Species } from '../art/species.ts';
import { project } from '../gl/gl.ts';
import type { Everywhere, Journal } from '../data/journal.ts';
import { type Expect, isForecast, type Nightly, type Part, shiftTo } from '../data/nightly.ts';
import { type Front, frontAt, frontOf, type Lattice, lineOn, reaches } from '../rules/fronts.ts';
import { clamp } from '../rules/maths.ts';
import { COLD } from '../rules/season.ts';
import { nearest, type Point } from '../rules/space.ts';
import { type Due, dueAt, nextUp, standOn } from '../rules/waiting.ts';
import { wakes } from '../rules/winter.ts';
import type { View } from '../view.ts';
import { $, make, say } from './dom.ts';
import type { Taken } from './rings.ts';
import { thumbnail } from './thumbnail.ts';

const AGAIN = 15_000; // ms, after an insect's map could not be had

export interface Known {
  front: Front | null;
  share: Everywhere;
  /** this year's nightly forecast, if it has one: then `front` and `share` follow it */
  forecast: { part: Part; first: Front | null; last: Front | null } | null;
}
/** What is known of one insect across the seven states: its front, if it makes one. Worked out once. */
export class Fronts {
  private readonly journal: Journal;
  readonly grid: Lattice;
  private readonly known = new Map<number, Known>();
  private readonly coming = new Map<number, Promise<Known>>();
  private readonly lost = new Map<number, number>();
  private readonly come: () => void;
  private readonly nightly: () => Promise<Nightly | null>;
  private readonly cast: readonly Species[];
  constructor(cast: readonly Species[], journal: Journal, grid: Lattice, nightly: () => Promise<Nightly | null>, come: () => void) {
    this.nightly = nightly;
    this.cast = cast;
    this.journal = journal;
    this.grid = grid;
    this.come = come;
  }
  /** Undefined until its map is here. */
  of(s: number): Known | undefined {
    const have = this.known.get(s);
    if (have || this.coming.has(s) || performance.now() < (this.lost.get(s) ?? 0)) return have;
    void this.load(s).catch(() => this.lost.set(s, performance.now() + AGAIN));
    return undefined;
  }
  /** Its map, with this year's forecast in it where there is one. */
  load(s: number): Promise<Known> {
    const have = this.known.get(s);
    if (have) return Promise.resolve(have);
    let coming = this.coming.get(s);
    if (!coming) {
      const { i } = this.cast[s]!;
      coming = Promise.all([this.journal.everywhere(s), isForecast(i) ? this.nightly() : null]).then(([share, nightly]) => {
        const known = this.read(share, nightly?.of(i) ?? null);
        this.known.set(s, known);
        return known;
      });
      this.coming.set(s, coming);
      const done = () => {
        this.coming.delete(s);
        this.come();
      };
      coming.then(done, done);
    }
    return coming;
  }
  private read(share: Everywhere, part: Part | null): Known {
    const { cells, meta } = this.journal;
    const usual = frontOf(this.grid, share, cells.length, meta.days, meta.weeks);
    if (!part) return { front: usual, share, forecast: null };
    const by = shiftTo(part, cells.map((_, c) => usual?.reached.get(c)));
    const at = (of: (e: Expect) => number) => frontAt(this.grid, part.cells.map((e) => e && of(e)));
    return {
      front: at((e) => e.at),
      share: (cell, day) => share(cell, day - by[cell]!),
      forecast: { part, first: at((e) => e.from), last: at((e) => e.to) },
    };
  }
  /** When it is due at a place. Undefined: not known yet; null: it is not expected there. */
  due(s: number, at: Point): Due | null | undefined {
    const k = this.of(s);
    if (!k) return undefined;
    const { cells, meta } = this.journal;
    const cell = nearest(cells, at.x, at.z).index;
    const share = (_: number, d: number) => k.share(cell, d);
    const reached = k.front?.moves ? reaches(k.front, this.grid, at) : null; // one that builds up all summer comes when the first are about
    return dueAt((d) => share(s, d), meta.days, reached ?? (wakes(this.cast[s]!.name, s, share, meta.days, meta.weeks) || null));
  }
}

/** How many lines a name takes, at so many letters a line. */
function linesOf(name: string, letters: number): number {
  let [lines, left] = [1, letters];
  for (const { length } of name.split(' ')) {
    if (length > left && left < letters) [lines, left] = [lines + 1, letters];
    left -= length + 1;
  }
  return lines;
}

export interface Waited {
  s: number;
  due: Due | null | undefined;
}

export class Waits {
  private readonly box = $('waits');
  private readonly els = new Map<number, HTMLButtonElement>();
  private readonly pictures = new Map<number, string>();
  private readonly cast: readonly Species[];
  private readonly fronts: Fronts;
  private readonly dateOf: (day: number) => string;
  private readonly open: (s: number) => void;
  private placed = '';
  private taken: Taken[] = [];
  constructor(cast: readonly Species[], fronts: Fronts, dateOf: (day: number) => string, open: (s: number) => void) {
    this.cast = cast;
    this.fronts = fronts;
    this.dateOf = dateOf;
    this.open = open;
  }

  /** `top`: where the icons end. `on`: the list is what the map is about. Returns the places their names take. */
  place(v: View, list: readonly Waited[], on: boolean, top: number): readonly Taken[] {
    this.box.classList.toggle('on', on);
    if (!on) return [];
    const { w, h, foot, day } = v;
    const key = [list.map((o) => [o.s, o.due?.at]), day.toFixed(1), w, h, foot | 0, v.R.toFixed(2), v.focus.x.toFixed(2), v.focus.z.toFixed(2)].join();
    if (key === this.placed) return this.taken;
    this.placed = key;
    this.taken = [];
    for (const [s, el] of this.els)
      if (!list.some((o) => o.s === s)) {
        el.remove();
        this.els.delete(s);
        this.pictures.delete(s);
      }
    const size = h < 700 ? 50 : 60;
    const narrow = w < 520;
    const stands = new Map(list.map((o) => [o.s, standOn(day, o.due ?? null, this.fronts.of(o.s)?.front ?? null)]));
    const at = (o: Waited) => o.due?.at ?? 999;
    const here = list.filter((o) => stands.get(o.s) === 'here').sort((a, b) => at(a) - at(b));
    const way = list.filter((o) => stands.get(o.s) === 'way');
    const gone = (o: Waited) => (o.due && o.due.at < day && day < COLD ? 400 : 0);
    const far = list.filter((o) => stands.get(o.s) === 'far' || stands.get(o.s) === 'never').sort((a, b) => gone(a) - gone(b) || at(a) - at(b));
    // one row above the map and one below, each of so many: the latest to come, and the next. The season line has them all.
    const across = Math.max(w > 350 && (far.length > 3 || here.length > 3) ? 4 : 3, Math.min(7, Math.floor(w / 128)));
    const wide = Math.min(w - 8, across * 150);
    const tight = (n: number) => n > 3 && narrow;
    const spots: { s: number; x: number; y: number; n: number }[] = [];
    const row = (l: readonly Waited[], y: number) =>
      l.forEach((o, k) => spots.push({ s: o.s, x: w / 2 + ((k - (l.length - 1) / 2) * wide) / Math.max(l.length, l.length < 3 ? 2.3 : 3), y, n: l.length }));
    const low = far.slice(0, across);
    const tall = Math.max(0, ...low.map((o) => linesOf(this.cast[o.s]!.name, low.length > 3 && narrow ? 12 : 17)));
    if (w > 1.35 * h && w > 760) {
      // beside the map there is more room: those to come on the left, those here on the right
      const apart = size + 52;
      const rows = Math.max(1, Math.floor((foot - top - 14) / apart));
      const column = (l: readonly Waited[], x: number, step: number) => {
        const down = Math.min(rows, l.length);
        const middle = (top + foot - 14) / 2;
        l.slice(0, 2 * rows).forEach((o, k) => spots.push({ s: o.s, x: x + step * Math.floor(k / rows), y: middle + ((k % rows) - (down - 1) / 2) * apart - 18, n: 3 }));
      };
      const side = Math.min(136, w * 0.11);
      column(far, side - 24, 132);
      column(here.slice(-2 * rows), w - side + 24, -132);
    } else {
      row(here.slice(-across), top - 6 + size * (here.length > 2 ? 0.55 : 0.3));
      row(low, foot - 3 - size * 0.5 - 18 * (tall + 1));
    }
    // on its way: beside its line, on the side it is heading for
    for (const { s } of way) {
      const { front } = this.fronts.of(s)!;
      const x0 = [0.28, 0.72, 0.5][spots.length % 3]! * w;
      const line = lineOn(front!, this.fronts.grid, Math.round(clamp(day, front!.lo, front!.hi)))
        .flat()
        .map((p) => project(v.camera, p.x, 0, p.z, w, h))
        .filter((p) => p.x > 60 && p.x < w - 60 && p.y > 130 && p.y < foot - 170);
      const cost = (p: { x: number; y: number }) => Math.abs(p.x - x0) + spots.reduce((a, q) => a + Math.max(0, 130 - Math.hypot(q.x - p.x, (q.y - p.y) * 1.2)) * 6, 0);
      const best = line.length ? line.reduce((a, b) => (cost(b) < cost(a) ? b : a)) : null;
      if (!best) spots.push({ s, x: x0, y: foot - 190, n: 1 });
      else spots.push({ s, x: best.x, y: Math.min(...line.filter((p) => Math.abs(p.x - best.x) < 62 && p.y > best.y - 60).map((p) => p.y)) - size * 0.5 - 46, n: 1 });
    }
    for (const [s, el] of this.els) if (!spots.some((o) => o.s === s)) el.hidden = true;
    for (const { s, x, y, n } of spots) {
      const el = this.els.get(s) ?? this.make(s);
      const stand = stands.get(s)!;
      const ink = stand === 'here' || stand === 'way';
      const look = `${ink} ${size}`;
      if (this.pictures.get(s) !== look) {
        this.pictures.set(s, look);
        const c = thumbnail(this.cast[s]!, { ink, size: 120 });
        c.style.width = c.style.height = `${size}px`;
        el.querySelector('canvas')?.remove();
        el.prepend(c);
      }
      el.hidden = false;
      el.classList.toggle('pencil', !ink);
      const { due } = list.find((o) => o.s === s)!;
      const when = !due ? (due === null ? 'rare near you' : '') : `${stand === 'here' ? 'arrived' : due.at < day && day < COLD ? 'back' : 'due'} ${this.dateOf(due.at)}`;
      say(el.querySelector('i')!, when);
      const half = tight(n) ? 49 : 62;
      const wideName = n < 3 ? 176 : tight(n) ? 97 : 128;
      const middle = clamp(x, half, w - half);
      const lines = linesOf(this.cast[s]!.name, wideName / 7.6);
      for (let l = 0; l <= lines; l++) this.taken.push({ x: middle - 56, y: y + size / 2 + 10 + 18 * l, wide: 112 });
      this.taken.push({ x: middle - size / 2, y, wide: size });
      el.style.width = `${wideName}px`;
      el.style.transform = `translate(${middle.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,${-size / 2}px)`;
    }
    return this.taken;
  }
  private make(s: number): HTMLButtonElement {
    const el = make('button');
    el.append(make('span', this.cast[s]!.name), make('i'));
    el.onclick = () => this.open(s);
    this.box.append(el);
    this.els.set(s, el);
    return el;
  }
}

/** The note about them. `go`: what its button does with the date it is for. */
export function sayWaiting(list: readonly Waited[], day: number, cast: readonly Species[], dateOf: (day: number) => string): { text: string; to?: number } {
  if (list.some((o) => o.due === undefined)) return { text: 'Loading' };
  const next = nextUp(list as (Waited & { due: Due | null })[], day);
  if (!next) return { text: list.every((o) => !o.due) ? 'Rare near you.' : 'All of them have been here this year.' };
  const { name } = cast[next.s]!;
  const left = Math.round(next.due.at - day);
  if (day < COLD && !left) return { text: `${name} is due today.` };
  if (day < COLD && left < 15) return { text: `${name} is due in ${left} day${left > 1 ? 's' : ''}.` };
  return { text: `Next: ${name}, around ${dateOf(next.due.at)}.`, to: next.due.at };
}
