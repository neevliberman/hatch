// "Flies with": the open insect goes up a little, and the five it is most often out with settle on the day's own plants below it.
// Which five: rules/mates.ts. Ink: out on this day. Pencil: not out.
import { drawFigure, Figures } from '../art/figure.ts';
import type { Species } from '../art/species.ts';
import { clamp, ease } from '../rules/maths.ts';
import { seatsOn } from '../rules/mates.ts';
import { picture, sharp } from './backdrop.ts';
import { $, make } from './dom.ts';

/** Where each sits on a page of 395 by 528: x, the height of its flower, how wide the plant and the insect are, how the insect leans, and
 *  how much the plant is veiled. */
const SEATS = [
  { x: 68, y: 336, plant: 186, insect: 82, lean: 0.25, veil: 0.3 },
  { x: 201, y: 350, plant: 180, insect: 66, lean: -0.3, veil: 0.3 },
  { x: 329, y: 332, plant: 190, insect: 78, lean: -0.3, veil: 0.3 },
  { x: 132, y: 462, plant: 170, insect: 60, lean: 0.35, veil: 0.1 },
  { x: 266, y: 458, plant: 170, insect: 60, lean: -0.3, veil: 0.1 },
] as const;
/** Where the three behind stand on a low, wide screen, in shares of its width: nobody right under the open insect. */
const BESIDE = [0.13, 0.29, 0.76] as const;
const PAGE = { w: 395, h: 528 };
const AGAIN = 20_000; // ms
/** The flower a plant's picture ends in, its highest solid part: where, and where the plant's foot is. All 0-1. */
interface Crown {
  image: HTMLImageElement;
  x: number;
  y: number;
  foot: number;
}
export interface MatesView {
  w: number;
  h: number;
  foot: number;
  day: number;
  night: number;
  /** the animal fills the screen */
  deep: boolean;
}

export class Mates {
  /** 0 the insect alone, 1 with its company */
  near = 0;
  /** as they sit: the larger ones behind */
  private list: number[] = [];
  private open = false;
  private readonly cast: readonly Species[];
  private readonly figures: Figures;
  private readonly choose: (s: number) => void;
  private readonly still: boolean;
  private readonly canvas = $<HTMLCanvasElement>('mates');
  private readonly names = $('mate-names');
  private tags: HTMLButtonElement[] = [];
  private readonly crowns = new Map<string, Crown | null>();
  private readonly lost = new Map<string, number>();
  private readonly pale = new Map<string, HTMLCanvasElement>();
  private drawn = '';

  constructor(cast: readonly Species[], still: boolean, choose: (s: number) => void) {
    this.cast = cast;
    this.still = still;
    this.choose = choose;
    this.figures = new Figures(cast, () => (this.drawn = ''));
  }

  show(list: readonly number[]): void {
    const [a, b, c, ...low] = list;
    this.list = [a!, c ?? b!, b!, ...low].slice(0, list.length);
    this.open = true;
    this.drawn = '';
    for (const s of this.list) this.figures.get(s);
    this.tags = this.list.map((s) => {
      const el = make('button', this.cast[s]!.name, 'mark on');
      el.onclick = () => this.choose(s);
      return el;
    });
    this.names.replaceChildren(...this.tags);
  }
  hide(): void {
    this.open = false;
  }
  get say(): string {
    return `Often out with these ${['', 'one', 'two', 'three', 'four', 'five'][this.list.length]}.`;
  }

  /** True while the insect above is still moving to make room. */
  step(dt: number, v: MatesView, about: (s: number) => boolean): boolean {
    const was = this.near;
    this.near = this.still ? Number(this.open) : clamp(was + (this.open ? dt / 0.9 : -dt / 0.5));
    const seen = this.near > 0 && !v.deep;
    this.canvas.style.visibility = seen ? 'visible' : 'hidden';
    this.names.classList.toggle('on', this.open && this.near > 0.6 && !v.deep);
    if (!seen) return was !== this.near;
    const plants = seatsOn(v.day);
    const key = [v.w, v.h, v.foot | 0, devicePixelRatio, v.day.toFixed(1), v.night > 0.5, this.near.toFixed(3), plants, this.list.map(about)].join();
    if (key !== this.drawn) {
      this.drawn = key;
      this.paint(v, plants, about);
    }
    return was !== this.near;
  }

