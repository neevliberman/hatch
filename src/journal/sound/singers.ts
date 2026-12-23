// Who sings in this meadow now. It answers with who is around; the calendar, the hour and the cold are hear.ts's.
import type { Species } from '../art/species.ts';
import type { Scene } from './hear.ts';
import type { Singer } from './voices.ts';

/** A species expected at under 1 in 10,000 photos, even on its best day, does not live here. */
const LIVES_HERE = 1e-4;
/** This many kinds of one singer on screen are a full crowd. */
const CROWD = 3;

export interface Around {
  cast: readonly Species[];
  /** the insects in the meadow today, lines of the cast */
  here: readonly number[];
  /** each species' expected share on its best day here */
  peak: ArrayLike<number>;
  /** 60 to 424: past 365 is next year */
  day: number;
  /** 0 day, 1 night */
  night: number;
}

export function singersHere({ cast, here, peak, day, night }: Around): Scene {
  const crowd = (is: (sp: Species) => boolean) => Math.min(1, here.filter((s) => is(cast[s]!)).length / CROWD);
  const lives = (is: (sp: Species) => boolean) => cast.some((sp, s) => is(sp) && peak[s]! > LIVES_HERE);
  const isKatydid = (sp: Species) => sp.k === 'hopper' && sp.leaf === 1;
  const amounts: [Singer, number][] = [
    // heard far more than seen, so living here is enough
    ['katydid', lives(isKatydid) ? 0.7 : 0],
    ['cicada', lives((sp) => sp.k === 'cicada') ? 0.5 : 0],
    // not among the drawn insects, but every meadow has them
    ['treecricket', 0.6],
    ['fieldcricket', 0.6],
    ['grasshopper', crowd((sp) => sp.k === 'hopper' && !isKatydid(sp))],
    ['bumblebee', crowd((sp) => /Bumble|Carpenter Bee/.test(sp.name))],
    ['honeybee', here.some((s) => /Honey/.test(cast[s]!.name)) ? 0.5 : 0],
  ];
  return {
    day: ((Math.round(day) - 1) % 365) + 1,
    night,
    // each from its own side, spread by the golden ratio
    singers: amounts.map(([kind, amount], k) => ({ kind, amount, pan: (((k + 1) * 0.618) % 1) * 1.4 - 0.7 })),
  };
}
