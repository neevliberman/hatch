// What the visitor wrote down of their searches for at-risk insects.
import type { Kept, Search } from '../kept.ts';

export const amount = (n: number) => (n < 50 ? 'a few' : n < 200 ? 'about 50' : '200 or more');
/** The searches of one insect's area. */
export const searchesOf = (kept: Kept, id: number, [lng, lat]: readonly [number, number, ...unknown[]]) =>
  kept.searches.filter((l) => l.id === id && Math.hypot(l.lng - lng, l.lat - lat) < 0.01);
/** "Jun 2: you checked about 50 plants and found nothing." */
export const sayWhatWasFound = (l: Search, date: string) => `${date}: you checked ${amount(l.n)} plants and found ${l.found ? 'signs' : 'nothing'}.`;
