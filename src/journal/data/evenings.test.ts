import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { clockOf, EVENINGS, hoursOf, readSweeps } from './evenings.ts';

const file = (id: string, name: string) => readFile(new URL(`../../../public/radar/${id}/${name}`, import.meta.url));

test('every radar evening can be shown, and is the evening it says', async () => {
  for (const e of EVENINGS) {
    const s = readSweeps(JSON.parse(String(await file(e.id, 'meta.json'))), new Uint8Array(gunzipSync(await file(e.id, 'frames.bin.gz'))));
    assert.ok(s.frames.length > 10 && s.start < s.frames.length, e.id);
    assert.equal(Math.max(...s.amounts), 1);
    const [y, m, d] = e.id.split('-').slice(1).map(Number) as [number, number, number];
    const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'][m - 1];
    assert.match(clockOf(e, s, s.start), new RegExp(`^${month} ${d}, ${y}, \\d+:\\d[05] pm$`));
    const hours = hoursOf(e, s);
    assert.ok(hours.length >= 2, `${e.id}: only ${hours.length} hours on its line`);
    for (const [k, [h, at]] of hours.entries()) {
      assert.ok(h >= 1 && h <= 12 && at >= 0 && at <= s.times.length - 1);
      if (k) assert.ok(at > hours[k - 1]![1] && h === (hours[k - 1]![0] % 12) + 1);
      assert.match(clockOf(e, s, at), new RegExp(`, ${h}:00 `), 'the line and the clock agree');
    }
    // the hatch is within this radar's sight
    const km = Math.hypot((e.at[1] - s.lat) * 111, (e.at[0] - s.lng) * 111 * Math.cos((s.lat * Math.PI) / 180));
    assert.ok(km < s.first + s.step * s.gates, `${e.id}: ${km} km away`);
  }
});

test('a radar file cut short is an error, not half a picture', () => {
  const meta = { lat: 43, lon: -91, times: ['2014-07-21T02:00:00Z'], start: 0, polar: { rays: 4, gates: 4, gate_m: 250, first_m: 0 } };
  assert.equal(readSweeps(meta, new Uint8Array(8)).frames.length, 1);
  assert.throws(() => readSweeps(meta, new Uint8Array(7)), /cut short/);
});
