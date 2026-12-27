// The way from an insect in a meadow to "Before you mow or burn a prairie" (prairie.html), which tells when a mower or a fire catches it.
import { latOf, lngOf, type Point } from '../rules/space.ts';

/** The insects both pages have: the name here, and what the prairie calls it (src/prairie/cast.ts). */
export const IN_PRAIRIE: Readonly<Record<string, string>> = {
  Monarch: 'monarch', 'Black Swallowtail': 'swallowtail', Viceroy: 'viceroy', 'Common Wood-Nymph': 'woodnymph', 'Peck’s Skipper': 'peck',
  'Eastern Tailed-Blue': 'tailedblue', 'Pearl Crescent': 'crescent', 'Great Spangled Fritillary': 'fritillary', 'Milkweed Tussock Moth': 'tussock',
  'Isabella Tiger Moth': 'isabella', 'Brown-belted Bumble Bee': 'brownbelted', 'Common Eastern Bumble Bee': 'impatiens', 'Great Golden Digger Wasp': 'digger',
  'European Paper Wasp': 'paperwasp', 'Differential Grasshopper': 'grasshopper', 'Big Dipper Firefly': 'firefly',
};
/** Where its dates hold: they come from photos taken here (pipeline/prairie/windows.py). */
const FITS = { south: 40.3, north: 43.6, west: -91.2, east: -86 };

/** Its address, opened at an insect and a day (60 to 424, as the journal counts them), or null where it has nothing to say. */
export function prairieFor(name: string, spot: Point, day: number): string | null {
  const id = IN_PRAIRIE[name];
  const [lat, lng] = [latOf(spot.z), lngOf(spot.x)];
  if (!id || lat < FITS.south || lat > FITS.north || lng < FITS.west || lng > FITS.east) return null;
  return `prairie.html?insect=${id}&day=${((Math.round(day) - 1) % 365) + 1}`;
}
