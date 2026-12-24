import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { collected, type Evidence, factsOf, sentence } from './evidence.ts';

const SPECIES = new URL('../../../public/journal/exo/species/', import.meta.url);

test('every 3D insect says what it was drawn from, with links that lead somewhere safe', async () => {
  const index = JSON.parse(String(await readFile(new URL('../creature/exo/index.json', import.meta.url)))) as { folder: string; pass?: boolean }[];
  assert.equal((await readdir(SPECIES)).length, index.length);
  for (const { folder, pass } of index) {
    const e = JSON.parse(String(await readFile(new URL(`../${folder}evidence.json`, SPECIES))));
    assert.ok(e.specimen.credit && e.sex && e.form, folder);
    assert.equal(e.pass, pass, `${folder}: its check and the index disagree`);
    assert.ok(e.living.length >= 5, `${folder}: compared with too few living insects`);
    for (const p of e.parts) {
      assert.match(p.basis, /^(sourced|estimated|simplified)$/);
      if (p.basis === 'sourced') assert.ok(p.links?.length, `${folder}: ${p.what} is called sourced, with no source`);
    }
    for (const url of [e.specimen.record, ...e.living, ...e.parts.flatMap((p: { links?: string[] }) => p.links ?? [])]) if (url) assert.match(url, /^https:\/\//);
  }
});

test('its words read like the rest of the page', () => {
  assert.equal(collected('1961-03-29'), 'Mar 29, 1961');
  assert.equal(collected('1920-08'), 'Aug 1920');
  assert.equal(collected('1996-06-01/1996-06-30'), 'Jun 1996');
  assert.equal(collected('1950'), '1950');
  assert.equal(sentence('collected 12 March, greyish in colour.'), 'Collected March 12, grayish in color.');
  assert.equal(sentence('recolonises the north'), 'Recolonizes the north.');
});

test('only what was measured in the insect itself, or its genus, is spelled out', () => {
  const part = (level: 'species' | 'genus' | 'family', fact?: string) => ({ what: level, basis: 'sourced' as const, level, ...(fact && { fact }) });
  const e = { parts: [part('species', '8 mm'), part('species', 'none'), part('genus', '44 joints'), part('family', 'one pair'), part('genus')] } as unknown as Evidence;
  assert.deepEqual(factsOf(e).map((p) => p.fact), ['8 mm', '44 joints']);
  assert.equal(sentence('25 thousandths of a millimetre'), '25 thousandths of a millimeter.');
});
