// The cast: one line per drawn species. `i` is its row in Hatch's Atlas (public/atlas/species.json), so every number the
// page shows for it is the Atlas's own. The rest is a recipe for the drawing kit in insects.ts: a body plan (`k`), a few
// pigments and a list of marks. Like letters in a font, a new species is a new line here, not new artwork.
//   mm: wingspan (winged) or body length. n: 1 = flies at night.
// Marks for wings, [where, what, ...]: F forewing, H hindwing, A both. u runs from the body to the wing edge, v up the wing.

type Colour = `#${string}`;

/** Outlines of butterfly and moth wings, drawn in wings.ts. */
export type WingShape =
  | 'brush' | 'round' | 'blue' | 'hair' | 'ragged' | 'tail' | 'longtail' | 'skip' | 'luna' | 'silk' | 'hawk' | 'tri' | 'geo';

type Where = 'F' | 'H' | 'A';
/** Sizes and places are in wing lengths. `scale` is where a mark follows the outline: 1 is the edge, 0 the root. */
export type WingMark =
  | [where: Where, what: 'border', colour: Colour, width: number]
  | [where: Where, what: 'tip', colour: Colour, from: number]
  | [where: Where, what: 'band', colour: Colour, from: number, width: number]
  | [where: Where, what: 'lead', colour: Colour, weight: number]
  | [where: Where, what: 'stripes', colour: Colour, count: number]
  | [where: Where, what: 'blue', colour: Colour]
  | [where: Where, what: 'wash', colour: Colour, u: number, v: number, radius: number]
  | [where: Where, what: 'arc', colour: Colour, scale: number, width: number]
  | [where: Where, what: 'zig', colour: Colour, scale: number]
  | [where: Where, what: 'rimline', colour: Colour, unused?: number]
  | [where: Where, what: 'patch', colour: Colour, u: number, v: number, ru: number, rv: number]
  | [where: Where, what: 'ray', colour: Colour, unused?: number]
  | [where: Where, what: 'eye', u: number, v: number, radius: number, outer: Colour, inner: Colour]
  | [where: Where, what: 'dots', colour: Colour, at: [u: number, v: number, radius: number][]]
  | [where: Where, what: 'rim', colour: Colour, rows: number, fromEdge?: number]
  | [where: Where, what: 'spotrow', colour: Colour, scale: number, size?: number]
  | [where: Where, what: 'net', colour: Colour, weight: number]
  | [where: Where, what: 'speck', colour: Colour, count: number]
  | [where: Where, what: 'rings', colour: Colour, count: number, fill?: Colour]
  | [where: Where, what: 'veins', colour: Colour, weight: number];

/** Marks on a beetle's wing cases. `at` runs from 0 at the shoulders to 1 at the tail. */
export type BeetleMark =
  | [what: 'spots', colour: Colour, layout: 3 | 4 | 5 | 6 | 9]
  | [what: 'edge' | 'bars' | 'side', colour: Colour, unused?: number]
  | [what: 'speck', colour: Colour, count: number]
  | [what: 'patch', colour: Colour, at: number]
  | [what: 'chev', colour: Colour, count: number]
  | [what: 'margin' | 'grooves' | 'sheen' | 'scut' | 'tufts', colour: Colour];

interface Common {
  i: number;
  name: string;
  mm: number;
  n?: 1;
  /** The main colour: forewing, thorax or wing cases. */
  f: Colour;
}

/** Butterflies and moths. An edge needs its width. */
export type FlySpecies = Common & {
  k: 'fly';
  w: WingShape;
  /** Left out: a butterfly, or a skipper if the wings are a skipper's. */
  body?: 'moth' | 'hawk' | 'bee';
  /** Hindwing colour, if not the forewing's. */
  h?: Colour;
  furry?: Colour;
  head?: Colour;
  /** Bands across the abdomen. */
  stripe?: Colour;
  /** See-through wings. */
  clear?: 1;
  /** Weight of the veins. */
  vein?: number;
  marks: WingMark[];
} & ({ edge: Colour; ew: number } | { edge?: undefined; ew?: undefined });

/** `bands` colour the abdomen from the waist to the tail. */
export interface BeeSpecies extends Common {
  k: 'bee';
  slim?: 1;
  /** Long antennae. */
  long?: 1;
  /** Pale lines between the bands. */
  pale?: 1;
  bands: [Colour, Colour, Colour, Colour, Colour];
  wing?: Colour;
}

export interface WaspSpecies extends Common {
  k: 'wasp';
  stout?: 1;
  /** A thread waist. */
  thin?: 1;
  bands: [Colour, Colour, Colour, Colour, Colour];
  head?: Colour;
  wing?: Colour;
}

export interface AntSpecies extends Common {
  k: 'ant';
}

export interface HoverSpecies extends Common {
  k: 'hover';
  slim?: 1;
  fluffy?: 1;
  /** Stripes along the thorax. */
  stripe?: Colour;
  bands: [Colour, Colour, Colour, Colour];
  wing?: Colour;
}

export interface BeetleSpecies extends Common {
  k: 'beetle';
  b: 'dome' | 'oval' | 'long' | 'tiger' | 'chafer' | 'stag';
  /** Colour of the shield behind the head (the pronotum). */
  pro: Colour;
  /** Length of long, swept-back antennae. */
  ant?: number;
  glow?: 1;
  marks: BeetleMark[];
}

/** `x` is the pattern on the back: 0 a pale outline (`line`), 1 two bars, 2 a cross (both in `dark`). */
export type BugSpecies = Common & {
  k: 'bug';
  /** Flared hind legs. */
  leaf?: 1;
  /** The wheel bug's cogged crest. */
  wheel?: 1;
  thin?: 1;
  shield?: 1;
} & ({ x: 0; line: Colour } | { x: 1 | 2; dark: Colour });

export interface CicadaSpecies extends Common {
  k: 'cicada';
  dark: Colour;
  wing?: Colour;
}

