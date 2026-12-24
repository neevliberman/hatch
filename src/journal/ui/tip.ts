// The one thing worth knowing on this screen, with at most one or two things to do about it. For an open insect the card says it.
import { $, make } from './dom.ts';

export interface Tip {
  text?: string;
  /** a pill beside it */
  act?: { text: string; go(): void };
  /** and another */
  also?: { text: string; go(): void };
  /** insects to look for: what each is good for, its name */
  picks?: { why: string; name: string; go(): void }[];
}

let was = '';
/** Cheap to call often: the page changes only when the words do, so a button keeps its place under the finger. */
export function setTip(tip: Tip | null): void {
  const words = tip ? [tip.text, tip.act?.text, tip.also?.text, ...(tip.picks ?? []).flatMap((p) => [p.why, p.name])].join('|') : '';
  todo = tip;
  if (words === was) return;
  was = words;
  const box = $('tip');
  const held = box.contains(document.activeElement);
  const act = make('button', tip?.act?.text, 'act');
  act.onclick = () => todo?.act?.go();
  const also = make('button', tip?.also?.text, 'act');
  also.onclick = () => todo?.also?.go();
  const picks = make('div', '', 'picks');
  tip?.picks?.forEach((p, k) => {
    const b = make('button');
    b.append(make('small', p.why), make('span', p.name));
    b.onclick = () => todo?.picks?.[k]?.go();
    picks.append(b);
  });
  box.replaceChildren(...(tip?.text ? [make('span', tip.text)] : []), ...(tip?.act ? [act] : []), ...(tip?.also ? [also] : []), ...(tip?.picks?.length ? [picks] : []));
  if (held) box.querySelector('button')?.focus({ preventScroll: true });
}
/** What the buttons do now: it may have changed while the words did not. */
let todo: Tip | null = null;
