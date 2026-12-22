// The card for one insect: what is expected here (pencil) and what was photographed (ink).
import type { Species } from '../art/species.ts';
import type { Journal } from '../data/journal.ts';
import type { Scene } from '../meadow/scene.ts';
import { odds, oneIn } from '../rules/meadow.ts';
import { dateOf } from '../rules/season.ts';
import { $, say } from './dom.ts';

const WINGED = new Set<Species['k']>(['fly']);
function size(sp: Species): string {
  const length = sp.mm >= 10 ? `${(sp.mm / 10).toFixed(sp.mm % 10 ? 1 : 0)} cm` : `${sp.mm} mm`;
  return `${WINGED.has(sp.k) ? 'wingspan' : 'length'} ${length}`;
}

/** "3 photos within 25 miles, past 3 weeks" and its quieter cousins. */
export function sightings(seen: Uint16Array, lately: number, day: number, year: number, first: boolean): string {
  if (first) return lately ? `never on this page (${lately} within 25 miles lately)` : 'never recorded on this page';
  if (lately) return `${lately.toLocaleString('en-US')} photo${lately > 1 ? 's' : ''} within 25 miles, past 3 weeks`;
  const before = seen.filter((d) => d <= day);
  if (before.length) return `none in the past 3 weeks (last seen ${dateOf(year, before[before.length - 1]!)})`;
  return seen.length ? `not yet this year (it first turned up ${dateOf(year, seen[0]!)})` : `nobody photographed it here in ${year}`;
}

export function fillCard(journal: Journal, cast: readonly Species[], scene: Scene, s: number, day: number): void {
  const { open } = scene;
  if (!open) return;
  const sp = cast[s]!;
  const facts = journal.species[s]!;
  const chance = open.firsts.get(s);
  const inked = scene.inked(s, day);
  say($('c-name'), sp.name);
  say($('c-latin'), facts.latin);
  say($('c-size'), size(sp));
  say($('c-expect'), `${oneIn(open.data.share(s, day))} insect photos here`);
  say($('c-seen'), sightings(open.data.seen[s]!, scene.photosLately(s, day), day, journal.meta.year, chance !== undefined));
  say(
    $('c-log'),
    chance === undefined
      ? 'Spot one, log it on iNaturalist, and it gets inked in.'
      : `The chance someone logs the first one here within two years is ${odds(chance)}. It could be you.`,
  );
  $('card').classList.toggle('pencil', !inked);
  $('c-log').hidden = inked;
  $<HTMLAnchorElement>('c-taxon').href = `https://www.inaturalist.org/taxa/${facts.taxon}`;
}
