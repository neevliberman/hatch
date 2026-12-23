// The three insects beside the map. They fly in their own small space in front of it, so zooming the map does not move them.
import type { Species } from '../art/species.ts';
import type { Shelf } from '../art/shelf.ts';
import { cameraMatrix } from '../gl/gl.ts';
import { clamp } from '../rules/maths.ts';
import { choose, type Regional, score, type Star } from '../rules/parade.ts';
import { COLD } from '../rules/season.ts';
import { calledOn } from '../rules/winter.ts';
import { FOV, S, type Screen, unitsPerPixel } from '../rules/zoom.ts';
import { $, make } from '../ui/dom.ts';
import { Insect } from './insect.ts';
import type { Painter } from './painter.ts';

interface Performer {
  star: Star;
  b: Insect;
  label: HTMLButtonElement;
  /** 0-1: here at all; they step aside when the map comes closer */
  air: number;
  x: number;
  y: number;
}
const HERE = { x: 0, z: 0 };

export class Parade {
  private list: Performer[] = [];
  private chosen = -99;
  private readonly cast: readonly Species[];
  private readonly shelf: Shelf;
  private readonly regional: Regional;
  private readonly peaks: number[];
  private readonly still: boolean;
  private readonly meet: (s: number) => void;

  constructor(cast: readonly Species[], shelf: Shelf, regional: Regional, days: readonly number[], still: boolean, meet: (s: number) => void) {
    this.cast = cast;
    this.shelf = shelf;
    this.regional = regional;
    this.still = still;
    this.meet = meet;
    this.peaks = cast.map((_, s) => Math.max(...days.map((d) => regional(s, d)), 1e-9));
  }

  get here(): boolean {
    return this.list.some((p) => p.air > 0);
  }
  needs = (s: number) => this.list.some((p) => p.b.s === s);

  /** `show`: the map is as wide as it goes. `below`: where the seven states end on the screen, pixels. */
  step(dt: number, day: number, show: boolean, s: Screen, below: number): void {
    if (show && Math.abs(day - this.chosen) > 2) this.choose(day, s);
    const big = 300 * Math.min(1, s.h / 800); // pixels to the metre
    for (const p of this.list) {
      const tall = s.h > s.w;
      const dock = s.h - 118;
      p.x = tall ? s.w * (0.18 + 0.32 * p.star.place) : s.w / 2 - Math.min(s.w * 0.42, s.h * 0.78);
      p.y = tall ? clamp((below + dock) / 2 - 14, 0, dock - 70) : s.h * (0.3 + 0.2 * p.star.place);
      p.b.slot = [(p.x - s.w / 2) / big, (s.h / 2 - p.y) / big];
      p.air = this.still ? Number(show) : clamp(p.air + (show ? dt * 2.4 : -dt * 4));
      p.b.step(dt, true, p.b.life > 0 || this.shelf.get(p.b.s, p.b.look) !== null, this.still);
      const on = show && !p.b.leaving && p.b.life > 0.5;
      p.label.classList.toggle('on', on);
      p.label.disabled = !on;
      p.label.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y + 44).toFixed(1)}px) translate(-50%,0)`;
    }
    for (const p of this.list) if (p.b.leaving && p.b.life <= 0) p.label.remove();
    this.list = this.list.filter((p) => !p.b.leaving || p.b.life > 0);
  }

  private choose(day: number, s: Screen): void {
    this.chosen = day;
    const cold = day >= COLD;
    const on = this.list.filter((p) => !p.b.leaving);
    const were = on.filter((p) => p.b.winter === cold).map((p) => p.star);
    const stars = choose(this.cast, were, (n) => score(this.cast[n]!, n, day, this.regional, this.peaks[n]!));
    for (const p of on) if (!stars.includes(p.star)) p.b.leaving = true;
    for (const star of stars) {
      if (were.includes(star)) continue;
      const b = new Insect(star.s, this.cast[star.s]!, true, cold, 1, s.h > s.w);
      b.ink = 1;
      const label = make('button', calledOn(this.cast[star.s]!.name, day), 'tag beside');
      label.onclick = () => this.meet(star.s);
      $('tags').append(label);
      this.list.push({ star, b, label, air: 0, x: 0, y: 0 });
    }
  }

  /** The one at a point on the screen, if any. */
  under(x: number, y: number): number | null {
    const p = this.list.find((o) => !o.b.leaving && o.air > 0.5 && Math.hypot(o.x - x, o.y + 14 - y) < 50);
    return p ? p.b.s : null;
  }

  draw(painter: Painter, s: Screen, time: number): void {
    if (!this.here) return;
    const big = 300 * Math.min(1, s.h / 800);
    // straight ahead, from where a metre is `big` pixels
    const z = S / big / unitsPerPixel(s, 1);
    painter.begin(cameraMatrix(FOV, s.w / s.h, 0.008, 10, { x: 0, y: 0, z, pitch: 0 }), 0);
    for (const { b, air } of this.list) {
      const art = this.shelf.get(b.s, b.look);
      const alpha = b.opacity(time, false) * air;
      if (art && alpha > 0) painter.draw(b.quads(art, time, false, this.still, HERE), 1, b.noise, alpha);
    }
  }
}
