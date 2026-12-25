import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAST } from '../art/species.ts';
import { matesOf, seatsOn } from './mates.ts';

const days = Array.from({ length: 52 }, (_, k) => 63 + 7 * k);
const line = (name: string) => CAST.findIndex((sp) => sp.name === name);

test('flies with: up to five, of the same half of the day and the same weeks, the largest first', () => {
  const monarch = line('Monarch');
  const spring = new Set(['Six-spotted Tiger Beetle', 'Spring Azure'].map(line));
  // everything flies in July, but for two of April
  const share = (s: number, d: number) => Math.max(0, 1 - Math.abs(d - (spring.has(s) ? 110 : 195)) / 40);
  const mates = matesOf(CAST, monarch, days, share, CAST.map(() => 0.1));
  assert.equal(mates.length, 5);
  assert.ok(!mates.includes(monarch) && mates.every((s) => !CAST[s]!.n && !spring.has(s)));
  assert.deepEqual(mates, [...mates].sort((a, b) => CAST[b]!.mm - CAST[a]!.mm));
  assert.ok(matesOf(CAST, line('Luna Moth'), days, share, CAST.map(() => 0.1)).every((s) => CAST[s]!.n));
  assert.deepEqual(matesOf(CAST, monarch, days, () => 0, CAST.map(() => 0)), []);
});

test('five plants to sit on, every day of the year', () => {
  for (let day = 60; day < 338; day++) {
    const seats = seatsOn(day);
    assert.equal(seats.length, 5);
    for (const s of seats) assert.match(s, /^[a-z]+[012]$/);
  }
});
