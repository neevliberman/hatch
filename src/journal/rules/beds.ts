// Winter in one place: a wood, a meadow and a pond cut open from the twigs to the deep soil, every insect where it really sleeps. Which
// place each gets, and how far one can look around. Meters from the spot; the ground line is y = 0.
import { clamp } from './maths.ts';
import { FOV, R_MEADOW, S, type Screen } from './zoom.ts';

export type BedKind = 'twig' | 'bark' | 'wood' | 'stem' | 'leafwood' | 'leafmead' | 'soil' | 'pond';
export type Place = readonly [kind: BedKind, x: number, y: number];
export interface At {
  x: number;
  y: number;
}
export type Box4 = readonly [left: number, low: number, right: number, high: number];

/** Where a visitor comes in: at the cocoons on the bare branch, the one calm place with a single thing to look at. */
export const DOOR: At = { x: 0.42, y: 0.98 };
/** Where else one of a kind can sleep, once its own kind of place is full. */
const ELSE: Record<BedKind, readonly BedKind[]> = {
  leafmead: ['leafmead', 'leafwood', 'soil'], leafwood: ['leafwood', 'leafmead', 'soil'], bark: ['bark', 'wood'], wood: ['wood', 'bark'],
  twig: ['twig', 'bark'], stem: ['stem', 'twig'], soil: ['soil'], pond: ['pond'],
};

/** Gives each sleeper a place of its kind. `sleepers`: the likeliest first; they get the places nearest to the door, so the middle is
 *  never empty. One without a place left stays out. */
export function settle(sleepers: readonly number[], kindOf: (s: number) => BedKind | undefined, places: readonly Place[]): Map<number, Place> {
  const free = [...places];
  const far = (p: Place) => Math.hypot(p[1] - DOOR.x, (p[2] - DOOR.y - 0.2) * 1.25);
  const out = new Map<number, Place>();
  for (const s of sleepers) {
    for (const kind of ELSE[kindOf(s) ?? 'leafwood']) {
      const best = free.filter((p) => p[0] === kind).sort((a, b) => far(a) - far(b))[0];
      if (!best) continue;
      free.splice(free.indexOf(best), 1);
      out.set(s, best);
      break;
    }
  }
  return out;
}

/** On a low screen the camera comes closer, so that every insect keeps its size and its name: a share of the meadow's distance. */
export const nearIn = (s: Screen) => clamp(s.h / 640, 0.56, 1);
/** Screen pixels to a meter, where the insects are. */
export const pixels = (s: Screen) => s.h / 2 / ((R_MEADOW / S) * nearIn(s) * Math.tan((FOV * Math.PI) / 360));
/** The nearest spot the middle of the screen can look at. `foot`: where the caption starts, pixels. */
export function hold(p: At, box: Box4, s: Screen, foot: number): At {
  const px = pixels(s);
  const [x0, y0, x1, y1] = box;
  const half = s.w / px / 2 + 0.14; // a little of the picture's edge stays out of sight
  const top = (6 - s.h / 2) / px;
  const low = (foot - s.h / 2) / px;
  const least = y0 + 0.3 + low;
  return { x: half * 2 > x1 - x0 ? (x0 + x1) / 2 : clamp(p.x, x0 + half, x1 - half), y: clamp(p.y, least, Math.max(y1 + top - 0.1, least)) };
}
