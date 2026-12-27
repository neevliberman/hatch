// Names on the drawing: towns on the map, insects in the meadow. Real page elements, so they stay sharp and can be tapped, read
// aloud and reached with the keyboard.
import type { BaseMap } from '../map/ground.ts';
import type { Species } from '../art/species.ts';
import type { Insect } from '../meadow/insect.ts';
import type { Scene } from '../meadow/scene.ts';
import { project } from '../gl/gl.ts';
import { clamp } from '../rules/maths.ts';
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
  /** where the towns' names stood when last placed */
  taken: readonly Taken[] = [];
  private readonly towns: { el: HTMLElement; x: number; z: number; wide: number }[];
  constructor(cities: BaseMap['cities']) {
    this.towns = cities
      .filter(([name]) => !LEFT_OUT.test(name))
      .map(([name, lng, lat]) => {
        const el = make('span', name, 'city');
        this.box.append(el);
        return { el, x: xOf(lng), z: zOf(lat), wide: 8 + 8.3 * name.length };
      });
  }
  /** `before`: places already spoken for. `faint`: by night, when the glows matter more. `foot`: where
   *  the note starts. */
  place(v: View, before: readonly Taken[], faint: boolean, foot: number): void {
    const show = v.dive < 0.05 && v.R > 2 && v.drawn === 1;
    this.box.style.opacity = show ? (faint ? '0.65' : '1') : '0';
    if (!show) return;
    const most = v.R > 22 ? 6 : v.R > 12 ? 14 : 40;
    const taken = [...before];
    const written: Taken[] = [];
    const larger = v.w >= 1600 && v.h >= 900 ? 1.16 : 1; // the type on a large monitor (journal.css)
    this.towns.forEach((town, k) => {
      const t = { ...town, wide: town.wide * larger };
      const { x, y } = project(v.camera, t.x, 0, t.z, v.w, v.h);
      const on =
        k < most && x > 0 && x + t.wide < v.w && y > 24 && !(y < 64 && x + t.wide > v.w - 104) && y < foot - 14 &&
        !taken.some((o) => x < o.x + o.wide && o.x < x + t.wide && Math.abs(o.y - y) < 22);
      if (on) {
        taken.push({ x, y, wide: t.wide });
        written.push({ x, y, wide: t.wide });
      }
      t.el.style.opacity = on ? '1' : '0';
      move(t.el, x, y);
    });
    this.taken = written;
  }
}

/** The names of the plants one insect needs, each with how often it was photographed nearby. */
export class PlantLabels {
  private readonly made = new Map<string, HTMLElement>();
  /** `told`: a plant's name, and how many photos; null when the meadow is not about that. */
  place(scene: Scene, v: View, told: ReadonlyMap<string, { name: string; photos: number }> | null): void {
    const here = new Set<string>();
    if (told && scene.stage && scene.open && v.dive > 0.92)
      for (const { kind, seat, x, y } of scene.plantNames()) {
        const say = told.get(kind);
        if (!say) continue;
        here.add(kind);
        let el = this.made.get(kind);
        if (!el) {
          this.made.set(kind, (el = make('span', say.name, 'tag plant')));
          $('tags').append(el);
        }
        el.dataset.n = say.photos ? `${say.photos.toLocaleString('en-US')} photo${say.photos > 1 ? 's' : ''}` : 'no photos';
        el.classList.toggle('pencil', !say.photos);
        el.style.maxWidth = `${seat.label}px`;
        const p = scene.onScreen(x, y, 0, v);
        move(el, p.x, p.y - 8, ' translate(-50%,-100%)');
      }
    for (const [kind, el] of this.made) el.classList.toggle('on', here.has(kind));
  }
}

