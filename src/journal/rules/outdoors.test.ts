// Run with `npm run unit`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dusk, falling, haze, leaves, low, moonPhase, skySeed, snowOn } from './outdoors.ts';
import { dayOf } from './season.ts';

const FIRST = 60;
const LAST = 424;

test('every amount stays between 0 and 1, and nothing jumps from one day to the next', () => {
  const all = (d: number) => [snowOn(d), low(d), leaves(d).out, ...leaves(d).colour, ...Object.values(falling(d, 1))];
  let before = all(FIRST);
  for (let d = FIRST; d <= LAST; d++) {
    const now = all(d);
    now.forEach((v, k) => {
      assert.ok(v >= 0 && v <= 1, `day ${d}: ${v}`);
      assert.ok(Math.abs(v - before[k]!) < 0.13, `day ${d}: ${before[k]} to ${v}`);
    });
    before = now;
  }
});

test('snow lies in winter, and 1 March takes up where 28 February left off', () => {
  assert.equal(snowOn(200), 0);
  assert.equal(snowOn(332), 0);
  assert.equal(snowOn(380), 1);
  assert.ok(Math.abs(snowOn(LAST) - snowOn(FIRST)) < 0.01);
});

test('the oaks: bare in April, green in July, russet in late October, almost bare in winter', () => {
  assert.equal(leaves(105).out, 0);
  const [r, g] = leaves(200).colour;
  assert.ok(leaves(200).out === 1 && g > r);
  const autumn = leaves(300);
  assert.ok(autumn.out > 0.5 && autumn.colour[0] > autumn.colour[1]);
  assert.ok(leaves(LAST).out > 0 && leaves(LAST).out < 0.1);
});

test('what is in the air has its own weeks, and fireflies only the night', () => {
  assert.deepEqual(falling(250, 1), { snow: 0, leaves: 0, floss: 0, fireflies: 0, rain: 0 });
  assert.equal(falling(380, 0).snow, 1);
  assert.ok(falling(305, 0).leaves > 0 && falling(305, 0).floss > 0 && falling(305, 0).snow === 0);
  assert.equal(falling(188, 0).fireflies, 0);
  assert.ok(falling(188, 1).fireflies > 0.7);
  assert.ok(falling(188, 1, 1).fireflies === 0 && falling(188, 0, 1).rain === 1, 'and not in the rain');
});

test('the moon, against new and full moons of four years', () => {
  const near = (year: number, month: number, date: number, phase: number) => {
    const off = Math.abs(moonPhase(year, dayOf(year, month, date)) - phase);
    assert.ok(Math.min(off, 1 - off) < 0.03, `${year}-${month}-${date}: ${moonPhase(year, dayOf(year, month, date))}`); // under a day
  };
  near(2024, 4, 8, 0); // these four are eclipses of the sun
  near(2026, 8, 12, 0);
  near(2027, 8, 2, 0);
  near(2044, 8, 22, 0);
  near(2025, 3, 13, 0.5); // and these of the moon, on the evening of the date
  near(2026, 3, 3, 0.5);
  near(2026, 8, 27, 0.5);
  // days past the new year are the next year's
  assert.ok(Math.abs(moonPhase(2026, 365 + 20) - moonPhase(2027, 20)) < 1e-9);
  assert.ok(moonPhase(2026, dayOf(2026, 1, 25)) < 0.5, 'a week after a new moon it is growing');
});

test('the horizon: paper by day, blue by night, fire between', () => {
  assert.deepEqual(haze(0), [0.965, 0.945, 0.905]);
  haze(1).forEach((v, k) => assert.ok(Math.abs(v - [0.213, 0.266, 0.45][k]!) < 1e-9));
  assert.ok(dusk(0) === 0 && dusk(1) === 0 && dusk(0.5) === 1);
  const [r, , b] = haze(0.5);
  assert.ok(r > b + 0.15);
});

test('each spot has one sky', () => {
  for (const p of [{ x: 0, z: 0 }, { x: -6, z: -6 }, { x: 5.1, z: 3.3 }]) assert.ok(skySeed(p) >= 0 && skySeed(p) < 6);
  assert.notEqual(skySeed({ x: 0, z: 0 }), skySeed({ x: 0.4, z: 0.1 }));
});
