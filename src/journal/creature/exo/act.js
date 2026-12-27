// What an insect does of its own accord, or when something happens to it: shiver before it flies, turn to the sun, show its eyespots, flash.
// exo.js loads this file the first time a page calls exo.act():
//   await exo.act()                 the names this insect knows, e.g. ['touch', 'shiver', 'bask']. What it cannot do as its kind does it is left out
//   await exo.act('touch', o)       true if it began. o: { sun: degrees above the horizon, temp: °C }
//   exo.S.onact = (name, step) => …  called at 'start', at 'end', and at each 'flash' of a firefly
//
// WHERE IT COMES FROM: behaviors.json lists the studies, step by step, for each species; README.md, "What they do", says which numbers are estimates.
// HOW IT WORKS: exo.js goes on doing the standing, flying and landing. This file only bends the result, in four places:
//   rest    how the wings are held: a blend from the resting pose to another one     roll   the body rolls to one side while its feet stay where they are
//   wear    small quick movements laid over the pose the engine has just worked out   away   true while it will not sit
const cut = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = cut((x - a) / (b - a)); return t * t * (3 - 2 * t) }, D = Math.PI / 180;
// up, held, and down again: 0 → 1 → 0
const swell = (t, up, hold, down) => ease(0, up, t) * (1 - ease(up + hold, up + hold + down, t));

// ---------- what a touch does ----------
const FAMILY = {
  // night fliers that rely on not being seen launch themselves in nearly every trial, then freeze somewhere else (measured in relatives)
  noctuid: { touch: 'flee' }, sphinx: { touch: 'flee' },
  milkweed: { touch: 'flee' }, swallowtail: { touch: 'flee' }, brushfoot: { touch: 'flee' }, white: { touch: 'flee' }, satyr: { touch: 'flee' }, gossamer: { touch: 'flee' }, skipper: { touch: 'flee' },
  bumblebee: { touch: 'salute' }, tiger: { touch: 'often' },      // most touches get no answer at all
};
const ONE = {
  'automeris-io': { touch: 'eyes', settles: 'rock' }, 'polyphemus-moth': { touch: 'eyes' }, 'white-underwing': { touch: 'bands' },
  'milberts-tortoiseshell': { touch: 'flick' }, 'black-swallowtail': { touch: 'jerk' }, 'eastern-comma': { touch: 'freeze' }, 'question-mark': { touch: 'freeze' }, 'nadata-gibbosa': { touch: 'flee' },
  'gray-hairstreak': { idle: 'rub' }, 'eastern-tailed-blue': { idle: 'rub' }, 'spring-azure': { idle: 'rub' }, 'summer-azure': { idle: 'rub' }, 'pipevine-swallowtail': { sips: 'quiver' }, 'spicebush-swallowtail': { sips: 'quiver' },
  'woolly-bear-caterpillar': { touch: 'curl' }, 'monarch-caterpillar': { touch: 'nod' }, 'black-swallowtail-caterpillar': { touch: 'horns' },
  'coccinella-septempunctata': { touch: 'bleed' }, 'alaus-oculatus': { touch: 'tuck' },
  'melanoplus-differentialis': { touch: 'hop' }, 'melanoplus-bivittatus': { touch: 'hop' }, 'pterophylla-camellifolia': { touch: 'hop' },
  'photinus-pyralis': { flash: 'flash' },
};
// ---------- warming up ----------
// beats: [at the start, at take-off] wingbeats a second; arc: how far the wings swing, radians; secs: as shown. In life it takes minutes. Swings and most rates are estimates (README, "What they do"); the skipper (40 to 50 a second in life) and the tent caterpillar moth (58) are slowed to what a screen can show
const WARM = {
  sphinx: { beats: [12, 25], arc: .26, secs: 7 }, silkmoth: { beats: [13, 26], arc: .17, secs: 8 }, noctuid: { beats: [12, 24], arc: .16, secs: 6 }, milkweed: { beats: [10, 14], arc: .08, secs: 6, shut: true },
  'malacosoma-americana': { beats: [15, 26], arc: .17, secs: 6 }, 'fiery-skipper': { beats: [18, 26], arc: .07, secs: 3.5, shut: true },
};
// ---------- turning to the sun ----------
const SUN = { flat: { flap: [.02, .10], sweep: [-.12, .02] }, vee: { flap: [.90, 1.0], sweep: [-.25, .02] }, jet: { flap: [.80, .90], sweep: [-.45, -.05], under: .74 }, shut: { flap: [1.50, 1.53], sweep: [-.50, .10] } };
const SPREAD = { flap: [.10, .14], sweep: [-.55, -.35] };      // shivering moths ease their wings a little way out from the body
const BASK = { milkweed: 'flat', brushfoot: 'flat', swallowtail: 'flat', 'cabbage-white': 'vee', 'clouded-sulphur': 'side', 'orange-sulphur': 'side', 'fiery-skipper': 'jet', 'pecks-skipper': 'jet', 'zabulon-skipper': 'jet' };

