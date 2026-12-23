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

test('a find keeps its place in the season, whichever year is on show', async () => {
  // the shipped map, with other finds: [where, who, chance, day counted from 1 January of the year on show]
  const withFinds = (year: number, days: number[], now: Date) =>
    Journal.open(async (path) => {
      const raw = Buffer.from(await site(path));
      const long = raw.readUInt32LE(4);
      const head = JSON.parse(raw.toString('utf8', 8, 8 + long));
      head.meta.year = year;
      head.meta.found = days.map((d) => [43, -89, 0, 10, d]);
      const text = Buffer.from(JSON.stringify(head));
      const json = Buffer.concat([text, Buffer.alloc(-text.length & 3, ' ')]);
      const start = Buffer.from(raw.subarray(0, 8));
      start.writeUInt32LE(json.length, 4);
      return bytes(new Uint8Array(Buffer.concat([start, json, raw.subarray(8 + long)])));
    }, now);
  // 5 March 2027, last year still on show: June's find, January's and Tuesday's
  let [june, january, tuesday] = (await withFinds(2026, [171, 385, 426], new Date(2027, 2, 5))).found;
  assert.deepEqual([june, january, tuesday].map((f) => [f!.day, f!.date]), [[171, 'Jun 20'], [385, 'Jan 20, 2027'], [61, 'Mar 2, 2027']]);
  assert.deepEqual([60, 61, 64].map(tuesday!.by), [false, true, true]);
  assert.ok(june!.by(64) && january!.by(64), 'both are behind us today');
  assert.deepEqual([120, 170, 171].map(june!.by), [false, false, true]);
  // in December nothing changes
  [june] = (await withFinds(2026, [171], new Date(2026, 11, 23))).found;
  assert.deepEqual([60, 170, 171, 400].map(june!.by), [false, false, true, true]);
  // once 2027 is on show, all of 2026 is known from its first day
  [june, january] = (await withFinds(2027, [171 - 365, 20], new Date(2027, 3, 20))).found;
  assert.deepEqual([june!.day, june!.date, june!.by(60)], [171, 'Jun 20, 2026', true]);
  assert.deepEqual([january!.day, january!.date, january!.by(60)], [385, 'Jan 20', true]);
  // 29 February counts as the 28th
  const [leap] = (await withFinds(2027, [425], new Date(2028, 2, 5))).found;
  assert.deepEqual([leap!.day, leap!.date], [424, 'Feb 29, 2028']);
  assert.deepEqual([60, 100, 423, 424].map(leap!.by), [true, false, false, true]);
  // and on that day itself the season is not over
  [june] = (await withFinds(2027, [171], new Date(2028, 1, 29))).found;
  assert.equal(june!.by(60), false);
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

test('after dark only what flies by night is in ink', async () => {
  const j = await Journal.open(site);
  const [day, night] = [new Float32Array(j.cells.length), new Float32Array(j.cells.length)];
  j.inkOn(190, false, day);
  j.inkOn(190, true, night);
  assert.ok(day.some((v) => v > 0.3) && night.every((v) => v === 0), 'until its file is here the night map is all pencil');
  await j.dark();
  j.inkOn(190, true, night);
  assert.ok(night.some((v) => v > 0.3), 'July nights are lit');
  assert.ok(Math.max(...j.weeksDark!.slice(24, 34)) > 5 * Math.max(...j.weeksDark!.slice(0, 8), 1e-9), 'a season of its own');
});
