// The label's first two lines, what and where, each as large as fits on its line beside the buttons. A name too long even for that
// takes two.
import { $, say } from './dom.ts';

const SMALLEST = 19; // pixels
let was = '';

function fit(id: string): void {
  const el = $(id);
  el.classList.remove('long');
  el.style.fontSize = '';
  const full = parseFloat(getComputedStyle(el).fontSize);
  const fits = Math.floor((full * $('title').clientWidth) / Math.max(1, el.offsetWidth));
  el.classList.toggle('long', fits < SMALLEST);
  if (fits < full) el.style.fontSize = `${Math.max(Math.min(full, SMALLEST), fits)}px`;
}

/** Cheap to call on every step of the season: it measures only when the words or their room changed. */
export function setLabel(what: string, where: string): void {
  const now = [what, where, innerWidth, innerHeight, document.body.className, $('b-ear').hidden, $('back').hidden].join();
  if (now === was) return;
  was = now;
  say($('what'), what);
  say($('where'), where);
  fit('what');
  fit('where');
}

// its own typeface may arrive after the first measuring
document.fonts.addEventListener('loadingdone', () => {
  if (!was) return;
  was = '';
  setLabel($('what').textContent ?? '', $('where').textContent ?? '');
});
