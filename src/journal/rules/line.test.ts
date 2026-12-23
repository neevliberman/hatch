import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gain, isTap, seats, tapped } from './line.ts';

test('a slow finger moves the season day by day, a quick one takes it along', () => {
  assert.equal(gain(0), 0.3);
  assert.equal(gain(2), 1);
  assert.ok(gain(0.1) > gain(0.02));
});
test('a tap is short and still, and near the mark it means today', () => {
  assert.ok(isTap(3, 200) && !isTap(9, 200) && !isTap(0, 900));
  assert.equal(tapped(0.51, 0.5, 340), 0.5);
  assert.equal(tapped(0.6, 0.5, 340), 0.6);
});
test('the date and "today" never overlap, and stay on the line', () => {
  for (const end of [180, 260, 360, 900])
    for (let handle = 14; handle <= end; handle += 7)
      for (const mark of [20, end * 0.8, end - 14]) {
        const s = seats(handle, mark, 104, 62, end, false);
        assert.ok(s.date >= -6 && s.date + 104 <= end + 0.01, `date ${s.date} of ${end}`);
        assert.ok(s.today + 62 <= s.date || s.today >= s.date + 104, `today ${s.today}, date ${s.date}`);
        assert.ok(s.today >= 0 && s.today + 62 <= end, `today ${s.today} of ${end}, handle ${handle}, mark ${mark}`);
      }
});
