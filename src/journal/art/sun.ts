import { ell, Pen, type Point, seg, smooth } from './pen.ts';

/** The sun in the corner of the meadow, or by night the moon as it really stands: `phase` 0 new, 0.5 full, 1 new again; null for the
 *  sun. */
export function drawSun(phase: number | null): HTMLCanvasElement {
  const pen = new Pen({ x: -1.5, y: -1.5, w: 3, h: 3 }, 220, true, 5);
  if (phase !== null) drawMoon(pen, phase);
  else {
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
  }
  return pen.canvas;
}

const RADIUS = 0.9;
function drawMoon(pen: Pen, phase: number): void {
  // the whole disc, faintly, so that a new moon still has something to tap
  const disc = ell(0, 0, RADIUS, RADIUS);
  pen.wash(disc, '#3a4468', 0.55);
  pen.line(disc, 1.2, '#8d96b8', 0.7);
  if (Math.min(phase, 1 - phase) < 0.025) return;
  // A growing moon is lit from the right. The edge of the light is half an ellipse, seen from the side at the quarters.
  const side = phase < 0.5 ? 1 : -1;
  const edge = Math.cos(phase * 2 * Math.PI) * side;
  const arc = (width: number, k: number): Point => {
    const angle = (k / 12 - 0.5) * Math.PI;
    return [width * RADIUS * Math.cos(angle), RADIUS * Math.sin(angle)];
  };
  const rim = Array.from({ length: 13 }, (_, k) => arc(side, k));
  const shade = Array.from({ length: 11 }, (_, k) => arc(edge, 11 - k));
  const lit = smooth([...rim, ...shade]);
  pen.wash(lit, '#f4ecd0', 1.1);
  pen.clip(lit, () => {
    for (const [x, y, r] of [[-0.25, 0.3, 0.22], [0.2, 0.1, 0.16], [-0.1, -0.3, 0.2], [0.35, -0.35, 0.12]] as const) pen.wash(ell(x, y, r, r * 0.8), '#cfc6ae', 0.5);
  });
  pen.line(lit, 2, '#f8f3e4');
}
