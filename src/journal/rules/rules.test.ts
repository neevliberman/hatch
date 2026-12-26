// Run with `npm run unit`: plain Node, no browser, under a second.
import assert from 'node:assert/strict';
import { wakes } from './winter.ts';
import { test } from 'node:test';
import { CAST } from '../art/species.ts';
import { EVENINGS } from '../data/evenings.ts';
import { type AtRisk, isInSeason, sayAreas } from '../data/risk.ts';
import { TOWNS } from '../data/towns.ts';
import { fromLink, levelOf, makeStore, PLAIN, settleState, slugOf, type State, toLink } from '../state.ts';
import { TALL } from '../art/flora.ts';
import hours from '../art/hours.json' with { type: 'json' };
import { doing, lean } from './doing.ts';
import { awake, clockAt, darkness, DROWSY, evenHour, flashing, isMorning, summerTime, sunHeight, sunTimes, zone } from './hour.ts';
import { canFly } from './flight.ts';
import { headDown, homeOf, isAloft, isGrounded } from './home.ts';
import { bestDay, group, isOut, lineup, odds, shareOf } from './meadow.ts';
import { leanIn, news, runOn, townOf } from './opening.ts';
import { between, busyness, COLD, dateOf, dayFromIso, dayOf, FIRST_DAY, isoOf, LAST_DAY, pigment, todayIs } from './season.ts';
import { HOME, landing, latOf, lngOf, placeName, xOf, zOf } from './space.ts';
import { hold, makeStage, plantFor, seat } from './stage.ts';
import { fitDistance, phase, pose, R_MEADOW, restAt, zoomFocus } from './zoom.ts';

test('days and dates agree both ways, leap years included', () => {
  assert.equal(dateOf(2026, 1), 'Jan 1');
  assert.equal(dateOf(2026, 171), 'Jun 20');
  assert.equal(dayOf(2026, 6, 20), 171);
  assert.equal(dayOf(2028, 6, 20), 172);
  for (let d = 60; d <= 424; d++) assert.equal(dayFromIso(isoOf(2026, d)), d);
  assert.equal(dayFromIso('2026-02-31'), null);
  assert.equal(dayFromIso('June'), null);
  assert.equal(isoOf(2026, 370), '2027-01-05');
  assert.equal(dayFromIso('2026-01-05'), 370, 'January ends the season, whatever the year');
  assert.equal(todayIs(new Date(2026, 11, 23)), 357);
  assert.equal(todayIs(new Date(2028, 1, 29)), 424, 'a leap day is the last');
});

test('a value between two known days', () => {
  const days = [60, 68, 76];
  assert.deepEqual(between(days, 64), { index: 0, t: 0.5 });
  assert.equal(between(days, 10).index, 0);
  assert.equal(between(days, 400).index, 1, 'never reads past the last step');
});

test('the season has a colour and a pace on every day', () => {
  for (let d = 60; d <= 424; d++) for (const c of pigment(d)) assert.ok(c > 0 && c < 1);
  const weeks = Array.from({ length: 52 }, (_, w) => Math.max(0, 100 - 8 * Math.abs(w - 28)));
  assert.equal(busyness(weeks, 28 * 7), 1);
  assert.ok(busyness(weeks, 60) > 0, 'spring is never quite empty');
});

test('places', () => {
  assert.ok(Math.abs(lngOf(xOf(-87.65)) + 87.65) < 1e-9);
  assert.equal(latOf(zOf(41.88)), 41.88);
  assert.equal(placeName(TOWNS, xOf(-89.4), zOf(43.07)), 'near Madison, WI');
  assert.match(placeName(TOWNS, xOf(-89.4), zOf(43.07 + 15 / 69)), /^1[05] mi N of Madison, WI$|of /);
  const cells = [{ x: 0, z: 0 }];
  assert.deepEqual(landing(cells, 0.1, 0), { x: 0.1, z: 0 });
  assert.deepEqual(landing(cells, 0.4, 0), { x: 0, z: 0 }, 'just off the coast: the nearest cell');
  assert.equal(landing(cells, 0.6, 0), null);
});

