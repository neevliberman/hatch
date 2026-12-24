// Where drawings are ordered. They are made in a worker, beside the page rather than in its way; where a browser has no canvas for workers
// (Safari before 16.4), the page draws them itself.
import type { Order, Sheet } from './easel.ts';

type Answer = { id: number; sheets: Sheet[]; error?: undefined } | { id: number; error: string };
interface Waiting {
  order: Order;
  done(sheets: Sheet[]): void;
  fail(e: unknown): void;
}
const waiting = new Map<number, Waiting>();
let worker: Worker | null | undefined;
let last = 0;
/** The pictures the worker has fetched, which the page's own record of its downloads does not list. */
export const fetched = new Set<string>();

const byHand = async (order: Order) => (await import('./easel.ts')).work(order);

function open(): Worker | null {
  try {
    if (!new OffscreenCanvas(1, 1).getContext('2d')) return null;
    const w = new Worker(new URL('./studio.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }: MessageEvent<Answer>) => {
      const o = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error === undefined) o?.done(data.sheets);
      else o?.fail(new Error(data.error));
    };
    // it could not start: whatever it was given is done here
    w.onerror = () => {
      w.terminate();
      worker = null;
      for (const o of waiting.values()) byHand(o.order).then(o.done, o.fail);
      waiting.clear();
    };
    return w;
  } catch {
    return null;
  }
}

export async function make(order: Order): Promise<Sheet[]> {
  const sheets = await hand(order);
  if (order.make === 'picture') fetched.add(order.url);
  return sheets;
}
function hand(order: Order): Promise<Sheet[]> {
  worker ??= worker === null ? null : open();
  if (!worker) return byHand(order);
  const id = ++last;
  return new Promise((done, fail) => {
    waiting.set(id, { order, done, fail });
    worker!.postMessage({ id, order });
  });
}
