// Gives the open insect its body. The meadow's drawing and the creature are one animal in one place: once an insect is open, Exo
// (exo/, a 3D engine of its own) is laid over the drawing, see-through, follows it as the camera moves, and lifts it off the page.
// There is no button for it: opening is the way in, and closing folds it flat again. Without it, whatever the reason, the drawing
// stays a drawing.
import { fileUrl } from '../../core/files.ts';
import { CAST } from '../art/species.ts';
import type { Insect } from '../meadow/insect.ts';
import type { Exo, Resting } from './exo/exo.js';
import ready from './exo/index.json';
import shell from './shell.html?raw';
import { SIZES } from './sizes.ts';

/** By species line in the cast: its folder, and whose specimen it was drawn from. An animal that did not pass its accuracy check
 *  (`pass` in Exo's index) is left out and stays a drawing. */
const BODIES = new Map(ready.flatMap((r) => {
  const s = CAST.findIndex((c) => c.i === r.atlas);
  return s < 0 || !SIZES[r.atlas] || ('pass' in r && !r.pass) ? [] : [[s, { ...r, size: SIZES[r.atlas]! }] as const];
}));
const FADE = 0.24; // s, a little over #creature's in journal.css
const AGAIN = 5; // s, before a download that failed is tried once more

/** fetch: on its way. in: laid over the drawing. up: alive, the drawing hidden. down: folding flat. out: fading off the drawing. */
type Stage = 'none' | 'fetch' | 'in' | 'up' | 'down' | 'out';

export interface Meadowside {
  /** where the insect is drawn on the screen, and its length in pixels */
  place(b: Insect): { x: number; y: number; length: number };
  inked(b: Insect): boolean;
  /** is it still in the meadow? */
  here(b: Insect): boolean;
  /** close the insect */
  close(): void;
  /** a tap that missed it */
  tap(x: number, y: number): void;
  /** two fingers drawing the meadow back in: how far (1: not at all), and whether they have let go */
  pinchOut(share: number, x: number, y: number, done: boolean): void;
  /** `deep` has changed */
  dived(deep: boolean): void;
}

export class Creature {
  /** alive on the screen: it comes first, the meadow behind it may move at half speed */
  up = false;
  /** so close that it covers the meadow, which can rest */
  deep = false;
  private stage: Stage = 'none';
  private held: Insect | null = null;
  private failed: Insect | null = null;
  private since = 0;
  private wait = 0;
  private host: HTMLElement | null = null;
  private exo: Exo | null = null;
  private mounting: Promise<Exo> | null = null;
  /** counts the times it was taken down, so that nothing begun before finishes after */
  private visit = 0;
  /** this browser cannot draw it */
  private never = false;
  private readonly side: Meadowside;

  constructor(side: Meadowside) {
    this.side = side;
    addEventListener('keydown', (e) => this.key(e), true);
  }
  has = (s: number) => !this.never && BODIES.has(s);

  /** Fetch the engine and compile its shaders, before they are needed in the middle of an approach. */
  prepare(): void {
    if (this.never) return;
    this.mount().then((exo) => exo.warm(), () => {}); // asked for again when an insect is opened
  }
  private mount(): Promise<Exo> {
    const { visit } = this;
    this.mounting ??= this.start(visit).catch((e: unknown) => {
      if (visit === this.visit) this.drop();
      throw e;
    });
    return this.mounting;
  }
  private async start(visit: number): Promise<Exo> {
    // other body plans than a butterfly's, each fetched with the first animal that has it
    Object.assign(globalThis, { EXO_PLANS: { jointed: () => import('./exo/jointed.js') } });
    const { mount } = await import('./exo/exo.js');
    if (visit !== this.visit) throw new Error('left before the creature was ready');
    const host = document.createElement('div');
    host.id = 'creature';
    const root = host.attachShadow({ mode: 'open' }); // its own styles and ids: neither page can disturb the other
    root.innerHTML = shell; // our own file, fixed at build time
    document.getElementById('tags')!.after(host); // over the meadow, under the card, the season line and the title
    this.host = host;
    const exo = mount({
      canvas: root.querySelector('canvas')!,
      root,
      embedded: true,
      over: true,
      url: (path) => fileUrl(`journal/exo/${path}`),
      onLeave: () => this.side.close(),
      onOut: (share, x, y, done = false) => this.side.pinchOut(share, x, y, done),
      onTap: (x, y) => this.side.tap(x, y),
    });
    if (!exo) {
      this.never = true;
      throw new Error('no second WebGL2');
    }
    this.exo = exo;
    return exo;
  }

