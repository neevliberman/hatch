// The sun, or by night the moon as it really stands: the button that turns the day.
import { clamp, ease, lerp } from '../rules/maths.ts';

const SIZE = 184; // pixels; shown at a quarter of that
const TURN = 2 * Math.PI;
type Line = (t: number) => readonly [x: number, y: number];

/** `phase` 0 new, 0.5 full, 1 new again; null for the sun. */
export function drawSun(phase: number | null): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d')!;
  g.translate(SIZE / 2, SIZE / 2);
  if (phase === null) sun(g);
  else moon(g, phase);
  return canvas;
}

/** One stroke of the burin along a line, `wide` at each point of it. */
function stroke(g: CanvasRenderingContext2D, line: Line, wide: (t: number) => number, steps = 22): void {
  const there: [number, number][] = [];
  const back: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = line(t);
    const [u, v] = line(t + 0.01);
    const half = wide(t) / 2 / (Math.hypot(u - x, v - y) || 1);
    there.push([x - (v - y) * half, y + (u - x) * half]);
    back.unshift([x + (v - y) * half, y - (u - x) * half]);
  }
  g.beginPath();
  for (const [x, y] of [...there, ...back]) g.lineTo(x, y);
  g.fill();
}

const INK = '#3a2716';
function sun(g: CanvasRenderingContext2D): void {
  // one flat color and the pen, like the other two icons: twelve rays, long and short by turns
  g.fillStyle = INK;
  for (let k = 0; k < 12; k++) {
    const a = (k * TURN) / 12;
    const end = k % 2 ? 72 : 82;
    stroke(g, (t) => [lerp(52, end, t) * Math.cos(a), lerp(52, end, t) * Math.sin(a)], (t) => 7 * (1 - 0.75 * t));
  }
  g.beginPath();
  g.arc(0, 0, 39, 0, TURN);
  g.fillStyle = '#efc777';
  g.fill();
  g.strokeStyle = g.fillStyle = INK;
  g.lineWidth = 5.5;
  g.stroke();
  for (let k = 0; k < 4; k++) {
    const r = 33 - k * 6;
    stroke(g, (t) => [r * Math.cos(0.82 + (t * 2 - 1) * (1.15 - k * 0.16)), r * Math.sin(0.82 + (t * 2 - 1) * (1.15 - k * 0.16))], (t) => 3 * Math.sin(Math.PI * t), 40);
  }
}

const RADIUS = 58;
/** The dark plains: where, and how large, in radii. */
const SEAS = [[-0.32, -0.3, 0.3], [0.18, -0.36, 0.22], [0.34, -0.02, 0.2], [-0.45, 0.1, 0.22], [-0.1, 0.34, 0.13]] as const;
function moon(g: CanvasRenderingContext2D, phase: number): void {
  // a growing moon is lit from the right
  const from = { x: Math.sin(phase * TURN), z: -Math.cos(phase * TURN) };
  const lit = (x: number, y: number) => x * from.x + Math.sqrt(Math.max(0, 1 - x * x - y * y)) * from.z;
  g.save();
  g.beginPath();
  g.arc(0, 0, RADIUS, 0, TURN);
  g.fillStyle = '#2c365f';
  g.fill();
  g.clip();
  const picture = g.getImageData(0, 0, SIZE, SIZE);
  for (let j = 0; j < SIZE; j++)
    for (let i = 0; i < SIZE; i++) {
      const x = (i + 0.5 - SIZE / 2) / RADIUS;
      const y = (j + 0.5 - SIZE / 2) / RADIUS;
      if (x * x + y * y > 1) continue;
      const bright = ease(-0.02, 0.16, lit(x, y));
      const sea = SEAS.reduce((sum, [u, v, r]) => sum + 0.16 * (1 - ease(0.75, 1.1, Math.hypot(x - u, y - v) / r)), 0);
      [246 * (1 - sea), 238 * (1 - sea), 214 * (1 - sea * 0.8)].forEach((c, n) => {
        const at = 4 * (j * SIZE + i) + n;
        picture.data[at] = lerp(picture.data[at]!, c, bright);
      });
    }
  g.putImageData(picture, 0, 0);
  // lines curve round the ball; on the lit side they thin out and stop
  for (let k = -11; k <= 11; k++) {
    const y = k / 11.5;
    const half = Math.sqrt(1 - y * y);
    const line: Line = (t) => [RADIUS * half * (2 * t - 1), RADIUS * (y + 0.1 * (1 - (2 * t - 1) ** 2) * (1 - y * y))];
    const light = (t: number) => lit(line(t)[0] / RADIUS, line(t)[1] / RADIUS);
    g.fillStyle = 'rgba(44,40,58,.8)';
    stroke(g, line, (t) => (light(t) < 0 ? 0 : 2.6 * (1 - ease(0.02, 0.55, light(t)))), 44);
    g.fillStyle = 'rgba(148,162,206,.55)';
    stroke(g, line, (t) => (light(t) > 0 ? 0 : 1.1 + 0.8 * clamp(light(t) * (phase < 0.5 ? 1 : -1))), 44);
  }
  g.restore();
  g.strokeStyle = '#c9cfe4';
  g.lineWidth = lerp(5, 2, ease(0.03, 0.12, Math.min(phase, 1 - phase))); // a new moon is all rim
  g.beginPath();
  g.arc(0, 0, RADIUS, 0, TURN);
  g.stroke();
}
