// The meadow's voices, written sample by sample: pure arithmetic, no WebAudio. Every singer is a loop that is left to
// play. Echo and distance are baked in, so a running voice costs one buffer source, one gain and one panner. All
// writing and filtering wraps round the end of the loop, so a loop has no seam. Loops differ in length and never line
// up.
//
// Song figures, with where they are from (SINA = Singing Insects of North America, orthsoc.org/sina):
//   katydid      2 or 3 pulses a phrase, 8 pulses/s at 22 C, a phrase about every 1 s, peak near 4 kHz (SINA 141a,
//                northern song)
//   treecricket  8 pulses (2,3,3) or 5 (2,3) a chirp, 52 pulses/s at 25 C, 2.7 to 2.9 kHz, chirps in 13 s + 40 = deg F
//                (SINA 585a)
//   fieldcricket 3 to 5 pulses (mean 3.5), pulse 18 ms, 39 ms apart, chirp 112 ms, 4.64 kHz, pause 0.44 to 1.8 s at
//                28 C (PMC3720581, table 1); slowing in the cold follows a related field cricket, 15 strokes/s at 50 F
//                to 29 at 100 F
//   cicada       15 to 30 s song that starts and ends as a steady buzz, 1 to 3.5 swells/s in pitch and loudness
//                (doi 10.5281/zenodo.6229400). No published carrier found: the 4.2 to 6 kHz band is an estimate.
//   grasshopper  45 clicks/s, broadband 3 to 8 kHz, flights of 1 to 3 s (Willey & Willey 1969, Arphia conspersa)
//   bumblebee    155 to 205 Hz wingbeat, about 180 (Bombus impatiens, par.nsf.gov 10161010)
//   honeybee     230 Hz hovering (PMC1312389), 222 Hz recorded near flowers

/** The singers a visitor can hear by name. */
export type Singer =
  | 'katydid' | 'treecricket' | 'fieldcricket' | 'cicada' | 'grasshopper' | 'bumblebee' | 'honeybee';

/** What lies under them: air in the grass, dry blades brushing, the low wind of winter. */
export type Bed = 'grass' | 'rustle' | 'low';

export type Voice = Singer | Bed;

/** The kinds of insect whose wings are heard as they pass. */
export type WingKind =
  | 'fly' | 'bee' | 'wasp' | 'hover' | 'dragon' | 'beetle' | 'bug' | 'hopper' | 'cicada' | 'katydid';

/** One loop, or one passing sound: samples from -1 to 1, one or two channels. */
export interface Sound {
  rate: number;
  channels: Float32Array<ArrayBuffer>[];
}

/** Where one voice of a kind sits. */
export interface Seat {
  /** Length of its loop. Primes, so that loops never line up. */
  seconds: number;
  /** How far off it is, 0 to 1. */
  far: number;
  /** Left (-1) to right (1). */
  pan: number;
}

export interface Voices {
  /** The loop of one seat (its place in SEATS) at a temperature, in deg F. The same arguments give the same samples. */
  loop(voice: Voice, seat: number, tempF: number): Sound;
  /** A single passing wingbeat. */
  wing(kind: WingKind): Sound;
  SEATS: Readonly<Record<Voice, readonly Seat[]>>;
  WINGS: Readonly<Record<WingKind, unknown>>;
}

/** Makes the voices. The worker is given this function as text (see forge.ts), so it may use nothing from outside
 *  itself: no imports, no constants of this file. A test holds it to that. */
