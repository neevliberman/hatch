// How each family flies. The wings carry the body: every downstroke pushes it up, and between pushes it falls.
// A wingbeat's push is split in two, which keeps it exact and steady at any frame rate:
//   the bob    what one beat does to the body, up and down again, with nothing left over
//   the climb  what the beats add up to; beating harder than gravity climbs, gliding sinks
// So a glide has to be paid for: the animal loses height, and beats again when it is below where it wants to be.
//
// Lengths are millimetres on a monarch-sized stage, angles radians, times seconds as drawn (large wings are slowed about threefold).
//   bob    how far one beat throws the body to either side of its path          nod   how far the body rocks: nose down on the downstroke, up again on the upstroke
//   sink   how fast it comes down with still wings                              vee   how high it holds its wings in a glide
//   glides [shortest beating, longest glide]; left out, it never glides         pause share of each beat spent with the wings shut over the back
//   path   the way it wanders (see PATHS)   room [sideways, up, toward you]     push [pull toward the aim, drag]
//   bank   lean per unit of sideways push   turn  how far it swings its head toward where it is going, all of it at the speed fast       up  body held steeper (+) or flatter (-) than a butterfly's
// Measured: monarch bob (Sridhar, Kang & Landrum 2019, doi 10.2514/6.2019-0566: 6.6 mm, a quarter beat behind the wings), silkmoth rocking of 22 to 38 degrees and strong bobbing
// (Sikandar, Aiello & Sponberg 2024), hawkmoths smoother and about 2.5 times as fast (Aiello et al. 2021, doi 10.1098/rsif.2021.0632), a skipper's 20 ms beat and 40 ms pause with shut wings,
// a swallowtail's flap and glide, a brushfoot's long slow glides (Betts & Wootton 1988), bumble bees flatter the faster they go (Dudley & Ellington 1990),
// the big dipper firefly's upright body and J-shaped dip (Case 2004). Everything else here is an estimate from watching, and paths are drawn, not recorded.
// The numbers belong to an animal crossing a meadow. Ours hangs nearly in place with nothing passing behind it, where a true bob looks like a trampoline and a true turn like spinning.
// So the wings show all of it and the body only these shares, as if the eye travelled along (Neev, 2026-12-23: too bouncy, and it rotated by itself).
const SHOWN = { bob: .55, nod: .5, rise: .5, lean: .45, turn: .16, side: .62 };
const WAYS = {
  milkweed:    { bob: 5.0, nod: .12, sink: 9, vee: .48, glides: [1.1, 2.6], path: 'soar', room: [12, 7, 16], pace: .75, push: [7, 4.2], bank: .03, fast: 9, turn: .5 },
  swallowtail: { bob: 4.6, nod: .13, sink: 12, vee: .30, glides: [1.2, 1.3], path: 'soar', room: [13, 8, 12], pace: .95, push: [11, 4.8], bank: .018, fast: 12, turn: .5 },
  brushfoot:   { bob: 4.0, nod: .11, sink: 11, vee: .08, glides: [.8, 1.7], path: 'soar', room: [14, 7, 12], pace: 1.15, push: [13, 5], bank: .013, fast: 16, turn: .5 },
  white:       { bob: 4.8, nod: .15, sink: 16, vee: .5, path: 'flit', room: [14, 11, 8], pace: 1.5, push: [15, 5], bank: .003, fast: 26, turn: .45 },
  satyr:       { bob: 5.4, nod: .15, sink: 18, vee: .7, glides: [.5, .4], path: 'flit', room: [13, 9, 6], pace: 1.1, push: [13, 5], bank: .003, fast: 24, turn: .4 },
  gossamer:    { bob: 3.4, nod: .13, sink: 16, vee: .5, path: 'flit', room: [12, 10, 6], pace: 2.0, push: [22, 6.5], bank: .0026, fast: 26, turn: .5 },
  skipper:     { bob: 1.5, nod: .07, sink: 20, vee: .5, pause: .6, path: 'dart', room: [14, 5.5, 8], pace: 1, push: [70, 15], bank: .0014, fast: 38, turn: .7 },
  silkmoth:    { bob: 7.5, nod: .24, sink: 14, vee: .25, path: 'flit', room: [11, 9, 8], pace: .7, push: [7, 4], bank: .004, fast: 16, turn: .35 },
  sphinx:      { bob: .5, nod: .03, sink: 20, vee: .1, path: 'hover', room: [12, 5, 8], pace: 1, push: [55, 13], bank: .0016, fast: 60, turn: .15, up: .10 },
  noctuid:     { bob: .7, nod: .05, sink: 20, vee: .1, path: 'flit', room: [15, 8, 6], pace: 1.3, push: [18, 6.5], bank: .003, fast: 30, turn: .55 },
  tiger:       { bob: .9, nod: .06, sink: 20, vee: .1, path: 'flit', room: [13, 8, 6], pace: 1.0, push: [14, 6], bank: .003, fast: 24, turn: .5 },
  geometer:    { bob: 2.0, nod: .10, sink: 14, vee: .25, path: 'flit', room: [12, 10, 6], pace: 1.2, push: [13, 5], bank: .003, fast: 24, turn: .4 },
  bumblebee:   { bob: .35, nod: .02, sink: 20, vee: .1, path: 'sway', room: [13, 6, 9], pace: 1.35, push: [24, 7.5], bank: .008, fast: 20, turn: .35, flat: .012 },
  beetle:      { bob: .5, nod: .03, sink: 20, vee: .1, path: 'sway', room: [11, 7, 7], pace: .75, push: [9, 5], bank: .02, fast: 9, turn: .4, up: .22 },
  firefly:     { bob: .5, nod: .03, sink: 20, vee: .1, path: 'dip', room: [13, 11, 6], pace: 1, push: [12, 5.5], bank: .014, fast: 16, turn: .3, up: .45 },
};
WAYS.tussock = WAYS.tiger;
const way = fam => WAYS[fam.name] || WAYS[fam.kin] || (fam.plan === 'beetle' ? WAYS.beetle : WAYS.milkweed);
const mix = (a, b, t) => a + (b - a) * t, cut = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = x => { x = cut(x, 0, 1); return x * x * (3 - 2 * x) };

