export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`no #${id} on the page`);
  return el as T;
}
/** A mouse or trackpad leads here, not a finger: words say "click", and what only a finger can do is not asked for. */
export const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
export const TAP = mouse ? 'Click' : 'Tap';
/** Set text only when it changed, so a screen reader is not told the same thing twice. */
export function say(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}
export function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = ''): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}
