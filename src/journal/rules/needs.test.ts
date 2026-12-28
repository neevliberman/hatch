import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CAST } from '../art/species.ts';
import { Country } from '../data/needs.ts';
import { fromLink, makeStore, PLAIN, slugOf, toLink } from '../state.ts';
import { answer as told, type Around, FEW, firstNeed, inUse, looksOn, needsOf, nextGap, useOn } from './needs.ts';
import { xOf, zOf } from './space.ts';
import { makeStage, tableFor } from './stage.ts';

const n = needsOf(0)!;
const near = (looked: number, plants: number[], insect = 1): Around => ({ looked, plants, insect });
const answer = (...a: Parameters<typeof told>): string => Object.values(told(...a) ?? {}).join(' ');
const kinds = (day: number) => inUse(n, day).map((k) => n.plants[k]!.kind);

test('what the Monarch needs through the year', () => {
  assert.deepEqual(kinds(100), []);
  assert.deepEqual(kinds(150), ['milkweed']);
  assert.deepEqual(kinds(263), ['coneflower', 'goldenrod', 'aster'], 'on the way south it needs only nectar');
  assert.deepEqual(kinds(330), []);
  assert.deepEqual([150, 180, 240].map((d) => looksOn(n.plants[0]!, d)), ['milkleaf', 'milkweed', 'pods']);
  for (let d = 60; d <= 424; d++) for (const u of useOn(n, d)) assert.ok(u >= 0 && u <= 1);
  assert.ok(inUse(n, firstNeed(n)).length > 0);
});

test('the answer says what was photographed, never what is absent', () => {
  assert.match(answer(n, 'Monarch', 200, near(FEW - 1, [1, 1, 1, 1, 1])), /^Nobody can say\. Only 29 plant photos/);
  assert.match(answer(n, 'Monarch', 200, near(0, [0, 0, 0, 0, 0])), /^Nobody can say\. No plant photos/);
  assert.match(answer(n, 'Monarch', 150, near(1412, [0, 9, 9, 9, 9])), /^Not by.*No milkweed in 1,412 plant photos.*caterpillars eat nothing else/);
  assert.match(answer(n, 'Monarch', 263, near(500, [0, 1, 0, 0, 0])), /^It could, with fewer flowers\. No goldenrod or aster in 500/);
  assert.match(answer(n, 'Monarch', 263, near(500, [9, 0, 0, 0, 0])), /^Not by.*nothing for butterflies to drink/);
  assert.match(answer(n, 'Monarch', 200, near(500, [9, 0, 0, 0, 0])), /^It could, with fewer/, 'milkweed feeds both');
  assert.match(answer(n, 'Monarch', 150, near(500, [2, 0, 0, 0, 0], 0)), /^It could\. All photographed.*The Monarch has not\.$/);
  for (let d = 60; d <= 424; d++) for (const a of [near(5, [0, 0, 0, 0, 0]), near(50, [0, 0, 1, 0, 1]), near(50, [1, 1, 1, 1, 1])]) assert.doesNotMatch(answer(n, 'Monarch', d, a), /absent|missing|undefined/);
});

test('the next gap is later in the season, and not what is wanting already', () => {
  assert.deepEqual(nextGap(n, 180, near(100, [1, 1, 1, 0, 0])), { name: 'goldenrod', day: 200 });
  assert.equal(nextGap(n, 220, near(100, [1, 1, 1, 0, 1])), null);
  assert.equal(nextGap(n, 180, near(3, [0, 0, 0, 0, 0])), null, 'nobody has looked');
});

test('the counts around a place, alone and for the whole map at once', async () => {
  const b = await readFile(new URL('../../../public/journal/data/needs/0.bin', import.meta.url));
  const c = new Country(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, n);
  const N = c.across;
  const { one, two } = c.pictures();
  let agree = 0;
  for (const [lng, lat] of [[-87.65, 41.88], [-89.4, 43.07], [-91.86, 47.9], [-94.9, 42.1], [-87.9, 46.3], [-88.95, 39.84]] as const) {
    const at = { x: xOf(lng), z: zOf(lat) };
    const a = c.around(at);
    const k = Math.floor((at.z / 14.6 + 0.5) * N) * N + Math.floor((at.x / 14.6 + 0.5) * N);
    assert.deepEqual([one[4 * k], one[4 * k + 1], one[4 * k + 2], one[4 * k + 3], two[2 * k]].map((v) => v! > 0), a.plants.map((v) => v > 0));
    assert.equal(two[2 * k + 1] === 255, a.looked >= FEW);
    agree++;
  }
  assert.equal(agree, 6);
  const madison = c.around({ x: xOf(-89.4), z: zOf(43.07) });
  assert.ok(madison.plants[0]! > 500 && madison.insect > 100 && madison.looked > 20_000);
});

test('every plant has a place of its own, on any screen', () => {
  for (const [w, h] of [[395, 745], [320, 568], [844, 390], [1280, 800], [1920, 1080]] as const) {
    const at = tableFor(makeStage({ w, h }, 20).seats, kinds(245));
    assert.equal(at.size, Math.min(5, makeStage({ w, h }, 20).seats.filter((o) => o.on !== 'air').length), `${w} x ${h}`);
    assert.ok([...at.keys()].every((o) => o.on !== 'air'));
  }
});

test('the page keeps to one insect’s needs from the map to a meadow and back', () => {
  const store = makeStore({ ...PLAIN, day: 200, spot: null, leaf: 0 });
  store.set({ follow: 0, needs: 0 });
  store.set({ spot: { x: 0, z: 0 }, insect: null });
  assert.equal(store.get().needs, 0);
  store.set({ insect: 0 });
  assert.equal(store.get().needs, 0, 'its own portrait');
  store.set({ insect: 3 });
  assert.equal(store.get().needs, null, 'another insect');
  store.set({ needs: 0, insect: null });
  store.set({ spot: null });
  assert.equal(store.get().needs, null, 'the map of every insect');
  const slugs = CAST.map((s) => slugOf(s.name));
  store.set({ follow: 0, needs: 0 });
  assert.equal(fromLink(toLink(store.get(), 2026, slugs), slugs).needs, 0);
});
