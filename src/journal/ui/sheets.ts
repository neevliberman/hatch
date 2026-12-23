// The sheets of paper that slide over the drawing: where, which insect (what.ts), what is missing here, and how this works.
import type { Species } from '../art/species.ts';
import type { Journal, Missing } from '../data/journal.ts';
import { TOWNS } from '../data/towns.ts';
import { bestHere } from '../meadow/best.ts';
import type { Scene } from '../meadow/scene.ts';
import { odds } from '../rules/meadow.ts';
import { dateOf } from '../rules/season.ts';
import { type Point, xOf, zOf } from '../rules/space.ts';
import { $, make, say } from './dom.ts';
import { thumbnail } from './thumbnail.ts';

const SHEETS = ['find', 'cast', 'page', 'proof', 'about'] as const;
type Name = (typeof SHEETS)[number];
const sheet = () => $<HTMLDialogElement>('sheet');

/** `search`: its search field, if it has one. */
export function openSheet(name: Name, search?: HTMLInputElement): void {
  for (const n of SHEETS) $(n).hidden = n !== name;
  sheet().setAttribute('aria-labelledby', `${name}-title`);
  if (!sheet().open) sheet().showModal();
  $('sheet-body').scrollTop = 0;
  // a phone would throw its keyboard over the list
  if (search && matchMedia('(pointer: fine)').matches) search.focus();
  else $(`${name}-title`).focus();
}
export const closeSheet = () => sheet().close();

const HERE_ONLY = 'Stays on your phone';
export interface Places {
  /** false: outside the seven states */
  go(spot: Point): boolean;
  all(): void;
  blank(): void;
  /** the whole map is on screen already */
  whole(): boolean;
}
export function wireSheets(on: Places): void {
  const box = sheet();
  box.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t === box || t.closest('.x')) box.close();
    else if (t.closest('.how')) openSheet('about');
  });
  const q = $<HTMLInputElement>('q');
  const list = () => {
    const want = q.value.trim().toLowerCase();
    $('find-more').hidden = want !== '';
    const found = TOWNS.filter(([name]) => name.toLowerCase().includes(want)).sort((a, b) => a[0].localeCompare(b[0]));
    $('towns').replaceChildren(
      ...found.map(([name, lng, lat]) => {
        const b = make('button', name);
        b.onclick = () => {
          box.close();
          on.go({ x: xOf(lng), z: zOf(lat) });
        };
        return b;
      }),
    );
    if (!found.length) say($('towns'), 'No town by that name here yet. Tap the map instead.');
  };
  q.addEventListener('input', list);
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('towns').querySelector('button')?.click();
  });
  $('w-where').onclick = () => {
    q.value = '';
    list();
    $('all').hidden = on.whole();
    say($('near-say'), HERE_ONLY);
    openSheet('find', q);
  };
  $('key').onclick = () => openSheet('about');
  $('all').onclick = () => {
    box.close();
    on.all();
  };
  $('blank').onclick = () => {
    box.close();
    on.blank();
  };
  // Asked for only here, on a tap. The page keeps no more of it than a meadow's place, to about a kilometer, and sends it nowhere.
  let asked = 0;
  box.addEventListener('close', () => asked++); // an answer that comes later has nobody waiting for it
  $('near').onclick = () => {
    const mine = ++asked;
    const tell = (text: string) => mine === asked && say($('near-say'), text);
    const waiting = () => mine === asked && !$('find').hidden;
    if (!('geolocation' in navigator)) return tell('This browser cannot tell. Type your town.');
    tell('Looking...');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!waiting()) return; // gone elsewhere since
        if (on.go({ x: xOf(coords.longitude), z: zOf(coords.latitude) })) box.close();
        else tell('Outside the seven states so far.');
      },
      () => tell('No location. Type your town.'),
      { timeout: 9000, maximumAge: 6e5 },
    );
  };
}

/** The insects nobody has recorded on this page: the likely ones, then the rare ones. */
export function openMissing(journal: Journal, cast: readonly Species[], scene: Scene, choose: (s: number) => void): void {
  if (!scene.open) return;
  const { data } = scene.open;
  const { year } = journal.meta;
  say($('p-line'), `${data.recorded.toLocaleString('en-US')} species are recorded on this page, about 10 miles across. These are not, yet.`);
  const through = new Date(`${journal.meta.pages_through}T12:00:00Z`);
  say($('p-through'), through.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }));
  const row = (o: Missing) => {
    const drawn = o.s >= 0;
    const a = make(drawn ? 'button' : 'a');
    if (drawn) a.onclick = () => choose(o.s);
    else Object.assign(a, { href: `https://www.inaturalist.org/taxa/${o.taxon}`, target: '_blank', rel: 'noopener' });
    const words = make('span');
    const day = drawn ? bestHere(journal, cast, data, o.s) : 0;
    words.append(
      make('b', drawn ? cast[o.s]!.name : o.name),
      make('i', day ? `best around ${dateOf(year, day)}` : o.latin === o.name ? 'not drawn yet' : o.latin),
    );
    a.append(words, make('em', odds(o.chance)));
    if (drawn) a.append(thumbnail(cast[o.s]!));
    return a;
  };
  for (const [id, list] of [['likely', data.likely], ['rare', data.rare]] as const) {
    $(`p-${id}-title`).hidden = !list.length;
    $(`p-${id}`).replaceChildren(...list.map(row));
  }
  openSheet('page');
}
