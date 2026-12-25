// The search guide. Going closer to an at-risk area does not lead to a spot, because no spot is given. It leads to the plant the insect
// lives on, drawn cut open, with notes on what to look for (data/guide.ts). The season line moves it through the year, like everything
// else here. "I looked" keeps a search, above all one that found nothing: no public place takes those.
import { rgba } from '../art/pen.ts';
import { type Guide, guideTo, type Mark } from '../data/guide.ts';
import type { AtRisk } from '../data/risk.ts';
import { listen } from '../hands.ts';
import type { Kept, Search } from '../kept.ts';
import { clamp, ease, follow, lerp } from '../rules/maths.ts';
import { snowOn } from '../rules/outdoors.ts';
import { formFor } from '../rules/yours.ts';
import plan from '../search/plan.json';
import { drawLand, drawNight, picture, sharp } from './backdrop.ts';
import { $, make } from './dom.ts';
import { fillProof } from './proof.ts';
import { amount, searchesOf } from './searches.ts';
import type { Act, Tip } from './tip.ts';

/** Where the layers lie, in plant widths from the foot of the plant: left, top, width, height; and how large each small thing is. */
const LAYER = plan.layer as unknown as Record<string, readonly [number, number, number, number]>;
const SIZE = plan.size as unknown as Record<string, readonly [number, number]>;
const FLOWERS = plan.flowers as unknown as readonly (readonly [number, number, number])[];
const WIDE = 6.7; // the drawing's width: a screen shows no more
const [INK, PALE] = ['#29262c', '#f1efe6'];
const [HALO, HALO_NIGHT] = ['#fbf6ea', '#28304f'];

export interface GuideHost {
  /** close it */
  leave(): void;
  /** let the season run to a day */
  glide(day: number): void;
  /** the words have changed */
  changed(): void;
  /** the date a search made now is written down with */
  date(): string;
  /** "Jun 2" */
  say(iso: string): string;
  town(lng: number, lat: number): string;
  still: boolean;
}
export interface GuideView {
  w: number;
  h: number;
  /** the top of the icons, and of the caption */
  top: number;
  foot: number;
  day: number;
  night: number;
}
export class SearchGuide {
  private of: { insect: AtRisk; guide: Guide; area: AtRisk['areas'][number] } | null = null;
  private readonly host: GuideHost;
  private readonly kept: Kept;
  private readonly canvas = $<HTMLCanvasElement>('guide');
  private readonly names = $('guide-names');
  private images: Record<string, HTMLImageElement> | null = null;
  private tags: HTMLButtonElement[] = [];
  private at = { x: 0, y: 0.32 };
  /** the visitor has looked elsewhere themselves */
  private held = false;
  private told: string | null = null;
  private asking: 'many' | 'sign' | 'done' | null = null;
  private plants = 0;
  private undo = () => {};
  private from = { x: 0, y: 0 };
  private shown = 0;
  private drawn = '';
  private view: GuideView = { w: 1, h: 1, top: 0, foot: 1, day: 60, night: 0 };

  constructor(kept: Kept, host: GuideHost) {
    this.kept = kept;
    this.host = host;
    this.listen();
  }
  /** Fetch the drawing. */
  ready(): Promise<void> {
    return (this.coming ??= this.fetch().catch((e: unknown) => {
      this.coming = null;
      throw e;
    }));
  }
  private coming: Promise<void> | null = null;
  private async fetch(): Promise<void> {
    const names = [...Object.keys(LAYER), ...Object.keys(SIZE)];
    const all = await Promise.all(names.map((n) => picture(`plan/${n}.webp`)));
    this.images = Object.fromEntries(names.map((n, k) => [n, all[k]!]));
  }
  get covers(): boolean {
    return this.shown === 1 && this.of !== null;
  }
  get where(): string {
    return this.of ? this.host.town(this.of.area[0], this.of.area[1]) : '';
  }

