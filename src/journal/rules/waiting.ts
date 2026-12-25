// The insects a visitor waits for: when each is due at their place, and where it stands on a day.
import type { Front } from './fronts.ts';
import { COLD } from './season.ts';

export interface Due {
  /** the day it reaches the visitor's place */
  at: number;
  /** the last day it is about there */
  to: number;
}
/** `reached`: when its front gets there, if it has one. Null: it is not expected there. */
export function dueAt(share: (day: number) => number, days: readonly number[], reached: number | null): Due | null {
  const top = Math.max(...days.map(share));
  if (top <= 1e-6) return null;
  const about = days.filter((d) => share(d) > 0.25 * top);
  return { at: Math.round(reached ?? about[0]!), to: Math.max(about.at(-1)! + 8, (reached ?? 0) + 14) };
}

/** `here`: at the visitor's place; `way`: moving through the seven states; `far`: still to come, or gone; `never`: not expected there. */
export type Stand = 'here' | 'way' | 'far' | 'never';
export function standOn(day: number, due: Due | null, front: Front | null): Stand {
  if (!due) return 'never';
  if (day >= due.at && day <= due.to && day < COLD) return 'here';
  return day < due.at && front?.moves && day > front.lo - 0.5 ? 'way' : 'far';
}

/** The next to come; in winter, the first of the spring after. */
export function nextUp<T extends { due: Due | null }>(list: readonly T[], day: number): (T & { due: Due }) | null {
  const all = list.filter((o): o is T & { due: Due } => o.due !== null).sort((a, b) => a.due.at - b.due.at);
  return all.find((o) => o.due.at >= day) ?? (day >= COLD ? (all[0] ?? null) : null);
}

/** Spread along a line so that none is nearer to the next than `apart`, each as close to its own place as that allows; kept within 0 to `wide`. */
export function spread(at: readonly number[], apart: number, wide: number): number[] {
  const p = [...at];
  const w = Math.min(apart, wide / Math.max(1, p.length));
  for (let round = 0; round < 80; round++) {
    for (let k = 1; k < p.length; k++) {
      const push = (w - (p[k]! - p[k - 1]!)) / 2;
      if (push > 0) {
        p[k]! += push;
        p[k - 1]! -= push;
      }
    }
    for (let k = 0; k < p.length; k++) p[k] = Math.max(w * (k + 0.5), Math.min(wide - w * (p.length - k - 0.5), p[k]!)); // room for those beside it
  }
  return p;
}
