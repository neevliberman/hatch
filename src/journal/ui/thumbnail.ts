// A small drawing of an insect, for the lists on the sheets.
import { smallPicture } from '../art/pictures.ts';
import type { Species } from '../art/species.ts';
import { make } from './dom.ts';

export interface ThumbnailLook {
  /** ink and color; pencil without */
  ink?: boolean;
  /** pixels of canvas to a side: twice what the page shows */
  size?: number;
}

export function thumbnail(sp: Species, { ink = false, size = 112 }: ThumbnailLook = {}): HTMLCanvasElement {
  const c = make('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  void smallPicture(sp, ink, g).then((there) => (there ? undefined : pen(sp, ink, size, g)));
  return c;
}

/** Without a picture, by our own pen. */
async function pen(sp: Species, ink: boolean, size: number, g: CanvasRenderingContext2D): Promise<void> {
  const { drawInsect } = await import('../art/insects.ts');
  if (!g.canvas.width) return;
  const { body, wing } = drawInsect(sp, ink);
  const parts = wing ? [wing, body] : [body];
  const low = Math.min(...parts.map((p) => p.box.y));
  const high = Math.max(...parts.map((p) => p.box.y + p.box.h));
  const half = Math.max(...parts.map((p) => p.box.x + p.box.w));
  const scale = (0.96 * size) / Math.max(high - low, 2 * half);
  const middle = (low + high) / 2;
  const put = ({ box, canvas }: typeof body, mirror: 1 | -1) => {
    g.setTransform(mirror, 0, 0, 1, size / 2, size / 2);
    g.drawImage(canvas, box.x * scale, (middle - box.y - box.h) * scale, box.w * scale, box.h * scale);
  };
  if (wing) for (const side of [1, -1] as const) put(wing, side);
  put(body, 1);
  for (const p of parts) p.canvas.width = p.canvas.height = 0; // free its memory now
}
