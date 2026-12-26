// What the open insect does at an hour, in the weather it has: sleep, warm itself, fly. Only its body in 3D can (creature/).
import type { Air } from '../data/weather.ts';
import type { Species } from '../art/species.ts';
import { DROWSY } from './hour.ts';
import { clamp, ease } from './maths.ts';

export interface Doing {
  asleep: boolean;
  /** it turns to the sun, which stands this high, degrees */
  bask: number | null;
  /** it shivers before it gets going */
  shivers: boolean;
  /** up and flashing, not sitting */
  flashes: boolean;
  /** °C; none: not known */
  temp?: number;
}
const celsius = (f: number) => ((f - 32) * 5) / 9;
/** Butterflies bask while they are too cool to fly well, below some 77 °F, once the sun is a little up. Estimates. */
const WARM = 25;
const COOL = 16; // °C, under which those that fly by day shiver first; what flies by night has no sun to warm it, and always does

export function doing(sp: Species, awake: number, sun: number, morning: boolean, air: Air | null): Doing {
  const asleep = awake <= DROWSY;
  const temp = air ? celsius(air.warm) : undefined;
  const cool = temp === undefined ? morning && sun < 35 : temp < WARM; // without a report the morning is cool
  const clear = !air || (air.cloud < 0.7 && air.rain < 0.1);
  return {
    asleep,
    bask: !asleep && !sp.n && sun > 4 && cool && clear ? sun : null,
    shivers: Boolean(sp.n) || (temp === undefined ? morning && sun < 12 : temp < COOL),
    flashes: !asleep && 'glow' in sp && sun < 1,
    ...(temp === undefined ? {} : { temp }),
  };
}

/** How far a plant leans at a moment, radians: slow bends with a quicker shiver in them. `wind`: miles an hour. */
export function lean(time: number, wind: number): number {
  const most = 0.012 + 0.085 * ease(3, 28, wind);
  return most * clamp(0.62 * Math.sin(time * 1.1) + 0.3 * Math.sin(time * 2.3 + 1) + 0.22 * Math.sin(time * 0.37 + 2), -1, 1);
}
