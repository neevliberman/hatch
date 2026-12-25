// How to search for an at-risk insect: when, what for, and what not to do. Its drawing is in search/.
// Facts and pictures: each guide's `credit`.
import { ease } from '../rules/maths.ts';

/** Something to look for on the drawing. Places are in plant widths from the foot of the plant, y up. */
export interface Mark {
  key: string;
  text: string;
  /** the days it is there; `to` before `from`: over the turn of the year, which starts on day 60 */
  from: number;
  to: number;
  /** the thing itself, and where its name is written */
  at: readonly [x: number, y: number];
  put: readonly [x: number, y: number];
  /** where a finger goes for it, if not on `at` */
  hit?: readonly [x: number, y: number];
  /** no line from the name to the thing */
  bare?: true;
  more: string;
  /** its page on iNaturalist. Never one record: some of this moth's tell exactly where it lives. */
  taxon?: number;
}
export interface Guide {
  /** its drawing, in search/ */
  scene: 'silphium' | 'buck';
  /** "May 15 to Jun 15" */
  peak: string;
  /** the day a search is best */
  best: number;
  bestMonth: string;
  /** The four questions of "I looked", and what goes with a find to iNaturalist. */
  asks: { many: string; sign: string; few: string; yes: string; post: string };
  /** what is counted: "plants" */
  things: string;
  /** how many were checked */
  many: readonly (readonly [text: string, n: number])[];
  /** how well a search goes on a day, 0-1: signs in spring, fading as the plant grows over them, then the moth itself */
  good(day: number): number;
  say(day: number): string;
  marks: readonly Mark[];
  /** the page to read before setting out */
  before: readonly (readonly [title: string, text: string])[];
  credit: string;
}

const SILPHIUM_BORER: Guide = {
  scene: 'silphium',
  peak: 'May 15 to Jun 15',
  best: 153,
  bestMonth: 'June',
  asks: {
    many: 'How many plants did you check?',
    sign: 'Any brown leaf with droppings at its base?',
    few: 'A few plants are not enough to rule it out.',
    yes: 'Probably this moth. Post photos of the whole plant and the base of the leaf.',
    post: 'Wilted leaf and droppings at its base. Not opened.',
  },
  things: 'plants',
  many: [['A few', 10], ['About 50', 50], ['200 or more', 200]],
  good: (d) => Math.max(ease(128, 138, d) * (1 - 0.75 * ease(164, 172, d)) * (1 - ease(196, 208, d)), 0.42 * ease(243, 252, d) * (1 - ease(272, 284, d))),
  say(d) {
    if (d < 128) return 'Signs show from May 15 to June 15.';
    if (d <= 168) return 'Look for a brown leaf with droppings at its base.';
    if (d < 208) return 'Signs are fading. The best weeks are May 15 to June 15.';
    if (d < 243) return 'Nothing to see. The insect is underground.';
    if (d < 284) return 'The moth flies at night and comes to lights.';
    return 'Nothing to see until May 15.';
  },
  marks: [
    { key: 'leaf', text: 'Brown leaf', from: 136, to: 200, at: [-0.66, 0.6], put: [-0.62, 1.24], hit: [-0.64, 0.33], more: 'It hangs limp while the other leaves are green. If all are brown, the cause is frost or drought.' },
    { key: 'crumbs', text: 'Droppings', from: 140, to: 212, at: [-0.24, -0.01], put: [-0.66, -0.2], more: 'A small heap of damp brown droppings at the base. Look for this and the brown leaf together.' },
    { key: 'hole', text: 'Entry hole', from: 140, to: 212, at: [0.6, -0.33], put: [0.6, -0.7], bare: true, more: 'About as wide as a pencil lead, with droppings around it. Do not pull or cut the stem.' },
    { key: 'young', text: 'Caterpillar', from: 140, to: 186, at: [-0.05, -0.42], put: [-0.64, -0.66], more: 'It is inside the stem, out of sight. Opening it kills the plant and the insect.' },
    { key: 'grub', text: 'Caterpillar', from: 186, to: 226, at: [-0.05, -0.42], put: [-0.64, -0.66], more: 'It moves down into the root, loses its stripes and grows to 2 inches.' },
    { key: 'pupa', text: 'Pupa', from: 229, to: 258, at: [0.4, -0.42], put: [0.62, -0.7], more: 'In the soil beside the root. Please do not dig.' },
    { key: 'plant', text: 'Prairie dock', from: 208, to: 246, at: [-0.1, 2.06], put: [-0.6, 1.86], more: 'Taller than a person when it flowers. A good time to find plants to check next May.', taxon: 121951 },
    { key: 'moth', text: 'Moth', from: 246, to: 283, at: [-0.5, 0.8], put: [-0.52, 1.32], more: 'Dark brown with white flecks, 2 inches across. Similar moths need an expert to tell apart.', taxon: 205862 },
    { key: 'eggs', text: 'Eggs', from: 290, to: 424, at: [-0.12, 0.3], put: [-0.64, 0.72], more: 'Laid on or near the old plant, too small to find. They hatch in late spring. Mowing or burning now can kill them.' },
    { key: 'new', text: 'New leaves', from: 112, to: 134, at: [-0.24, 0.42], put: [-0.62, 0.95], more: 'Stiff, rough leaves as long as a forearm, growing straight up from the ground.', taxon: 121951 },
  ],
  before: [
    ['When', 'By day, May 15 to June 15.'],
    ['Where', 'Prairies inside the circle with prairie dock, compass plant, cup plant or rosinweed.'],
    ['Rules', 'Stay on marked trails. Do not open stems, dig or pull leaves. Take photos instead.'],
    ['Permission', 'Ask the site’s steward about joining a volunteer day. Organized searches in Cook County, Illinois, need a free permit.'],
    ['Look-alikes', 'The giant eucosma moth bores into the same plants, mostly from July, and plugs its hole. Frost, drought and deer leave no droppings.'],
    ['Reporting', 'Post “wilted leaf and droppings, not opened” on iNaturalist. Someone who knows the group can confirm it.'],
    ['The circles', 'Areas where a model expects it and no record exists. In tests, about 1 in 10 already had a museum or agency record.'],
  ],
  credit:
    'From photos by Jeff Steele, Angus Mossman, ThePrairiePreacher, Dennis Kent and Ken Potter (CC BY-NC) and Mark Hiner (CC BY), iNaturalist. Small things are drawn larger. Facts: Michigan Natural Features Inventory and Wisconsin DNR.',
};

