import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frontOf, lay, lineOn, reaches } from './fronts.ts';
import type { Point } from './space.ts';
import { dueAt, nextUp, spread, standOn } from './waiting.ts';

const cells: Point[] = Array.from({ length: 20 * 14 }, (_, k) => ({ x: (k % 20) * 0.4 - 4, z: Math.floor(k / 20) * 0.4 - 2.6 }));
const days = Array.from({ length: 35 }, (_, k) => 60 + 8 * k);
const weeks = Array(52).fill(400) as number[];
/** arrives on day 120 in the south, and 12 days later for each map unit north */
const arrival = (c: Point) => 120 + (2.6 - c.z) * 12;
const wave = (cell: number, day: number) => 0.01 / (1 + Math.exp(-(day - arrival(cells[cell]!)) / 3)) * (day < arrival(cells[cell]!) + 30 ? 1 : 0.2);
const grid = lay(cells);
const front = frontOf(grid, wave, cells.length, days, weeks)!;

test('a front from the south is found, dated and drawn', () => {
  assert.ok(front.moves);
  assert.equal(front.from, 'south');
  assert.ok(front.levels.length >= 2 && front.levels.length <= 5);
  for (const spot of [{ x: 0, z: 0 }, { x: -2, z: 1.2 }]) assert.ok(Math.abs(reaches(front, grid, spot)! - arrival(spot)) < 5);
  assert.equal(reaches(front, grid, { x: 30, z: 0 }), null);
});
test('its line crosses the map where the front stands that day', () => {
  const lines = lineOn(front, grid, 150);
  assert.equal(lines.length, 1);
  const inner = lines[0]!.filter((p) => Math.abs(p.x) < 2.5);
  assert.ok(inner.length > 20);
  for (const p of inner) assert.ok(Math.abs(p.z - 0.1) < 0.45, `line at ${p.z}`);
});
test('an insect that is out everywhere at once has no line, and one hardly seen has no dates', () => {
  assert.equal(frontOf(grid, (_, d) => (d > 150 ? 0.01 : 0), cells.length, days, weeks)!.moves, false);
  assert.equal(frontOf(grid, (c, d) => (c < 9 ? wave(c, d) : 0), cells.length, days, weeks), null);
});

test('when a waited-for insect is due, and where it stands', () => {
  const due = dueAt((d) => (d > 150 && d < 200 ? 1 : 0), days, 141.6)!;
  assert.equal(due.at, 142);
  assert.ok(due.to >= 200);
  assert.equal(dueAt(() => 0, days, null), null);
  assert.equal(standOn(100, due, front), 'far');
  assert.equal(standOn(front.lo + 1, due, front), 'way');
  assert.equal(standOn(front.lo + 1, due, null), 'far');
  assert.equal(standOn(160, due, front), 'here');
  assert.equal(standOn(160, null, front), 'never');
  assert.equal(standOn(400, due, front), 'far');
});
test('the next one up, and in winter the first of spring', () => {
  const list = [{ s: 1, due: { at: 180, to: 200 } }, { s: 2, due: { at: 130, to: 150 } }, { s: 3, due: null }];
  assert.equal(nextUp(list, 100)?.s, 2);
  assert.equal(nextUp(list, 140)?.s, 1);
  assert.equal(nextUp(list, 190), null);
  assert.equal(nextUp(list, 360)?.s, 2);
});
test('insects on the season line lean apart and stay on it', () => {
  const p = spread([10, 12, 13, 300], 30, 320);
  assert.ok(p[0]! >= 14.9 && p[3]! <= 305.1);
  for (let k = 1; k < p.length; k++) assert.ok(p[k]! - p[k - 1]! > 29);
});
