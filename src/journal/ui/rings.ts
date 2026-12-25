// Marks on the map: by day a ring where a prediction came true, from the day it did; by night a glow where radar saw insects rise.
import type { Species } from '../art/species.ts';
import type { CameTrue } from '../data/journal.ts';
import { project } from '../gl/gl.ts';
import type { Night } from '../map/nights.ts';
import type { View } from '../view.ts';
import { $, make } from './dom.ts';

/** A stretch of the screen that is taken: from x, `wide` pixels on, on the line y. */
export interface Taken {
  x: number;
  y: number;
  wide: number;
}

export class Rings {
  private readonly rings: { el: HTMLButtonElement; f: CameTrue }[];
  constructor(found: readonly CameTrue[], cast: readonly Species[], open: (k: number) => void) {
    this.rings = found.map((f, k) => {
      const el = make('button', '', 'ring');
      el.setAttribute('aria-label', `A prediction that came true: ${cast[f.s]!.name}`);
      el.onclick = () => open(k);
      $('rings').append(el);
      return { el, f };
    });
  }
  /** Returns the places they take, for the towns' names to give way to. */
  place(v: View, day: number, show: boolean): Taken[] {
    const taken: Taken[] = [];
    for (const { el, f } of this.rings) {
      const on = show && f.by(day);
      el.classList.toggle('on', on);
      el.disabled = !on;
      if (!on) continue;
      const { x, y } = project(v.camera, f.spot.x, 0, f.spot.z, v.w, v.h);
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
      taken.push({ x: x - 16, y, wide: 32 });
    }
    return taken;
  }
}

export class Glows {
  private readonly made = new Map<Night, HTMLButtonElement>();
  private readonly open: (n: Night) => void;
  constructor(open: (n: Night) => void) {
    this.open = open;
  }
  place(v: View, nights: readonly Night[], show: boolean): Taken[] {
    const taken: Taken[] = [];
    for (const n of nights) {
      let el = this.made.get(n);
      if (!el) {
        el = make('button', `Mayflies, ${n.evening.year}`, 'glow');
        el.onclick = () => this.open(n);
        $('glows').append(el);
        this.made.set(n, el);
      }
      el.classList.toggle('on', show);
      el.disabled = !show;
      if (!show) continue;
      const { x, y } = project(v.camera, n.spot.x, 0, n.spot.z, v.w, v.h);
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-31px)`;
      taken.push({ x: x - 52, y: y - 18, wide: 104 }, { x: x - 16, y, wide: 32 });
    }
    return taken;
  }
}