const phone = { w: 390, h: 844 };
const screens = [phone, { w: 320, h: 568 }, { w: 360, h: 740 }, { w: 844, h: 390 }, { w: 667, h: 375 }, { w: 820, h: 1180 }, { w: 1440, h: 900 }, { w: 2560, h: 1440 }];

test('the zoom is one smooth line from map to portrait', () => {
  assert.equal(phase(30).tilt, 0);
  assert.equal(phase(0.3).tilt, 1);
  let was = pose(30, { x: 0, z: 0 }, { x: 1, z: 1 }, null, phone);
  for (let R = 30; R > 0.06; R *= 0.995) {
    const p = pose(R, { x: 1, z: 1 }, { x: 1, z: 1 }, { x: 0.2, y: 1.3, z: 0, distance: 0.06, high: 0 }, phone);
    assert.ok(p.y > 0, 'never underground');
    if (R < 29) assert.ok(Math.abs(p.y - was.y) < 0.02 * R + 0.01, `no jump at R=${R}`);
    was = p;
  }
});

test('a finished pinch goes on the way it was going', () => {
  assert.equal(restAt('map', 12, 1.4, 'map'), 'stay', 'the map rests anywhere');
  assert.equal(restAt('map', 3.3, 0.75, 'map'), 'meadow', 'in, from as close as the map goes, is down: one notch of a wheel is enough');
  assert.equal(restAt('map', 4.3, 0.98, 'map'), 'stay', 'a wobble there is not');
  assert.equal(restAt('map', 3.5, 0.5, 'map'), 'stay', 'nor is a zoom that only just gets there');
  assert.equal(restAt('meadow', 0.5, 1.5, 'meadow'), 'map', 'any pinch out of a meadow goes up');
  assert.equal(restAt('portrait', 0.3, 1.5, 'portrait'), 'meadow', 'and out of a portrait to its meadow');
  assert.equal(restAt('meadow', 1.5, 0.5, 'map'), 'meadow');
  assert.equal(restAt('meadow', R_MEADOW, 1.01, 'meadow'), 'meadow', 'a wobble changes nothing');
});

test('zooming keeps the ground under the fingers', () => {
  const under = { x: 2, z: 1 };
  const f = zoomFocus({ x: 0, z: 0 }, 20, 10, under, 30, HOME);
  assert.ok(Math.abs((under.x - f.x) / 10 - under.x / 20) < 1e-9);
  assert.ok(screens.every((s) => fitDistance(s) > 6));
});

test('insects and their names never overlap, on any screen, in any season', () => {
  for (const s of screens) {
    const stage = makeStage(s, 18);
    const { seats, room, px } = stage;
    const at = `${s.w}x${s.h}`;
    assert.equal(room.fliers + room.crawlers, seats.length);
    assert.ok(room.fliers >= 1 && room.crawlers >= 1, at);
    for (const day of [75, 105, 140, 196, 255, 300, 330])
      for (let leaf = 0; leaf < 3; leaf++) {
        const placed = seats.map((o, n) => {
          const [x, y] = stage.slot(o);
          if (o.on === 'air') return { o, x: x * px, y: y * px };
          const { kind, variant } = plantFor(day, leaf, n, o.on, null);
          const h = hold(kind, variant, 1, y, stage.floor, o.on, stage.size);
          assert.ok(h.y <= y + 1e-9 && h.y > stage.floor && h.base <= stage.floor + 0.02, `${at} day ${day}: ${kind} holds its insect up from the caption`);
          return { o, x: x * px, y: h.y * px };
        });
        for (const [k, a] of placed.entries()) {
          assert.ok(Math.abs(a.x) + Math.min(a.o.label, 100) / 2 <= s.w / 2 + 1, `${at}: off the side`);
          for (const b of placed.slice(k + 1)) {
            const apart = Math.abs(a.x - b.x) >= (a.o.label + b.o.label) / 2 - 1 || Math.abs(a.y - b.y) >= 44 || Math.abs(a.x - b.x) >= Math.max(a.o.label, b.o.label) / 2 + 12;
            assert.ok(apart, `${at} day ${day}: ${JSON.stringify([a, b])}`);
          }
        }
      }
  }
});

