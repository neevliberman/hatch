import { ell, Pen, seg, smooth } from './pen.ts';

/** The sun in the corner of the meadow, or the crescent moon that replaces it at night. */
export function drawSun(night: boolean): HTMLCanvasElement {
  const pen = new Pen({ x: -1.5, y: -1.5, w: 3, h: 3 }, 220, true, 5);
  if (night) {
    const crescent = smooth([[0.2, 0.95], [-0.55, 0.7], [-0.9, 0], [-0.55, -0.7], [0.2, -0.95], [-0.2, -0.5], [-0.32, 0], [-0.2, 0.5]]);
    pen.wash(crescent, '#f4ecd0');
    pen.line(crescent, 3, '#f8f3e4');
    return pen.canvas;
  }
  // A pale glow, the disc, then its outline drawn twice.
  pen.wash(ell(0.05, 0, 1.02, 0.98), '#f7cf86', 0.55);
  pen.wash(ell(0, 0.03, 0.72, 0.72), '#f5b14e', 0.8);
  pen.line(ell(0, 0, 0.74, 0.72), 3);
  pen.line(ell(0.05, 0.03, 0.7, 0.72), 2);
  for (let k = 0; k < 13; k++) {
    const angle = k * 0.483 + 0.1;
    const from = 1 + pen.random() * 0.12;
    const to = from + 0.3;
    const bend = angle + 0.05;
    pen.line(seg([Math.cos(angle) * from, Math.sin(angle) * from], [Math.cos(bend) * to, Math.sin(bend) * to]), 2.6);
  }
  return pen.canvas;
}
