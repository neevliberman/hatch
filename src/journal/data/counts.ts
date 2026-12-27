// Whether a butterfly is falling in the Midwest: a published study of volunteers' counts (pipeline/atlas/midwest_published.py). No other
// insect here has been counted well enough. Where the counts cannot tell, the page says that, and never that all is well.
import found from './counts.json' with { type: 'json' };

/** % a year, its likely range, 1 if it is falling, and the species it was counted together with */
type Count = readonly [change: number, low: number, high: number, falling: 0 | 1, together?: string];
const COUNTS = found as unknown as Readonly<Record<string, Count>>;

export const YEARS = '1992 to 2023';
export const STUDY = 'https://doi.org/10.1073/pnas.2501340122';

/** `row`: its place in the Atlas. Empty for an insect nobody has counted. */
export function sayCount(row: number): string {
  const c = COUNTS[row];
  if (!c) return '';
  const [change, , , falling, together] = c;
  const pair = together ? `, counted together with ${together}` : '';
  return falling ? `Falling about ${Math.abs(change)}% a year in the Midwest, ${YEARS}${pair}.` : `Midwest counts, ${YEARS}, can’t tell if it is falling${pair}.`;
}

/** For its sources: how that is known, before and after a link to the study. Null for an insect nobody has counted. */
export function howCounted(row: number): [before: string, after: string] | null {
  const c = COUNTS[row];
  if (!c) return null;
  const range = `Likely between ${signed(c[1])} and ${signed(c[2])} a year. `;
  return [`${range}Volunteers’ counts in five Midwest programs, ${YEARS}: `, c[3] ? '.' : '. It may still be falling: a slow decline is hard to see in counts that jump from year to year.'];
}
const signed = (v: number) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${Math.abs(v)}%`;
