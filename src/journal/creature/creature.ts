// Gives the open insect its body. The meadow's drawing and the creature are one animal in one place: once an insect is open, Exo
// (exo/, a 3D engine of its own) is laid over the drawing, see-through, follows it as the camera moves, and lifts it off the page.
// There is no button for it: opening is the way in, and closing folds it flat again. Without it, whatever the reason, the drawing
// stays a drawing.
import { fileUrl } from '../../core/files.ts';
import { CAST } from '../art/species.ts';
import type { Look } from '../art/shelf.ts';
import type { Insect } from '../meadow/insect.ts';
import type { Exo, Resting } from './exo/exo.js';
import ready from './exo/index.json';
import shell from './shell.html?raw';
import { openProof } from '../ui/proof.ts';
import { LOW, SIZES, SPREAD, YOUNG } from './sizes.ts';

type Row = { folder: string; name: string; latin: string; atlas: number | null; credit: string; stage?: string; pass: boolean };
interface Body extends Row {
  size: number;
  low: number;
  mm: number;
}
/** Exo's names for the stages of a life, and the meadow's (art/life.ts). */
const STAGE: Readonly<Record<string, Look>> = { caterpillar: 'young2' };
const key = (s: number, look: Look) => `${s} ${look}`;
/** By species line in the cast and how it looks: its folder, and whose specimen it was drawn from. An animal that did not pass its
 *  accuracy check (`pass` in Exo's index) is left out and stays a drawing. */
const BODIES = new Map<string, Body>((ready as Row[]).flatMap((r) => {
  const atlas = r.atlas ?? (ready as Row[]).find((a) => a.latin === r.latin && a.atlas !== null)?.atlas ?? -1;
  const s = CAST.findIndex((c) => c.i === atlas);
  const look = r.stage ? STAGE[r.stage] : 'itself';
  if (s < 0 || !look || !r.pass) return [];
  const young = YOUNG[`${atlas} ${look}`];
  const [size, low, mm] = r.stage ? [young?.size, young?.low, young?.mm] : [SIZES[atlas], LOW[atlas], CAST[s]!.mm * (SPREAD[atlas] ?? 1)];
  return size ? [[key(s, look), { ...r, size, low: low ?? 0, mm: mm! }]] : [];
}));
const SHOW = 0.16; // s, each a little over #creature's in journal.css
const HIDE = 0.24;
const LIE = 180; // ms, for the drawing to spread its wings
const PATIENT = 9; // s that an insect waits to be turned before the card says its own
const AGAIN = 5; // s, before a download that failed is tried once more

/** fetch: on its way. in: laid over the drawing. up: alive, the drawing hidden. down: folding flat. out: fading off the drawing. */
type Stage = 'none' | 'fetch' | 'in' | 'up' | 'down' | 'out';

export interface Meadowside {
  /** where the insect is drawn on the screen, and its length in pixels */
  place(b: Insect, look: Look): { x: number; y: number; length: number };
  inked(b: Insect): boolean;
  /** is it still in the meadow? */
  here(b: Insect): boolean;
  /** close the insect. `wheel`: a wheel did it, and may still be turning */
  close(wheel?: boolean): void;
  /** a tap that missed it */
  tap(x: number, y: number): void;
  /** two fingers drawing the meadow back in: how far (1: not at all), and whether they have let go */
  pinchOut(share: number, x: number, y: number, done: boolean): void;
  /** the canvas under such fingers is going away, or has begun anew: they count as let go */
  letGo(): void;
  /** `deep` has changed */
  dived(deep: boolean): void;
}

/** A finger that lands on a button but goes on to drag or pinch means the insect under it: from then on it is the canvas's. */
function handOver(button: HTMLElement, canvas: HTMLCanvasElement): void {
  let from: PointerEvent | null = null;
  button.onpointerdown = (e) => (from = e);
  button.onpointermove = (e) => {
    if (!from || e.pointerId !== from.pointerId || Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) < 9) return;
    from = null;
    canvas.dispatchEvent(new PointerEvent('pointerdown', e)); // it takes hold of the finger itself
  };
  button.onpointerup = button.onpointercancel = () => (from = null);
}

export class Creature {
  /** alive on the screen: it comes first, the meadow behind it may move at half speed */
  up = false;
  /** so close that it covers the meadow, which can rest */
  deep = false;
  private stage: Stage = 'none';
  private held: Insect | null = null;
  /** the stage of its life that has the body */
  private look: Look = 'itself';
  private failed: Insect | null = null;
  private since = 0;
  private wait = 0;
  /** the visitor knows that an insect turns */
  private turned = false;
  /** asked back to the whole animal; a finger on the way does not stop it */
  private outward = false;
  /** the part of the screen that is free for it, measured now and then */
  private room = { top: 0, bottom: 0, width: 0, measured: -9 };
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
  has = (s: number, look: Look = 'itself') => !this.never && BODIES.has(key(s, look));

