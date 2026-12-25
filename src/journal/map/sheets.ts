// The engraved map: the pen on the land and the water, and every tree crown, drawn ahead of time from real land cover and heights. Red is
// the pen on land, green the pen on water, blue the crowns, each its own shade; ground.ts inks them for the day. Until it is here, and
// without a signal, the plain washes show.
//
// From closer the pen would grow thick, so there is a second drawing with twice as many lines, cut into 4 by 4 sheets. Those in view
// are laid out, six at most, and the farthest forgotten.
import { bind } from '../gl/gl.ts';
import { noPicture, pictureTexture } from '../gl/picture.ts';
import { clamp } from '../rules/maths.ts';
import { finer, sheetsNear } from '../rules/sheets.ts';
import { unitsPerPixel } from '../rules/zoom.ts';
import type { View } from '../view.ts';

const AGAIN = 20_000; // ms, after one could not be had
const REST = 8; // seconds in a meadow, after which the sheets are given up
interface Laid {
  name: string;
  texture: WebGLTexture | null;
  /** how clearly it shows, 0-1 */
  k: number;
}

export class Sheets {
  /** 0 the washes, 1 the engraving */
  shown = 0;
  /** 0-1: how far the finer drawing has taken over */
  fine = 0;
  private readonly gl: WebGL2RenderingContext;
  private readonly still: boolean;
  private readonly none: WebGLTexture;
  private whole: WebGLTexture | null = null;
  private asked = false;
  /** for how long the map has been out of sight, seconds */
  private unseen = 0;
  private readonly laid: (Laid | null)[] = Array.from({ length: 6 }, () => null);
  private readonly lost = new Map<string, number>();

  constructor(gl: WebGL2RenderingContext, still: boolean) {
    this.gl = gl;
    this.still = still;
    this.none = noPicture(gl);
  }

  /** Something still changes by itself. */
  get busy(): boolean {
    return (this.whole !== null && this.shown < 1) || this.laid.some((o) => o?.texture && o.k < 1);
  }

  /** `passing`: the opening falls through the map without stopping: the nearest two will do. */
  step(dt: number, v: View, fit: number, passing: boolean): void {
    if (!this.asked) this.fetchWhole(v.ratio / unitsPerPixel(v, fit));
    // it is drawn by the pen of the opening, so it must be there from the first line, or come up softly behind the finished map
    if (this.whole) this.shown = this.still || v.drawn < 0.05 ? 1 : clamp(this.shown + dt * 1.6);
    this.fine = this.whole ? 1 - finer(v.R / fit) : 0;
    this.unseen = v.dive >= 1 ? this.unseen + dt : 0;
    if (this.unseen > REST) this.forget();
    if (!this.fine || v.dive >= 1) return;
    const names = sheetsNear(v).slice(0, passing ? 2 : undefined);
    for (const name of names) {
      if (this.laid.some((o) => o?.name === name) || performance.now() < (this.lost.get(name) ?? 0)) continue;
      let n = this.laid.indexOf(null);
      if (n < 0) n = this.laid.findIndex((o) => !names.includes(o!.name));
      if (n < 0) continue;
      this.gl.deleteTexture(this.laid[n]?.texture ?? null);
      const o: Laid = { name, texture: null, k: 0 };
      this.laid[n] = o;
      pictureTexture(this.gl, `view/map${name}.webp`, { small: true }).then(
        (t) => {
          if (this.laid[n] === o) o.texture = t;
          else this.gl.deleteTexture(t);
        },
        () => {
          this.lost.set(name, performance.now() + AGAIN);
          if (this.laid[n] === o) this.laid[n] = null;
        },
      );
    }
    for (const o of this.laid) if (o?.texture) o.k = this.still ? 1 : clamp(o.k + dt * 2.5);
  }
  /** Down in a meadow: a phone needs the room, over 20 MB a sheet, and they come back from the browser's own store. */
  private forget(): void {
    this.laid.forEach((o, n) => {
      this.gl.deleteTexture(o?.texture ?? null);
      this.laid[n] = null;
    });
  }
  /** At half the size where the screen has no more pixels than that for the whole map. */
  private fetchWhole(sharp: number): void {
    this.asked = true;
    pictureTexture(this.gl, `view/map${sharp < 160 ? '-half' : ''}.webp`, { small: true }).then(
      (t) => {
        bind(this.gl, 0, t);
        const sharper = this.gl.getExtension('EXT_texture_filter_anisotropic');
        if (sharper) this.gl.texParameteri(this.gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        this.whole = t;
      },
      () => setTimeout(() => (this.asked = false), AGAIN),
    );
  }

  /** Its uniforms, with its pictures on slots `slot` to `slot` + 6. */
  uniforms(slot: number): Record<string, number | number[]> {
    const { gl } = this;
    const out: Record<string, number | number[]> = { uAtlas: this.shown, uFine: this.fine, uPenT: bind(gl, slot, this.whole ?? this.none) };
    this.laid.forEach((o, n) => {
      const here = o?.texture;
      out[`uF${n}`] = bind(gl, slot + 1 + n, here || this.none);
      out[`uTile${n}`] = here ? [Number(o.name[0]), Number(o.name[1]), o.k] : [9, 9, 0];
    });
    return out;
  }
}