// Where it wants to be, from -1 to 1 each way.
const some = () => [2 * Math.random() - 1, 2 * Math.random() - 1, 2 * Math.random() - 1];
function hop(F, dt, wait, far) {      // stay a while, then somewhere else, never nearly the same place
  if ((F.wait -= dt) > 0) return F.at; F.wait = wait[0] + wait[1] * Math.random(); let a; do a = some(); while (Math.hypot(a[0] - F.at[0], a[1] - F.at[1]) < far); return F.at = a;
}
const PATHS = {
  soar: (F, t) => [Math.sin(t) * .9 + .25 * Math.sin(t * .37 + 1), .55 * Math.sin(t * .53 + 2) + .3 * Math.sin(t * 1.31), Math.cos(t)],      // wide slow circles
  flit: (F, t, dt) => hop(F, dt * F.w.pace, [.45, .7], .6),
  dart: (F, t, dt) => hop(F, dt, [.7, 1.2], 1.1),      // hang, then gone
  hover: (F, t, dt) => { const a = hop(F, dt, [1.5, 1.6], .9); return a.map((x, i) => x + (i ? 0 : .22 * Math.sin(t * 2.3) * Math.max(0, Math.sin(t * .31)))) },      // still at a flower, now and then swinging side to side, then the next flower
  sway: (F, t) => [.75 * Math.sin(t) + .3 * Math.sin(t * 2.7 + 1), .6 * Math.sin(t * .71 + 1) + .25 * Math.sin(t * 1.9), Math.sin(t * .83)],
  dip: (F, t) => { const q = (t / 6) % 1, k = Math.floor(t / 6) % 2 ? -1 : 1, d = smooth(q / .42) - smooth((q - .42) / .16) * 1.13 + smooth((q - .62) / .38) * .13; F.lit = smooth((q - .445) / .03) * smooth((.56 - q) / .03); return [k * (.9 - 1.8 * smooth(q)), .7 - 1.5 * d, .3 * Math.sin(t * .4)] },      // sinks, then swoops up with the lamp lit, about every six seconds
};

