// The one fact on this screen, with at most two things to do about it, and for "Could it live here?" the list behind the answer. For an open insect the card says it.
import { $, make } from './dom.ts';

export interface Act {
  text: string;
  go?(): void;
  /** it opens a page instead */
  href?: string;
  /** the one thing this screen is for */
  main?: boolean;
}
/** One line of a list: what it is about, and its things, each with a mark. */
export interface Row {
  of: string;
  /** `colour`: its dots on the map; `have`: whether it was photographed here */
  items: readonly { name: string; colour?: string; have?: boolean }[];
}
export interface Tip {
  /** the answer in a few words, before the reason */
  head?: string;
  text?: string;
  rows?: readonly Row[];
  acts?: readonly Act[];
  /** an insect to look for: why, and its name */
  pick?: { why: string; name: string; go(): void };
}

let was = '';
/** What the buttons do now: it may have changed while the words did not. */
let todo: Tip | null = null;
/** Cheap to call often: the page changes only when the words do, so a button keeps its place under the finger. */
export function setTip(tip: Tip | null): void {
  const acts = tip?.acts ?? [];
  const words = tip ? [tip.head, tip.text, JSON.stringify(tip.rows), tip.pick?.name, ...acts.map((a) => a.text + (a.href ?? ''))].join('|') : '';
  todo = tip;
  if (words === was) return;
  was = words;
  const box = $('tip');
  const held = box.contains(document.activeElement);
  const text = make('span', tip?.text);
  if (tip?.head) text.prepend(make('strong', tip.head), ' ');
  text.classList.toggle('whole', acts.length > 2 || tip?.rows !== undefined);
  const pick = make('button', '', 'pick');
  pick.append(make('span', `${tip?.pick?.why}: `), tip?.pick?.name ?? '');
  pick.onclick = () => todo?.pick?.go();
  const buttons = acts.map((a, k) => {
    const el = a.href ? Object.assign(make('a', a.text), { href: a.href, target: '_blank', rel: 'noopener' }) : make('button', a.text);
    el.className = a.main ? 'act main' : 'act';
    el.onclick = () => todo?.acts?.[k]?.go?.();
    return el;
  });
  const rows = (tip?.rows ?? []).map((r) => {
    const el = make('p', '', 'needs');
    const items = r.items.map((i) => {
      const it = make('span', i.name, i.have === undefined ? 'dot' : i.have ? 'have' : 'not');
      if (i.colour) it.style.setProperty('--own', i.colour);
      if (i.have === false) it.append(make('span', ', no photos', 'aside'));
      return it;
    });
    el.append(make('span', `${r.of} `, 'of'), ...items);
    return el;
  });
  box.replaceChildren(...(tip?.text ? [text] : []), ...rows, ...(tip?.pick ? [pick] : []), ...buttons);
  if (held) box.querySelector<HTMLElement>('button, a')?.focus({ preventScroll: true });
}
