// The meadow's plants: scenery, and kept as such. Nothing grows over an insect or its name.
import { rng } from '../art/pen.ts';
import { drawPlant, GROWS, type PlantKind, TALL } from '../art/plants.ts';
import type { Grid } from '../rules/grid.ts';
import { lerp } from '../rules/maths.ts';
import type { Point } from '../rules/space.ts';
import { EYE, R_MEADOW, S, type Screen } from '../rules/zoom.ts';

export interface Plant {
  kind: PlantKind;
  /** which of the kind's three drawings */
  variant: number;
  n: number;
  x: number;
  z: number;
  height: number;
  alpha: number;
}
const SHORTER = [1.12, 1, 0.88, 0.76, 0.66, 0.56, 0.47, 0.38];
const MOST = 110;

/** What grows where, far to near. The same spot, day and leaf always give the same meadow. */
export function plantOut(day: number, spot: Point, leaf: number, grid: Grid, s: Screen): Plant[] {
  const kinds = GROWS(day);
  const random = rng(Math.round((spot.x + 9) * 97 + (spot.z + 9) * 13) + kinds.join().length + leaf * 7919);
  const wide = Math.max(1.1, (1.75 * s.w) / s.h);
  const camera = R_MEADOW / S; // metres from the insects
  // kept only where its outline, as seen from the camera, is clear of every place in the grid
  const clear = (x: number, z: number, height: number) => {
    const q = camera / (camera - z);
    const middle = x * q;
    const half = 0.24 * height * q;
    const foot = EYE - EYE * q;
    const top = EYE + (height - EYE) * q;
    return !grid.cells.some(([px, py]) => Math.abs(px - middle) < half + grid.wide * 0.47 && foot < py + 0.17 && top > py - grid.name);
  };
  const out: Plant[] = [];
  for (let k = 0; k < 1500 && out.length < MOST; k++) {
    const front = k % 5 > 0;
    const z = front ? 0.2 - random() * 1.1 : -1 - 7 * random();
    const kind = kinds[out.length % kinds.length]!;
    const x = (random() - 0.5) * 2.3 * wide * (1 - z * 0.3);
    const full = TALL[kind] * (0.75 + random() * 0.6);
    const height = SHORTER.map((f) => f * full).find((h) => clear(x, z, h));
    if (height) out.push({ kind, variant: out.length % 3, n: out.length, x, z, height, alpha: front ? 0.95 : lerp(0.55, 0.3, -z / 8) });
  }
  return out.sort((a, b) => Math.round(a.z * 4) - Math.round(b.z * 4) || a.n - b.n);
}

/** The drawing's seed for a kind and variant. */
export const plantDrawing = (kind: PlantKind, variant: number) => drawPlant(kind, 31 * variant + kind.length * 7 + 1);
