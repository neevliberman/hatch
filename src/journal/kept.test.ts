import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Kept } from './kept.ts';
import { xOf, zOf } from './rules/space.ts';
import { formFor, tellsYours, yourWords } from './rules/yours.ts';

const at = (lat: number, lng: number) => ({ x: xOf(lng), z: zOf(lat) });
const MADISON = at(43.0731, -89.4012);
const CHICAGO = at(41.88, -87.63);
const REACH = 0.36; // 25 miles
const DAY = new Date(2026, 11, 23, 23, 30);

/** A browser's storage and its tabs: a write in one tab is heard in the others. */
function browser(first: string | null = null) {
  let text = first;
  const tabs = new Set<EventTarget>();
  const b = {
    full: false,
    blocked: false,
    stored: () => JSON.parse(text ?? 'null') as unknown,
    put(value: string | null, from?: EventTarget, key: string | null = 'hatch') {
      text = value;
      for (const t of tabs) if (t !== from) t.dispatchEvent(Object.assign(new Event('storage'), { key, newValue: value }));
    },
    tab() {
      const self = new EventTarget();
      tabs.add(self);
      return new Kept(() => {
        if (b.blocked) throw new Error('SecurityError');
        return {
          getItem: () => text,
          setItem(_, value) {
            if (b.full) throw new Error('QuotaExceededError');
            b.put(value, self);
          },
        };
      }, self);
    },
  };
  return b;
}

test('what was seen is still there next time, within reach of the place', () => {
  const b = browser();
  const kept = b.tab();
  kept.toggle(7, MADISON, REACH, DAY);
  kept.home = MADISON;
  kept.lived = true;
  kept.met = true;
  const later = b.tab();
  assert.equal(later.mine(7, MADISON, REACH)?.on, '2026-12-23', 'the date where the visitor is');
  assert.equal(later.mine(7, CHICAGO, REACH), undefined);
  assert.equal(later.mine(8, MADISON, REACH), undefined);
  assert.equal(later.lived, true);
  assert.equal(later.met, true);
  assert.ok(Math.abs(later.home!.x - MADISON.x) < 0.01);
});

test('no doorstep is stored', () => {
  const b = browser('{"mine":[{"i":1,"lng":-89.401234,"lat":43.073456,"on":"2026-06-01"}]}');
  const kept = b.tab();
  kept.toggle(7, MADISON, REACH, DAY);
  kept.home = MADISON;
  assert.deepEqual(b.stored(), {
    mine: [
      { i: 1, lng: -89.4, lat: 43.07, on: '2026-06-01' },
      { i: 7, lng: -89.4, lat: 43.07, on: '2026-12-23' },
    ],
    home: [-89.4, 43.07],
  });
});

test('a second tap undoes the first, and only here', () => {
  const kept = browser().tab();
  kept.toggle(7, MADISON, REACH, DAY);
  kept.toggle(7, CHICAGO, REACH, DAY);
  kept.toggle(7, MADISON, REACH, DAY);
  assert.equal(kept.mine(7, MADISON, REACH), undefined);
  assert.equal(kept.all.length, 1);
});

test('odd contents are read as far as they make sense', () => {
  for (const text of ['', '{', 'null', '[]', '"x"', '3', '{"mine":4,"home":"x"}', '{"mine":[null,3,{"i":"7"},{"i":7,"lng":null,"lat":43}],"home":[1]}', '{"home":[-89,400]}']) {
    const kept = browser(text).tab();
    assert.deepEqual(kept.all, [], text);
    assert.equal(kept.home, null, text);
    assert.equal(kept.lived, false, text);
  }
  const some = browser('{"mine":[{"i":7,"lng":-89.4,"lat":43.07,"on":5},{"i":8}],"lived":true}').tab();
  assert.equal(some.mine(7, MADISON, REACH)?.on, '');
  assert.equal(some.lived, true);
});

test('blocked storage: the journal lasts for this visit', () => {
  const b = browser();
  b.blocked = true;
  const kept = b.tab();
  kept.toggle(7, MADISON, REACH, DAY);
  kept.home = CHICAGO;
  assert.ok(kept.mine(7, MADISON, REACH));
  assert.ok(kept.home);
});

test('full storage: nothing is lost, and all of it is stored once there is room', () => {
  const b = browser();
  const kept = b.tab();
  kept.toggle(1, MADISON, REACH, DAY);
  b.full = true;
  kept.toggle(2, MADISON, REACH, DAY);
  kept.toggle(1, MADISON, REACH, DAY);
  assert.deepEqual(kept.all.map((m) => m.i), [2]);
  b.full = false;
  kept.lived = true;
  assert.deepEqual(b.tab().all.map((m) => m.i), [2]);
});

