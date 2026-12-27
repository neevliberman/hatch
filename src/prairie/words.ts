// What the page says, worked out from the rules.
import { CAST, type Kind } from './cast.ts';
import { type Act, dayOf, type Stretch, tally, within } from './rules.ts';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const STARTS = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
export const months = STARTS.map((day, k) => ({ day, name: MONTHS[k]! }));
export const spoken = (day: number): string => {
  const m = STARTS.filter((s) => s <= day).length - 1;
  return `${MONTHS[m]} ${day - STARTS[m]! + 1}`;
};
export const DOING: Record<Act, string> = { high: 'mowing at 10 inches', low: 'mowing at 4 inches', burn: 'burning' };
const COUNTS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const count = (n: number) => COUNTS[n]!;
const insects = (cast: readonly Kind[]) => (cast.length === 1 ? 'the one insect here' : `these ${cast.length} insects`);

/** One sentence: what this would do on that day, in the part that is cut or burned. */
export function verdictLine(day: number, act: Act, cast: readonly Kind[] = CAST): string {
  const { all, some } = tally(day, act, cast);
  const does = `On ${spoken(day)}, ${DOING[act]}`;
  if (!all.length && !some.length) return `${does} would catch none of ${insects(cast)}.`;
  if (!all.length) return `${does} would catch some of the young of ${count(some.length)} of ${insects(cast)}.`;
  return `${does} would catch all the young of ${count(all.length)} of ${insects(cast)}${some.length ? `, and some of the young of ${count(some.length)} more` : ''}.`;
}
/** The weeks that cost least, and what they still cost. */
export function bestLine(act: Act, { from, to }: Stretch, cast: readonly Kind[] = CAST): { text: string; go: number } {
  const middle = from <= to ? Math.round((from + to) / 2) : ((Math.round((from + to + 365) / 2) - 1) % 365) + 1;
  const still = tally(middle, act, cast).all;
  const when = from === 1 && to === 365 ? 'any time of year' : `${spoken(from)} to ${spoken(to)}`;
  if (act === 'burn' && still.length > cast.length / 3) return { text: `No date is good for all of them. Even at best, ${when}, fire catches all the young of ${count(still.length)}. What helps is burning only a part each year.`, go: middle };
  return { text: `Best: ${when}.${still.length ? ` It still catches ${list(still.map((k) => k.name))}.` : ''}`, go: middle };
}
/** What the part left standing means for this date. */
export function leaveLine(day: number, act: Act, leave: number): string {
  if (!leave) return 'With nothing left standing, they can only come back from another prairie.';
  if (act === 'burn') return leave < 0.66 ? 'Burn less: the Fish and Wildlife Service asks for no more than a third a year where rusty patched bumble bees live.' : 'They come back from the part you leave. Burn a different part next time.';
  if (within({ from: '04-15', to: '10-10' }, day) && leave < 0.75) return 'Mow less: from April 15 to October 10 the Fish and Wildlife Service asks for no more than a quarter where rusty patched bumble bees feed.';
  return 'They come back from the part you leave.';
}
/** What happened, once it has. */
export function afterLine(day: number, act: Act, leave: number, cast: readonly Kind[] = CAST): string {
  const gone = tally(day, act, cast).all.map((k) => k.name);
  const where = leave ? `In the ${act === 'burn' ? 'burned' : 'mown'} part, no young are` : 'No young are';
  if (!gone.length) return 'No insect here lost all its young.';
  return `${where} left of ${gone.length > 5 ? `${count(gone.length)} of ${insects(cast)}` : list(gone)}.`;
}
/** Names in a sentence: "the monarch, viceroy and Peck's skipper" */
export const list = (names: readonly string[]): string => {
  const low = names.map((n) => (/^(Isabella|Peck|European)/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1)));
  if (!/^Peck/.test(low[0]!)) low[0] = `the ${low[0]!}`;
  return low.length > 1 ? `${low.slice(0, -1).join(', ')} and ${low[low.length - 1]}` : low[0]!;
};

const BEES = 'https://www.fws.gov/sites/default/files/documents/2026-07/20260630_minimum-rpbb-conservation-measures.pdf';
const BORER = 'https://www.fws.gov/carp/sites/default/files/documents/Rattlesnake-masterBorerMoth_SSAFinalReport_V1.1_March2020_FINAL.pdf';
export interface Advice {
  for: Act | 'mow';
  who: string;
  says: string;
  when: readonly (readonly [string, string])[];
  url: string;
}
/** Published advice, as windows on the year. Each piece is about one animal. */
export const ADVICE: readonly Advice[] = [
  { for: 'mow', who: 'Monarchs', says: 'before May 1 or after October 1, or June 30 to July 10 if it cannot wait', when: [['10-01', '04-30']], url: 'https://icap.sustainability.illinois.edu/files/project/3316/MowingForMonarchs%281%29.pdf' },
  { for: 'mow', who: 'Bumble bees', says: 'October 11 to April 14, at least 8 inches high, better 12 to 16', when: [['10-11', '04-14']], url: BEES },
  { for: 'low', who: 'Borer moth', says: 'after late June, and never low in September', when: [['06-25', '08-31']], url: BORER },
  { for: 'burn', who: 'Borer moth', says: 'August to mid-September, a part each year', when: [['08-01', '09-15']], url: BORER },
  { for: 'burn', who: 'Bumble bees', says: 'when plants are dormant, at most a third a year', when: [['10-11', '04-14']], url: BEES },
];
export const advised = (act: Act) => ADVICE.filter((a) => a.for === act || (a.for === 'mow' && act !== 'burn'));
export const inAdvice = (day: number, when: Advice['when']): boolean => when.some(([from, to]) => within({ from, to }, day));

/** Where all the advice for one kind of work agrees. */
export function agreed(act: Act): string {
  const tips = advised(act);
  const days = Array.from({ length: 365 }, (_, d) => d + 1).filter((d) => tips.every((t) => inAdvice(d, t.when)));
  if (!days.length) return 'No day of the year suits all of it.';
  const first = days.find((d) => !days.includes(d === 1 ? 365 : d - 1))!;
  const last = days.find((d) => !days.includes(d === 365 ? 1 : d + 1))!;
  return `It all agrees from ${spoken(first)} to ${spoken(last)}.`;
}

export const PROOF: Record<'mow' | 'burn', { says: string; who: string; url: string }> = {
  mow: { says: 'In Swiss hay meadows, leaving a tenth of the grass uncut kept half again as many grasshoppers.', who: 'Humbert and others, 2012', url: 'https://doi.org/10.1016/j.biocon.2012.03.015' },
  burn: { says: 'On 21 prairies around Chicago, Panzer had at most one part burned each spring, then left for 2 or 3 years. Most of the insects that fell were back within a year, and all those he followed within two.', who: 'Panzer, 2002', url: 'https://doi.org/10.1046/j.1523-1739.2002.01077.x' },
};
export const sure = (k: Kind['stages'][number]): string => (k.basis === 'photos' ? `dates from ${k.n!.toLocaleString('en-US')} photos` : k.basis === 'source' ? 'published dates' : 'dates worked out from the adults');

/** A day asked for in a link: "205" or "07-24". */
export const askedDay = (say: string | null): number | null => {
  const day = /^\d\d-\d\d$/.test(say ?? '') ? dayOf(say!) : Number(say);
  return Number.isInteger(day) && day >= 1 && day <= 365 ? day : null;
};
