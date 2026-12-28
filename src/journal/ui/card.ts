// The card for one insect: whether it was photographed here (ink), what is expected (pencil), and what it is doing on this day.
import { hasLife } from '../art/life.ts';
import type { Species } from '../art/species.ts';
import { WINTER } from '../art/winter.ts';
import { sayCount } from '../data/counts.ts';
import { prairieFor } from '../data/prairie.ts';
import type { Journal } from '../data/journal.ts';
import type { Kept } from '../kept.ts';
import { bestHere } from '../meadow/best.ts';
import type { Scene } from '../meadow/scene.ts';
import { odds } from '../rules/meadow.ts';
import { needsOf } from '../rules/needs.ts';
import { COLD, dateOf, isoOf } from '../rules/season.ts';
import { calledOn, wakes } from '../rules/winter.ts';
import { formFor, tellsYours, yourWords } from '../rules/yours.ts';
import { $, say } from './dom.ts';

function size(sp: Species): string {
  const length = sp.mm >= 10 ? `${(sp.mm / 10).toFixed(sp.mm % 10 ? 1 : 0)} cm` : `${sp.mm} mm`;
  return `${sp.k === 'fly' ? 'wingspan' : 'length'} ${length}`;
}

/** "3 photos nearby in the last 3 weeks.", or the nearest day it was photographed, to go to. */
export function sightings(seen: Uint16Array, lately: number, day: number, year: number): string | [text: string, day: number] {
  if (lately) return `${lately.toLocaleString('en-US')} photo${lately > 1 ? 's' : ''} nearby in the last 3 weeks.`;
  const before = seen.filter((d) => d <= day);
  if (before.length) return ['Last photo nearby:', before[before.length - 1]!];
  return seen.length ? ['First photo nearby:', seen[0]!] : `No photos nearby in ${year}.`;
}

export interface Words {
  seen: string;
  /** the day at the end of `seen`: on it the ink comes */
  on: number | null;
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
  const photos = unseen ? 'Never recorded here.' : sightings(data.seen[s]!, scene.photosLately(s, day), day, year);
  const out: Words = {
    best: best ? `Peaks here around ${dateOf(year, best)}.` : '',
    seen: typeof photos === 'string' ? photos : photos[0],
    on: typeof photos === 'string' ? null : photos[1],
    expect: '',
    log: unseen && !inked ? `Odds of a first record within two years: ${odds(chance!)}.` : '',
  };
  if (day >= COLD) {
    const awake = wakes(name, s, data.share, days, weeks);
    out.seen = WINTER[name]?.say ?? out.seen;
    out.on = null;
    out.expect = awake ? `Out again around ${dateOf(year, awake + 365)}.` : '';
    out.log = '';
  }
  const { moment } = scene.life;
  if (moment?.stage === 'adult' && day < COLD) out.expect = moment.say;
  else if (moment) {
    out.seen = moment.say;
    out.on = null;
    out.log = '';
    if (day < COLD) out.expect = '';
  }
  const hit = found.get(s);
  if (hit && !unseen) out.log = `First record here: ${hit.date}. Hatch had put the odds at ${odds(hit.chance)}.`;
  return out;
}

export interface CardLook {
  /** with everything on it */
  more: boolean;
  /** what to try with the animal next */
  hint: string;
  /** it has its company with it ("Flies with"): what to say of them */
  mates: string | null;
  /** its button for that; '' where there is none to show */
  matesTitle: string;
  /** the meadow is about what it needs: the way back to that is what the card is for */
  asked: boolean;
  /** it is out here on this day */
  out: boolean;
}
export function fillCard(journal: Journal, cast: readonly Species[], scene: Scene, kept: Kept, s: number, day: number, { more, hint, mates, matesTitle, out, asked }: CardLook): void {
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
  say($('c-seen'), mates ?? told?.seen ?? words.seen);
  const on = mates === null && !told ? words.on : null;
  $('c-on').hidden = on === null;
  if (on !== null) {
    say($('c-on'), dateOf(journal.meta.year, on));
    $('c-on').dataset.day = String(on);
  }
  say($('c-expect'), mates !== null ? '' : told && !grown ? told.expect : words.expect);
  say($('c-best'), words.best);
  say($('c-count'), sayCount(sp.i));
  say($('c-log'), told && !found.has(s) ? '' : words.log);
  const teach = hint ? `${hint[0]!.toUpperCase()}${hint.slice(1)}.` : hasLife(sp.name) && !kept.lived ? 'Drag the timeline to see its life cycle.' : '';
  say($('c-life'), teach);
  $('c-life').hidden = !teach || more || mine !== undefined || mates !== null;
  $('c-rest').hidden = !more;
  $('c-needs').hidden = needsOf(sp.i) === null || mates !== null || mine !== undefined;
  say($('c-with'), matesTitle);
  $('c-with').hidden = !matesTitle || mates !== null || (!out && !more) || (needsOf(sp.i) !== null && !more); // out of season it has no company; and one row holds only so much
  const waits = kept.awaited.includes(sp.i);
  say($('c-wait'), waits ? 'Stop waiting' : 'Wait for it');
  $('c-wait').hidden = !more && (out || waits || day >= COLD);
  say($('c-more'), more ? 'Less' : 'More');
  $('c-more').setAttribute('aria-expanded', String(more));
  say($('c-mine'), mine ? 'Undo' : 'I saw one');
  if (mine) $('c-mine').setAttribute('aria-label', 'You saw it. Undo');
  else $('c-mine').removeAttribute('aria-label');
  $('c-inat').hidden = !mine;
  // one of them is what this card is for
  $('c-mine').classList.toggle('main', !mine && day < COLD && !asked);
  $('c-needs').classList.toggle('main', asked);
  $('c-wake').classList.toggle('main', !mine && day >= COLD);
  $('c-inat').classList.toggle('main', mine !== undefined && !yours?.sent);
  if (mine) {
    say($('c-inat'), mine.button);
    $<HTMLAnchorElement>('c-inat').href = formFor(facts.taxon, yours.on);
  }
  $('c-wake').hidden = day < COLD || (mine !== undefined && !more); // one row of buttons
  $('b-page').hidden = !more || !scene.unseen(s, day) || day >= COLD;
  $('card').classList.toggle('pencil', !scene.inked(s, day));
  const prairie = prairieFor(sp.name, scene.open.spot, isoOf(journal.meta.year, day).slice(5));
  $('c-prairie').hidden = prairie === null;
  if (prairie) $<HTMLAnchorElement>('c-prairie').href = prairie;
  $<HTMLAnchorElement>('c-taxon').href = `https://www.inaturalist.org/taxa/${facts.taxon}`;
}
