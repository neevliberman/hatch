// The one fact on this screen, with at most two things to do about it. For an open insect the card says it.
import { $, make } from './dom.ts';

export interface Act {
  text: string;
  go?(): void;
  /** it opens a page instead */
  href?: string;
  /** the one thing this screen is for */
  main?: boolean;
}
export interface Tip {
  text?: string;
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
  const words = tip ? [tip.text, tip.pick?.name, ...acts.map((a) => a.text + (a.href ?? ''))].join('|') : '';
  todo = tip;
  if (words === was) return;
  was = words;
  const box = $('tip');
  const held = box.contains(document.activeElement);
  const text = make('span', tip?.text);
  text.classList.toggle('whole', acts.length > 2);
  const pick = make('button', '', 'pick');
  pick.append(make('span', `${tip?.pick?.why}: `), tip?.pick?.name ?? '');
  pick.onclick = () => todo?.pick?.go();
  const buttons = acts.map((a, k) => {
    const el = a.href ? Object.assign(make('a', a.text), { href: a.href, target: '_blank', rel: 'noopener' }) : make('button', a.text);
    el.className = a.main ? 'act main' : 'act';
    el.onclick = () => todo?.acts?.[k]?.go?.();
    return el;
  });
  box.replaceChildren(...(tip?.text ? [text] : []), ...(tip?.pick ? [pick] : []), ...buttons);
  if (held) box.querySelector<HTMLElement>('button, a')?.focus({ preventScroll: true });
}
