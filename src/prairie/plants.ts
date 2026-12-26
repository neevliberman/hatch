// The plants of this prairie: how tall, when they flower, and where each stands along the cut.
import { chance } from '../journal/bloom/grow.ts';
import { clamp, ease, lerp } from '../journal/rules/maths.ts';
import { WIDE } from './ground.ts';
import { dayOf } from './rules.ts';

export type PlantState = 'green' | 'bloom' | 'dry';
export interface Plant {
  name: string;
  /** cm, as drawn here; a compass plant can grow twice as high */
  tall: number;
  /** first and last day of flowers near Chicago, the day it is up, the day it has gone brown */
  bloom: readonly [string, string];
  up: string;
  brown: string;
  roots: 'fine' | 'tap' | 'side';
  /** keeps its stems above ground all winter, alive */
  woody?: boolean;
  many: number;
}
export const PLANTS: Record<string, Plant> = {
  bigbluestem: { name: 'Big bluestem', tall: 140, bloom: ['08-01', '10-05'], up: '05-01', brown: '10-05', roots: 'fine', many: 3 },
  littlebluestem: { name: 'Little bluestem', tall: 78, bloom: ['08-20', '10-25'], up: '05-01', brown: '10-25', roots: 'fine', many: 3 },
  dropseed: { name: 'Prairie dropseed', tall: 72, bloom: ['08-10', '10-10'], up: '04-20', brown: '10-10', roots: 'fine', many: 3 },
  rattlesnake: { name: 'Rattlesnake master', tall: 112, bloom: ['07-01', '08-31'], up: '05-01', brown: '09-25', roots: 'tap', many: 2 },
  willow: { name: 'Prairie willow', tall: 125, bloom: ['01-01', '01-01'], up: '04-25', brown: '11-01', roots: 'side', woody: true, many: 2 },
  indigo: { name: 'White wild indigo', tall: 108, bloom: ['06-05', '07-10'], up: '05-05', brown: '09-15', roots: 'tap', many: 2 },
  milkweed: { name: 'Common milkweed', tall: 108, bloom: ['06-15', '07-31'], up: '05-05', brown: '09-20', roots: 'side', many: 3 },
  compass: { name: 'Compass plant', tall: 150, bloom: ['07-01', '08-31'], up: '05-01', brown: '09-25', roots: 'tap', many: 2 },
  blazingstar: { name: 'Prairie blazing star', tall: 98, bloom: ['07-15', '08-31'], up: '05-05', brown: '09-25', roots: 'side', many: 3 },
  goldenrod: { name: 'Goldenrod', tall: 105, bloom: ['08-20', '10-05'], up: '04-20', brown: '10-10', roots: 'side', many: 3 },
  aster: { name: 'New England aster', tall: 92, bloom: ['08-28', '10-15'], up: '04-25', brown: '10-18', roots: 'side', many: 3 },
  alexanders: { name: 'Golden Alexanders', tall: 62, bloom: ['05-01', '06-15'], up: '04-10', brown: '10-10', roots: 'side', many: 3 },
  bergamot: { name: 'Wild bergamot', tall: 88, bloom: ['07-01', '08-20'], up: '04-20', brown: '09-25', roots: 'side', many: 3 },
  susan: { name: 'Black-eyed Susan', tall: 66, bloom: ['06-15', '08-31'], up: '04-15', brown: '09-20', roots: 'side', many: 3 },
  phlox: { name: 'Prairie phlox', tall: 46, bloom: ['05-10', '06-20'], up: '04-15', brown: '09-15', roots: 'side', many: 2 },
  shootingstar: { name: 'Shooting star', tall: 38, bloom: ['04-28', '05-31'], up: '04-05', brown: '07-10', roots: 'side', many: 2 },
  spiderwort: { name: 'Ohio spiderwort', tall: 68, bloom: ['05-20', '07-10'], up: '04-10', brown: '09-15', roots: 'side', many: 2 },
  violet: { name: 'Violets', tall: 17, bloom: ['04-18', '05-25'], up: '04-01', brown: '10-20', roots: 'side', many: 3 },
};
export interface Standing {
  kind: string;
  v: number;
  /** cm along the cut; 0 is the front row, at its edge, 1 the last */
  x: number;
  z: number;
  size: number;
  flip: boolean;
  /** how it leans on the wind, so that no two go together */
  phase: number;
}
/** How far up it is on a day, 0-1, and in which state. New shoots stand among last year's dry ones. */
export function growth(kind: string, day: number): { state: PlantState; high: number } {
  const p = PLANTS[kind]!;
  const [up, from, to, brown] = [p.up, ...p.bloom, p.brown].map(dayOf) as [number, number, number, number];
  if (p.woody) return { state: day >= up && day < brown ? 'green' : 'dry', high: 1 };
  if (day < up || day >= brown) return { state: 'dry', high: kind === 'violet' || kind === 'shootingstar' ? 0 : 1 };
  return { state: day >= from && day <= to ? 'bloom' : 'green', high: lerp(0.08, 1, clamp(ease(up - 8, Math.max(up + 30, from - 4), day))) };
}

/** Front row first in each list: what grows at the cut's edge, placed by hand so that each burrow and host plant is where it belongs. */
const FRONT: readonly (readonly [string, number])[] = [
  ['dropseed', 14], ['violet', 34], ['milkweed', 58], ['shootingstar', 76], ['alexanders', 102], ['littlebluestem', 128], ['violet', 150], ['susan', 166], ['dropseed', 188],
  ['rattlesnake', 226], ['phlox', 246], ['aster', 266], ['violet', 284], ['milkweed', 304], ['dropseed', 344], ['alexanders', 366], ['spiderwort', 386], ['littlebluestem', 408], ['violet', 424], ['aster', 442], ['dropseed', 466],
];
const MIDDLE: readonly (readonly [string, number])[] = [
  ['bergamot', 4], ['blazingstar', 30], ['bigbluestem', 46], ['susan', 72], ['milkweed', 92], ['goldenrod', 116], ['indigo', 142], ['blazingstar', 160], ['compass', 186], ['bigbluestem', 208],
  ['rattlesnake', 244], ['bergamot', 262], ['goldenrod', 284], ['bigbluestem', 316], ['blazingstar', 334], ['milkweed', 352], ['willow', 398], ['rattlesnake', 428], ['bergamot', 446], ['compass', 468],
];
export const planting = (): Standing[] => {
  const r = chance(77);
  const one = (kind: string, x: number, z: number): Standing => ({ kind, v: Math.floor(r() * PLANTS[kind]!.many), x, z, size: 0.9 + 0.2 * r(), flip: r() < 0.5, phase: r() * 6.283 });
  const out = [...FRONT.map(([k, x]) => one(k, x, 0.05 + 0.1 * r())), ...MIDDLE.map(([k, x]) => one(k, x + 6 * (r() - 0.5), 0.4 + 0.12 * r()))];
  // behind: mostly grass, with what stands above it
  const back = ['bigbluestem', 'littlebluestem', 'goldenrod', 'bigbluestem', 'compass', 'dropseed', 'bergamot', 'littlebluestem', 'aster', 'bigbluestem', 'blazingstar', 'milkweed', 'indigo'];
  for (let k = 0; k < 34; k++) out.push(one(back[(k * 5) % back.length]!, ((k + 0.5) / 34) * WIDE + 8 * (r() - 0.5), 0.72 + 0.28 * r()));
  return out.sort((a, b) => b.z - a.z);
};