export function voiceMaker(): Voices {
  type Samples = Float32Array<ArrayBuffer>;
  type Random = () => number;

  const RATE = 22050;
  const TURN = Math.PI * 2;

  const clamp = (x: number, low: number, high: number) => (x < low ? low : x > high ? high : x);

  const random = (seed: number): Random => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ---------- tools ----------

  /** Low-pass, high-pass or band-pass, in place. It runs round the loop twice and keeps the second lap, so its state at
   *  the end matches the start. */
  function filter(x: Samples, type: 'low' | 'high' | 'band', frequency: number, q: number): Samples {
    const w = TURN * Math.min(frequency, RATE * 0.47) / RATE;
    const c = Math.cos(w);
    const alpha = Math.sin(w) / (2 * q);
    const a0 = 1 + alpha;
    const b0 = (type === 'low' ? (1 - c) / 2 : type === 'high' ? (1 + c) / 2 : alpha) / a0;
    const b1 = (type === 'low' ? 1 - c : type === 'high' ? -1 - c : 0) / a0;
    const b2 = type === 'band' ? -b0 : b0;
    const a1 = -2 * c / a0;
    const a2 = (1 - alpha) / a0;
    const n = x.length;
    let z1 = 0;
    let z2 = 0;
    const step = (v: number) => {
      const y = b0 * v + z1;
      z1 = b1 * v - a1 * y + z2;
      z2 = b2 * v - a2 * y;
      return y;
    };
    for (let i = Math.max(0, n - RATE); i < n; i++) step(x[i]!); // the last second is lap enough
    for (let i = 0; i < n; i++) x[i] = step(x[i]!);
    return x;
  }

  /** Distance: treble goes first, and a far song arrives with its reflections off trunks and leaves. */
  function away(x: Samples, far: number, rnd: Random): void {
    if (far <= 0) return;
    const n = x.length;
    const dry = x.slice();
    const echoes = Math.round(6 + far * 14);
    for (let k = 0; k < echoes; k++) {
      const delay = 0.012 + rnd() * (0.06 + 0.2 * far);
      const gain = (rnd() < 0.5 ? -1 : 1) * 0.42 * far * Math.exp(-delay / 0.09);
      let from = n - Math.round(delay * RATE);
      for (let i = 0; i < n; i++) {
        x[i]! += dry[from]! * gain;
        if (++from === n) from = 0;
      }
    }
    filter(x, 'low', 3600 + 5600 * (1 - far), 0.6);
  }

  /** Bring the loudest sample of all the channels to 1. */
  function level(channels: Samples[]): void {
    let most = 1e-9;
    for (const x of channels) for (const v of x) most = Math.max(most, Math.abs(v));
    for (const x of channels) for (let i = 0; i < x.length; i++) x[i]! /= most;
  }

  /** One wing stroke of a cricket: a nearly pure tone that swells, then falls away. */
  function tone(x: Samples, at: number, seconds: number, frequency: number, loud: number, second: number): void {
    const n = x.length;
    const length = Math.round(seconds * RATE);
    let i = ((Math.round(at * RATE) % n) + n) % n;
    let phase = 0;
    for (let k = 0; k < length; k++) {
      const u = k / length;
      const swell = u < 0.4 ? Math.sin(u / 0.4 * Math.PI / 2) : Math.cos((u - 0.4) / 0.6 * Math.PI / 2);
      phase += TURN * frequency * (1.01 - 0.025 * u) / RATE;
      x[i]! += loud * swell * swell * (Math.sin(phase) + second * Math.sin(2 * phase));
      if (++i === n) i = 0;
    }
  }

  /** A slow wandering from 0 to 1 that joins up with itself. */
  function wander(n: number, cycles: number[], rnd: Random): Samples {
    const phases = cycles.map(() => rnd() * TURN);
    const out = new Float32Array(n);
    let low = 9;
    let high = -9;
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let k = 0; k < cycles.length; k++) sum += Math.sin(TURN * cycles[k]! * i / n + phases[k]!) / (k + 1.5);
      out[i] = sum;
      if (sum < low) low = sum;
      if (sum > high) high = sum;
    }
    for (let i = 0; i < n; i++) out[i] = (out[i]! - low) / (high - low);
    return out;
  }

  function noise(n: number, rnd: Random): Samples {
    const x = new Float32Array(n);
    for (let i = 0; i < n; i++) x[i] = rnd() * 2 - 1;
    return x;
  }

  // ---------- who sings, and where ----------

  // How fast they sing against temperature (deg F), each 1 at the temperature its figures were taken.
  const PACE = {
    /** SINA: chirps in 13 s + 40, so 2.85/s at 77 F. */
    treecricket: (tempF: number) => clamp((tempF - 40) / 13, 0.6, 4) / (37 / 13),
    /** 1 at 82.4 F. */
    fieldcricket: (tempF: number) => (15 + 0.28 * (clamp(tempF, 45, 100) - 50)) / 24.07,
    /** 1 at 71.6 F; the slope is borrowed from the tree cricket. */
    katydid: (tempF: number) => clamp((tempF - 40) / 31.6, 0.5, 1.5),
  };

  /** A seat with a singer in it: `many` voices folded into one far loop, or one with its own `pitch`. */
  interface SongSeat extends Seat {
    many?: number;
    pitch?: number;
  }
  /** `late`: answers half a phrase behind the others. */
  interface KatydidSeat extends SongSeat { late?: true }
  /** `mixed`: as many 5-pulse chirps as 8-pulse ones. */
  interface TreeCricketSeat extends SongSeat { mixed?: true }
  /** `pause`: seconds between chirps. */
  interface FieldCricketSeat extends SongSeat { pause?: number }
  /** One song of `song` seconds, `at` seconds into the loop, with `swells` a second. */
  interface CicadaSeat extends Seat { song: number; at: number; swells: number; pitch: number }
  interface GrasshopperSeat extends Seat { flights: { at: number; seconds: number }[] }
  /** Flights that cross from one side to the other. */
  interface BeeSeat extends Seat {
    pitch?: number;
    flights: { at: number; seconds: number; from: number; to: number }[];
  }

  const SEATS = {
    katydid: [
      { seconds: 13, far: 0.95, pan: -0.15, many: 5 },
      { seconds: 11, far: 0.5, pan: 0.55, pitch: 1.03, late: true },
      { seconds: 7, far: 0.25, pan: -0.5, pitch: 0.97 },
    ] as KatydidSeat[],
    treecricket: [
      { seconds: 13, far: 0.9, pan: 0.2, many: 4 },
      { seconds: 11, far: 0.6, pan: -0.7, pitch: 1.025 },
      { seconds: 7, far: 0.35, pan: 0.6, pitch: 0.985, mixed: true },
      { seconds: 5, far: 0.15, pan: -0.25, pitch: 1 },
    ] as TreeCricketSeat[],
    fieldcricket: [
      { seconds: 13, far: 0.9, pan: -0.3, many: 4 },
      { seconds: 11, far: 0.5, pan: 0.65, pitch: 1.03, pause: 0.72 },
      { seconds: 7, far: 0.2, pan: -0.55, pitch: 0.985, pause: 0.58 },
    ] as FieldCricketSeat[],
    cicada: [
      { seconds: 31, far: 0.95, pan: 0.35, song: 22, at: 3, swells: 1.55, pitch: 0.97 },
      { seconds: 29, far: 0.7, pan: -0.6, song: 19, at: 14, swells: 1.85, pitch: 1.03 },
      { seconds: 23, far: 0.45, pan: 0.15, song: 16, at: 7, swells: 1.7, pitch: 1 },
    ] as CicadaSeat[],
    grasshopper: [
      { seconds: 17, far: 0.6, pan: 0.6, flights: [{ at: 2.4, seconds: 1.5 }, { at: 10.6, seconds: 2.6 }] },
      { seconds: 13, far: 0.2, pan: -0.45, flights: [{ at: 5.1, seconds: 2.1 }] },
    ] as GrasshopperSeat[],
    bumblebee: [
      {
        seconds: 13, far: 0.5, pan: 0, flights: [
          { at: 1, seconds: 3.2, from: -0.9, to: 0.1 },
          { at: 6.1, seconds: 1.5, from: 0.1, to: 0.3 },
          { at: 8.6, seconds: 3.6, from: 0.3, to: 0.95 },
        ],
      },
      { seconds: 11, far: 0.1, pan: 0, pitch: 0.94, flights: [{ at: 2, seconds: 4.4, from: 0.9, to: -0.95 }] },
    ] as BeeSeat[],
    honeybee: [
      {
        seconds: 11, far: 0.5, pan: 0, flights: [
          { at: 0.6, seconds: 2.4, from: 0.8, to: 0.2 },
          { at: 3.7, seconds: 0.9, from: 0.2, to: 0.1 },
          { at: 5.4, seconds: 1.1, from: 0.1, to: -0.1 },
          { at: 7.4, seconds: 2.6, from: -0.1, to: -0.9 },
        ],
      },
      { seconds: 7, far: 0.15, pan: 0, pitch: 1.035, flights: [{ at: 1.2, seconds: 3, from: -0.95, to: 0.9 }] },
    ] as BeeSeat[],
    grass: [{ seconds: 19, far: 0, pan: 0 }] as Seat[],
    rustle: [{ seconds: 13, far: 0, pan: 0 }] as Seat[],
    low: [{ seconds: 17, far: 0, pan: 0 }] as Seat[],
  };

  // ---------- the songs ----------

  function katydid(seat: KatydidSeat, tempF: number, rnd: Random): Samples {
    const { many, pitch = 1 } = seat;
    const pace = PACE.katydid(tempF);
    const pulse = 1 / (8 * pace);
    const phrase = 1 / pace;
    const phrases = Math.max(3, Math.round(seat.seconds / phrase));
    const n = Math.round(phrases * phrase * RATE);
    const x = new Float32Array(n);
    for (let singer = 0; singer < (many ?? 1); singer++) {
      const start = many ? rnd() * phrase : seat.late ? phrase / 2 : 0; // neighbours alternate
      const loud = many ? 0.5 + rnd() * 0.5 : 1;
      const rest = many ? -1 : Math.floor(rnd() * phrases);
      for (let p = 0; p < phrases; p++) {
        if (p === rest || (many && rnd() < 0.12)) continue; // now and then one drops a phrase
        const r = rnd();
        const pulses = r < 0.6 ? 3 : r < 0.95 ? 2 : 4;
        const at = start + p * phrase + (rnd() - 0.5) * 0.03;
        for (let q = 0; q < pulses; q++) {
          const last = q === pulses - 1;
          const begin = at + q * pulse;
          const seconds = pulse * (last ? 0.74 : 0.6);
          const stroke = loud * (last ? 1 : 0.78);
          // The teeth of the file, one tick each, quickening.
          for (let t = 0; t < seconds;) {
            const u = t / seconds;
            const i = ((Math.round((begin + t) * RATE) % n) + n) % n;
            const fade = u > 0.9 ? (1 - u) * 10 : 1;
            x[i]! += stroke * (0.65 + 0.7 * rnd()) * Math.pow(u + 0.06, 0.55) * fade;
            t += (0.0031 - 0.0011 * u) * (0.85 + 0.3 * rnd());
          }
        }
      }
    }
    // The wing rings at three pitches.
    const upper = filter(x.slice(), 'band', 5400 * pitch, 6);
    const lower = filter(x.slice(), 'band', 3150 * pitch, 6);
    filter(x, 'band', 3950 * pitch, 5);
    for (let i = 0; i < n; i++) x[i]! += 0.45 * upper[i]! + 0.35 * lower[i]!;
    return x;
  }

  /** Neighbours fall into step with each other, but never exactly. */
  function treecricket(seat: TreeCricketSeat, tempF: number, rnd: Random): Samples {
    const { many, pitch = 1 } = seat;
    const pace = PACE.treecricket(tempF);
    const chirp = 1 / (37 / 13 * pace);
    const step = 1 / (52 * pace);
    const chirps = Math.round(seat.seconds / chirp);
    const x = new Float32Array(Math.round(chirps * chirp * RATE));
    const base = (2800 + 9 * (tempF - 77)) * pitch;
    for (let singer = 0; singer < (many ?? 1); singer++) {
      const start = (rnd() - 0.2) * chirp * 0.2;
      const loud = many ? 0.45 + rnd() * 0.55 : 1;
      const frequency = base * (many ? 0.97 + rnd() * 0.06 : 1);
      for (let p = 0; p < chirps; p++) {
        const short = rnd() < (seat.mixed ? 0.5 : 0.08);
        const groups = short ? [2, 3] : [2, 3, 3];
        const pulses = short ? 5 : 8;
        const soft = 0.9 + 0.1 * rnd();
        let t = start + p * chirp + (rnd() - 0.5) * 0.014;
        let pulse = 0;
        for (const group of groups) {
          for (let q = 0; q < group; q++) {
            pulse++;
            const rising = 0.55 + 0.45 * Math.sin(pulse / pulses * 1.9);
            tone(x, t, step * 0.8, frequency, loud * soft * rising, 0.05);
            t += step;
          }
          t += step * 0.35;
        }
      }
    }
    return x;
  }

  function fieldcricket(seat: FieldCricketSeat, tempF: number, rnd: Random): Samples {
    const { many, seconds, pitch = 1 } = seat;
    const pace = PACE.fieldcricket(tempF);
    const step = 0.0393 / pace;
    const x = new Float32Array(Math.round(seconds * RATE));
    for (let singer = 0; singer < (many ?? 1); singer++) {
      const pause = (many ? 0.55 + rnd() * 0.6 : seat.pause ?? 0.6) / pace;
      const loud = many ? 0.45 + rnd() * 0.55 : 1;
      const frequency = 4640 * pitch * (many ? 0.95 + rnd() * 0.1 : 1);
      const every = pause + 0.112 / pace;
      const chirps = Math.round(seconds / every);
      const start = rnd() * every;
      for (let p = 0; p < chirps; p++) {
        const r = rnd();
        const pulses = r < 0.55 ? 3 : r < 0.93 ? 4 : 5;
        const at = start + (p + (rnd() - 0.5) * 0.16) * seconds / chirps;
        for (let q = 0; q < pulses; q++) {
          const swell = [0.6, 0.9, 1, 0.95, 0.85][q]!;
          tone(x, at + q * step, 0.0184 / Math.sqrt(pace), frequency, loud * swell, 0.09);
        }
      }
    }
    return x;
  }

  /** A narrow band-pass whose pitch can move while it runs. `g` sets the pitch: tan(pi * frequency / RATE). */
  function resonator(): (v: number, g: number) => number {
    const damping = 0.15;
    let a = 0;
    let b = 0;
    return (v, g) => {
      const high = v - b;
      const band = 1 / (1 + g * (g + 2 * damping)) * (a + g * high);
      const low = b + g * band;
      a = 2 * band - a;
      b = 2 * low - b;
      return band;
    };
  }

  /** Steady buzz, swelling whine, steady buzz. */
  function cicada(seat: CicadaSeat, _tempF: number, rnd: Random): Samples {
    const { song, swells, pitch } = seat;
    const n = seat.seconds * RATE;
    const x = new Float32Array(n);
    const lower = resonator();
    const upper = resonator();
    const start = Math.round(seat.at * RATE);
    let swell = 0;
    let buzz = 0;
    let gLower = 0;
    let gUpper = 0;
    for (let k = 0; k < Math.round(song * RATE); k++) {
      const t = k / RATE;
      const left = song - t;
      const deep = clamp((t - 1.6) / 1.4, 0, 1) * clamp((left - 1) / 1.2, 0, 1);
      const edge = clamp(t / 1.8, 0, 1) * clamp(left / 1.3, 0, 1);
      swell += swells * (1 + 0.05 * Math.sin(t * 0.7)) / RATE;
      const wave = 0.5 - 0.5 * Math.cos(TURN * (swell % 1));
      const s = 1 - deep + deep * wave;
      // The pitch moves slowly enough to be set every 32 samples.
      if (!(k & 31)) {
        gLower = Math.tan(Math.PI * pitch * (4200 + 1500 * s) / RATE);
        gUpper = Math.tan(Math.PI * pitch * (6300 + 1400 * s) / RATE);
      }
      buzz += (205 + 25 * s) / RATE;
      const tick = Math.exp(-(buzz % 1) * 4.5);
      const v = (rnd() * 2 - 1) * (0.18 + tick) + (tick - 0.22) * 0.4;
      x[(start + k) % n] = (lower(v, gLower) + 0.35 * upper(v, gUpper)) * edge * edge * (0.16 + 0.84 * s);
    }
    return filter(x, 'high', 1800, 0.7);
  }

  /** The crackle of its wings in flight. */
  function grasshopper(seat: GrasshopperSeat, _tempF: number, rnd: Random): Samples {
    const n = seat.seconds * RATE;
    const x = new Float32Array(n);
    for (const { at, seconds } of seat.flights) {
      for (let t = 0; t < seconds; t += (1 + (rnd() - 0.5) * 0.05) / 45) {
        const u = t / seconds;
        const arc = 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.15));
        const click = (0.7 + 0.45 * rnd()) * Math.min(1, u * 7) * arc;
        const start = Math.round((at + t) * RATE);
        for (let k = 0; k < 110; k++) x[(start + k) % n]! += click * (rnd() * 2 - 1) * Math.exp(-k / 20);
      }
    }
    return filter(filter(x, 'high', 3000, 0.8), 'low', 7400, 0.8);
  }

  /** A bee's visits, in stereo. `harmonics`: how loud its wingbeat and each multiple of it are. */
  function bee(seat: BeeSeat, rnd: Random, wingbeat: number, harmonics: number[]): Samples[] {
    const n = seat.seconds * RATE;
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    // One flight: in, past, and away or down onto a flower.
    for (const { at, seconds, from, to } of seat.flights) {
      const length = Math.round(seconds * RATE);
      const start = Math.round(at * RATE);
      const flutter = [19, 27, 37].map((each) => Math.round(each * seconds));
      const bend = wander(length, [1, 2, 3, 5], rnd);
      const nearness = wander(length, [7, 11, 17], rnd);
      const shake = wander(length, flutter, rnd);
      const quiver = wander(length, flutter, rnd);
      let phase = rnd();
      let air = 0;
      for (let k = 0; k < length; k++) {
        const u = k / length;
        const loud = Math.pow(Math.sin(Math.PI * u), 1.6) * (0.6 + 0.22 * nearness[k]! + 0.18 * shake[k]!);
        const angle = (clamp(from + (to - from) * u, -1, 1) + 1) * Math.PI / 4;
        const drift = 0.972 + 0.05 * bend[k]! + 0.008 * quiver[k]!;
        phase += wingbeat * (seat.pitch ?? 1) * (1.012 - 0.024 * u) * drift / RATE;
        air += 0.3 * (rnd() * 2 - 1 - air);
        let s = 0;
        for (let h = 0; h < harmonics.length; h++) s += harmonics[h]! * Math.sin(TURN * (h + 1) * phase + h * h);
        s = (s + 1.6 * air * Math.exp(-(phase % 1) * 3)) * loud;
        const i = (start + k) % n;
        left[i]! += s * Math.cos(angle);
        right[i]! += s * Math.sin(angle);
      }
    }
    return [left, right];
  }

  // ---------- the beds ----------

  /** Soft air through standing grass. */
  function grass(seat: Seat, rnd: Random): Samples {
    const n = seat.seconds * RATE;
    const x = filter(filter(noise(n, rnd), 'low', 1150, 0.5), 'high', 260, 0.6);
    const hiss = filter(filter(noise(n, rnd), 'low', 3400, 0.5), 'high', 1300, 0.6);
    const gust = wander(n, [1, 2, 3, 5, 8], rnd);
    for (let i = 0; i < n; i++) x[i] = x[i]! * (0.3 + 0.7 * gust[i]!) + 0.34 * hiss[i]! * gust[i]! * gust[i]!;
    return x;
  }

  /** Dry blades and seed heads, brushing in the gusts. */
  function rustle(seat: Seat, rnd: Random): Samples {
    const n = seat.seconds * RATE;
    const gust = wander(n, [1, 2, 4, 7], rnd);
    const x = new Float32Array(n);
    for (let k = 0; k < seat.seconds * 520; k++) {
      const start = Math.floor(rnd() * n);
      const blow = gust[start]!;
      if (rnd() > blow * blow) continue;
      const length = Math.round(RATE * (0.004 + 0.02 * rnd() * rnd()));
      const loud = blow * (0.15 + 0.85 * Math.pow(rnd(), 5));
      for (let q = 0; q < length; q++) {
        x[(start + q) % n]! += loud * (rnd() * 2 - 1) * Math.sin(Math.PI * q / length);
      }
    }
    const hiss = noise(n, rnd);
    for (let i = 0; i < n; i++) x[i]! += 0.1 * gust[i]! * gust[i]! * hiss[i]!;
    return filter(filter(x, 'high', 1500, 0.6), 'low', 5200, 0.55);
  }

  /** Winter: wide, low, no pitch to it. */
  function low(seat: Seat, rnd: Random): Samples {
    const n = seat.seconds * RATE;
    const x = filter(filter(noise(n, rnd), 'low', 300, 0.5), 'high', 70, 0.6);
    const upper = filter(filter(noise(n, rnd), 'low', 800, 0.5), 'high', 300, 0.5);
    const gust = wander(n, [1, 2, 3], rnd);
    for (let i = 0; i < n; i++) x[i] = (x[i]! + 0.22 * upper[i]!) * (0.35 + 0.65 * gust[i]!);
    return x;
  }

  const SONGS: Record<Voice, (seat: number, tempF: number, rnd: Random) => Samples[]> = {
    katydid: (seat, tempF, rnd) => [katydid(SEATS.katydid[seat]!, tempF, rnd)],
    treecricket: (seat, tempF, rnd) => [treecricket(SEATS.treecricket[seat]!, tempF, rnd)],
    fieldcricket: (seat, tempF, rnd) => [fieldcricket(SEATS.fieldcricket[seat]!, tempF, rnd)],
    cicada: (seat, tempF, rnd) => [cicada(SEATS.cicada[seat]!, tempF, rnd)],
    grasshopper: (seat, tempF, rnd) => [grasshopper(SEATS.grasshopper[seat]!, tempF, rnd)],
    bumblebee: (seat, _tempF, rnd) =>
      bee(SEATS.bumblebee[seat]!, rnd, 180, [1, 0.85, 0.5, 0.34, 0.2, 0.13, 0.08, 0.05]),
    honeybee: (seat, _tempF, rnd) =>
      bee(SEATS.honeybee[seat]!, rnd, 230, [0.8, 1, 0.62, 0.42, 0.3, 0.17, 0.1, 0.07, 0.04]),
    grass: (seat, _tempF, rnd) => [grass(SEATS.grass[seat]!, rnd)],
    rustle: (seat, _tempF, rnd) => [rustle(SEATS.rustle[seat]!, rnd)],
    low: (seat, _tempF, rnd) => [low(SEATS.low[seat]!, rnd)],
  };

  function loop(voice: Voice, seat: number, tempF: number): Sound {
    const seed = voice.length * 1009 + voice.charCodeAt(0) * 31 + seat * 97 + 5;
    const channels = SONGS[voice](seat, tempF, random(seed));
    for (const x of channels) away(x, SEATS[voice][seat]!.far, random(seat + 11));
    level(channels);
    return { rate: RATE, channels };
  }

  // ---------- wings going past: impressions, not measurements ----------

  interface Wing {
    /** Wingbeats a second. */
    beat: number;
    seconds: number;
    bright: number;
    papery: number;
  }
  const WINGS: Record<WingKind, Wing> = {
    fly: { beat: 190, seconds: 0.8, bright: 0.5, papery: 0 },
    bee: { beat: 230, seconds: 0.9, bright: 0.6, papery: 0 },
    wasp: { beat: 150, seconds: 0.9, bright: 0.55, papery: 0 },
    hover: { beat: 260, seconds: 1, bright: 0.35, papery: 0 },
    dragon: { beat: 34, seconds: 0.9, bright: 0.5, papery: 1 },
    beetle: { beat: 72, seconds: 1, bright: 0.5, papery: 0.45 },
    bug: { beat: 105, seconds: 0.7, bright: 0.5, papery: 0.3 },
    hopper: { beat: 45, seconds: 0.8, bright: 1, papery: 1 },
    cicada: { beat: 48, seconds: 0.9, bright: 0.6, papery: 0.7 },
    katydid: { beat: 22, seconds: 0.8, bright: 0.5, papery: 1 },
  };

  function wing(kind: WingKind): Sound {
    const { beat, seconds, bright, papery } = WINGS[kind];
    const crackles = kind === 'hopper';
    const n = Math.round(seconds * RATE);
    const x = new Float32Array(n);
    const rush = noise(n, random(kind.length * 77 + beat));
    filter(rush, 'high', crackles ? 2600 : 500, 0.6);
    filter(rush, 'low', crackles ? 6500 : 1400 + 1900 * bright, 0.6);
    const drift = wander(n, [1, 2, 3], random(beat));
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const loud = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.5);
      phase += beat * (1.03 - 0.07 * u) * (0.97 + 0.06 * drift[i]!) / RATE;
      let hum = 0;
      for (let h = 1; h < 9; h++) hum += Math.pow(0.42 + 0.3 * bright, h - 1) * Math.sin(TURN * h * phase + h * h);
      const flap = Math.exp(-(phase % 1) * (crackles ? 14 : 4.5)) * Math.min(1, (phase % 1) * 14);
      x[i] = loud * ((1 - papery) * hum * 0.4 + (0.04 + papery * 2.2) * rush[i]! * flap);
    }
    level([x]);
    return { rate: RATE, channels: [x] };
  }

  return { loop, wing, SEATS, WINGS };
}
