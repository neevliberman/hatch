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

const KEEP = 24; // about 4 MB each on the graphics card

export class Shelf {
  private readonly gl: WebGL2RenderingContext;
  private readonly cast: readonly Species[];
  private readonly ready = new Map<number, Art>();
  private queue: number[] = [];
  constructor(gl: WebGL2RenderingContext, cast: readonly Species[]) {
    this.gl = gl;
    this.cast = cast;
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

  /** Draw what was asked for, for up to `ms`. `needed`: still wanted; the rest of the queue is dropped. */
  work(ms: number, needed: (s: number) => boolean): void {
    this.queue = this.queue.filter(needed);
    const end = performance.now() + ms;
    while (this.queue.length && performance.now() < end) {
      const s = this.queue.shift()!;
      const [ink, pencil] = [drawInsect(this.cast[s]!, true), drawInsect(this.cast[s]!, false)];
      const part = (a: typeof ink.body, b: typeof ink.body): Part => ({
        box: a.box,
        ink: drawingTexture(this.gl, a.canvas),
        pencil: drawingTexture(this.gl, b.canvas),
      });
      this.ready.set(s, { body: part(ink.body, pencil.body), wing: ink.wing && pencil.wing && part(ink.wing, pencil.wing) });
    }
    for (const [s, art] of this.ready) {
      if (this.ready.size <= KEEP) break;
      if (needed(s)) continue;
      for (const p of [art.body, art.wing]) if (p) for (const t of [p.ink, p.pencil]) this.gl.deleteTexture(t);
      this.ready.delete(s);
    }
  }
}
