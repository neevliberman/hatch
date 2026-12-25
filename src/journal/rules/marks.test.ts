import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comb, DRIES, Marks, radius, wet } from './marks.ts';

const gather = (photos: [x: number, z: number][], cell: number, unit: number, one = 1.5) => {
  const marks = new Marks();
  for (const [x, z] of photos) marks.add(x, z, 1, cell);
  marks.settle(cell, (n) => radius(n, cell / unit, one) * unit);
  return Array.from({ length: marks.count }, (_, k) => ({ x: marks.out[3 * k]!, z: marks.out[3 * k + 1]!, n: marks.out[3 * k + 2]! }));
};
/** the same numbers every time */
const noise = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;

test('every photo is in exactly one mark', () => {
  const r = noise(7);
  const photos = Array.from({ length: 3000 }, (): [number, number] => [r() * 12 - 6, r() * 12 - 6]);
  assert.equal(Math.round(gather(photos, 0.25, 0.02).reduce((n, m) => n + m.n, 0)), 3000); // more than the first buffer holds, too
});
test('marks of several photos never cover each other, however many are taken in one city', () => {
  const r = noise(3);
  const photos = Array.from({ length: 5000 }, (): [number, number] => [r() * r() * 2, r() * r() * 2]);
  const unit = 0.02;
  const cell = 0.3;
  const marks = gather(photos, cell, unit).filter((m) => m.n > 1);
  for (const a of marks)
    for (const b of marks)
      if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) / unit > (radius(a.n, cell / unit, 1.5) + radius(b.n, cell / unit, 1.5)) * 0.85);
});
test('a photo on its own stays where it was taken', () => {
  const [m] = gather([[1.234, -2.345]], 0.5, 0.02);
  assert.ok(Math.abs(m!.x - 1.234) < 1e-4 && Math.abs(m!.z + 2.345) < 1e-4);
});
test('more photos make a larger mark, and it stays within its cell', () => {
  let last = 0;
  for (const n of [0.2, 1, 2, 10, 100, 1000]) {
    const r = radius(n, 14, 1.5);
    assert.ok(r > last && r < 7);
    last = r;
  }
});
test('coming closer, cells halve, and never grow too small or too wide on the screen', () => {
  for (let unit = 0.0005; unit < 0.05; unit *= 1.07) {
    const cell = comb(unit);
    assert.ok(cell / unit >= 11 && cell / unit <= 23.5);
    assert.equal(comb(unit * 1.01, cell), cell); // a trembling finger changes nothing
  }
});
test('a photo lands, stays and dries', () => {
  assert.equal(wet(-1), 0);
  assert.equal(wet(5), 1);
  assert.ok(wet(18) > 0 && wet(18) < 1);
  assert.equal(wet(DRIES), 0);
});
