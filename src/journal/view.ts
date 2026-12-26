// What every layer needs to draw one frame.
import type { Mat4 } from './gl/gl.ts';
import type { Point } from './rules/space.ts';

export interface View {
  camera: Mat4;
  /** canvas pixels to a CSS pixel */
  ratio: number;
  /** CSS pixels */
  w: number;
  h: number;
  /** where the caption under the drawing starts, CSS pixels from the top */
  foot: number;
  /** the camera's distance (rules/zoom.ts), and what follows from it */
  R: number;
  tilt: number;
  dive: number;
  rise: number;
  /** the ground in the middle of the screen */
  focus: Point;
  /** seconds, for things that sway */
  time: number;
  day: number;
  /** 0 day, 1 night */
  night: number;
  /** with an hour chosen: how much of the low sun's gold there is, and of the morning's mist, 0-1 */
  gold: number;
  mist: number;
  /** that hour's weather, 0-1: how hard it rains, and how much of the sky is cloud */
  rain: number;
  cloud: number;
  /** where that sun is: -1 left, in the morning; 1 right */
  side: number;
  /** 0 every insect, 1 one insect: how far the map has turned into its map */
  following: number;
  /** where the ground fades into the sky */
  horizon: number;
  /** the meadow's spot, or the last one */
  spot: Point;
  /** the land's colour today, 0-1 */
  pigment: readonly [number, number, number];
  /** 0 bare ground, 1 snow everywhere */
  snow: number;
  /** how low the sun stands, 0-1 */
  low: number;
  /** which sky this spot has (rules/outdoors.ts) */
  seed: number;
  /** the opening: how far the pen has got, 0-1; 1 when the map is finished */
  drawn: number;
}
