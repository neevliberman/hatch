// Every picture the meadow shows, as plain pixels ready for the graphics card: cut from an engraving, or drawn by the pen in this folder.
// It takes tens of milliseconds a piece on a phone, so it runs in a worker (studio.worker.ts) and the page goes on moving meanwhile.
import { drawInsect } from './insects.ts';
import type { DrawnStage } from './life.ts';
import { type Box, type Pen, sheetOfPaper } from './pen.ts';
import { drawPlant } from './plants.ts';
import { isWinterPlant, type PlantKind } from './flora.ts';
import type { Species } from './species.ts';
import { treeLine } from './trees.ts';

/** Where a part lies in an engraving, pixels, and the box it covers in the insect's own units. No width: all of it. */
export type Cut = [x: number, y: number, w: number, h: number, bx: number, by: number, bw: number, bh: number];
/** `picture`: the ink above, the pencil below, each `height` tall at full size. */
export type Order =
  | { make: 'plant'; kind: PlantKind; seed: number }
  | { make: 'trees' }
  | { make: 'picture'; url: string; height: number; parts: Cut[] }
  | { make: 'sketch'; sp: Species; look: 'itself' | 'winter' | 'thawed' | DrawnStage; seed: number };

export interface Sheet {
  box: Box;
  w: number;
  h: number;
  /** rows from the foot up, color already times alpha */
  pixels: Uint8Array;
}

/** All of a canvas, which is then empty: Safari counts a canvas's memory until it is collected, and allows a phone only so much. */
function empty(canvas: HTMLCanvasElement): ImageData {
  const all = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  canvas.width = canvas.height = 0;
  return all;
}
/** `h` rows from `top` on, `w` wide. `lead`: it is a pencil's, stored as gray on black: how dark the lead lies. */
function sheetOf(box: Box, { data, width }: ImageData, top: number, w: number, h: number, lead = false): Sheet {
  const pixels = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    let to = (h - 1 - y) * w * 4;
    for (let k = (top + y) * width * 4, end = k + w * 4; k < end; k += 4, to += 4) {
      const a = data[k + (lead ? 0 : 3)]!;
      if (!a) continue;
      pixels[to] = ((lead ? 68 : data[k]!) * a + 127) / 255;
      pixels[to + 1] = ((lead ? 65 : data[k + 1]!) * a + 127) / 255;
      pixels[to + 2] = ((lead ? 70 : data[k + 2]!) * a + 127) / 255;
      pixels[to + 3] = a;
    }
  }
  return { box, w, h, pixels };
}
function read({ box, canvas }: Pick<Pen, 'box' | 'canvas'>): Sheet {
  const all = empty(canvas);
  return sheetOf(box, all, 0, all.width, all.height);
}

async function cutOut(url: string, height: number, parts: Cut[]): Promise<Sheet[]> {
  const got = await fetch(url);
  if (!got.ok) throw new Error(`${got.status} ${url}`);
  const image = await createImageBitmap(await got.blob());
  const size = image.height / (2 * height); // 1, or a half
  // laid out one below another on a single canvas: reading a canvas can mean waiting for the graphics card, so it is done once
  let tall = 0;
  const pieces = parts.flatMap(([x, y, w, h, bx, by, bw, bh]) =>
    [true, false].map((ink) => {
      const piece = { x: x * size, y: (ink ? y : y + height) * size, w: w ? Math.ceil(w * size) : image.width, h: Math.ceil(h * size), top: tall, ink, box: { x: bx, y: by, w: bw, h: bh } };
      tall += piece.h;
      return piece;
    }),
  );
  const canvas = sheetOfPaper(Math.max(...pieces.map((p) => p.w)), tall);
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  for (const { x, y, w, h, top } of pieces) g.drawImage(image, x, y, w, h, 0, top, w, h);
  image.close();
  const all = empty(canvas);
  return pieces.map(({ box, top, w, h, ink }) => sheetOf(box, all, top, w, h, !ink));
}

/** An insect comes as its body in ink and in pencil, then its wing if it has one apart; anything else as one sheet. */
export async function work(order: Order): Promise<Sheet[]> {
  if (order.make === 'trees') return [read({ box: { x: 0, y: 0, w: 1, h: 1 }, canvas: treeLine() })];
  if (order.make === 'picture') return cutOut(order.url, order.height, order.parts);
  if (order.make === 'plant') {
    const { kind, seed } = order;
    return [read(isWinterPlant(kind) ? (await import('./hides.ts')).drawWinterPlant(kind, seed) : drawPlant(kind, seed))];
  }
  const { sp, look, seed } = order;
  let draw: (ink: boolean) => { body: Pick<Pen, 'box' | 'canvas'>; wing?: Pick<Pen, 'box' | 'canvas'> | null };
  if (look === 'itself') draw = (ink) => drawInsect(sp, ink);
  else if (look === 'winter' || look === 'thawed') {
    const { drawHide } = await import('./hides.ts');
    draw = (ink) => ({ body: drawHide(sp, seed, ink, look === 'winter')! });
  } else {
    const { drawStage } = await import('./stages.ts');
    draw = (ink) => ({ body: drawStage(sp.name, look, ink)! });
  }
  const [ink, pencil] = [draw(true), draw(false)];
  return [ink.body, pencil.body, ...(ink.wing && pencil.wing ? [ink.wing, pencil.wing] : [])].map(read);
}
