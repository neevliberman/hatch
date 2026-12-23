// What the meadow sounds like: the switch. WebAudio only, and silent until on() is called from a tap. Load it with
// import() when the visitor first taps the ear.
//
//   voices.ts  the songs, sample by sample, and where their figures come from
//   hear.ts    who is heard on a day, at an hour, in the cold
//   mixer.ts   the WebAudio graph; forge.ts has its loops written off the main thread

import { voices } from './forge.ts';
import { hear, type Scene } from './hear.ts';
import { Mixer } from './mixer.ts';
import type { Voice, WingKind } from './voices.ts';

export type { Heard, Level, Scene } from './hear.ts';

/** A scene is taken up at most this often, in ms; a wing is heard at most every WING_GAP. */
const SCENE_GAP = 120;
const WING_GAP = 250;

let ctx: AudioContext | null = null;
let mixer: Mixer | null = null;
let playing = false;
let last: Scene | null = null;
let applied = 0;
let lastWing = 0;
let due: ReturnType<typeof setTimeout> | undefined;
let sleep: ReturnType<typeof setTimeout> | undefined;

const isWing = (kind: string): kind is WingKind => Object.hasOwn(voices.WINGS, kind);

function apply(): void {
  due = undefined;
  applied = performance.now();
  if (playing && last) mixer?.scene(last);
}

async function wake(): Promise<void> {
  if (!playing || document.hidden || !ctx || ctx.state === 'running') return;
  await ctx.resume().catch(() => {});
}

function build(): { ctx: AudioContext; mixer: Mixer } {
  ctx = new AudioContext({ latencyHint: 'playback' });
  mixer = new Mixer(ctx, true);
  // One silent sample, played inside the tap, unlocks sound on a phone.
  const source = ctx.createBufferSource();
  source.buffer = ctx.createBuffer(1, 1, 22050);
  source.connect(ctx.destination);
  source.start(0);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void wake();
    else if (playing) void ctx?.suspend();
  });
  // A phone call or Siri can stop the context; the next touch brings it back.
  addEventListener('pointerup', () => void wake(), { passive: true });
  return { ctx, mixer };
}

export const chorus = {
  get playing(): boolean {
    return playing;
  },

  /** Must be called inside the tap: iOS only unlocks audio there. True once sound is running. */
  async on(): Promise<boolean> {
    if (typeof AudioContext === 'undefined') return false;
    clearTimeout(sleep);
    const now = ctx && mixer ? { ctx, mixer } : build();
    playing = true;
    const awake = wake();
    now.mixer.glide(now.mixer.out.gain, 1);
    apply();
    await awake;
    return now.ctx.state === 'running';
  },

  /** Fades for 0.8 s, then suspends the audio context. */
  off(): void {
    if (!playing || !ctx || !mixer) return;
    playing = false;
    const { gain } = mixer.out;
    gain.cancelScheduledValues(ctx.currentTime);
    gain.setTargetAtTime(0, ctx.currentTime, 0.17);
    clearTimeout(sleep);
    sleep = setTimeout(() => {
      if (!playing) void ctx?.suspend();
    }, 850);
  },

  /** What is to be heard now. Call it as often as you like, playing or not. */
  scene(scene: Scene): void {
    last = scene;
    if (!playing || due !== undefined) return;
    const wait = SCENE_GAP - (performance.now() - applied);
    if (wait <= 0) apply();
    else due = setTimeout(apply, wait);
  },

  /** Wings going past, by the insect's kind (`k` in species.ts). One we have no sound for is silent. */
  wing(kind: string): void {
    if (!playing || ctx?.state !== 'running' || !isWing(kind)) return;
    const now = performance.now();
    if (now - lastWing < WING_GAP) return;
    lastWing = now;
    mixer?.wing(kind);
  },

  /** The level of each voice in a scene, after calendar, hour and cold. Sound on or off. */
  hear,

  /** The same graph into a file, to listen to or to test. `scene` is one scene, or a list of [second, scene] to try a
   *  change; `solo` is the one voice to be heard. */
  offline(
    { scene, seconds = 20, rate = 44100, wing, solo }: {
      scene?: Scene | readonly [second: number, scene: Scene][];
      seconds?: number;
      rate?: number;
      wing?: WingKind;
      solo?: Voice;
    } = {},
  ): Promise<AudioBuffer> {
    const file = new OfflineAudioContext(2, Math.round(seconds * rate), rate);
    const graph = new Mixer(file, false, solo);
    const steps = isSteps(scene) ? scene : scene ? [[0, scene] as const] : [];
    for (const [second, next] of steps) {
      if (second) void file.suspend(second).then(() => {
        graph.scene(next);
        void file.resume();
      });
      else graph.scene(next);
    }
    if (wing) graph.wing(wing, 1);
    return file.startRendering();
  },
};

type Steps = readonly [second: number, scene: Scene][];
const isSteps = (scene: Scene | Steps | undefined): scene is Steps => Array.isArray(scene);
