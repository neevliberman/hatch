// Names on the drawing: towns on the map, insects in the meadow. Real page elements, so they stay sharp and can be tapped, read
// aloud and reached with the keyboard.
import type { BaseMap } from '../map/ground.ts';
import type { Species } from '../art/species.ts';
import type { Insect } from '../meadow/insect.ts';
import type { Scene } from '../meadow/scene.ts';
import { project } from '../gl/gl.ts';
import { xOf, zOf } from '../rules/space.ts';
import type { View } from '../view.ts';
import { COLD } from '../rules/season.ts';
import { calledOn } from '../rules/winter.ts';
import { $, make } from './dom.ts';
import type { Taken } from './rings.ts';

const move = (el: HTMLElement, x: number, y: number, more = '') => {
  el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${more}`;
};

/** Suburbs that crowd a bigger neighbour. */
const LEFT_OUT = /St\. Paul|Warren|Sterling|Independence|Naperville|Joliet|Aurora/;

export class TownLabels {
  private readonly box = $('cities');
  private readonly towns: { el: HTMLElement; x: number; z: number; wide: number }[];
  constructor(cities: BaseMap['cities']) {
    this.towns = cities
      .filter(([name]) => !LEFT_OUT.test(name))
      .map(([name, lng, lat]) => {
        const el = make('span', name, 'city');
        this.box.append(el);
        return { el, x: xOf(lng), z: zOf(lat), wide: 8 + 6.7 * name.length };
      });
  }
  /** `before`: places already spoken for. `faint`: by night, when the glows matter more. `foot`: where
   *  the note starts. */
  place(v: View, before: readonly Taken[], faint: boolean, foot: number): void {
    const show = v.dive < 0.05 && v.R > 2 && v.drawn === 1;
    this.box.style.opacity = show ? (faint ? '0.45' : '1') : '0';
    if (!show) return;
    const most = v.R > 22 ? 6 : v.R > 12 ? 14 : 40;
    const taken = [...before];
    this.towns.forEach((t, k) => {
      const { x, y } = project(v.camera, t.x, 0, t.z, v.w, v.h);
      const on =
        k < most && x > 0 && x + t.wide < v.w && y > 90 && y < foot - 12 &&
        !taken.some((o) => x < o.x + o.wide && o.x < x + t.wide && Math.abs(o.y - y) < 20);
      if (on) taken.push({ x, y, wide: t.wide });
      t.el.style.opacity = on ? '1' : '0';
      move(t.el, x, y);
    });
  }
}

export class InsectLabels {
  private readonly box = $('tags');
  /** the insect whose name takes the keyboard's place once it is back: the one just put down */
  focusOn: number | null = null;
  private readonly made = new Map<Insect, HTMLButtonElement>();
  private readonly cast: readonly Species[];
  private readonly look: (s: number) => void;
  constructor(cast: readonly Species[], look: (s: number) => void) {
    this.cast = cast;
    this.look = look;
  }
  /** The small line under a name, and whether it is news. */
  private under(scene: Scene, s: number, day: number): [text: string, news: boolean] {
    const hit = scene.open!.found.get(s);
    if (scene.isYours(s)) return ['you saw it', true];
    if (hit && !scene.unseen(s, day)) return [`first here, ${hit.date.replaceAll(' ', '\u00a0')}`, true];
    if (day >= COLD && !hit) return ['', false];
    if (scene.unseen(s, day)) return ['never recorded here', true];
    const n = scene.photosLately(s, day);
    return [n ? `${n.toLocaleString('en-US')} photo${n > 1 ? 's' : ''}` : '', false];
  }
  place(scene: Scene, v: View, day: number, portrait: boolean): void {
    for (const [b, el] of this.made)
      if (!scene.insects.includes(b)) {
        el.remove();
        this.made.delete(b);
      }
    if (!scene.open || !scene.grid) return;
    this.box.style.setProperty('--column', `${Math.round(scene.grid.column - 6)}px`);
    for (const b of scene.insects) {
      let el = this.made.get(b);
      if (!el) {
        el = make('button', calledOn(this.cast[b.s]!.name, day), 'tag');
        el.onclick = () => this.look(b.s);
        this.box.append(el);
        this.made.set(b, el);
      }
      const on = v.dive > 0.92 && !b.leaving && b.life > 0.6 && !portrait;
      el.classList.toggle('on', on);
      el.disabled = !on;
      if (on && b.s === this.focusOn) {
        this.focusOn = null;
        el.focus({ preventScroll: true });
      }
      if (!on || !b.at) continue;
      el.classList.toggle('pencil', !scene.inked(b.s, day));
      const [under, news] = this.under(scene, b.s, day);
      el.classList.toggle('first', news);
      if ((el.dataset.n ?? '') !== under) {
        if (under) el.dataset.n = under;
        else delete el.dataset.n;
      }
      const p = scene.onScreen(b.at[0], b.at[1] - (b.flying ? 0.185 : 0.16) * scene.grid.size - 0.025, 0, v);
      move(el, p.x, p.y, ' translate(-50%,-22%)');
    }
  }
}
