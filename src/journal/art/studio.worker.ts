// The worker's end of studio.ts.
import { type Order, work } from './easel.ts';

const page = self as unknown as { onmessage: (e: MessageEvent<{ id: number; order: Order }>) => void; postMessage(m: unknown, moved?: Transferable[]): void };
page.onmessage = ({ data: { id, order } }) => {
  work(order).then(
    (sheets) => page.postMessage({ id, sheets }, sheets.map((s) => s.pixels.buffer as ArrayBuffer)),
    (e: unknown) => page.postMessage({ id, error: String(e) }),
  );
};