test('everyone gets a seat, and the one that suits', () => {
  const { seats, room } = makeStage({ w: 395, h: 745 }, 18);
  const named = (n: string) => CAST.find((o) => o.name === n)!;
  const got = seat(['Common Eastern Bumble Bee', 'Blue Dasher', 'Monarch', 'Red Milkweed Beetle'].map(named), seats);
  assert.deepEqual(got.map((o) => o?.on), ['tall', 'tall', 'air', 'low'], 'a Blue Dasher on a stalk');
  const all = seat(CAST.filter((o) => isAloft(o)).slice(0, room.fliers + 2), seats);
  assert.equal(new Set(all.filter(Boolean)).size, room.fliers, 'one each, and those left over get none');
  assert.equal(plantFor(196, 0, 3, 'low', named('Red Milkweed Beetle')).kind, 'milkweed');
  assert.equal(plantFor(200, 0, 3, 'low', named('Green-striped Grasshopper')).kind, 'grass');
  for (let day = 60; day <= 337; day += 7) for (const on of ['tall', 'low'] as const) assert.ok(plantFor(day, 1, 2, on, null).kind);
});

test('each insect rests where its kind does', () => {
  const named = (n: string) => CAST.find((o) => o.name === n)!;
  const at = (n: string, day: number) => homeOf(named(n), day);
  assert.deepEqual(at('Locust Borer', 250), { at: 'flower', plant: 'goldenrod' });
  assert.deepEqual(at('Two-spotted Bumble Bee', 195), { at: 'flower', plant: 'bergamot' });
  assert.deepEqual(at('Red Milkweed Beetle', 180), { at: 'milkleaf', plant: 'milkweed' });
  assert.deepEqual(homeOf(named('Six-spotted Tiger Beetle'), 140, 0, 'low'), { at: 'ground', plant: 'earth' });
  assert.equal(at('Six-spotted Tiger Beetle', 140).plant, 'snag', 'no soil up in the air');
  assert.notEqual(at('Eastern Pondhawk', 200).at, 'ground');
  assert.deepEqual(homeOf(named('Swamp Milkweed Leaf Beetle'), 135, 0, 'low'), { at: 'milkleaf', plant: 'stalks' });
  for (const sp of CAST) for (let day = 60; day <= 337; day += 7) assert.ok(TALL[homeOf(sp, day).plant] >= 0.6, `${sp.name}, day ${day}: up among the tall ones, clear of the names in front`);
  assert.deepEqual(at('White-spotted Sawyer', 190), { at: 'bark', plant: 'pine' });
  assert.deepEqual(at('White Underwing', 210), { at: 'bark', plant: 'birch' });
  assert.deepEqual(at('Hackberry Emperor', 190), { at: 'bark', plant: 'hackberry' });
  assert.equal(at('Halloween Pennant', 190).at, 'stem');
  assert.equal(at('Monarch', 270).at, 'flower');
  assert.notEqual(at('Green Stink Bug', 80).at, 'treeleaf', 'nothing is in leaf in March');
  assert.ok(headDown(named('Hackberry Emperor')) && !headDown(named('Luna Moth')));
  assert.ok(isGrounded(named('Common Whitetail')) && !isAloft(named('Common Whitetail')));
  const flowers = new Set(CAST.flatMap((sp) => Array.from({ length: 52 }, (_, w) => homeOf(sp, 60 + w * 7)).filter((h) => h.at === 'flower').map((h) => h.plant)));
  assert.ok(flowers.size > 9, 'and they do not all share one flower');
  for (const sp of CAST) for (let day = 60; day <= 337; day += 11) for (let n = 0; n < 4; n++) for (const on of ['tall', 'low'] as const) {
    const home = homeOf(sp, day, n, on);
    assert.deepEqual(homeOf(sp, day, n + 1, on, home.plant).plant, home.plant, `${sp.name}, day ${day}: what stands there will do`);
  }
});

