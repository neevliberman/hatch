// The card for one insect: whether it was photographed here (ink), what is expected (pencil), and what it is doing on this day.
import { hasLife } from '../art/life.ts';
import type { Species } from '../art/species.ts';
import { WINTER } from '../art/winter.ts';
import type { Journal } from '../data/journal.ts';
import type { Kept } from '../kept.ts';
import { bestHere } from '../meadow/best.ts';
import type { Scene } from '../meadow/scene.ts';
import { odds, oneIn } from '../rules/meadow.ts';
import { COLD, dateOf } from '../rules/season.ts';
import { calledOn, wakes } from '../rules/winter.ts';
import { formFor, tellsYours, yourWords } from '../rules/yours.ts';
import { $, say } from './dom.ts';

function size(sp: Species): string {
  const length = sp.mm >= 10 ? `${(sp.mm / 10).toFixed(sp.mm % 10 ? 1 : 0)} cm` : `${sp.mm} mm`;
  return `${sp.k === 'fly' ? 'wingspan' : 'length'} ${length}`;
}

/** "Photographed 3 times nearby in the last 3 weeks." and its quieter cousins. */
export function sightings(seen: Uint16Array, lately: number, day: number, year: number): string {
  if (lately) return `Photographed ${lately === 1 ? 'once' : lately === 2 ? 'twice' : `${lately.toLocaleString('en-US')} times`} nearby in the last 3 weeks.`;
  const before = seen.filter((d) => d <= day);
  if (before.length) return `Last photographed near here ${dateOf(year, before[before.length - 1]!)}.`;
  return seen.length ? `Not seen yet. It turned up ${dateOf(year, seen[0]!)}.` : `Nobody photographed it near here in ${year}.`;
}

export interface Words {
  seen: string;
  expect: string;
  log: string;
  best: string;
}
/** What the card says. */
export function cardWords(journal: Journal, cast: readonly Species[], scene: Scene, s: number, day: number): Words {
  const { data, firsts, found } = scene.open!;
  const { year, days, weeks } = journal.meta;
  const { name } = cast[s]!;
  const inked = scene.inked(s, day);
  const unseen = scene.unseen(s, day);
  const chance = firsts.get(s);
  const best = bestHere(journal, cast, data, s);
  const out: Words = {
    best: best ? `At its best here around ${dateOf(year, best)}.` : '',
    seen: unseen ? 'Never recorded within about 5 miles.' : sightings(data.seen[s]!, scene.photosLately(s, day), day, year),
    expect: inked ? '' : `Expected: about ${oneIn(data.share(s, day))} insect photos here.`,
    log: unseen && !inked ? `Chance of a first here within two years: ${odds(chance!)}.` : '',
  };
  if (day >= COLD) {
    const awake = wakes(name, s, data.share, days, weeks);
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

/** `more`: with everything on it. */
export function fillCard(journal: Journal, cast: readonly Species[], scene: Scene, kept: Kept, s: number, day: number, more: boolean): void {
  if (!scene.open) return;
  const sp = cast[s]!;
  const facts = journal.species[s]!;
  const words = cardWords(journal, cast, scene, s, day);
  const yours = kept.mine(sp.i, scene.open.spot, journal.meta.near);
  const { firsts, found } = scene.open;
  const mine = yours && yourWords(yours, firsts.has(s) && !found.has(s));
  const grown = scene.life.moment?.stage === 'adult' && day < COLD; // what it does then goes with "You saw it"
  const story = !grown && (scene.life.moment !== null || day >= COLD);
  const told = yours && tellsYours(yours.on, journal.meta.year, day, story) ? mine : undefined;
  $('card').setAttribute('aria-label', calledOn(sp.name, day));
  say($('c-latin'), facts.latin);
  say($('c-size'), size(sp));
  say($('c-seen'), told?.seen ?? words.seen);
  say($('c-expect'), told && !grown ? told.expect : words.expect);
  say($('c-best'), words.best);
  say($('c-log'), told && !found.has(s) ? '' : words.log);
  $('c-life').hidden = !hasLife(sp.name) || kept.lived || more || mine !== undefined;
  $('c-rest').hidden = !more;
  $('c-taxon').hidden = !more;
  $('c-proof').hidden = !more;
  say($('c-more'), more ? 'Less' : 'More');
  $('c-more').setAttribute('aria-expanded', String(more));
  say($('c-mine'), mine ? 'Undo' : 'I saw one');
  if (mine) $('c-mine').setAttribute('aria-label', 'You saw it. Undo');
  else $('c-mine').removeAttribute('aria-label');
  $('c-inat').hidden = !mine;
  // one of them is what this card is for
  $('c-mine').classList.toggle('main', !mine && day < COLD);
  $('c-wake').classList.toggle('main', !mine && day >= COLD);
  $('c-inat').classList.toggle('main', mine !== undefined && !yours?.sent);
  if (mine) {
    say($('c-inat'), mine.button);
    $<HTMLAnchorElement>('c-inat').href = formFor(facts.taxon, yours.on);
  }
  $('c-wake').hidden = day < COLD || (mine !== undefined && !more); // one row of buttons
  $('b-page').hidden = !more || !scene.unseen(s, day) || day >= COLD;
  $('card').classList.toggle('pencil', !scene.inked(s, day));
  $<HTMLAnchorElement>('c-taxon').href = `https://www.inaturalist.org/taxa/${facts.taxon}`;
}
