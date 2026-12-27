// The page's data, fetched a piece at a time (pipeline/journal/pack.py cuts it up): the map first, the dots month by month, and for a
// meadow only its own corner.
import { fileUrl } from '../../core/files.ts';
import { anyDay, between, calendar, COLD } from '../rules/season.ts';
import { lerp } from '../rules/maths.ts';
import { shareOf } from '../rules/meadow.ts';
import { landing, latOf, lngOf, nearest, type Point, xOf, zOf } from '../rules/space.ts';
import type { Needs } from '../rules/needs.ts';
import { type Box, openBox } from './box.ts';
import { Country } from './needs.ts';

interface MapMeta {
  year: number;
  last_day: number;
  /** photos this near (degrees) and this recent (days) turn pencil to ink */
  near: number;
  lately: number;
  days: number[];
  photos: number;
  weeks: number[];
  dots: number[];
  box: [s: number, n: number, w: number, e: number];
  side: number;
  squares: string[];
  species: [row: number, latin: string, taxon: number, photos: number, top: number][];
  others: [name: string, latin: string, taxon: number, drawn: number][];
  pages_through: string;
  found: [lat: number, lng: number, s: number, chance: number, day: number][];
  score: [came: number, made: number];
}
export interface SpeciesFacts {
  row: number;
  latin: string;
  taxon: number;
  photos: number;
  /** the highest expected share anywhere, any day */
  top: number;
}
/** An insect nobody has recorded on a page yet. `s`: its line in the cast, or -1 when it is not drawn. */
export interface Missing {
  name: string;
  latin: string;
  taxon: number;
  s: number;
  chance: number;
}
/** A prediction that came true: an insect nobody had recorded on this page, until this day. */
export interface CameTrue {
  spot: Point;
  s: number;
  chance: number;
  /** the day of its season it happened on, whichever year that was */
  day: number;
  /** "Jun 20", or "Mar 3, 2027" when not in the year on show */
  date: string;
  /** whether it had happened by a day on the page */
  by(day: number): boolean;
}
export interface Dots {
  day: Uint16Array;
  /** 0-4095 across the box */
  x: Uint16Array;
  y: Uint16Array;
  sp: Uint8Array;
}
/** Everything one meadow needs. */
export interface Meadow {
  cell: number;
  /** a species' expected share here, any day */
  share(s: number, day: number): number;
  /** and on its best day */
  peak: Float32Array;
  /** per species, the days of the year of every photo nearby, in order */
  seen: Uint16Array[];
  recorded: number;
  likely: Missing[];
  rare: Missing[];
  found: CameTrue[];
}

const PAGE_REACH = 0.03 ** 0.5; // pack.py's

/** One species' expected share, by cell and day. */
export type Everywhere = (cell: number, day: number) => number;

export type Fetch = (path: string) => Promise<ArrayBuffer>;
/** What index.html asked for before this code had come; nothing where that failed. */
type Early = Record<string, Promise<Response | undefined> | undefined>;
/** From the site, in the journal folder. */
export const fromSite: Fetch = async (path) => {
  const { early = {} } = globalThis as { early?: Early };
  const asked = early[path];
  early[path] = undefined;
  const r = (await asked) ?? (await fetch(fileUrl(`journal/data/${path}`)));
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.arrayBuffer();
};

export class Journal {
  readonly meta: MapMeta;
  readonly cells: Point[];
  readonly species: SpeciesFacts[];
  /** drawn insects never recorded around each cell's centre */
  readonly firsts: Uint8Array;
  /** predictions that came true, oldest first */
  readonly found: CameTrue[];
  /** [species, known day]: each one's expected share across the seven states */
  readonly regional: (s: number, day: number) => number;
  private readonly seen: Uint8Array;
  /** the same for the insects of the night, and their photos per week, once `dark` has fetched them */
  private seenDark: Uint8Array | null = null;
  weeksDark: number[] | null = null;
  private readonly squares: ReadonlySet<string>;
  private readonly get: Fetch;
  private readonly kept = new Map<string, Promise<ArrayBuffer>>();

