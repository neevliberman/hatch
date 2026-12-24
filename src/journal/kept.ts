// What this visitor keeps between visits, in this browser only: the insects they saw themselves, their last meadow, the day of their
// last visit, and whether they have lived an insect's year yet. The browser may refuse to store it, or hold something odd; then it lasts for this visit.
import { isoOf } from './rules/season.ts';
import { latOf, lngOf, type Point, xOf, zOf } from './rules/space.ts';

/** One insect, seen by the visitor. */
export interface Sighting {
  /** its row in the Atlas (Species.i) */
  i: number;
  lng: number;
  lat: number;
  /** "2026-12-23", or '' when that was lost */
  on: string;
  /** the visitor opened iNaturalist's form for it; whether they posted it is theirs to know */
  sent?: 1;
}
interface Contents {
  mine: Sighting[];
  home?: [lng: number, lat: number];
  /** `home` is the page's guess: the visitor has not chosen a place */
  guess?: 1;
  lived?: 1;
  /** the last visit, milliseconds; missing until the opening has played once */
  last?: number;
}
type Change = (c: Contents) => Contents;
export type KeptStorage = Pick<Storage, 'getItem' | 'setItem'>;

const KEY = 'hatch';
/** About a kilometer: enough to find the meadow again, too coarse for a doorstep. */
const coarse = (degrees: number) => Math.round(degrees * 100) / 100;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isPlace = (lng: unknown, lat: unknown): boolean =>
  typeof lng === 'number' && typeof lat === 'number' && Math.abs(lng) <= 180 && Math.abs(lat) <= 90;

/** Whatever was stored, as far as it makes sense. */
function understand(text: string | null): Contents {
  let raw: unknown = null;
  try {
    raw = JSON.parse(text ?? 'null');
  } catch {
    // cut off or overwritten
  }
  if (!isRecord(raw)) return { mine: [] };
  const mine: Sighting[] = [];
  for (const m of Array.isArray(raw.mine) ? (raw.mine as unknown[]) : []) {
    if (!isRecord(m) || !Number.isInteger(m.i) || !isPlace(m.lng, m.lat)) continue;
    const on = typeof m.on === 'string' && /^\d{4}-\d\d-\d\d$/.test(m.on) ? m.on : '';
    mine.push({ i: m.i as number, lng: coarse(m.lng as number), lat: coarse(m.lat as number), on, ...(m.sent ? { sent: 1 as const } : {}) });
  }
  const out: Contents = { mine };
  const home: unknown[] = Array.isArray(raw.home) ? raw.home : [];
  if (isPlace(home[0], home[1])) out.home = [coarse(home[0] as number), coarse(home[1] as number)];
  if (raw.guess && out.home) out.guess = 1;
  if (raw.lived) out.lived = 1;
  if (typeof raw.last === 'number' && Number.isFinite(raw.last)) out.last = raw.last;
  return out;
}

/** The visitor's find of insect `i` within `reach` of here. Two meadows' finds can both be: the nearest, and of those the first. */
function nearest(all: readonly Sighting[], i: number, spot: Point, reach: number): Sighting | undefined {
  let best: Sighting | undefined;
  let least = reach;
  for (const m of all) {
    const far = m.i === i ? Math.hypot(xOf(m.lng) - spot.x, zOf(m.lat) - spot.z) : reach;
    if (far < least) [best, least] = [m, far];
  }
  return best;
}

export class Kept {
  private readonly storage: () => KeptStorage;
  private now: Contents = { mine: [] };
  /** Changes not stored yet: usually none, all of them when the browser refuses. */
  private waiting: Change[] = [];
  private readonly listeners: (() => void)[] = [];

  /** `storage` is a function because just reading `localStorage` can throw. `tabs` tells of other tabs' changes. */
  constructor(storage: () => KeptStorage = () => localStorage, tabs: Pick<EventTarget, 'addEventListener'> | undefined = globalThis.window) {
    this.storage = storage;
    this.read();
    tabs?.addEventListener('storage', (e) => {
      const { key } = e as StorageEvent;
      if (key !== KEY && key !== null) return; // null: everything was cleared
      this.read();
      this.tell();
    });
  }

  /** Every insect the visitor saw, oldest first. */
  get all(): readonly Sighting[] {
    return this.now.mine;
  }
  /** Did the visitor see insect `i` (Species.i) within `reach` of here? */
  mine(i: number, spot: Point, reach: number): Sighting | undefined {
    return nearest(this.now.mine, i, spot, reach);
  }
  /** "I saw one", and its undo. */
  toggle(i: number, spot: Point, reach: number, today = new Date()): void {
    if (this.mine(i, spot, reach)) {
      this.change((c) => {
        const it = nearest(c.mine, i, spot, reach);
        return { ...c, mine: c.mine.filter((m) => m !== it) };
      });
      return;
    }
    const seen: Sighting = {
      i,
      lng: coarse(lngOf(spot.x)),
      lat: coarse(latOf(spot.z)),
      on: isoOf(today.getFullYear(), (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(today.getFullYear(), 0, 0)) / 864e5),
    };
    // another tab may have been first
    this.change((c) => (nearest(c.mine, i, spot, reach) ? c : { ...c, mine: [...c.mine, seen] }));
  }

  /** They went to post it. */
  send(i: number, spot: Point, reach: number): void {
    this.change((c) => {
      const it = nearest(c.mine, i, spot, reach);
      return { ...c, mine: c.mine.map((m) => (m === it ? { ...m, sent: 1 as const } : m)) };
    });
  }

  /** The last meadow. */
  get home(): Point | null {
    const { home } = this.now;
    return home ? { x: xOf(home[0]), z: zOf(home[1]) } : null;
  }
  set home(spot: Point | null) {
    const home: Contents['home'] = spot ? [coarse(lngOf(spot.x)), coarse(latOf(spot.z))] : undefined;
    this.change((c) => ({ ...c, home, ...(String(home) === String(c.home) ? {} : { guess: undefined }) }));
  }
  /** Is it the page's guess? */
  get guessed(): boolean {
    return this.now.guess === 1;
  }
  set guessed(yes: boolean) {
    if (yes !== this.guessed) this.change((c) => ({ ...c, guess: yes ? 1 : undefined }));
  }

  /** The visitor is here. Answers how many days they were away, or null on a first visit. */
  visit(now = Date.now()): number | null {
    const { last } = this.now;
    this.change((c) => ({ ...c, last: now }));
    return last === undefined ? null : Math.max(0, Math.round((now - last) / 864e5));
  }

  /** Has the visitor followed an insect through its year? */
  get lived(): boolean {
    return this.now.lived === 1;
  }
  set lived(yes: boolean) {
    if (yes === this.lived) return; // set on every step of the season
    this.change((c) => ({ ...c, lived: yes ? 1 : undefined }));
  }

  /** Called after every change, here or in another tab. */
  watch(fn: () => void): void {
    this.listeners.push(fn);
  }

  /** What is stored, plus what could not be: so an undo in another tab holds, and nothing of this tab's is lost. */
  private read(): void {
    let stored: Contents = { mine: [] };
    try {
      stored = understand(this.storage().getItem(KEY));
    } catch {
      // blocked
    }
    this.now = this.waiting.reduce((c, change) => change(c), stored);
  }
  private change(change: Change): void {
    this.waiting.push(change);
    this.read(); // another tab may have written since
    try {
      this.storage().setItem(KEY, JSON.stringify(this.now));
      this.waiting = [];
    } catch {
      // full or blocked: tried again with the next change
    }
    this.tell();
  }
  private tell(): void {
    for (const fn of this.listeners) fn();
  }
}
