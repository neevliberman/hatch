import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CAST } from '../art/species.ts';
import { howCounted, sayCount } from './counts.ts';

const row = (name: string) => CAST.find((s) => s.name === name)!.i;

test('a butterfly says whether it is falling, or that the counts cannot tell', () => {
  assert.equal(sayCount(row('Monarch')), 'Falling about 1.4% a year in the Midwest, 1992 to 2023.');
  assert.equal(sayCount(row('Common Wood-Nymph')), 'Falling about 5% a year in the Midwest, 1992 to 2023.');
  assert.equal(sayCount(row('Tiger Swallowtail')), 'Midwest counts, 1992 to 2023, can’t tell if it is falling.');
  assert.equal(sayCount(row('Orange Sulphur')), 'Falling about 1.6% a year in the Midwest, 1992 to 2023, counted together with Clouded Sulphur.');
  assert.match(howCounted(row('Tiger Swallowtail'))![1], /may still be falling/);
  assert.equal(howCounted(row('Monarch'))![0], 'Likely between −2.3% and −0.3% a year. Volunteers’ counts in five Midwest programs, 1992 to 2023: ');
});

test('only butterflies have one, and the Atlas says the same', () => {
  const atlas = JSON.parse(readFileSync(new URL('../../../public/atlas/species.json', import.meta.url), 'utf8')) as { family?: string; trend?: unknown[] }[];
  const counts = JSON.parse(readFileSync(new URL('./counts.json', import.meta.url), 'utf8')) as Record<string, unknown[]>;
  for (const { i, name } of CAST) {
    assert.deepEqual(counts[i], atlas[i]!.trend?.slice(1), name);
    assert.equal(sayCount(i) !== '', counts[i] !== undefined, name);
    if (counts[i]) assert.match(atlas[i]!.family!, /^(Papilionidae|Pieridae|Nymphalidae|Lycaenidae|Hesperiidae)$/, name);
  }
  assert.equal(Object.keys(counts).length, 37);
  assert.equal(howCounted(row('Luna Moth')), null);
});