  private crown(id: string): Crown | null {
    const have = this.crowns.get(id);
    if (have !== undefined) return have;
    if (performance.now() < (this.lost.get(id) ?? 0)) return null;
    this.crowns.set(id, null);
    picture(`plants/${id}.webp`).then(
      (image) => {
        this.crowns.set(id, { image, ...findCrown(image) });
        this.drawn = '';
      },
      () => {
        this.crowns.delete(id);
        this.lost.set(id, performance.now() + AGAIN);
      },
    );
    return null;
  }
  /** The plant under a veil of paper, or of night. */
  private veiled(id: string, image: HTMLImageElement, veil: number, night: boolean): HTMLCanvasElement {
    const key = `${id} ${veil} ${night}`;
    const have = this.pale.get(key);
    if (have) return have;
    const c = make('canvas');
    [c.width, c.height] = [image.width, image.height];
    const g = c.getContext('2d')!;
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = night ? `rgba(52,66,118,${0.5 + veil})` : `rgba(246,243,226,${veil})`;
    g.fillRect(0, 0, c.width, c.height);
    for (const [old, o] of this.pale) {
      if (this.pale.size < 12) break;
      o.width = 0; // a phone frees them only when told
      this.pale.delete(old);
    }
    this.pale.set(key, c);
    return c;
  }

  private paint(v: MatesView, plants: readonly string[], about: (s: number) => boolean): void {
    const g = sharp(this.canvas, v.w, v.h);
    g.clearRect(0, 0, v.w, v.h);
    const low = v.foot + 2;
    const k = clamp(Math.min(v.w / PAGE.w, low / PAGE.h), 0.7, 1.25);
    const apart = Math.min(2.1, v.w / PAGE.w / k);
    const seats = this.list.map((_, n) => {
      const seat = SEATS[n]!;
      const crown = this.crown(plants[n]!);
      if (!crown) return null;
      const { image } = crown;
      const x = low < 300 && v.w > 1.6 * low && n < 3 ? BESIDE[n]! * v.w : v.w / 2 + (seat.x - PAGE.w / 2) * k * apart;
      let y = low - (PAGE.h - seat.y) * k;
      // tall enough to stand on the caption, but never blown up by more than a third: a low plant seats its insect lower
      const shape = image.height / image.width;
      const stem = crown.foot - crown.y;
      const need = (low + 8 - y) / (stem * shape);
      const wide = Math.min(Math.max(seat.plant * k, need), seat.plant * k * 1.35);
      const high = wide * shape;
      if (wide < need) y = low + 8 - stem * high;
      const down = (1 - ease(n * 0.07, 0.6 + n * 0.07, this.near)) * (low - y + 90 * k);
      g.drawImage(this.veiled(plants[n]!, image, seat.veil, v.night > 0.5), x - crown.x * wide, y - crown.y * high + down, wide, high);
      return { x, y: y + down };
    });
    this.list.forEach((s, n) => {
      const at = seats[n];
      const f = this.figures.get(s);
      const el = this.tags[n]!;
      el.style.visibility = at && f ? '' : 'hidden';
      if (!at || !f) return;
      const { insect, lean } = SEATS[n]!;
      const size = insect * k * clamp((this.cast[s]!.mm / 50) ** 0.3, 0.78, 1.12);
      const u = size / Math.max(f.y1 - f.y0, 2 * f.x1);
      const high = (f.y1 - f.y0) * u;
      const ink = about(s);
      const y = at.y - high * 0.24;
      g.save();
      g.translate(at.x, y);
      g.rotate(lean);
      drawFigure(g, f, ink, u, (f.y0 + f.y1) / 2, ink ? 1 : 3);
      g.restore();
      // its name stands over it, and the button reaches down over the insect
      el.classList.toggle('pencil', !ink);
      const tall = high * Math.cos(lean) + 2 * f.x1 * u * Math.abs(Math.sin(lean)) * 0.8;
      el.style.paddingBottom = `${tall}px`;
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      el.style.transform = `translate(${clamp(at.x - w / 2, 3, v.w - w - 3).toFixed(1)}px,${(y + tall / 2 - h).toFixed(1)}px)`;
    });
  }
}

function findCrown(image: HTMLImageElement): Omit<Crown, 'image'> {
  const w = 84;
  const h = Math.round((w * image.height) / image.width);
  const c = make('canvas');
  [c.width, c.height] = [w, h];
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0, w, h);
  const { data } = g.getImageData(0, 0, w, h);
  const solid = (x: number, y: number) => data[(y * w + x) * 4 + 3]! > 130;
  const count = (y: number) => {
    let n = 0;
    for (let x = 0; x < w; x++) if (solid(x, y)) n++;
    return n;
  };
  let top = 0;
  while (top < h && count(top) < 4) top++;
  // the widest piece in each of the first rows
  let [all, sum] = [0, 0];
  for (let y = top; y < Math.min(h, top + 5); y++) {
    let [best, middle, run] = [0, 0, 0];
    for (let x = 0; x <= w; x++)
      if (x < w && solid(x, y)) run++;
      else {
        if (run > best) [best, middle] = [run, x - run / 2];
        run = 0;
      }
    all += best;
    sum += best * middle;
  }
  let foot = h;
  while (foot > top && !count(foot - 1)) foot--;
  c.width = 0;
  return { x: (all ? sum / all : w / 2) / w, y: (top + 2) / h, foot: foot / h };
}