/** `thx` is the thorax, `wingc` the tint of the wings. */
export interface DragonSpecies extends Common {
  k: 'dragon';
  stout?: 1;
  thx: Colour;
  bandsW: [colour: Colour, at: number, width: number][];
  /** Dark rings on the abdomen. */
  ringsB?: 1;
  wingc?: Colour;
}

export interface DamselSpecies extends Common {
  k: 'damsel';
  thx: Colour;
  /** Colour of the tail tip. */
  tip?: Colour;
  wingc?: Colour;
  /** Broad, solid wings. */
  broad?: 1;
}

export interface HopperSpecies extends Common {
  k: 'hopper';
  line: Colour;
  /** Leaf-shaped wings, as a katydid's. */
  leaf?: 1;
}

export interface MantisSpecies extends Common {
  k: 'mantis';
  line: Colour;
}

export type Species =
  | FlySpecies
  | BeeSpecies
  | WaspSpecies
  | AntSpecies
  | HoverSpecies
  | BeetleSpecies
  | BugSpecies
  | CicadaSpecies
  | DragonSpecies
  | DamselSpecies
  | HopperSpecies
  | MantisSpecies;

export const CAST: readonly Species[] = [
  // butterflies
  { i: 0, name: 'Monarch', k: 'fly', w: 'brush', mm: 95, f: '#e2731f', edge: '#1f1a18', ew: .13, vein: 2.6, marks: [['A', 'rim', '#fdf6e6', 2], ['F', 'tip', '#1f1a18', .7], ['F', 'dots', '#fdf0d8', [[.74, .43, .025], [.8, .5, .025], [.86, .56, .022], [.7, .5, .02]]]] },
  { i: 36, name: 'Viceroy', k: 'fly', w: 'brush', mm: 72, f: '#d9691e', edge: '#1f1a18', ew: .11, vein: 2.2, marks: [['A', 'rim', '#fdf6e6', 1], ['H', 'arc', '#1f1a18', .62, .025], ['F', 'tip', '#1f1a18', .74]] },
  { i: 7, name: 'Red Admiral', k: 'fly', w: 'brush', mm: 58, f: '#3a2b25', marks: [['F', 'band', '#e0502a', .5, .085], ['H', 'border', '#e0502a', .1], ['F', 'dots', '#fffaf0', [[.8, .5, .035], [.86, .42, .02], [.72, .53, .02]]]] },
  { i: 82, name: 'Mourning Cloak', k: 'fly', w: 'ragged', mm: 75, f: '#4b2520', marks: [['A', 'border', '#eedb9a', .1], ['A', 'rim', '#4a6fc0', 1, .16]] },
  { i: 4, name: 'Tiger Swallowtail', k: 'fly', w: 'tail', mm: 110, f: '#f3cf3f', edge: '#1f1a18', ew: .1, marks: [['F', 'stripes', '#1f1a18', 4], ['H', 'stripes', '#1f1a18', 1], ['A', 'rim', '#f7e08a', 1], ['H', 'blue', '#4a78c8']] },
  { i: 6, name: 'Black Swallowtail', k: 'fly', w: 'tail', mm: 85, f: '#2a2527', marks: [['A', 'rim', '#f0d060', 1], ['A', 'rim', '#f0d060', 1, .28], ['H', 'blue', '#4a78c8'], ['H', 'eye', .2, -.56, .05, '#e2731f', '#1f1a18']] },
  { i: 31, name: 'Spicebush Swallowtail', k: 'fly', w: 'tail', mm: 100, f: '#29282e', marks: [['H', 'wash', '#6fa3b8', .5, -.36, .26], ['A', 'rim', '#d8e2c0', 1], ['H', 'eye', .2, -.56, .05, '#e2731f', '#1f1a18']] },
  { i: 65, name: 'Pipevine Swallowtail', k: 'fly', w: 'tail', mm: 90, f: '#26272f', marks: [['H', 'wash', '#2f7fa8', .42, -.34, .34], ['H', 'rim', '#f4efe0', 1]] },
  { i: 109, name: 'Zebra Swallowtail', k: 'fly', w: 'longtail', mm: 80, f: '#eef0df', marks: [['F', 'stripes', '#23201f', 6], ['H', 'stripes', '#23201f', 2], ['H', 'eye', .16, -.5, .04, '#d23b2f', '#d23b2f'], ['F', 'border', '#23201f', .06]] },
  { i: 88, name: 'Giant Swallowtail', k: 'fly', w: 'tail', mm: 130, f: '#3a2b22', marks: [['F', 'band', '#f0cf55', .42, .07], ['H', 'arc', '#f0cf55', .3, .06], ['A', 'rim', '#f0cf55', 1]] },
  { i: 13, name: 'Cabbage White', k: 'fly', w: 'round', mm: 45, f: '#f5f1de', marks: [['F', 'tip', '#6b6762', .82], ['F', 'dots', '#4b4742', [[.62, .22, .04], [.6, .06, .035]]]] },
  { i: 57, name: 'Orange Sulphur', k: 'fly', w: 'round', mm: 50, f: '#f0a32f', edge: '#3b2f29', ew: .1, marks: [['F', 'dots', '#2f2723', [[.52, .3, .04]]], ['H', 'dots', '#e2662a', [[.42, -.28, .05]]]] },
  { i: 136, name: 'Clouded Sulphur', k: 'fly', w: 'round', mm: 48, f: '#f3dc62', edge: '#3b2f29', ew: .09, marks: [['F', 'dots', '#2f2723', [[.52, .3, .04]]], ['H', 'dots', '#eda53a', [[.42, -.28, .045]]]] },
  { i: 11, name: 'Pearl Crescent', k: 'fly', w: 'brush', mm: 32, f: '#e58a32', edge: '#33251e', ew: .13, marks: [['A', 'net', '#33251e', 1], ['H', 'spotrow', '#33251e', .7]] },
  { i: 121, name: 'Silvery Checkerspot', k: 'fly', w: 'brush', mm: 40, f: '#dc8431', edge: '#33251e', ew: .17, marks: [['A', 'net', '#33251e', 1.4], ['H', 'spotrow', '#33251e', .68]] },
  { i: 10, name: 'Silver-spotted Skipper', k: 'fly', w: 'skip', mm: 50, f: '#5b3d28', marks: [['F', 'band', '#e0a040', .45, .06], ['H', 'patch', '#f8f6ee', .44, -.28, .13, .09]] },
  { i: 49, name: 'Zabulon Skipper', k: 'fly', w: 'skip', mm: 30, f: '#e0a030', edge: '#5a3a22', ew: .16, marks: [['F', 'net', '#5a3a22', .6]] },
  { i: 35, name: 'Peck’s Skipper', k: 'fly', w: 'skip', mm: 27, f: '#6d4524', marks: [['A', 'patch', '#e8ab3c', .4, .05, .16, .1], ['H', 'patch', '#e8b64a', .42, -.26, .2, .1]] },
  { i: 66, name: 'Fiery Skipper', k: 'fly', w: 'skip', mm: 32, f: '#ee9422', edge: '#4d3020', ew: .1, marks: [['A', 'dots', '#4d3020', [[.5, .14, .02], [.62, .3, .022], [.4, -.2, .018], [.5, -.34, .018]]]] },
  { i: 308, name: 'Juvenal’s Duskywing', k: 'fly', w: 'skip', mm: 38, f: '#5e4d40', marks: [['F', 'net', '#2f2520', .9], ['F', 'dots', '#fbf7ea', [[.72, .34, .016], [.76, .3, .016], [.7, .39, .014], [.55, .16, .014]]]] },
  { i: 23, name: 'Eastern Tailed-Blue', k: 'fly', w: 'blue', mm: 24, f: '#7d93d6', edge: '#4a4a66', ew: .06, marks: [['H', 'dots', '#e8782a', [[.3, -.54, .045], [.42, -.55, .035]]]] },
  { i: 542, name: 'Spring Azure', k: 'fly', w: 'blue', mm: 28, f: '#9fb4ea', edge: '#59608a', ew: .035, marks: [] },
  { i: 96, name: 'Summer Azure', k: 'fly', w: 'blue', mm: 28, f: '#b3c3ec', h: '#d5ddf0', edge: '#59608a', ew: .035, marks: [] },
  { i: 826, name: 'Eastern Pine Elfin', k: 'fly', w: 'blue', mm: 28, f: '#8a5a3a', marks: [['A', 'net', '#3e271d', 1.2], ['A', 'rim', '#e8dcc0', 1, .06]] },
  { i: 133, name: 'Gray Hairstreak', k: 'fly', w: 'hair', mm: 32, f: '#8b8f98', marks: [['A', 'arc', '#2f2c2f', .66, .014], ['H', 'dots', '#e8652a', [[.32, -.52, .055]]]] },
  { i: 52, name: 'Eastern Comma', k: 'fly', w: 'ragged', mm: 52, f: '#d9782c', marks: [['A', 'border', '#6b3a26', .1], ['F', 'dots', '#2b1f1a', [[.34, .2, .04], [.52, .32, .045], [.5, .12, .035], [.66, .2, .03], [.68, .42, .05]]], ['H', 'spotrow', '#4a2b1f', .5]] },
  { i: 53, name: 'Question Mark', k: 'fly', w: 'ragged', mm: 62, f: '#dc7a2e', marks: [['H', 'wash', '#4b2b26', .45, -.3, .35], ['A', 'border', '#b89cc0', .05], ['F', 'dots', '#2b1f1a', [[.34, .2, .035], [.5, .31, .045], [.48, .1, .035], [.64, .18, .03], [.66, .42, .05], [.74, .47, .02]]]] },
  { i: 283, name: 'Compton Tortoiseshell', k: 'fly', w: 'ragged', mm: 70, f: '#c8752f', marks: [['A', 'border', '#5d3b28', .12], ['F', 'patch', '#2b1f1a', .5, .32, .1, .07], ['F', 'patch', '#2b1f1a', .72, .46, .08, .07], ['F', 'patch', '#fbf6e8', .82, .52, .05, .04], ['H', 'patch', '#2b1f1a', .5, -.12, .12, .07], ['H', 'patch', '#fbf6e8', .62, -.1, .04, .03]] },
  { i: 767, name: 'Milbert’s Tortoiseshell', k: 'fly', w: 'ragged', mm: 48, f: '#4a2c22', marks: [['A', 'arc', '#ef8a2e', .72, .12], ['A', 'rim', '#5e7fc2', 1, .07], ['F', 'patch', '#d8622a', .42, .26, .05, .05]] },
  { i: 34, name: 'Painted Lady', k: 'fly', w: 'brush', mm: 58, f: '#e58d4a', marks: [['F', 'tip', '#231c1a', .66], ['F', 'dots', '#fffaf0', [[.78, .5, .035], [.86, .44, .02], [.84, .52, .02]]], ['A', 'net', '#2b1f1a', 1], ['H', 'spotrow', '#2b1f1a', .72]] },
  { i: 93, name: 'American Lady', k: 'fly', w: 'brush', mm: 52, f: '#e8923f', marks: [['F', 'tip', '#231c1a', .7], ['F', 'dots', '#fffaf0', [[.78, .5, .03], [.85, .42, .018]]], ['A', 'net', '#2b1f1a', .8], ['H', 'eye', .5, -.46, .04, '#231c1a', '#5a83c6'], ['H', 'eye', .66, -.32, .035, '#231c1a', '#5a83c6']] },
  { i: 29, name: 'Great Spangled Fritillary', k: 'fly', w: 'brush', mm: 78, f: '#e08a34', marks: [['A', 'wash', '#7a4322', .14, -.05, .28], ['A', 'net', '#2b1f1a', 1.3], ['A', 'spotrow', '#2b1f1a', .74], ['A', 'rim', '#2b1f1a', 1, .05]] },
  { i: 101, name: 'Variegated Fritillary', k: 'fly', w: 'brush', mm: 58, f: '#d89a4c', marks: [['A', 'net', '#33251e', 1.3], ['A', 'spotrow', '#33251e', .7], ['A', 'border', '#5b3c28', .06]] },
  { i: 215, name: 'Meadow Fritillary', k: 'fly', w: 'round', mm: 42, f: '#e0903a', marks: [['A', 'net', '#33251e', 1.5], ['A', 'spotrow', '#33251e', .74]] },
  { i: 20, name: 'Common Buckeye', k: 'fly', w: 'brush', mm: 55, f: '#8a5f3c', marks: [['F', 'band', '#f4e3bd', .64, .06], ['F', 'eye', .73, .26, .085, '#2a2130', '#6e78c8'], ['H', 'eye', .55, -.18, .1, '#2a2130', '#a45fae'], ['H', 'eye', .55, -.42, .055, '#2a2130', '#6e78c8'], ['F', 'patch', '#e2762c', .32, .2, .03, .06], ['F', 'patch', '#e2762c', .44, .27, .03, .06], ['H', 'arc', '#e2762c', .84, .05]] },
  { i: 26, name: 'Red-spotted Purple', k: 'fly', w: 'brush', mm: 82, f: '#2b2c36', marks: [['H', 'wash', '#5c9cc4', .46, -.36, .34], ['A', 'rim', '#8fc0dc', 2, .06], ['F', 'dots', '#e2662a', [[.8, .52, .022], [.86, .46, .02]]]] },
  { i: 33, name: 'Hackberry Emperor', k: 'fly', w: 'brush', mm: 50, f: '#b8875a', marks: [['F', 'tip', '#3f2c22', .62], ['F', 'dots', '#fbf5e6', [[.7, .42, .025], [.78, .5, .02], [.8, .38, .02], [.62, .36, .02]]], ['F', 'eye', .74, .22, .035, '#231c1a', '#231c1a'], ['H', 'spotrow', '#2e211b', .68]] },
  { i: 91, name: 'Northern Pearly-eye', k: 'fly', w: 'round', mm: 50, f: '#a88a68', marks: [['A', 'arc', '#6d5340', .55, .015], ['F', 'dots', '#3a2a22', [[.76, .44, .03], [.78, .32, .03], [.77, .2, .03]]], ['H', 'spotrow', '#3a2a22', .7, 1.5]] },
  { i: 87, name: 'Little Wood Satyr', k: 'fly', w: 'round', mm: 40, f: '#8f7457', marks: [['F', 'eye', .74, .4, .045, '#e3c27a', '#2a201b'], ['F', 'eye', .7, .12, .04, '#e3c27a', '#2a201b'], ['H', 'eye', .56, -.38, .045, '#e3c27a', '#2a201b'], ['A', 'rim', '#4d3a2c', 1, .05]] },
  { i: 135, name: 'Common Wood-Nymph', k: 'fly', w: 'round', mm: 58, f: '#6a4c36', marks: [['F', 'patch', '#e6bc55', .72, .28, .1, .2], ['F', 'eye', .75, .4, .045, '#231c1a', '#dfe6ee'], ['F', 'eye', .71, .15, .045, '#231c1a', '#dfe6ee']] },
  // moths
  { i: 60, name: 'Luna Moth', k: 'fly', w: 'luna', body: 'moth', mm: 100, n: 1, f: '#cfe67e', marks: [['F', 'lead', '#8f4a6c', 3.4], ['F', 'eye', .55, .3, .035, '#d9b34a', '#4b3d56'], ['H', 'eye', .42, -.28, .04, '#d9b34a', '#4b3d56'], ['A', 'rimline', '#d9c56a', .03]] },
  { i: 54, name: 'Polyphemus Moth', k: 'fly', w: 'silk', body: 'moth', mm: 130, n: 1, f: '#c49a68', marks: [['A', 'arc', '#7b5575', .78, .03], ['F', 'eye', .54, .3, .04, '#e8c34e', '#f7f2e2'], ['H', 'eye', .42, -.26, .12, '#27232b', '#e8c34e'], ['F', 'lead', '#8f8a86', 3]] },
  { i: 201, name: 'Cecropia Moth', k: 'fly', w: 'silk', body: 'moth', mm: 140, n: 1, f: '#5f4640', stripe: '#c84a35', marks: [['A', 'arc', '#f3e6d6', .66, .025], ['A', 'arc', '#c84a35', .72, .05], ['A', 'border', '#c9b69c', .1], ['F', 'eye', .5, .27, .055, '#f3e6d6', '#c84a35'], ['H', 'eye', .4, -.26, .06, '#f3e6d6', '#c84a35']] },
  { i: 160, name: 'Imperial Moth', k: 'fly', w: 'silk', body: 'moth', mm: 125, n: 1, f: '#ecc14a', marks: [['A', 'speck', '#8a5470', 46], ['F', 'arc', '#94597a', .8, .07], ['F', 'wash', '#94597a', .16, .06, .16], ['H', 'arc', '#94597a', .66, .03]] },
  { i: 192, name: 'Rosy Maple Moth', k: 'fly', w: 'silk', body: 'moth', mm: 45, n: 1, f: '#f6dc78', h: '#f8e7a8', furry: '#f2cf52', marks: [['F', 'wash', '#ea86a2', .1, .08, .3], ['F', 'border', '#ea86a2', .2], ['H', 'border', '#f2aabb', .1]] },
  { i: 151, name: 'White-lined Sphinx', k: 'fly', w: 'hawk', body: 'hawk', mm: 80, n: 1, f: '#6b5a3e', h: '#d8637a', stripe: '#f1e6d0', marks: [['F', 'ray', '#f1e6cf', .06], ['F', 'veins', '#f4ecdc', 1.6], ['H', 'border', '#2f2523', .1]] },
  { i: 85, name: 'Snowberry Clearwing', k: 'fly', w: 'hawk', body: 'bee', mm: 45, f: '#f3efe0', clear: 1, furry: '#d8b63c', stripe: '#1f1a18', marks: [['A', 'border', '#7a3f2a', .08], ['A', 'veins', '#6b3a28', 1.4]] },
  { i: 16, name: 'Isabella Tiger Moth', k: 'fly', w: 'tri', body: 'moth', mm: 55, n: 1, f: '#dba85a', h: '#eecb96', marks: [['F', 'speck', '#6b4a2c', 9], ['H', 'speck', '#6b4a2c', 5], ['F', 'arc', '#b98540', .6, .01]] },
  { i: 41, name: 'Virginian Tiger Moth', k: 'fly', w: 'tri', body: 'moth', mm: 48, n: 1, f: '#f8f4e8', marks: [['A', 'speck', '#2b2320', 3]] },
  { i: 95, name: 'Giant Leopard Moth', k: 'fly', w: 'tri', body: 'moth', mm: 75, n: 1, f: '#f8f4ea', stripe: '#4a6fc0', marks: [['F', 'rings', '#26232c', 20], ['H', 'speck', '#26232c', 5]] },
  { i: 108, name: 'Virginia Ctenucha', k: 'fly', w: 'tri', body: 'moth', mm: 48, f: '#4b3d36', furry: '#2f6fa8', head: '#e8742a', marks: [['A', 'rim', '#f2e8d2', 0, .0]] },
  { i: 83, name: 'Yellow-collared Scape Moth', k: 'fly', w: 'tri', body: 'moth', mm: 34, f: '#3a3432', furry: '#2f3c50', head: '#eda53a', marks: [['H', 'wash', '#b8b0a8', .3, -.2, .2]] },
  { i: 154, name: 'Eight-spotted Forester', k: 'fly', w: 'tri', body: 'moth', mm: 34, f: '#25232a', marks: [['F', 'patch', '#f3e6a0', .36, .12, .12, .07], ['F', 'patch', '#f3e6a0', .7, .22, .09, .08], ['H', 'patch', '#fbf8ee', .22, -.16, .1, .09], ['H', 'patch', '#fbf8ee', .46, -.3, .08, .08]] },
  { i: 454, name: 'Grapevine Epimenis', k: 'fly', w: 'tri', body: 'moth', mm: 26, f: '#26232a', marks: [['F', 'patch', '#f8f4ea', .62, .14, .1, .13], ['H', 'patch', '#cf4a2e', .38, -.26, .2, .14]] },
  { i: 55, name: 'Banded Tussock Moth', k: 'fly', w: 'tri', body: 'moth', mm: 42, n: 1, f: '#e6cc98', furry: '#dfc07a', stripe: '#5fa8a8', marks: [['F', 'arc', '#b08a52', .4, .05], ['F', 'arc', '#b08a52', .62, .05], ['F', 'arc', '#b08a52', .82, .035]] },
  { i: 51, name: 'Milkweed Tussock Moth', k: 'fly', w: 'tri', body: 'moth', mm: 38, n: 1, f: '#b9b3aa', furry: '#c9c3b8', stripe: '#eab83c', marks: [] },
  { i: 118, name: 'Eastern Tent Moth', k: 'fly', w: 'tri', body: 'moth', mm: 32, n: 1, f: '#9a6440', marks: [['F', 'arc', '#f0dfc0', .42, .02], ['F', 'arc', '#f0dfc0', .72, .02]] },
  { i: 80, name: 'Spongy Moth', k: 'fly', w: 'tri', body: 'moth', mm: 45, n: 1, f: '#d8c6a4', marks: [['F', 'zig', '#5b4330', .4], ['F', 'zig', '#5b4330', .62], ['F', 'zig', '#5b4330', .8], ['A', 'rim', '#5b4330', 1, .03]] },
  { i: 24, name: 'Ailanthus Webworm Moth', k: 'fly', w: 'hawk', body: 'moth', mm: 24, n: 1, f: '#dd6a2a', h: '#8d8078', marks: [['F', 'rings', '#2b2220', 14, '#f3e29a']] },
  { i: 74, name: 'American Dagger', k: 'fly', w: 'tri', body: 'moth', mm: 58, n: 1, f: '#a9a49a', marks: [['F', 'zig', '#4b4743', .72], ['F', 'speck', '#4b4743', 7], ['F', 'arc', '#7d786f', .36, .015]] },
  { i: 38, name: 'Green Cloverworm Moth', k: 'fly', w: 'tri', body: 'moth', mm: 30, n: 1, f: '#77604c', marks: [['F', 'wash', '#3b2e26', .4, .12, .2], ['F', 'patch', '#cbb899', .82, .3, .07, .1]] },
  { i: 56, name: 'Fall Webworm Moth', k: 'fly', w: 'tri', body: 'moth', mm: 36, n: 1, f: '#fbf8ef', marks: [] },
  { i: 99, name: 'Pale Beauty', k: 'fly', w: 'geo', body: 'moth', mm: 40, n: 1, f: '#dfe8d2', marks: [['F', 'arc', '#8fa889', .4, .012], ['A', 'arc', '#8fa889', .64, .014]] },
  { i: 69, name: 'Chickweed Geometer', k: 'fly', w: 'geo', body: 'moth', mm: 24, f: '#f2d478', marks: [['A', 'arc', '#e27f8c', .5, .02], ['A', 'arc', '#e27f8c', .68, .025], ['A', 'arc', '#e27f8c', .88, .02]] },
  { i: 214, name: 'Tulip-tree Beauty', k: 'fly', w: 'geo', body: 'moth', mm: 50, n: 1, f: '#bdb3a2', marks: [['A', 'zig', '#4d443b', .36], ['A', 'zig', '#4d443b', .58], ['A', 'zig', '#4d443b', .78], ['A', 'speck', '#6b6055', 16]] },
  { i: 104, name: 'Large Maple Spanworm Moth', k: 'fly', w: 'geo', body: 'moth', mm: 45, n: 1, f: '#d3a468', marks: [['A', 'arc', '#7d5330', .62, .012], ['A', 'wash', '#a87440', .8, .05, .25]] },
  { i: 97, name: 'Large Lace-border', k: 'fly', w: 'geo', body: 'moth', mm: 27, n: 1, f: '#f6efdc', marks: [['A', 'zig', '#b59a68', .5], ['A', 'spotrow', '#a58a62', .84]] },
  { i: 810, name: 'Half-wing Moth', k: 'fly', w: 'geo', body: 'moth', mm: 38, n: 1, f: '#c2beb4', marks: [['F', 'zig', '#4f4a44', .4], ['F', 'zig', '#4f4a44', .7]] },
  { i: 894, name: 'Speckled Green Fruitworm Moth', k: 'fly', w: 'tri', body: 'moth', mm: 38, n: 1, f: '#a5806a', marks: [['F', 'dots', '#5c4032', [[.45, .16, .04], [.62, .22, .05]]], ['F', 'arc', '#e2cdb8', .84, .01]] },
  { i: 142, name: 'White-dotted Prominent', k: 'fly', w: 'tri', body: 'moth', mm: 50, n: 1, f: '#d08a3e', marks: [['F', 'arc', '#7d4a22', .34, .012], ['F', 'arc', '#7d4a22', .72, .012], ['F', 'dots', '#fffaf0', [[.52, .18, .02], [.54, .12, .02]]]] },
  { i: 616, name: 'White Underwing', k: 'fly', w: 'tri', body: 'moth', mm: 76, n: 1, f: '#d9d5cb', h: '#25232a', marks: [['F', 'zig', '#3d3a38', .4], ['F', 'zig', '#3d3a38', .68], ['H', 'arc', '#fbf8ee', .52, .09], ['H', 'rim', '#fbf8ee', 1, .02]] },
  // bees, wasps, ants
  { i: 1, name: 'Common Eastern Bumble Bee', k: 'bee', mm: 17, f: '#ecc84a', bands: ['#ecc84a', '#1f1b1a', '#1f1b1a', '#1f1b1a', '#1f1b1a'] },
  { i: 5, name: 'Brown-belted Bumble Bee', k: 'bee', mm: 17, f: '#edcb50', bands: ['#edcb50', '#a5642e', '#1f1b1a', '#1f1b1a', '#1f1b1a'] },
  { i: 19, name: 'Two-spotted Bumble Bee', k: 'bee', mm: 15, f: '#f0d25c', bands: ['#f0d25c', '#e3bd42', '#1f1b1a', '#1f1b1a', '#1f1b1a'] },
  { i: 183, name: 'Tricolored Bumble Bee', k: 'bee', mm: 14, f: '#eccb45', bands: ['#eccb45', '#df6a26', '#df6a26', '#eccb45', '#1f1b1a'] },
  { i: 92, name: 'American Bumble Bee', k: 'bee', mm: 20, f: '#e8bd35', bands: ['#e8bd35', '#e8bd35', '#e8bd35', '#1f1b1a', '#1f1b1a'] },
  { i: 8, name: 'Eastern Carpenter Bee', k: 'bee', mm: 22, f: '#e2b850', bands: ['#26232c', '#26232c', '#2b2836', '#26232c', '#26232c'] },
  { i: 2, name: 'Western Honey Bee', k: 'bee', slim: 1, mm: 13, f: '#c99648', bands: ['#dd9a3a', '#dd9a3a', '#4c3626', '#6b4a2c', '#3b2a20'] },
  { i: 521, name: 'Cellophane Bee', k: 'bee', slim: 1, mm: 13, f: '#c9a878', bands: ['#2e2826', '#2e2826', '#2e2826', '#2e2826', '#2e2826'], pale: 1 },
  { i: 107, name: 'Two-spotted Longhorn Bee', k: 'bee', slim: 1, long: 1, mm: 13, f: '#33292a', bands: ['#2a2425', '#2a2425', '#2a2425', '#f0e6cf', '#2a2425'] },
  { i: 40, name: 'Northern Paper Wasp', k: 'wasp', mm: 18, f: '#5c3324', bands: ['#5c3324', '#e8b93e', '#5c3324', '#5c3324', '#3f241b'] },
  { i: 73, name: 'European Paper Wasp', k: 'wasp', mm: 17, f: '#231f1f', bands: ['#f0c93c', '#231f1f', '#f0c93c', '#231f1f', '#f0c93c'] },
  { i: 72, name: 'Eastern Yellowjacket', k: 'wasp', stout: 1, mm: 13, f: '#231f1f', bands: ['#f4d03a', '#231f1f', '#f4d03a', '#231f1f', '#f4d03a'] },
  { i: 47, name: 'Bald-faced Hornet', k: 'wasp', stout: 1, mm: 18, f: '#232127', bands: ['#232127', '#232127', '#232127', '#f5f1e2', '#f5f1e2'], head: '#f5f1e2' },
  { i: 134, name: 'Eastern Cicada-killer', k: 'wasp', mm: 40, f: '#6b2f22', bands: ['#231f1f', '#f0cf48', '#231f1f', '#f0cf48', '#231f1f'], wing: '#d09a50' },
  { i: 116, name: 'Great Golden Digger Wasp', k: 'wasp', thin: 1, mm: 24, f: '#c98a2c', bands: ['#e0702a', '#e0702a', '#dd6a28', '#231f1f', '#231f1f'], wing: '#d8a050' },
  { i: 162, name: 'Blue-winged Scoliid Wasp', k: 'wasp', mm: 22, f: '#24222c', bands: ['#24222c', '#24222c', '#b5482a', '#f0d868', '#b5482a'], wing: '#4a4a86' },
  { i: 84, name: 'Black Carpenter Ant', k: 'ant', mm: 12, f: '#2b2624' },
  { i: 189, name: 'Winter Ant', k: 'ant', mm: 5, f: '#8a5434' },
  // flies
  { i: 132, name: 'Narrow-headed Marsh Fly', k: 'hover', mm: 13, f: '#4b3a26', stripe: '#e6c95a', bands: ['#e8b93a', '#2a2422', '#e8b93a', '#2a2422'] },
  { i: 236, name: 'Black-shouldered Drone Fly', k: 'hover', mm: 13, f: '#4d4038', bands: ['#2e2826', '#f0e6cf', '#2e2826', '#2e2826'] },
  { i: 44, name: 'Margined Calligrapher', k: 'hover', slim: 1, mm: 6, f: '#4d5a4a', bands: ['#eda336', '#2a2422', '#eda336', '#2a2422'] },
  { i: 75, name: 'Eastern Calligrapher', k: 'hover', slim: 1, mm: 7, f: '#54604c', bands: ['#f0bd48', '#4d3226', '#f0bd48', '#4d3226'] },
  { i: 331, name: 'Greater Bee Fly', k: 'hover', fluffy: 1, mm: 11, f: '#a8743c', bands: ['#b98245', '#a8743c', '#b98245', '#8a5c30'], wing: '#5b4030' },
  // beetles
  { i: 3, name: 'Asian Lady Beetle', k: 'beetle', b: 'dome', mm: 7, f: '#df6424', pro: '#f8f3e4', marks: [['spots', '#1f1a18', 9]] },
  { i: 64, name: 'Seven-spotted Lady Beetle', k: 'beetle', b: 'dome', mm: 8, f: '#d23c26', pro: '#23201f', marks: [['spots', '#1f1a18', 3]] },
  { i: 86, name: 'Spotted Pink Lady Beetle', k: 'beetle', b: 'oval', mm: 6, f: '#ea7f7a', pro: '#ea7f7a', marks: [['spots', '#1f1a18', 5]] },
  { i: 42, name: 'Six-spotted Tiger Beetle', k: 'beetle', b: 'tiger', mm: 13, f: '#2fa070', pro: '#2b9a80', marks: [['edge', '#fbf8ee', 3]] },
  { i: 307, name: 'Bronzed Tiger Beetle', k: 'beetle', b: 'tiger', mm: 12, f: '#8a6a48', pro: '#7d6046', marks: [['bars', '#f3e9d2', 3]] },
  { i: 22, name: 'Japanese Beetle', k: 'beetle', b: 'chafer', mm: 11, f: '#b5683a', pro: '#2f8a5e', marks: [['tufts', '#fbf8ee']] },
  { i: 115, name: 'Green June Beetle', k: 'beetle', b: 'chafer', mm: 22, f: '#5f8a48', pro: '#4a8a52', marks: [['margin', '#d8a950']] },
  { i: 137, name: 'Grapevine Beetle', k: 'beetle', b: 'chafer', mm: 26, n: 1, f: '#d59a48', pro: '#cc8a3c', marks: [['side', '#231f1f', 3]] },
  { i: 25, name: 'Goldenrod Soldier Beetle', k: 'beetle', b: 'long', mm: 12, f: '#eda62e', pro: '#eda62e', marks: [['patch', '#231f1f', .68]] },
  { i: 68, name: 'Margined Leatherwing', k: 'beetle', b: 'long', mm: 10, f: '#e9a03a', pro: '#e9a03a', marks: [['patch', '#3a2b25', .8]] },
  { i: 32, name: 'Red Milkweed Beetle', k: 'beetle', b: 'long', ant: 1.1, mm: 12, f: '#d8412c', pro: '#d8412c', marks: [['spots', '#1f1a18', 4]] },
  { i: 276, name: 'White-spotted Sawyer', k: 'beetle', b: 'long', ant: 1.9, mm: 22, f: '#3a332f', pro: '#3a332f', marks: [['speck', '#d8cfbd', 24], ['scut', '#fbf8ee']] },
  { i: 152, name: 'Locust Borer', k: 'beetle', b: 'long', ant: 1, mm: 18, f: '#29231f', pro: '#29231f', marks: [['chev', '#f0cc3c', 5]] },
  { i: 350, name: 'Winter Firefly', k: 'beetle', b: 'long', mm: 13, f: '#2f2a28', pro: '#cf6a72', marks: [] },
  { i: 164, name: 'Big Dipper Firefly', k: 'beetle', b: 'long', mm: 12, n: 1, glow: 1, f: '#3a322c', pro: '#eba0a0', marks: [['margin', '#ecd272']] },
  { i: 175, name: 'Black Firefly', k: 'beetle', b: 'long', mm: 9, f: '#332d2b', pro: '#d98a3c', marks: [] },
  { i: 46, name: 'Spotted Cucumber Beetle', k: 'beetle', b: 'oval', mm: 7, f: '#c9cc4a', pro: '#b9c24a', marks: [['spots', '#1f1a18', 6]] },
  { i: 128, name: 'Dogbane Leaf Beetle', k: 'beetle', b: 'oval', mm: 10, f: '#2f8f78', pro: '#3f9f5e', marks: [['sheen', '#c8743a']] },
  { i: 98, name: 'Swamp Milkweed Leaf Beetle', k: 'beetle', b: 'dome', mm: 10, f: '#e0632a', pro: '#26272f', marks: [['patch', '#26272f', .5], ['patch', '#26272f', .86]] },
  { i: 191, name: 'Horned Passalus', k: 'beetle', b: 'stag', mm: 34, n: 1, f: '#26242a', pro: '#26242a', marks: [['grooves', '#5c5a66']] },
  { i: 100, name: 'Reddish-brown Stag Beetle', k: 'beetle', b: 'stag', mm: 28, n: 1, f: '#7d3a24', pro: '#6b3020', marks: [] },
  { i: 182, name: 'American Carrion Beetle', k: 'beetle', b: 'dome', mm: 17, f: '#2c2826', pro: '#ecd98a', marks: [['grooves', '#57504a']] },
  // true bugs
  { i: 59, name: 'Eastern Boxelder Bug', k: 'bug', mm: 12, f: '#2d2826', line: '#d8482c', x: 0 },
  { i: 18, name: 'Large Milkweed Bug', k: 'bug', mm: 15, f: '#e0702a', dark: '#231f1f', x: 1 },
  { i: 120, name: 'Small Milkweed Bug', k: 'bug', mm: 11, f: '#2d2826', dark: '#cf3f2c', x: 2 },
  { i: 111, name: 'Western Conifer Seed Bug', k: 'bug', leaf: 1, mm: 18, f: '#8a5f40', line: '#e8dcc0', x: 0 },
  { i: 43, name: 'Wheel Bug', k: 'bug', leaf: 1, wheel: 1, mm: 32, f: '#6e675f', line: '#a89f92', x: 0 },
  { i: 71, name: 'Pale Green Assassin Bug', k: 'bug', thin: 1, mm: 14, f: '#a5bd62', line: '#c05a38', x: 0 },
  { i: 27, name: 'Brown Marmorated Stink Bug', k: 'bug', shield: 1, mm: 15, f: '#8f7a62', line: '#e8dcc6', x: 0 },
  { i: 61, name: 'Green Stink Bug', k: 'bug', shield: 1, mm: 16, f: '#7fae4a', line: '#e6cf5a', x: 0 },
  { i: 173, name: 'Scissor Grinder Cicada', k: 'cicada', mm: 45, f: '#5c7048', dark: '#2a2823' },
  // dragonflies and damselflies
  { i: 9, name: 'Common Whitetail', k: 'dragon', stout: 1, mm: 46, f: '#e9eaf0', thx: '#5b4a3e', bandsW: [['#3a2c26', .52, .28], ['#3a2c26', .06, .1]] },
  { i: 67, name: 'Twelve-spotted Skimmer', k: 'dragon', mm: 50, f: '#b9c6d8', thx: '#6b5340', bandsW: [['#3a2c26', .08, .18], ['#3a2c26', .5, .16], ['#3a2c26', .92, .14]] },
  { i: 15, name: 'Widow Skimmer', k: 'dragon', mm: 46, f: '#9fb2cc', thx: '#4f4438', bandsW: [['#3d302c', .16, .4]] },
  { i: 94, name: 'Slaty Skimmer', k: 'dragon', mm: 50, f: '#3b4a68', thx: '#35425c', bandsW: [] },
  { i: 263, name: 'Chalk-fronted Corporal', k: 'dragon', stout: 1, mm: 42, f: '#4a4038', thx: '#d5d8dd', bandsW: [['#3a2c26', .05, .08]] },
  { i: 50, name: 'Common Green Darner', k: 'dragon', mm: 74, f: '#4f86c0', thx: '#7fb04a', bandsW: [], wingc: '#f0dcae' },
  { i: 12, name: 'Eastern Pondhawk', k: 'dragon', mm: 42, f: '#6fae52', thx: '#6fae52', ringsB: 1, bandsW: [] },
  { i: 14, name: 'Blue Dasher', k: 'dragon', mm: 38, f: '#8fb2d8', thx: '#7f8a50', bandsW: [['#c79a55', .07, .12]] },
  { i: 48, name: 'Autumn Meadowhawk', k: 'dragon', mm: 33, f: '#d0402c', thx: '#9c5a38', bandsW: [] },
  { i: 30, name: 'Eastern Amberwing', k: 'dragon', stout: 1, mm: 23, f: '#a8703a', thx: '#8a6038', bandsW: [['#b0743c', .5, .16]], wingc: '#e9a53c' },
  { i: 79, name: 'Halloween Pennant', k: 'dragon', mm: 38, f: '#6b4a30', thx: '#7d5836', bandsW: [['#4a3026', .2, .1], ['#4a3026', .52, .13], ['#4a3026', .84, .1]], wingc: '#eda13a' },
  { i: 122, name: 'Calico Pennant', k: 'dragon', mm: 31, f: '#c93a3a', thx: '#4a3230', bandsW: [['#4a2a28', .9, .12], ['#4a2a28', .05, .1], ['#b8433a', .62, .06]] },
  { i: 21, name: 'Ebony Jewelwing', k: 'damsel', mm: 48, f: '#2a9a8a', thx: '#2a9a8a', wingc: '#2f2a35', broad: 1 },
  { i: 17, name: 'Eastern Forktail', k: 'damsel', mm: 28, f: '#33343a', thx: '#8ab84a', tip: '#5a9be0' },
  { i: 28, name: 'Fragile Forktail', k: 'damsel', mm: 26, f: '#33343a', thx: '#a8c85a' },
  { i: 62, name: 'Blue-fronted Dancer', k: 'damsel', mm: 36, f: '#33363f', thx: '#6fa3d8', tip: '#6fa3d8' },
  // hoppers, mantises
  { i: 194, name: 'Two-striped Grasshopper', k: 'hopper', mm: 40, f: '#8f9a4a', line: '#e8d98a' },
  { i: 37, name: 'Differential Grasshopper', k: 'hopper', mm: 38, f: '#b59a4a', line: '#2f2822' },
  { i: 250, name: 'Green-striped Grasshopper', k: 'hopper', mm: 28, f: '#7fa04a', line: '#8a6a48' },
  { i: 165, name: 'Carolina Grasshopper', k: 'hopper', mm: 42, f: '#a08a70', line: '#6b5a48' },
  { i: 240, name: 'Common True Katydid', k: 'hopper', leaf: 1, mm: 48, n: 1, f: '#6aa345', line: '#4c7d33' },
  { i: 39, name: 'Chinese Mantis', k: 'mantis', mm: 95, f: '#b08a55', line: '#7fa850' },
  { i: 45, name: 'Carolina Mantis', k: 'mantis', mm: 52, f: '#93958a', line: '#6f7168' },
];
