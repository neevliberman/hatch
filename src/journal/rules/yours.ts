// What the card says about an insect the visitor saw, and how others get to see it.
import type { Sighting } from '../kept.ts';
import { dateOf, dayOf, inSeason } from './season.ts';

/** For an insect the visitor saw: that, and how it gets on the map for everyone. `first`: nobody had recorded it here. */
export function yourWords({ on, sent }: Pick<Sighting, 'on' | 'sent'>, first: boolean): { seen: string; expect: string; button: string } {
  const [year, month, date] = on.split('-').map(Number);
  return {
    seen: `You saw it${on ? ` ${dateOf(year!, dayOf(year!, month!, date!))}` : ' here'}.${first ? ' That would be a first here.' : ''}`,
    expect: sent ? 'It joins the map once others confirm it. Hatch checks on Mondays.' : 'Post a photo to add it to the map.',
    button: sent ? 'Open the form again' : 'Post on iNaturalist',
  };
}
/** On the day it was seen the card says so. On other days that would hide what the insect is doing then: its life story, its winter bed. */
export function tellsYours(on: string, year: number, day: number, story: boolean): boolean {
  const [, month, date] = on.split('-').map(Number);
  return !story || (on !== '' && Math.abs(inSeason(year, month!, date!) - day) < 1);
}

/** iNaturalist's form with the insect and the day filled in. No place: we only know the meadow's middle, and the photo knows better. */
export const formFor = (taxon: number, on: string) => `https://www.inaturalist.org/observations/new?${new URLSearchParams({ taxon_id: String(taxon), ...(on ? { observed_on_string: on } : {}) })}`;
