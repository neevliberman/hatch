// Every drawn insect, to write on the label. The ones the visitor saw come first, then those out now, then the rest;
// in winter, when nobody is out, those photographed nearby come before the others.
// In ink: photographed lately (here, or anywhere in the seven states from the map), or seen by the visitor.
import type { Species } from '../art/species.ts';
import type { Journal } from '../data/journal.ts';
import { guideTo } from '../data/guide.ts';
import { askAtRisk, atRisk } from '../data/risk.ts';
import type { Kept, Sighting } from '../kept.ts';
import { dateOf, dayOf } from '../rules/season.ts';
import { $, make, say } from './dom.ts';
import { openSheet } from './sheets.ts';
import { thumbnail } from './thumbnail.ts';

const PICTURE = 150; // pixels; shown at half that (journal.css)
/** Drawing time at a go, ms: under a frame, so the sheet still scrolls. */
const SPELL = 9;

export interface Present {
  /** how much of it is about, on the day and at the hour shown: 0, not out */
  out(s: number): number;
  inked(s: number): boolean;
  /** winter: everyone is asleep, so nobody is more so than another */
  cold: boolean;
  /** in a meadow with insects never recorded there */
  firsts: boolean;
  /** an insect is on the label already */
  one: boolean;
  /** the map is about the waiting list already */
  waiting: boolean;
  /** circle an at-risk insect's areas on the map: its line in data/risk.ts */
  search(k: number): void;
}

/** "Jun 20", with its year once that has passed. */
function when(on: string): string {
  const [y, m, d] = on.split('-').map(Number);
  if (!y || !m || !d) return '';
  const date = dateOf(y, dayOf(y, m, d));
  return y === new Date().getFullYear() ? date : `${date}, ${y}`;
}

/** Stops the drawing of the list as it last was. */
let stop = () => {};

export function openWhat(journal: Journal, cast: readonly Species[], kept: Kept, now: Present, choose: (s: number) => void): void {
  const mine = new Map<number, Sighting>();
  for (const m of kept.all) mine.set(m.i, m); // seen in two places: the later one
  const seen = cast.filter((sp) => mine.has(sp.i)).length;
  const due = new Set(kept.all.filter((m) => !m.sent).map((m) => m.i)).size;
  say($('cast-n'), `You have seen ${seen} of ${cast.length}.${due ? ` ${due} not posted.` : ''}`);
  const all = cast
    .map((sp, s) => ({ sp, s, seen: mine.get(sp.i), out: now.out(s), words: `${sp.name} ${journal.species[s]!.latin}`.toLowerCase() }))
    .sort((a, b) => Number(!!b.seen) - Number(!!a.seen) || b.out - a.out || (now.cold ? Number(now.inked(b.s)) - Number(now.inked(a.s)) : 0) || a.sp.name.localeCompare(b.sp.name));

  const box = $<HTMLInputElement>('w');
  let risky = false; // the at-risk ones instead of all
  const list = () => {
    const want = box.value.trim().toLowerCase();
    $('cast-n').hidden = !seen || want !== '';
    $('every').hidden = !(now.one || now.waiting) || want !== '';
    $('wait').hidden = now.waiting || want !== '';
    say($('wait'), kept.awaited.length ? `Waiting for ${kept.awaited.length}` : 'Waiting list');
    $('kin').hidden = want !== '';
    $('firsts').hidden = !now.firsts || want !== '';
    const risk = atRisk();
    risky &&= want === '';
    const named = want || risky ? risk.flatMap((o, k) => (`${o.name} ${o.latin}`.toLowerCase().includes(want) ? [{ o, k }] : [])) : [];
    // those that can be looked for step by step come first
    if (risky) named.sort((a, b) => Number(!!guideTo(b.o.id)) - Number(!!guideTo(a.o.id)) || a.o.name.localeCompare(b.o.name));
    $('risk').setAttribute('aria-expanded', String(risky));
    $('risk').hidden = !risk.length || want !== '';
    say($('risk'), `At risk (${risk.length})`);
    $('risk-l').replaceChildren(
      ...named.map(({ o, k }) => {
        const b = make('button', o.name, 'big');
        if (guideTo(o.id) || !risky) b.append(make('small', guideTo(o.id) ? (risky ? 'With a search guide' : 'At risk, with a search guide') : 'At risk'));
        b.onclick = () => now.search(k);
        return b;
      }),
    );
    const rows = risky ? [] : all.filter((o) => o.words.includes(want));
    show(rows);
    if (!rows.length && !named.length) $('cast-l').append(make('li', 'No match.', 'none'));
  };
  const show = (rows: typeof all) => {
    stop();
    // A picture takes a few milliseconds and there are 148, so only those in view are drawn, a few at a time.
    const wanted = new Map<Element, () => void>();
    const undrawn = new Map<Element, () => void>();
    let due: ReturnType<typeof setTimeout> | undefined;
    const draw = () => {
      due = undefined;
      const began = performance.now();
      for (const [row, picture] of wanted) {
        wanted.delete(row);
        undrawn.delete(row);
        eye.unobserve(row);
        picture();
        if (performance.now() - began > SPELL) break;
      }
      if (wanted.size) due = setTimeout(draw, 30);
    };
    const eye = new IntersectionObserver(
      (changes) => {
        for (const { target, isIntersecting } of changes) {
          const picture = undrawn.get(target);
          if (isIntersecting && picture) wanted.set(target, picture);
          else wanted.delete(target); // scrolled past before its turn
        }
        due ??= setTimeout(draw);
      },
      { root: $('sheet-body'), rootMargin: '200px' },
    );
    const ul = $('cast-l');
    ul.replaceChildren(
      ...rows.map(({ sp, s, seen, out }) => {
        const row = make('li');
        const ink = seen !== undefined || now.inked(s);
        const b = make('button', '', [ink ? 'own' : '', out || now.cold ? '' : 'off'].join(' ').trim());
        b.append(make('span', sp.name));
        if (seen) b.append(make('i', `you, ${when(seen.on)}`));
        b.onclick = () => choose(s);
        row.append(b);
        undrawn.set(row, () => b.prepend(thumbnail(sp, { ink, size: PICTURE })));
        return row;
      }),
    );
    for (const row of undrawn.keys()) eye.observe(row);
    stop = () => {
      stop = () => {};
      eye.disconnect();
      clearTimeout(due);
      for (const c of ul.querySelectorAll('canvas')) c.width = c.height = 0; // a phone frees them only when told
      ul.replaceChildren();
    };
  };
  box.value = '';
  box.oninput = list;
  box.onkeydown = (e) => {
    if (e.key === 'Enter') ($('risk-l').querySelector('button') ?? $('cast-l').querySelector('button'))?.click();
  };
  openSheet('cast', box);
  list();
  if (!atRisk().length) void askAtRisk().then((some) => some && $<HTMLDialogElement>('sheet').open && list());
  $('risk').onclick = () => {
    risky = !risky;
    list();
  };
  $('sheet').addEventListener('close', () => stop(), { once: true });
}
