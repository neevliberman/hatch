// The rough areas to search for one at-risk insect, circled on the map as you would on paper. The circles keep their true size.
import type { AtRisk } from '../data/risk.ts';
import { project } from '../gl/gl.ts';
import { placeName, type Town, xOf, zOf } from '../rules/space.ts';
import { unitsPerPixel } from '../rules/zoom.ts';
import type { View } from '../view.ts';
import { $, make } from './dom.ts';

const WIDE = 0.47; // map units: about 45 km
const NEAR = 34; // pixels: small ones are still easy to hit

export class Areas {
  /** the one the note is about */
  told: number | null = null;
  private of: AtRisk | null = null;
  private marks: { el: HTMLButtonElement; lng: number; lat: number; x: number; y: number }[] = [];
  private readonly towns: readonly Town[];
  private readonly change: () => void;
  /** `change`: another one is told about */
  constructor(towns: readonly Town[], change: () => void) {
    this.towns = towns;
    this.change = change;
  }

  show(o: AtRisk | null): void {
    if (o === this.of) return;
    this.of = o;
    this.told = null;
    for (const m of this.marks) m.el.remove();
    this.marks = (o?.areas ?? []).map(([lng, lat, year], k, all) => {
      const el = make('button', '', 'area');
      el.style.setProperty('--k', (1 - (0.75 * k) / Math.max(9, all.length)).toFixed(2));
      el.style.setProperty('--turn', `${(k * 47) % 360}deg`);
      if (year) el.append(make('span', String(year)));
      el.setAttribute('aria-label', `Area ${k + 1}, ${placeName(this.towns, xOf(lng), zOf(lat))}`);
      el.onclick = () => this.tell(k);
      $('areas').append(el);
      return { el, lng, lat, x: 0, y: 0 };
    });
  }
  private tell(k: number | null): void {
    this.told = this.told === k ? null : k;
    this.marks.forEach(({ el }, i) => {
      el.classList.toggle('here', i === this.told);
      el.setAttribute('aria-pressed', String(i === this.told));
    });
    this.change();
  }
  /** A tap on the map: the nearest circle, or none of them any more. */
  tap(x: number, y: number): void {
    const far = this.marks.map((m) => Math.hypot(m.x - x, m.y - y));
    const k = far.indexOf(Math.min(...far));
    this.tell(k >= 0 && far[k]! < Math.max(NEAR, this.marks[k]!.el.offsetWidth / 2) ? k : null);
  }
  /** The circle nearest to a point on the screen, and where it is. */
  nearest(x: number, y: number): { k: number; x: number; y: number } {
    const far = this.marks.map((m) => Math.hypot(m.x - x, m.y - y));
    const k = far.indexOf(Math.min(...far));
    return { k, x: this.marks[k]!.x, y: this.marks[k]!.y };
  }
  at = (k: number) => ({ x: this.marks[k]!.x, y: this.marks[k]!.y });
  /** Which were searched: 'seen', signs were found there, 'looked', none. */
  mark(of: (k: number) => 'seen' | 'looked' | null): void {
    this.marks.forEach(({ el }, k) => {
      const m = of(k);
      el.classList.toggle('seen', m === 'seen');
      el.classList.toggle('looked', m === 'looked');
    });
  }
  place(v: View): void {
    const size = `${Math.max(20, WIDE / unitsPerPixel(v, v.R)).toFixed(1)}px`;
    for (const m of this.marks) {
      const { x, y } = project(v.camera, xOf(m.lng), 0, zOf(m.lat), v.w, v.h);
      [m.x, m.y] = [x, y];
      m.el.classList.toggle('on', v.dive < 0.05);
      m.el.style.width = m.el.style.height = size;
      m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    }
  }
}
