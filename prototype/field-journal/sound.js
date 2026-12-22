// What the meadow sounds like. One global, `Chorus`; WebAudio only, silent until `Chorus.on()` is called from a tap.
//
//   Chorus.on() / off() / playing        off fades for 0.8 s, then suspends the audio context
//   Chorus.scene({ day, night, tempF, singers: [{ kind, amount, pan }] })   call as often as you like
//       kinds: katydid, cicada, fieldcricket, treecricket, grasshopper, bumblebee, honeybee
//   Chorus.wing(kind)                    fly bee wasp hover dragon beetle bug hopper cicada katydid
//   Chorus.hear(scene)                   the level (a) of each voice after calendar, hour and cold; plain arithmetic, sound on or off
//   Chorus.offline({ scene, seconds, rate, wing })  -> Promise<AudioBuffer>, the same graph, for tests
//
// How it is made: every singer is a loop written sample by sample, off the main thread where a Worker is allowed, then
// left to play. Echo and distance are baked in, so a running voice costs one buffer source, one gain and one panner. All
// writing and filtering wraps round the end of the loop, so a loop has no seam. Loops differ in length and never line up.
//
// Song figures, with where they are from (SINA = Singing Insects of North America, orthsoc.org/sina):
//   katydid      2 or 3 pulses a phrase, 8 pulses/s at 22 C, a phrase about every 1 s, peak near 4 kHz (SINA 141a, northern song)
//   treecricket  8 pulses (2,3,3) or 5 (2,3) a chirp, 52 pulses/s at 25 C, 2.7 to 2.9 kHz, chirps in 13 s + 40 = deg F (SINA 585a)
//   fieldcricket 3 to 5 pulses (mean 3.5), pulse 18 ms, 39 ms apart, chirp 112 ms, 4.64 kHz, pause 0.44 to 1.8 s at 28 C
//                (PMC3720581, table 1); slowing in the cold follows a related field cricket, 15 strokes/s at 50 F to 29 at 100 F
//   cicada       15 to 30 s song that starts and ends as a steady buzz, 1 to 3.5 swells/s in pitch and loudness
//                (doi 10.5281/zenodo.6229400). No published carrier found: the 4.2 to 6 kHz band is an estimate.
//   grasshopper  45 clicks/s, broadband 3 to 8 kHz, flights of 1 to 3 s (Willey & Willey 1969, Arphia conspersa)
//   bumblebee    155 to 205 Hz wingbeat, about 180 (Bombus impatiens, par.nsf.gov 10161010)
//   honeybee     230 Hz hovering (PMC1312389), 222 Hz recorded near flowers
(() => {
  'use strict';

  // ---------- the synthesiser: pure arithmetic, no WebAudio, copied whole into the worker ----------
  function Synth() {
    const SR = 22050, TAU = Math.PI * 2;
    const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
    const random = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

    // Filters run round the loop twice and keep the second lap, so the state at the end matches the start.
    function biquad(x, type, f, q) {
      const w = TAU * Math.min(f, SR * .47) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, n = x.length;
      const b0 = (type === 'lp' ? (1 - c) / 2 : type === 'hp' ? (1 + c) / 2 : al) / a0, b1 = (type === 'lp' ? 1 - c : type === 'hp' ? -1 - c : 0) / a0, b2 = type === 'bp' ? -b0 : b0;
      const a1 = -2 * c / a0, a2 = (1 - al) / a0; let z1 = 0, z2 = 0;
      for (let i = Math.max(0, n - SR); i < n; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; }
      for (let i = 0; i < n; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; }
      return x;
    }
    // Distance: treble goes first, and a far song arrives with its reflections off trunks and leaves.
    function away(x, d, rnd) {
      if (d <= 0) return x;
      const n = x.length, dry = x.slice(), taps = Math.round(6 + d * 14);
      for (let k = 0; k < taps; k++) {
        const t = .012 + rnd() * (.06 + .2 * d), g = (rnd() < .5 ? -1 : 1) * .42 * d * Math.exp(-t / .09), off = Math.round(t * SR);
        for (let i = 0, j = n - off; i < n; i++) { x[i] += dry[j] * g; if (++j === n) j = 0; }
      }
      return biquad(x, 'lp', 3600 + 5600 * (1 - d), .6);
    }
    function level(x, y) { let m = 1e-9; for (const c of y ? [x, y] : [x]) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > m) m = a; } for (const c of y ? [x, y] : [x]) for (let i = 0; i < c.length; i++) c[i] /= m; return x; }
    // One wing stroke of a cricket: a nearly pure tone that swells, then falls away.
    function tone(x, at, dur, f, amp, h2) {
      const n = x.length, m = Math.round(dur * SR); let i = ((Math.round(at * SR) % n) + n) % n, ph = 0;
      for (let k = 0; k < m; k++) {
        const u = k / m, e = u < .4 ? Math.sin(u / .4 * Math.PI / 2) : Math.cos((u - .4) / .6 * Math.PI / 2);
        ph += TAU * f * (1.01 - .025 * u) / SR; x[i] += amp * e * e * (Math.sin(ph) + h2 * Math.sin(2 * ph)); if (++i === n) i = 0;
      }
    }
    // A slow wandering 0..1 that joins up with itself.
    function wander(n, cycles, rnd) {
      const p = cycles.map(() => rnd() * TAU), out = new Float32Array(n); let lo = 9, hi = -9;
      for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < p.length; k++) s += Math.sin(TAU * cycles[k] * i / n + p[k]) / (k + 1.5); out[i] = s; if (s < lo) lo = s; if (s > hi) hi = s; }
      for (let i = 0; i < n; i++) out[i] = (out[i] - lo) / (hi - lo); return out;
    }
    const noise = (n, rnd) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = rnd() * 2 - 1; return x; };

    // Rates against temperature (deg F), each 1 at the temperature its figures were taken.
    const RATE = {
      treecricket: (T) => clamp((T - 40) / 13, .6, 4) / (37 / 13),              // SINA: chirps in 13 s + 40, so 2.85/s at 77 F
      fieldcricket: (T) => (15 + .28 * (clamp(T, 45, 100) - 50)) / 24.07,       // 1 at 82.4 F
      katydid: (T) => clamp((T - 40) / 31.6, .5, 1.5),                          // 1 at 71.6 F; the slope is borrowed from the tree cricket
    };

    // Who sits where. d = distance 0..1, s = loop seconds (primes), many = voices folded into one far loop.
    const CAST = {
      katydid: [{ s: 13, d: .95, pan: -.15, many: 5 }, { s: 11, d: .5, pan: .55, f: 1.03, half: 1 }, { s: 7, d: .25, pan: -.5, f: .97 }],
      treecricket: [{ s: 13, d: .9, pan: .2, many: 4 }, { s: 11, d: .6, pan: -.7, f: 1.025 }, { s: 7, d: .35, pan: .6, f: .985, five: 1 }, { s: 5, d: .15, pan: -.25, f: 1 }],
      fieldcricket: [{ s: 13, d: .9, pan: -.3, many: 4 }, { s: 11, d: .5, pan: .65, f: 1.03, p: .72 }, { s: 7, d: .2, pan: -.55, f: .985, p: .58 }],
      cicada: [{ s: 31, d: .95, pan: .35, song: 22, at: 3, m: 1.55, f: .97 }, { s: 29, d: .7, pan: -.6, song: 19, at: 14, m: 1.85, f: 1.03 }, { s: 23, d: .45, pan: .15, song: 16, at: 7, m: 1.7, f: 1 }],
      grasshopper: [{ s: 17, d: .6, pan: .6, fl: [[2.4, 1.5], [10.6, 2.6]] }, { s: 13, d: .2, pan: -.45, fl: [[5.1, 2.1]] }],
      bumblebee: [{ s: 13, d: .5, pan: 0, v: [[1, 3.2, -.9, .1], [6.1, 1.5, .1, .3], [8.6, 3.6, .3, .95]] }, { s: 11, d: .1, pan: 0, f: .94, v: [[2, 4.4, .9, -.95]] }],
      honeybee: [{ s: 11, d: .5, pan: 0, v: [[.6, 2.4, .8, .2], [3.7, .9, .2, .1], [5.4, 1.1, .1, -.1], [7.4, 2.6, -.1, -.9]] }, { s: 7, d: .15, pan: 0, f: 1.035, v: [[1.2, 3, -.95, .9]] }],
      grass: [{ s: 19 }], rustle: [{ s: 13 }], low: [{ s: 17 }],
    };

    const MAKE = {
      katydid(c, T, rnd) {
        const k = RATE.katydid(T), pulse = 1 / (8 * k), phrase = 1 / k, times = Math.max(3, Math.round(c.s / phrase)), n = Math.round(times * phrase * SR), x = new Float32Array(n);
        for (let v = 0; v < (c.many || 1); v++) {
          const off = c.many ? rnd() * phrase : c.half ? phrase / 2 : 0, own = c.many ? .5 + rnd() * .5 : 1, rest = c.many ? -1 : Math.floor(rnd() * times);
          for (let p = 0; p < times; p++) {
            if (p === rest || c.many && rnd() < .12) continue;                 // neighbours alternate; now and then one drops a phrase
            const r = rnd(), pulses = r < .6 ? 3 : r < .95 ? 2 : 4, at = off + p * phrase + (rnd() - .5) * .03;
            for (let q = 0; q < pulses; q++) {
              const t0 = at + q * pulse, dur = pulse * (q === pulses - 1 ? .74 : .6), a = own * (q === pulses - 1 ? 1 : .78);
              for (let t = 0; t < dur;) {                                      // teeth of the file, one tick each, quickening
                const u = t / dur, i = (((Math.round((t0 + t) * SR)) % n) + n) % n;
                x[i] += a * (.65 + .7 * rnd()) * Math.pow(u + .06, .55) * (u > .9 ? (1 - u) * 10 : 1); t += (.0031 - .0011 * u) * (.85 + .3 * rnd());
              }
            }
          }
        }
        const f = c.f || 1, y = x.slice(), z = x.slice(); biquad(x, 'bp', 3950 * f, 5); biquad(y, 'bp', 5400 * f, 6); biquad(z, 'bp', 3150 * f, 6);
        for (let i = 0; i < n; i++) x[i] += .45 * y[i] + .35 * z[i];
        return [x];
      },
      treecricket(c, T, rnd) {                                                  // neighbours fall into step with each other, but never exactly
        const k = RATE.treecricket(T), chirp = 1 / (37 / 13 * k), step = 1 / (52 * k), times = Math.round(c.s / chirp), n = Math.round(times * chirp * SR), x = new Float32Array(n);
        const f = (2800 + 9 * (T - 77)) * (c.f || 1);
        for (let v = 0; v < (c.many || 1); v++) {
          const off = (rnd() - .2) * chirp * .2, own = c.many ? .45 + rnd() * .55 : 1, ff = f * (c.many ? .97 + rnd() * .06 : 1);
          for (let p = 0; p < times; p++) {
            const five = c.five ? rnd() < .5 : rnd() < .08, groups = five ? [2, 3] : [2, 3, 3], soft = .9 + .1 * rnd(); let t = off + p * chirp + (rnd() - .5) * .014, j = 0; const all = five ? 5 : 8;
            for (const g of groups) { for (let q = 0; q < g; q++, j++, t += step) tone(x, t, step * .8, ff, own * soft * (.55 + .45 * Math.sin((j + 1) / all * 1.9)), .05); t += step * .35; }
          }
        }
        return [x];
      },
      fieldcricket(c, T, rnd) {
        const k = RATE.fieldcricket(T), step = .0393 / k, n = Math.round(c.s * SR), x = new Float32Array(n);
        for (let v = 0; v < (c.many || 1); v++) {
          const pause = (c.many ? .55 + rnd() * .6 : c.p) / k, own = c.many ? .45 + rnd() * .55 : 1, f = 4640 * (c.f || 1) * (c.many ? .95 + rnd() * .1 : 1), mean = pause + .112 / k, times = Math.round(c.s / mean), off = rnd() * mean;
          for (let p = 0; p < times; p++) {
            const r = rnd(), pulses = r < .55 ? 3 : r < .93 ? 4 : 5, at = off + (p + (rnd() - .5) * .16) * c.s / times;
            for (let q = 0; q < pulses; q++) tone(x, at + q * step, .0184 / Math.sqrt(k), f, own * [.6, .9, 1, .95, .85][q], .09);
          }
        }
        return [x];
      },
      cicada(c, T, rnd) {
        const n = c.s * SR, x = new Float32Array(n), m0 = c.m, f = c.f; let sw = 0, buzz = 0, g = 0, g2 = 0, a1 = 0, b1 = 0, a2 = 0, b2 = 0; const R = .15, len = Math.round(c.song * SR);
        for (let k = 0; k < len; k++) {                                         // steady buzz, swelling whine, steady buzz
          const t = k / SR, left = c.song - t, deep = clamp((t - 1.6) / 1.4, 0, 1) * clamp((left - 1) / 1.2, 0, 1), e = clamp(t / 1.8, 0, 1) * clamp(left / 1.3, 0, 1);
          sw += m0 * (1 + .05 * Math.sin(t * .7)) / SR; const u = .5 - .5 * Math.cos(TAU * (sw % 1)), s = 1 - deep + deep * u;
          if (!(k & 31)) { g = Math.tan(Math.PI * f * (4200 + 1500 * s) / SR); g2 = Math.tan(Math.PI * f * (6300 + 1400 * s) / SR); }
          buzz += (205 + 25 * s) / SR; const tick = Math.exp(-(buzz % 1) * 4.5), v = (rnd() * 2 - 1) * (.18 + tick) + (tick - .22) * .4;
          let h = 1 / (1 + g * (g + 2 * R)), v3 = v - b1, v1 = h * (a1 + g * v3), v2 = b1 + g * v1; a1 = 2 * v1 - a1; b1 = 2 * v2 - b1; const lo = v1;
          h = 1 / (1 + g2 * (g2 + 2 * R)); v3 = v - b2; v1 = h * (a2 + g2 * v3); v2 = b2 + g2 * v1; a2 = 2 * v1 - a2; b2 = 2 * v2 - b2;
          x[(Math.round(c.at * SR) + k) % n] = (lo + .35 * v1) * e * e * (.16 + .84 * s);
        }
        return [biquad(x, 'hp', 1800, .7)];
      },
      grasshopper(c, T, rnd) {
        const n = c.s * SR, x = new Float32Array(n);
        for (const [at, dur] of c.fl) for (let t = 0; t < dur; t += (1 + (rnd() - .5) * .05) / 45) {
          const u = t / dur, a = (.7 + .45 * rnd()) * Math.min(1, u * 7) * (.55 + .45 * Math.sin(Math.PI * Math.min(1, u * 1.15))), i0 = Math.round((at + t) * SR);
          for (let k = 0; k < 110; k++) x[(i0 + k) % n] += a * (rnd() * 2 - 1) * Math.exp(-k / 20);
        }
        return [biquad(biquad(x, 'hp', 3000, .8), 'lp', 7400, .8)];
      },
      bee(c, rnd, f0, harm) {
        const n = c.s * SR, l = new Float32Array(n), r = new Float32Array(n);
        for (const [at, dur, from, to] of c.v) {                                // one flight: in, past, and away or down onto a flower
          const m = Math.round(dur * SR), w = wander(m, [1, 2, 3, 5], rnd), w2 = wander(m, [7, 11, 17], rnd), q = [19, 27, 37].map((h) => Math.round(h * dur)), w3 = wander(m, q, rnd), w4 = wander(m, q, rnd); let ph = rnd(), air = 0;
          for (let k = 0, i = Math.round(at * SR); k < m; k++, i++) {
            const u = k / m, e = Math.pow(Math.sin(Math.PI * u), 1.6) * (.6 + .22 * w2[k] + .18 * w3[k]), p = (clamp(from + (to - from) * u, -1, 1) + 1) * Math.PI / 4;
            ph += f0 * (c.f || 1) * (1.012 - .024 * u) * (.972 + .05 * w[k] + .008 * w4[k]) / SR; let s = 0; air += .3 * (rnd() * 2 - 1 - air); for (let h = 0; h < harm.length; h++) s += harm[h] * Math.sin(TAU * (h + 1) * ph + h * h);
            s = (s + 1.6 * air * Math.exp(-(ph % 1) * 3)) * e; const j = i % n; l[j] += s * Math.cos(p); r[j] += s * Math.sin(p);
          }
        }
        return [l, r];
      },
      bumblebee: (c, T, rnd) => MAKE.bee(c, rnd, 180, [1, .85, .5, .34, .2, .13, .08, .05]),
      honeybee: (c, T, rnd) => MAKE.bee(c, rnd, 230, [.8, 1, .62, .42, .3, .17, .1, .07, .04]),
      grass(c, T, rnd) {                                                        // soft air through standing grass
        const n = c.s * SR, x = biquad(biquad(noise(n, rnd), 'lp', 1150, .5), 'hp', 260, .6), y = biquad(biquad(noise(n, rnd), 'lp', 3400, .5), 'hp', 1300, .6), g = wander(n, [1, 2, 3, 5, 8], rnd);
        for (let i = 0; i < n; i++) x[i] = x[i] * (.3 + .7 * g[i]) + .34 * y[i] * g[i] * g[i]; return [x];
      },
      rustle(c, T, rnd) {                                                       // dry blades and seed heads, brushing in the gusts
        const n = c.s * SR, g = wander(n, [1, 2, 4, 7], rnd), x = new Float32Array(n);
        for (let k = 0; k < c.s * 520; k++) {
          const i0 = Math.floor(rnd() * n), b = g[i0]; if (rnd() > b * b) continue;
          const m = Math.round(SR * (.004 + .02 * rnd() * rnd())), a = b * (.15 + .85 * Math.pow(rnd(), 5));
          for (let q = 0; q < m; q++) x[(i0 + q) % n] += a * (rnd() * 2 - 1) * Math.sin(Math.PI * q / m);
        }
        const h = noise(n, rnd); for (let i = 0; i < n; i++) x[i] += .1 * g[i] * g[i] * h[i];
        return [biquad(biquad(x, 'hp', 1500, .6), 'lp', 5200, .55)];
      },
      low(c, T, rnd) {                                                          // winter: wide, low, no pitch to it
        const n = c.s * SR, x = biquad(biquad(noise(n, rnd), 'lp', 300, .5), 'hp', 70, .6), y = biquad(biquad(noise(n, rnd), 'lp', 800, .5), 'hp', 300, .5), g = wander(n, [1, 2, 3], rnd);
        for (let i = 0; i < n; i++) x[i] = (x[i] + .22 * y[i]) * (.35 + .65 * g[i]); return [x];
      },
    };

    // A single passing wingbeat sound: [wingbeats/s, seconds, brightness 0..1, papery 0..1]. Impressions, not measurements.
    const WING = { fly: [190, .8, .5, 0], bee: [230, .9, .6, 0], wasp: [150, .9, .55, 0], hover: [260, 1, .35, 0], dragon: [34, .9, .5, 1], beetle: [72, 1, .5, .45], bug: [105, .7, .5, .3], hopper: [45, .8, 1, 1], cicada: [48, .9, .6, .7], katydid: [22, .8, .5, 1] };
    function wing(kind) {
      const [f, s, br, dry] = WING[kind] || WING.fly, n = Math.round(s * SR), x = new Float32Array(n), y = noise(n, random(kind.length * 77 + f)), rnd = random(f), w = wander(n, [1, 2, 3], rnd); biquad(biquad(y, 'hp', kind === 'hopper' ? 2600 : 500, .6), 'lp', kind === 'hopper' ? 6500 : 1400 + 1900 * br, .6); let ph = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n, e = Math.pow(Math.sin(Math.PI * Math.pow(u, .8)), 1.5); ph += f * (1.03 - .07 * u) * (.97 + .06 * w[i]) / SR; let t = 0;
        for (let h = 1; h < 9; h++) t += Math.pow(.42 + .3 * br, h - 1) * Math.sin(TAU * h * ph + h * h);
        const beat = Math.exp(-(ph % 1) * (kind === 'hopper' ? 14 : 4.5)) * Math.min(1, (ph % 1) * 14);
        x[i] = e * ((1 - dry) * t * .4 + (.04 + dry * 2.2) * y[i] * beat);
      }
      return { rate: SR, ch: [level(x)] };
    }

    function loop(kind, i, T) {
      const c = CAST[kind][i], rnd = random(kind.length * 1009 + kind.charCodeAt(0) * 31 + i * 97 + 5), ch = MAKE[kind](c, T, rnd);
      if (c.d) for (const x of ch) away(x, c.d, random(i + 11)); level(ch[0], ch[1]); return { rate: SR, ch };
    }
    return { loop, wing, CAST, RATE, WING };
  }

  const synth = Synth();
  // Builds happen in a worker so drawing never stutters. If the page forbids one, build here, one loop at a time.
  const forge = (() => {
    let worker, tried, id = 0, queue = [], busy; const wait = new Map();
    const next = () => { if (busy || !queue.length) return; busy = true; setTimeout(() => { busy = false; const j = queue.shift(); if (j) j.done(synth.loop(...j.args)); next(); }, 24); };
    const fail = () => { worker = null; for (const j of wait.values()) queue.push(j); wait.clear(); next(); };
    return (args, done) => {
      if (!tried) {
        tried = true;
        try {
          const url = URL.createObjectURL(new Blob([`const s=(${Synth})();onmessage=(e)=>{const b=s.loop(...e.data.args);postMessage({id:e.data.id,b},b.ch.map((c)=>c.buffer))}`], { type: 'text/javascript' }));
          worker = new Worker(url); worker.onerror = (e) => { e.preventDefault?.(); fail(); }; worker.onmessage = ({ data }) => { const j = wait.get(data.id); wait.delete(data.id); j?.done(data.b); };
        } catch { worker = null; }
      }
      if (worker) { wait.set(++id, { args, done }); worker.postMessage({ id, args }); } else { queue.push({ args, done }); next(); }
    };
  })();

  // ---------- when each one sings, northern Illinois and Wisconsin ----------
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const span = (d, a, b, c, e) => smooth(a, b, d) * (1 - smooth(c, e, d));     // days: starts, in full voice, thinning, gone
  const SINGS = {
    //                       Jul 15 Aug 5 Sep 20 Oct 20: "last of July until the first or second frost in October"; SINA: July (Ill.) to October
    katydid: (d, n, T) => span(d, 196, 217, 263, 293) * smooth(.35, .85, n) * smooth(50, 60, T),
    //                       Jul 10 Aug 1 Sep 25 Nov 1: SINA, July to October
    treecricket: (d, n, T) => span(d, 191, 213, 268, 305) * smooth(.3, .8, n) * smooth(46, 55, T),
    //                       Jul 24 Aug 18 Oct 1 Nov 8: SINA, first adults late July to early August; "until the frost". By day too, more softly.
    fieldcricket: (d, n, T) => span(d, 205, 230, 274, 312) * (.45 + .55 * n) * smooth(44, 54, T),
    //                       Jun 22 Jul 18 Sep 5 Oct 8: shortly after the solstice into fall; afternoon and dusk, silent in full dark
    cicada: (d, n, T) => span(d, 173, 199, 248, 281) * (.6 + .4 * smooth(.1, .4, n)) * (1 - smooth(.5, .85, n)) * smooth(62, 72, T),
    //                       Apr 15 May 25 Sep 10 Oct 20: greenstriped from April, Carolina and others through late summer; sun and warmth
    grasshopper: (d, n, T) => span(d, 105, 145, 253, 293) * (1 - smooth(.1, .4, n)) * smooth(58, 70, T),
    //                       Apr 20 Jun 10 Sep 15 Oct 31: queens late April, workers May to October
    bumblebee: (d, n, T) => span(d, 110, 161, 258, 304) * (1 - smooth(.15, .5, n)) * smooth(45, 55, T),
    //                       Mar 10 Apr 25 Oct 1 Nov 12: any day above about 54 F
    honeybee: (d, n, T) => span(d, 69, 115, 274, 316) * (1 - smooth(.1, .4, n)) * smooth(51, 60, T),
    grass: (d, n) => (.22 + .78 * span(d, 95, 150, 285, 340)) * (1 - .45 * n) * (1 - .75 * winter(d)),
    rustle: (d, n) => (.07 + .93 * span(d, 238, 288, 318, 350)) * (1 - .4 * n) * (1 - winter(d)),
    low: (d, n) => winter(d) * (1 - .2 * n),
  };
  const winter = (d) => Math.max(smooth(322, 350, d), 1 - smooth(52, 86, d));
  const BEDS = ['grass', 'rustle', 'low'], VOICES = Object.keys(SINGS).filter((k) => !BEDS.includes(k)), WARM = { katydid: 1, treecricket: 1, fieldcricket: 1 };
  const normal = (d, n) => 50 - 25 * Math.cos((d - 20) / 365 * 2 * Math.PI) + 9 - 18 * n;                     // a plain seasonal guess when no temperature is given
  const LOUD = { katydid: .3, treecricket: .15, fieldcricket: .14, cicada: .3, grasshopper: .2, bumblebee: .1, honeybee: .075, grass: .075, rustle: .13, low: .12 };
  const ALSO = [[/tree|snowy|oecanthus/, 'treecricket'], [/cricket|gryllus/, 'fieldcricket'], [/katydid|pterophylla/, 'katydid'], [/cicada|grinder/, 'cicada'], [/hopper|locust/, 'grasshopper'], [/bumble|bombus/, 'bumblebee'], [/honey|apis|^bee$/, 'honeybee']];
  const known = {}, nameOf = (k) => k in known ? known[k] : (known[k] = LOUD[k] && !BEDS.includes(k) ? k : (ALSO.find(([re]) => re.test(String(k).toLowerCase())) || [])[1]);

  // What a scene comes to: a level and a lean for every voice, after the calendar, the hour and the cold have had their say.
  function hear({ day = 200, night = 0, tempF, singers } = {}) {
    const n = clamp(+night || 0), d = clamp(+day || 1, 1, 366), T = tempF != null && isFinite(tempF) ? +tempF : normal(d, n), out = { T };
    for (const k of BEDS) out[k] = { a: SINGS[k](d, n), pan: 0 };
    for (const k of VOICES) out[k] = { a: 0, pan: 0, w: 0 };
    for (const s of singers || []) { const o = out[nameOf(s.kind)], a = clamp(+s.amount || 0); if (!o || !a) continue; o.a = 1 - (1 - o.a) * (1 - a); o.pan += (clamp(+s.pan || 0, -1)) * a; o.w += a; }
    for (const k of VOICES) { const o = out[k]; if (o.w) o.pan /= o.w; o.a *= SINGS[k](d, n, T); if (o.a < .004) o.a = 0; }
    return out;
  }

  // ---------- the graph, the same live and offline ----------
  class Meadow {
    constructor(ctx, live) {
      this.ctx = ctx; this.live = live; this.v = {}; this.wings = {};
      this.bus = ctx.createGain(); this.out = ctx.createGain(); this.out.gain.value = live ? 0 : 1;
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -20; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .3;
      const trim = ctx.createGain(); trim.gain.value = TRIM;                    // takes back the make-up gain the compressor adds by itself
      const top = ctx.createWaveShaper(), N = 2049, curve = new Float32Array(N), knee = .3, max = .47; // straight to 0.3, then bends; can never pass 0.47 (-6.6 dBFS)
      for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < knee ? a : knee + (max - knee) * Math.tanh((a - knee) / (max - knee))); } top.curve = curve;
      this.bus.connect(lim); lim.connect(trim); trim.connect(top); top.connect(this.out); this.out.connect(ctx.destination);
    }
    pan(p) { if (!this.ctx.createStereoPanner) return this.ctx.createGain(); const n = this.ctx.createStereoPanner(); n.pan.value = clamp(p, -1); return n; }
    glide(param, to, tau) { const t = this.ctx.currentTime; if (!this.live && !t) return param.setValueAtTime(to, 0); param.cancelScheduledValues(t); param.setTargetAtTime(to, t, tau); }
    buffer(b) { const a = this.ctx.createBuffer(b.ch.length, b.ch[0].length, b.rate); b.ch.forEach((c, i) => a.getChannelData(i).set(c)); return a; }

    scene(s) {
      const h = hear(s);
      for (const k of [...BEDS, ...VOICES]) {
        const o = h[k], v = this.v[k] ||= { a: 0, pan: 0, set: null, T: null, making: false }, sung = WARM[k];
        const T = sung ? clamp(Math.round(h.T / 2) * 2, 46, 100) : 0; v.want = T; const moved = Math.abs(o.a - v.a) > .004 || !o.a !== !v.a || Math.abs(o.pan - v.pan) > .03;
        if (moved) { v.a = o.a; v.pan = o.pan; }
        if (v.a && (!v.bufs || Math.abs(v.T - T) > (this.live ? 2 : 0))) this.make(k, v); else if (v.a && !v.set) this.start(k, v); else if (moved && v.set) this.mix(k, v);
      }
    }
    make(k, v) {
      if (v.making) return; const T = v.want, cast = synth.CAST[k], bufs = []; let left = cast.length; v.making = true;
      cast.forEach((_, i) => { const done = (b) => { bufs[i] = this.buffer(b); if (--left) return; v.making = false; if (!v.a) return; v.bufs = bufs; v.T = T; this.end(v); this.start(k, v); if (Math.abs(v.want - T) > 2) this.make(k, v); };
        if (this.live) forge([k, i, T], done); else done(synth.loop(k, i, T)); });
    }
    start(k, v) {
      const cast = synth.CAST[k], bed = BEDS.includes(k), set = v.set = { g: this.ctx.createGain(), src: [], who: [] }; set.g.gain.value = 0; set.g.connect(this.bus);
      v.bufs.forEach((b, i) => { for (let side = 0; side < (bed ? 2 : 1); side++) {
        const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.pan(0), c = cast[i]; s.buffer = b; s.loop = true;
        if (bed) s.playbackRate.value = side ? 1.037 : .971;                    // one mono loop played twice, out of step, makes the air wide
        s.connect(g); g.connect(p); p.connect(set.g);
        // singers all start at the top of their loops, which keeps katydids alternating and tree crickets in step
        s.start(0, bed ? (side * .43 + (this.live ? Math.random() * .5 : 0)) * b.duration : 0); set.src.push(s); set.who.push({ g, p, i, home: bed ? (side ? .75 : -.75) : c.pan, near: bed ? 1 : 1 / (1 + 2.2 * c.d), on: 0 });
      } });
      this.mix(k, v, true);
    }
    mix(k, v, fresh) {
      const n = synth.CAST[k].length; this.glide(v.set.g.gain, LOUD[k] * Math.pow(v.a, n < 2 ? .5 : .4), .5);
      for (const w of v.set.who) {                                              // the far ones are heard first; closer ones join as there are more
        const to = w.near * (n < 2 ? Math.sqrt(v.a) : smooth(w.i / (n + 2) - .15, w.i / (n + 2) + .2, v.a)), pan = clamp(w.home * .85 + v.pan * .5, -.95, .95);
        if (fresh) { w.g.gain.value = to; if (w.p.pan) w.p.pan.value = pan; } else { this.glide(w.g.gain, to, .5); if (w.p.pan) this.glide(w.p.pan, pan, .5); }
      }
      clearTimeout(v.rest); if (!v.a && this.live) v.rest = setTimeout(() => { if (!v.a) { this.end(v); v.bufs = null; } }, 4000);
    }
    end(v) { const s = v.set; if (!s) return; v.set = null; this.glide(s.g.gain, 0, .5); const t = this.ctx.currentTime + 3; s.src.forEach((x) => x.stop(t)); s.src[0].onended = () => s.g.disconnect(); }

    wing(kind, side = Math.random() < .5 ? -1 : 1) {
      const b = this.wings[kind] ||= this.buffer(synth.wing(kind)), t = this.ctx.currentTime, s = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.pan(0); s.buffer = b; s.playbackRate.value = this.live ? .96 + Math.random() * .08 : 1; g.gain.value = WINGS;
      if (p.pan) { p.pan.setValueAtTime(-.8 * side, t); p.pan.linearRampToValueAtTime(.8 * side, t + b.duration); } s.connect(g); g.connect(p); p.connect(this.bus); s.onended = () => p.disconnect(); s.start(t);
    }
  }
  const TRIM = .45, WINGS = .04;

  // ---------- the switch ----------
  const AC = window.AudioContext || window.webkitAudioContext; let meadow = null, ctx = null, playing = false, last = null, sleep = 0, lastWing = 0, due = 0, applied = 0;
  const apply = () => { due = 0; applied = performance.now(); if (playing && last) meadow.scene(last); };
  const wake = () => { if (playing && !document.hidden && ctx.state !== 'running') return Promise.resolve(ctx.resume()).catch(() => {}); return Promise.resolve(); };
  const Chorus = {
    get playing() { return playing; },
    on() {                                                                      // must run inside the tap: iOS only unlocks audio there
      if (!AC) return Promise.resolve(false); clearTimeout(sleep);
      if (!ctx) {
        try { ctx = new AC({ latencyHint: 'playback' }); } catch { ctx = new AC(); } meadow = new Meadow(ctx, true);
        const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
        document.addEventListener('visibilitychange', () => { if (document.hidden) { if (playing) ctx.suspend(); } else wake(); });
        addEventListener('pointerup', wake, { passive: true });                 // a phone call or Siri can stop the context; the next touch brings it back
      }
      playing = true; const p = wake(); meadow.glide(meadow.out.gain, 1, .5); apply(); return p.then(() => ctx.state === 'running');
    },
    off() { if (!playing) return; playing = false; const g = meadow.out.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .17); clearTimeout(sleep); sleep = setTimeout(() => { if (!playing) ctx.suspend(); }, 850); },
    scene(s) { last = s; if (!playing || due) return; const wait = 120 - (performance.now() - applied); if (wait <= 0) apply(); else due = setTimeout(apply, wait); },
    wing(kind) { if (!playing || ctx.state !== 'running' || !synth.WING[kind]) return; const t = performance.now(); if (t - lastWing < 250) return; lastWing = t; meadow.wing(kind); },
    hear,
    // Tests: the same graph into a file. `scene` is one scene, or a list of [second, scene] to try a change.
    async offline({ scene, seconds = 20, rate = 44100, wing, solo, raw } = {}) {
      if (raw) return synth.loop(...raw); const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new O(2, Math.round(seconds * rate), rate), m = new Meadow(c, false), steps = Array.isArray(scene) ? scene : [[0, scene]];
      if (solo) for (const k in LOUD) if (k !== solo) m.v[k] = { get a() { return 0; }, set a(_) {}, pan: 0, making: true };
      for (const [t, s] of steps) if (!t) { if (s) m.scene(s); } else c.suspend(t).then(() => { m.scene(s); c.resume(); });
      if (wing) m.wing(wing, 1); return c.startRendering();
    },
  };
  window.Chorus = Chorus;
})();
