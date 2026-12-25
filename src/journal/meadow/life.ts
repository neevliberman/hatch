// One insect's year. While it is in the portrait, moving the season takes it through egg, caterpillar, pupa and winter bed: each a
// picture laid over the insect, fading in as the one before fades out. It stays as the visitor found it until they move the season.
import { hangs, OF } from '../art/asleep.ts';
import { hasLife, lifeAt, type Moment } from '../art/life.ts';
import type { Look, Shelf } from '../art/shelf.ts';
import { placeMatrix } from '../gl/gl.ts';
import { clamp, ease, lerp } from '../rules/maths.ts';
import type { Point } from '../rules/space.ts';
import { S } from '../rules/zoom.ts';
import type { Sleeper } from './around.ts';
import type { Insect } from './insect.ts';
import type { Painter } from './painter.ts';

/** How large the picture of a stage is, for one length of the frame it is seen in: it has to stay clear of the title. */
export const YOUNG = 1.72;
/** What an insect is doing on a day, and the picture for it, or null when it is its grown self (or away). */
export function stageOn(name: string, day: number, here = false): { moment: Moment; look: Look | null } | null {
  const moment = lifeAt(name, day, here);
  if (!moment) return null;
  const { stage } = moment;
  if (stage === 'adult' || stage === 'away') return { moment, look: null };
  return { moment, look: stage === 'winter' ? 'asleep' : stage };
}

interface Shown {
  look: Look;
  s: number;
  alpha: number;
  going: boolean;
}

export class LifeStory {
  /** what it is doing, once the visitor has moved the season; for the card */
  moment: Moment | null = null;
  /** how much of the insect itself still shows, 0-1 */
  itself = 1;
  /** the picture that stands for it now, or null when it is its grown self */
  look: Look | null = null;
  /** it sleeps through the winter, on another day than today */
  asleep: Sleeper | null = null;
  private sleeper = -1;
  /** that picture is here, whole */
  settled = false;
  private readonly shelf: Shelf;
  private readonly still: boolean;
  private shown: Shown[] = [];
  private held: Insect | null = null;
  private from = 0;
  private living = false;

  constructor(shelf: Shelf, still: boolean) {
    this.shelf = shelf;
    this.still = still;
  }

  step(dt: number, b: Insect | null, day: number, here: boolean): void {
    if (b?.s !== this.held?.s) {
      this.from = day;
      this.living = false;
    }
    if (b) this.held = b;
    this.living ||= b !== null && Math.abs(day - this.from) > 1;
    const now = b && this.living && hasLife(b.sp.name) ? stageOn(b.sp.name, day, here) : null;
    this.moment = now?.moment ?? null;
    const look = now && now.look !== b!.look && !(b!.winter && now.look === 'asleep') ? now.look : null;
    this.look = now?.look ?? null;

    const wanted = this.shown.find((o) => !o.going);
    if (wanted && wanted.look !== look) wanted.going = true;
    if (look && wanted?.look !== look) this.shown.push({ look, s: b!.s, alpha: 0, going: false });
    for (const o of this.shown) {
      // the next picture may still have to be fetched and drawn: until then the one before stays
      const ready = this.shelf.get(o.s, o.look) !== null;
      const waiting = o.going && this.shown.some((n) => !n.going && !this.shelf.get(n.s, n.look));
      if ((o.going || ready) && !waiting) o.alpha = this.still ? Number(!o.going) : clamp(o.alpha + (o.going ? -dt : dt) * 3.2);
    }
    this.shown = this.shown.filter((o) => !o.going || o.alpha > 0);
    const over = this.shown.reduce((most, o) => Math.max(most, o.alpha), 0);
    this.settled = this.shown.length === 1 && !this.shown[0]!.going && this.shown[0]!.alpha > 0.99;
    this.itself = (1 - over) * (this.moment?.stage === 'away' ? 0.5 : 1);
    this.asleep = b && look === 'asleep' ? this.sleeperOf(b) : null;
    if (!b && !this.shown.length) this.held = null;
  }

  /** Where it lies, for the ground round it: the same object for as long as it lies there. */
  private sleeperOf(b: Insect): Sleeper | null {
    const e = OF[b.sp.i];
    if (!e) return null;
    const { x, y } = b.now;
    if (this.asleep && this.sleeper === b.s) return Object.assign(this.asleep, { x, y });
    this.sleeper = b.s;
    return { kind: e[0], x, y, long: b.frame * YOUNG * Math.max(e[7], e[8]), open: hangs(b.sp.i) };
  }

  draw(painter: Painter, spot: Point, rise: number): void {
    const b = this.held;
    if (!b || b.covered) return;
    for (const o of this.shown) {
      const art = this.shelf.get(o.s, o.look, true);
      if (!art) continue;
      const size = S * b.frame * YOUNG * lerp(0.94, 1, ease(0, 1, o.alpha));
      const matrix = placeMatrix(spot.x + b.now.x * S, b.now.y * S, spot.z + b.now.z * S, 0, 0, 0, size);
      painter.draw([{ part: art.body, matrix }], b.ink > 0.5 ? 1 : 0, b.noise, ease(0, 1, o.alpha) * rise);
    }
  }
}
