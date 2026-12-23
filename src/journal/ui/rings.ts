// Rings on the map where a guess came true, from the day it did.
import type { Species } from '../art/species.ts';
import type { CameTrue } from '../data/journal.ts';
import { project } from '../gl/gl.ts';
import type { View } from '../view.ts';
import { $, make } from './dom.ts';

/** A stretch of the screen that is taken: from x, `wide` pixels on, on the line y. */
export interface Taken {
  x: number;
  y: number;
  wide: number;
}

export class Rings {
  private readonly note = make('span', 'a guess came true');
  private readonly rings: { el: HTMLButtonElement; f: CameTrue }[];
  constructor(found: readonly CameTrue[], cast: readonly Species[], open: (k: number) => void) {
    this.rings = found.map((f, k) => {
      const el = make('button', '', 'ring');
      el.setAttribute('aria-label', `A guess came true: ${cast[f.s]!.name}`);
      el.onclick = () => open(k);
      $('rings').append(el);
      return { el, f };
    });
  }
  /** Returns the places they take, for the towns' names to give way to. */
  place(v: View, day: number, show: boolean): Taken[] {
    const taken: Taken[] = [];
    const at: { x: number; y: number; el: HTMLElement }[] = [];
    for (const { el, f } of this.rings) {
      const on = show && day >= f.day;
      el.classList.toggle('on', on);
      el.disabled = !on;
      if (!on) continue;
      const { x, y } = project(v.camera, f.spot.x, 0, f.spot.z, v.w, v.h);
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
      taken.push({ x: x - 16, y, wide: 32 });
      at.push({ x, y, el });
    }
    // one of them says what they are: the first with nothing close below it
    const clear = at.find((a) => !at.some((b) => b !== a && Math.abs(b.x - a.x) < 84 && b.y > a.y - 12 && b.y < a.y + 52)) ?? at[0];
    if (clear) {
      if (this.note.parentElement !== clear.el) clear.el.append(this.note);
      taken.push({ x: clear.x - 62, y: clear.y + 24, wide: 124 });
    }
    return taken;
  }
}