export class InsectLabels {
  private readonly box = $('tags');
  /** the insect whose name takes the keyboard's place once it is back: the one just put down */
  focusOn: number | null = null;
  private readonly made = new Map<Insect, HTMLButtonElement>();
  private sizes = new WeakMap<Insect, { w: number; h: number }>();
  private written = new Set<Insect>();
  private readonly cast: readonly Species[];
  private readonly look: (s: number) => void;
  constructor(cast: readonly Species[], look: (s: number) => void) {
    this.cast = cast;
    this.look = look;
    // names measured before their typeface was here are measured again
    document.fonts.addEventListener('loadingdone', () => (this.sizes = new WeakMap()));
  }
  /** The small line under a name, and whether nobody has ever recorded it here. */
  private under(scene: Scene, s: number, day: number): [text: string, news: boolean] {
    const hit = scene.open!.found.get(s);
    if (scene.isYours(s)) return ['you saw it', false];
    if (hit && !scene.unseen(s, day)) return [`first here ${hit.date.replaceAll(' ', '\u00a0')}`, false];
    return ['', day < COLD && scene.unseen(s, day)];
  }
  place(scene: Scene, v: View, day: number, portrait: boolean): void {
    for (const [b, el] of this.made)
      if (!scene.insects.includes(b)) {
        el.remove();
        this.made.delete(b);
      }
    if (!scene.open || !scene.stage) return;
    const low: { el: HTMLElement; x: number; y: number; b: Insect }[] = [];
    for (const b of scene.insects) {
      let el = this.made.get(b);
      if (!el) {
        el = make('button', calledOn(this.cast[b.s]!.name, day), b.bed ? 'tag bed' : 'tag');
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
      const [under, never] = this.under(scene, b.s, day);
      el.classList.toggle('first', never);
      if ((el.dataset.n ?? '') !== under) {
        if (under) el.dataset.n = under;
        else delete el.dataset.n;
      }
      const over = b.seat !== null && b.seat.on !== 'air'; // on a flower: its name stands over it
      if (b.seat) el.style.maxWidth = `${b.seat.label}px`;
      const below = b.bed ? b.bed.name + b.bed.hang - 0.005 : (over ? -b.high : -b.low) + (over ? -5 : 5) / scene.stage.px;
      const p = scene.onScreen(b.at[0], b.at[1] - below, 0, v);
      move(el, p.x, p.y, ` translate(-50%,${b.bed ? '-8%' : over ? 'calc(-100% + 6px)' : '-6px'})`);
      if (b.bed) low.push({ el, ...p, b });
    }
    this.sortOut(low, v);
  }
  /** In the winter scene names can run into each other: the one nearer the middle is written, and the other waits. */
  private sortOut(all: { el: HTMLElement; x: number; y: number; b: Insect }[], v: View): void {
    const told: { x: number; y: number; w: number; h: number }[] = [];
    // one that is written keeps a little ahead of the others, so that they do not flicker
    const far = (o: { x: number; y: number; b: Insect }) => Math.hypot(o.x - v.w / 2, o.y - v.foot / 2) - (this.written.has(o.b) ? 40 : 0);
    const now = new Set<Insect>();
    for (const { el, x: middle, y, b } of all.map((o) => ({ ...o, far: far(o) })).sort((a, c) => a.far - c.far)) {
      let size = this.sizes.get(b);
      if (!size?.w) this.sizes.set(b, (size = { w: el.offsetWidth - 6, h: el.offsetHeight - 12 }));
      const { w, h } = size;
      // at the edge of the page a name moves in a little, rather than not be there
      const x = clamp(middle, Math.min(middle + w * 0.4, w / 2 + 6), Math.max(middle - w * 0.4, v.w - w / 2 - 6));
      if (x !== middle) move(el, x, y, ' translate(-50%,-8%)');
      const shows = x - w / 2 > 3 && x + w / 2 < v.w - 3 && y > 4 && y + h < v.foot - 2 && !(y < 48 && (x + w / 2 > v.w - 104 || x - w / 2 < 56));
      const free = shows && !told.some((o) => Math.abs(o.x - x) < (o.w + w) / 2 && y < o.y + o.h && y + h > o.y);
      if (free) {
        told.push({ x, y, w, h });
        now.add(b);
      }
      el.classList.toggle('waits', !free);
    }
    this.written = now;
  }
}
