import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CAST } from '../art/species.ts';
import { latOf, lngOf, xOf, zOf } from '../rules/space.ts';
import { openBox } from './box.ts';
import { countLately, Journal } from './journal.ts';

const bytes = (b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const site = async (path: string) => bytes(await readFile(new URL(`../../../public/journal/data/${path}`, import.meta.url)));

test('reads the bytes box.py writes', () => {
  // pipeline/journal/test_pack.py checks that box.py still writes exactly these
  const raw = Buffer.from(
    'SEoxCmAAAAB7Im1ldGEiOnsiYSI6IsOpIn0sImFycmF5cyI6eyJwIjpbInU4IiwwLDNdLCJkIjpbImQ4Iiw0LDNdLCJlIjpbImQxNiIsOCwzXSwiZiI6WyJ1MzIiLDE2LDFdfX0gICABAv8ABf0BABkQ8AAD/wAAcBEBAA==',
    'base64',
  );
  const box = openBox<{ a: string }>(bytes(raw));
  assert.equal(box.meta.a, 'é');
  assert.deepEqual([...box.u8('p')], [1, 2, 255]);
  assert.deepEqual([...box.u8('d')], [5, 2, 3]);
  assert.deepEqual([...box.u16('e')], [25, 809, 793]);
  assert.deepEqual([...box.u32('f')], [70000]);
  assert.throws(() => box.u8('nothing'));
  assert.throws(() => openBox(new ArrayBuffer(12)));
});

test('the shipped data and the drawn cast are the same list', async () => {
  const j = await Journal.open(site);
  assert.deepEqual(j.species.map((s) => s.row), CAST.map((s) => s.i));
  assert.ok(j.cells.length > 500);
});

test('a meadow in Chicago', async () => {
  const j = await Journal.open(site);
  const m = await j.meadow({ x: xOf(-87.65), z: zOf(41.88) });
  assert.ok(m.recorded > 500);
  assert.ok(m.likely.length > 3 && m.likely.every((o) => o.chance > 0 && o.chance <= 1 && o.name));
  const monarch = CAST.findIndex((s) => s.name === 'Monarch');
  assert.ok(countLately(m.seen[monarch]!, 240, j.meta.lately) > 10);
  assert.ok(m.share(monarch, 240) > m.share(monarch, 70));
  assert.ok(m.peak[monarch]! >= m.share(monarch, 240) - 1e-6);
  const all = await j.everywhere(monarch);
  assert.equal(all(m.cell, 213), m.share(monarch, 213));
});

test('every place people can land has its files', async () => {
  const j = await Journal.open(site);
  for (const c of j.cells.filter((_, k) => k % 40 === 0)) await j.meadow(c);
  const has = new Set(j.meta.squares);
  let landed = 0;
  for (let lat = 36; lat < 50; lat += 0.05)
    for (let lng = -98; lng < -79; lng += 0.05) {
      const p = j.landing(xOf(lng), zOf(lat));
      if (!p) continue;
      landed++;
      const [s, , w] = j.meta.box;
      const square = `${Math.floor((latOf(p.z) - s) / j.meta.side)}_${Math.floor((lngOf(p.x) - w) / j.meta.side)}`;
      assert.ok(has.has(square), `no file for ${lat.toFixed(2)}, ${lng.toFixed(2)}`);
    }
  assert.ok(landed > 10000);
  const dots = await j.dots(0);
  assert.equal(dots.day.length, dots.sp.length);
});
