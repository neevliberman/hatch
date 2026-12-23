// When each voice of the meadow is heard, in northern Illinois and Wisconsin: by day of the year, hour and temperature.
// Plain arithmetic, no sound.

import type { Bed, Singer, Voice } from './voices.ts';

export interface Scene {
  /** Day of the year, 1 to 366. */
  day?: number;
  /** 0 by day, 1 in full dark. */
  night?: number;
  /** Left out, it is what is usual for the day and hour. */
  tempF?: number | null;
  /** Who is about. `kind` is a singer's name, or an insect's own name that says which it is ("Snowy Tree Cricket").
   *  `amount` runs from 0 to 1, `pan` from -1 (left) to 1. */
  singers?: readonly { kind: string; amount: number; pan?: number }[];
}

/** How much of a voice there is (0 to 1), and to which side it leans. */
export interface Level {
  a: number;
  pan: number;
}

export type Heard = Record<Voice, Level> & {
  /** The temperature it was worked out at, in deg F. */
  T: number;
};

export const clamp = (x: number, low = 0, high = 1): number => (x < low ? low : x > high ? high : x);

/** 0 up to a, 1 from b, and a soft slope between. */
export function smooth(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** A season by its days: starts, in full voice, thinning, gone. */
const season = (day: number, starts: number, full: number, thins: number, gone: number): number =>
  smooth(starts, full, day) * (1 - smooth(thins, gone, day));

/** 1 in the dead of winter, 0 from late March to mid November. */
const winter = (day: number): number => Math.max(smooth(322, 350, day), 1 - smooth(52, 86, day));

/** How strongly each sings: day of the year, night (0 to 1), temperature in deg F. */
const SINGS: Record<Singer, (day: number, night: number, tempF: number) => number> = {
  // Jul 15, Aug 5, Sep 20, Oct 20: "last of July until the first or second frost in October"; SINA: July (Ill.) to
  // October.
  katydid: (d, n, t) => season(d, 196, 217, 263, 293) * smooth(0.35, 0.85, n) * smooth(50, 60, t),
  // Jul 10, Aug 1, Sep 25, Nov 1: SINA, July to October.
  treecricket: (d, n, t) => season(d, 191, 213, 268, 305) * smooth(0.3, 0.8, n) * smooth(46, 55, t),
  // Jul 24, Aug 18, Oct 1, Nov 8: SINA, first adults late July to early August; "until the frost". By day too, more
  // softly.
  fieldcricket: (d, n, t) => season(d, 205, 230, 274, 312) * (0.45 + 0.55 * n) * smooth(44, 54, t),
  // Jun 22, Jul 18, Sep 5, Oct 8: shortly after the solstice into fall; afternoon and dusk, silent in full dark.
  cicada: (d, n, t) =>
    season(d, 173, 199, 248, 281) * (0.6 + 0.4 * smooth(0.1, 0.4, n)) * (1 - smooth(0.5, 0.85, n)) * smooth(62, 72, t),
  // Apr 15, May 25, Sep 10, Oct 20: greenstriped from April, Carolina and others through late summer; sun and warmth.
  grasshopper: (d, n, t) => season(d, 105, 145, 253, 293) * (1 - smooth(0.1, 0.4, n)) * smooth(58, 70, t),
  // Apr 20, Jun 10, Sep 15, Oct 31: queens late April, workers May to October.
  bumblebee: (d, n, t) => season(d, 110, 161, 258, 304) * (1 - smooth(0.15, 0.5, n)) * smooth(45, 55, t),
  // Mar 10, Apr 25, Oct 1, Nov 12: any day above about 54 F.
  honeybee: (d, n, t) => season(d, 69, 115, 274, 316) * (1 - smooth(0.1, 0.4, n)) * smooth(51, 60, t),
};

const LIES: Record<Bed, (day: number, night: number) => number> = {
  grass: (d, n) => (0.22 + 0.78 * season(d, 95, 150, 285, 340)) * (1 - 0.45 * n) * (1 - 0.75 * winter(d)),
  rustle: (d, n) => (0.07 + 0.93 * season(d, 238, 288, 318, 350)) * (1 - 0.4 * n) * (1 - winter(d)),
  low: (d, n) => winter(d) * (1 - 0.2 * n),
};

export const SINGERS = Object.keys(SINGS) as Singer[];
export const BEDS = Object.keys(LIES) as Bed[];

/** A plain seasonal guess for when no temperature is given. */
const usual = (day: number, night: number): number =>
  50 - 25 * Math.cos((day - 20) / 365 * 2 * Math.PI) + 9 - 18 * night;

// The first that fits decides, so a tree cricket is not taken for a field cricket.
const NAMES: readonly [RegExp, Singer][] = [
  [/tree|snowy|oecanthus/, 'treecricket'],
  [/cricket|gryllus/, 'fieldcricket'],
  [/katydid|pterophylla/, 'katydid'],
  [/cicada|grinder/, 'cicada'],
  [/hopper|locust/, 'grasshopper'],
  [/bumble|bombus/, 'bumblebee'],
  [/honey|apis|^bee$/, 'honeybee'],
];

/** The voice of an insect, by name. Undefined for one that makes no sound we know. */
function singerOf(kind: string): Singer | undefined {
  const name = kind.toLowerCase();
  return SINGERS.find((singer) => singer === kind) ?? NAMES.find(([pattern]) => pattern.test(name))?.[1];
}

/** What a scene comes to: a level and a lean for every voice, once the calendar, the hour and the cold have had their
 *  say. */
export function hear({ day = 200, night = 0, tempF, singers = [] }: Scene = {}): Heard {
  const n = clamp(night || 0);
  const d = clamp(day || 1, 1, 366);
  const T = tempF != null && Number.isFinite(tempF) ? tempF : usual(d, n);

  // Two crowds of the same kind add up like chances: never past 1. Their sides are averaged by amount.
  const crowds = new Map<Singer, { a: number; pan: number; weight: number }>();
  for (const { kind, amount, pan } of singers) {
    const singer = singerOf(kind);
    const a = clamp(amount || 0);
    if (!singer || !a) continue;
    const crowd = crowds.get(singer) ?? { a: 0, pan: 0, weight: 0 };
    crowd.a = 1 - (1 - crowd.a) * (1 - a);
    crowd.pan += clamp(pan || 0, -1) * a;
    crowd.weight += a;
    crowds.set(singer, crowd);
  }

  const bed = (kind: Bed): Level => ({ a: LIES[kind](d, n), pan: 0 });
  const singer = (kind: Singer): Level => {
    const crowd = crowds.get(kind);
    if (!crowd) return { a: 0, pan: 0 };
    const a = crowd.a * SINGS[kind](d, n, T);
    return { a: a < 0.004 ? 0 : a, pan: crowd.pan / crowd.weight };
  };
  return {
    T,
    grass: bed('grass'),
    rustle: bed('rustle'),
    low: bed('low'),
    katydid: singer('katydid'),
    treecricket: singer('treecricket'),
    fieldcricket: singer('fieldcricket'),
    cicada: singer('cicada'),
    grasshopper: singer('grasshopper'),
    bumblebee: singer('bumblebee'),
    honeybee: singer('honeybee'),
  };
}