  /** Down from the circle, which is at `from` on the screen, to the plant. */
  show(insect: AtRisk, k: number, from: { x: number; y: number }): void {
    const guide = guideTo(insect.id)!;
    this.of = { insect, guide, area: insect.areas[k]! };
    this.told = this.asking = null;
    this.held = false;
    this.from = from;
    Object.assign(this.at, this.home());
    this.drawn = '';
    this.tags = guide.marks.map((m) => {
      const el = make('button', m.text, 'mark');
      el.onclick = () => this.tell(m.key);
      return el;
    });
    this.names.replaceChildren(...this.tags);
  }
  hide(): void {
    this.of = null;
    this.told = this.asking = null;
    this.drawn = '';
  }
  private tell(key: string | null): void {
    this.told = this.told === key ? null : key;
    this.asking = null;
    this.changed();
  }
  private changed(): void {
    this.drawn = '';
    this.host.changed();
  }

  /** Where the eye rests on a day: on the signs, up at the flowers, or down on the moth. */
  private home(): { x: number; y: number } {
    const { day } = this.view;
    return { x: 0, y: 0.25 + 1.02 * ease(196, 210, day) * (1 - ease(238, 247, day)) + 0.14 * ease(238, 247, day) };
  }
  /** Pixels to a plant's width, and where the drawing starts and ends. */
  private scale(): { u: number; top: number; low: number } {
    const { w, foot, top: icons } = this.view;
    const top = icons + 8;
    const low = foot - 2;
    return { top, low, u: Math.max(Math.min((low - top) / 2.46, w / 1.92), w / WIDE) };
  }
  private stay(): void {
    const { u, top, low } = this.scale();
    const [w, h] = [this.view.w / u / 2, (low - top) / u / 2];
    this.at.x = clamp(this.at.x, Math.min(0, w - 3.4), Math.max(0, 3.4 - w));
    this.at.y = clamp(this.at.y, -1.3 + h, Math.max(0.3, 2.95 - h));
  }
  drag(dx: number, dy: number): void {
    const { u } = this.scale();
    this.at.x -= dx / u;
    this.at.y += dy / u;
    this.held = true;
    this.stay();
    this.drawn = '';
  }
  /** On the screen. */
  private place([x, y]: readonly [number, number]): [number, number] {
    const { u, top, low } = this.scale();
    return [this.view.w / 2 + (x - this.at.x) * u, (top + low) / 2 - (y - this.at.y) * u];
  }
  private listen(): void {
    let done = false;
    listen(this.canvas, () => ({ x: 0, z: 0 }), {
      touch: () => {},
      tap: (x, y) => {
        // the nearest thing with a name
        let best: Mark | null = null;
        let near = 64;
        this.of?.guide.marks.forEach((m, k) => {
          if (!this.tags[k]!.classList.contains('on')) return;
          const [px, py] = this.place(m.hit ?? m.at);
          const far = Math.hypot(px - x, py - y);
          if (far < near) [near, best] = [far, m];
        });
        this.tell((best as Mark | null)?.key ?? null);
      },
      drag: (dx, dy) => this.drag(dx, dy),
      drop: () => {},
      swipe: () => {},
      pinchStart: () => (done = false),
      pinch: ({ ratio }) => {
        if (done || ratio < 1.33) return; // this is as near as it gets; two fingers together go back up
        done = true;
        this.host.leave();
      },
      pinchEnd: () => {},
    });
  }

