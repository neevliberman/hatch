// "Your journal": every drawn insect in pencil, and the ones the visitor saw in ink.
import type { Species } from '../art/species.ts';
import type { Kept, Sighting } from '../kept.ts';
import { dateOf, dayOf } from '../rules/season.ts';
import { $, make, say } from './dom.ts';
import { openSheet } from './sheets.ts';
import { thumbnail } from './thumbnail.ts';

const PICTURE = 150; // pixels; shown at half that (journal.css)
/** Drawing time at a go, ms: under a frame, so the sheet still scrolls. */
const SPELL = 9;

/** "Jun 20", with its year once that has passed. */
function when(on: string): string {
  const [y, m, d] = on.split('-').map(Number);
  if (!y || !m || !d) return '';
  const date = dateOf(y, dayOf(y, m, d));
  return y === new Date().getFullYear() ? date : `${date}, ${y}`;
}

/** Stops the drawing of the sheet as it was last opened. */
let stop = () => {};

export function openMine(cast: readonly Species[], kept: Kept): void {
  stop();
  const mine = new Map<number, Sighting>();
  for (const m of kept.all) mine.set(m.i, m); // seen in two places: the later one
  const rows = cast.map((sp) => ({ sp, seen: mine.get(sp.i) }));
  const own = rows.filter((r) => r.seen).sort((a, b) => b.seen!.on.localeCompare(a.seen!.on));
  say(
    $('mine-n'),
    own.length
      ? `${own.length} of ${cast.length} inked in by you.`
      : `${cast.length} insects, all still in pencil. See one outside, open it in a meadow and tap “I saw one”.`,
  );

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

  const list = $('mine-l');
  list.replaceChildren(
    ...[...own, ...rows.filter((r) => !r.seen)].map(({ sp, seen }) => {
      const row = make('li', '', seen ? 'own' : '');
      row.append(make('span', sp.name));
      if (seen) row.append(make('i', when(seen.on)));
      undrawn.set(row, () => row.prepend(thumbnail(sp, { ink: seen !== undefined, size: PICTURE })));
      return row;
    }),
  );
  openSheet('mine');
  for (const row of undrawn.keys()) eye.observe(row);

  stop = () => {
    stop = () => {};
    eye.disconnect();
    clearTimeout(due);
    for (const c of list.querySelectorAll('canvas')) c.width = c.height = 0; // a phone frees them only when told
    list.replaceChildren();
  };
  $('sheet').addEventListener('close', () => stop(), { once: true });
}
