// Run with `npm run unit`: plain Node, no browser and no sound.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chorus, type Scene } from './chorus.ts';
import { voices } from './forge.ts';
import { BEDS, SINGERS } from './hear.ts';
import { type Sound, type Voice, voiceMaker, type Voices, type WingKind } from './voices.ts';

const everyone = SINGERS.map((kind) => ({ kind, amount: 1 }));
const hear = (scene: Scene) => chorus.hear({ singers: everyone, ...scene });

const AUGUST = 230;
const JANUARY = 15;
const NIGHT_SINGERS = ['katydid', 'treecricket'] as const;
const DAY_SINGERS = ['grasshopper', 'bumblebee', 'honeybee'] as const;

test('night singers are silent by day, and bees by night', () => {
  const day = hear({ day: AUGUST, night: 0, tempF: 80 });
  const night = hear({ day: AUGUST, night: 1, tempF: 75 });
  for (const kind of NIGHT_SINGERS) {
    assert.equal(day[kind].a, 0, kind);
    assert.ok(night[kind].a > 0.9, kind);
  }
  for (const kind of [...DAY_SINGERS, 'cicada'] as const) {
    assert.ok(day[kind].a > 0.5, kind);
    assert.equal(night[kind].a, 0, kind);
  }
  assert.ok(day.fieldcricket.a > 0.3 && day.fieldcricket.a < night.fieldcricket.a, 'softer by day, not silent');
});

test('the cold makes them quieter, then silent', () => {
  for (const kind of SINGERS) {
    const night = DAY_SINGERS.some((k) => k === kind) || kind === 'cicada' ? 0 : 1;
    const at = (tempF: number) => hear({ day: AUGUST, night, tempF })[kind].a;
    for (let t = 40; t < 90; t++) assert.ok(at(t) <= at(t + 1), `${kind} at ${t}`);
    assert.equal(at(40), 0, kind);
    assert.ok(at(80) > 0.4, kind);
  }
});

test('the cold makes crickets and katydids slower', () => {
  // Loops hold a whole number of phrases, so the time between them shows in how often the sound rises.
  const rises = (voice: Voice, tempF: number) => {
    const { rate, channels: [x] } = voices.loop(voice, voices.SEATS[voice].length - 1, tempF);
    const window = Math.round(rate * 0.005);
    let count = 0;
    let loud = false;
    for (let i = 0; i + window < x!.length; i += window) {
      const peak = Math.max(...x!.subarray(i, i + window).map(Math.abs));
      if (!loud && peak > 0.3) count++;
      loud = loud ? peak > 0.15 : peak > 0.3;
    }
    return count / (x!.length / rate);
  };
  for (const voice of ['katydid', 'treecricket', 'fieldcricket'] as const) {
    assert.ok(rises(voice, 56) < 0.8 * rises(voice, 84), voice);
  }
});

test('in winter there is only the wind', () => {
  for (const night of [0, 1]) {
    // Even on a freak warm day: they are not there to sing.
    const winter = hear({ day: JANUARY, night, tempF: 70 });
    for (const kind of SINGERS) assert.equal(winter[kind].a, 0, kind);
    assert.equal(winter.rustle.a, 0);
    assert.ok(winter.low.a > 0.7);
  }
  assert.equal(hear({ day: AUGUST }).low.a, 0);
});

test('nobody sings who is not there', () => {
  const empty = chorus.hear({ day: AUGUST, night: 1 });
  for (const kind of SINGERS) assert.deepEqual(empty[kind], { a: 0, pan: 0 });
  assert.ok(empty.grass.a > 0);
});

test('insects are known by their own names, and two crowds add up', () => {
  const at = (...singers: { kind: string; amount: number; pan?: number }[]) =>
    chorus.hear({ day: AUGUST, night: 1, tempF: 80, singers });
  assert.ok(at({ kind: 'Snowy Tree Cricket', amount: 1 }).treecricket.a > 0.9);
  assert.equal(at({ kind: 'Snowy Tree Cricket', amount: 1 }).fieldcricket.a, 0);
  assert.ok(at({ kind: 'Common True Katydid', amount: 1 }).katydid.a > 0.9);
  assert.deepEqual(at({ kind: 'Luna Moth', amount: 1 }), at());

  const two = at({ kind: 'katydid', amount: 0.5, pan: -1 }, { kind: 'katydid', amount: 0.5, pan: 1 }).katydid;
  assert.ok(Math.abs(two.a - 0.75) < 1e-9);
  assert.equal(two.pan, 0);
});

test('odd input gives an ordinary scene', () => {
  const usual = chorus.hear({ day: 200, night: 0 });
  assert.deepEqual(chorus.hear(), usual);
  assert.deepEqual(chorus.hear({ day: 200, night: NaN, tempF: NaN }), usual);
  assert.deepEqual(chorus.hear({ day: 200, tempF: null }), usual);
});

test('nothing plays until it is asked to, and nothing breaks where there is no sound', async () => {
  chorus.scene({ day: AUGUST });
  chorus.wing('fly');
  chorus.off();
  assert.equal(chorus.playing, false);
  assert.equal(await chorus.on(), false);
  assert.equal(chorus.playing, false);
});

test('the voices need nothing from outside, so the worker can be given them as text', () => {
  const alone = new Function(`return (${voiceMaker})()`)() as Voices;
  const same = (a: Sound, b: Sound) => {
    assert.equal(a.rate, b.rate);
    assert.deepEqual(a.channels.map((x) => Buffer.from(x.buffer)), b.channels.map((x) => Buffer.from(x.buffer)));
  };
  for (const voice of [...BEDS, ...SINGERS]) {
    const seat = voices.SEATS[voice].length - 1;
    const loop = alone.loop(voice, seat, 72);
    same(loop, voices.loop(voice, seat, 72));
    const peak = Math.max(...loop.channels.map((x) => x.reduce((most, v) => Math.max(most, Math.abs(v)), 0)));
    assert.ok(Math.abs(peak - 1) < 1e-6, `${voice} peaks at ${peak}`);
  }
  for (const kind of Object.keys(voices.WINGS) as WingKind[]) same(alone.wing(kind), voices.wing(kind));
});
