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
const kinds = (cast: readonly Kind[]) => `these ${cast.length} kinds`;

/** One sentence: what this would do on that day, in the part that is cut or burned. */
export function verdictLine(day: number, act: Act, cast: readonly Kind[] = CAST): string {
  const { all, some } = tally(day, act, cast);
  const does = `On ${spoken(day)}, ${DOING[act]} would`;
  if (cast.length < 3) { // few enough to name
    const [a, b] = [all, some].map((of) => (of.length ? list(of.map((k) => k.name)) : ''));
    if (!a && !b) return `${does} not reach ${list(cast.map((k) => k.name))}.`;
    return `${does} kill ${a ? `all the young of ${a}` : ''}${a && b ? ' and ' : ''}${b ? `some of the young of ${b}` : ''}.`;
  }
  if (!all.length && !some.length) return `${does} reach none of ${kinds(cast)}.`;
  if (!all.length) return `${does} kill some of the young of ${count(some.length)} of ${kinds(cast)}.`;
  return `${does} kill all the young of ${count(all.length)} of ${kinds(cast)}${some.length ? `, and some of the young of ${count(some.length)} more` : ''}.`;
}
/** The stretch that costs least, or null where even that costs more than a third of them: then no weeks are worth pointing to. */
export function goodWeeks(stretch: Stretch, cast: readonly Kind[] = CAST): Stretch | null {
  return stretch.cost > cast.length / 3 ? null : stretch;
}
const middleOf = ({ from, to }: Stretch): number => (from <= to ? Math.round((from + to) / 2) : ((Math.round((from + to + 365) / 2) - 1) % 365) + 1);
/** Which weeks to choose, what they still cost, and the day to show for it. */
export function bestLine(act: Act, stretch: Stretch, cast: readonly Kind[] = CAST): { text: string; go: number | null } {
  const go = middleOf(stretch);
  const still = tally(go, act, cast).all;
  if (!goodWeeks(stretch, cast)) {
    const least = Math.min(...Array.from({ length: 365 }, (_, d) => tally(d + 1, act, cast).all.length));
    const who = cast.length < 3 ? '' : ` It kills all the young of at least ${count(least)} of them, whenever it is.`;
    return { text: `No time of year is good for ${act === 'burn' ? 'a fire' : 'this'}.${who} What helps is ${act === 'burn' ? 'burning' : 'mowing'} only a part each year.`, go: null };
  }
  if (stretch.from === 1 && stretch.to === 365) return { text: 'The date makes no difference to them.', go: null };
  return { text: `Fewest killed: ${spoken(stretch.from)} to ${spoken(stretch.to)}.${still.length ? ` That still kills the young of ${list(still.map((k) => k.name))}.` : ''}`, go };
}
/** What the part left alone means for this date. */
export function leaveLine(day: number, act: Act, leave: number): string {
  if (!leave) return 'With nothing left, insects can only return from another prairie.';
  if (act === 'burn') return leave < 0.66 ? 'Leave ⅔ or more: where rusty patched bumble bees live, the Fish and Wildlife Service asks that no more than a third be burned in a year.' : 'Insects can return from the part you leave. Burn a different part next time.';
  if (within({ from: '04-15', to: '10-10' }, day) && leave < 0.75) return 'Leave ¾: where rusty patched bumble bees feed, the Fish and Wildlife Service asks that no more than a quarter be mown from April 15 to October 10.';
  return 'Insects can return from the part you leave.';
}
/** What happened, once it has. */
export function afterLine(day: number, act: Act, leave: number, cast: readonly Kind[] = CAST): string {
  const gone = tally(day, act, cast).all.map((k) => k.name);
  if (!gone.length) return 'No kind here lost all its young.';
  return `${leave ? `In the ${act === 'burn' ? 'burned' : 'mown'} part, no young are` : 'No young are'} left of ${gone.length > 5 ? `${count(gone.length)} of ${kinds(cast)}` : list(gone)}.`;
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
  /** the insect it is about: left out for a site without it */
  of?: string;
  says: string;
  when: readonly (readonly [string, string])[];
  url: string;
}
/** Published advice, as windows on the year. Each piece is about one animal. */
export const ADVICE: readonly Advice[] = [
  { for: 'mow', who: 'Monarchs', of: 'monarch', says: 'before May 1 or after October 1, or June 30 to July 10 if it cannot wait', when: [['10-01', '04-30']], url: 'https://icap.sustainability.illinois.edu/files/project/3316/MowingForMonarchs%281%29.pdf' },
  { for: 'mow', who: 'Bumble bees', says: 'October 11 to April 14, at least 8 inches high, better 12 to 16', when: [['10-11', '04-14']], url: BEES },
  { for: 'low', who: 'Borer moth', of: 'borer', says: 'after late June, and never low in September', when: [['06-25', '08-31']], url: BORER },
  { for: 'burn', who: 'Borer moth', of: 'borer', says: 'August to mid-September, a part each year', when: [['08-01', '09-15']], url: BORER },
  { for: 'burn', who: 'Bumble bees', says: 'when plants are dormant, at most a third a year', when: [['10-11', '04-14']], url: BEES },
];
export const advised = (act: Act, cast: readonly Kind[] = CAST) => ADVICE.filter((a) => (a.for === act || (a.for === 'mow' && act !== 'burn')) && (!a.of || cast.some((k) => k.id === a.of)));
export const inAdvice = (day: number, when: Advice['when']): boolean => when.some(([from, to]) => within({ from, to }, day));

/** Where all the advice for one kind of work agrees. */
export function agreed(act: Act, cast: readonly Kind[] = CAST): string {
  const tips = advised(act, cast);
  if (tips.length < 2) return '';
  const days = Array.from({ length: 365 }, (_, d) => d + 1).filter((d) => tips.every((t) => inAdvice(d, t.when)));
  if (!days.length) return 'No day of the year suits all of them.';
  const first = days.find((d) => !days.includes(d === 1 ? 365 : d - 1))!;
  const last = days.find((d) => !days.includes(d === 365 ? 1 : d + 1))!;
  return `They all agree from ${spoken(first)} to ${spoken(last)}.`;
}

export const PROOF: Record<'mow' | 'burn', { says: string; who: string; url: string }> = {
  mow: { says: 'In Swiss hay meadows, even leaving a tenth of the grass uncut kept half again as many grasshoppers.', who: 'Humbert and others, 2012', url: 'https://doi.org/10.1016/j.biocon.2012.03.015' },
  burn: { says: 'On 21 prairies around Chicago, Panzer had at most one part burned each spring, then left for 2 or 3 years. Most of the insects that fell were back within a year, and all those he followed within two.', who: 'Panzer, 2002', url: 'https://doi.org/10.1046/j.1523-1739.2002.01077.x' },
};
export const sure = (k: Kind['stages'][number]): string => (k.basis === 'photos' ? `dates from ${k.n!.toLocaleString('en-US')} photos` : k.basis === 'source' ? 'published dates' : 'dates worked out from the adults');

/** A day asked for in a link: "205" or "07-24". */
export const askedDay = (say: string | null): number | null => {
  const day = /^\d\d-\d\d$/.test(say ?? '') ? dayOf(say!) : Number(say);
  return Number.isInteger(day) && day >= 1 && day <= 365 ? day : null;
};
