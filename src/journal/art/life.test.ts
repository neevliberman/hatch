// Run with `npm run unit`: plain Node, no browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIRST_DAY, hasLife, LAST_DAY, LIFE, lifeAt, type Moment, type Stage } from './life.ts';
import { CAST } from './species.ts';
import { drawStage, STAGES } from './stages.ts';

const lives = Object.entries(LIFE) as [name: string, moments: readonly Moment[]][];
const NOT_DRAWN_HERE: readonly Stage[] = ['adult', 'winter', 'away'];

test('every year is covered from March 1 to the end of February, in order', () => {
  assert.equal(lives.length, 16);
  for (const [name, moments] of lives) {
    assert.equal(moments[0]?.from, FIRST_DAY, name);
    moments.forEach(({ from }, i) => {
      assert.ok(i === 0 || from > moments[i - 1]!.from, `${name}: day ${from} is out of order`);
      assert.ok(from <= LAST_DAY, `${name}: day ${from} is past the end of the year`);
    });
    let index = 0;
    for (let day = FIRST_DAY; day <= LAST_DAY; day++) {
      if (moments[index + 1]?.from === day) index++;
      assert.deepEqual(lifeAt(name, day), { ...moments[index], index }, `${name}, day ${day}`);
    }
    assert.equal(index, moments.length - 1, `${name}: every moment has its days`);
  }
});

test('January and February belong to the winter before', () => {
  for (const [name] of lives) {
    for (let day = 1; day < FIRST_DAY; day++) assert.deepEqual(lifeAt(name, day), lifeAt(name, day + 365));
  }
  assert.equal(lifeAt('Monarch', 15)?.stage, 'away');
  // photographed before or after its usual dates: the closest part of its life here
  assert.match(lifeAt('Monarch', 131, true)!.say, /^Back from the South/);
  assert.equal(lifeAt('Monarch', 285, true)?.stage, 'adult');
});

test('every sentence is short, whole and plain', () => {
  for (const [name, moments] of lives) {
    for (const { say } of moments) {
      assert.ok(say.length <= 90, `${name}: ${say.length} characters: ${say}`);
      assert.match(say, /^[A-Z0-9].*[.!]$/, `${name}: ${say}`);
    }
  }
});

test('every stage named can be drawn, and every drawing is named', () => {
  for (const [name, moments] of lives) {
    assert.ok(hasLife(name));
    const drawn = Object.keys(STAGES[name]);
    const named = new Set(moments.map(({ stage }) => stage).filter((stage) => !NOT_DRAWN_HERE.includes(stage)));
    assert.deepEqual([...named].sort(), drawn.sort(), name);
  }
});

test('every name is one of the drawn species', () => {
  const names = new Set(CAST.map((sp) => sp.name));
  for (const [name] of lives) assert.ok(names.has(name), name);
});

test('no life and no drawing for one we do not know', () => {
  for (const name of ['Common Green Darner', 'constructor', '']) {
    assert.equal(lifeAt(name, 200), null);
    assert.equal(drawStage(name, 'egg'), null);
  }
  assert.equal(drawStage('Monarch', 'adult'), null, 'the wings are drawn elsewhere');
});
