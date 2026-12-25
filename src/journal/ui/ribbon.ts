// The season ribbon: pencil for what is expected through the year, ink for what was photographed up to the day shown. It is also the
// slider that sets the day. For an evening on radar it is that one evening long.
import { rgba } from '../art/pen.ts';
import { putSmall } from '../art/pictures.ts';
import type { Species } from '../art/species.ts';
import { gain, isDrag, isTap, tapped } from '../rules/line.ts';
import { clamp, lerp } from '../rules/maths.ts';
import { spread } from '../rules/waiting.ts';
import { dateOf, dayOf, FIRST_DAY, LAST_DAY, MONTHS, pigment } from '../rules/season.ts';

export interface Season {
  /** expected, [day, amount]; without it the pencil line follows the ink */
  expected: [day: number, amount: number][] | null;
  /** photos per week, week 0 first */
  photos: ArrayLike<number>;
  /** the ink's colour, #rrggbb; null: each date in the land's own */
  colour: string | null;
  /** on the night sky */
  pale: boolean;
  /** insects standing on their own dates, in ink once those have come */
  marks?: readonly { sp: Species; at: number; ink: boolean }[];
}
/** An evening on radar, for the same line. */
export interface OneEvening {
  /** how much the radar saw at each sweep, 0-1 */
  amounts: readonly number[];
  /** the sweep shown, with fractions */
  k: number;
  hours: readonly (readonly [hour: number, k: number])[];
  clock: string;
}
/** What the visitor does to the line. Shares are 0-1 along it. */
export interface Hands {
  /** taken hold of: whatever moved it stops. Says where it is. */
  grab(): number;
  drag(share: number): void;
  tap(share: number): void;
  nudge(days: number): void;
  drop(): void;
}
const [INK, PALE] = ['#29262c', '#f1efe6'];
/** --now by day and by night: the day shown and today's mark */
const [WARM, WARM_PALE] = ['#b04a1c', '#ffb27a'];
const MONTHS_UNDER = 25; // pixels under the line for their names
const EDGE = 14;
const LAST_WEEK = 48; // the data ends in mid December; a half-filled week would look like a fall

