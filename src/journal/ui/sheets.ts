// The three sheets of paper that slide over the drawing: find a place, what is missing here, and how this works.
import { drawInsect } from '../art/insects.ts';
import type { Species } from '../art/species.ts';
import type { Journal, Missing } from '../data/journal.ts';
import { TOWNS } from '../data/towns.ts';
import type { Scene } from '../meadow/scene.ts';
import { odds } from '../rules/meadow.ts';
import { dateOf } from '../rules/season.ts';
import { type Point, xOf, zOf } from '../rules/space.ts';
import { $, make, say } from './dom.ts';

type Name = 'find' | 'page' | 'about';
const sheet = () => $<HTMLDialogElement>('sheet');

export function openSheet(name: Name): void {
  for (const n of ['find', 'page', 'about'] as const) $(n).hidden = n !== name;
  sheet().setAttribute('aria-labelledby', `${name}-title`);
  if (!sheet().open) sheet().showModal();
  $('sheet-body').scrollTop = 0;
}
export const closeSheet = () => sheet().close();

export function wireSheets(on: { go(spot: Point): void; blank(): void }): void {
  const box = sheet();
  box.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t === box || t.closest('.x')) box.close();
  });
  const q = $<HTMLInputElement>('q');
  const list = () => {
    const want = q.value.trim().toLowerCase();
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
  $('b-find').onclick = () => {
    q.value = '';
    list();
    openSheet('find');
    // a phone would throw its keyboard over the list
    if (matchMedia('(pointer: fine)').matches) q.focus();
    else $('find-title').focus();
  };
  $('b-about').onclick = () => openSheet('about');
  $('blank').onclick = () => {
    box.close();
    on.blank();
  };
}

/** The insects nobody has recorded on this page: the likely ones, then the rare ones. */
export function openMissing(journal: Journal, cast: readonly Species[], scene: Scene): void {
  if (!scene.open) return;
  const { data } = scene.open;
  say($('p-line'), `${data.recorded.toLocaleString('en-US')} species are recorded on this page, about 10 miles across. These are not, yet.`);
  const through = new Date(`${journal.meta.pages_through}T12:00:00Z`);
  say($('p-through'), through.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }));
  const bestDay = (s: number) => {
    let best = 0;
    let at = 0;
    for (const d of journal.meta.days) {
      const v = data.share(s, d) * (journal.meta.weeks[Math.min(51, Math.floor(d / 7))] ?? 0);
      if (v > best) [best, at] = [v, d];
    }
    return at;
  };
  const row = (o: Missing) => {
    const a = make('a');
    a.href = `https://www.inaturalist.org/taxa/${o.taxon}`;
    a.target = '_blank';
    a.rel = 'noopener';
    const words = make('span');
    const day = o.s >= 0 ? bestDay(o.s) : 0;
    words.append(
      make('b', o.s >= 0 ? cast[o.s]!.name : o.name),
      make('i', day ? `best around ${dateOf(journal.meta.year, day)}` : o.latin === o.name ? 'not drawn yet' : o.latin),
    );
    a.append(words, make('em', odds(o.chance)));
    if (o.s >= 0) a.append(thumbnail(cast[o.s]!));
    return a;
  };
  for (const [id, list] of [['likely', data.likely], ['rare', data.rare]] as const) {
    $(`p-${id}-title`).hidden = !list.length;
    $(`p-${id}`).replaceChildren(...list.map(row));
  }
  openSheet('page');
}

/** A small pencil drawing of an insect. */
function thumbnail(sp: Species): HTMLCanvasElement {
  const c = make('canvas');
  c.width = c.height = 112;
  const { body, wing } = drawInsect(sp, false);
  const g = c.getContext('2d')!;
  const parts = wing ? [wing, body] : [body];
  const low = Math.min(...parts.map((p) => p.box.y));
  const high = Math.max(...parts.map((p) => p.box.y + p.box.h));
  const half = Math.max(...parts.map((p) => p.box.x + p.box.w));
  const scale = 108 / Math.max(high - low, 2 * half);
  const middle = (low + high) / 2;
  const put = ({ box, canvas }: typeof body, mirror: 1 | -1) => {
    g.setTransform(mirror, 0, 0, 1, 56, 56);
    g.drawImage(canvas, box.x * scale, (middle - box.y - box.h) * scale, box.w * scale, box.h * scale);
  };
  if (wing) for (const side of [1, -1] as const) put(wing, side);
  put(body, 1);
  for (const p of parts) p.canvas.width = p.canvas.height = 0; // free its memory now
  return c;
}
