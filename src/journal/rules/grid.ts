// Where the insects of a meadow stand: worked out in pixels, so every wing and every name has room on any screen.
import { EYE, FOV, isShort, type Screen } from './zoom.ts';
import { clamp } from './maths.ts';

/** [x, y] in metres: x from the middle, y from the ground. */
export type Slot = readonly [x: number, y: number];
interface Row {
  flying: boolean;
  /** pixels from the top of the screen to the middle of its insects */
  y: number;
  /** columns it uses, and the first of them */
  n: number;
  from: number;
}
export interface Grid {
  cells: Slot[];
  /** 0-1: how much smaller insects are drawn to fit */
  size: number;
  /** a column's width in pixels, and in metres */
  column: number;
  wide: number;
  /** how far below an insect its name reaches, metres */
  name: number;
  room: { fliers: number; crawlers: number };
  /** the sun's place, pixels */
  sun: [x: number, y: number];
  /** Slots for n insects: rows as even as they can be, each centred, always the same distance apart. */
  places(flying: boolean, n: number): Slot[];
}

const NAME = 52; // pixels a name needs, two lines and a count
const FLIER = 0.385; // metres a flying insect needs top to bottom, wings open
const CRAWLER = 0.27;

/** `top`: where the picture may start, pixels (under the title). */
export function makeGrid(s: Screen, top: number): Grid {
  const { w, h } = s;
  const short = isShort(s);
  const px = h / 2 / (3.35 * Math.tan((FOV * Math.PI) / 360)); // pixels to a metre
  const least = 0.4 * px + 16;
  const cols = clamp(Math.floor((Math.min(w, 1180) - 10) / least), 2, 7);
  const column = Math.min((w - 10) / cols, least * 1.3);

  const ground = h / 2 + EYE * px;
  const height = ground - (short ? 14 : 0.195 * h - 10) - top;
  const flier = FLIER * px + NAME;
  const crawler = CRAWLER * px + NAME;
  const mixes: [number, number][] = [[2, 2], [2, 1], [1, 1]];
  const [up, down] = mixes.find(([f, c]) => (w <= h || c === 1) && (f * flier + c * crawler) * 0.87 <= height) ?? [1, 1];
  const air = clamp(height / (up * flier + down * crawler), 0.7, 1.18);
  const size = Math.min(1, (air * flier - NAME) / (flier - NAME));

  // the top row gives up its last place to the sun and, on a short screen, its first ones to the title
  const titled = short ? Math.max(0, Math.ceil((330 - (w - cols * column) / 2) / column)) : 0;
  const rows: Row[] = [];
  let y = top;
  for (let k = 0; k < up + down; k++) {
    const flying = k < up;
    const middle = (flying ? 0.195 : 0.125) * px * Math.min(size * 1.02, 1) + Math.max(0, air - 1) * 30;
    rows.push({ flying, y: y + middle, n: Math.max(1, k ? cols : cols - 1 - titled), from: k ? 0 : titled });
    y += (flying ? flier : crawler) * air;
  }

  const xAt = (c: number) => ((c - (cols - 1) / 2) * column) / px;
  const yAt = (at: number) => EYE + (h / 2 - at) / px;
  const roomFor = (flying: boolean) => rows.filter((r) => r.flying === flying).reduce((t, r) => t + r.n, 0);
  return {
    cells: rows.flatMap((r) => Array.from({ length: r.n }, (_, c): Slot => [xAt(c + r.from), yAt(r.y)])),
    size,
    column,
    wide: column / px,
    name: (0.2 * px * size + NAME + 2) / px,
    room: { fliers: roomFor(true), crawlers: roomFor(false) },
    sun: [w / 2 + ((cols - 1) / 2) * column, rows[0]!.y],
    places(flying, n) {
      const mine = rows.filter((r) => r.flying === flying);
      const count = mine.map(() => 0);
      for (let left = Math.min(n, roomFor(flying)); left; left--) {
        let emptiest = -1;
        mine.forEach((r, k) => {
          if (count[k]! < r.n && (emptiest < 0 || count[k]! <= count[emptiest]!)) emptiest = k;
        });
        count[emptiest]!++;
      }
      return mine.flatMap((r, k) => {
        const middle = r === rows[0] ? r.from + (r.n - 1) / 2 : (cols - 1) / 2;
        return Array.from({ length: count[k]! }, (_, c): Slot => [xAt(middle + c - (count[k]! - 1) / 2), yAt(r.y)]);
      });
    },
  };
}