test('who is out: nobody missing, nobody twice, firsts first', () => {
  const outlook = CAST.map((_, s) => ({ s, now: 0.001 + (s % 17) * 0.001, peak: 0.02 }));
  const firsts = new Map([[3, 0.9], [5, 0.2]]);
  const run = (busy: number, night = false) => lineup({ cast: CAST, outlook, night, busy, firsts, room: { fliers: 6, crawlers: 4 } });
  const all = run(1);
  const here = [...all.fliers, ...all.crawlers];
  assert.equal(new Set(here).size, here.length);
  const due = outlook.filter((o) => o.now > 0.12 * o.peak && !CAST[o.s]!.n);
  assert.deepEqual([...here].sort((a, b) => a - b), due.map((o) => o.s).sort((a, b) => a - b));
  assert.ok(all.fliers.every((s) => isAloft(CAST[s]!)) && !all.crawlers.some((s) => isAloft(CAST[s]!)));
  for (const [s] of firsts) if (due.some((o) => o.s === s) && isAloft(CAST[s]!)) assert.ok(all.fliers.indexOf(s) < 2);
  assert.ok(run(0.3).fliers.length < all.fliers.length, 'fewer in a quiet week');
  assert.ok(run(1, true).fliers.every((s) => CAST[s]!.n));
  assert.ok(new Set(all.fliers.slice(0, 6).map((s) => group(CAST[s]!))).size > 2, 'the first screen is a mix');
  assert.deepEqual(lineup({ cast: CAST, outlook: [], night: false, busy: 1, firsts, room: { fliers: 6, crawlers: 4 } }), { fliers: [], crawlers: [] });
});

test('out, and at its best', () => {
  assert.ok(isOut({ s: 0, now: 0.01, peak: 0.02 }));
  assert.ok(!isOut({ s: 0, now: 0.001, peak: 0.02 }), 'the tail of its season is not its season');
  assert.ok(!isOut({ s: 0, now: 0.0001, peak: 0.0001 }), 'too rare to say');
  const days = [60, 130, 200, 270];
  const even = Array.from({ length: 53 }, () => 1);
  assert.equal(bestDay((d) => (d === 200 ? 0.02 : 0.01), days, even), 200);
  const spring = even.map((_, w) => (w < 20 ? 0.1 : 1));
  assert.equal(bestDay((d) => (d === 130 ? 0.05 : 0.01), days, spring), 200, 'a big share of very few photos is few photos');
  assert.equal(bestDay(() => 0, days, even), 0);
});

test('chances in words', () => {
  assert.equal(odds(0.97), 'almost certain');
  assert.equal(odds(0.32), 'about 3 in 10');
  assert.equal(odds(0.05), 'about 1 in 20');
  assert.equal(shareOf(0), 0);
  assert.ok(Math.abs(shareOf(255) - 1) < 1e-9);
});

const base: State = { ...PLAIN, day: 171, spot: null, leaf: 0 };
const slugs = CAST.map((s) => slugOf(s.name));

