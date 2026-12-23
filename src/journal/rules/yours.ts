// What the card says about an insect the visitor saw, and the way from there to ink for everyone.
import type { Sighting } from '../kept.ts';
import { dateOf, dayOf } from './season.ts';

/** For an insect the visitor saw: that, and how it can turn to ink for everyone. `first`: nobody had recorded it here. */
export function yourWords({ on, sent }: Pick<Sighting, 'on' | 'sent'>, first: boolean): { seen: string; expect: string; button: string } {
  const [year, month, date] = on.split('-').map(Number);
  return {
    seen: `You saw it${on ? ` ${dateOf(year!, dayOf(year!, month!, date!))}` : ' here'}.${first ? ' It would be a first here.' : ''}`,
    expect: sent ? 'Once others agree on the name, it turns to ink for everyone. Hatch looks every Monday.' : 'Post your photo and it can turn to ink for everyone.',
    button: sent ? 'Open the form again' : 'Post it on iNaturalist',
  };
}
/** iNaturalist's form with the insect and the day filled in. No place: we only know the meadow's middle, and the photo knows better. */
export const formFor = (taxon: number, on: string) => `https://www.inaturalist.org/observations/new?${new URLSearchParams({ taxon_id: String(taxon), ...(on ? { observed_on_string: on } : {}) })}`;
