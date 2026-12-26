// The hour in the meadow: where the sun stands, how light it is, and who is awake. `hour` runs from 4 to 28, four in the morning to four
// the next, by the clock on the wall there. Sunrise and sunset are the true ones of the place and the day, good to a few minutes.
import { clamp, ease } from './maths.ts';
import { latOf, lngOf, type Point } from './space.ts';

export const [DAWN, NEXT_DAWN] = [4, 28];
/** Without an hour the day is an early afternoon, and the night just before midnight. */
export const [NOONISH, MIDNIGHTISH] = [13, 23];

const RAD = Math.PI / 180;
/** Michigan, Indiana and Ohio keep Eastern time, but for the corners of Indiana by Chicago and Evansville and Michigan's edge along Wisconsin. */
function isEastern(lat: number, lng: number): boolean {
  if (lat > 45.3) return lng > -87.1 || (lat > 46.3 && lng > -89.3);
  if (lat > 41.77) return lng > -87.1; // across Lake Michigan
  return lng > (lat > 40.74 || lat < 38.5 ? -86.5 : -87.53);
}
/** Summer time runs from the second Sunday of March to the first of November; day 60 is March 1. */
export function summerTime(year: number): [from: number, to: number] {
  const sunday = (month: number, date: number) => date + ((7 - new Date(Date.UTC(year, month, date)).getUTCDay()) % 7);
  return [59 + sunday(2, 8), 304 + sunday(10, 1)];
}
let summer = summerTime(2026);
/** The year on the page. */
export const keepYear = (year: number): void => void (summer = summerTime(year));
/** The clock's hours ahead of Greenwich. */
export const zone = (day: number, { x, z }: Point): number => (isEastern(latOf(z), lngOf(x)) ? -5 : -6) + (day >= summer[0] && day < summer[1] ? 1 : 0);
/** Hours between the sun and the clock. */
function shift(day: number, spot: Point): number {
  const b = (2 * Math.PI * (day - 81)) / 364;
  const late = (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) / 60; // the sundial's own error
  return zone(day, spot) - lngOf(spot.x) / 15 - late;
}
const tilt = (day: number) => -23.44 * RAD * Math.cos((2 * Math.PI * (day + 10)) / 365);
/** Half the length of the day, hours. */
const half = (day: number, spot: Point) => Math.acos(clamp(-Math.tan(latOf(spot.z) * RAD) * Math.tan(tilt(day)), -1, 1)) / RAD / 15;

export function sunTimes(day: number, spot: Point): { rise: number; set: number } {
  const noon = 12 + shift(day, spot);
  const h = half(day, spot) + 0.07; // the air lifts the sun a little over the edge
  return { rise: noon - h, set: noon + h };
}
/** How high the sun stands, degrees; below 0 it is down. */
export function sunHeight(hour: number, day: number, spot: Point): number {
  const [lat, d] = [latOf(spot.z) * RAD, tilt(day)];
  return Math.asin(Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos((hour - 12 - shift(day, spot)) * 15 * RAD)) / RAD;
}
/** 0 day, 1 night, and in between while the light goes. */
export const darkness = (height: number) => 1 - ease(-11, 4, height);
/** Before noon rather than after it. */
export const isMorning = (hour: number, day: number, spot: Point) => ((hour - 12 - shift(day, spot) + 36) % 24) - 12 < 0;

/** The hour on a day whose sun rises at six and sets at eighteen, the one the photos were counted by (pipeline/journal/hours.py). */
export function evenHour(hour: number, day: number, spot: Point): number {
  const from = ((hour - 12 - shift(day, spot) + 36) % 24) - 12;
  const h = half(day, spot);
  const even = Math.abs(from) <= h ? (from / h) * 6 : Math.sign(from) * (6 + ((Math.abs(from) - h) / (12 - h)) * 6);
  return (even + 36) % 24;
}
/** How awake a species is at an even hour, 0-1 of its best. `line`: 24 digits, one an hour. */
export function awake(line: string, even: number): number {
  const at = (even + 23.5) % 24;
  const k = Math.floor(at);
  const t = at - k;
  return (Number(line[k % 24]) * (1 - t) + Number(line[(k + 1) % 24]) * t) / 9;
}
/** Fireflies flash from about sunset for an hour or so, whatever hour people find them sitting: 0-1. */
export const flashing = (height: number, morning: boolean): number => (morning ? 0 : (1 - ease(-1, 1, height)) * ease(-16, -11, height));
/** Under this it is asleep. */
export const DROWSY = 0.34;

/** "7:20 pm", to ten minutes. */
export function clockAt(hour: number): string {
  const m = Math.round((hour * 60) / 10) * 10;
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
