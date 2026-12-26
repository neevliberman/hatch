// The sun over the meadow. It stands at its hour on a low arc across the top of the page, and is dragged along it; past the evening it is the
// moon. A tap still turns day to night and back, and the arrow keys move it by half an hour. Anywhere else it is the button in the corner.
import { clockAt, DAWN, MIDNIGHTISH, NEXT_DAWN, NOONISH } from '../rules/hour.ts';
import { clamp } from '../rules/maths.ts';
import { $, say } from './dom.ts';

interface Shown {
  /** there is an hour to choose: a meadow, not in winter, and no insect in front of it */
  on: boolean;
  hour: number | null;
  night: boolean;
  /** what the air was like, in words */
  air: string;
  /** nobody has moved it yet */
  fresh: boolean;
}
const HALF = 23; // pixels, of the drawing
const SLOP = 5; // pixels a finger may move and still have tapped
const LONG = NEXT_DAWN - DAWN;

export class Sundial {
  private readonly button = $<HTMLButtonElement>('sun');
  private readonly clock = $('clock');
  private readonly arc = $<HTMLElement>('arc');
  private shown: Shown = { on: false, hour: null, night: false, air: '', fresh: true };
  private from: { x: number; at: number; moved: boolean } | null = null;
  private dragged = false;

  constructor(turn: () => void, move: (hour: number) => void) {
    const { button } = this;
    button.addEventListener('pointerdown', (e) => {
      if (!this.shown.on || e.button) return;
      this.dragged = false;
      this.from = { x: e.clientX, at: this.x(this.hour), moved: false };
      button.setPointerCapture(e.pointerId);
    });
    button.addEventListener('pointermove', (e) => {
      const { from } = this;
      if (!from) return;
      if (!from.moved && Math.abs(e.clientX - from.x) < SLOP) return;
      from.moved = this.dragged = true;
      document.body.classList.add('sunning');
      const [x0, x1] = this.ends();
      move(DAWN + LONG * clamp((from.at + e.clientX - from.x - x0) / (x1 - x0)));
    });
    const drop = () => {
      this.from = null;
      document.body.classList.remove('sunning');
    };
    button.addEventListener('pointerup', drop);
    button.addEventListener('pointercancel', drop);
    button.addEventListener('click', (e) => {
      if (this.dragged && e.detail) return void (this.dragged = false); // the end of a drag is no tap
      turn();
    });
    button.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: -0.5, ArrowRight: 0.5 }[e.key];
      if (!by || !this.shown.on) return;
      e.preventDefault();
      e.stopPropagation(); // these keys also turn the season
      move(clamp(Math.round(this.hour * 2) / 2 + by, DAWN, NEXT_DAWN));
    });
  }

  private get hour(): number {
    return this.shown.hour ?? (this.shown.night ? MIDNIGHTISH : NOONISH);
  }
  /** The middle of the disk at both ends of its way, pixels: between the arrow and the ear, and no wider than a hand can sweep. */
  private ends(): [number, number] {
    const wide = Math.min(innerWidth - 168, 620);
    const left = innerWidth < 700 ? 72 : (innerWidth - wide) / 2;
    return [left, left + wide];
  }
  private x(hour: number): number {
    const [x0, x1] = this.ends();
    return x0 + ((x1 - x0) * (hour - DAWN)) / LONG;
  }
  private dip = () => (innerWidth < 700 ? 13 : 26);
  private y = (hour: number) => this.dip() * (1 - Math.sin((Math.PI * (hour - DAWN)) / LONG));

  show(now: Shown): void {
    this.shown = now;
    const { button, clock, arc } = this;
    const { on, hour } = now;
    document.body.classList.toggle('dial', on);
    button.classList.toggle('veiled', on && !now.night && /rain|cloudy/.test(now.air));
    clock.hidden = !on || (hour === null && !now.fresh);
    const home = button.offsetLeft + (button.offsetParent as HTMLElement).offsetLeft + button.offsetWidth / 2;
    const [x, y] = [this.x(this.hour), this.y(this.hour)];
    button.style.transform = on ? `translate(${(x - home).toFixed(1)}px, ${y.toFixed(1)}px)` : '';
    if (!on) return;
    say(clock.firstElementChild as HTMLElement, hour === null ? 'Drag the sun' : clockAt(hour));
    say(clock.lastElementChild as HTMLElement, hour === null ? '' : now.air);
    const right = x < innerWidth / 2;
    clock.classList.toggle('left', !right);
    const w = clock.hidden ? 0 : clock.offsetWidth + 9;
    const free = right ? [x - HALF - 4, x + HALF + w] : [x - HALF - w, x + HALF + 4]; // nothing runs through the sun or the words
    clock.style.transform = `translate(${(right ? x + HALF + 5 : x - HALF - 5).toFixed(1)}px, ${y.toFixed(1)}px)`;
    const [x0, x1] = this.ends();
    let d = '';
    for (let to = x0, pen = 'M'; to <= x1; to += 3) {
      if (to > free[0]! && to < free[1]!) pen = 'M';
      else {
        d += `${pen}${(to - x0).toFixed(1)} ${(this.dip() * (1 - Math.sin((Math.PI * (to - x0)) / (x1 - x0))) + 1).toFixed(1)}`;
        pen = 'L';
      }
    }
    arc.style.left = `${x0}px`;
    arc.setAttribute('width', String(x1 - x0));
    arc.firstElementChild!.setAttribute('d', d);
  }
}