/** @param X what exo.js shares: S, wings, and getters for art, name, site, landing, rest, flight */
export function acts(X) {
  const { S, wings } = X, A = { rest: null, away: false, roll: 0 }; let on = null, of = null, quiet = 0, sat = true, lamp = false, bask = null, sun = 0;
  const own = k => ONE[X.name]?.[k] || FAMILY[X.art?.fam.name]?.[k], warm = () => WARM[X.name] || WARM[X.art?.fam.name], sunny = () => X.name in BASK ? BASK[X.name] : BASK[X.art?.fam.name];
  const tell = (n, step) => S.onact?.(n, step), stop = () => { if (on) { const n = on.name; on = null; tell(n, 'end') } }, start = (name, what, o = {}) => { stop(); on = { name, what, t: 0, ph: 0, ...o }; quiet = 0; tell(name, 'start'); return true };
  const fresh = () => { if (of !== X.art) { of = X.art; on = bask = null; A.away = false; A.asked = 0; sun = 0; sat = S.perch > .9 } };      // another insect
  A.names = () => !X.art ? [] : ['touch', 'shiver', 'bask', 'flash'].filter(n => n === 'touch' || n === 'flash' ? own(n) : n === 'shiver' ? warm() : sunny());
  A.do = (name, o = {}) => {
    fresh(); if (!A.names().includes(name)) return false; const goes = X.art.drive, sits = goes ? S.life > .9 : S.perch > .9 && X.landing?.state === 'down';      // those that walk and jump may be anywhere
    if (name === 'flash') { X.flight.rate = 6 / cut(6.15 - .4 * ((o.temp ?? 23) - 23), 4, 9); return true }      // in the air, on its upswing; its lamp is underneath, so one that sits shows nothing. 6.15 s between flashes at 23 °C, .4 s less for each degree more
    if (!sits || own(name) === 'hop' && (X.site?.on === 'stem' || S.perch > .5)) return false;      // a jump needs level ground
    if (name === 'bask') { if (o.off) { bask = null; return true } bask = { what: sunny(), high: o.sun ?? 45, temp: o.temp }; tell('bask', 'start'); return true }
    if (name === 'shiver') return start('shiver', 'shiver', { w: warm() });
    const what = own('touch'); if (what === 'often') { A.asked = (A.asked || 0) + 1; return start('touch', A.asked % 3 ? 'freeze' : 'flee') }
    return start('touch', what, { hold: 3 + 3 * Math.random() });
  };
  const pose = (base, to, k) => { if (!base) base = { flap: [.42, 1.44], sweep: [-.5, .1] }; const t = i => [mix(base.flap[i], to.flap[i], k)][0]; return { ...base, flap: [t(0), t(1)], sweep: base.sweep.map((x, i) => mix(x, to.sweep[i], k)), under: mix(base.under || 0, to.under || 0, k), fan: mix(base.fan || 0, to.fan || 0, k), lift: mix(base.lift || 0, to.lift || 0, k), show: undefined } };
  // the forewings swing forward and apart, and the hindwings lie bare
  const bare = k => { const f = X.art.fam.rest; return pose(X.rest, { flap: X.rest.flap[0] > .4 ? X.rest.flap : [.06, .10], sweep: f.show || [-.42, -.18], under: f.under || 0 }, k) };
  const flap = (f, h = f) => { wings[0] += f; wings[8] += f; wings[4] += h; wings[12] += h };

  // Before the engine works out the pose. Whatever is not asked for again falls back to rest.
  A.step = dt => {
    fresh();
    S.tuck = S.bead = S.salute = S.lift = S.wipe = S.squeeze = S.horn = 0; S.halt = false; const sits = S.perch > .9 && X.landing?.state === 'down', calm = S.Z < 1.15; A.rest = null; A.roll = 0; A.belly = 0;
    if (sits && !sat && own('settles') && calm) start(own('settles'), own('settles')); sat = sits;
    if (!sits && bask) { bask = null; tell('bask', 'end') } sun += ((bask ? 1 : 0) - sun) * (1 - Math.exp(-1.6 * dt));
    if (sunny() === 'side' && S.perch > .5) A.rest = pose(X.rest, SUN.shut, ease(.5, 1, S.perch));      // sulphurs sit with their wings shut
    if (bask || sun > .01) {      // opens to the sun, or, shut, leans over until the sun strikes the wings squarely
      const w = bask?.what || A.was; A.was = w; if (bask) A.high = bask.high, A.warmth = bask.temp; if (w && X.rest !== undefined) A.rest = pose(X.rest, SUN[w === 'side' ? 'shut' : w], sun);
      if (w === 'side') A.roll = (90 - cut(A.high, 35, 80)) * .5 * D * sun; if (X.name === 'black-swallowtail' && A.warmth != null) A.belly = sun * (A.warmth < 14 ? .35 : A.warmth > 22 ? -.26 : 0);
    }
    quiet += dt; const idle = own('idle'), sips = own('sips');
    if (!on && sits && calm && !bask) { if (idle && quiet > 3.5 + 2 * Math.sin(S.t)) start(idle, idle, { hold: 3 + 3 * Math.random() }); else if (sips && S.sip > .8) start(sips, sips) }
    if (!on) return; on.t += dt; const t = on.t;
    switch (on.what) {
      case 'eyes': { const k = swell(t, .2, on.hold, .9); A.rest = bare(k); if (t > on.hold + 1.2) stop(); break }
      case 'bands': A.rest = bare(ease(0, .2, t)); if (t > .26 && !A.away) { A.away = true; on.off = t } if (t > 2.4) { A.away = false; stop() } break;      // bares the bands, is gone, and shuts them away where it lands
      case 'flee': A.away = t < 2.2; if (!A.away) stop(); break;
      case 'freeze': if (t > 2.5) stop(); break;
      case 'flick': { const p = Math.max(0, t - .5) % 2.7, k = swell(p, .2, .25, .6) * (t > .5); A.rest = pose(pose(X.rest, SUN.shut, swell(t, .4, 7.2, .6)), { flap: [.02, .04], sweep: [.12, .04] }, k); if (t > 8) stop(); break }      // shut, open, shut; eleven in half a minute, measured in the peacock butterfly
      case 'jerk': { const k = swell(t - .5, .2, 4.2, .8), p = Math.pow(.5 + .5 * Math.cos(2 * Math.PI * (t - .7)), 3); A.rest = pose(pose(X.rest, SUN.shut, swell(t, .4, 5.2, .6)), { flap: [.03, .06], sweep: [-.12 + .16 * p, .02] }, k); if (t > 6.2) stop(); break }
      case 'rock': { const n = 14, k = Math.pow(1 - cut(t / n), 1.4); A.roll = .30 * k * Math.sin(2 * Math.PI * t); if (t > n) stop(); break }      // side to side, less and less, ten to twenty times in a relative; once a second is a guess
      case 'curl': if (!on.done) { on.done = true; S.curl = 9 } if (t > 12) stop(); break;      // how long it stays shut is an estimate
      case 'nod': S.halt = t < 2.6; S.squeeze = .019 * swell(t, .08, 1.9, .4); S.lift = .45 * [0, 1, 2, 3].reduce((m, i) => m + swell(t - .1 - i / 2.1, .043, .02, .073), 0); if (t > 2.8) stop(); break;      // stops dead, draws itself in, flicks its front up by 26 degrees, twice a second; filmed when it hears a wasp's hum, shown here for a touch
      case 'horns': S.halt = t < 13.5; S.lift = 1.75 * swell(t, .5, 5.7, 1.2); S.horn = swell(t - .25, .5, 11, 1.4); S.wipe = Math.sin(2 * Math.PI * cut((t - 1.2) / 2.4)); if (t > 14) stop(); break;      // out for about twelve seconds, raised for half of them, wiped to and fro once; timed in the Old World swallowtail
      case 'bleed': S.tuck = swell(t, .3, 5.5, .9); S.bead = ease(.35, .75, t) * (1 - ease(7.2, 8.4, t)); if (t > 8.5) stop(); break;      // legs in, and a drop of its own bitter blood wells out at the knee
      case 'tuck': S.tuck = swell(t, .3, 7, 1.1); if (t > 8.6) stop(); break;
      case 'salute': S.salute = swell(t, .3, 2.6, .5); if (t > 3.6) stop(); break;      // a leg goes up: back off. Bees lift any of them; the middle one shows best
      case 'hop': if (!on.done) { on.done = true; S.hop = 34 } if (t > 3.4 && !on.back) { on.back = true; S.hop = 'home' } if (t > 5) stop(); break;
      case 'shiver': { if (!sits) { stop(); break } const w = on.w, k = cut(t / w.secs); A.rest = pose(X.rest, w.shut ? { flap: [1.30, 1.36], sweep: [-.5, .1] } : SPREAD, (w.shut ? 1 : .45) * swell(t, .9, w.secs - 1.2, .6)); on.k = k; if (t > w.secs + .5) stop(); break }
      default: if (on.what === 'quiver' ? S.sip < .5 : t > (on.hold || 1)) stop();
    }
  };
  // After it: the quick, small things.
  A.wear = dt => {
    if (S.tuck && X.site) X.landing.off = X.site.n.map(x => -x * S.tuck * .9); else if (S.tuck) X.landing.off = [0, -S.tuck * .9, 0];      // the body comes down as the legs go in
    if (A.belly) S.wag += A.belly * .14 * Math.min(1, dt * 60);
    if (on) { const t = on.t, still = S.Z > 1.3 ? .1 : 1;
      if (on.what === 'shiver') { const w = on.w, r = mix(...w.beats, on.k); on.ph += 2 * Math.PI * r * dt; flap(w.arc * .5 * ease(0, .8, t) * (1 - ease(w.secs, w.secs + .5, t)) * (1 + .7 * ease(.8, 1, on.k)) * Math.sin(on.ph) * still) }
      if (on.what === 'rub') { const k = .087 * swell(t, .5, on.hold - 1, .5) * Math.sin(2 * Math.PI * t) * still; wings[7] += k; wings[15] -= k }      // one hindwing forward as the other goes back: the tails move like feelers
      if (on.what === 'quiver') { on.ph += 2 * Math.PI * 6.5 * dt; flap(.21 * ease(0, .5, t) * (Math.sin(on.ph) - 1) * still, 0) } }
    if (S.lit > .5 !== lamp) { lamp = !lamp; if (lamp) tell('flash', 'flash') }
  };
  return A;
}
