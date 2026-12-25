// A low willow through the year, with a buck moth's ring of eggs on one stem and a tent caterpillar's on another.
// Drawn by prototype/field-journal/draw/burin/buck.py.
import { ease } from '../rules/maths.ts';
import plan from './buck.json';
import { closeUp, type Scene } from './scene.ts';

const layer = plan.layer as unknown as Scene['layer'];
const size = plan.size as unknown as Scene['size'];
const own = [...Object.keys(layer).filter((n) => !n.startsWith('grass')), ...Object.keys(size)];

export const BUCK: Scene = {
  layer,
  size,
  from: Object.fromEntries(own.map((n) => [n, 'buck/'])),
  high: 2.72,
  eye: () => 0.41,
  paint(b) {
    const { day, lay, put, during } = b;
    const eggs = Math.max(ease(272, 292, day), 1 - ease(104, 122, day)); // laid in fall, hatched in spring
    const tent = Math.max(ease(170, 185, day), 1 - ease(96, 112, day));
    const leaves = during(104, 134, 286, 314);
    const small = [
      [-1.85, 0.08, 0.5, -1],
      [1.75, 0.1, 0.44, 1],
      [2.75, 0.05, 0.58, -1],
    ] as const;
    for (const [x, y, z, mirror] of small) {
      lay('willow', 0.42, z, [x, y], mirror);
      lay('willow-leaves', 0.42 * leaves, z, [x, y], mirror);
    }
    lay('willow-ground');
    lay('willow');
    put('ring', [-0.354, 0.445], eggs, 1, -0.38);
    put('tent', [0.448, 0.796], tent, 1, 0.32);
    lay('willow-leaves', leaves);
    const green = during(92, 122, 270, 300);
    lay('grass', green);
    lay('grass-dry', 1 - green);
    b.weather();
    const bare = Math.max(ease(306, 316, day), 1 - ease(102, 112, day));
    closeUp(b, 'ring-lens', [-0.48, -0.42], [-0.354, 0.445], [-0.5, 0.15], [-0.49, -0.08], bare, 0.8, 0.105);
    closeUp(b, 'tent-lens', [0.48, -0.42], [0.448, 0.796], [0.62, 0.3], [0.49, -0.08], bare, 0.8, 0.09);
  },
};
