// The last step of the zoom: the insect in three dimensions. Exo draws it (exo/, taken in unedited); this lays it over the same
// spot at the same size, and hands the day back on the way out. Nothing of it is downloaded before the first insect is picked up.
import { fileUrl } from '../../core/files.ts';
import { CAST } from '../art/species.ts';
import { clampDay } from '../rules/season.ts';
import type { State } from '../state.ts';
import ready from './exo/index.json';
import type { Exo } from './exo/exo.js';
import shell from './shell.html?raw';
import { SIZES } from './sizes.ts';

const FADE = 380; // ms, as in shell.html
/** By species line in the cast: its folder and whose specimen it was drawn from. */
const BODIES = new Map(ready.flatMap((r) => {
  const s = CAST.findIndex((c) => c.i === r.atlas);
  return s < 0 || !SIZES[r.atlas] ? [] : [[s, { ...r, size: SIZES[r.atlas]! }] as const];
}));

export interface PickedUp {
  /** where the insect is on the screen, and how long, pixels */
  x: number;
  y: number;
  length: number;
  place: string;
  /** the days of the year it was photographed nearby */
  days: Uint16Array;
}

export class Creature {
  /** on screen, or on its way */
  open = false;
  /** hides the meadow completely, which can stop drawing */
  covers = false;
  /** called with the day it was left on */
  returned: (day: number) => void = () => {};
  /** called once it is on screen */
  arrived: () => void = () => {};
  /** called when it could not be fetched or drawn */
  failed: () => void = () => {};
  private readonly meta: { year: number; last_day: number };
  private readonly state: () => State;
  private host: HTMLElement | null = null;
  private exo: Exo | null = null;

  constructor(meta: { year: number; last_day: number }, state: () => State) {
    this.meta = meta;
    this.state = state;
  }
  has = (s: number) => BODIES.has(s);

  private async mount(): Promise<Exo> {
    if (this.exo) return this.exo;
    // other body plans than a butterfly's, each fetched with the first animal that has it
    Object.assign(globalThis, { EXO_PLANS: { jointed: () => import('./exo/jointed.js') } });
    const { mount } = await import('./exo/exo.js');
    const host = document.createElement('div');
    host.id = 'creature';
    const root = host.attachShadow({ mode: 'open' }); // its own styles and ids: neither page can disturb the other
    root.innerHTML = shell; // our own file, fixed at build time
    document.body.append(host);
    try {
      this.exo = this.start(mount, host, root);
    } catch (e) {
      host.remove();
      throw e;
    }
    this.host = host;
    root.querySelector<HTMLElement>('#back')!.onclick = () => this.leave();
    return this.exo;
  }
  private start(mount: typeof import('./exo/exo.js').mount, host: HTMLElement, root: ShadowRoot): Exo {
    const exo = mount({
      canvas: root.querySelector('canvas')!,
      root,
      embedded: true,
      url: (path) => fileUrl(`journal/exo/${path}`),
      onLeave: (day) => this.close(day),
    });
    if (!exo) throw new Error(`${host.id}: no second WebGL2`);
    return exo;
  }
  /** Back to the meadow, as its own arrow does. False when it is not up (still loading, or on its way out already). */
  leave(): boolean {
    if (!this.host?.classList.contains('on')) return false;
    this.exo?.leave();
    return true;
  }

  /**
   * Take it down whole: its loop, its graphics context and its canvas. Hidden but kept, it would hold a second set of screen-sized
   * pictures for the rest of the visit, more than a phone has room for once the page is left as well.
   * Also called when the page is being left, whatever it is in the middle of.
   */
  drop(): void {
    this.exo?.close();
    this.host?.shadowRoot?.querySelector('canvas')?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    this.host?.remove();
    this.exo = this.host = null;
  }

  async enter(s: number, at: PickedUp): Promise<void> {
    const body = BODIES.get(s);
    if (!body || this.open) return;
    this.open = true;
    document.body.classList.add('lifting');
    try {
      const exo = await this.mount();
      const per = new Array<number>(366).fill(0);
      for (const d of at.days) per[d]!++;
      const root = this.host!.shadowRoot!;
      root.querySelector('small')!.textContent = `Drawn from ${body.credit}. Sightings: iNaturalist.`;
      root.querySelector('canvas')!.setAttribute('aria-label', `${CAST[s]!.name} in three dimensions. Drag to turn it, hold still to call it to your finger, pinch to look closer.`);
      const came = await exo.enter({
        species: body.folder, per, day: Math.round(this.state().day), last: this.meta.last_day, year: this.meta.year, place: at.place,
        screen: { x: at.x, y: at.y, length: at.length * body.size },
      });
      if (came === false || this.state().insect !== s) return this.close(this.state().day); // closed while it loaded
      this.host!.classList.add('on');
      this.arrived();
      root.querySelector<HTMLElement>('#back')!.focus({ preventScroll: true });
      setTimeout(() => {
        this.covers = this.open && !exo.S.leaving;
      }, FADE + 40);
    } catch (e) {
      console.error(e);
      this.open = false;
      this.drop();
      this.failed();
    } finally {
      document.body.classList.remove('lifting');
    }
  }

  private close(day: number): void {
    this.covers = false;
    this.returned(clampDay(day));
    this.host?.classList.remove('on');
    setTimeout(() => {
      this.drop();
      this.open = false;
    }, FADE);
  }
}
addEventListener(
  'keydown',
  (e) => {
    const host = document.querySelector('#creature.on');
    if (e.key === 'Escape' && host) {
      e.stopImmediatePropagation();
      host.shadowRoot!.querySelector<HTMLElement>('#back')!.click();
    }
  },
  true,
);
