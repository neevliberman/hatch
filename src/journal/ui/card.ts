// The card for one insect: whether it was photographed here (ink), what is expected (pencil), and what it is doing on this day.
import { hasLife } from '../art/life.ts';
import type { Species } from '../art/species.ts';
import { WINTER } from '../art/winter.ts';
import type { Journal } from '../data/journal.ts';
import type { Kept } from '../kept.ts';
import type { Scene } from '../meadow/scene.ts';
import { odds, oneIn } from '../rules/meadow.ts';
import { COLD, dateOf } from '../rules/season.ts';
import { calledOn, wakes } from '../rules/winter.ts';
import { $, say } from './dom.ts';

function size(sp: Species): string {
  const length = sp.mm >= 10 ? `${(sp.mm / 10).toFixed(sp.mm % 10 ? 1 : 0)} cm` : `${sp.mm} mm`;
  return `${sp.k === 'fly' ? 'wingspan' : 'length'} ${length}`;
}

/** "Photographed 3 times within 25 miles in 3 weeks." and its quieter cousins. */
export function sightings(seen: Uint16Array, lately: number, day: number, year: number): string {
  if (lately) return `Photographed ${lately === 1 ? 'once' : lately === 2 ? 'twice' : `${lately.toLocaleString('en-US')} times`} within 25 miles in 3 weeks.`;
  const before = seen.filter((d) => d <= day);
  if (before.length) return `Last photographed near here ${dateOf(year, before[before.length - 1]!)}.`;
  return seen.length ? `Not seen yet. It turned up ${dateOf(year, seen[0]!)}.` : `Nobody photographed it near here in ${year}.`;
}

export interface Words {
  seen: string;
  expect: string;
  log: string;
}
/** What the card says. */
export function cardWords(journal: Journal, cast: readonly Species[], scene: Scene, s: number, day: number): Words {
  const { data, firsts, found } = scene.open!;
  const { year, days, weeks } = journal.meta;
  const { name } = cast[s]!;
  const inked = scene.inked(s, day);
  const unseen = scene.unseen(s, day);
  const chance = firsts.get(s);
  const out: Words = {
    seen: unseen ? 'Never recorded within about 5 miles.' : sightings(data.seen[s]!, scene.photosLately(s, day), day, year),
    expect: inked ? '' : `Expected: about ${oneIn(data.share(s, day))} insect photos here.`,
    log: unseen && !inked ? `Chance of a first here within two years: ${odds(chance!)}.` : '',
  };
  if (day >= COLD) {
    const awake = wakes(s, data.share, days, weeks);
    out.seen = WINTER[name]?.say ?? out.seen;
    out.expect = awake ? `Expected out again around ${dateOf(year, awake + 365)}.` : '';
    out.log = '';
  }
  const { moment } = scene.life;
  if (moment?.stage === 'adult' && day < COLD) out.expect = moment.say;
  else if (moment) {
    out.seen = moment.say;
    out.log = '';
    if (day < COLD) out.expect = '';
  }
  const hit = found.get(s);
  if (hit && !unseen) out.log = `First recorded here ${hit.date}. Hatch had guessed ${odds(hit.chance)} within two years.`;
  return out;
}

export function fillCard(journal: Journal, cast: readonly Species[], scene: Scene, kept: Kept, s: number, day: number): void {
  if (!scene.open) return;
  const sp = cast[s]!;
  const facts = journal.species[s]!;
  const words = cardWords(journal, cast, scene, s, day);
  const yours = scene.isYours(s);
  say($('c-name'), calledOn(sp.name, day));
  say($('c-latin'), facts.latin);
  say($('c-size'), size(sp));
  say($('c-seen'), words.seen);
  say($('c-expect'), words.expect);
  say($('c-log'), words.log);
  $('c-log').hidden = !words.log;
  $('c-life').hidden = !hasLife(sp.name) || kept.lived;
  say($('c-mine'), yours ? 'You saw it. Undo' : 'I saw one');
  $('c-inat').hidden = !yours;
  $('b-page').hidden = !scene.unseen(s, day) || day >= COLD;
  $('card').classList.toggle('pencil', !scene.inked(s, day));
  $<HTMLAnchorElement>('c-taxon').href = `https://www.inaturalist.org/taxa/${facts.taxon}`;
}
