import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAST, SOURCES } from './cast.ts';
import { best, dayOf, fate, here, tally, verdict } from './rules.ts';
import { bestLine, goodWeeks, list, spoken, verdictLine } from './words.ts';

const kind = (id: string) => CAST.find((k) => k.id === id)!;
const on = (id: string, date: string, act: 'high' | 'low' | 'burn') => verdict(kind(id), dayOf(date), act);

test('dates', () => {
  assert.equal(dayOf('01-01'), 1);
  assert.equal(dayOf('03-01'), 60);
  assert.equal(dayOf('12-31'), 365);
});
test('the reach of each act', () => {
  assert.equal(fate('air', 'burn'), 'leaves');
  assert.equal(fate('litter', 'low'), 'safe');
  assert.equal(fate('litter', 'burn'), 'caught');
  assert.equal(fate('soil', 'burn'), 'safe');
});
test('the published advice comes out of the table', () => {
  assert.equal(on('monarch', '04-20', 'low'), 'away'); // mow before May or after 1 October (Monarch Joint Venture)
  assert.notEqual(on('monarch', '07-25', 'high'), 'none');
  assert.equal(on('borer', '08-30', 'burn'), 'none'); // burn August to mid-September, never in winter (Fish and Wildlife Service)
  assert.equal(on('borer', '01-15', 'burn'), 'all');
  assert.equal(on('borer', '07-10', 'low'), 'none'); // haying after late June does little harm
  assert.equal(on('brownbelted', '07-15', 'low'), 'all'); // 10 inches or higher over surface nests (rusty patched bumble bee guidance)
  assert.equal(on('brownbelted', '07-15', 'high'), 'none');
});
test('no day of the year is free for all of them, whatever is done', () => {
  for (const act of ['high', 'low', 'burn'] as const)
    for (let day = 1; day <= 365; day++) {
      const t = tally(day, act);
      assert.ok(t.all.length + t.some.length > 0, `${act} on day ${day}`);
      assert.equal(t.all.length + t.some.length + t.none.length + t.away.length, CAST.length);
    }
});
test('the table is whole', () => {
  assert.equal(CAST.length, 20);
  for (const k of CAST) {
    assert.ok(k.sources.length && k.sources.every((q) => SOURCES[q]), k.id);
    for (const s of k.stages) assert.equal(s.basis === 'photos', !!s.n, `${k.id}: ${s.is}`);
    if (!['monarch', 'paperwasp'].includes(k.id)) for (let d = 1; d <= 365; d++) assert.ok(here(k, d).length, `${k.id} is nowhere on day ${d}`);
  }
});
test('young are lost even when the adults fly off', () => {
  assert.equal(on('monarch', '07-24', 'high'), 'all');
  assert.equal(on('paperwasp', '07-24', 'burn'), 'none'); // only grown wasps are here
  assert.equal(on('paperwasp', '01-24', 'burn'), 'away');
});
test('the best weeks: nothing costs less, and they follow the insects a site has', () => {
  const high = best('high');
  assert.equal(`${spoken(high.from)} to ${spoken(high.to)}`, 'October 11 to May 11');
  assert.match(bestLine('high', high).text, /black swallowtail and viceroy/);
  assert.match(bestLine('burn', best('burn')).text, /^No time of year is good for a fire\. It kills all the young of at least twelve of them/);
  const monarch = [kind('monarch')];
  const only = best('high', monarch);
  assert.equal(only.cost, 0);
  assert.equal(tally(only.from, 'high', monarch).away.length, 1);
});
test('taking insects off the list never points to a summer fire', () => {
  const fewer = CAST.filter((k) => !['monarch', 'swallowtail', 'viceroy', 'grasshopper'].includes(k.id));
  assert.equal(goodWeeks(best('burn', fewer), fewer), null);
});
test('sentences', () => {
  assert.equal(verdictLine(dayOf('07-24'), 'high', [kind('monarch')]), 'On July 24, mowing at 10 inches would kill all the young of the monarch.');
  assert.equal(verdictLine(dayOf('07-24'), 'high', [kind('monarch'), kind('firefly')]), 'On July 24, mowing at 10 inches would kill all the young of the monarch.');
  assert.equal(verdictLine(dayOf('01-24'), 'high', [kind('monarch')]), 'On January 24, mowing at 10 inches would not reach the monarch.');
  assert.equal(verdictLine(dayOf('07-24'), 'high'), 'On July 24, mowing at 10 inches would kill all the young of seven of these 20 kinds.');
  assert.equal(list(['Isabella tiger moth', 'Monarch', "Peck's skipper"]), "the Isabella tiger moth, monarch and Peck's skipper");
  assert.equal(list(["Peck's skipper"]), "Peck's skipper");
});