  /** Whose evidence sheet belongs to it, whether or not this browser can draw its body. */
  sheetOf(s: number, look: Look): { name: string; folder: string } | null {
    const body = BODIES.get(key(s, look));
    return body ? { name: look === 'itself' ? CAST[s]!.name : body.name, folder: body.folder } : null;
  }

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
    const EXO_PLANS = {
      jointed: () => import('./exo/jointed.js'),
      beetle: () => import('./exo/beetle.js'),
      crawler: () => import('./exo/crawler.js'),
      jumper: () => import('./exo/jumper.js'),
    };
    Object.assign(globalThis, { EXO_PLANS });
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
      hover: false, // a mouse calls it with a press; resting would, but that is untried over the meadow
      url: (path) => fileUrl(`journal/exo/${path}`),
      onLeave: () => this.side.close(true),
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
    this.side.letGo();
    this.rest();
    this.exo?.close();
    this.host?.shadowRoot?.querySelector('canvas')?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    this.host?.remove();
    this.exo = this.host = this.mounting = null;
  }
  /** The drawing is a drawing again. */
  private rest(): void {
    if (this.held) this.held.covered = this.held.lying = false;
    this.held = null;
    this.exo?.sleep();
    this.go('none');
    this.dive(false);
  }
  private go(stage: Stage): void {
    this.stage = stage;
    if (stage === 'none' || stage === 'down') document.body.classList.remove('turn-first');
    this.since = 0;
    this.up = stage === 'up';
    this.host?.classList.toggle('on', stage === 'in' || stage === 'up' || stage === 'down');
    this.host?.classList.toggle('up', stage === 'in' || stage === 'up'); // takes the fingers
  }
  private dive(deep: boolean): void {
    if (!deep) this.outward = false;
    if (deep === this.deep) return;
    this.deep = deep;
    this.side.dived(deep);
  }

  /** From its scales back to the whole animal. False when it is not that close. */
  back(): boolean {
    if (!this.deep) return false;
    this.outward = true;
    this.exo!.closer(undefined, undefined, 1);
    return true;
  }

  private resting(b: Insect): Resting {
    const at = this.side.place(b, this.look);
    const { size, low, mm } = BODIES.get(key(b.s, this.look))!;
    const length = at.length * size;
    const y = at.y + at.length * low;
    const half = ((mm * length) / 104) * 0.55;
    // the larger it is, the more it shrinks as it wakes, to spread its wings between the title and the card
    const { top, bottom, width } = this.room;
    const awake = this.exo?.S.life ?? 0;
    const fits = Math.min(1, width / 2 / half, (bottom - top) / 2 / half);
    const k = 1 + (fits - 1) * awake;
    const clear = Math.max(y, Math.min(top + half * fits, bottom - half * fits));
    const roam = Math.max(24, Math.min(width / 2, (bottom - top) / 2) - half * k - 45); // a walker keeps to the free part
    return { x: at.x, y: y + (clear - y) * awake, length: length * k, reach: half * k, roam, sway: Math.min(1, SIZES[0]! / size) };
  }

  private measure(): void {
    if (this.deep || performance.now() / 1000 - this.room.measured < 0.3) return;
    const card = document.getElementById('card')!.getBoundingClientRect(); // it has no box while it is hidden
    if (!card.width) return;
    const beside = card.left > innerWidth * 0.4; // on a wide, low screen
    const top = document.getElementById('w-where')!.getBoundingClientRect().bottom;
    const tight = !beside && card.top - top < 180; // "More" on a small phone: the insect needs the hint's line
    const bottom = beside ? card.bottom : card.top - (tight ? 6 : 38); // its hint has a line of its own
    this.room = { top, bottom, width: (beside ? card.left : innerWidth) - 20, measured: performance.now() / 1000 };
    this.host!.shadowRoot!.getElementById('hint')!.style.cssText = beside ? `right:${innerWidth - card.left}px;top:${card.bottom - 22}px` : tight ? 'display:none' : `top:${card.top - 38}px`;
  }

  private async bring(b: Insect, look: Look): Promise<void> {
    this.held = b;
    this.look = look;
    this.go('fetch');
    const mine = () => this.held === b && this.look === look && this.stage === 'fetch';
    const body = BODIES.get(key(b.s, look))!;
    try {
      this.failed = b; // until it has come
      this.wait = AGAIN;
      const exo = await this.mount();
      if (!mine()) return;
      b.lying = true;
      await new Promise((done) => setTimeout(done, LIE));
      if (!mine()) return;
      const came = await exo.enter({ species: body.folder, seen: this.side.inked(b), screen: this.resting(b) });
      this.side.letGo(); // it has forgotten the fingers that were on it
      if (!mine()) return this.stage === 'none' ? exo.sleep() : undefined; // closed meanwhile
      if (came === false) return this.rest();
      this.failed = null;
      exo.place(this.resting(b));
      exo.draw();
      const root = this.host!.shadowRoot!;
      const credit = root.getElementById('credit')!;
      credit.textContent = `Drawn from ${body.credit}`;
      const sheet = this.sheetOf(b.s, look)!;
      credit.onclick = () => void openProof(sheet.name, sheet.folder);
      handOver(credit, root.querySelector('canvas')!);
      this.awake = null;
      this.go('in');
    } catch (e) {
      console.warn(e);
      if (!mine()) return;
      this.rest();
    }
  }

  /** Every frame. `open`: the insect that should have a body now, if any, and the stage of its life. */
  step(dt: number, open: Insect | null, look: Look = 'itself'): void {
    this.since += dt;
    this.wait -= dt;
    const { held, exo } = this;
    if (this.stage === 'none') {
      if (open && (open !== this.failed || this.wait < 0)) void this.bring(open, look);
      return;
    }
    const want = look === this.look ? open : null; // grown meanwhile: one body goes before the other comes
    if (this.stage === 'fetch') {
      if (want === held) return;
      this.failed = null; // it did not fail, it was closed
      return this.rest();
    }
    if (!held || !exo) return;
    if (!this.side.here(held)) return this.rest();
    this.measure();
    exo.place(this.resting(held));
    // one thing asked at a time: turn it (if it is alive), then live its year (on the card), then the rest
    const { S } = exo;
    if (this.turned) S.done.turn = true;
    this.turned = S.done.turn === true;
    const ask = S.seen && !this.turned && (this.stage === 'in' || (this.stage === 'up' && this.since < PATIENT));
    document.body.classList.toggle('turn-first', ask);
    this.host!.classList.toggle('hush', !ask && !document.getElementById('c-life')!.hidden);
    if (held === want) this.say(held, (exo.S.seen = this.side.inked(held)));
    if (this.stage === 'in' && this.since > SHOW) {
      held.covered = true;
      this.go('up');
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
    if (this.stage === 'out' && this.since > HIDE) return this.rest();
    if (this.stage !== 'up') return;
    if (this.outward && !exo.S.goal) exo.closer(undefined, undefined, 1);
    this.dive(exo.S.Z > (this.deep ? 1.15 : 1.35));
  }
  private awake: boolean | null = null;
  /** What the canvas is, for those who cannot see it. Not photographed near here lately, it is a drawing that lies still. */
  private say(b: Insect, awake: boolean): void {
    if (awake === this.awake) return;
    this.awake = awake;
    const name = this.look === 'itself' ? b.sp.name : BODIES.get(key(b.s, this.look))!.name;
    const canvas = this.host!.shadowRoot!.querySelector('canvas')!;
    canvas.classList.toggle('still', !awake);
    canvas.setAttribute('aria-label', awake ? `${name}, in three dimensions. Drag or use the arrow keys to turn it, plus and minus to look closer.` : `${name}, a pencil drawing. Plus and minus to look closer.`);
  }

  private key(e: KeyboardEvent): void {
    const { exo } = this;
    if (!exo || this.stage !== 'up' || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') || document.activeElement?.id === 'ribbon') return;
    const turn = { ArrowLeft: [0, -2.4, 0], ArrowRight: [0, 2.4, 0], ArrowUp: [-2.4, 0, 0], ArrowDown: [2.4, 0, 0] }[e.key];
    const zoom = exo.S.goal?.z ?? exo.S.Z;
    if (turn) {
      exo.S.spin = turn;
      this.turned = true;
    } else if (e.key === '+' || e.key === '=') {
      // about the point that brings its middle to the middle of the screen
      const more = (zoom * 1.6) / exo.S.Z;
      const at = this.resting(this.held!);
      const about = (middle: number, screen: number) => (middle * more - screen / 2) / (more - 1);
      exo.closer(about(at.x + exo.S.o[0]!, innerWidth), about(at.y + exo.S.o[1]!, innerHeight), zoom * 1.6);
    }
    else if (e.key === '-') zoom > 1.05 ? exo.closer(undefined, undefined, zoom / 1.6) : this.side.close();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}
