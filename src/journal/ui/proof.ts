// What an insect's 3D body rests on: the specimen it was traced from, the living ones its colors were compared with, and which of its
// finest parts come from a published source and which are estimates. Exo's own sheet for the species (evidence.json), fetched on a tap.
import { fileUrl } from '../../core/files.ts';
import { howCounted, STUDY } from '../data/counts.ts';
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
function write(tell: (part: Part) => void): HTMLElement[] {
  const out: HTMLElement[] = [];
  tell((title, ...what) => {
    const p = make('p');
    p.append(...what);
    out.push(make('h3', title), p);
  });
  return out;
}
/** Open the sheet with something else to read, in the same form. */
export function fillProof(title: string, tell: (part: Part) => void): void {
  $('proof-title').textContent = title;
  $('proof-l').replaceChildren(...write(tell));
  openSheet('proof');
}
/** Open the sheet, fetch what it is about, and let `tell` fill it in. How its numbers were counted (`row`: its place in the Atlas) comes last. */
async function show<T>(name: string, row: number, file: string, tell: (found: T, part: Part) => void): Promise<void> {
  const box = $('proof-l');
  $('proof-title').textContent = name;
  box.replaceChildren(make('p', 'Loading'));
  openSheet('proof');
  let found: T;
  try {
    const r = await fetch(fileUrl(`journal/${file}`));
    if (!r.ok) throw new Error(String(r.status));
    found = (await r.json()) as T;
  } catch {
    if ($('proof-title').textContent === name) box.replaceChildren(make('p', 'This did not load. Check your connection and try again.'));
    return;
  }
  if ($('proof-title').textContent !== name) return; // another insect's by now
  box.replaceChildren(
    ...write((part) => {
      tell(found, part);
      const how = howCounted(row);
      if (how) part('Rising or falling', how[0], link('Leuenberger and others, 2025', STUDY), how[1]);
    }),
  );
}

/** No link: the photo is of an at-risk insect, and its page would lead to where it was seen. */
const bylines = (shots: { who: string; lic: string; link: string }[]) => shots.flatMap((p, k) => [k ? '; ' : '', p.link ? link(byline(p), p.link) : byline(p)]);

/** An insect without a body in three dimensions, or one of its young: what its picture was drawn from. */
export const openDrawn = (name: string, row: number, picture: string, young: boolean): Promise<void> =>
  show<Record<string, DrawnFrom>>(name, row, 'drawn/credits.json', (all, part) => {
    const d = all[picture] ?? {};
    for (const p of d.photos ?? []) {
      const by = link(byline(p), p.link);
      if (!p.kin) part(d.hand ? 'Drawn from its anatomy, checked against a photo' : 'Drawn from a photo', by, '.');
      else part('Drawn from a related species', make('i', p.of), p.of.includes(' ') ? '. ' : ', not named more closely. ', 'No open photo of this one was found. Photo: ', by, '.');
    }
    if (d.own) part('Animal', 'The drawing of the adult.');
    if (d.words) part('Estimated', 'Drawn from written descriptions.');
    if (d.adult) part('Combined', 'The empty case and the adult are two drawings.');
    if (d.place) part('Setting', ...(d.set?.length ? ['Drawn from photos by ', ...bylines(d.set), '. '] : []), 'Not to scale.');
    if (d.photos?.some((p) => p.lic.endsWith('SA'))) part('License', 'Same as the photo.');
    if (young) return;
    const credit = d.credit ? (d.link?.startsWith('https://') ? link(d.credit, d.link) : d.credit) : '';
    if (d.from_ === 'life') {
      part('Drawn from photos of living ones', 'By ', ...bylines(d.seen ?? []), '.');
      if (credit) part('Wing veins', ...(d.wings ? [`Those of ${d.wings}: `] : ['From a museum specimen: ']), credit, '.');
    } else if (d.from_ === 'marks') part('Drawn from field marks', 'No open museum photo with spread wings was found.');
    else if (credit) part(d.from_ === 'photo' ? 'Drawn from a photo of a living one' : 'Drawn from a museum specimen', credit, d.sex ? `. A ${d.sex}.` : '.');
    if (d.colour) part('Colors', 'Some adjusted by eye, because museum specimens fade.');
    if (d.added) part('Added', `${d.added}, from photos of living ones.`);
    part('Estimated', `How it holds its ${d.posed ?? 'legs and feelers'}${d.wings && !(d.from_ === 'life' && credit) ? `, and its wings, which follow ${d.wings}` : ''}.`);
  });

/** `folder`: the species' own, "species/monarch/". */
export const openProof = (name: string, row: number, folder: string): Promise<void> =>
  show<Evidence>(name, row, `exo/${folder}evidence.json`, (e, part) => {
    const { credit, record, place, date } = e.specimen;
    const from = [place, date && collected(date)].filter(Boolean).join(', ');
    const photo = /^Drawn from a (photo[^:]*): (.*)$/.exec(credit); // no specimen: a living one
    const who = photo?.[2] ?? credit;
    part(photo ? `Drawn from a ${photo[1]}` : record ? 'Drawn from a museum specimen' : 'Drawn from scans', record?.startsWith('https://') ? link(who, record) : who, from ? `. ${sentence(from)} ` : '. ', e.sex === 'unknown' ? 'Sex unknown. ' : new RegExp(`\\b${e.sex}\\b`, 'i').test(e.form) ? '' : `${sentence(e.sex)} `, sentence(e.form));
    const living = [...new Set(e.living)];
    part('Colors checked', `Against ${e.unlinked ?? living.length} photos of living ones. `, e.unlinked ? 'They are not linked here, because it is at risk and they show where it lives.' : numbered(living, 'Photo'));
    const facts = factsOf(e);
    if (facts.length) {
      const told = facts.flatMap((p) => {
        const what = `${sentence(`${p.what}: ${p.fact}`)} `;
        const href = p.links?.find((l) => l.startsWith('https://'));
        return href ? [what, link(p.level === 'genus' ? '(its genus)' : '(this insect)', href, `Source for ${p.what}`), ' '] : [what];
      });
      part('Measured', ...told);
    }
    const sources = [...new Set(e.parts.filter((p) => p.basis === 'sourced').flatMap((p) => p.links ?? []))];
    part('Published sources', `${sentence(partsOn({ ...e, parts: e.parts.filter((p) => !facts.includes(p)) }, 'sourced').join(', '))} `, numbered(sources, 'Source'));
    const guessed = partsOn(e, 'estimated');
    if (guessed.length) part('Estimated', sentence(guessed.join(', ')));
    const simple = partsOn(e, 'simplified');
    if (simple.length) part('Simpler than life', sentence(simple.join(', ')));
    if (e.notes?.length) part('Still to improve', e.notes.map((n) => sentence(n.replace(/\s*\([^()]*\)$/, ''))).join(' '));
  });
