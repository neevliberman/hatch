// The far line of oaks and hedge, as one long strip that repeats along the horizon.
import { TREES_HIGH, TREES_WIDE } from './flora.ts';
import { rng, sheetOfPaper } from './pen.ts';

const W = TREES_WIDE;
const H = TREES_HIGH;

/** Trunks and twigs in red; leaves in green, densest in the middle of each crown; the crown's pen line in blue. */
export function treeLine(): HTMLCanvasElement {
  const sheet = (width: number) => {
    const canvas = sheetOfPaper(width, H);
    const g = canvas.getContext('2d', { alpha: false })!;
    g.fillRect(0, 0, width, H);
    g.globalCompositeOperation = 'lighter';
    return { canvas, g };
  };
  const edge = 100; // room for a crown that hangs over either end
  const { canvas: long, g } = sheet(W + 2 * edge);
  g.lineCap = 'round';
  const random = rng(77);
  const bough = (x: number, y: number, angle: number, length: number, order: number): void => {
    const toX = x + Math.cos(angle) * length;
    const toY = y - Math.sin(angle) * length;
    g.strokeStyle = `rgba(255,0,0,${0.35 + 0.1 * order})`;
    g.lineWidth = 0.6 + order * 0.75;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo((x + toX) / 2 + (random() - 0.5) * length * 0.3, (y + toY) / 2, toX, toY);
    g.stroke();
    if (order) for (let k = 0; k < 3; k++) bough(toX, toY, angle + (random() - 0.5) * 1.7, length * (0.55 + random() * 0.2), order - 1);
  };
  const foot = H - 4;
  for (let x = edge; x < W + edge; ) {
    const oak = random() < 0.5;
    const height = (oak ? 78 : 34) + random() * (oak ? 62 : 30);
    const width = height * (oak ? 0.62 : 0.8);
    bough(x, foot, Math.PI / 2 + (random() - 0.5) * 0.2, height * 0.36, 3);
    for (let k = 0; k < 15; k++) {
      const angle = random() * 7;
      const out = Math.sqrt(random());
      const cx = x + Math.cos(angle) * width * 0.42 * out;
      const cy = foot - height * 0.62 + Math.sin(angle) * height * 0.3 * out;
      const r = height * (0.12 + random() * 0.1);
      g.fillStyle = 'rgba(0,255,0,.34)';
      g.beginPath();
      g.ellipse(cx, cy, r * 1.2, r, 0, 0, 7);
      g.fill();
      if (cy < foot - height * 0.6 && random() < 0.8) {
        g.strokeStyle = 'rgba(0,0,255,.8)';
        g.lineWidth = 1.1;
        g.beginPath();
        g.arc(cx, cy, r, 3.5 + random() * 0.6, 5.4 + random() * 0.8);
        g.stroke();
      }
    }
    x += width * (random() < 0.16 ? 1.9 : 0.55 + random() * 0.45); // now and then a gap
  }
  // what hangs over one end comes in at the other, so the repeat has no seam
  const { canvas, g: tile } = sheet(W);
  for (const shift of [-W, 0, W]) tile.drawImage(long, shift - edge, 0);
  long.width = long.height = 0;
  return canvas;
}
