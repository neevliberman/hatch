// Prairie dock, cut open, with the Silphium Borer Moth's year in it. Drawn by prototype/field-journal/draw/burin/plan.py.
import { ease } from '../rules/maths.ts';
import { closeUp, type Scene } from './scene.ts';
import plan from './silphium.json';

const FLOWERS = plan.flowers as unknown as readonly (readonly [number, number, number])[];

export const SILPHIUM: Scene = {
  layer: plan.layer as unknown as Scene['layer'],
  size: plan.size as unknown as Scene['size'],
  from: {},
  high: 2.46,
  // on the signs, up at the flowers, or down on the moth
  eye: (day) => 0.25 + 1.02 * ease(196, 210, day) * (1 - ease(238, 247, day)) + 0.14 * ease(238, 247, day),
  paint(b) {
    const { day, lay, put, during } = b;
    const dry = ease(262, 296, day);
    const up = ease(98, 146, day);
    const last = 1 - ease(98, 126, day); // last year's stalk
    const tall = ease(168, 208, day);
    const fallen = 1 - 0.5 * ease(300, 345, day);
    const plant = (at: readonly [number, number], size: number, alpha: number, mirror: number) => {
      if (day < 130) lay('stalk-dry', last * alpha, size * 0.96, at, mirror);
      if (tall > 0) {
        lay('stalk', alpha * (1 - dry), size * (0.35 + 0.65 * tall), at, mirror);
        lay('stalk-dry', alpha * dry, size, at, mirror);
      }
      if (up <= 0) return;
      const z = size * (0.18 + 0.82 * up);
      lay('leaves', alpha * (1 - dry) * Math.min(1, up * 4), z, at, mirror);
      lay('leaves-dry', alpha * dry * (1 - ease(318, 350, day)), z * fallen, at, mirror);
    };
    plant([-1.72, 0.1], 0.4, 0.42, -1);
    plant([1.62, 0.12], 0.46, 0.42, 1);
    plant([-2.75, 0.08], 0.52, 0.5, 1);
    plant([2.7, 0.06], 0.58, 0.5, -1);
    lay('ground');
    plant([0, 0], 1, 1, 1);
    const flowers = during(203, 211, 247, 259);
    FLOWERS.forEach(([x, y, wide], k) => put('flower', [x, y + 0.02], flowers, wide * 4 * (0.4 + 0.6 * flowers), k * 1.9));
    const sign = during(134, 142, 200, 214);
    lay('deadstalk', sign);
    put('dead', [-0.632, 0.327], sign);
    const green = during(92, 122, 270, 300);
    lay('grass', green);
    lay('grass-dry', 1 - green);
    lay('tunnel', during(138, 146, 300, 330));
    put('crumbs', [-0.2, 0.045], during(139, 147, 212, 226));
    put('young', [0.005, -0.33], during(139, 147, 180, 190), 0.95);
    put('grub', [0.005, -0.33], during(180, 190, 222, 229), 0.82);
    put('pupa', [0.34, -0.36], during(228, 235, 254, 260), 0.85);
    put('moth', [-0.42, 0.66], during(243, 250, 278, 286), 1, -0.5);
    b.weather();
    // a magnifying glass over the entry hole
    closeUp(b, 'lens', [0.6, -0.33], [-0.115, 0.055], [0.16, -0.02], [0.41, -0.18], during(140, 147, 200, 214), 0.98);
  },
};
