// The first seconds, about the visitor's own place. On a first visit the map is drawn by pen while the year runs up to that place's
// firefly evening and the view leans in, falls into the meadow, stays a while, and runs on to today. Later visits go straight down and
// run from the day of the last one to today.
import { ease, lerp } from './maths.ts';
import { dateOf, FIRST_DAY } from './season.ts';
import type { Point } from './space.ts';

export interface Plan {
  /** someone who has seen the opening before */
  back: boolean;
  at: Point;
  /** nobody said so: the place comes from the clock's time zone */
  guessed: boolean;
  /** the evening to stop at, and whether fireflies are out on it */
  best: number;
  fire: boolean;
  /** the day a later visit starts at */
  from: number;
}
const DRAW = 2.2;
const SWEEP = [1.1, 4.7] as const;
/** Seconds in the meadow before the year runs on, once the view is down. */
export const stay = (plan: Plan) => (plan.back ? 0.9 : 4.2);

/** On the map, `t` seconds in. `closer`: how far the view has leaned towards the place, 0-1. */
export function leanIn(t: number, plan: Plan) {
  const { back } = plan;
  const sweep = back ? 0 : ease(...SWEEP, t);
  return {
    /** how far the pen has got, 0-1 */
    drawn: ease(0, back ? 1.2 : DRAW, t),
    day: back ? plan.from : lerp(FIRST_DAY, plan.best, sweep),
    closer: sweep,
    dusk: !back && t > SWEEP[1] - 1.1,
    hint: !back && t > 0.6 && t < SWEEP[1] - 0.4,
    /** too late to change the evening: the year is on its way there */
    going: !back && t >= SWEEP[0],
    done: t > (back ? 1.4 : SWEEP[1]),
  };
}

/** In the meadow, `t` seconds after the year started running from `from` to `today`. */
export function runOn(t: number, from: number, today: number) {
  const long = Math.min(3, 0.8 + Math.abs(today - from) / 40);
  return { day: lerp(from, today, ease(0, long, t)), done: t >= long };
}

/** Where to start when nobody has said where they are: the clock's time zone, which the browser gives without asking. */
export function townOf(zone: string): string {
  if (/Detroit/.test(zone)) return 'Detroit, MI';
  if (/Indiana/.test(zone)) return 'Indianapolis, IN';
  if (/New_York/.test(zone)) return 'Columbus, OH';
  return /Chicago/.test(zone) ? 'Chicago, IL' : 'Madison, WI';
}

/** What is new in a meadow since a visit on day `from`, or '' for nothing. `seen`: the days of each insect's photos near here.
 *  `spring`: "Butterflies in 11 weeks." */
export function news(o: { names: readonly string[]; seen: readonly ArrayLike<number>[]; from: number; today: number; cold: number; year: number; spring: string }): string {
  const { from, today } = o;
  const since = `Since ${dateOf(o.year, from)}`;
  const recent = (d: number) => d > from && d <= today;
  const days = o.seen.map((s) => Array.from(s));
  const firsts = days
    .map((d, s) => ({ s, day: Math.min(...d) }))
    .filter((f) => recent(f.day))
    .sort((a, b) => b.day - a.day)
    .map((f) => o.names[f.s]!);
  if (firsts.length) {
    const [a, b] = firsts;
    const who = firsts.length === 1 ? a : firsts.length === 2 ? `${a} and ${b}` : `${a}, ${b} and ${firsts.length - 2} more`;
    return `${since}, first photos of the year near here: ${who}.`;
  }
  if (today >= o.cold) return from < o.cold ? `${since}, everything here has gone to sleep. ${o.spring}` : `${Math.round(today - from)} days closer to spring. ${o.spring}`;
  const n = days.flat().filter(recent).length;
  return n ? `${since}: ${n} new photo${n > 1 ? 's' : ''} near here.` : '';
}
