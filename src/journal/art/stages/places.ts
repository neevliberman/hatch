// Where the young live: the ground cut open, a hollow in it, still water, bark close up.

import { mix, type Point } from '../pen.ts';
import type { Hand } from './hand.ts';
import { area, INK, oval, SIDES } from './paths.ts';
import { grass } from './plants.ts';

/** The ground cut open, in leaf rather than snow. `y`: its surface. */
export function soil(pen: Hand, y: number): void {
  const root = '#dcc394';
  grass(pen, -0.44, 0.44, y - 0.01, 26, 0.16);
  const surface: Point[] = [
    [-0.5, y], [-0.3, y + 0.012], [-0.1, y - 0.006], [0.1, y + 0.01], [0.3, y - 0.004], [0.5, y + 0.006],
  ];
  const ground = area([
    ...surface, [0.5, y - 0.28], [0.44, y - 0.55], [0.26, y - 0.67], [0.02, y - 0.71], [-0.24, y - 0.68],
    [-0.43, y - 0.54], [-0.5, y - 0.26],
  ]);
  pen.clear(ground);
  pen.tint(ground, '#8f6b4a', 0.72);
  pen.clip(ground, () => {
    // The dark topsoil, crumbs, stones, then the roots of the grass.
    const topsoil = area([...surface, [0.55, y - 0.1], [0.2, y - 0.13], [-0.15, y - 0.09], [-0.55, y - 0.13]]);
    pen.tint(topsoil, '#54402f', 0.6);
    for (let k = 0; k < 60; k++) {
      const x = pen.jitter(0.5);
      const down = 0.06 + pen.random() * 0.62;
      const crumb = oval(x, y - down, pen.between(0.004, 0.01), pen.between(0.003, 0.006), pen.jitter(1));
      pen.dab(crumb, k % 3 ? '#5a4231' : '#d0b48c', 0.6);
    }
    for (const [x, down, r] of [
      [-0.4, 0.25, 0.032], [0.42, 0.36, 0.036], [-0.36, 0.52, 0.036], [0.33, 0.56, 0.026], [0.43, 0.15, 0.02],
    ] as const) {
      pen.ball(x, y - down, r * 1.3, r, '#b9aa98', { turn: pen.jitter(0.5), weight: 0.8 });
    }
    for (const x of [-0.42, -0.24, -0.02, 0.2, 0.38]) {
      const lean = pen.jitter(0.05);
      pen.stroke([[x, y], [x + lean, y - 0.09], [x + lean * 1.6, y - 0.2]], 0.8, root, 0.85);
      pen.stroke([[x + lean, y - 0.09], [x + lean + 0.04, y - 0.14]], 0.6, root, 0.8);
    }
  });
  for (let k = 0; k < 3; k++) pen.stroke(surface.map(([x, top]): Point => [x, top - k * 0.004]), 0.7, INK, 0.5);
}

/** A hollow in the soil. */
export function burrow(pen: Hand, x: number, y: number, rx: number, ry: number, turn = 0): void {
  const hollow = pen.ball(x, y, rx, ry, '#54402f', { turn, weight: 1.1, shade: 0, strength: 0.85 });
  pen.clip(hollow, () => {
    pen.mist(x, y + ry * 0.7, rx * 1.2, ry, '#1d1410', 0.6, true);
    // Scrapes along its floor.
    for (let k = 0; k < 5; k++) {
      const side = y - ry * (0.35 + k * 0.1);
      pen.stroke([[x - rx * 0.9, side], [x, y - ry * (0.84 + k * 0.05)], [x + rx * 0.9, side]], 0.5, '#c9a27a', 0.4);
    }
  });
}

