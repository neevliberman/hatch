// The engravings: every insect, young stage and winter bed as a picture made ahead of time from a museum specimen or a photo of a
// living one (scripts/take-drawings.mjs), in two sizes: half for the meadow, whole for close by. Each is fetched when something first
// wants to show it. Where there is none, or no signal, the pen in this folder (insects.ts, stages.ts, hides.ts) draws it instead.
import { fileUrl } from '../../core/files.ts';
import { nearOf } from './asleep.ts';
import type { Cut, Order } from './easel.ts';
import index from './pictures.json';
import type { Look } from './shelf.ts';
import type { Species } from './species.ts';

const CUTS = index.cuts as unknown as Record<string, [height: number, ...parts: Cut[]]>;
const SMALL = index.small as Record<string, number>;
const TILE = 112; // pixels, in small.webp
const ACROSS = 10;

/** Its name: "0" for the monarch, "0-young2" for its caterpillar; null when there is no picture of it. */
export function pictureOf(atlas: number, look: Look): string | null {
  const id = look === 'itself' ? String(atlas) : `${atlas}-${look}`;
  return id in CUTS ? id : null;
}

/** What an insect covers with its wings spread, in its own units: from `low` up to `high`, and `wide` to either side. */
export function reachOf(atlas: number): { low: number; high: number; wide: number } {
  const parts = CUTS[String(atlas)]?.slice(1) as Cut[] | undefined;
  if (!parts?.length) return { low: -0.75, high: 0.75, wide: 1 };
  return { low: Math.min(...parts.map((p) => p[5])), high: Math.max(...parts.map((p) => p[5] + p[7])), wide: Math.max(...parts.map((p) => p[4] + p[6])) };
}
/** How tall an insect is drawn beside its width, wings spread. */
export function shapeOf(atlas: number): number {
  const { low, high, wide } = reachOf(atlas);
  return (high - low) / (2 * wide);
}

const load = async (name: string): Promise<HTMLImageElement> => {
  const image = new Image();
  image.src = fileUrl(`journal/drawn/${name}.webp`);
  await image.decode();
  return image;
};

/** What cuts it out of its picture: the half-size one for the meadow, the whole one for close by. */
export function cuttingOf(atlas: number, look: Look, near: boolean): (Order & { make: 'picture' }) | null {
  const bed = look === 'asleep' ? nearOf(atlas) : null;
  if (bed) return { make: 'picture', url: fileUrl(`journal/${bed.path}`), height: bed.tall, parts: [[0, 0, 0, bed.tall, ...bed.box]] };
  const name = pictureOf(atlas, look);
  if (!name) return null;
  const [height, ...parts] = CUTS[name]!;
  return { make: 'picture', url: fileUrl(`journal/drawn/${near ? '' : 'half/'}${name}.webp`), height, parts };
}

let sheet: Promise<HTMLImageElement> | null = null;
let here: HTMLImageElement | null = null;
/** The small picture straight away, `size` pixels across with its corner on (x, y). False, and `come` is called once it can be. */
export function putSmall(g: CanvasRenderingContext2D, sp: Species, ink: boolean, x: number, y: number, size: number, come: () => void): boolean {
  const n = SMALL[sp.i];
  if (n === undefined) return false;
  if (here) g.drawImage(here, (n % ACROSS) * TILE, (Math.floor(n / ACROSS) + (ink ? 0 : index.rows)) * TILE, TILE, TILE, x, y, size, size);
  else (sheet ??= load('small')).then((image) => ((here = image), come()), () => (sheet = null));
  return here !== null;
}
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