test('two tabs: each hears the other, and neither overwrites it', () => {
  const b = browser();
  const [one, two] = [b.tab(), b.tab()];
  let heard = 0;
  two.watch(() => heard++);
  one.toggle(1, MADISON, REACH, DAY);
  assert.equal(heard, 1);
  assert.ok(two.mine(1, MADISON, REACH));
  two.toggle(2, MADISON, REACH, DAY);
  assert.deepEqual(one.all.map((m) => m.i), [1, 2]);
  two.toggle(1, MADISON, REACH, DAY);
  assert.deepEqual(one.all.map((m) => m.i), [2], 'an undo is an undo in every tab');
});

test('two tabs, one of which cannot store: it keeps its own through the other’s changes', () => {
  const b = browser();
  const [one, two] = [b.tab(), b.tab()];
  b.full = true;
  one.toggle(1, MADISON, REACH, DAY);
  b.full = false;
  two.toggle(2, MADISON, REACH, DAY);
  assert.deepEqual(one.all.map((m) => m.i), [2, 1]);
  b.put(null, undefined, null); // "clear site data"
  assert.deepEqual(two.all, []);
});

test('other keys are none of its business', () => {
  const b = browser();
  const kept = b.tab();
  let heard = 0;
  kept.watch(() => heard++);
  b.put(null, undefined, 'hatch-place');
  assert.equal(heard, 0);
  kept.lived = true;
  kept.lived = true;
  assert.equal(heard, 1, 'told once: it is set on every step of the season');
});

test('a find that went to be posted is remembered as such, and only that one', () => {
  const b = browser();
  const kept = b.tab();
  kept.toggle(7, MADISON, REACH, DAY);
  kept.toggle(7, CHICAGO, REACH, DAY);
  kept.send(7, MADISON, REACH);
  const later = b.tab();
  assert.equal(later.mine(7, MADISON, REACH)?.sent, 1);
  assert.equal(later.mine(7, CHICAGO, REACH)?.sent, undefined);
});

test('the card says when it was seen, and the form gets the insect and the day but no place', () => {
  assert.equal(yourWords({ on: '2026-12-23' }, true).seen, 'You saw it Dec 23. That would be a first here.');
  assert.equal(yourWords({ on: '' }, false).seen, 'You saw it here.');
  assert.notEqual(yourWords({ on: '', sent: 1 }, false).button, yourWords({ on: '' }, false).button);
  assert.equal(formFor(48662, '2026-12-23'), 'https://www.inaturalist.org/observations/new?taxon_id=48662&observed_on_string=2026-12-23');
  assert.equal(formFor(48662, ''), 'https://www.inaturalist.org/observations/new?taxon_id=48662');
});

test('between two places where it was seen, the nearer find is the one shown, posted and undone', () => {
  const b = browser();
  const kept = b.tab();
  kept.toggle(7, at(43, -89.6), REACH, new Date(2026, 5, 1));
  kept.toggle(7, at(43, -89), REACH, DAY);
  const between = at(43, -89.25);
  assert.equal(kept.mine(7, between, REACH)?.on, '2026-12-23');
  kept.send(7, between, REACH);
  assert.deepEqual(kept.all.map((m) => m.sent), [undefined, 1]);
  kept.toggle(7, between, REACH);
  assert.deepEqual(kept.all.map((m) => m.on), ['2026-06-01']);
});

test('the day it was seen says so, and leaves the other days their story', () => {
  assert.equal(tellsYours('2026-12-23', 2026, 357, true), true);
  assert.equal(tellsYours('2026-12-23', 2026, 340, true), false);
  assert.equal(tellsYours('2026-12-23', 2026, 191, false), true);
  assert.equal(tellsYours('', 2026, 191, true), false);
  assert.equal(tellsYours('2027-01-10', 2026, 375, true), true);
});

test('a guessed place stays a guess until the visitor chooses, and visits are counted in days', () => {
  const b = browser();
  const kept = b.tab();
  assert.equal(kept.visit(1000 * 864e5), null);
  assert.equal(kept.visit(1012 * 864e5), 12);
  kept.home = MADISON;
  kept.guessed = true;
  assert.equal(b.tab().guessed, true);
  kept.home = MADISON;
  assert.equal(kept.guessed, true);
  kept.home = CHICAGO;
  assert.equal(kept.guessed, false);
});

test('the waiting list and the searches are kept, in order, and a search can be taken back', () => {
  const b = browser();
  const kept = b.tab();
  kept.wait(60, true);
  kept.wait(0, true);
  kept.wait(60, true);
  assert.deepEqual(kept.awaited, [0, 60]);
  kept.wait(0, false);
  assert.deepEqual(b.tab().awaited, [60]);
  const one = { id: 205862, lng: -88.1, lat: 41.5, on: '2027-05-28', n: 50, found: false };
  kept.search(one);
  const undo = kept.search(one);
  assert.equal(b.tab().searches.length, 2);
  undo();
  assert.deepEqual(b.tab().searches, [one]);
});
