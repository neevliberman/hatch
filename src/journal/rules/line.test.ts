import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gain, isTap, tapped } from './line.ts';

test('a slow finger moves the season day by day, a quick one takes it along', () => {
  assert.equal(gain(0), 0.3);
  assert.equal(gain(2), 1);
  assert.ok(gain(0.1) > gain(0.02));
});
test('a tap is short and still, and near the mark it means today', () => {
  assert.ok(isTap(3, 200) && !isTap(9, 200) && !isTap(0, 900));
  assert.equal(tapped(0.51, 0.5, 340), 0.5);
  assert.equal(tapped(0.6, 0.5, 340), 0.6);
});
