// Bumble bee housekeeping.

import type { Hand } from './hand.ts';
import { oval } from './paths.ts';

const STRAW = ['#b8954e', '#8f7038', '#d9bd7c', '#a5803f'] as const;

/** An old mouse nest: a ball of dry grass, open at the front. */
export function mouseNest(pen: Hand): void {
  pen.mist(0, -0.05, 0.55, 0.5, '#d9c08c', 0.5);
  for (let k = 0; k < 150; k++) {
    // One bent straw, lying roughly along the rim.
    const angle = k / 150 * 6.283 + pen.jitter(0.1);
    const r = pen.between(0.34, 0.5);
    const along = angle + Math.PI / 2 + pen.jitter(0.5);
    const l = pen.between(0.07, 0.15);
    pen.stroke([
      [Math.cos(angle) * r - Math.cos(along) * l, Math.sin(angle) * r * 0.92 - Math.sin(along) * l],
      [Math.cos(angle) * r * 1.04, Math.sin(angle) * r * 0.96],
      [Math.cos(angle) * r + Math.cos(along) * l, Math.sin(angle) * r * 0.92 + Math.sin(along) * l],
    ], 0.9, STRAW[k % 4], 0.85);
  }
  const hollow = pen.ball(0, -0.02, 0.36, 0.33, '#6b5236', { shade: 0, weight: 0, strength: 0.7 });
  pen.clip(hollow, () => pen.mist(0, 0.22, 0.4, 0.2, '#2a1c12', 0.5, true));
}

/** A wax pot of nectar. */
export function honeyPot(pen: Hand, x: number, y: number, s: number): void {
  pen.solid([
    [x - 0.07 * s, y - 0.06 * s], [x - 0.095 * s, y], [x - 0.06 * s, y + 0.075 * s], [x + 0.06 * s, y + 0.075 * s],
    [x + 0.095 * s, y], [x + 0.07 * s, y - 0.06 * s], [x, y - 0.08 * s],
  ], '#c99a4c', { weight: 1.1 });
  pen.ball(x, y + 0.07 * s, 0.062 * s, 0.026 * s, '#7a5424', { shade: 0, weight: 1 });
  pen.ball(x, y + 0.062 * s, 0.048 * s, 0.016 * s, '#e0a53a', { shade: 0, weight: 0.5 });
  pen.shine(oval(x - 0.018 * s, y + 0.066 * s, 0.012 * s, 0.005 * s), 0.9);
}

/** What a cocoon holds: a grub at rest, nothing, or honey once the bee is out. */
export type Cocoon = 'closed' | 'empty' | 'honey';

export function beeCocoon(pen: Hand, x: number, y: number, s: number, state: Cocoon = 'closed'): void {
  pen.solid(
    [
      [x - 0.05 * s, y - 0.06 * s], [x - 0.06 * s, y], [x - 0.045 * s, y + 0.07 * s], [x, y + 0.088 * s],
      [x + 0.045 * s, y + 0.07 * s], [x + 0.06 * s, y], [x + 0.05 * s, y - 0.06 * s], [x, y - 0.075 * s],
    ],
    state === 'closed' ? '#efdca4' : '#d9b877', { weight: 1, shade: 0.014 },
  );
  if (state === 'closed') {
    pen.stroke([[x - 0.03 * s, y - 0.04 * s], [x - 0.036 * s, y + 0.03 * s]], 0.5, '#b8954e', 0.7);
    return;
  }
  pen.ball(x, y + 0.07 * s, 0.037 * s, 0.017 * s, '#7a5424', { shade: 0, weight: 0.9 });
  if (state === 'honey') pen.ball(x, y + 0.067 * s, 0.028 * s, 0.01 * s, '#e0a53a', { shade: 0, weight: 0.3 });
}

/** A fat white grub, curled up. */
export const grub = (pen: Hand, x: number, y: number, size: number, turn: number) =>
  pen.at(x, y, size, turn, () => {
    for (let k = 0; k < 9; k++) {
      const t = -2.3 + k * 0.5;
      const r = 0.3 * (0.75 + 0.35 * Math.sin(Math.PI * (k + 1) / 10));
      pen.ball(Math.cos(t) * 0.42, Math.sin(t) * 0.42, r, r, '#f6ead0', { shade: 0.012, weight: 0.75 });
    }
  });