  static async open(get: Fetch, now = new Date()): Promise<Journal> {
    return new Journal(openBox<MapMeta>(await get('map.bin')), get, now);
  }
  private constructor(box: Box<MapMeta>, get: Fetch, now: Date) {
    this.get = get;
    this.meta = box.meta;
    this.squares = new Set(box.meta.squares);
    const [s, , w] = box.meta.box;
    const y = box.u16('cell_y');
    const x = box.u16('cell_x');
    this.cells = Array.from(y, (v, k) => ({ x: xOf(w + x[k]! / 1000), z: zOf(s + v / 1000) }));
    this.species = box.meta.species.map(([row, latin, taxon, photos, top]) => ({ row, latin, taxon, photos, top: shareOf(top) }));
    this.firsts = box.u8('firsts');
    this.seen = box.u8('seen');
    const { year } = box.meta;
    const really = calendar(year, now);
    this.found = box.meta.found.map(([lat, lng, s, chance, counted]) => {
      const { on, inSeason: day, date } = anyDay(year, counted);
      return { spot: { x: xOf(lng), z: zOf(lat) }, s, chance: chance / 100, day, date, by: (d) => on <= really(d) };
    });
    this.regional = this.shareIn(box.u8('regional'));
  }

  /** A file, asked for once; a failed one is forgotten, so the next try really tries. */
  private file(path: string): Promise<ArrayBuffer> {
    let p = this.kept.get(path);
    if (!p) {
      p = this.get(path);
      this.kept.set(path, p);
      p.catch(() => this.kept.delete(path));
      // the last few dozen are enough to walk back and forth
      if (this.kept.size > 60) this.kept.delete(this.kept.keys().next().value!);
    }
    return p;
  }

  /** What the insect on that line of the cast needs, across the map (data/needs.ts). */
  async needs(s: number, needs: Needs): Promise<Country> {
    return new Country(await this.file(`needs/${this.species[s]!.row}.bin`), needs);
  }

  /** Per cell, 0-255: of the insects most expected there (by day: hardly any fly at night; by night: only those), the part photographed
   *  lately. */
  inkOn(day: number, night: boolean, out: Float32Array): void {
    const seen = night ? this.seenDark : this.seen;
    if (!seen) return void out.fill(0); // not here yet: pencil
    const { index, t } = between(this.meta.days, day);
    const C = this.cells.length;
    for (let c = 0; c < C; c++) out[c] = lerp(seen[index * C + c]!, seen[(index + 1) * C + c]!, t);
  }
  /** Fetch what the map needs after dark. */
  async dark(): Promise<void> {
    if (this.seenDark) return;
    const box = openBox<{ weeks: number[] }>(await this.file('night.bin'));
    this.seenDark = box.u8('seen');
    this.weeksDark = box.meta.weeks;
  }

  async dots(part: number): Promise<Dots> {
    const box = openBox(await this.get(`dots/${part}.bin`)); // kept by the map (map/dots.ts), so not here too
    return { day: box.u16('day'), x: box.u16('x'), y: box.u16('y'), sp: box.u8('sp') };
  }

  /** Expected shares, [line, known day], read on any day. None once everything is asleep. */
  private shareIn(q: Uint8Array): (line: number, day: number) => number {
    const T = this.meta.days.length;
    return (line, day) => {
      if (day >= COLD) return 0;
      const { index, t } = between(this.meta.days, day);
      return shareOf(lerp(q[line * T + index]!, q[line * T + index + 1]!, t));
    };
  }

  /** One species' expected share, any day and cell. */
  async everywhere(s: number): Promise<Everywhere> {
    const q = openBox(await this.file(`species/${s}.bin`)).u8('share');
    const C = this.cells.length;
    return (cell, day) => {
      if (day >= COLD) return 0;
      const { index, t } = between(this.meta.days, day);
      return shareOf(lerp(q[index * C + cell]!, q[(index + 1) * C + cell]!, t));
    };
  }

