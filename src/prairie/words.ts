// What the page says, worked out from the rules.
import { CAST, type Kind } from './cast.ts';
import { type Act, tally, verdict, within } from './rules.ts';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const STARTS = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
export const months = STARTS.map((day, k) => ({ day, name: MONTHS[k]! }));
export const spoken = (day: number): string => {
  const m = STARTS.filter((s) => s <= day).length - 1;
  return `${MONTHS[m]} ${day - STARTS[m]! + 1}`;
};
export const DOING: Record<Act, string> = { high: 'Mowing at 10 inches', low: 'Mowing at 4 inches', burn: 'Burning' };
const count = (n: number) => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'all twenty'][n]!;
/** One sentence: what this would do on that day. */
export function verdictLine(day: number, act: Act): string {
  const { all, some } = tally(day, act);
  const does = `On ${spoken(day)}, ${DOING[act].charAt(0).toLowerCase()}${DOING[act].slice(1)} would`;
  if (!all.length && !some.length) return `${does} reach none of these 20 insects.`;
  if (!all.length) return `${does} catch some of ${count(some.length)} of these 20 insects, and wipe out none.`;
  return `${does} wipe out ${count(all.length)} of these 20 insects where it goes${some.length ? `, and catch some of ${count(some.length)} more` : ''}.`;
}
/** What happened, once it has. */
export function afterLine(day: number, act: Act, leave: number): string {
  const { all } = tally(day, act);
  const gone = all.map((k) => k.name);
  if (leave > 0) return gone.length ? `In the ${act === 'burn' ? 'burned' : 'cut'} part, nothing is left of ${list(gone)}. ${gone.length > 1 ? 'They' : 'It'} can come back from the part you left.` : 'No insect here lost everything. The part you left has all of them.';
  return gone.length ? `Nothing is left here of ${list(gone)}. ${gone.length > 1 ? 'They' : 'It'} would have to come from another prairie.` : 'No insect here lost everything, but every flower is gone.';
}
export const list = (names: readonly string[]): string => {
  const low = names.map((n, k) => (k && !/^(Isabella|Peck|European|Eastern tailed)/.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n));
  low[0] = `the ${low[0]!.charAt(0).toLowerCase()}${low[0]!.slice(1)}`.replace('the isabella', 'the Isabella').replace("the peck's", "Peck's");
  return low.length > 1 ? `${low.slice(0, -1).join(', ')} and ${low[low.length - 1]}` : low[0]!;
};

/** Published advice, as windows on the year. It does not agree with itself, which is the reason for this page. */
export const ADVICE: readonly { for: Act | 'mow'; who: string; says: string; when: readonly (readonly [string, string])[]; url: string }[] = [
  { for: 'mow', who: 'Monarchs', says: 'before May or after October 1', when: [['01-01', '04-30'], ['10-01', '12-31']], url: 'https://monarchjointventure.org/resources' },
  { for: 'mow', who: 'Bumble bees', says: 'mid-October to mid-March, 8 inches or higher', when: [['10-15', '03-15']], url: 'https://www.fws.gov/species/rusty-patched-bumble-bee-bombus-affinis' },
  { for: 'low', who: 'Borer moth', says: 'after late June, but never low in September', when: [['06-25', '08-31']], url: 'https://www.fws.gov/carp/sites/default/files/documents/Rattlesnake-masterBorerMoth_SSAFinalReport_V1.1_March2020_FINAL.pdf' },
  { for: 'burn', who: 'Borer moth', says: 'August to mid-September, a part each year', when: [['08-01', '09-15']], url: 'https://www.fws.gov/carp/sites/default/files/documents/Rattlesnake-masterBorerMoth_SSAFinalReport_V1.1_March2020_FINAL.pdf' },
  { for: 'burn', who: 'Minnesota prairies', says: 'early spring, a part each year', when: [['03-15', '04-30']], url: 'https://www.dnr.state.mn.us/prairie/index.html' },
];
export const advised = (act: Act) => ADVICE.filter((a) => a.for === act || (a.for === 'mow' && act !== 'burn'));
export const inAdvice = (day: number, when: readonly (readonly [string, string])[]): boolean => when.some(([from, to]) => within({ from, to }, day));

/** Where all the advice for one kind of work agrees, and what is caught whole even then. */
export function agreed(act: Act): string {
  const tips = advised(act);
  const days = Array.from({ length: 365 }, (_, d) => d + 1).filter((d) => tips.every((t) => inAdvice(d, t.when)));
  if (!days.length) return 'No day of the year suits all of this advice.';
  const first = days.find((d) => !days.includes(d === 1 ? 365 : d - 1))!;
  const last = days.find((d) => !days.includes(d === 365 ? 1 : d + 1))!;
  const lost = CAST.filter((k) => days.every((d) => verdict(k, d, act) === 'all')).map((k) => k.name);
  return `The advice agrees from ${spoken(first)} to ${spoken(last)}.${lost.length ? ` All that time it would wipe out ${list(lost)} where it goes.` : ''}`;
}

export const PROOF: Record<'mow' | 'burn', { says: string; who: string; url: string }> = {
  mow: { says: 'In Swiss hay meadows, leaving a tenth of the grass uncut kept half again as many grasshoppers.', who: 'Humbert and others, 2012', url: 'https://doi.org/10.1016/j.biocon.2012.03.015' },
  burn: { says: 'On prairies around Chicago, insects that fell after a fire took 1.3 years on average to recover, with unburned prairie beside them.', who: 'Panzer, 2002', url: 'https://doi.org/10.1046/j.1523-1739.2002.01077.x' },
};
export const sure = (k: Kind['stages'][number]): string => (k.basis === 'photos' ? `dates from ${k.n!.toLocaleString('en-US')} photos` : k.basis === 'source' ? 'published dates' : 'dates worked out from the adults');