  note(): Tip {
    const { insect, guide, area } = this.of!;
    const { day } = this.view;
    const go = (what: () => void) => () => {
      what();
      this.changed();
    };
    if (this.asking === 'many') return { text: 'How many plants did you check?', acts: guide.many.map(([text, n]) => ({ text, go: go(() => ([this.plants, this.asking] = [n, 'sign'])) })) };
    if (this.asking === 'sign')
      return { text: 'Any brown leaf with droppings at its base?', acts: [{ text: 'No', main: true, go: go(() => this.write(false)) }, { text: 'Yes', main: true, go: go(() => this.write(true)) }] };
    const last = searchesOf(this.kept, insect.id, area).at(-1);
    if (this.asking === 'done' && last) {
      const undo: Act = { text: 'Undo', go: go(() => (this.undo(), (this.asking = null))) };
      if (last.found) {
        const post = `${formFor(insect.id, last.on)}&description=${encodeURIComponent('Wilted leaf and droppings at its base. Not opened.')}`;
        return { text: 'Probably this moth. Post photos of the whole plant and the base of the leaf.', acts: [{ text: 'Post on iNaturalist', href: post, main: true }, undo] };
      }
      return {
        text: `Saved. ${last.n < 50 ? 'A few plants are not enough to rule it out.' : 'That makes this area less likely.'}`,
        acts: [{ text: 'Your searches', go: () => this.read(true) }, undo],
      };
    }
    const good = guide.good(day) > 0.2;
    const looked: Act = { text: 'I looked', main: true, go: go(() => (this.asking = 'many')) };
    const m = guide.marks.find((o) => o.key === this.told);
    if (m) {
      const link = m.taxon ? { text: 'See photos', href: `https://www.inaturalist.org/taxa/${m.taxon}` } : null;
      return { text: m.more, acts: [...(link ? [link] : []), ...(good ? [looked] : [])] };
    }
    const wait: Act = {
      text: `Go to ${guide.bestMonth}`,
      go: () => {
        this.held = false;
        this.host.glide(guide.best);
      },
    };
    return { text: guide.say(day), acts: [good ? looked : wait, { text: 'Before you go', go: () => this.read(false) }] };
  }
  private write(found: boolean): void {
    const { insect, area } = this.of!;
    this.undo = this.kept.search({ id: insect.id, lng: area[0], lat: area[1], on: this.host.date(), n: this.plants, found });
    this.asking = 'done';
    this.told = null;
  }

  /** The page to read before setting out, or only what the visitor wrote down. */
  private read(mine: boolean): void {
    const { insect, guide } = this.of!;
    const { host } = this;
    const all = this.kept.searches.filter((l) => l.id === insect.id);
    const line = (l: Search) => `${host.town(l.lng, l.lat)}: ${amount(l.n)} plants, ${l.found ? 'the signs' : 'nothing'}`;
    fillProof(mine ? 'Your searches' : 'Before you go', (part) => {
      if (!mine) for (const [title, text] of guide.before) part(title, text);
      if (all.length) {
        for (const l of all) part(host.say(l.on), `${line(l)}.`);
        const copy = make('button', 'Copy', 'act');
        copy.onclick = async () => {
          const text = [`${insect.name} (${insect.latin})`, ...all.map((l) => `${l.on}, ${line(l)}, within about 15 miles of ${l.lat}, ${l.lng}`)].join('\n');
          try {
            await navigator.clipboard.writeText(text);
            copy.textContent = 'Copied';
          } catch {
            copy.textContent = 'Could not copy';
          }
        };
        part('Saved on this device only', 'No public database takes searches that found nothing, so copy them for a site steward or the Illinois Natural History Survey. ', copy);
      }
      if (!mine) part('Drawing', guide.credit);
    });
  }

  step(dt: number, view: GuideView): void {
    const { canvas, names, host } = this;
    const open = this.of !== null;
    this.view = view;
    if (!open && !this.shown) return;
    if (!this.images) return;
    const was = this.shown;
    this.shown = host.still ? Number(open) : clamp(was + (open ? dt * 1.7 : -dt * 2.4));
    if (was !== this.shown || !was) {
      const e = ease(0, 1, this.shown);
      const { x, y } = this.from;
      canvas.style.visibility = names.style.visibility = this.shown ? 'visible' : 'hidden';
      canvas.style.opacity = names.style.opacity = ease(0.12, 0.8, this.shown).toFixed(3);
      canvas.style.transform = e < 1 ? `translate(${((x - view.w / 2) * (1 - e)).toFixed(1)}px,${((y - view.h / 2) * (1 - e)).toFixed(1)}px) scale(${lerp(0.25, 1, e).toFixed(4)})` : '';
    }
    canvas.style.pointerEvents = open ? 'auto' : 'none';
    if (!open) return;
    if (!this.held) {
      const [to, k] = [this.home(), host.still ? 1 : follow(4, dt)];
      this.at.x = lerp(this.at.x, to.x, k);
      this.at.y = lerp(this.at.y, to.y, k);
    }
    this.stay();
    const key = [view.w, view.h, view.top | 0, view.foot | 0, devicePixelRatio, view.day.toFixed(1), view.night.toFixed(2), this.at.x.toFixed(3), this.at.y.toFixed(3), this.told].join();
    if (key === this.drawn) return;
    this.drawn = key;
    this.paint();
  }

