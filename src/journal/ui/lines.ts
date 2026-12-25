// One insect's season drawn on its map as dated lines (rules/fronts.ts): solid gold where it has got to on this day, dashed where it was
// or will be on other dates.
import { project } from '../gl/gl.ts';
import { type Front, type Lattice, lineOn } from '../rules/fronts.ts';
import { clamp } from '../rules/maths.ts';
import type { Point } from '../rules/space.ts';
import type { View } from '../view.ts';
import { sharp } from './backdrop.ts';
import { $ } from './dom.ts';
import type { Taken } from './rings.ts';

export interface Shown {
  front: Front;
  /** the dates to draw, or null for the front's own */
  dates: readonly number[] | null;
  /** a forecast's likely range: the same line had it been early, or late */
  range?: readonly (Front | null)[];
  day: number;
  /** what the line of this day is called */
  now: string;
  dateOf(day: number): string;
}
interface Name {
  x: number;
  y: number;
  now: boolean;
  text: string;
}

export class Lines {
  private readonly canvas = $<HTMLCanvasElement>('lines');
  private readonly grid: Lattice;
  private names: Name[] = [];
  private drawn = '';
  /** where each date stood: it stays there while that still works */
  private readonly spots = new Map<number | 'now', { x: number; y: number }>();
  private front: Front | null = null;
  private readonly traced = new Map<number, Point[][]>();
  constructor(grid: Lattice) {
    this.grid = grid;
  }

  /** `towns`: names already on the map, to write beside. Returns the places the dates take. */
  draw(v: View, s: Shown | null, towns: readonly Taken[]): Taken[] {
    this.canvas.style.opacity = s ? '1' : '0';
    if (!s) {
      this.drawn = '';
      return [];
    }
    if (s.front !== this.front) {
      this.front = s.front;
      this.traced.clear();
      this.spots.clear();
    }
    const key = [s.front.lo, s.day.toFixed(2), s.now, s.dates, v.R.toFixed(3), v.focus.x.toFixed(4), v.focus.z.toFixed(4), v.w, v.h, v.foot | 0, v.night > 0.5].join();
    if (key !== this.drawn) {
      this.drawn = key;
      this.paint(v, s, towns);
    }
    return this.names.map((n) => ({ x: n.x - 34, y: n.y, wide: 68 }));
  }

  private line(day: number): Point[][] {
    const at = Math.round(day * 4) / 4;
    let l = this.traced.get(at);
    if (!l) {
      if (this.traced.size > 60) this.traced.clear();
      this.traced.set(at, (l = lineOn(this.front!, this.grid, at)));
    }
    return l;
  }
  private paint(v: View, s: Shown, towns: readonly Taken[]): void {
    const { front, day } = s;
    const g = sharp(this.canvas, v.w, v.h);
    g.clearRect(0, 0, v.w, v.h);
    g.lineCap = g.lineJoin = 'round';
    this.names = [];
    if (!front.moves) return;
    const dark = v.night > 0.5;
    const [gold, golden, pale, halo] = dark ? ['#ffd682', '#ffd682', '#e1e6fa', '#303a68'] : ['#c58412', '#8a5605', '#3f3a42', '#fbf6ea'];
    const { lo, hi } = front;
    const on = day > lo - 0.5 && day < hi + 0.5;
    const others = (s.dates ?? front.levels).filter((d) => d > lo && d < hi && (!on || Math.abs(d - day) > Math.max(2.5, (hi - lo) / 11)));
    const all = [...others.map((d) => ({ d, now: false })), ...(on ? [{ d: clamp(day, lo, hi), now: true }] : [])];
    // how sure a forecast is: thin gold either side of today's line
    if (on)
      for (const edge of s.range ?? []) {
        if (!edge) continue;
        g.strokeStyle = gold;
        g.lineWidth = 1.2;
        g.globalAlpha = 0.8;
        for (const l of lineOn(edge, this.grid, day)) {
          g.beginPath();
          for (const p of l) {
            const { x, y } = project(v.camera, p.x, 0, p.z, v.w, v.h);
            g.lineTo(x, y);
          }
          g.stroke();
        }
      }
    for (const { d, now } of all) {
      const runs = this.line(d).map((l) => l.map((p) => project(v.camera, p.x, 0, p.z, v.w, v.h)));
      const strong = now || !on || d < day;
      const stroke = (colour: string, width: number, alpha: number, dash: number[]) => {
        g.strokeStyle = colour;
        g.lineWidth = width;
        g.globalAlpha = alpha;
        g.setLineDash(dash);
        for (const l of runs) {
          g.beginPath();
          for (const p of l) g.lineTo(p.x, p.y);
          g.stroke();
        }
      };
      if (now) stroke(halo, 7, 0.7, []);
      if (now) stroke(gold, 3.6, 1, []);
      else stroke(pale, 1.7, strong ? 0.9 : 0.55, [9, 7]);
      this.write(v, runs.flat(), now ? 'now' : d, now ? s.now : s.dateOf(d), towns);
    }
    g.setLineDash([]);
    g.globalAlpha = 1;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = "400 19px 'Instrument Serif', Georgia, serif";
    for (const n of this.names) {
      g.strokeStyle = halo;
      g.lineWidth = 7;
      g.strokeText(n.text, n.x, n.y);
      g.fillStyle = n.now ? golden : pale;
      g.fillText(n.text, n.x, n.y);
    }
  }
  /** A date sits on its line where nothing else is written. */
  private write(v: View, line: readonly { x: number; y: number }[], id: number | 'now', text: string, towns: readonly Taken[]): void {
    const was = this.spots.get(id);
    const every = Math.ceil(line.length / 60);
    let best: { x: number; y: number } | null = null;
    let least = 7;
    line.forEach((p, k) => {
      if (k % every || p.x < 40 || p.x > v.w - 40 || p.y < 40 || p.y > v.foot - 24 || (p.y < 70 && p.x > v.w - 130)) return;
      let cost = Math.abs(p.x - v.w * (id === 'now' ? 0.5 : 0.32)) / v.w;
      for (const t of towns) if (p.x > t.x - 44 && p.x < t.x + t.wide + 40 && Math.abs(p.y - t.y) < 26) cost += 9;
      for (const n of this.names) if (Math.hypot((n.x - p.x) / 1.5, n.y - p.y) < 42) cost += 7;
      if (was) cost += Math.min(1.2, Math.hypot(p.x - was.x, p.y - was.y) / 60);
      if (cost < least) [least, best] = [cost, p];
    });
    if (!best) return;
    this.spots.set(id, best);
    this.names.push({ ...(best as { x: number; y: number }), now: id === 'now', text });
  }
}
