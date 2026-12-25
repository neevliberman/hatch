// The insects beside the map: three, or two on a small phone. They fly in their own small space in front of it, so zooming the map does not move them.
import type { Species } from '../art/species.ts';
import type { Shelf } from '../art/shelf.ts';
import { cameraMatrix } from '../gl/gl.ts';
import { clamp } from '../rules/maths.ts';
import { choose, type Regional, score, type Star } from '../rules/parade.ts';
import { COLD } from '../rules/season.ts';
import { calledOn } from '../rules/winter.ts';
import { FOV, S, type Screen, unitsPerPixel } from '../rules/zoom.ts';
import { $, make } from '../ui/dom.ts';
import type { Taken } from '../ui/rings.ts';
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
  /** its name on the screen, pixels: measured once, the page's font being there by then */
  name: { wide: number; tall: number } | null;
}
const HERE = { x: 0, z: 0 };
/** What three insects and their names need between the map and the season line, pixels. */
const ROOM = 112;
/** On a screen narrower than this even two would stand on the map. */
const NARROW = 350;

export class Parade {
  private list: Performer[] = [];
  private chosen = { day: -99, dark: false, places: 3 };
  /** pixels to the metre */
  private big = 300;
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
  /** Somebody is still arriving or leaving. */
  get unsettled(): boolean {
    return this.list.some((p) => p.b.leaving || p.b.life < 1);
  }

  /** `show`: the map is as wide as it goes. `below`: where the seven states end on the screen; `foot`: where
   *  the note under the map starts. Pixels. */
  step(dt: number, day: number, dark: boolean, show: boolean, s: Screen, below: number, foot: number): void {
    const tall = s.h > s.w;
    const dock = Math.min(foot, s.h - 158);
    // Under the map on a phone; with too little room there, two smaller ones in its empty lower corners, either side of Illinois.
    // Beside it on a wide screen.
    const few = tall && dock - Math.max(below, 0) <= ROOM;
    // beside the map: spread over the height there is
    const last = foot - 62 - Math.max(42, ...this.list.map((p) => p.name?.tall ?? 0));
    const top = Math.max(76, Math.min(s.h * 0.29, last - s.h * 0.48));
    const places = few || (!tall && last - top < 250) ? 2 : 3;
    const cold = day >= COLD;
    show &&= tall ? s.w > NARROW && !(few && cold && s.w < 500) : s.w > 1000; // a winter bed is larger than its insect
    const was = this.chosen;
    if (show && (Math.abs(day - was.day) > 2 || cold !== was.day >= COLD || dark !== was.dark || places !== was.places)) this.choose(day, dark, places, s);
    this.big = 300 * (few && s.w < 500 ? 0.7 : Math.min(1, s.h / 800));
    const { big } = this;
    const side = Math.max(124, s.w / 2 - s.h * 0.78); // on a wide screen, either side of the map by turns
    for (const p of this.list) {
      const { place } = p.star;
      p.x = few ? (place ? s.w - Math.max(58, s.w * 0.13) : s.w * 0.16) : tall ? s.w * (0.18 + 0.32 * place) : place === 1 ? s.w - side : side;
      p.y = few ? dock - 78 : tall ? Math.min((below + dock) / 2 - 14, dock - 84) : top + ((last - top) * place) / (places - 1);
      const under = (p.b.winter ? 54 : tall ? 44 : 56) * (few ? 0.8 : 1); // its name
      if (p.label.isConnected && !p.name?.tall) p.name = { wide: p.label.offsetWidth, tall: p.label.offsetHeight };
      if (tall) p.y = Math.min(p.y, dock - 6 - under - (p.name?.tall ?? 0)); // a long name on three lines still ends above the note
      p.b.slot = [(p.x - s.w / 2) / big, (s.h / 2 - p.y) / big];
      p.air = this.still ? Number(show) : clamp(p.air + (show ? dt * 2.4 : -dt * 4));
      const free = p.b.leaving || !this.list.some((o) => o.b.leaving && o.star.place === place); // one at a time in each place
      p.b.step(dt, true, p.b.life > 0 || (free && this.shelf.get(p.b.s, p.b.look) !== null), this.still);
      const on = show && !p.b.leaving && p.b.life > 0.5;
      p.label.classList.toggle('on', on);
      p.label.disabled = !on;
      const half = (p.name?.wide ?? 116) / 2 + 6;
      p.label.style.transform = `translate(${clamp(p.x, half, s.w - half).toFixed(1)}px,${(p.y + under).toFixed(1)}px) translate(-50%,0)`;
    }
    for (const p of this.list) if (p.b.leaving && p.b.life <= 0) p.label.remove();
    this.list = this.list.filter((p) => !p.b.leaving || p.b.life > 0);
  }

  private choose(day: number, dark: boolean, places: number, s: Screen): void {
    this.chosen = { day, dark, places };
    const cold = day >= COLD;
    const on = this.list.filter((p) => !p.b.leaving);
    const were = on.filter((p) => p.b.winter === cold).map((p) => p.star);
    const stars = choose(this.cast, were, places, (n) => score(this.cast[n]!, n, day, dark, this.regional, this.peaks[n]!));
    for (const p of on) if (!stars.includes(p.star)) p.b.leaving = true;
    for (const star of stars) {
      if (were.includes(star)) continue;
      const b = new Insect(star.s, this.cast[star.s]!, true, cold, 1, s.h > s.w);
      b.ink = 1;
      const label = make('button', calledOn(this.cast[star.s]!.name, day), 'tag beside');
      label.onclick = () => this.meet(star.s);
      $('tags').append(label);
      this.list.push({ star, b, label, air: 0, x: 0, y: 0, name: null });
    }
  }

  /** Where they and their names stand, for whatever is written on the map. */
  taken(): Taken[] {
    return this.list.flatMap(({ b, air, x, y, name }) => {
      if (b.leaving || air < 0.5) return [];
      const wide = Math.max(name?.wide ?? 0, 72);
      const last = y + 44 + (name?.tall ?? 17);
      const rows: Taken[] = [];
      for (let at = y - 24; at < last + 10; at += 20) rows.push({ x: x - wide / 2, y: at, wide });
      return rows;
    });
  }

  /** The one whose wings or name are at a point on the screen, if any. */
  under(x: number, y: number): number | null {
    const p = this.list.find((o) => !o.b.leaving && o.air > 0.5 && Math.abs(o.x - x) < 52 && y > o.y - 44 && y < o.y + 92);
    return p ? p.b.s : null;
  }

  draw(painter: Painter, s: Screen, time: number, night: number): void {
    if (!this.here) return;
    const { big } = this;
    // straight ahead, from where a metre is `big` pixels
    const z = S / big / unitsPerPixel(s, 1);
    painter.begin(cameraMatrix(FOV, s.w / s.h, 0.008, 10, { x: 0, y: 0, z, pitch: 0 }), night);
    for (const { b, air } of this.list) {
      const art = this.shelf.get(b.s, b.look);
      const alpha = b.opacity * air;
      if (art && alpha > 0) painter.draw(b.quads(art, time, false, this.still, HERE), 1, b.noise, alpha);
    }
  }
}
