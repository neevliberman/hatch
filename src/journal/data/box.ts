// Reads the files pipeline/journal/box.py writes: a JSON label, then plain number arrays. See there for the layout.

export interface Box<M> {
  meta: M;
  u8(name: string): Uint8Array;
  u16(name: string): Uint16Array;
  u32(name: string): Uint32Array;
}

type Entry = [type: 'u8' | 'd8' | 'u16' | 'd16' | 'u32', offset: number, count: number];
const MAGIC = 0x0a314a48; // "HJ1\n"

export function openBox<M>(raw: ArrayBuffer): Box<M> {
  const view = new DataView(raw);
  if (raw.byteLength < 8 || view.getUint32(0, true) !== MAGIC) throw new Error('not a journal file');
  const body = 8 + view.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 8, body - 8))) as { meta: M; arrays: Record<string, Entry> };
  const find = (name: string, types: Entry[0][]): Entry => {
    const e = head.arrays[name];
    if (!e || !types.includes(e[0])) throw new Error(`no ${types[0]} "${name}" in this file`);
    return e;
  };
  return {
    meta: head.meta,
    u8(name) {
      const [type, at, n] = find(name, ['u8', 'd8']);
      const stored = new Uint8Array(raw, body + at, n);
      return type === 'u8' ? stored : runningSum(new Uint8Array(n), (k) => stored[k]!);
    },
    u16(name) {
      const [type, at, n] = find(name, ['u16', 'd16']);
      if (type === 'u16') return new Uint16Array(raw, body + at, n);
      const low = new Uint8Array(raw, body + at, n);
      const high = new Uint8Array(raw, body + at + n, n);
      return runningSum(new Uint16Array(n), (k) => low[k]! | (high[k]! << 8));
    },
    u32(name) {
      const [, at, n] = find(name, ['u32']);
      return new Uint32Array(raw, body + at, n);
    },
  };
}

/** Differences back to values; the array's own width does the wrapping round. */
function runningSum<A extends Uint8Array | Uint16Array>(out: A, step: (k: number) => number): A {
  let v = 0;
  for (let k = 0; k < out.length; k++) {
    v += step(k);
    out[k] = v;
    v = out[k]!;
  }
  return out;
}
