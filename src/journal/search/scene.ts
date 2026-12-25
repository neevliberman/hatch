// A drawing of the plant to look at, for a search guide (ui/guide.ts): what it is made of, and how it goes through the year.

/** In plant widths from the foot of the plant, y up. */
type At = readonly [x: number, y: number];
export interface Brush {
  g: CanvasRenderingContext2D;
  /** pixels to a plant's width */
  u: number;
  day: number;
  images: Readonly<Record<string, HTMLImageElement>>;
  /** a layer, where it belongs */
  lay(name: string, alpha?: number, size?: number, at?: At, mirror?: number): void;
  /** a small thing, by its middle */
  put(name: string, at: At, alpha: number, size?: number, turn?: number): void;
  place(at: At): [number, number];
  /** there from about day `a` to about day `d` */
  during(a: number, b: number, c: number, d: number): number;
  /** snow on the ground, and the night, over everything drawn so far */
  weather(): void;
}
export interface Scene {
  /** left, top, width, height */
  layer: Readonly<Record<string, readonly [number, number, number, number]>>;
  size: Readonly<Record<string, readonly [number, number]>>;
  /** the folder of a picture, if not the common one */
  from: Readonly<Record<string, string>>;
  /** how much of its height a screen shows at least */
  high: number;
  /** the height the eye rests at on a day */
  eye(day: number): number;
  paint(b: Brush): void;
}

export const INK = '#29262c';
/** A round close-up in the soil, and the line up to the small ring round what it shows. */
export function closeUp({ g, u, place, put }: Brush, lens: string, at: At, of: At, bend: At, to: At, alpha: number, size: number, ring = 0.035): void {
  if (alpha <= 0.01) return;
  g.globalAlpha = alpha;
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(...place([of[0] + (to[0] > of[0] ? 0.4 : -0.4) * ring, of[1] - 0.9 * ring]));
  g.quadraticCurveTo(...place(bend), ...place(to));
  g.stroke();
  g.beginPath();
  g.arc(...place(of), u * ring, 0, 7);
  g.stroke();
  put(lens, at, alpha, size);
  g.globalAlpha = 1;
}
