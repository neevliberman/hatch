// The meadow's sound as a WebAudio graph: every voice through its own gain into one bus, then a limiter. The same graph
// plays live and into a file.

import { forge, voices } from './forge.ts';
import { BEDS, clamp, hear, type Level, type Scene, SINGERS, smooth } from './hear.ts';
import type { Bed, Singer, Sound, Voice, WingKind } from './voices.ts';

/** How loud each is at its fullest. */
const LOUD: Record<Voice, number> = {
  katydid: 0.3,
  treecricket: 0.15,
  fieldcricket: 0.14,
  cicada: 0.3,
  grasshopper: 0.2,
  bumblebee: 0.1,
  honeybee: 0.075,
  grass: 0.075,
  rustle: 0.13,
  low: 0.12,
};
const LOUD_WING = 0.04;

/** Takes back the make-up gain that the compressor adds by itself. */
const TRIM = 0.45;

/** Seconds in which a gain or a side covers two thirds of the way to a new value. */
const GLIDE = 0.5;

/** How long a voice that has gone silent keeps its loops, in ms. */
const KEEP = 4000;

/** These sing slower in the cold, so their loops are written for a temperature. */
const COLD_BLOODED: ReadonlySet<Voice> = new Set<Singer>(['katydid', 'treecricket', 'fieldcricket']);

const isBed = (voice: Voice): voice is Bed => (BEDS as Voice[]).includes(voice);

/** Straight up to 0.3, then bends; can never pass 0.47 (-6.6 dBFS). */
function ceiling(): Float32Array<ArrayBuffer> {
  const knee = 0.3;
  const most = 0.47;
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) {
    const x = i / (curve.length - 1) * 2 - 1;
    const size = Math.abs(x);
    const bent = size < knee ? size : knee + (most - knee) * Math.tanh((size - knee) / (most - knee));
    curve[i] = Math.sign(x) * bent;
  }
  return curve;
}

/** One loop of a voice as it plays. */
interface Part {
  source: AudioBufferSourceNode;
  gain: GainNode;
  side: StereoPannerNode;
  seat: number;
  home: number;
  near: number;
}

/** A voice's loops playing together. */
interface Choir {
  gain: GainNode;
  parts: Part[];
}

interface Channel extends Level {
  /** Its loops, and the temperature they were written for. */
  loops: AudioBuffer[] | null;
  writtenFor: number;
  wanted: number;
  writing: boolean;
  choir: Choir | null;
  rest?: ReturnType<typeof setTimeout>;
}

export class Mixer {
  /** The last gain before the speakers. */
  readonly out: GainNode;
  private readonly bus: GainNode;
  private readonly channels = new Map<Voice, Channel>();
  private readonly wings = new Map<WingKind, AudioBuffer>();
  private readonly ctx: BaseAudioContext;
  private readonly live: boolean;
  private readonly heard: readonly Voice[];

  /** `live` is false when it plays into a file: then loops are written at once and nothing is left to chance. `solo`
   *  keeps every other voice out. */
  constructor(ctx: BaseAudioContext, live: boolean, solo?: Voice) {
    this.ctx = ctx;
    this.live = live;
    this.heard = solo ? [solo] : [...BEDS, ...SINGERS];
    this.bus = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -20;
    limiter.knee.value = 8;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.3;
    const trim = ctx.createGain();
    trim.gain.value = TRIM;
    const top = ctx.createWaveShaper();
    top.curve = ceiling();
    this.out = ctx.createGain();
    this.out.gain.value = live ? 0 : 1;
    this.bus.connect(limiter).connect(trim).connect(top).connect(this.out).connect(ctx.destination);
  }

  glide(param: AudioParam, to: number): void {
    const now = this.ctx.currentTime;
    if (!this.live && !now) {
      param.setValueAtTime(to, 0);
      return;
    }
    param.cancelScheduledValues(now);
    param.setTargetAtTime(to, now, GLIDE);
  }

  private buffer({ rate, channels }: Sound): AudioBuffer {
    const buffer = this.ctx.createBuffer(channels.length, channels[0]!.length, rate);
    channels.forEach((samples, i) => buffer.getChannelData(i).set(samples));
    return buffer;
  }

  /** Bring every voice to what the scene asks for. */
  scene(scene: Scene): void {
    const heard = hear(scene);
    for (const voice of this.heard) {
      const { a, pan } = heard[voice];
      const channel = this.channel(voice);
      channel.wanted = COLD_BLOODED.has(voice) ? clamp(Math.round(heard.T / 2) * 2, 46, 100) : 0;
      const moved = Math.abs(a - channel.a) > 0.004 || !a !== !channel.a || Math.abs(pan - channel.pan) > 0.03;
      if (moved) Object.assign(channel, { a, pan });

      const stale = !channel.loops || Math.abs(channel.writtenFor - channel.wanted) > (this.live ? 2 : 0);
      if (channel.a && stale) this.write(voice, channel);
      else if (channel.a && !channel.choir) this.start(voice, channel);
      else if (moved && channel.choir) this.mix(voice, channel, channel.choir);
    }
  }