test('one state: impossible pages cannot be asked for', () => {
  const store = makeStore({ ...base, insect: 4, night: true });
  assert.equal(levelOf(store.get()), 'map');
  store.set({ spot: { x: 0, z: 0 }, insect: 4 });
  assert.equal(levelOf(store.get()), 'portrait');
  store.set({ spot: null });
  assert.deepEqual(store.get(), { ...base, night: true }, 'night comes along to the map');
  store.set({ evening: EVENINGS[0]!.id });
  store.set({ follow: 3 });
  assert.equal(store.get().evening, null, 'one insect or one evening');
  store.set({ follow: null, evening: EVENINGS[0]!.id });
  store.set({ night: false });
  assert.equal(store.get().evening, null, 'by day there is no evening');
  store.set({ spot: { x: 0, z: 0 }, mates: true });
  assert.equal(store.get().mates, false, 'nobody flies with nobody');
  store.set({ insect: 4 });
  store.set({ mates: true });
  assert.equal(store.get().mates, true);
  store.set({ spot: null, waiting: true });
  assert.ok(store.get().waiting && !store.get().mates);
  store.set({ risk: 2, guide: 5 });
  assert.equal(store.get().waiting, false, 'one thing on the map at a time');
  store.set({ night: true });
  assert.deepEqual([store.get().risk, store.get().guide], [2, 5], 'the guide can be read at night');
  store.set({ guide: null });
  assert.equal(store.get().risk, null, 'the map of areas is for the day');
  store.set({ night: false, day: 999 });
  assert.equal(store.get().day, LAST_DAY);
});

test('listeners hear every change in order, also one made by a listener', () => {
  const store = makeStore(base);
  const heard: string[] = [];
  store.watch((now) => {
    if (now.day === 180) store.set({ day: 190 });
  });
  store.watch((now, was) => heard.push(`${was.day}>${now.day}`));
  store.set({ day: 180 });
  store.set({ day: 190 });
  assert.deepEqual(heard, ['171>180', '180>190']);
});

test('a link reopens the same page', () => {
  assert.equal(new Set(slugs).size, slugs.length, 'every species has its own short name');
  const s: State = { ...base, spot: { x: xOf(-89.4), z: zOf(43.07) }, insect: 7, night: true };
  const link = toLink(s, 2026, slugs);
  const back = { ...base, ...fromLink(link, slugs) };
  assert.equal(toLink(back, 2026, slugs), link);
  assert.match(link, /^\?at=43\.07,-89\.40&date=2026-06-20&night=1&insect=/);
  assert.deepEqual(fromLink('?at=here&date=never&insect=dragon&night=no&evening=never', slugs), {});
  assert.equal(fromLink('?tree=beetles', slugs).tree, 'beetles');
  assert.equal(fromLink('?tree=<b>', slugs).tree, undefined);
  const night = { ...base, night: true, evening: EVENINGS[1]!.id };
  assert.deepEqual({ ...base, ...fromLink(toLink(night, 2026, slugs), slugs) }, night);
  assert.equal(fromLink(`?evening=${night.evening}`, slugs).night, true, 'an evening is always at night');
});

test('the opening ends where it should, for a first and a later visit', () => {
  const plan = { back: false, at: { x: 0, z: 0 }, guessed: true, best: 188, fire: true, from: 357 };
  assert.deepEqual([leanIn(0, plan).day, leanIn(0, plan).drawn], [FIRST_DAY, 0]);
  const end = leanIn(4.8, plan);
  assert.ok(end.done && end.dusk && end.drawn === 1 && end.day === 188);
  assert.equal(leanIn(1, { ...plan, back: true }).day, 357);
  assert.deepEqual(runOn(3.1, 188, 357), { day: 357, done: true });
  assert.equal(townOf('America/Indiana/Knox'), 'Indianapolis, IN');
  assert.equal(townOf('Europe/Paris'), 'Madison, WI');
  for (const zone of ['America/Detroit', 'America/New_York', 'America/Chicago', 'UTC', 'America/Indiana/Knox']) assert.ok(TOWNS.some(([name]) => name === townOf(zone)), zone);
});

test('what is new since the last visit', () => {
  const o = { names: ['A', 'B', 'C'], seen: [[100, 210], [205], [208]], from: 200, today: 212, cold: COLD, year: 2026, spring: 'Butterflies in 9 weeks.' };
  assert.equal(news(o), 'Since Jul 19, first photos of the year nearby: C and B.');
  assert.equal(news({ ...o, seen: [[100, 210], [], []] }), 'Since Jul 19: 1 new photo nearby.');
  assert.equal(news({ ...o, seen: [[100], [], []] }), '');
  assert.equal(news({ ...o, seen: [], from: 330, today: 350 }), 'Winter began since your last visit. Butterflies in 9 weeks.');
  assert.equal(news({ ...o, seen: [], from: 345, today: 350 }), 'Butterflies in 9 weeks.');
});

