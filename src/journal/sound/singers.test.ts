import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAST } from '../art/species.ts';
import { hear, SINGERS } from './hear.ts';
import { type Around, singersHere } from './singers.ts';

const line = (name: string) => CAST.findIndex((sp) => sp.name === name);
const nobody: Around = { cast: CAST, here: [], peak: CAST.map(() => 0), day: 220, night: 0 };
const everybody: Around = { ...nobody, here: CAST.map((_, s) => s), peak: CAST.map(() => 0.01) };
const amount = (a: Around, kind: string) => singersHere(a).singers!.find((s) => s.kind === kind)!.amount;

test('crickets are in every meadow, the others only where they are', () => {
  for (const kind of SINGERS) {
    assert.equal(amount(nobody, kind) > 0, /cricket/.test(kind), kind);
    const all = amount(everybody, kind);
    assert.ok(all > 0 && all <= 1, kind);
  }
});

test('katydids and cicadas are heard where they live, seen or not', () => {
  const peak = CAST.map((sp) => (sp.name === 'Common True Katydid' ? 0.001 : 0));
  assert.ok(amount({ ...nobody, peak }, 'katydid') > 0);
  assert.equal(amount({ ...nobody, peak }, 'cicada'), 0);
  const leafBug = CAST.map((sp) => (sp.k === 'bug' ? 0.01 : 0));
  assert.equal(amount({ ...nobody, peak: leafBug }, 'katydid'), 0, 'a leaf-footed bug is no katydid');
});

test('more kinds of bees, more hum; an ant is no bee', () => {
  const bees = ['Common Eastern Bumble Bee', 'Brown-belted Bumble Bee', 'Eastern Carpenter Bee', 'Two-spotted Bumble Bee'].map(line);
  const hum = bees.map((_, n) => amount({ ...nobody, here: bees.slice(0, n + 1) }, 'bumblebee'));
  assert.deepEqual(hum.map((v) => Math.round(v * 3)), [1, 2, 3, 3]);
  assert.equal(amount({ ...nobody, here: [line('Black Carpenter Ant')] }, 'bumblebee'), 0);
  assert.equal(amount({ ...nobody, here: [line('Common True Katydid')] }, 'grasshopper'), 0);
});

test('the year runs on into the next: days wrap, and winter is silent but for the wind', () => {
  assert.equal(singersHere({ ...nobody, day: 365.4 }).day, 365);
  assert.equal(singersHere({ ...nobody, day: 365.6 }).day, 1);
  assert.equal(singersHere({ ...nobody, day: 424 }).day, 59);
  for (let day = 338; day <= 424; day++)
    for (const night of [0, 0.4, 1]) {
      const heard = hear(singersHere({ ...everybody, day, night }));
      for (const kind of SINGERS) assert.equal(heard[kind].a, 0, `${kind} on day ${day}`);
    }
  assert.ok(hear(singersHere({ ...everybody, night: 1 })).katydid.a > 0.3, 'and an August night is not');
});

test('each sings from its own side', () => {
  const pans = singersHere(everybody).singers!.map((s) => s.pan!);
  assert.equal(new Set(pans).size, pans.length);
  for (const p of pans) assert.ok(Math.abs(p) <= 0.7);
});
