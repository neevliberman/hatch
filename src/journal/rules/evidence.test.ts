import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CAST } from '../art/species.ts';
import { LOW, SIZES, YOUNG } from '../creature/sizes.ts';
import { byline, collected, type DrawnFrom, type Evidence, factsOf, sentence } from './evidence.ts';

const SPECIES = new URL('../../../public/journal/exo/species/', import.meta.url);

test('every 3D insect says what it was drawn from, with links that lead somewhere safe', async () => {
  const index = JSON.parse(String(await readFile(new URL('../creature/exo/index.json', import.meta.url)))) as { folder: string; latin: string; atlas: number | null; stage?: string; pass?: boolean }[];
  const rare = JSON.parse(String(await readFile(new URL('../../../public/journal/data/rare.json', import.meta.url)))) as { species: { latin: string }[] };
  const atRisk = new Set(rare.species.map((r) => r.latin));
  assert.ok(index.some((a) => atRisk.has(a.latin)));
  assert.equal((await readdir(SPECIES)).length, index.length);
  for (const { folder, latin, atlas, stage, pass } of index) {
    const text = String(await readFile(new URL(`../${folder}evidence.json`, SPECIES)));
    const e = JSON.parse(text);
    if (pass) assert.ok(stage ? Object.keys(YOUNG).length === index.filter((a) => a.stage).length : atlas! in SIZES && atlas! in LOW, `${folder} has no number in creature/sizes.ts, so it stays a drawing`);
    // The page of a photo leads to where the insect was seen: never for one at risk.
    if (atRisk.has(latin)) assert.doesNotMatch(text, /inaturalist\.org\/(observations|photos)|gbif\.org\/occurrence/, folder);
    assert.ok(e.specimen.credit && e.sex && e.form, folder);
    assert.equal(e.pass, pass, `${folder}: its check and the index disagree`);
    assert.ok((e.unlinked ?? e.living.length) >= 5, `${folder}: compared with too few living insects`);
    for (const p of e.parts) {
      assert.match(p.basis, /^(sourced|estimated|simplified)$/);
      if (p.basis === 'sourced' && !atRisk.has(latin)) assert.ok(p.links?.length, `${folder}: ${p.what} is called sourced, with no source`);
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

test('every drawing has a picture, and every picture says what it was drawn from', async () => {
  const json = async (path: string) => JSON.parse(String(await readFile(new URL(path, import.meta.url))));
  const { cuts, small } = (await json('../art/pictures.json')) as { cuts: Record<string, unknown>; small: Record<string, number> };
  const from = (await json('../../../public/journal/drawn/credits.json')) as Record<string, DrawnFrom>;
  const files = new Set(await readdir(new URL('../../../public/journal/drawn/', import.meta.url)));
  const solid = new Set(((await json('../creature/exo/index.json')) as { atlas: number | null }[]).map((a) => String(a.atlas)));
  const rare = new Set(((await json('../../../public/journal/data/rare.json')) as { species: { name: string }[] }).species.map((r) => r.name));
  const atRisk = new Set(CAST.filter((c) => rare.has(c.name)).map((c) => String(c.i)));
  assert.ok(atRisk.size > 0);
  for (const { i, name } of CAST) assert.ok(String(i) in cuts && String(i) in small, name);
  for (const id of Object.keys(cuts)) {
    assert.ok(files.has(`${id}.webp`), id);
    const d = from[id];
    assert.ok(d, `${id} has no credit`);
    if (!solid.has(id)) assert.ok(d.photos?.length || d.words || d.adult || d.own || d.credit || d.from_ === 'marks' || d.seen?.length, `${id} does not say what it was drawn from`);
    // The page of a photo leads to where the insect was seen: never for one at risk.
    for (const p of [...(d.photos ?? []), ...(d.seen ?? [])]) assert.match(p.link, atRisk.has(id.split('-')[0]!) ? /^$/ : /^https:\/\//, id);
  }
  assert.equal(byline({ who: '(c) Ann Lee, some rights reserved (CC BY)', lic: 'CC BY' }), 'Ann Lee, CC BY');
});