const BUCK_MOTH: Guide = {
  scene: 'buck',
  peak: 'Nov to Apr',
  best: 391,
  bestMonth: 'January',
  asks: {
    many: 'How many shrubs did you check?',
    sign: 'Any ring of bare, bead-like eggs round a stem?',
    few: 'A few shrubs are not enough to rule it out.',
    yes: 'It looks like a buck moth ring. Post one close photo and one of the whole shrub, and set the place to obscured.',
    post: 'Ring of bare eggs round a stem. Not touched.',
  },
  things: 'shrubs',
  many: [['A few', 10], ['About 50', 50], ['200 or more', 200]],
  good: (d) => Math.max(ease(306, 318, d), 1 - ease(98, 116, d)),
  say(d) {
    if (d < 108 || d >= 312) return 'Look for a ring of eggs on a low willow stem.';
    if (d < 135) return 'The eggs are hatching. The best months are November to April.';
    if (d < 200) return 'The caterpillars have stinging spines. Do not touch them.';
    if (d < 270) return 'Nothing to see. The insect is in the ground.';
    return 'The moth flies by day, mostly in October. Leaves still hide the eggs.';
  },
  marks: [
    { key: 'ring', text: 'Buck moth eggs', from: 312, to: 112, at: [-0.48, -0.42], put: [-0.48, -0.85], bare: true, more: 'Bare, bead-like eggs, 100 or more, in a sleeve about ¾ inch long. Every egg shows. Do not touch them or cut the stem.', taxon: 1587240 },
    { key: 'tent', text: 'Not this', from: 312, to: 112, at: [0.48, -0.42], put: [0.48, -0.85], bare: true, more: 'Tent caterpillar eggs, which are common. They lie under a dark, shiny coat, so no single egg shows.' },
    { key: 'low', text: 'Look low', from: 312, to: 112, at: [-0.455, 0.47], put: [-0.76, 0.62], more: 'Most rings are 3 to 11 inches above the ground, on upright stems. That was measured in New York and may differ here.' },
  ],
  before: [
    ['When', 'November to April. The last two weeks of January suit well: the leaves are down, and archery deer season in Illinois ends on January 17.'],
    ['Where', 'Sandy prairie and savanna inside the circle, on low willows and scrubby oaks.'],
    ['Rules', 'Do not cut stems or touch the eggs. Take photos instead. Stay on marked trails unless the site says otherwise.'],
    ['Safety', 'Other hunting may still be open. Call the site first and wear blaze orange.'],
    ['Look-alikes', 'Tent caterpillars also ring twigs with eggs, but under a dark, shiny coat.'],
    ['Reporting', 'Post “ring of bare eggs, not touched” on iNaturalist as eggs, note the shrub, and set the place to obscured. Someone who knows the group can confirm it.'],
    ['How rare', 'Critically imperiled in Illinois, but secure across its whole range. Most searches will find nothing, and that is worth writing down.'],
    ['Its name', 'iNaturalist now calls it Hemileuca sandra. Older books and state lists have it as Hemileuca maia.'],
  ],
  credit:
    'The shrub and both close-ups are drawn from descriptions and from photos by Jake McCumber (CC BY) and akilee (CC BY-NC), iNaturalist. Eggs are drawn larger. Facts: NatureServe, Massachusetts Wildlife, UMass Amherst and Pryor 1998.',
};

/** By the insect's iNaturalist number. */
const GUIDES: Readonly<Record<number, Guide>> = { 205862: SILPHIUM_BORER, 1587240: BUCK_MOTH };
export const guideTo = (taxon: number): Guide | null => GUIDES[taxon] ?? null;
