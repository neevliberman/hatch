// The grown insect as a stage shows it: fresh out of its case with the wings still soft, or without its wings. The
// figures are the meadow's own (bodies.ts, wings.ts), laid down in the present frame.

import { bee, flyBody } from '../bodies.ts';
import { type Pen, type Point, seg, smooth } from '../pen.ts';
import { type BeeSpecies, CAST, type Species } from '../species.ts';
import { scaledWings } from '../wings.ts';
import type { Hand } from './hand.ts';
import { FRESH_WINGS } from './outlines.ts';
import { area, INK, SIDES } from './paths.ts';

type Kind = Species['k'];

/** The recipe of a drawn species, which must be of the given body plan. */
export function recipe<K extends Kind>(name: string, kind: K): Extract<Species, { k: K }> {
  const found = CAST.find((sp) => sp.name === name);
  if (found?.k !== kind) throw new Error(`${name} is not a drawn ${kind}`);
  return found as Extract<Species, { k: K }>;
}

/** Draw a figure so that nothing behind it shows through: rub its shape clear first, then draw it. */
export function standClear(pen: Hand, draw: () => void): void {
  pen.rubbing = true;
  draw();
  pen.rubbing = false;
  draw();
}

/** Lay a finished picture down in the present frame, at its own size and place. */
function stamp(pen: Hand, picture: Pen): void {
  const { ctx } = pen;
  const { x, y, w, h } = picture.box;
  ctx.save();
  ctx.scale(1, -1);
  ctx.drawImage(picture.canvas, x, -(y + h), w, h);
  ctx.restore();
}

/** A butterfly or moth just out: the species' own wings, still short and hanging. `droop` is how far they hang. */
export function freshWings(pen: Hand, name: string, x: number, y: number, size: number, droop = 1.12): void {
  const sp = recipe(name, 'fly');
  const outline = FRESH_WINGS[sp.w];
  if (!outline) throw new Error(`no outline for the fresh wings of ${name}`);
  const fore = smooth(outline.F);
  const hind = smooth(outline.H);
  const wings = scaledWings(sp, pen.ink);
  const body = flyBody(sp, pen.ink);
  const { ctx } = pen;
  pen.at(x, y, size, 0, () => {
    for (const side of SIDES) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.rotate(-droop);
      ctx.scale(0.84, 0.66);
      pen.clear(hind);
      pen.clear(fore);
      stamp(pen, wings);
      if (pen.ink) pen.clip(fore, () => softFolds(ctx));
      ctx.restore();
    }
    // The front two pairs of legs.
    for (const side of SIDES) {
      for (const [drop, reach] of [[0.6, 0.26], [0.15, 0.24]] as const) {
        const knee: Point = [(0.04 + reach * 0.6) * side, 0.16 + drop * 0.16];
        pen.stroke([[0.04 * side, 0.14], knee, [(0.05 + reach * 0.7) * side, 0.2 + drop * 0.4]], 1.3, '#2a2024');
      }
    }
    stamp(pen, body);
  });
}

/** Creases across a wing that is not yet pumped up. */
function softFolds(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = 'rgba(40,24,30,.16)';
  ctx.lineWidth = 0.05;
  for (let k = 0; k < 5; k++) ctx.stroke(seg([0.2 + k * 0.15, -0.1], [0.24 + k * 0.16, 0.2], [0.2 + k * 0.17, 0.7]));
}

/** A bee from above, with its wings folded along its back. */
export function restingBee(pen: Hand, sp: BeeSpecies, x: number, y: number, size: number, turn: number): void {
  pen.at(x, y, size, turn, () => {
    standClear(pen, () => bee(pen, sp));
    for (const side of SIDES) {
      const wing: Point[] = [
        [0.08 * side, 0.3], [0.2 * side, 0.16], [0.27 * side, -0.22], [0.18 * side, -0.54], [0.1 * side, -0.36],
        [0.06 * side, 0],
      ];
      if (pen.ink) pen.tint(area(wing), '#cfd0c8', 0.3);
      pen.stroke(wing, 0.8, INK, 0.8, { closed: true });
      pen.stroke([[0.08 * side, 0.26], [0.15 * side, -0.05], [0.17 * side, -0.44]], 0.6, INK, 0.6);
    }
  });
}