  private paint(): void {
    const { w, h, day, night } = this.view;
    const { u, top, low } = this.scale();
    const g = sharp(this.canvas, w, h);
    const images = this.images!;
    const [, ground] = this.place([0, 0]);
    const land = Math.max((u * 2.5) / 900, (w / 3300) * 1.15);
    drawLand(g, day, w, h, { scale: land, x: w / 2 - this.at.x * u * 0.25, y: ground - u * 0.22, veil: 0.36 }, () => (this.drawn = ''));

    const lay = (n: string, alpha = 1, size = 1, at: readonly [number, number] = [0, 0], mirror = 1) => {
      if (alpha <= 0.01) return;
      const [x, y, wide, high] = LAYER[n]!;
      g.save();
      g.globalAlpha = Math.min(1, alpha);
      g.translate(...this.place(at));
      g.scale(size * mirror, size);
      g.drawImage(images[n]!, x * u, -y * u, wide * u, high * u);
      g.restore();
    };
    const put = (n: string, at: readonly [number, number], alpha: number, size = 1, turn = 0) => {
      if (alpha <= 0.01) return;
      const [wide, high] = SIZE[n]!;
      g.save();
      g.globalAlpha = Math.min(1, alpha);
      g.translate(...this.place(at));
      g.rotate(turn);
      g.scale(size, size);
      g.drawImage(images[n]!, (-wide * u) / 2, (-high * u) / 2, wide * u, high * u);
      g.restore();
    };
    /** there from about day `a` to about day `b` */
    const during = (a: number, b: number, c: number, d: number) => ease(a, b, day) * (1 - ease(c, d, day));

    const dry = ease(262, 296, day);
    const up = ease(98, 146, day);
    const last = 1 - ease(98, 126, day); // last year's stalk
    const tall = ease(168, 208, day);
    const fallen = 1 - 0.5 * ease(300, 345, day);
    const plant = (at: readonly [number, number], size: number, alpha: number, mirror: number) => {
      if (day < 130) lay('stalk-dry', last * alpha, size * 0.96, at, mirror);
      if (tall > 0) {
        lay('stalk', alpha * (1 - dry), size * (0.35 + 0.65 * tall), at, mirror);
        lay('stalk-dry', alpha * dry, size, at, mirror);
      }
      if (up <= 0) return;
      const z = size * (0.18 + 0.82 * up);
      lay('leaves', alpha * (1 - dry) * Math.min(1, up * 4), z, at, mirror);
      lay('leaves-dry', alpha * dry * (1 - ease(318, 350, day)), z * fallen, at, mirror);
    };
    plant([-1.72, 0.1], 0.4, 0.42, -1);
    plant([1.62, 0.12], 0.46, 0.42, 1);
    plant([-2.75, 0.08], 0.52, 0.5, 1);
    plant([2.7, 0.06], 0.58, 0.5, -1);
    lay('ground');
    plant([0, 0], 1, 1, 1);
    const flowers = during(203, 211, 247, 259);
    FLOWERS.forEach(([x, y, wide], k) => put('flower', [x, y + 0.02], flowers, wide * 4 * (0.4 + 0.6 * flowers), k * 1.9));
    const sign = during(134, 142, 200, 214);
    lay('deadstalk', sign);
    put('dead', [-0.632, 0.327], sign);
    const green = during(92, 122, 270, 300);
    lay('grass', green);
    lay('grass-dry', 1 - green);
    lay('tunnel', during(138, 146, 300, 330));
    put('crumbs', [-0.2, 0.045], during(139, 147, 212, 226));
    put('young', [0.005, -0.33], during(139, 147, 180, 190), 0.95);
    put('grub', [0.005, -0.33], during(180, 190, 222, 229), 0.82);
    put('pupa', [0.34, -0.36], during(228, 235, 254, 260), 0.85);
    put('moth', [-0.42, 0.66], during(243, 250, 278, 286), 1, -0.5);
    this.snow(g, snowOn(day));
    drawNight(g, night, w, h);
    const glass = during(140, 147, 200, 214);
    if (glass > 0.01) {
      // a magnifying glass over the entry hole
      g.globalAlpha = glass;
      g.strokeStyle = INK;
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(...this.place([-0.1, 0.05]));
      g.quadraticCurveTo(...this.place([0.16, -0.02]), ...this.place([0.41, -0.18]));
      g.stroke();
      g.beginPath();
      g.arc(...this.place([-0.115, 0.055]), u * 0.035, 0, 7);
      g.stroke();
      put('lens', [0.6, -0.33], glass, 0.98);
      g.globalAlpha = 1;
    }
    this.of!.guide.marks.forEach((m, k) => this.label(g, m, this.tags[k]!, top, low));
    g.globalAlpha = 1;
  }
  private snow(g: CanvasRenderingContext2D, amount: number): void {
    if (amount <= 0.02) return;
    g.globalAlpha = Math.min(1, amount * 1.3);
    g.fillStyle = '#f4f7fa';
    g.beginPath();
    for (let x = -3.6; x <= 3.6; x += 0.06) g.lineTo(...this.place([x, 0.05 + 0.035 * Math.sin(x * 2.4 + 1) + 0.02 * Math.sin(x * 6.1) + 0.012 * Math.exp(-x * x * 9)]));
    for (let x = 3.6; x >= -3.6; x -= 0.06) g.lineTo(...this.place([x, 0.03 * Math.sin(x * 1.3 + 0.4) - 0.02 - 0.012 * Math.sin(x * 9)]));
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(60,66,84,.55)';
    g.lineWidth = 1.1;
    g.stroke();
    g.globalAlpha = 1;
  }
  /** A name is a button, with a pencilled line to its thing. */
  private label(g: CanvasRenderingContext2D, m: Mark, el: HTMLButtonElement, top: number, low: number): void {
    const { w, day, night } = this.view;
    const there = ease(m.from - 1, m.from + 4, day) * (1 - ease(m.to - 4, m.to + 1, day)) > 0.5;
    const [wide, high] = [el.offsetWidth, el.offsetHeight];
    let [px, y] = this.place(m.put);
    const out = (v: number) => v - high / 2 <= top - 6 || v + high / 2 >= low + 4;
    if (out(y) && w > low - top) {
      // a low screen, wider than the plant: the name goes beside its thing, further out
      const [sx, sy] = this.place([Math.sign(m.put[0]) * 1.25, m.at[1]]);
      const near = clamp(sy, top + high / 2, low - high / 2 + 2);
      if (Math.abs(near - sy) < high) [px, y] = [sx, near];
    }
    const x = clamp(px, wide / 2 + 10, w - wide / 2 - 10);
    const on = there && !out(y);
    el.classList.toggle('on', on);
    el.classList.toggle('here', this.told === m.key);
    el.disabled = !on;
    el.style.transform = `translate(${(x - wide / 2).toFixed(1)}px,${(y - high / 2).toFixed(1)}px)`;
    if (!on || m.bare) return;
    const [ax, ay] = this.place(m.at);
    const beside = Math.abs(ax - x) > wide / 2 + 8 && Math.abs(ay - y) < high;
    const bx = beside ? x + Math.sign(ax - x) * (wide / 2 + 3) : x + clamp(ax - x, -wide * 0.3, wide * 0.3);
    const by = beside ? y : y + (ay > y ? high / 2 - 2 : 3 - high / 2);
    const dark = night > 0.5;
    g.lineCap = 'round';
    for (const [colour, width] of [[rgba(dark ? HALO_NIGHT : HALO, 0.8), 4.5], [dark ? PALE : INK, 1.4]] as const) {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(bx, by);
      g.quadraticCurveTo(bx + (ax - bx) * 0.15, by + (ay - by) * 0.6, ax, ay);
      g.stroke();
    }
  }
}