test('at-risk areas: only by day on the whole map, and never said to be lived in', () => {
  const s: State = { ...PLAIN, day: 200, spot: null, leaf: 0, risk: 3 };
  assert.equal(settleState(s).risk, 3);
  for (const other of [{ spot: { x: 0, z: 0 } }, { follow: 1 }, { night: true }]) assert.equal(settleState({ ...s, ...other }).risk, null);
  const o: AtRisk = { id: 1, name: 'X', latin: 'X y', months: [6, 9, 10], areas: [[-89.6, 40.7, 2009], [-89.4, 43.1, 0]] };
  assert.equal(sayAreas(o, TOWNS, null), 'At risk. 2 areas to search, Jun, Sep and Oct.');
  assert.equal(sayAreas({ ...o, months: [7, 8, 9] }, TOWNS, null), 'At risk. 2 areas to search, Jul to Sep.');
  assert.equal(sayAreas(o, TOWNS, 0), 'Near Peoria, IL. Last record: 2009.');
  assert.equal(sayAreas(o, TOWNS, 1), 'Near Madison, WI. No record yet.');
  assert.equal(sayAreas({ ...o, areas: [[-93.3, 45.9, 0]] }, TOWNS, 0), '50 mi NE of St. Cloud, MN. No record yet.');
  assert.ok(isInSeason(o, 171) && !isInSeason(o, 200));
});

test('an insect with a life story is out when that says so, not when people photograph its egg case', () => {
  const days = [60, 67, 141, 200];
  const weeks = Array<number>(48).fill(1);
  const always = () => 1;
  assert.equal(wakes('Chinese Mantis', 0, always, days, weeks), 141);
  assert.equal(wakes('Monarch', 0, always, days, weeks), 132);
  assert.equal(wakes('Pearl Crescent', 0, (_, d) => (d > 100 ? 1 : 0), days, weeks), 141);
});

