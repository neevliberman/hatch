// The season ribbon: pencil for what is expected through the year, ink for what was photographed up to the day shown. It is also the
// slider that sets the day.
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

  constructor(el: HTMLCanvasElement, year: number, today: number, on: { drag(day: number): void; nudge(days: number): void; drop(): void }) {
    this.el = el;
    this.year = year;
    this.today = today;
    let held = false;
    const drag = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      on.drag(Math.round(FIRST_DAY + ((e.clientX - r.left - EDGE) / (r.width - 2 * EDGE)) * (LAST_DAY - FIRST_DAY))); // whole days: what the date says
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

  draw(day: number, s: Season): void {
    const { el } = this;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w) return;
    const dense = Math.min(devicePixelRatio, 2);
    if (el.width !== Math.round(w * dense) || el.height !== Math.round(h * dense)) {
      el.width = Math.round(w * dense);
      el.height = Math.round(h * dense);
    }
    const g = el.getContext('2d')!;
    g.setTransform(dense, 0, 0, dense, 0, 0);
    g.clearRect(0, 0, w, h);
    const base = h - 20;
    const height = base - 9;
    const line = s.pale ? '#e6eaf6' : '#29262c';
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

    // the day
    const at = x(day);
    g.beginPath();
    g.moveTo(at, 4);
    g.lineTo(at, base);
    g.lineWidth = 1.6;
    g.stroke();
    g.beginPath();
    g.arc(at, base - 1, 8.5, 0, 7);
    g.fillStyle = s.pale ? '#1d2440' : '#fffaf0';
    g.fill();
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    g.arc(at, base - 1, 3, 0, 7);
    g.fillStyle = '#d8622a';
    g.fill();
    el.setAttribute('aria-valuenow', String(Math.round(day)));
    el.setAttribute('aria-valuetext', dateOf(this.year, day));
  }
}
