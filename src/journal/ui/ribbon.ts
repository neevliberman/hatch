// The season ribbon: pencil for what is expected through the year, ink for what was photographed up to the day shown. It is also the
// slider that sets the day. For an evening on radar it is that one evening long.
import { rgba } from '../art/pen.ts';
import { clamp, lerp } from '../rules/maths.ts';
import { dateOf, dayOf, FIRST_DAY, LAST_DAY, MONTHS } from '../rules/season.ts';

export interface Season {
  /** expected, [day, amount]; without it the pencil line follows the ink */
  expected: [day: number, amount: number][] | null;
  /** photos per week, week 0 first */
  photos: ArrayLike<number>;
  /** the ink's colour, #rrggbb */
  colour: string;
  /** on the night sky */
  pale: boolean;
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
const [INK, PALE] = ['#29262c', '#e6eaf6'];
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

  constructor(el: HTMLCanvasElement, year: number, today: number, on: { drag(share: number): void; nudge(days: number): void; drop(): void }) {
    this.el = el;
    this.year = year;
    this.today = today;
    let held = false;
    const drag = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      on.drag(clamp((e.clientX - r.left - EDGE) / (r.width - 2 * EDGE)));
    };
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      held = true;
      drag(e);
    });
    el.addEventListener('pointermove', (e) => held && drag(e));
    for (const end of ['pointerup', 'pointercancel'] as const)
      el.addEventListener(end, () => {
        held = false;
        on.drop();
      });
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
    const base = h - 20;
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
    g.beginPath();
    g.moveTo(x(FIRST_DAY), base);
    for (let k = 0; k <= 120; k++) {
      const d = lerp(FIRST_DAY, LAST_DAY, k / 120);
      g.lineTo(x(d), up(photosOn(d) / most));
    }
    g.lineTo(x(LAST_DAY), base);
    g.closePath();
    g.fillStyle = rgba(s.colour, 0.8);
    g.fill();
    g.strokeStyle = line;
    g.lineWidth = 1.4;
    g.lineJoin = 'round';
    g.stroke();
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
    g.font = "600 15px 'Caveat', cursive";
    g.fillStyle = line;
    const narrow = w < 520; // room for initials only
    for (let m = 3; m <= 14; m++) {
      const month = MONTHS[(m - 1) % 12]!;
      g.fillText(narrow ? month[0]! : month, x(dayOf(this.year, m, 1)) + (narrow ? 7 : 1), h - 5);
    }

    // today
    g.beginPath();
    g.moveTo(x(this.today), base - 1);
    g.lineTo(x(this.today), base - 13);
    g.strokeStyle = '#d8622a';
    g.lineWidth = 2;
    g.stroke();
    g.strokeStyle = line;

    knob(g, x(day), base, s.pale);
    this.tell('Day of the season', FIRST_DAY, LAST_DAY, Math.round(day), dateOf(this.year, day));
  }

  drawEvening(e: OneEvening): void {
    const at = this.clean();
    if (!at) return;
    const { g, w, h } = at;
    const base = h - 20;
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
    g.font = "600 15px 'Caveat', cursive";
    g.textAlign = 'center';
    for (const [hour, i] of e.hours) g.fillText(String(hour), x(i), h - 5);
    g.textAlign = 'left';
    knob(g, x(k), base, true);
    this.tell('Time of the evening', 0, last, Math.round(k), e.clock);
  }

  private tell(label: string, from: number, to: number, now: number, text: string): void {
    for (const [name, value] of [['label', label], ['valuemin', from], ['valuemax', to], ['valuenow', now], ['valuetext', text]] as const) this.el.setAttribute(`aria-${name}`, String(value));
  }
}

/** Where the line is held. */
function knob(g: CanvasRenderingContext2D, x: number, base: number, pale: boolean): void {
  g.strokeStyle = pale ? PALE : INK;
  g.beginPath();
  g.moveTo(x, 4);
  g.lineTo(x, base);
  g.lineWidth = 1.6;
  g.stroke();
  g.beginPath();
  g.arc(x, base - 1, 8.5, 0, 7);
  g.fillStyle = pale ? '#1d2440' : '#fffaf0';
  g.fill();
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.arc(x, base - 1, 3, 0, 7);
  g.fillStyle = '#d8622a';
  g.fill();
}