  private channel(voice: Voice): Channel {
    let channel = this.channels.get(voice);
    if (!channel) {
      channel = { a: 0, pan: 0, loops: null, writtenFor: 0, wanted: 0, writing: false, choir: null };
      this.channels.set(voice, channel);
    }
    return channel;
  }

  /** Write a voice's loops for the temperature wanted now, then let them take over. */
  private write(voice: Voice, channel: Channel): void {
    if (channel.writing) return;
    channel.writing = true;
    const tempF = channel.wanted;
    const seats = voices.SEATS[voice];
    const loops: AudioBuffer[] = [];
    let left = seats.length;
    const done = (seat: number, sound: Sound) => {
      loops[seat] = this.buffer(sound);
      if (--left) return;
      channel.writing = false;
      if (!channel.a) return; // it fell silent meanwhile
      channel.loops = loops;
      channel.writtenFor = tempF;
      this.end(channel);
      this.start(voice, channel);
      if (Math.abs(channel.wanted - tempF) > 2) this.write(voice, channel);
    };
    seats.forEach((_, seat) => {
      if (this.live) forge([voice, seat, tempF], (sound) => done(seat, sound));
      else done(seat, voices.loop(voice, seat, tempF));
    });
  }

  private start(voice: Voice, channel: Channel): void {
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.bus);
    const parts = channel.loops!.flatMap((loop, seat) => {
      const { pan, far } = voices.SEATS[voice][seat]!;
      // Singers all start at the top of their loops, which keeps katydids alternating and tree crickets in step.
      if (!isBed(voice)) return [this.part(gain, loop, { seat, home: pan, near: 1 / (1 + 2.2 * far) })];
      // A bed is one mono loop played twice, out of step, which makes the air wide.
      const chance = () => (this.live ? Math.random() * 0.5 : 0);
      return [
        this.part(gain, loop, { seat, home: -0.75, near: 1 }, 0.971, chance()),
        this.part(gain, loop, { seat, home: 0.75, near: 1 }, 1.037, 0.43 + chance()),
      ];
    });
    channel.choir = { gain, parts };
    this.mix(voice, channel, channel.choir, true);
  }

  /** Start one loop, `from` a share of the way into it. */
  private part(
    to: GainNode, loop: AudioBuffer, place: Pick<Part, 'seat' | 'home' | 'near'>, speed = 1, from = 0,
  ): Part {
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    const side = this.ctx.createStereoPanner();
    source.buffer = loop;
    source.loop = true;
    source.playbackRate.value = speed;
    source.connect(gain).connect(side).connect(to);
    source.start(0, from * loop.duration);
    return { source, gain, side, ...place };
  }

  /** Set a voice's level and side. The far ones are heard first; closer ones join as there are more. */
  private mix(voice: Voice, channel: Channel, choir: Choir, fresh = false): void {
    const { a, pan } = channel;
    const seats = voices.SEATS[voice].length;
    this.glide(choir.gain.gain, LOUD[voice] * Math.pow(a, seats < 2 ? 0.5 : 0.4));
    for (const { gain, side, seat, home, near } of choir.parts) {
      const joins = seat / (seats + 2);
      const loud = near * (seats < 2 ? Math.sqrt(a) : smooth(joins - 0.15, joins + 0.2, a));
      const place = clamp(home * 0.85 + pan * 0.5, -0.95, 0.95);
      if (fresh) {
        gain.gain.value = loud;
        side.pan.value = place;
      } else {
        this.glide(gain.gain, loud);
        this.glide(side.pan, place);
      }
    }
    clearTimeout(channel.rest);
    if (a || !this.live) return;
    channel.rest = setTimeout(() => {
      if (channel.a) return;
      this.end(channel);
      channel.loops = null;
    }, KEEP);
  }

  /** Fade a voice's loops out and let them go. */
  private end(channel: Channel): void {
    const { choir } = channel;
    if (!choir) return;
    channel.choir = null;
    this.glide(choir.gain.gain, 0);
    const stop = this.ctx.currentTime + 3;
    for (const { source } of choir.parts) source.stop(stop);
    choir.parts[0]!.source.onended = () => choir.gain.disconnect();
  }

  /** Wings going past, from one side to the other: 1 from left to right, -1 back. */
  wing(kind: WingKind, way = Math.random() < 0.5 ? -1 : 1): void {
    let sound = this.wings.get(kind);
    if (!sound) this.wings.set(kind, (sound = this.buffer(voices.wing(kind))));
    const now = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    const side = this.ctx.createStereoPanner();
    source.buffer = sound;
    source.playbackRate.value = this.live ? 0.96 + Math.random() * 0.08 : 1;
    gain.gain.value = LOUD_WING;
    side.pan.setValueAtTime(-0.8 * way, now);
    side.pan.linearRampToValueAtTime(0.8 * way, now + sound.duration);
    source.connect(gain).connect(side).connect(this.bus);
    source.onended = () => side.disconnect();
    source.start(now);
  }
}
