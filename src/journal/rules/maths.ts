export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before a, 1 after b, a smooth S in between. */
export const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** `ease` over distances, where halving matters as much at 20 as at 0.2. */
export const easeLog = (a: number, b: number, v: number) => ease(Math.log(a), Math.log(b), Math.log(v));
/** How much of the way to go this frame, so motion takes the same time at 30 and at 120 frames a second. */
export const follow = (rate: number, dt: number) => 1 - Math.exp(-dt * rate);
/** The same every time: a plant must not change from one visit to the next. */
export function chance(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
