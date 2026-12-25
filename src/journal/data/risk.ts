// At-risk insects and the rough areas to search (pipeline/journal/risk.py). An area is about 45 km across and that is as near as it
// gets: the file holds only its middle, to a tenth of a degree.
import { guideTo } from './guide.ts';
import { MONTHS } from '../rules/season.ts';
import { placeName, type Town, xOf, zOf } from '../rules/space.ts';
import { fromSite } from './journal.ts';

export interface AtRisk {
  /** its iNaturalist number */
  id: number;
  name: string;
  latin: string;
  /** when it is out, 1-12, in order */
  months: number[];
  /** the likeliest first; `year`: its last record there, 0 for none */
  areas: [lng: number, lat: number, year: number][];
  /** how rare, where that is not the same everywhere */
  rank?: string;
}

/** Rare here though not everywhere, so not in the file of insects at risk worldwide. The area is as coarse as the others. */
const RARE_HERE: readonly AtRisk[] = [
  { id: 1587240, name: 'Eastern Buck Moth', latin: 'Hemileuca sandra', months: [10], areas: [[-87.6, 41.0, 2026]], rank: 'Critically imperiled in Illinois' },
];

let list: readonly AtRisk[] = [];
export const atRisk = () => list;
/** Fetch the list, the first time it is wanted. Answers whether there is one. */
export async function askAtRisk(): Promise<boolean> {
  if (!list.length)
    try {
      list = (JSON.parse(new TextDecoder().decode(await fromSite('rare.json'))) as { species: AtRisk[] }).species;
      list = [...list, ...RARE_HERE].sort((a, b) => Number(guideTo(b.id) !== null) - Number(guideTo(a.id) !== null)); // those with a search guide first
    } catch {
      // asked for again the next time
    }
  return list.length > 0;
}

const monthOf = (day: number) => new Date(Date.UTC(2026, 0, day)).getUTCMonth() + 1;
/** Is it worth looking on this day? */
export function isInSeason(o: AtRisk, day: number): boolean {
  const guide = guideTo(o.id);
  return guide ? guide.good(day) > 0.5 : o.months.includes(monthOf(day));
}

/** "Jul to Sep", or "Jun, Sep and Oct" when its months are not in a row. */
export function monthsOf({ id, months: m }: AtRisk): string {
  const guide = guideTo(id);
  if (guide) return guide.peak;
  const names = m.map((k) => MONTHS[k - 1]!);
  if (m.length < 2) return names.join();
  return m.every((k, i) => !i || k === m[i - 1]! + 1) ? `${names[0]} to ${names.at(-1)}` : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

/** What the circles are: all of them, or number `k`. Never that it lives there. */
export function sayAreas(o: AtRisk, towns: readonly Town[], k: number | null): string {
  const area = k === null ? undefined : o.areas[k];
  if (!area) return `${o.rank ?? 'At risk'}. ${o.areas.length} area${o.areas.length > 1 ? 's' : ''} to search, ${monthsOf(o)}.`;
  const [lng, lat, year] = area;
  const where = placeName(towns, xOf(lng), zOf(lat)).replace(/^near/, 'Near');
  return `${where}. ${year ? `Last record: ${year}.` : 'No record yet.'}`;
}
export const HOW_SURE =
  'Each circle is about 30 miles wide. Darker means more likely. In tests, about 1 in 10 circles already had a museum or agency record.';
