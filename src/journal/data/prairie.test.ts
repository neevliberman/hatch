import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAST as PRAIRIE } from '../../prairie/cast.ts';
import { CAST } from '../art/species.ts';
import { xOf, zOf } from '../rules/space.ts';
import { IN_PRAIRIE, prairieFor } from './prairie.ts';

const at = (lat: number, lng: number) => ({ x: xOf(lng), z: zOf(lat) });
test('both pages have these insects', () => {
  for (const [name, id] of Object.entries(IN_PRAIRIE)) {
    assert.ok(CAST.some((s) => s.name === name), name);
    assert.ok(PRAIRIE.some((k) => k.id === id && k.name.toLowerCase() === name.toLowerCase().replace('’', "'")), id);
  }
});
test('the prairie opens at the insect and the day, where its dates hold', () => {
  assert.equal(prairieFor('Monarch', at(41.88, -87.65), 205), 'prairie.html?insect=monarch&day=205');
  assert.equal(prairieFor('Monarch', at(41.88, -87.65), 380), 'prairie.html?insect=monarch&day=15'); // January, counted on from last March
  assert.equal(prairieFor('Monarch', at(46.8, -92.1), 205), null);
  assert.equal(prairieFor('Luna Moth', at(41.88, -87.65), 205), null);
});
