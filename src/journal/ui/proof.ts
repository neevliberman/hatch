// What an insect's 3D body rests on: the specimen it was traced from, the living ones its colors were compared with, and which of its
// finest parts come from a published source and which are estimates. Exo's own sheet for the species (evidence.json), fetched on a tap.
import { fileUrl } from '../../core/files.ts';
import { byline, collected, type DrawnFrom, type Evidence, factsOf, partsOn, sentence } from '../rules/evidence.ts';
import { $, make } from './dom.ts';
import { openSheet } from './sheets.ts';

const link = (text: string, href: string, label?: string) => {
  const a = make('a', text);
  Object.assign(a, { href, target: '_blank', rel: 'noopener' });
  if (label) a.setAttribute('aria-label', label);
  return a;
};
/** "1 2 3", each a link. */
const numbered = (links: readonly string[], what: string) => {
  const line = make('span', '', 'links');
  line.append(...links.filter((l) => l.startsWith('https://')).map((l, k) => link(String(k + 1), l, `${what} ${k + 1}`)));
  return line;
};

type Part = (title: string, ...what: (string | HTMLElement)[]) => void;
/** Open the sheet, fetch what it is about, and let `tell` fill it in. */
async function show<T>(name: string, file: string, tell: (found: T, part: Part) => void): Promise<void> {
  const box = $('proof-l');
  $('proof-title').textContent = name;
  box.replaceChildren(make('p', 'Looking it up...'));
  openSheet('proof');
  let found: T;
  try {
    const r = await fetch(fileUrl(`journal/${file}`));
    if (!r.ok) throw new Error(String(r.status));
    found = (await r.json()) as T;
  } catch {
    if ($('proof-title').textContent === name) box.replaceChildren(make('p', 'This could not load. Check your connection and try again.'));
    return;
  }
  if ($('proof-title').textContent !== name) return; // another insect's by now
  const out: HTMLElement[] = [];
  tell(found, (title, ...what) => {
    const p = make('p');
    p.append(...what);
    out.push(make('h3', title), p);
  });
  box.replaceChildren(...out);
}

/** An insect without a body in three dimensions, or one of its young: what its picture was drawn from. */
export const openDrawn = (name: string, picture: string, young: boolean): Promise<void> =>
  show<Record<string, DrawnFrom>>(name, 'drawn/credits.json', (all, part) => {
    const d = all[picture] ?? {};
    for (const p of d.photos ?? []) {
      const by = link(byline(p), p.link);
      if (!p.kin) part('Drawn from a photo of its own kind', by, '.');
      else part('Drawn from a relative', make('i', p.of), p.of.includes(' ') ? '. ' : ', not named more closely. ', 'We found no open photo of its own kind at this stage. Photo: ', by, '.');
    }
    if (d.words) part('Estimated', 'The eggs are drawn from written descriptions, not from a photo.');
    if (d.adult) part('Put together', 'The empty case and the new adult are two drawings.');
    if (d.place) part('The setting', 'Arranged to show where it lives. It is not to scale.');
    if (d.photos?.some((p) => p.lic.endsWith('SA'))) part('License', 'This drawing is shared under the same terms as its photo.');
    if (young) return;
    const credit = d.credit ? (d.link?.startsWith('https://') ? link(d.credit, d.link) : d.credit) : '';
    if (d.from_ === 'marks') part('Drawn from its field marks', 'No museum photo of one with open wings is free to use yet.');
    else if (credit) part(d.from_ === 'photo' ? 'Drawn from a photo of a living one' : 'Drawn from a museum specimen', credit, d.sex ? `. A ${d.sex}.` : '.');
    if (d.colour) part('Colors', 'Museum insects fade, so some are set by eye to match living ones.');
    part('Estimated', `How it holds its ${d.posed ?? 'legs and feelers'}${d.wings ? `, and its wings, which follow ${d.wings}` : ''}.`);
  });

/** `folder`: the species' own, "species/monarch/". */
export const openProof = (name: string, folder: string): Promise<void> =>
  show<Evidence>(name, `exo/${folder}evidence.json`, (e, part) => {
    const { credit, record, place, date } = e.specimen;
    const from = [place, date && collected(date)].filter(Boolean).join(', ');
    const photo = /^Drawn from a (photo[^:]*): (.*)$/.exec(credit); // no specimen: a living one
    const who = photo?.[2] ?? credit;
    part(photo ? `Drawn from a ${photo[1]}` : record ? 'Traced from one specimen' : 'Traced from scans', record?.startsWith('https://') ? link(who, record) : who, from ? `. ${sentence(from)} ` : '. ', e.sex === 'unknown' ? 'Sex unknown. ' : new RegExp(`\\b${e.sex}\\b`, 'i').test(e.form) ? '' : `${sentence(e.sex)} `, sentence(e.form));
    const living = [...new Set(e.living)];
    part('Colors checked on the living', `Against ${living.length} seen on iNaturalist. `, numbered(living, 'Sighting'));
    const facts = factsOf(e);
    if (facts.length) {
      const told = facts.flatMap((p) => {
        const what = `${sentence(`${p.what}: ${p.fact}`)} `;
        const href = p.links?.find((l) => l.startsWith('https://'));
        return href ? [what, link(p.level === 'genus' ? '(its genus)' : '(this insect)', href, `Source for ${p.what}`), ' '] : [what];
      });
      part('Measured or described', ...told);
    }
    const sources = [...new Set(e.parts.filter((p) => p.basis === 'sourced').flatMap((p) => p.links ?? []))];
    part('From published sources', `${sentence(partsOn({ ...e, parts: e.parts.filter((p) => !facts.includes(p)) }, 'sourced').join(', '))} `, numbered(sources, 'Source'));
    const guessed = partsOn(e, 'estimated');
    if (guessed.length) part('Estimated: no source found', sentence(guessed.join(', ')));
    const simple = partsOn(e, 'simplified');
    if (simple.length) part('Simpler than life', sentence(simple.join(', ')));
    if (e.notes?.length) part('Still to improve', e.notes.map((n) => sentence(n.replace(/\s*\([^()]*\)$/, ''))).join(' '));
  });
