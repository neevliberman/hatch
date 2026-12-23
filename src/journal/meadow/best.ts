// The day an insect is at its best in one meadow: grown, here, and photographed most.
import type { Species } from '../art/species.ts';
import type { Journal, Meadow } from '../data/journal.ts';
import { bestDay } from '../rules/meadow.ts';
import { COLD } from '../rules/season.ts';
import { stageOn } from './life.ts';

/** 0: it is not expected there at all. */
export function bestHere(journal: Journal, cast: readonly Species[], place: Pick<Meadow, 'share'>, s: number): number {
  const { days, weeks } = journal.meta;
  const share = (d: number) => (d < COLD ? place.share(s, d) : 0);
  const grown = (d: number) => (stageOn(cast[s]!.name, d)?.moment.stage ?? 'adult') === 'adult'; // in between it may be an egg again
  return bestDay((d) => (grown(d) ? share(d) : 0), days, weeks) || bestDay(share, days, weeks);
}
