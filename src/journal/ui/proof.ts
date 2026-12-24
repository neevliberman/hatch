// What an insect's 3D body rests on: the specimen it was traced from, the living ones its colors were compared with, and which of its
// finest parts come from a published source and which are estimates. Exo's own sheet for the species (evidence.json), fetched on a tap.
import { fileUrl } from '../../core/files.ts';
import { collected, type Evidence, factsOf, partsOn, sentence } from '../rules/evidence.ts';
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

/** `folder`: the species' own, "species/monarch/". */
export async function openProof(name: string, folder: string): Promise<void> {
  const box = $('proof-l');
  $('proof-title').textContent = name;
  box.replaceChildren(make('p', 'Looking it up...'));
  openSheet('proof');
  let e: Evidence;
  try {
    const r = await fetch(fileUrl(`journal/exo/${folder}evidence.json`));
    if (!r.ok) throw new Error(String(r.status));
    e = (await r.json()) as Evidence;
  } catch {
    if ($('proof-title').textContent === name) box.replaceChildren(make('p', 'This could not load. Check your connection and try again.'));
    return;
  }
  if ($('proof-title').textContent !== name) return; // another insect's by now
  const out: HTMLElement[] = [];
  const part = (title: string, ...what: (string | HTMLElement)[]) => {
    const p = make('p');
    p.append(...what);
    out.push(make('h3', title), p);
  };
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
  box.replaceChildren(...out);
}
