// The words of an insect's evidence sheet (ui/proof.ts shows it).
import { MONTHS } from './season.ts';

/** public/journal/exo/species/<slug>/evidence.json, by Exo's makers */
export interface Evidence {
  /** no `record`: put together from scans, not one specimen */
  specimen: { credit: string; record?: string | null; date?: string | null; place?: string | null };
  sex: string;
  form: string;
  living: string[];
  /** for one at risk, in place of `living`: how many photos there were. Their pages say where it was seen */
  unlinked?: number;
  parts: { what: string; basis: 'sourced' | 'estimated' | 'simplified'; links?: string[]; level?: 'species' | 'genus' | 'family' | 'order'; fact?: string }[];
  notes?: string[];
}

interface Shot {
  who: string;
  lic: string;
  link: string;
}
/** What a drawing without a body in three dimensions rests on: public/journal/drawn/credits.json, by the picture's name. */
export interface DrawnFrom {
  /** a museum specimen, a photo of a living one, its field marks alone, or many photos of living ones (`seen`; `credit` is then the specimen that lent its wings); the young have `photos` in its place */
  from_?: 'museum' | 'photo' | 'marks' | 'life';
  credit?: string;
  link?: string;
  /** some of the photos of living ones it was drawn and checked beside */
  seen?: Shot[];
  sex?: string;
  /** whose veins its wings follow */
  wings?: string;
  /** a feature its specimen had lost */
  added?: string;
  /** colors that fade in a drawer were set by eye */
  colour?: 1;
  /** the limbs drawn by eye, when not all of them: "front legs and feelers" */
  posed?: string;
  photos?: (Shot & { of: string; kin?: 1 })[];
  /** drawn from the animal's anatomy; the photo was only to check it */
  hand?: 1;
  /** the animal in it is the drawing of the adult */
  own?: 1;
  /** the photos its place was drawn from */
  set?: Shot[];
  /** the eggs come from written descriptions */
  words?: 1;
  /** the empty case and the new adult are two drawings */
  adult?: 1;
  /** set in a drawn place */
  place?: 1;
}
/** "(c) Ann Lee, some rights reserved (CC BY)" is "Ann Lee, CC BY". */
export const byline = (p: { who: string; lic: string }) => `${p.who.replace(/^\(c\) |, (some|no) rights reserved.*$/g, '')}, ${p.lic}`;

/** Its makers write British English; the page does not. */
const american = (text: string) =>
  text
    .replace(/olour/g, 'olor')
    .replace(/metre/g, 'meter')
    .replace(/\bgrey/g, 'gray')
    .replace(/\bGrey/g, 'Gray')
    .replace(/onis(e|es|ed|ing)\b/g, 'oniz$1')
    .replace(/\b(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December)\b/g, '$2 $1');
export const sentence = (text: string) => american(text ? `${text[0]!.toUpperCase()}${text.slice(1).replace(/\.$/, '')}.` : '');
/** What was measured in this very insect, or in its genus: worth spelling out. The rest comes from wider relatives. */
export const factsOf = (e: Evidence) => e.parts.filter((p) => p.fact && p.fact !== 'none' && (p.level === 'species' || p.level === 'genus'));
/** The parts known on one basis, each named once. */
export const partsOn = (e: Evidence, basis: Evidence['parts'][number]['basis']) => [...new Set(e.parts.filter((p) => p.basis === basis).map((p) => p.what))];
/** "Mar 29, 1961"; "Aug 1920" for a month, also one written as its first day to its last. */
export function collected(date: string): string {
  const m = /^(\d{4})-(\d\d)(?:-(\d\d))?(\/\1-\2-\d\d)?$/.exec(date);
  if (!m) return date;
  const month = MONTHS[Number(m[2]) - 1];
  return m[3] && !m[4] ? `${month} ${Number(m[3])}, ${m[1]}` : `${month} ${m[1]}`;
}
