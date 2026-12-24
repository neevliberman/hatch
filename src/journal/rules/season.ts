// Days. `day` is the day of the year the data is from, 1 = 1 January, and may be a fraction while the season plays. A season runs from
// March to the end of the winter after it, so days 366 to 424 are the next January and February.
import { clamp, lerp } from './maths.ts';

export const FIRST_DAY = 60; // 1 March
export const LAST_DAY = 424; // 28 February
/** From here on everything is asleep: 4 December. */
export const COLD = 338;
export const clampDay = (day: number) => clamp(day, FIRST_DAY, LAST_DAY);

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const MS = 864e5;

/** "Jun 20" */
export function dateOf(year: number, day: number): string {
  const t = new Date(Date.UTC(year, 0, Math.round(day)));
  return `${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}`;
}
/** The day of the year of a calendar date; month 1-12. */
export const dayOf = (year: number, month: number, date: number) => (Date.UTC(year, month - 1, date) - Date.UTC(year, 0, 0)) / MS;

/** "2026-06-20", the form dates take in a link. */
export function isoOf(year: number, day: number): string {
  return new Date(Date.UTC(year, 0, Math.round(day))).toISOString().slice(0, 10);
}
/** The day a date in January or February has in the season it ends. */
export const inSeason = (year: number, month: number, date: number) => dayOf(year, month, date) + (month < 3 ? 365 : 0);
/** The day a link's date names, in whichever year it was written; null when it is not a real date. */
export function dayFromIso(iso: string): number | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso);
  if (!m) return null;
  const [y, month, date] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, month - 1, date));
  if (t.getUTCMonth() !== month - 1 || t.getUTCDate() !== date) return null;
  return clampDay(inSeason(y, month, date));
}
/** Today by the visitor's own calendar. */
export const todayIs = (now = new Date()) => clampDay(inSeason(now.getFullYear(), now.getMonth() + 1, now.getDate()));

/** `day` counted on from 1 January of `year`, however far: the day it has in its own season, and its date, with the year when that is
 *  another one. A season has no 29 February; `on` is `day`, or the day before for that one. */
export function anyDay(year: number, day: number): { on: number; inSeason: number; date: string } {
  const t = new Date(Date.UTC(year, 0, day));
  const y = t.getUTCFullYear();
  const leap = t.getUTCMonth() === 1 && t.getUTCDate() === 29 ? 1 : 0;
  return {
    on: day - leap,
    inSeason: inSeason(y, t.getUTCMonth() + 1, t.getUTCDate() - leap),
    date: dateOf(year, day) + (y === year ? '' : `, ${y}`),
  };
}
/** The site goes on showing last year from March until mid-April, when this year has photos enough. Until then the days up to today
 *  are this year's, and the rest last year's. Returns how long after 1 January of `year` a day on the page really is. */
export function calendar(year: number, now = new Date()): (day: number) => number {
  const today = todayIs(now);
  const over = now >= new Date(year + 1, 2, 1);
  const long = dayOf(year, 12, 31);
  return (day) => (over && day <= today + 1 ? day + long : day);
}

/** A value known only every few days (`days`, evenly spaced), read on any day in between. */
export function between(days: readonly number[], day: number): { index: number; t: number } {
  const step = days[1]! - days[0]!;
  const f = clamp((day - days[0]!) / step, 0, days.length - 1.001);
  const index = Math.floor(f);
  return { index, t: f - index };
}

/** How busy the insects are, 0-1: this week's photos against the busiest week's, lifted so spring and autumn are not empty. */
export function busyness(weeks: readonly number[], day: number): number {
  const week = weeks[clamp(Math.round(day / 7), 0, weeks.length - 1)]!;
  return clamp((week / Math.max(...weeks, 1)) ** 0.45 + 0.12);
}

/** The land's own colour through the season, straw to green to rust. */
const PIGMENT: readonly (readonly [day: number, r: number, g: number, b: number])[] = [
  [60, 0xc9, 0xc0, 0x8a],
  [105, 0xb6, 0xcf, 0x7c],
  [150, 0x8f, 0xc4, 0x6c],
  [205, 0x5f, 0xa5, 0x64],
  [245, 0x9a, 0xa9, 0x4e],
  [285, 0xd5, 0x9a, 0x45],
  [332, 0xb9, 0x8a, 0x62],
  [352, 0xc4, 0xb2, 0x8e],
  [424, 0xc4, 0xb2, 0x8e],
];
/** [r, g, b], 0-1. */
export function pigment(day: number): [number, number, number] {
  let k = 0;
  while (k < PIGMENT.length - 2 && day > PIGMENT[k + 1]![0]) k++;
  const a = PIGMENT[k]!;
  const b = PIGMENT[k + 1]!;
  const t = clamp((day - a[0]) / (b[0] - a[0]));
  return [lerp(a[1], b[1], t) / 255, lerp(a[2], b[2], t) / 255, lerp(a[3], b[3], t) / 255];
}