export function flight(fam) {
  const w = way(fam), F = { w, t: 9 * Math.random(), aim: [0, 0, 0], at: [0, 0, 0], wait: 0, bob: 0, bobv: 0, lift: 1, lean: 0, turn: 0, air: 0, since: 0, lit: 0, hard: 1, tilt: 0 };
  const chase = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
  // The beat as the wings show it: a skipper snaps through one stroke, then waits with its wings shut.
  F.phase = p => { if (!w.pause) return p; const n = Math.floor(p / 2 / Math.PI), f = p / 2 / Math.PI - n; return 2 * Math.PI * (n + Math.min(1, f / (1 - w.pause))) };
  // The push of the wings, 1 on average: nearly all of it on the downstroke.
  const push = p => { const f = p / 2 / Math.PI % 1, k = w.pause ? 1 - w.pause : 1; if (f > k) return 0; const s = Math.sin(2 * Math.PI * f / k); return (s > 0 ? 3.4 : .6) * s * s / k };
  // Should the wings beat now? Asked instead of a timer: glide when there is height to spend, beat when there is none.
  F.beats = (S, dt) => { F.since += dt; const low = F.want - S.pos[1], on = S.beatTo > .5;
    if (!w.glides) return 1;
    if (on ? F.since > w.glides[0] && low < .8 : F.since > .35 && (low > 2.6 || F.since > w.glides[1])) { F.since = 0; return on ? 0 : 1 }
    return S.beatTo };
  // free: 1 in open air, 0 when standing, up close or folded flat; rate: how fast the beat runs, in radians a second
  F.move = (S, dt, free, rate, still, held) => {
    const g = SHOWN.bob * w.bob * rate * rate / 1.7; F.air = chase(F.air, free, 6, dt); F.t += dt * (w.path === 'dip' ? F.rate || 1 : w.pace);
    F.aim = PATHS[w.path](F, F.t, dt); F.want = F.aim[1] * w.room[1] * (w.path === 'dip' ? 1 : SHOWN.rise);
    // the bob: pushed up on the downstroke, falling in between
    F.bobv += dt * (g * (push(S.ph) - 1) * S.beat * F.air - 70 * F.bob - 5 * F.bobv); F.bob += dt * F.bobv;
    let ax = 0;
    if (!held) {
      const [k, c] = w.push, o = still ? 0 : F.air, was = S.vel[0];
      for (const i of [0, 2]) { const a = k * (F.aim[i] * w.room[i] * SHOWN.side * o - S.pos[i]) - c * S.vel[i]; if (!i) ax = a; S.vel[i] += dt * a; S.pos[i] += dt * S.vel[i] }
      const up = k * (F.want * o - S.pos[1]) - c * S.vel[1], glide = -4.5 * (S.vel[1] + w.sink * SHOWN.rise), b = still ? 1 : mix(1, S.beat, F.air);
      S.vel[1] += dt * mix(glide, cut(up, -260, 420), b); S.pos[1] += dt * S.vel[1]; F.hard = chase(F.hard, 1 + cut(up / 500, -.16, .14) * o, 6, dt);
    } else { S.pos[2] = chase(S.pos[2], 0, 5, dt); S.vel[2] = 0; F.hard = chase(F.hard, 1, 5, dt) }
    // it leans to turn, and looks where it is going
    F.lean = chase(F.lean, held ? 0 : cut(ax * w.bank, -.55, .55) * SHOWN.lean * F.air, 4, dt); F.turn = chase(F.turn, held ? 0 : cut(S.vel[0] / w.fast, -1, 1) * w.turn * SHOWN.turn * F.air, 1.6, dt);
    F.tilt = chase(F.tilt, ((w.up || 0) - (w.flat || 0) * Math.min(22, Math.abs(S.vel[0])) + (held ? 0 : cut(S.vel[1] * .008, -.14, .14))) * F.air, 5, dt);
  };
  F.nod = S => SHOWN.nod * w.nod * Math.cos(F.phase(S.ph) - 1.0) * S.beat * F.air;      // the body lags the wings by about a sixth of a beat, inside the 30 to 120 degrees measured in silkmoths
  return F;
}
