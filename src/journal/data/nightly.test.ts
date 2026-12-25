import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Nightly, sayScore, shiftTo } from './nightly.ts';

const file = (more: object = {}) => ({
  version: 1, kind: 'live', season: 2027, generated: '2027-05-17T19:00:05Z', as_of: '2027-05-14', forecast_through: '2027-05-21', backfill: false, stale_after_hours: 36,
  cells: ['a', 'b', 'c'], median: [[154, 180], [160, 190], null], lo: [[149], [152], null], hi: [[160], [171], null],
  species: { firefly: { median: [[170], null, null], lo: [[165], null, null], hi: [[180], null, null] }, 'japanese-beetle': { median: 'broken' } },
  ...more,
});
const evening = new Date('2027-05-17T23:00:00Z');

test('a forecast is read cell by cell, and a broken part costs only its own insect', () => {
  const f = new Nightly(file(), 3);
  assert.deepEqual(f.of(60)!.cells, [{ at: 154, from: 149, to: 160 }, { at: 160, from: 152, to: 171 }, null]);
  assert.equal(f.of(164)!.cells[0]!.at, 170);
  assert.equal(f.of(22), null);
  assert.equal(f.of(0), null);
  assert.throws(() => new Nightly(file(), 551));
  assert.throws(() => new Nightly({ ...file(), kind: 'replay' }, 3));
  assert.throws(() => new Nightly(null, 3));
});

test('it speaks for its own year, says when it is late, and when the season is over', () => {
  const f = new Nightly(file(), 3);
  const e = f.of(60)!.cells[0]!;
  assert.equal(f.speaks(new Date(2026, 11, 25)), false);
  assert.equal(f.speaks(evening), true);
  assert.equal(f.speaks(new Date(2028, 4, 1)), false);
  assert.equal(f.say(e, 'your area', 137, evening), 'Forecast for your area: Jun 3, likely May 29 to Jun 9.');
  assert.equal(f.say(e, 'your area', 170, evening), 'Forecast to reach your area on Jun 3, likely May 29 to Jun 9.');
  assert.equal(f.say(null, 'your area', 137, evening), 'Not expected in your area.');
  assert.match(f.say(e, 'your area', 139, new Date('2027-05-19T19:00:00Z')), /^No new forecast since May 17\. /);
  assert.equal(f.say(e, 'your area', 281, new Date(2027, 9, 8)), 'Season over. The forecast for your area was Jun 3.');
  // rebuilt after the season: old on purpose
  assert.equal(new Nightly(file({ backfill: true }), 3).late(new Date('2027-05-30T19:00:00Z')), false);
  assert.doesNotMatch(new Nightly(file({ forecast_through: '2027-05-14' }), 3).sayHow(60, null, true), /7-day/);
});

test('the score is told, worse than a calendar or not', () => {
  const card = (miss: number | null) => ({
    season: 2027, layers: { luna: { summary: { scored: miss === null ? 0 : 3, miss, calendar_miss: miss && 2.4 }, bands: [] } },
    seasons: [{ season: 2026, rehearsal: true, layers: { luna: { summary: { scored: 5, miss: 5.6, calendar_miss: 8.2 }, bands: [] } } }],
  });
  assert.equal(sayScore(60, card(3.5), 2027), 'So far this year it was 3.5 days off on average; average dates were 2.4 off.');
  assert.equal(sayScore(60, card(null), 2027), 'Tried on 2026, it was 5.6 days off on average; average dates were 8.2 off.');
  assert.equal(sayScore(22, card(1), 2027), 'Not scored yet.');
  assert.equal(sayScore(60, null, 2027), '');
});

test('average dates move to the forecast; an unknown cell goes with the others', () => {
  const part = new Nightly(file(), 3).of(60)!;
  assert.deepEqual(shiftTo(part, [150, undefined, 140]), [4, 4, 4]);
  assert.deepEqual(shiftTo({ cells: [150, 150, 150].map((at) => ({ at, from: at, to: at })) }, [146, 145, 250]), [4, 5, -16]); // the third by its second time of the year
});
