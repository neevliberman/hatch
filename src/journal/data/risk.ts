// At-risk insects and the rough areas worth a look (pipeline/journal/risk.py). An area is about 45 km across and that is as near as it
// gets: the file holds only its middle, to a tenth of a degree.
import { MONTHS } from '../rules/season.ts';
import { placeName, type Town, xOf, zOf } from '../rules/space.ts';
import { fromSite } from './journal.ts';

export interface AtRisk {
  name: string;
  latin: string;
  /** when it is out, 1-12, in order */
  months: number[];
  /** the likeliest first; `year`: its last record there, 0 for none */
  areas: [lng: number, lat: number, year: number][];
}

let list: readonly AtRisk[] = [];
export const atRisk = () => list;
/** Fetch the list, the first time it is wanted. Answers whether there is one. */
export async function askAtRisk(): Promise<boolean> {
  if (!list.length)
    try {
      list = (JSON.parse(new TextDecoder().decode(await fromSite('rare.json'))) as { species: AtRisk[] }).species;
    } catch {
      // asked for again the next time
    }
  return list.length > 0;
}

const monthOf = (day: number) => new Date(Date.UTC(2026, 0, day)).getUTCMonth() + 1;
export const isInSeason = (o: AtRisk, day: number) => o.months.includes(monthOf(day));

/** "Jul to Sep", or "Jun, Sep and Oct" when its months are not in a row. */
export function monthsOf({ months: m }: AtRisk): string {
  const names = m.map((k) => MONTHS[k - 1]!);
  if (m.length < 2) return names.join();
  return m.every((k, i) => !i || k === m[i - 1]! + 1) ? `${names[0]} to ${names.at(-1)}` : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
/** What the circles are: all of them, or number `k`. Never that it lives there. */
export function sayAreas(o: AtRisk, towns: readonly Town[], k: number | null): string {
  const area = k === null ? undefined : o.areas[k];
  if (!area) return `At risk. ${COUNT[o.areas.length] ?? o.areas.length} area${o.areas.length > 1 ? 's' : ''} worth a look, ${monthsOf(o)}.`;
  const [lng, lat, year] = area;
  const where = placeName(towns, xOf(lng), zOf(lat)).replace(/^(near|\d+ mi)/, (w) => (w === 'near' ? 'Near' : `About ${w}`));
  return `${where}. ${year ? `Last recorded here in ${year}, but not on iNaturalist.` : 'Not on iNaturalist here yet.'}`;
}
export const HOW_SURE =
  'Each circle is about 30 miles wide. Darker ranks higher. When tested, about 1 in 10 already had a museum or agency record. The rest are unknown, not empty.';
