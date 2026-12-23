// Writes the loops in a worker, so drawing never stutters. If the page forbids one, writes them here, one at a time
// with a breath between. The worker is made from the text of voiceMaker: nothing is fetched and nothing is evaluated,
// and the content policy needs only `worker-src blob:`.

import { type Sound, type Voice, voiceMaker } from './voices.ts';

export const voices = voiceMaker();

type Order = [voice: Voice, seat: number, tempF: number];
interface Job {
  order: Order;
  done: (sound: Sound) => void;
}

// `voices` in the worker's own text is not the one above.
const workerText = () => `const voices = (${voiceMaker})();
onmessage = ({ data }) => {
  const sound = voices.loop(...data.order);
  postMessage({ id: data.id, sound }, sound.channels.map((channel) => channel.buffer));
};`;

const PAUSE = 24; // ms, so that a frame or two can be drawn between loops

/** Undefined until the first job, null once it is known that there can be none. */
let worker: Worker | null | undefined;
let lastId = 0;
const waiting = new Map<number, Job>();
const queue: Job[] = [];
let busy = false;

function writeHere(): void {
  if (busy || !queue.length) return;
  busy = true;
  setTimeout(() => {
    busy = false;
    const job = queue.shift();
    job?.done(voices.loop(...job.order));
    writeHere();
  }, PAUSE);
}

function hire(): Worker | null {
  try {
    const url = URL.createObjectURL(new Blob([workerText()], { type: 'text/javascript' }));
    const hired = new Worker(url);
    hired.onmessage = ({ data }: MessageEvent<{ id: number; sound: Sound }>) => {
      const job = waiting.get(data.id);
      waiting.delete(data.id);
      job?.done(data.sound);
    };
    // A forbidden worker may fail only now. What it was asked for is written here instead.
    hired.onerror = (event) => {
      event.preventDefault();
      worker = null;
      queue.push(...waiting.values());
      waiting.clear();
      writeHere();
    };
    return hired;
  } catch {
    return null;
  }
}

/** Have a loop written. `done` is called later, never at once. */
export function forge(order: Order, done: (sound: Sound) => void): void {
  if (worker === undefined) worker = hire();
  if (worker) {
    waiting.set(++lastId, { order, done });
    worker.postMessage({ id: lastId, order });
  } else {
    queue.push({ order, done });
    writeHere();
  }
}
