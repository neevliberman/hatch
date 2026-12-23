// The insects' drawings as textures. Drawing one takes a few milliseconds, so they are drawn one at a time between frames, and an
// insect flies in once its drawing is ready.
import { drawingTexture } from '../gl/gl.ts';
import { drawInsect } from './insects.ts';
import { hides, stages } from './later.ts';
import type { DrawnStage } from './life.ts';
import type { Box, Pen } from './pen.ts';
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

/** How an insect is drawn: as itself, in its winter bed (`thawed`: once the snow has gone), or as the egg, caterpillar or pupa it is on another day. */
export type Look = 'itself' | 'winter' | 'thawed' | DrawnStage;
type Key = `${number} ${Look}`;

export class Shelf {
  private readonly gl: WebGL2RenderingContext;
  private readonly cast: readonly Species[];
  private readonly ready = new Map<Key, Art>();
  private queue: Key[] = [];
  private half: { key: Key; ink: Drawn } | null = null;
  constructor(gl: WebGL2RenderingContext, cast: readonly Species[]) {
    this.gl = gl;
    this.cast = cast;
  }

  private drop(...sheets: (WebGLTexture | undefined)[]): void {
    for (const t of sheets) if (t) this.gl.deleteTexture(t);
  }
  /** Null while the code that draws it is still on its way. */
  private draw(key: Key, ink: boolean): Drawn | null {
    const [line, look] = key.split(' ') as [string, Look];
    const s = Number(line);
    const sp = this.cast[s]!;
    const sheet = (p: Pick<Pen, 'box' | 'canvas'>): Sheet => ({ box: p.box, texture: drawingTexture(this.gl, p.canvas) });
    if (look === 'itself') {
      const { body, wing } = drawInsect(sp, ink);
      return { body: sheet(body), wing: wing && sheet(wing) };
    }
    const pen = look === 'winter' || look === 'thawed' ? hides()?.drawHide(sp, s * 7 + 3, ink, look === 'winter') : stages()?.drawStage(sp.name, look, ink);
    return pen ? { body: sheet(pen), wing: null } : null;
  }

  /** The drawing, or null until it has been drawn. */
  get(s: number, look: Look = 'itself'): Art | null {
    const key: Key = `${s} ${look}`;
    const art = this.ready.get(key);
    if (art) {
      this.ready.delete(key); // back to the end: the ones longest unused go first
      this.ready.set(key, art);
      return art;
    }
    if (!this.queue.includes(key)) this.queue.push(key);
    return null;
  }

  /** Draw what was asked for since the last call, for up to `ms`: half an insect at the least. `needed`: still wanted, so not to be
   *  thrown away. */
  work(ms: number, needed: (s: number) => boolean): void {
    const wanted = (key: Key) => needed(parseInt(key));
    this.queue = this.queue.filter(wanted);
    if (this.half && !this.queue.includes(this.half.key)) {
      this.drop(this.half.ink.body.texture, this.half.ink.wing?.texture);
      this.half = null;
    }
    const end = performance.now() + ms;
    const waiting: Key[] = [];
    while (this.queue.length && performance.now() < end) {
      const key = this.half?.key ?? this.queue[0]!;
      const drawn = this.draw(key, !this.half);
      if (!this.half && drawn) {
        this.half = { key, ink: drawn };
        continue;
      }
      this.queue.splice(this.queue.indexOf(key), 1);
      if (!this.half || !drawn) {
        waiting.push(key);
        continue;
      }
      const { ink } = this.half;
      this.half = null;
      const part = (a: Sheet, b: Sheet): Part => ({ box: a.box, ink: a.texture, pencil: b.texture });
      this.ready.set(key, { body: part(ink.body, drawn.body), wing: ink.wing && drawn.wing && part(ink.wing, drawn.wing) });
    }
    this.queue.push(...waiting);
    for (const [key, art] of this.ready) {
      if (this.ready.size <= KEEP) break;
      if (wanted(key)) continue;
      this.drop(art.body.ink, art.body.pencil, art.wing?.ink, art.wing?.pencil);
      this.ready.delete(key);
    }
  }
}
