// The family tree: an oak in the meadow whose forks are the insects' own. The whole tree shows the big groups; a tap comes closer to one
// branch, and a tap on an insect opens it. Ink: out on this day. Pencil: not out. Insects that share a fork are closest relatives; where
// studies disagree, more than two branches leave from one place. (kin/kin.json has the order; its sources are in "How Hatch works".)
import { drawFigure, Figures } from '../art/figure.ts';
import type { Species } from '../art/species.ts';
import { listen } from '../hands.ts';
import kin from '../kin/kin.json';
import { clamp, ease, lerp } from '../rules/maths.ts';
import { drawLand, drawNight, picture, sharp } from './backdrop.ts';
import { $, make } from './dom.ts';
import type { Act, Tip } from './tip.ts';

/** The end of a twig: an insect, or a smaller branch (`key`) that one insect stands for. */
interface Twig {
  s: number;
  key?: string;
  name: string;
  x: number;
  y: number;
  /** where its name starts */
  ny: number;
  /** pixels to one of the insect's own units, and the height among those that sits on (x, y) */
  u: number;
  m: number;
}
interface Branch {
  name: string;
  up: string | null;
  /** every insect on it */
  all: number[];
  tips: Twig[];
}
/** The branches are drawn on a page this large, seen from this far: its middle, and where a branch's foot is. */
const PAGE = { w: 395, h: 560 };
/** Leaves reach this far past the page on either side, and the pictures with them. */
const PAST = 40;
const HEART = [197, 330] as const;
/** The size from which a branch grows out of the place that was tapped, and to which the wider tree swells meanwhile. */
const [SEED, NEAR] = [0.22, 3.4];
const PAPER = '#f8f2e6';
const AGAIN = 6000; // ms, after a picture could not be had

export interface TreeHost {
  /** is it out on this day, here or on the map */
  about(s: number): boolean;
  /** an insect was chosen */
  pick(s: number): void;
  /** another branch, or none: `open` has changed */
  moved(): void;
  tell(text: string): void;
  still: boolean;
}
export interface TreeView {
  w: number;
  h: number;
  foot: number;
  day: number;
  night: number;
}
/** One branch as it is drawn while the view moves: how solid, how large, and which point of it goes where. */
interface Pose {
  key: string;
  alpha: number;
  size: number;
  /** the point of the page (x, y) that lies on (px, py) */
  hinge: { x: number; y: number; px: number; py: number } | null;
}

function solidity(image: HTMLImageElement): Uint8Array {
  const c = make('canvas');
  [c.width, c.height] = [PAGE.w, PAGE.h];
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0, image.width, image.height / 2, -PAST, 0, PAGE.w + 2 * PAST, PAGE.h);
  const { data } = g.getImageData(0, 0, PAGE.w, PAGE.h);
  return Uint8Array.from({ length: PAGE.w * PAGE.h }, (_, k) => data[k * 4 + 3]!);
}

export class Tree {
  open: string | null = null;
  private readonly branches: Record<string, Branch>;
  private readonly host: TreeHost;
  private readonly canvas = $<HTMLCanvasElement>('tree');
  private readonly names = $('tree-names');
  private readonly figures: Figures;
  private tags: HTMLButtonElement[] = [];
  /** the branches come from, for the arrow; and the insect the visitor started at */
  private path: string[] = [];
  private from: number | null = null;
  /** the insect opened from here, and where: the arrow comes back to that branch */
  private left: { s: number; open: string; path: string[]; from: number | null } | null = null;
  private move: { t: number; was: string; at: readonly [number, number]; out: boolean } | null = null;
  private shown = 0;
  private drawn = '';
  private view: TreeView = { w: 0, h: 0, foot: 0, day: 0, night: 0 };
  /** how far the drawing is pulled down where it is taller than the screen */
  private pulled = 0;
  private readonly wood = new Map<string, HTMLImageElement | null>();
  /** where there is wood, for the names to keep off it: one byte to a unit of the page */
  private readonly solid = new Map<string, Uint8Array>();
  private seated: { key: string; at: (readonly [number, number])[] } = { key: '', at: [] };
  private readonly lost = new Map<string, number>();
  private readonly tinted = new Map<string, HTMLCanvasElement>();

