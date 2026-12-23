// The page's title, as large as fits on one line beside the buttons. A name too long even for that takes two.
import { $, say } from './dom.ts';

const SMALLEST = 20; // pixels
let was = '';

/** Cheap to call on every step of the season: it measures only when the words or their room changed. */
export function setTitle(text: string): void {
  const h1 = $('where');
  const now = [text, innerWidth, innerHeight, document.body.className, $('b-ear').hidden].join();
  if (now === was) return;
  was = now;
  say(h1, text);
  h1.classList.remove('long');
  h1.style.fontSize = '';
  const full = parseFloat(getComputedStyle(h1).fontSize);
  const fits = Math.floor((full * h1.clientWidth) / h1.scrollWidth); // scrollWidth is never under clientWidth
  h1.classList.toggle('long', fits < SMALLEST);
  h1.style.fontSize = `${Math.min(full, Math.max(SMALLEST, fits))}px`;
}

// its own typeface may arrive after the first measuring
document.fonts.addEventListener('loadingdone', () => {
  if (!was) return;
  was = '';
  setTitle($('where').textContent ?? '');
});
