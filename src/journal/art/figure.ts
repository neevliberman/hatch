// The same engravings on an ordinary canvas, for the drawings that are not made by the graphics card: the family tree, "Flies with".
import type { Box } from './pen.ts';
import { cuttingOf } from './pictures.ts';
import type { Species } from './species.ts';
import type { Sheet } from './easel.ts';
import { make } from './studio.ts';

interface Part {
  box: Box;
  ink: HTMLCanvasElement;
  pencil: HTMLCanvasElement;
}
export interface Figure {
  body: Part;
  wing: Part | null;
  /** what it covers with its wings spread, in its own units: from `y0` up to `y1`, and `x1` to either side */
  y0: number;
  y1: number;
  x1: number;
}

const KEEP = 24; // about half a megabyte each
const AGAIN = 20_000; // ms, after one could not be had

/** From the graphics card's order, rows from the foot up and color already times alpha, to a canvas's. */
function canvasOf({ w, h, pixels }: Sheet): HTMLCanvasElement {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  const g = c.getContext('2d')!;
  const image = g.createImageData(w, h);
  const { data } = image;
  for (let y = 0; y < h; y++)
    for (let k = y * w * 4, end = k + w * 4, to = (h - 1 - y) * w * 4; k < end; k += 4, to += 4) {
      const a = pixels[k + 3]!;
      if (!a) continue;
      for (let i = 0; i < 3; i++) data[to + i] = (pixels[k + i]! * 255) / a;
      data[to + 3] = a;
    }
  g.putImageData(image, 0, 0);
  return c;
}

export class Figures {
  private readonly cast: readonly Species[];
  private readonly come: () => void;
  private readonly ready = new Map<number, Figure>();
  private readonly coming = new Set<number>();
  private readonly lost = new Map<number, number>();
  /** `come`: another one can be drawn */
  constructor(cast: readonly Species[], come: () => void) {
    this.cast = cast;
    this.come = come;
  }

  /** The drawing of insect `s`; null until it is here. */
  get(s: number): Figure | null {
    const have = this.ready.get(s);
    if (have) {
      this.ready.delete(s); // back to the end: the ones longest unused go first
      this.ready.set(s, have);
      return have;
    }
    if (!this.coming.has(s) && performance.now() >= (this.lost.get(s) ?? 0)) void this.fetch(s);
    return null;
  }
  has(s: number): boolean {
    return this.ready.has(s);
  }

  private async fetch(s: number): Promise<void> {
    this.coming.add(s);
    try {
      const sp = this.cast[s]!;
      const cut = cuttingOf(sp.i, 'itself', false);
      const sheets = await make(cut ?? { make: 'sketch', sp, look: 'itself', seed: s * 7 + 3 });
      const part = (k: number): Part => ({ box: sheets[k]!.box, ink: canvasOf(sheets[k]!), pencil: canvasOf(sheets[k + 1]!) });
      const [body, wing] = [part(0), sheets.length > 2 ? part(2) : null];
      const boxes = wing ? [body.box, wing.box] : [body.box];
      this.ready.set(s, {
        body,
        wing,
        y0: Math.min(...boxes.map((b) => b.y)),
        y1: Math.max(...boxes.map((b) => b.y + b.h)),
        x1: Math.max(...boxes.map((b) => b.x + b.w)),
      });
      for (const [old, f] of this.ready) {
        if (this.ready.size <= KEEP) break;
        for (const p of [f.body, f.wing]) if (p) p.ink.width = p.pencil.width = 0; // a phone frees them only when told
        this.ready.delete(old);
      }
      this.come();
    } catch {
      this.lost.set(s, performance.now() + AGAIN);
    } finally {
      this.coming.delete(s);
    }
  }
}

/** Draw it about the canvas's origin. `u`: pixels to one of its units; `middle`: the height, in its units, that lies on the origin;
 *  `times`: how often the pen goes over it, since pencil is lost among leaves. */
export function drawFigure(g: CanvasRenderingContext2D, f: Figure, ink: boolean, u: number, middle: number, times = 1): void {
  const put = (p: Part, mirror: 1 | -1) => {
    g.save();
    g.scale(mirror, 1);
    g.drawImage(ink ? p.ink : p.pencil, p.box.x * u, (middle - p.box.y - p.box.h) * u, p.box.w * u, p.box.h * u);
    g.restore();
  };
  for (let n = 0; n < times; n++) {
    if (f.wing) {
      put(f.wing, 1);
      put(f.wing, -1);
    }
    put(f.body, 1);
  }
}