/** Photos per week from a list of days. */
export function byWeek(...lists: Uint16Array[]): Float32Array {
  const out = new Float32Array(53);
  for (const l of lists) for (const d of l) out[Math.floor(d / 7)]!++;
  return out;
}
export const cssColour = (rgb: readonly number[]) => `#${rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;

export class Ribbon {
  private readonly el: HTMLCanvasElement;
  private readonly year: number;
  private readonly today: number;
  /** where today's mark is, 0-1; an evening has none */
  private mark: number | null = null;

  /** held by a finger or the mouse: where it is, 0-1, and how the finger got there */
  private held: { id: number; share: number; x: number; from: number; at: number; since: number; speed: number; far: number } | null = null;

  constructor(el: HTMLCanvasElement, year: number, today: number, on: Hands) {
    this.el = el;
    this.year = year;
    this.today = today;
    const width = () => el.clientWidth - 2 * EDGE;
    const under = (e: PointerEvent) => clamp((e.clientX - el.getBoundingClientRect().left - EDGE) / width());
    const start = (e: PointerEvent) => {
      if (e.button || this.held) return; // the first finger has it
      el.setPointerCapture(e.pointerId);
      this.held = { id: e.pointerId, share: on.grab(), x: e.clientX, from: e.clientX, at: e.timeStamp, since: e.timeStamp, speed: 0, far: 0 };
      if (covers(e)) on.drag((this.held.share = under(e)));
    };
    // a mouse hides nothing: the handle goes right under it
    const covers = (e: PointerEvent) => e.pointerType === 'mouse';
    const move = (e: PointerEvent) => {
      const h = this.held;
      if (e.pointerId !== h?.id) return;
      const dx = e.clientX - h.x;
      h.far = Math.max(h.far, Math.abs(e.clientX - h.from));
      if (covers(e)) on.drag((h.share = under(e)));
      else if (isDrag(h.far)) {
        h.speed = lerp(h.speed, Math.abs(dx) / Math.max(1, e.timeStamp - h.at), 0.5);
        on.drag((h.share = clamp(h.share + (dx / width()) * gain(h.speed))));
      }
      h.x = e.clientX;
      h.at = e.timeStamp;
    };
    const end = (e: PointerEvent) => {
      const h = this.held;
      if (e.pointerId !== h?.id) return;
      this.held = null;
      if (e.type === 'pointerup' && !covers(e) && isTap(h.far, e.timeStamp - h.since)) on.tap(this.mark === null ? under(e) : tapped(under(e), this.mark, width()));
      on.drop();
    };
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointermove', move);
    for (const over of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(over, end); // whatever took the finger away, the line is let go
    el.addEventListener('keydown', (e) => {
      const days = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7, Home: -999, End: 999 }[e.key];
      if (!days) return;
      e.preventDefault();
      e.stopPropagation();
      on.nudge(days);
    });
  }

  /** A clean canvas at the screen's sharpness, or null while there is no room for one. */
  private clean(): { g: CanvasRenderingContext2D; w: number; h: number } | null {
    const { el } = this;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w) return null;
    const dense = Math.min(devicePixelRatio, 2);
    if (el.width !== Math.round(w * dense) || el.height !== Math.round(h * dense)) {
      el.width = Math.round(w * dense);
      el.height = Math.round(h * dense);
    }
    const g = el.getContext('2d')!;
    g.setTransform(dense, 0, 0, dense, 0, 0);
    g.clearRect(0, 0, w, h);
    return { g, w, h };
  }

  draw(day: number, s: Season): void {
    const at = this.clean();
    if (!at) return;
    const { g, w, h } = at;
    const base = h - MONTHS_UNDER;
    const height = base - 9;
    const line = s.pale ? PALE : INK;
    const pencil = s.pale ? [226, 232, 248] : [66, 62, 68];
    const x = (d: number) => EDGE + ((w - 2 * EDGE) * (d - FIRST_DAY)) / (LAST_DAY - FIRST_DAY);

    // photos on any day, smoothed between week middles
    const most = Math.max(...Array.from(s.photos), 1);
    const photosOn = (d: number) => {
      const f = clamp((d - 4) / 7, 0, 51.9);
      const k = Math.floor(f);
      const week = (n: number) => (n < LAST_WEEK && d < LAST_WEEK * 7 ? (s.photos[n] ?? 0) : 0);
      return lerp(week(k), week(k + 1), f - k);
    };
    const curve = s.expected ?? Array.from({ length: 90 }, (_, k): [number, number] => {
      const d = lerp(FIRST_DAY, LAST_DAY, k / 89);
      return [d, photosOn(d)];
    });
    const peak = Math.max(...curve.map(([, v]) => v), 1e-9);
    const up = (v: number) => base - height * v ** 0.8;

    // pencil: shading under the expected curve
    g.save();
    g.beginPath();
    g.moveTo(x(FIRST_DAY), base);
    for (const [d, v] of curve) g.lineTo(x(d), up(v / peak));
    g.lineTo(x(LAST_DAY), base);
    g.clip();
    g.strokeStyle = `rgba(${pencil},.3)`;
    g.lineWidth = 0.8;
    g.beginPath();
    for (let at = -h; at < w + h; at += 5) {
      g.moveTo(at, base);
      g.lineTo(at + h * 0.8, base - h);
    }
    g.stroke();
    g.restore();

    // ink: photographed, up to today
    g.save();
    g.beginPath();
    g.rect(0, 0, x(day), h);
    g.clip();
    const hill = new Path2D();
    hill.moveTo(x(FIRST_DAY), base);
    for (let k = 0; k <= 120; k++) {
      const d = lerp(FIRST_DAY, LAST_DAY, k / 120);
      hill.lineTo(x(d), up(photosOn(d) / most));
    }
    hill.lineTo(x(LAST_DAY), base);
    hill.closePath();
    // engraved like a hill: strokes run down from the crest, heavier on the side away from the light
    const tint = g.createLinearGradient(x(FIRST_DAY), 0, x(LAST_DAY), 0);
    for (let k = 0; k <= 12; k++) tint.addColorStop(k / 12, rgba(s.colour ?? cssColour(pigment(lerp(FIRST_DAY, LAST_DAY, k / 12))), s.pale ? 0.62 : 0.72));
    g.fillStyle = tint;
    g.fill(hill);
    g.save();
    g.clip(hill);
    g.fillStyle = s.pale ? 'rgba(20,22,44,.62)' : 'rgba(38,30,26,.62)';
    const tall = (d: number) => base - up(photosOn(d) / most);
    const perPixel = (LAST_DAY - FIRST_DAY) / (w - 2 * EDGE);
    for (let at = EDGE + 1.5, k = 0; at < x(day); at += 2.6, k++) {
      const d = FIRST_DAY + (at - EDGE) * perPixel;
      const crest = tall(d);
      if (crest < 2) continue;
      const falls = clamp(0.45 + (tall(d - 4) - tall(d + 4)) * 0.16);
      const wide = 0.25 + 0.75 * falls;
      const foot = base - crest + crest * (0.42 + 0.5 * falls + 0.08 * Math.sin(k * 2.4));
      g.beginPath();
      g.moveTo(at - wide, base - crest);
      g.lineTo(at + wide, base - crest);
      g.lineTo(at + 0.1, foot);
      g.lineTo(at - 0.1, foot);
      g.fill();
    }
    g.restore();
    g.strokeStyle = line;
    g.lineWidth = 1.4;
    g.lineJoin = 'round';
    g.stroke(hill);
    g.restore();

    g.strokeStyle = `rgba(${pencil},.75)`;
    g.lineWidth = 1;
    g.beginPath();
    for (const [d, v] of curve) g.lineTo(x(d), up(v / peak));
    g.stroke();
    g.strokeStyle = line;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x(FIRST_DAY) - 6, base + 0.5);
    g.lineTo(x(LAST_DAY) + 6, base);
    g.stroke();
    // the months, each under its own stretch of the line; the one shown stands out
    g.fillStyle = line;
    g.textAlign = 'center';
    for (let m = 3; m <= 14; m++) {
      const [from, to] = [dayOf(this.year, m, 1), dayOf(this.year, m + 1, 1)];
      const here = Math.round(day) >= from && Math.round(day) < to;
      g.font = `${w < 340 ? 14 : 16}px 'Instrument Serif', Georgia, serif`;
      g.globalAlpha = here ? 1 : 0.74;
      g.fillText(MONTHS[(m - 1) % 12]!, (x(from) + x(Math.min(LAST_DAY, to))) / 2, h - 4);
      g.globalAlpha = 0.5;
      if (m > 3) g.fillRect(x(from) - 0.5, base, 1, 4);
    }
    g.globalAlpha = 1;
    g.textAlign = 'left';

    // those that crowd lean apart
    const marks = [...(s.marks ?? [])].sort((a, b) => a.at - b.at);
    const size = Math.min(30, base - 11, w / Math.max(1, marks.length));
    const seats = spread(marks.map((m) => x(m.at)), size, w);
    marks.forEach((m, k) => {
      const at = seats[k]!;
      g.strokeStyle = line;
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(x(m.at), base);
      g.lineTo(at, base - 10);
      g.stroke();
      putSmall(g, m.sp, m.ink, at - size / 2, base - 10 - size, size, () => this.draw(day, s));
    });

    // today
    g.beginPath();
    g.moveTo(x(this.today), base - 1);
    g.lineTo(x(this.today), base - 13);
    g.strokeStyle = s.pale ? WARM_PALE : WARM;
    g.lineWidth = 2;
    g.stroke();
    g.strokeStyle = line;

    knob(g, x(day), base, s.pale, this.held !== null);
    this.mark = (this.today - FIRST_DAY) / (LAST_DAY - FIRST_DAY);
    this.tell('Day of the season', FIRST_DAY, LAST_DAY, Math.round(day), dateOf(this.year, day));
  }

  drawEvening(e: OneEvening): void {
    const at = this.clean();
    if (!at) return;
    const { g, w, h } = at;
    const base = h - MONTHS_UNDER;
    const last = e.amounts.length - 1;
    const x = (k: number) => EDGE + ((w - 2 * EDGE) * k) / last;
    const k = clamp(e.k, 0, last);
    const curve = () => {
      g.beginPath();
      g.moveTo(x(0), base);
      e.amounts.forEach((v, i) => g.lineTo(x(i), base - (base - 9) * v));
      g.lineTo(x(last), base);
      g.closePath();
    };
    curve();
    g.strokeStyle = 'rgba(226,232,248,.5)';
    g.lineWidth = 1;
    g.stroke();
    g.save();
    g.beginPath();
    g.rect(0, 0, x(k), h);
    g.clip();
    curve();
    g.fillStyle = 'rgba(244,222,160,.85)';
    g.fill();
    g.restore();
    g.strokeStyle = g.fillStyle = PALE;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x(0) - 6, base + 0.5);
    g.lineTo(x(last) + 6, base);
    g.stroke();
    g.font = "16px 'Instrument Serif', Georgia, serif";
    g.textAlign = 'center';
    for (const [hour, i] of e.hours) g.fillText(String(hour), x(i), h - 5);
    g.textAlign = 'left';
    knob(g, x(k), base, true, this.held !== null);
    this.mark = null;
    this.tell('Time of the evening', 0, last, Math.round(k), e.clock);
  }

  private tell(label: string, from: number, to: number, now: number, text: string): void {
    for (const [name, value] of [['label', label], ['valuemin', from], ['valuemax', to], ['valuenow', now], ['valuetext', text]] as const) this.el.setAttribute(`aria-${name}`, String(value));
  }
}

/** Where the line is held. */
function knob(g: CanvasRenderingContext2D, x: number, base: number, pale: boolean, held: boolean): void {
  g.strokeStyle = pale ? PALE : INK;
  g.beginPath();
  g.moveTo(x, 4);
  g.lineTo(x, base);
  g.lineWidth = 1.6;
  g.stroke();
  g.beginPath();
  g.arc(x, base - 1, held ? 11.5 : 8.5, 0, 7);
  g.fillStyle = pale ? '#1d2440' : '#fffaf0';
  g.fill();
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.arc(x, base - 1, 3, 0, 7);
  g.fillStyle = pale ? WARM_PALE : WARM;
  g.fill();
}
