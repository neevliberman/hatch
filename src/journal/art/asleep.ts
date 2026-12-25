// The pictures of the sleepers of winter: where each is in the sheet, how large it is, and what it lies in (scripts/take-drawings.mjs).
import type { BedKind, Box4 } from '../rules/beds.ts';
import data from '../meadow/beds.json';

/** where it is in the sheet; its box; the height of its own picture in pixels; and how far along that its stem stands */
export type Entry = [kind: BedKind, x: number, y: number, w: number, h: number, bx: number, by: number, bw: number, bh: number, tall: number, stem?: number];
export const OF = data.of as unknown as Record<string, Entry | undefined>;
/** Those that hang from a twig or a stem: the same drawing with its twig going on past the page, from the lower left corner of the other. */
const NEAR = data.near as unknown as Record<string, [tall: number, box: Box4] | undefined>;

export const boxOf = ([, , , , , , , w, h, , stem]: Entry) => ({ x: -w * (stem ?? 0.5), y: -h / 2, w, h });
/** on a twig or a blade that goes on past the page */
export const hangs = (atlas: number): boolean => NEAR[atlas] !== undefined;
/** Its own picture, for close by. */
export function nearOf(atlas: number): { path: string; tall: number; box: Box4 } | null {
  const e = OF[atlas];
  if (!e) return null;
  const { x, y, w, h } = boxOf(e);
  const near = NEAR[atlas];
  if (!near) return { path: `beds/${atlas}-bed.webp`, tall: e[9], box: [x, y, w, h] };
  const [left, low, wide, high] = near[1];
  return { path: `beds/${atlas}-near.webp`, tall: near[0], box: [x + left, y + low, wide, high] };
}