  /**
   * Take it down whole: its loop, its graphics context and its canvas. Hidden but kept, it would hold a second set of screen-sized
   * pictures, more than a phone has room for once the page is left as well. Called back on the map, and when the page is being left.
   */
  drop(): void {
    this.visit++;
    this.rest();
    this.exo?.close();
    this.host?.shadowRoot?.querySelector('canvas')?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    this.host?.remove();
    this.exo = this.host = this.mounting = null;
  }
  /** The drawing is a drawing again. */
  private rest(): void {
    if (this.held) this.held.covered = false;
    this.held = null;
    this.exo?.sleep();
    this.go('none');
    this.dive(false);
  }
  private go(stage: Stage): void {
    this.stage = stage;
    this.since = 0;
    this.up = stage === 'up';
    this.host?.classList.toggle('on', stage === 'in' || stage === 'up' || stage === 'down');
    this.host?.classList.toggle('up', stage === 'in' || stage === 'up'); // takes the fingers
  }
  private dive(deep: boolean): void {
    if (deep === this.deep) return;
    this.deep = deep;
    this.side.dived(deep);
  }

  /** From its scales back to the whole animal. False when it is not that close. */
  back(): boolean {
    if (!this.deep) return false;
    this.exo!.closer(undefined, undefined, 1);
    return true;
  }

  private resting(b: Insect): Resting {
    const at = this.side.place(b);
    const length = at.length * BODIES.get(b.s)!.size;
    return { ...at, length, reach: ((b.sp.mm * length) / 104) * 0.55 };
  }

  private async bring(b: Insect): Promise<void> {
    this.held = b;
    this.go('fetch');
    const mine = () => this.held === b && this.stage === 'fetch';
    const body = BODIES.get(b.s)!;
    try {
      const exo = await this.mount();
      if (!mine()) return;
      const came = await exo.enter({ species: body.folder, seen: this.side.inked(b), screen: this.resting(b) });
      if (!mine()) return this.stage === 'none' ? exo.sleep() : undefined; // closed meanwhile
      if (came === false) return this.rest();
      exo.place(this.resting(b));
      exo.draw();
      const root = this.host!.shadowRoot!;
      root.getElementById('credit')!.textContent = `Drawn from ${body.credit}`;
      root.querySelector('canvas')!.setAttribute('aria-label', `${b.sp.name}, in three dimensions. Drag or use the arrow keys to turn it, plus and minus to look closer.`);
      this.go('in');
    } catch (e) {
      console.warn(e);
      if (!mine()) return;
      this.rest();
      this.failed = b;
      this.wait = AGAIN;
    }
  }

  /** Every frame. `want`: the insect that should have a body now, if any. */
  step(dt: number, want: Insect | null): void {
    this.since += dt;
    this.wait -= dt;
    const { held, exo } = this;
    if (this.stage === 'none') {
      if (want && (want !== this.failed || this.wait < 0)) void this.bring(want);
      return;
    }
    if (this.stage === 'fetch') {
      if (want !== held) this.rest();
      return;
    }
    if (!held || !exo) return;
    if (!this.side.here(held)) return this.rest();
    exo.place(this.resting(held));
    if (held === want) exo.S.seen = this.side.inked(held);
    if (this.stage === 'in' && this.since > FADE) {
      held.covered = true;
      this.go('up');
      this.hintBesideCard();
    }
    if ((this.stage === 'in' || this.stage === 'up') && want !== held) {
      exo.leave();
      this.go('down');
      this.dive(false);
    }
    if (this.stage === 'down' && (exo.flat() || this.since > 1.2)) {
      held.covered = false;
      this.go('out');
    }
    if (this.stage === 'out' && this.since > FADE) return this.rest();
    if (this.stage === 'up') this.dive(exo.S.Z > (this.deep ? 1.15 : 1.35));
  }
  /** Its hint goes between the animal and its card. */
  private hintBesideCard(): void {
    const card = document.getElementById('card')!.getBoundingClientRect();
    const hint = this.host!.shadowRoot!.getElementById('hint')!;
    hint.style.cssText = card.left > innerWidth * 0.4 ? `right:${innerWidth - card.left}px;top:72px` : `top:${card.top - 38}px`;
  }

  private key(e: KeyboardEvent): void {
    const { exo } = this;
    if (!exo || this.stage !== 'up' || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') || document.activeElement?.id === 'ribbon') return;
    const turn = { ArrowLeft: [0, -2.4, 0], ArrowRight: [0, 2.4, 0], ArrowUp: [-2.4, 0, 0], ArrowDown: [2.4, 0, 0] }[e.key];
    const zoom = exo.S.goal?.z ?? exo.S.Z;
    if (turn) exo.S.spin = turn;
    else if (e.key === '+' || e.key === '=') exo.closer(undefined, undefined, zoom * 1.6);
    else if (e.key === '-') zoom > 1.05 ? exo.closer(undefined, undefined, zoom / 1.6) : this.side.close();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}
