// Where the insects of a meadow are: a few in the air, the rest settled on the plants that grow that day. Worked out in pixels, so that
// every wing and every name has room on any screen.
import CROWNS from '../art/crowns.json' with { type: 'json' };
import { GROWS, PLANT_BOX, type PlantKind, TALL } from '../art/flora.ts';
import type { Species } from '../art/species.ts';
import { GRASSES, homeOf, isAloft } from './home.ts';
import { clamp } from './maths.ts';
import { captionRoom, EYE, FOV, type Screen } from './zoom.ts';

/** [x, y] in metres: x from the middle, y from the ground. */
export type Slot = readonly [x: number, y: number];
export interface Seat {
  /** the insect's middle, pixels from the top left */
  x: number;
  y: number;
  /** in the air, on a tall plant behind, or on a low one in front */
  on: 'air' | 'tall' | 'low';
  /** kept for those that fly */
  flying: boolean;
  /** how far one that has settled leans, radians */
  lean: number;
  /** how wide its name can be, pixels */
  label: number;
}
export interface Stage {
  seats: readonly Seat[];
  room: { fliers: number; crawlers: number };
  /** pixels to a metre */
  px: number;
  /** where the caption starts, metres: the plants stand on it */
  floor: number;
  /** how large insects are drawn against a phone's */
  size: number;
  /** the height a name takes with its insect, metres */
  name: number;
  slot(seat: Seat): Slot;
}

const PHONE = 528; // the drawing's height on a common phone, pixels: the seats are laid out for that
const PX = 238; // and its pixels to a metre

/** `icons`: where the icons over the drawing end, pixels. */
export function makeStage(s: Screen, icons: number): Stage {
  const { w, h } = s;
  const px = h / 2 / (3.35 * Math.tan((FOV * Math.PI) / 360));
  const foot = h - captionRoom(s) - 14;
  const k = clamp(foot / PHONE, 0.62, 1.3);
  const seats: Seat[] = [];
  const put = (x: number, y: number, on: Seat['on'], flying: boolean, lean: number, label: number) => seats.push({ x, y, on, flying, lean, label: Math.round(label) });
  if (foot < 330) {
    // a phone on its side: plants and fliers by turns, all clear of the icons
    const n = clamp(Math.floor((w - 130) / 116), 3, 8);
    const apart = (w - 130) / n;
    for (let c = 0; c < n; c++) {
      const x = 65 + (c + 0.5) * apart;
      if (c % 2) put(x, foot * 0.36 + (c % 4 === 1 ? 0 : 14), 'air', true, 0, apart - 10);
      else put(x, foot - 104 * Math.max(k, 0.8), 'tall', c % 4 === 2, c % 4 ? -0.28 : 0.25, apart - 10);
    }
  } else {
    const n = clamp(Math.round(w / (w < 600 ? 131 : w < 1000 ? 200 : 236)), w < 340 ? 2 : 3, 7);
    const apart = Math.min(w / n, 300);
    const x = (c: number) => w / 2 + (c - (n - 1) / 2) * apart;
    const rise = [204, 176, 212, 186, 200, 178, 208];
    for (let c = 0; c < n; c++) put(x(c), foot - rise[c]! * k, 'tall', c % 2 === 0, c < (n - 1) / 2 ? 0.25 : -0.28, apart - (w < 600 ? 10 : 40));
    for (let c = 0; c < n - 1; c++) put(x(c + 0.5), foot - (c % 2 ? 78 : 88) * k, 'low', false, c % 2 ? -0.3 : 0.32, Math.min(apart - 32, 190));
    // the sky over them, down to the names of those on the tall plants
    const low = foot - 212 * k - 100 * Math.min(k, 1.1);
    const top = icons + (w < 600 ? 92 : 74);
    const deep = low - top;
    const some = n < 4 ? n : n - 1;
    for (let c = 0; c < some && deep > 60; c++) {
      const at = n < 4 ? x(c) : x(c + 0.5);
      put(at, top + (c % 2 ? clamp(deep * 0.55, 30, 130) : clamp(deep * 0.12, 0, 26)), 'air', true, 0, apart - 10);
    }
  }
  const yAt = (y: number) => EYE + (h / 2 - y) / px;
  return {
    seats, px, floor: yAt(foot + 10), size: (PX * clamp(k, 0.76, 1.2)) / px, name: 86 / px,
    room: { fliers: seats.filter((o) => o.flying).length, crawlers: seats.filter((o) => !o.flying).length },
    slot: (o) => [(o.x - w / 2) / px, yAt(o.y)],
  };
}

/** How well a seat suits an insect: the largest butterflies keep to the air; those that live on trunks, trees and stalks want something
 *  tall, those on the ground something low, and moths asleep by day anything but the air. */
