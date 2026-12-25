// The insects' drawings as textures: pictures fetched when first needed, or drawn by the pen where there is none. The work is done in the
// studio (studio.ts); here they are ordered, put on the graphics card between frames, and thrown away again. An insect flies in once its
// drawing is ready.
import { drawingTexture } from '../gl/gl.ts';
import type { Sheet } from './easel.ts';
import type { DrawnStage } from './life.ts';
import type { Box } from './pen.ts';
import { cuttingOf, pictureOf } from './pictures.ts';
import type { Species } from './species.ts';
import { make } from './studio.ts';

export interface Part {
  box: Box;
  /** the same drawing in ink and colour, and in pencil */
  ink: WebGLTexture;
  pencil: WebGLTexture;
  /** the corner of those pictures it takes up, and how far it runs from there, 0-1; without it, all of them */
  cut?: [x: number, y: number, w: number, h: number];
  /** the pencil is stored as gray on black: how dark the lead lies */
  gray?: boolean;
}
export interface Art {
  body: Part;
  /** the right wing; the left is its mirror */
  wing: Part | null;
}

const KEEP = 24; // about 1 MB each on the graphics card, 4 for the few seen close by

/** How an insect is drawn: as itself, in its winter bed (`asleep`: without the ground round it, which around.ts draws), or as the egg, caterpillar or pupa it is on another day. */
export type Look = 'itself' | 'winter' | 'asleep' | DrawnStage;
type Key = `${number} ${Look}${'' | ' near'}`;

const AT_ONCE = 10; // on order together: over a slow connection most of the time is waiting
const AGAIN = 20_000; // after a picture could not be had, ms
const RETRY = 4000; // after the pen's code could not, ms

/** One that has come, going to the graphics card a sheet at a time. */
interface Arrived {
  key: Key;
  sheets: Sheet[];
  textures: WebGLTexture[];
}

export class Shelf {
  private readonly gl: WebGL2RenderingContext;
  private readonly cast: readonly Species[];
  private readonly ready = new Map<Key, Art>();
  private queue: Key[] = [];
  private readonly ordered = new Set<Key>();
  private arrived: Arrived[] = [];
  /** when a picture may be asked for again that could not be had, and when a sketch may */
  private readonly lost = new Map<string, number>();
  constructor(gl: WebGL2RenderingContext, cast: readonly Species[]) {
    this.gl = gl;
    this.cast = cast;
  }

  private drop(...sheets: (WebGLTexture | undefined)[]): void {
    for (const t of sheets) if (t) this.gl.deleteTexture(t);
  }
  private isLost(what: string): boolean {
    return performance.now() < (this.lost.get(what) ?? 0);
  }
  /** Order it: cut from its picture, or drawn by the pen when that could not be had. */
  private order(key: Key): void {
    const [line, look, close] = key.split(' ') as [string, Look, string?];
    const s = Number(line);
    const sp = this.cast[s]!;
    const near = close !== undefined;
    const cutting = cuttingOf(sp.i, look, near);
    const missing = !cutting || this.isLost(cutting.url);
    if (missing && (near || this.isLost(key))) return; // for near, the half-size one is better than the pen's
    this.ordered.add(key);
    make(missing ? { make: 'sketch', sp, look, seed: s * 7 + 3 } : cutting).then(
      (sheets) => this.arrived.push({ key, sheets, textures: [] }),
      () => {
        this.ordered.delete(key);
        this.lost.set(missing ? key : cutting.url, performance.now() + (missing ? RETRY : AGAIN));
      },
    );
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

  /** Order what was asked for since the last call, and put what has come on the graphics card for up to `ms`: one insect at the least.
   *  `needed`: still wanted, so not to be thrown away. */
  work(ms: number, needed: (s: number) => boolean): void {
    const wanted = (key: Key) => needed(parseInt(key));
    this.queue = this.queue.filter(wanted);
    for (const key of this.queue) if (this.ordered.size < AT_ONCE && !this.ordered.has(key)) this.order(key);
    const end = performance.now() + ms;
    for (let done = 0; this.arrived.length && (!done || performance.now() < end); ) {
      const { key, sheets, textures } = this.arrived[0]!;
      const here = wanted(key);
      if (here) textures.push(drawingTexture(this.gl, sheets[textures.length]!));
      if (here && textures.length < sheets.length) continue;
      this.arrived.shift();
      done++;
      this.ordered.delete(key);
      this.queue = this.queue.filter((k) => k !== key);
      const part = (k: number): Part => ({ box: sheets[k]!.box, ink: textures[k]!, pencil: textures[k + 1]! });
      if (here) this.ready.set(key, { body: part(0), wing: sheets.length > 2 ? part(2) : null });
      else this.drop(...textures);
    }
    for (const [key, art] of this.ready) {
      if (this.ready.size <= KEEP) break;
      if (wanted(key)) continue;
      this.drop(art.body.ink, art.body.pencil, art.wing?.ink, art.wing?.pencil);
      this.ready.delete(key);
    }
  }
}
