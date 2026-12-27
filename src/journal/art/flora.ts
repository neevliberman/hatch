// What grows in the meadow, and when. Each kind has three pictures in public/journal/plants/, made by scripts/plants/.
import type { Box } from './pen.ts';

export type PlantKind =
  | 'straw' | 'shoots' | 'violet'
  | 'grass' | 'shootingstar' | 'alexanders' | 'phlox' | 'lupine' | 'spiderwort' | 'palecone' | 'milkweed'
  | 'coneflower' | 'bergamot' | 'susan' | 'compass' | 'blazingstar' | 'bigbluestem'
  | 'goldenrod' | 'aster' | 'copper' | 'pods' | 'seedhead' | 'stalks'
  | 'tuft' | 'drytuft'
  | 'bluestem' | 'snowcap' | 'twigs'
  // not flowers, but places: a dead trunk, a fallen one, a bare patch, a young wild cherry
  | 'milkleaf' // milkweed before it flowers, only where the page is about what an insect needs (rules/needs.ts)
  | 'snag' | 'log' | 'earth' | 'cherry'
  // dead trunks of the trees some insects keep to
  | 'birch' | 'hackberry' | 'pine' | 'boxelder' | 'locust';

/** The trunks that stand in the meadow; a snag is of no particular tree. */
export const TRUNKS = ['snag', 'birch', 'hackberry', 'pine', 'boxelder', 'locust'] as const satisfies readonly PlantKind[];
export type Trunk = (typeof TRUNKS)[number];
export const isTrunk = (k: PlantKind | null | undefined): k is Trunk => TRUNKS.includes(k as Trunk);

/** What a plant's picture covers, for one a unit tall. */
export const PLANT_BOX: Box = { x: -0.42, y: -0.02, w: 0.84, h: 1.06 };

/** Height of each plant beside the others. */
export const TALL: Record<PlantKind, number> = {
  straw: 0.42, shoots: 0.34, violet: 0.36,
  grass: 0.52, shootingstar: 0.5, alexanders: 0.64, phlox: 0.55, lupine: 0.64, spiderwort: 0.68, palecone: 0.86, milkweed: 0.98,
  coneflower: 0.9, bergamot: 0.92, susan: 0.66, compass: 1.25, blazingstar: 1.02, bigbluestem: 1.22,
  goldenrod: 1.04, aster: 0.88, copper: 0.8, pods: 0.92, seedhead: 0.84, stalks: 0.86,
  tuft: 0.42, drytuft: 0.42,
  bluestem: 0.84, snowcap: 0.82, twigs: 1.05,
  birch: 1.12, hackberry: 1.12, pine: 1.12, boxelder: 1.12, locust: 1.12,
  milkleaf: 0.84, snag: 1.12, log: 0.68, earth: 0.74, cherry: 1.12,
};

/**
 * Twelve places in the meadow, each with its own year: from this day, this kind. No two change on the same day, so a scrub
 * through the year turns one plant in twelve at a time. First flowers are dated from Pleasant Valley Conservancy (Dane
 * County, WI) records, with durations checked against Illinois Wildflowers. The first three places are the grass, which
 * stays the most common thing.
 */
const YEAR: readonly (readonly [from: number, kind: PlantKind])[][] = [
  [[60, 'straw'], [97, 'shoots'], [123, 'grass'], [272, 'copper'], [345, 'bluestem']],
  [[60, 'straw'], [84, 'shoots'], [117, 'grass'], [265, 'copper'], [353, 'bluestem']],
  [[60, 'straw'], [91, 'shoots'], [129, 'grass'], [215, 'bigbluestem'], [283, 'copper'], [361, 'bluestem']],
  [
    [60, 'straw'], [75, 'shoots'], [106, 'violet'], [127, 'shootingstar'], [154, 'palecone'], [196, 'coneflower'],
    [234, 'goldenrod'], [277, 'pods'], [330, 'stalks'],
  ],
  [
    [60, 'seedhead'], [88, 'shoots'], [112, 'violet'], [135, 'alexanders'], [165, 'milkweed'], [206, 'blazingstar'],
    [246, 'goldenrod'], [290, 'stalks'], [348, 'snowcap'],
  ],
  [
    [60, 'straw'], [100, 'shoots'], [132, 'phlox'], [158, 'spiderwort'], [189, 'bergamot'], [237, 'goldenrod'], [280, 'pods'],
    [341, 'snowcap'],
  ],
  [
    [60, 'seedhead'], [109, 'violet'], [141, 'lupine'], [168, 'milkweed'], [198, 'compass'], [243, 'aster'], [284, 'seedhead'],
    [350, 'snowcap'],
  ],
  [
    [60, 'stalks'], [103, 'shoots'], [138, 'shootingstar'], [160, 'palecone'], [192, 'coneflower'], [221, 'blazingstar'],
    [250, 'aster'], [288, 'stalks'],
  ],
  [[60, 'drytuft'], [94, 'tuft'], [270, 'drytuft']],
  [
    [60, 'straw'], [115, 'alexanders'], [151, 'spiderwort'], [180, 'susan'], [231, 'bigbluestem'], [287, 'seedhead'],
    [356, 'twigs'],
  ],
  [
    [60, 'seedhead'], [120, 'grass'], [147, 'phlox'], [172, 'milkweed'], [203, 'bergamot'], [255, 'aster'], [292, 'copper'],
    [346, 'bluestem'],
  ],
  [[60, 'stalks'], [118, 'grass'], [186, 'susan'], [226, 'goldenrod'], [275, 'copper'], [347, 'bluestem']],
];

/**
 * What grows on a day, one kind for each of the twelve places. Days run from 60 to 424: past 365 is the next January and
 * February. A smaller number counts as day 60, not as winter.
 */
export function GROWS(day: number): PlantKind[] {
  return YEAR.map((year) => {
    const begun = year.filter(([from]) => day >= from);
    return (begun.at(-1) ?? year[0]!)[1];
  });
}
