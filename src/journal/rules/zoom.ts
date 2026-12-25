// One picture from seven states down to one insect. The camera's distance R is the only zoom number: the tilt, the plants
// standing up, the sky and the insects all follow from it, so any pinch can stop halfway and turn back.
//
//   R = 30 ........ 3.4 ....... 0.335 ...... 0.06
//   the map     tilts over    a meadow     a portrait
import { clampToMap, HOME, type Point } from './space.ts';
import { clamp, easeLog, lerp } from './maths.ts';

/** The meadow is drawn this many map units to the metre or so. */
export const S = 0.1;
export const EYE = 1.2; // eye height in the meadow, metres
export const FOV = 50; // degrees, top to bottom
export const R_MEADOW = 3.35 * S;
export const R_TILT = 3.4; // closer than this, the map starts to tip over into a meadow
export const R_MIN_MAP = 4.4; // as close as the map itself goes
const HALF = Math.tan((FOV * Math.PI) / 360);

export interface Screen {
  w: number;
  h: number;
  /** the phone's own margin at the foot, pixels */
  gap?: number;
}
/** A phone on its side. */
export const isShort = (s: Screen) => s.h < 560 && s.w > s.h;
/** The caption fits on one row over the season line (the same as in journal.css). */
export const oneRow = (s: Screen) => s.w >= 700 || (s.w >= 560 && s.w > s.h);
/** How much of the screen's foot the caption takes, near enough, in pixels. The drawing is laid out for this, and does not shift when a
 *  line more is written. */
export const captionRoom = (s: Screen) => (oneRow(s) ? (s.h < 560 ? 116 : 136) : 190) + (s.gap ?? 0);

/** The distance at which the seven states just fill what the caption leaves of the screen. */
export const fitDistance = (s: Screen) => Math.max(6.35 / ((HALF * s.w) / s.h), 6.9 / HALF / (1 - (captionRoom(s) + 14) / s.h));
/** On a tall phone the map goes up until Minnesota's tip is just under the icons' middle. */
const lift = (s: Screen) => clamp(NORTH - HOME.z + (s.h / 2 - 46 - captionRoom(s) / 2 + 8) * unitsPerPixel(s, fitDistance(s)), 0.6, 2.2);
const NORTH = -6.45;
/** The map's middle, at rest: above the middle of the screen, since the caption covers its foot. A tall phone has room under the map for
 *  the insects of the season. */
export const homeOn = (s: Screen): Point => ({
  x: HOME.x,
  z: HOME.z + (captionRoom(s) / 2 - 8) * unitsPerPixel(s, fitDistance(s)) + (s.h > s.w && s.h >= SMALL ? lift(s) : 0),
});
/** A phone lower than this, pixels, has room for two insects under the map. */
export const SMALL = 770;
/** How near a portrait goes: the insect (`size` metres across, as drawn) fills most of the narrower side. `back`: it stands this much
 *  further off, to leave room for its company. */
export function portraitDistance(s: Screen, size: number, back = 0): number {
  const free = (s.h - captionRoom(s) - 120) / s.h; // the card is taller than the caption alone
  return clamp(((size * S) / (HALF * Math.min((s.w / s.h) * 0.84, 0.44, Math.max(0.2, free)))) * (1 + back), 0.05, R_MEADOW * 0.72);
}
/** Map units covered by one pixel at the centre of the screen. */
export const unitsPerPixel = (s: Screen, R: number) => (2 * R * HALF) / s.h;

/** Everything that depends on the distance alone. */
export function phase(R: number) {
  return {
    /** 0 looking straight down at the map, 1 standing in the meadow */
    tilt: 1 - easeLog(0.5, R_TILT, R),
    /** the map's own marks fade and the meadow's ground takes over */
    dive: 1 - easeLog(R_MEADOW * 1.2, 1.6, R),
    /** plants and insects rise from the page */
    rise: 1 - easeLog(0.42, 1.3, R),
    /** how firmly the view is held to the chosen spot */
    hold: 1 - easeLog(R_TILT, 12, Math.min(R, 12)),
  };
}

export interface Portrait {
  x: number;
  y: number;
  z: number;
  distance: number;
  /** 0 it is alone, 1 it stands higher, over its company */
  high: number;
}
/** How much further off an insect with company stands: a long one, such as a Luna Moth with its tails, more. `shape`: height over width. */
export const roomForMates = (shape: number) => 0.42 + clamp(shape - 0.75, 0, 0.4);
export interface Pose {
  x: number;
  y: number;
  z: number;
  /** angle below the horizon, radians: a right angle over the map */
  pitch: number;
}
/** Where the camera stands. `portrait`: the insect being looked at, in metres from the spot. `around`: where the visitor has looked to
 *  in the winter scene, and how far the camera goes along with it, 0-1. */
export function pose(R: number, focus: Point, spot: Point | null, portrait: Portrait | null, s: Screen, around: { x: number; y: number; pull: number } | null = null): Pose {
  const { tilt } = phase(R);
  const pitch = lerp(Math.PI / 2, 0.035, tilt);
  let { x, z } = focus;
  let y = EYE * S * tilt;
  if (around) {
    const k = around.pull * tilt * phase(R).rise;
    x += around.x * S * k;
    y = lerp(y, around.y * S, k);
  }
  if (portrait && spot) {
    const k = 1 - easeLog(portrait.distance, R_MEADOW, R);
    const m = R / S;
    const lift = m * ((s.h > s.w ? (s.h < 640 ? 0.2 : 0.17) : 0.15) + (s.h > s.w ? 0.06 : 0.08) * portrait.high); // leaves room for the card below it
    x = lerp(x, spot.x + portrait.x * S, k);
    y = lerp(y, (portrait.y - lift) * S, k);
    z = lerp(z, spot.z + portrait.z * S, k);
  }
  return { x, y: y + R * Math.sin(pitch), z: z + R * Math.cos(pitch), pitch };
}

/** Zooming the map keeps the ground under the fingers in place, and drifts back to the middle on the way out. */
export function zoomFocus(focus: Point, from: number, to: number, under: Point, fit: number, home: Point): Point {
  const k = 1 - to / from;
  if (k > 0) return clampToMap(focus.x + (under.x - focus.x) * k, focus.z + (under.z - focus.z) * k);
  const back = easeLog(fit * 0.55, fit, to) * 0.15;
  return { x: lerp(focus.x, home.x, back), z: lerp(focus.z, home.z, back) };
}

export type Level = 'map' | 'meadow' | 'portrait';
/** Where a finished pinch comes to rest: on in the direction it was going. `ratio` is the distance now over the distance when the
 *  fingers landed: above 1 they moved together (out, up a level). */
export function restAt(level: Level, R: number, ratio: number, began: Level): Level | 'stay' {
  // the map was as close as it goes, and they still went in: down, also by one notch of a wheel at a time
  if (level === 'map' && ratio < 0.92 && R / ratio < R_MIN_MAP * 1.05) return 'meadow';
  if (R > R_TILT) return 'stay';
  if (ratio > 1.08) return began === 'portrait' && R < R_MEADOW * 1.6 ? 'meadow' : 'map';
  if (ratio < 0.92 || R < 1) return level === 'map' ? 'stay' : level;
  return level !== 'map' && R < 2 ? 'meadow' : 'map';
}
