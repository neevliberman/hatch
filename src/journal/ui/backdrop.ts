// The land behind the tree and the search guide: the same engraved view the meadows have (meadow/landscape.ts), on an ordinary canvas,
// down to a little below its horizon.
import { fileUrl } from '../../core/files.ts';
import { LAND, type Look, looksOn, MIDDLE } from '../rules/landscape.ts';

const LOW = 1100; // rows of the picture kept: the rest is near ground, which these drawings have of their own
const AGAIN = 20_000; // ms
const kept = new Map<Look, HTMLCanvasElement>();
const coming = new Set<Look>();
const lost = new Map<Look, number>();

export async function picture(path: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = fileUrl(`journal/${path}`);
  await image.decode();
  return image;
}

/** `whole`: the middle of the picture is not enough, as on a phone turned on its side. */
function view(look: Look, whole: boolean, come: () => void): HTMLCanvasElement | null {
  const have = kept.get(look);
  const enough = have && (!whole || have.width / have.height > MIDDLE / LOW + 0.1);
  if (enough || coming.has(look) || performance.now() < (lost.get(look) ?? 0)) return have ?? null;
  coming.add(look);
  const middle = !whole;
  picture(`view/${look}${middle ? '-mid' : ''}.webp`)
    .then(
      (image) => {
        const c = document.createElement('canvas');
        const k = middle ? 0.5 : 0.6;
        [c.width, c.height] = [image.width * k, LOW * k];
        c.getContext('2d')!.drawImage(image, 0, 0, image.width, LOW, 0, 0, c.width, c.height);
        kept.set(look, c);
      },
      () => lost.set(look, performance.now() + AGAIN),
    )
    .finally(() => {
      coming.delete(look);
      come();
    });
  return have ?? null;
}

/** `scale`: screen pixels to one of the picture's. (x, y): where its middle and its horizon lie. `veil`: how much paper lies over it, 0-1.
 *  `come`: called when a picture that was missing is here. */
export function drawLand(g: CanvasRenderingContext2D, day: number, w: number, h: number, o: { scale: number; x: number; y: number; veil: number }, come: () => void): void {
  g.globalAlpha = 1;
  g.fillStyle = '#f8f2e6';
  g.fillRect(0, 0, w, h);
  const { from, to, mix } = looksOn(day);
  const whole = w + 2 * Math.abs(o.x - w / 2) > MIDDLE * o.scale;
  for (const [look, a] of [[from, mix < 1 ? 1 : 0], [to, mix]] as const) {
    const c = a > 0 ? view(look, whole, come) : null;
    if (!c) continue;
    g.globalAlpha = a;
    const wide = (c.width / c.height) * LOW * o.scale;
    g.drawImage(c, o.x - wide / 2, o.y - LAND.horizon * o.scale, wide, LOW * o.scale);
  }
  g.globalAlpha = o.veil;
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 1;
}
/** Night falls over a finished drawing. */
export function drawNight(g: CanvasRenderingContext2D, night: number, w: number, h: number): void {
  if (night <= 0.01) return;
  g.save();
  g.globalAlpha = Math.min(1, night);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#5b6aa3';
  g.fillRect(0, 0, w, h);
  g.restore();
}
/** A canvas as large as the screen, at its sharpness, ready to draw in CSS pixels. */
export function sharp(c: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
  const dense = Math.min(devicePixelRatio, 2);
  if (c.width !== Math.round(w * dense) || c.height !== Math.round(h * dense)) [c.width, c.height] = [Math.round(w * dense), Math.round(h * dense)];
  const g = c.getContext('2d')!;
  g.setTransform(dense, 0, 0, dense, 0, 0);
  g.globalAlpha = 1;
  g.imageSmoothingQuality = 'high';
  return g;
}