/** Still water in summer: surface, weeds, mud. `top` is the height of the surface, `mud` that of the bottom. */
export function pond(pen: Hand, top: number, mud = -0.24): void {
  const water = area([
    [-0.5, top], [-0.2, top + 0.006], [0.2, top - 0.004], [0.5, top + 0.004], [0.51, 0], [0.45, -0.34], [0.26, -0.47],
    [-0.06, -0.5], [-0.36, -0.44], [-0.5, -0.2],
  ]);
  pen.tint(water, '#9cc0b4', 0.62);
  pen.clip(water, () => {
    pen.tint(area([[-0.6, 0.06], [0, 0.02], [0.6, 0.08], [0.6, -0.6], [-0.6, -0.6]]), '#5f8a80', 0.4);
    for (const [x, height, sway] of [
      [-0.43, 0.5, 0.05], [-0.33, 0.36, -0.04], [0.37, 0.44, 0.05], [0.45, 0.54, -0.04], [0.28, 0.26, 0.03],
    ] as const) {
      waterweed(pen, x, mud - 0.02, height, sway);
    }
    const bottom: Point[] = [
      [-0.6, mud - 0.02], [-0.3, mud + 0.02], [0, mud - 0.012], [0.3, mud + 0.024], [0.6, mud - 0.01], [0.6, -0.6],
      [-0.6, -0.6],
    ];
    const bed = area(bottom);
    pen.clear(bed);
    pen.tint(bed, '#84705a', 0.85);
    pen.stroke([
      [-0.5, mud - 0.01], [-0.3, mud + 0.02], [0, mud - 0.012], [0.3, mud + 0.024], [0.5, mud],
    ], 0.8, INK, 0.6);
    for (let k = 0; k < 60; k++) {
      const x = pen.jitter(0.5);
      const y = mud - 0.03 - pen.random() * 0.24;
      const crumb = oval(x, y, pen.between(0.005, 0.013), 0.004, pen.jitter(0.5));
      pen.dab(crumb, k % 3 ? '#4f4032' : '#bfa67e', 0.6);
    }
  });
  // Ripples on the surface.
  for (let k = 0; k < 9; k++) {
    const x = -0.46 + k * 0.11;
    const drop = (k % 3) * 0.008;
    pen.stroke([
      [x, top - 0.012 - drop], [x + 0.045, top - 0.005 - drop], [x + 0.09, top - 0.012 - drop],
    ], 0.7, '#4d7a80', 0.75);
  }
}

/** A stalk of waterweed with whorls of fine leaves. */
function waterweed(pen: Hand, x: number, y: number, height: number, sway: number): void {
  const at = (t: number): Point => [x + sway * Math.sin(t * 3), y + height * t];
  pen.stroke([at(0), at(0.35), at(0.7), at(1)], 1.1, '#56703a', 0.8);
  for (let k = 1; k < 11; k++) {
    for (const side of SIDES) {
      const length = 0.05 * (1.1 - k / 16);
      pen.hair(...at(k / 11), Math.PI / 2 - side * 1.05, length, k % 2 ? '#6d8a46' : '#8aa658', 0.9, side * 0.5);
    }
  }
}

/** Bark, close up, from `left` to `right`: columns of long plates, with a little lichen. */
export function bark(pen: Hand, left: number, right: number, colour = '#93806e'): void {
  const middle = (left + right) / 2;
  const trunk = area([
    [left, 0.47], [middle, 0.5], [right, 0.47], [right + 0.02, 0.15], [right - 0.01, -0.2], [right + 0.01, -0.47],
    [middle, -0.5], [left, -0.48], [left - 0.02, -0.1], [left + 0.01, 0.2],
  ]);
  pen.tint(trunk, colour, 0.66);
  pen.clip(trunk, () => {
    for (let k = 0; k < (right - left) / 0.075; k++) {
      let y = 0.58 + pen.jitter(0.05);
      while (y > -0.56) {
        const l = pen.between(0.16, 0.34);
        const w = pen.between(0.02, 0.032);
        const x = left + 0.04 + k * 0.078 + pen.jitter(0.008);
        const plate: Point[] = [
          [x, y], [x + w, y - l * 0.3], [x + w * 0.85, y - l * 0.75], [x, y - l], [x - w, y - l * 0.7],
          [x - w * 0.8, y - l * 0.25],
        ];
        pen.tint(area(plate), k % 2 ? mix(colour, '#fff4e0', 0.28) : mix(colour, '#4a3a34', 0.22), 0.55);
        pen.stroke(plate, 0.7, INK, 0.5, { closed: true });
        pen.stroke([[x + pen.jitter(0.01), y - l * 0.2], [x + pen.jitter(0.012), y - l * 0.7]], 0.5, INK, 0.35);
        y -= l + 0.01;
      }
    }
    for (let k = 0; k < 12; k++) {
      const lichen = oval(
        pen.between(left, right), pen.jitter(0.5), pen.between(0.01, 0.026), pen.between(0.008, 0.014),
      );
      pen.dab(lichen, k % 2 ? '#a9b48a' : '#c8cba8', 0.42);
    }
  });
}