  constructor(cast: readonly Species[], host: TreeHost) {
    this.host = host;
    this.figures = new Figures(cast, () => (this.drawn = ''));
    const line = new Map(cast.map((sp, s) => [sp.i, s]));
    this.branches = Object.fromEntries(
      Object.entries(kin as unknown as Record<string, Omit<Branch, 'tips'> & { tips: (Omit<Twig, 's'> & { i: number })[] }>).map(([key, b]) => [
        key,
        { ...b, all: b.all.map((i) => line.get(i)!), tips: b.tips.map(({ i, ...t }) => ({ ...t, s: line.get(i)! })) },
      ]),
    );
    this.listen();
  }

  /** The tree hides everything behind it. */
  get covers(): boolean {
    return this.shown === 1 && this.open !== null;
  }
  get branch(): Branch | null {
    return this.open === null ? null : this.branches[this.open]!;
  }
  get out(): number {
    return this.branch?.all.filter((s) => this.host.about(s)).length ?? 0;
  }
  /** There is a branch to go back to. */
  get deeper(): boolean {
    return this.path.length > 0;
  }
  has = (key: string) => Object.hasOwn(this.branches, key);

  /** Come to the whole tree, or to the smallest branch with insect `s`. */
  show(s: number | null): void {
    this.from = s;
    this.path = [];
    this.go(Object.keys(this.branches).find((k) => this.branches[k]!.tips.some((t) => !t.key && t.s === s)) ?? 'root');
  }
  /** Leave it, as the page has gone elsewhere; or go where a link says. */
  sync(key: string | null): void {
    if (key === this.open) return;
    if (key === null) this.close();
    else {
      this.path = [];
      this.go(key);
    }
  }
  private close(): void {
    this.open = this.move = null;
    this.drawn = '';
    this.host.moved();
  }
  private go(key: string, at?: readonly [number, number] | null, out = false): void {
    const was = this.open;
    this.open = key;
    this.left = null;
    this.move = was !== null && at && !this.host.still ? { t: 0, was, at, out } : null;
    this.pulled = 0;
    this.drawn = '';
    this.wooden(key);
    const { tips } = this.branches[key]!;
    this.tags = tips.map((t) => {
      const el = make('button', t.name, 'mark on');
      if (t.name.length > 23) el.style.maxWidth = '162px';
      if (!t.key && t.s === this.from) el.classList.add('here');
      if (t.key) el.setAttribute('aria-label', `${t.name}, a branch`);
      el.onclick = () => this.pick(t);
      return el;
    });
    const held = this.names.contains(document.activeElement);
    this.names.replaceChildren(...this.tags);
    if (held) this.tags[0]?.focus({ preventScroll: true });
    this.host.moved();
  }
  private pick(t: Twig): void {
    if (this.move || this.open === null) return;
    if (t.key) {
      this.path.push(this.open);
      return this.go(t.key, [t.x, t.y]);
    }
    const left = { s: t.s, open: this.open, path: this.path, from: this.from };
    this.close();
    this.host.pick(t.s);
    this.left = left;
  }
  /** Where branch `key` sits on the one it grows from. */
  private spot(key: string): [number, number] {
    const t = this.branches[this.branches[key]!.up!]!.tips.find((o) => o.key === key)!;
    return [t.x, t.y];
  }
  /** One branch further out, as a pinch does it. */
  wider(): void {
    const key = this.open!;
    const { up } = this.branches[key]!;
    if (up === null) return void this.back();
    if (this.path.at(-1) === up) this.path.pop();
    else this.path.push(key);
    this.go(up, this.spot(key), true);
  }
  /** The arrow: back the way the visitor came. Answers the insect they started at, once they are out of the tree. */
  back(): number | null {
    const key = this.open!;
    const to = this.path.pop();
    if (to === undefined) {
      this.close();
      return this.from;
    }
    const out = this.branches[key]!.up === to;
    this.go(to, out ? this.spot(key) : this.branches[to]!.up === key ? this.spot(to) : null, out);
    return null;
  }
  /** From the insect opened here back to its branch. `s`: the one that is open now. */
  again(s: number | null): boolean {
    const l = this.left;
    this.left = null;
    if (!l || l.s !== s) return false;
    this.path = l.path;
    this.from = l.from;
    this.go(l.open);
    return true;
  }

  note(): Tip {
    const { up } = this.branch!;
    if (up === null) return { text: 'Lower branches split off earlier.' };
    const acts: Act[] = [{ text: up === 'root' ? 'Whole tree' : this.branches[up]!.name, go: () => this.wider() }];
    return { text: 'Closest relatives share a fork.', acts };
  }

