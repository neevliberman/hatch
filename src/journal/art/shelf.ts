// The insects' drawings as textures: pictures fetched when first needed (pictures.ts), or drawn here where there is none. Either takes a
// few milliseconds, so they are made one at a time between frames, and an insect flies in once its drawing is ready.
import { drawingTexture } from '../gl/gl.ts';
import { drawInsect } from './insects.ts';
import { hides, stages } from './later.ts';
import type { DrawnStage } from './life.ts';
import type { Box, Pen } from './pen.ts';
import { pictureOf, Pictures } from './pictures.ts';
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

const KEEP = 24; // about 1 MB each on the graphics card, 4 for the few seen close by

/** How an insect is drawn: as itself, in its winter bed (`thawed`: once the snow has gone), or as the egg, caterpillar or pupa it is on another day. */
export type Look = 'itself' | 'winter' | 'thawed' | DrawnStage;
type Key = `${number} ${Look}${'' | ' near'}`;

export class Shelf {
  private readonly gl: WebGL2RenderingContext;
  private readonly cast: readonly Species[];
  private readonly pictures = new Pictures();
  private readonly ready = new Map<Key, Art>();
  private queue: Key[] = [];
  private half: { key: Key; ink: Drawn; draw: (ink: boolean) => Drawn } | null = null;
  constructor(gl: WebGL2RenderingContext, cast: readonly Species[]) {
    this.gl = gl;
    this.cast = cast;
  }

  private drop(...sheets: (WebGLTexture | undefined)[]): void {
    for (const t of sheets) if (t) this.gl.deleteTexture(t);
  }
  /** Draws it, in ink or in pencil. Null while its picture, or the code that draws it, is still on its way. */
  private hand(key: Key): ((ink: boolean) => Drawn) | null {
    const [line, look, near] = key.split(' ') as [string, Look, string?];
    const s = Number(line);
    const sp = this.cast[s]!;
    const sheet = (p: { box: Box; canvas: HTMLCanvasElement }): Sheet => ({ box: p.box, texture: drawingTexture(this.gl, p.canvas) });
    type Sketch = Pick<Pen, 'box' | 'canvas'>;
    const whole = ({ body, wing }: { body: Sketch; wing?: Sketch | null }): Drawn => ({ body: sheet(body), wing: wing ? sheet(wing) : null });
    const picture = this.pictures.get(sp, look, near !== undefined);
    if (picture === 'coming') return null;
    if (picture) return (ink) => whole(picture(ink));
    if (near) return null; // the half-size one is better than the pen's; asked for again later
    if (look === 'itself') return (ink) => whole(drawInsect(sp, ink));
    if (look === 'winter' || look === 'thawed') {
      const kit = hides();
      return kit && ((ink) => whole({ body: kit.drawHide(sp, s * 7 + 3, ink, look === 'winter')! }));
    }
    const kit = stages();
    return kit && ((ink) => whole({ body: kit.drawStage(sp.name, look, ink)! }));
  }

  /** The drawing, or null until it has been drawn. `near`: it is seen close by, and gets finer once that is here. */
  get(s: number, look: Look = 'itself', near = false): Art | null {
    return (near && pictureOf(this.cast[s]!.i, look) && this.take(`${s} ${look} near`)) || this.take(`${s} ${look}`);
  }
  private take(key: Key): Art | null {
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
      if (!this.half) {
        const key = this.queue[0]!;
        const draw = this.hand(key);
        if (draw) this.half = { key, ink: draw(true), draw };
        else waiting.push(this.queue.shift()!);
        continue;
      }
      const { key, ink, draw } = this.half;
      this.queue.splice(this.queue.indexOf(key), 1);
      this.half = null;
      const drawn = draw(false);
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