test('the sun over the meadow keeps the true hours of the place and the day', () => {
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.12, `${a} is not ${b}`);
  // published almanac times: Chicago 20 June 5:16 and 20:29, 21 December 7:15 and 16:23; Detroit 20 June 5:56 and 21:13
  const chicago = { x: xOf(-87.65), z: zOf(41.85) };
  near(sunTimes(171, chicago).rise, 5.27);
  near(sunTimes(171, chicago).set, 20.48);
  near(sunTimes(355, chicago).rise, 7.25);
  near(sunTimes(355, chicago).set, 16.38);
  near(sunTimes(171, { x: xOf(-83.05), z: zOf(42.33) }).set, 21.22);
  assert.ok(Math.abs(sunHeight(sunTimes(171, chicago).set, 171, chicago)) < 1.2, 'at sunset it is on the edge');
  assert.equal(darkness(30), 0);
  assert.equal(darkness(-15), 1);
  near(evenHour(sunTimes(200, chicago).rise + 0.07, 200, chicago), 6);
  assert.ok(isMorning(9, 200, chicago) && !isMorning(15, 200, chicago) && isMorning(27, 200, chicago));
  assert.equal(clockAt(20.33), '8:20 pm');
  assert.equal(clockAt(24), '12:00 am');
});
test('each insect keeps its own hours, and an hour belongs to a summer meadow', () => {
  const HOURS = hours as Record<number, string>;
  const row = (name: string) => HOURS[CAST.find((sp) => sp.name === name)!.i]!;
  assert.equal(Object.keys(HOURS).length, CAST.length);
  assert.ok(Object.values(HOURS).every((l) => /^\d{24}$/.test(l)));
  assert.ok(awake(row('Monarch'), 12) > 0.6 && awake(row('Monarch'), 22) < DROWSY);
  assert.ok(awake(row('Giant Leopard Moth'), 19) > awake(row('Giant Leopard Moth'), 12));
  const spot = { x: xOf(-88), z: zOf(42) };
  const at = (change: Partial<State>) => settleState({ ...base, day: 190, spot, ...change });
  assert.deepEqual([at({ hour: 13 }).night, at({ hour: 23 }).night], [false, true], 'the hour says whether it is night');
  assert.equal(at({ hour: 13, spot: null }).hour, null);
  assert.equal(at({ hour: 13, day: COLD + 5 }).hour, null);
  const store = makeStore(at({ hour: 23 }));
  store.set({ night: false });
  assert.equal(store.get().hour, null, 'plain day lets go of the hour');
});
test('the open insect sleeps, warms itself and flashes when its kind would', () => {
  const kind = (name: string) => CAST.find((sp) => sp.name === name)!;
  const air = (warm: number, more = {}) => ({ warm, rain: 0, cloud: 0, wind: 5, ...more });
  const [monarch, luna, firefly] = [kind('Monarch'), kind('Luna Moth'), kind('Big Dipper Firefly')];
  assert.equal(doing(monarch, 0.1, 40, true, air(80)).asleep, true);
  assert.equal(doing(monarch, 0.8, 20, true, air(62)).bask, 20, 'a cool morning');
  for (const w of [air(90), air(62, { cloud: 1 }), air(62, { rain: 1 })]) assert.equal(doing(monarch, 0.8, 20, true, w).bask, null, 'hot, or without sun');
  assert.deepEqual([doing(monarch, 0.8, 20, true, air(55)).shivers, doing(monarch, 0.8, 50, true, air(85)).shivers, doing(luna, 0.8, -20, false, air(85)).shivers], [true, false, true]);
  assert.ok(doing(firefly, 0.9, -6, false, null).flashes && !doing(monarch, 0.9, -6, false, null).flashes);
  assert.deepEqual([flashing(-6, false), flashing(-6, true), flashing(30, false), flashing(-25, false)], [1, 0, 0, 0], 'at dusk, not at dawn');
  for (let t = 0; t < 60; t += 0.5) assert.ok(Math.abs(lean(t, 60)) < 0.1, 'no plant lies down');
});

test('cold, cloud and rain ground each kind in its own way', () => {
  const kind = (name: string) => CAST.find((s) => s.name === name)!;
  const [monarch, bumble] = [kind('Monarch'), CAST.find((s) => /Bumble/.test(s.name))!];
  const air = (warm: number, more = {}) => ({ warm, rain: 0, cloud: 0, wind: 5, ...more });
  assert.ok(canFly(monarch, air(56)) === 1 && canFly(monarch, air(44)) === 0);
  assert.ok(canFly(monarch, air(56, { cloud: 1 })) < 0.3, 'without sun it needs ten degrees more');
  assert.equal(canFly(bumble, air(47, { cloud: 1 })), 1, 'a bumble bee warms itself');
  for (const sp of [monarch, bumble]) assert.equal(canFly(sp, air(80, { rain: 2 })), 0);
});

test('the clock on the wall, by place and year', () => {
  const at = (lat: number, lng: number) => zone(190, { x: xOf(lng), z: zOf(lat) });
  assert.deepEqual([at(41.6, -87.35), at(41.9, -87.7), at(38, -87.5), at(44.8, -87.4), at(45.8, -88)], [-5, -5, -5, -5, -5], 'Gary, Chicago, Evansville, Door County, Iron Mountain');
  assert.deepEqual([at(39.8, -86.2), at(41.7, -86.25), at(43, -86.2), at(46.5, -87.4), at(47.1, -88.6), at(40, -83)], [-4, -4, -4, -4, -4, -4], 'Indianapolis, South Bend, Muskegon, Marquette, Houghton, Columbus');
  assert.deepEqual([summerTime(2026), summerTime(2027)], [[67, 305], [73, 311]]);
  assert.equal(fromLink('?at=41.9,-88&date=2026-07-04&hour=1', []).hour, 25);
});