  /** The foot of the drawing stands on the caption. */
  private stand(): { k: number; x: number; y: number } {
    const { w, foot } = this.view;
    const low = foot + 1;
    const k = Math.max(0.5, Math.min(w / PAGE.w, low / (low < 400 && w < 480 ? 606 : 552))); // on a small phone the icons keep their corners
    this.pulled = clamp(this.pulled, 0, Math.max(0, 552 * k - low));
    return { k, x: w / 2 - (PAGE.w / 2) * k, y: low - PAGE.h * k + this.pulled };
  }
  private nearest(x: number, y: number): { t: Twig; far: number } {
    const v = this.stand();
    const [px, py] = [(x - v.x) / v.k, (y - v.y) / v.k];
    return this.branch!.tips.map((t) => ({ t, far: Math.hypot(t.x - px, t.y - py) })).reduce((a, b) => (b.far < a.far ? b : a));
  }
  private listen(): void {
    let done = false; // one step a pinch
    listen(this.canvas, () => ({ x: 0, z: 0 }), {
      touch: () => {},
      tap: (x, y) => {
        const { t, far } = this.nearest(x, y);
        if (far < 52) this.pick(t);
      },
      drag: (_, dy) => {
        this.pulled += dy;
        this.drawn = '';
      },
      drop: () => {},
      swipe: () => {},
      pinchStart: () => (done = false),
      pinch: ({ ratio, x, y }) => {
        if (done || this.open === null || this.move) return;
        if (ratio > 1.33) {
          done = true;
          this.wider();
        } else if (ratio < 0.75) {
          done = true;
          const { t, far } = this.nearest(x, y);
          if (far < 130) this.pick(t);
        }
      },
      pinchEnd: () => {},
    });
    this.names.addEventListener('focusin', (e) => {
      // a name above the edge of a low screen comes down when the keyboard reaches it
      const { top } = (e.target as HTMLElement).getBoundingClientRect();
      if (top < 60) this.pulled += 90 - top;
      this.drawn = '';
    });
  }

  /** The bare wood of a branch, and its leaves below it. */
  private wooden(key: string): HTMLImageElement | null {
    const have = this.wood.get(key);
    if (have !== undefined) return have;
    if (performance.now() < (this.lost.get(key) ?? 0)) return null;
    this.wood.set(key, null);
    picture(`kin/${key}.webp`).then(
      (image) => {
        this.wood.set(key, image);
        this.solid.set(key, solidity(image));
        for (const old of this.wood.keys()) if (this.wood.size > 8 && old !== key && old !== this.open) this.wood.delete(old);
        this.drawn = '';
      },
      () => {
        this.wood.delete(key);
        this.lost.set(key, performance.now() + AGAIN);
        if (this.open === key) this.host.tell('The branches did not load. Check your connection.');
      },
    );
    return null;
  }
  /** Its leaves in this week's color: green, then russet. Drawn once for each step of color. */
  private leaves(key: string, image: HTMLImageElement): HTMLCanvasElement {
    const red = Math.round(8 * ease(264, 296, this.view.day));
    const id = `${key} ${red}`;
    const have = this.tinted.get(id);
    if (have) return have;
    const c = make('canvas');
    [c.width, c.height] = [image.width, image.height / 2];
    const g = c.getContext('2d')!;
    const leaf = () => g.drawImage(image, 0, c.height, c.width, c.height, 0, 0, c.width, c.height);
    leaf();
    if (red) {
      const wash = (how: GlobalCompositeOperation, alpha: number, colour: string) => {
        g.globalCompositeOperation = how;
        g.globalAlpha = alpha;
        g.fillStyle = colour;
        g.fillRect(0, 0, c.width, c.height);
      };
      wash('source-atop', (red / 8) * 0.3, '#d0661f');
      wash('multiply', red / 8, '#ffc489');
      g.globalCompositeOperation = 'destination-in';
      g.globalAlpha = 1;
      leaf();
    }
    for (const [old, o] of this.tinted) {
      if (this.tinted.size < 4) break;
      o.width = 0; // a phone frees them only when told
      this.tinted.delete(old);
    }
    this.tinted.set(id, c);
    return c;
  }

