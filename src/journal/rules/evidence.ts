// The words of an insect's evidence sheet (ui/proof.ts shows it).
import { MONTHS } from './season.ts';

/** public/journal/exo/species/<slug>/evidence.json, by Exo's makers */
export interface Evidence {
  /** no `record`: put together from scans, not one specimen */
  specimen: { credit: string; record?: string | null; date?: string | null; place?: string | null };
  sex: string;
  form: string;
  living: string[];
  parts: { what: string; basis: 'sourced' | 'estimated' | 'simplified'; links?: string[]; level?: 'species' | 'genus' | 'family' | 'order'; fact?: string }[];
  notes?: string[];
}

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