function suits(sp: Species, seat: Seat, day: number): number {
  const air = seat.on === 'air';
  const { at } = homeOf(sp, day, 0, 'low');
  if (at === 'bark' || at === 'treeleaf' || at === 'stem') return seat.on === 'tall' ? 3 : air ? (sp.n ? -1 : 1) : 0;
  if (at === 'ground' || at === 'log') return seat.on === 'low' ? 3 : 0;
  if (sp.k === 'fly') return air === sp.mm >= 62 ? 1 : 0;
  if (sp.k === 'bee' || sp.k === 'hover' || sp.k === 'wasp') return air ? 0 : 2;
  return seat.on === 'low' ? 1 : 0;
}
/** A seat for each newcomer, the best one still free on that `day`. `up`: which of them take a flier's; in winter that is where they sleep. */
export function seat(line: readonly Species[], free: readonly Seat[], up: readonly boolean[] = line.map(isAloft), day = 200): (Seat | undefined)[] {
  const left = [...free];
  const got: (Seat | undefined)[] = line.map(() => undefined);
  const wishes = line.flatMap((sp, n) => left.filter((o) => o.flying === up[n]).map((o) => ({ n, o, worth: suits(sp, o, day) * 100 - left.indexOf(o) - n * 0.01 }))).sort((a, b) => b.worth - a.worth);
  for (const { n, o } of wishes) {
    if (got[n] || !left.includes(o)) continue;
    got[n] = o;
    left.splice(left.indexOf(o), 1);
  }
  return got;
}

/** Of each plant's picture, 0-1: where its insect sits (x, y), where its foot is, and how far it spreads (scripts/take-drawings.mjs). */
const CROWN = CROWNS as unknown as Record<string, readonly [x: number, y: number, foot: number, spread: number]>;
/** Lying flat, so it may be some way off over the caption. */
const LIES: readonly PlantKind[] = ['log', 'earth'];
/** The plant in a seat, one of its three pictures: what its insect lives on (rules/home.ts), or else what blooms that day, the tall kinds
 *  behind. `stands`: what grows there already, and goes on for as long as it is in season. */
export function plantFor(day: number, leaf: number, nth: number, on: 'tall' | 'low', sp: Species | null, stands: PlantKind | null = null): { kind: PlantKind; variant: number } {
  const pick = (kind: PlantKind) => {
    // behind, one of the two slimmer ones: names stand beside it
    const slim = [0, 1, 2].sort((a, b) => CROWN[kind + a]![3] - CROWN[kind + b]![3]);
    return { kind, variant: on === 'tall' ? slim[(nth + leaf) % 2]! : (nth * 2 + leaf + 1) % 3 };
  };
  if (sp) return pick(homeOf(sp, day, nth + leaf, on, stands).plant);
  const grown = GROWS(day);
  const kinds = [...new Set(grown)].filter((k) => !GRASSES.includes(k)).sort((a, b) => TALL[b] - TALL[a]);
  if (!kinds.length) return pick(GRASSES.find((k) => grown.includes(k)) ?? 'grass');
  if (stands && kinds.includes(stands)) return pick(stands);
  const most = Math.ceil((kinds.length * 2) / 3);
  const some = on === 'tall' ? kinds.slice(0, most) : kinds.slice(-most).reverse();
  return pick(some[(nth + leaf) % some.length]!);
}

/** "Could it live here?": a place for each plant the insect needs, the first in the middle; the low ones only when the tall are taken. */
export function tableFor(seats: readonly Seat[], kinds: readonly PlantKind[]): ReadonlyMap<Seat, PlantKind> {
  const tall = seats.filter((o) => o.on === 'tall');
  const middle = tall.reduce((t, o) => t + o.x, 0) / Math.max(1, tall.length);
  const far = (o: Seat) => Math.abs(o.x - middle);
  const line = [...tall.sort((a, b) => far(a) - far(b)), ...seats.filter((o) => o.on === 'low').sort((a, b) => far(a) - far(b))];
  return new Map(kinds.slice(0, line.length).map((kind, k) => [line[k]!, kind]));
}

/** How large that plant has to be to hold its flower up to `y` metres, from the floor; and where its stem then stands, left or right of its
 *  flower. A low plant is not blown up for it: it seats its insect lower. */
export function hold(kind: PlantKind, variant: number, mirror: 1 | -1, y: number, floor: number, on: 'tall' | 'low', scale: number): { height: number; y: number; dx: number; base: number } {
  const [cx, cy, foot] = CROWN[kind + variant]!;
  const stem = (foot - cy) * PLANT_BOX.h; // of one a unit tall
  const full = TALL[kind] * scale;
  if (LIES.includes(kind)) {
    const at = Math.max(floor + stem * full, y - 0.1 * scale);
    return { height: full, y: at, dx: -(PLANT_BOX.x + cx * PLANT_BOX.w) * full * mirror, base: at - (PLANT_BOX.y + (1 - cy) * PLANT_BOX.h) * full };
  }
  const shows = Math.min(y - floor, stem * (on === 'tall' ? Math.max(full * 1.12, 0.62 * scale) : full * 0.62));
  const height = Math.max(shows / stem, full * 0.8);
  const at = floor + shows;
  // in front, only the upper half of it may show over the caption: a small one would look like a seedling
  return { height, y: at, dx: -(PLANT_BOX.x + cx * PLANT_BOX.w) * height * mirror, base: at - (PLANT_BOX.y + (1 - cy) * PLANT_BOX.h) * height };
}