  step(dt: number, view: TreeView): void {
    const { canvas, names, host } = this;
    const open = this.open !== null;
    this.view = view;
    if (!open && !this.shown) return;
    this.shown = host.still ? Number(open) : clamp(this.shown + (open ? dt * 2.4 : -dt * 3));
    canvas.style.opacity = this.shown.toFixed(3);
    canvas.style.visibility = this.shown ? 'visible' : 'hidden';
    canvas.style.pointerEvents = open ? 'auto' : 'none';
    names.style.visibility = open ? 'visible' : 'hidden';
    names.style.opacity = (open ? this.shown * (this.move ? ease(0.7, 1, this.move.t) : 1) : 0).toFixed(3);
    if (!open) return;
    if (this.move && this.wooden(this.open!) && (this.move.t += dt * 1.9) >= 1) {
      this.move = null;
      this.drawn = '';
    }
    const key = [view.w, view.h, view.foot | 0, devicePixelRatio, view.day.toFixed(1), view.night.toFixed(2), this.open, this.move?.t, this.pulled].join();
    if (key === this.drawn) return;
    this.drawn = key;
    this.paint();
  }

  /** Where each name goes: under its insect, or as near to that as it stays clear of the wood, of the other names, of the insects and
   *  of the caption. Pixels, before the drawing is pulled. */
  private seats(v: { k: number; x: number; y: number }): (readonly [number, number])[] {
    const { w, h, foot } = this.view;
    const wood = this.open === null ? undefined : this.solid.get(this.open);
    const key = [this.open, w, h, foot | 0, wood !== undefined, this.tags[0]?.offsetWidth].join();
    if (this.seated.key === key) return this.seated.at;
    const { tips } = this.branch!;
    const top = v.y - this.pulled;
    interface Box { x: number; y: number; w: number; h: number }
    const over = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const bodies = tips.map((t): Box => ({ x: v.x + (t.x - t.u * 0.45) * v.k, y: top + (t.y - t.u * 0.4) * v.k, w: t.u * 0.9 * v.k, h: t.u * 0.8 * v.k }));
    const written: Box[] = [];
    const icons: Box[] = [{ x: 0, y: 0, w: 58, h: 54 }, { x: w - 106, y: 0, w: 106, h: 58 }];
    const crossed = (b: Box): number => {
      if (!wood) return 0;
      let n = 0;
      for (let y = b.y; y <= b.y + b.h; y += 2)
        for (let x = b.x; x <= b.x + b.w; x += 2) if (wood[Math.round((y - top) / v.k) * PAGE.w + Math.round((x - v.x) / v.k)]! > 90) n += 4;
      return n;
    };
    const at = tips.map((t, k) => {
      const el = this.tags[k]!;
      const [wide, tall] = [el.offsetWidth, el.offsetHeight];
      if (foot < 480 && w > PAGE.w * v.k * 1.6) {
        // a phone on its side: low, with room to the left and the right
        const out = t.x < PAGE.w / 2 ? -1 : 1;
        return [v.x + (t.x + out * t.u * 0.6) * v.k + (out < 0 ? 2 - wide : -2), top + (t.y - t.u * 0.1) * v.k - tall / 2] as const;
      }
      let [least, seat]: [number, readonly [number, number]] = [Infinity, [0, 0]];
      for (let dy = -76; dy <= 44; dy += 4)
        for (let dx = -72; dx <= 72; dx += 8) {
          const x = clamp(v.x + t.x * v.k + dx - wide / 2, 3, w - wide - 3);
          const y = top + t.ny * v.k - 5 + dy;
          if (y + tall > foot - 1) continue;
          const b = { x: x + 5, y: y + 5, w: wide - 10, h: tall - 10 }; // the letters, without the room for a fingertip
          let bad = Math.abs(dx) * 0.6 + Math.abs(dy) * (dy < 0 ? 1.1 : 0.8) + crossed(b) * 0.9;
          for (const o of written) bad += over(b, o) * 4;
          // a name nearer to a neighbor would be read as the neighbor's
          const off = (o: Box) => Math.hypot(o.x + o.w / 2 - (b.x + b.w / 2), o.y + o.h / 2 - (b.y + b.h / 2));
          const own = off(bodies[k]!);
          for (const o of bodies) if (off(o) < own + 4) bad += o === bodies[k] ? 0 : 160 + (own - off(o)) * 6;
          for (const o of icons) bad += over(b, o) * 9;
          for (const o of bodies) bad += over(b, o) * 2;
          if (bad < least) [least, seat] = [bad, [x, y]];
        }
      written.push({ x: seat[0] + 3, y: seat[1] + 3, w: wide - 6, h: tall - 6 });
      return seat;
    });
    this.seated = { key, at };
    return at;
  }
  private poses(): Pose[] {
    const m = this.move;
    if (!m) return [{ key: this.open!, alpha: 1, size: 1, hinge: null }];
    const e = ease(0, 1, m.t);
    /** `wide`: the wider tree, which swells about the tapped place; otherwise the branch, whose foot sits on that place until it fills
     *  the page */
    const pose = (key: string, alpha: number, size: number, wide: boolean): Pose => {
      const f = (size - (wide ? NEAR : SEED)) / (1 - (wide ? NEAR : SEED));
      const [x, y] = m.at;
      const [hx, hy] = HEART;
      return { key, alpha, size, hinge: wide ? { px: lerp(hx, x, f), py: lerp(hy, y, f), x, y } : { px: lerp(x, hx, f), py: lerp(y, hy, f), x: hx, y: hy } };
    };
    const going = 1 - ease(0.25, 0.8, e);
    return m.out
      ? [pose(m.was, going, lerp(1, SEED, e), false), pose(this.open!, ease(0.15, 0.75, e), lerp(NEAR, 1, e), true)]
      : [pose(m.was, going, lerp(1, NEAR, e), true), pose(this.open!, ease(0.2, 0.8, e), lerp(SEED, 1, e), false)];
  }
  private paint(): void {
    const { w, h, foot, day, night } = this.view;
    const g = sharp(this.canvas, w, h);
    const v = this.stand();
    const scale = Math.max((foot * 1.06) / 1100, (w / 3300) * 1.05);
    drawLand(g, day, w, h, { scale, x: w / 2, y: foot - 200 * scale, veil: 0.5 }, () => (this.drawn = ''));
    const leafy = ease(116, 138, day) * (1 - ease(306, 330, day));
    const within = (p: Pose, draw: () => void) => {
      if (p.alpha <= 0.01) return;
      g.save();
      g.globalAlpha = p.alpha;
      g.translate(v.x, v.y);
      g.scale(v.k, v.k);
      if (p.hinge) {
        g.translate(p.hinge.px, p.hinge.py);
        g.scale(p.size, p.size);
        g.translate(-p.hinge.x, -p.hinge.y);
      }
      draw();
      g.restore();
    };
    const poses = this.poses();
    for (const p of poses)
      within(p, () => {
        const image = this.wooden(p.key);
        if (!image) return;
        g.drawImage(image, 0, 0, image.width, image.height / 2, -PAST, 0, PAGE.w + 2 * PAST, PAGE.h);
        if (leafy <= 0.01) return;
        g.globalAlpha = p.alpha * leafy;
        g.drawImage(this.leaves(p.key, image), -PAST, 0, PAGE.w + 2 * PAST, PAGE.h);
      });
    drawNight(g, night, w, h);
    const inked = (t: Twig) => (t.key ? this.branches[t.key]!.all.some(this.host.about) : this.host.about(t.s));
    for (const p of poses)
      within(p, () => {
        for (const t of this.branches[p.key]!.tips) {
          const f = this.figures.get(t.s);
          if (!f) continue;
          const ink = inked(t);
          g.save();
          g.translate(t.x, t.y);
          drawFigure(g, f, ink, t.u, t.m, ink ? 1 : 2);
          g.restore();
        }
      });
    // paper again above a low screen's drawing, behind the icons
    if (v.y < 0) {
      const shade = g.createLinearGradient(0, 0, 0, 56);
      shade.addColorStop(0, `${PAPER}e0`);
      shade.addColorStop(1, `${PAPER}00`);
      if (night < 0.5) {
        g.fillStyle = shade;
        g.fillRect(0, 0, w, 56);
      }
    }
    const seats = this.seats(v);
    this.branch!.tips.forEach((t, k) => {
      const el = this.tags[k]!;
      el.classList.toggle('pencil', !inked(t));
      const [x, y] = seats[k]!;
      el.style.transform = `translate(${x.toFixed(1)}px,${(y + this.pulled).toFixed(1)}px)`;
    });
  }
}