  /** Where a tap on the map lands, or null outside the seven states. Just past the last square of data, that is the nearest cell. */
  landing(x: number, z: number): Point | null {
    const at = landing(this.cells, x, z);
    if (!at || this.squares.has(this.square(at))) return at;
    return this.cells[nearest(this.cells, x, z).index]!;
  }
  private square(spot: Point): string {
    const { box, side } = this.meta;
    return `${Math.floor((latOf(spot.z) - box[0]) / side)}_${Math.floor((lngOf(spot.x) - box[2]) / side)}`;
  }

  /** The two files a meadow needs, for asking early (a finger has just touched the map). */
  private paths(spot: Point): [cell: string, place: string] {
    return [`cell/${nearest(this.cells, spot.x, spot.z).index}.bin`, `place/${this.square(spot)}.bin`];
  }
  prefetch(spot: Point): void {
    for (const p of this.paths(spot)) this.file(p).catch(() => {});
  }

  async meadow(spot: Point): Promise<Meadow> {
    const [cellPath, placePath] = this.paths(spot);
    const [cellFile, placeFile] = await Promise.all([this.file(cellPath), this.file(placePath)]);
    const { meta } = this;
    const S = this.species.length;
    const T = meta.days.length;
    const q = openBox(cellFile).u8('share');
    const place = openBox<{ box: [number, number, number, number]; pages: RawPage[] }>(placeFile);

    const peak = new Float32Array(S);
    for (let s = 0; s < S; s++) for (let t = 0; t < T; t++) peak[s] = Math.max(peak[s]!, shareOf(q[s * T + t]!));

    const [s0, n0, w0, e0] = place.meta.box;
    const day = place.u16('day');
    const py = place.u8('y');
    const px = place.u8('x');
    const count = place.u32('count');
    const seen: Uint16Array[] = [];
    let k = 0;
    for (let s = 0; s < S; s++) {
      const near: number[] = [];
      for (const end = k + count[s]!; k < end; k++) {
        const x = xOf(w0 + ((e0 - w0) * px[k]!) / 255);
        const z = zOf(s0 + ((n0 - s0) * py[k]!) / 255);
        if ((x - spot.x) ** 2 + (z - spot.z) ** 2 < meta.near ** 2) near.push(day[k]!);
      }
      seen.push(Uint16Array.from(near));
    }

    const { index, distance } = nearest(place.meta.pages.map(([lat, lng]) => ({ x: xOf(lng), z: zOf(lat) })), spot.x, spot.z);
    const page = distance < PAGE_REACH ? place.meta.pages[index] : undefined;
    const missing = (flat: number[] = []): Missing[] => {
      const out: Missing[] = [];
      for (let n = 0; n < flat.length; n += 2) {
        const [name, latin, taxon, s] = meta.others[flat[n]!]!;
        out.push({ name, latin, taxon, s, chance: flat[n + 1]! / 100 });
      }
      return out;
    };
    return {
      cell: nearest(this.cells, spot.x, spot.z).index,
      share: this.shareIn(q),
      peak,
      seen,
      recorded: page?.[2] ?? 0,
      likely: missing(page?.[3]),
      rare: missing(page?.[4]),
      found: page ? this.found.filter((f) => Math.hypot(f.spot.x - xOf(page[1]), f.spot.z - zOf(page[0])) < 1e-6) : [],
    };
  }
}
type RawPage = [lat: number, lng: number, recorded: number, likely: number[], rare: number[]];

/** How many of a list of days fall in the `lately` days up to `day`. */
export function countLately(days: Uint16Array, day: number, lately: number): number {
  let n = 0;
  for (const d of days) if (d <= day && d > day - lately) n++;
  return n;
}
