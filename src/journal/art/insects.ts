// The drawing kit: turns one line of CAST (species.ts) into pen drawings on canvas.
//
// Every insect is two pictures, the body and one wing side (the page mirrors it), so the page can hinge and flap them.
// Each can be drawn twice from the same strokes: in ink with watercolour, or in pencil (see pen.ts).
//
// Units: 1 = the length of one wing (winged) or half the body (others); x runs out from the body, y runs to the head.

import { ant, bee, beetle, bug, cicada, dragon, flyBody, hopper, hover, mantis, wasp } from './bodies.ts';
import { Pen } from './pen.ts';
import type { Species } from './species.ts';
import { clearWings, hasClearWings, scaledWings } from './wings.ts';

export interface InsectArt {
  body: Pen;
  /** The right-hand side, or null for insects drawn with their wings folded. */
  wing: Pen | null;
}

/** Draw the body of anything but a butterfly or moth. */
function drawBody(pen: Pen, sp: Exclude<Species, { k: 'fly' }>): void {
  switch (sp.k) {
    case 'bee': return bee(pen, sp);
    case 'wasp': return wasp(pen, sp);
    case 'ant': return ant(pen, sp);
    case 'hover': return hover(pen, sp);
    case 'beetle': return beetle(pen, sp);
    case 'bug': return bug(pen, sp);
    case 'cicada': return cicada(pen, sp);
    case 'dragon':
    case 'damsel': return dragon(pen, sp);
    case 'hopper': return hopper(pen, sp);
    case 'mantis': return mantis(pen, sp);
  }
}

/** One species in one medium: ink and colour, or pencil. */
export function drawInsect(sp: Species, ink: boolean): InsectArt {
  if (sp.k === 'fly') return { body: flyBody(sp, ink), wing: scaledWings(sp, ink) };
  const fromTheSide = sp.k === 'hopper' || sp.k === 'mantis';
  const box = fromTheSide ? { x: -1, y: -0.66, w: 2.02, h: 1.6 } : { x: -0.68, y: -0.98, w: 1.36, h: 1.98 };
  const body = new Pen(box, 380, ink, sp.i + 3);
  drawBody(body, sp);
  return { body, wing: hasClearWings(sp) ? clearWings(sp, ink) : null };
}
