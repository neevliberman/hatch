// The insects' drawings as textures. Drawing one takes a few milliseconds, so they are drawn one at a time between frames, and an
// insect flies in once its drawing is ready.
import { drawingTexture } from '../gl/gl.ts';
import { drawInsect } from './insects.ts';
import type { Box } from './pen.ts';
import type { Species } from './species.ts';

export interface Part {
  box: Box;
  /** the same drawing in ink and colour, and in pencil */
  ink: WebGLTexture;
  pencil: WebGLTexture;
}
export interface Art {
  body: Part;
  /** the right wing; the left is its mirror */
  wing: Part | null;
}

interface Sheet {
  box: Box;
  texture: WebGLTexture;
}
interface Drawn {
  body: Sheet;
  wing: Sheet | null;
}

const KEEP = 24; // about 4 MB each on the graphics card

export class Shelf {
  private readonly gl: WebGL2RenderingContext;
  private readonly cast: readonly Species[];
  private readonly ready = new Map<number, Art>();
  private queue: number[] = [];
  private half: { s: number; ink: Drawn } | null = null;
  constructor(gl: WebGL2RenderingContext, cast: readonly Species[]) {
    this.gl = gl;
    this.cast = cast;
  }

  private drop(...sheets: (WebGLTexture | undefined)[]): void {
    for (const t of sheets) if (t) this.gl.deleteTexture(t);
  }
  private draw(s: number, ink: boolean): Drawn {
    const { body, wing } = drawInsect(this.cast[s]!, ink);
    const sheet = (p: typeof body): Sheet => ({ box: p.box, texture: drawingTexture(this.gl, p.canvas) });
    return { body: sheet(body), wing: wing && sheet(wing) };
  }

  /** The drawing, or null until it has been drawn. */
  get(s: number): Art | null {
    const art = this.ready.get(s);
    if (art) {
      this.ready.delete(s); // back to the end: the ones longest unused go first
      this.ready.set(s, art);
      return art;
    }
    if (!this.queue.includes(s)) this.queue.push(s);
    return null;
  }

  /** Draw what was asked for, for up to `ms`: half an insect at the least. `needed`: still wanted; the rest of the queue is dropped. */
  work(ms: number, needed: (s: number) => boolean): void {
    this.queue = this.queue.filter(needed);
    if (this.half && this.half.s !== this.queue[0]) {
      this.drop(this.half.ink.body.texture, this.half.ink.wing?.texture);
      this.half = null;
    }
    const end = performance.now() + ms;
    while (this.queue.length && performance.now() < end) {
      const s = this.queue[0]!;
      if (!this.half) {
        this.half = { s, ink: this.draw(s, true) };
        continue;
      }
      const { ink } = this.half;
      const pencil = this.draw(s, false);
      this.half = null;
      this.queue.shift();
      const part = (a: Sheet, b: Sheet): Part => ({ box: a.box, ink: a.texture, pencil: b.texture });
      this.ready.set(s, { body: part(ink.body, pencil.body), wing: ink.wing && pencil.wing && part(ink.wing, pencil.wing) });
    }
    for (const [s, art] of this.ready) {
      if (this.ready.size <= KEEP) break;
      if (needed(s)) continue;
      this.drop(art.body.ink, art.body.pencil, art.wing?.ink, art.wing?.pencil);
      this.ready.delete(s);
    }
  }
}
