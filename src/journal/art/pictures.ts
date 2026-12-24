// The engravings: every insect, young stage and winter bed as a picture made ahead of time from a museum specimen or a photo of a
// living one (scripts/take-drawings.mjs), in two sizes: half for the meadow, whole for close by. Each is fetched when something first wants to show it. Where there is none, or no signal, the
// pen in this folder (insects.ts, stages.ts, hides.ts) draws it instead.
import { fileUrl } from '../../core/files.ts';
import type { Box } from './pen.ts';
import index from './pictures.json';
import type { Look } from './shelf.ts';
import type { Species } from './species.ts';

type Cut = [x: number, y: number, w: number, h: number, bx: number, by: number, bw: number, bh: number];
const CUTS = index.cuts as unknown as Record<string, [height: number, body: Cut, wing?: Cut]>;
const SMALL = index.small as Record<string, number>;
const TILE = 112; // pixels, in small.webp
const ACROSS = 10;
const HELD = 8; // decoded pictures waiting for their turn to become textures
const AGAIN = 20000; // ms, before one that could not be fetched is asked for again

/** Its name: "0" for the monarch, "0-young2" for its caterpillar; null when there is no picture of it. A bed thawed out is the same bed. */
export function pictureOf(atlas: number, look: Look): string | null {
  const id = look === 'itself' ? String(atlas) : `${atlas}-${look === 'thawed' ? 'winter' : look}`;
  return id in CUTS ? id : null;
}

const load = async (name: string): Promise<HTMLImageElement> => {
  const image = new Image();
  image.src = fileUrl(`journal/drawn/${name}.webp`);
  await image.decode();
  return image;
};

export interface Piece {
  box: Box;
  canvas: HTMLCanvasElement;
}

/** The pictures on their way from the server to the shelf. */
export class Pictures {
  private readonly held = new Map<string, HTMLImageElement | 'coming'>();
  private readonly lost = new Map<string, number>();

  /** What gives its body and wing, in ink or in pencil. 'coming': not here yet. null: there is none to be had, so draw it. */
  get(sp: Species, look: Look, near: boolean): ((ink: boolean) => { body: Piece; wing: Piece | null }) | 'coming' | null {
    const name = pictureOf(sp.i, look);
    const id = near ? name : `half/${name}`;
    if (!name || !id || performance.now() < (this.lost.get(id) ?? 0)) return null;
    const image = this.held.get(id);
    if (!image) this.fetch(id);
    if (!image || image === 'coming') return 'coming';
    this.held.delete(id);
    const [height, body, wing] = CUTS[name]!;
    return (ink) => ({ body: cut(image, body, height, ink), wing: wing ? cut(image, wing, height, ink) : null });
  }
  private fetch(id: string): void {
    this.held.set(id, 'coming');
    load(id).then(
      (image) => {
        this.held.set(id, image);
        const idle = [...this.held].filter(([, v]) => v !== 'coming');
        for (const [old] of idle.slice(0, -HELD)) this.held.delete(old); // whoever wanted it has gone
      },
      () => {
        this.held.delete(id);
        this.lost.set(id, performance.now() + AGAIN);
      },
    );
  }
}

/** One part of a picture on a canvas of its own. The pencil is stored as gray on black: how dark the lead lies. */
function cut(image: HTMLImageElement, [x, y, w, h, bx, by, bw, bh]: Cut, height: number, ink: boolean): Piece {
  const size = image.naturalHeight / (2 * height); // 1, or a half
  const canvas = document.createElement('canvas');
  canvas.width = w ? Math.ceil(w * size) : image.naturalWidth;
  canvas.height = Math.ceil(h * size);
  const g = canvas.getContext('2d', { willReadFrequently: !ink })!;
  g.drawImage(image, x * size, (ink ? y : y + height) * size, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  if (!ink) {
    const all = g.getImageData(0, 0, canvas.width, canvas.height);
    const { data } = all;
    for (let k = 0; k < data.length; k += 4) {
      data[k + 3] = data[k]!;
      data[k] = 68;
      data[k + 1] = 65;
      data[k + 2] = 70;
    }
    g.putImageData(all, 0, 0);
  }
  return { box: { x: bx, y: by, w: bw, h: bh }, canvas };
}

let sheet: Promise<HTMLImageElement> | null = null;
/** The small picture for a list, drawn on `g` once it is here. False when it could not be. */
export async function smallPicture(sp: Species, ink: boolean, g: CanvasRenderingContext2D): Promise<boolean> {
  const n = SMALL[sp.i];
  if (n === undefined) return false;
  try {
    const image = await (sheet ??= load('small'));
    const { width, height } = g.canvas;
    if (width) g.drawImage(image, (n % ACROSS) * TILE, (Math.floor(n / ACROSS) + (ink ? 0 : index.rows)) * TILE, TILE, TILE, 0, 0, width, height);
    return true;
  } catch {
    sheet = null; // ask again next time
    return false;
  }
}
