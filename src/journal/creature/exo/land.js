// Coming down on a fingertip and leaving it again, as one unbroken motion.
// The body is always in one of three states, and each hands its exact position and speed to the next, so nothing ever jumps:
//   'air'    free flight (flight.js moves the body)
//   'near'   flying to the finger. From here on it is the feet that are steered, the way a pilot steers the wheels
//   'down'   the feet are planted and the body rides on springy legs. Leaving is the same spring: sink, push, let go
// `off` is how far the body is from where it stands at rest. Legs that reach, bend under the weight or push off are all this one number.
//
// Lengths are mm on a monarch-sized stage; seconds are as drawn, where wings run about three times slower than life.
//   fast   top speed toward the finger   ease   how sharply it slows: speed falls in step with the distance left, as bees steer a landing     touch  speed at contact
//   over   how far above the finger it comes in     hover  [height, seconds] it hangs there before the last drop     flare  how far the head comes up to brake, radians
//   reach  how far the legs stretch down ahead of contact     legs  [stiffness, damping] of the standing legs     still  how quickly the wings stop after contact
//   warm   seconds of shivering or of opening the wing cases     crouch [seconds, depth]     push  [speed at which the feet let go, share that goes forward]     up: true  the first stroke starts with the wings held high
// Measured: butterflies' middle and hind legs push before the first downstroke, and lift them more than the wings do (Bimbard et al. 2013, doi 10.1242/jeb.084699; Suzuki et al. 2022,
// doi 10.1242/bio.059136); moths jump with the same two pairs of legs, within 10 to 25 ms, small ones quickest (Burrows & Dorosenko 2015, doi 10.1242/jeb.120741); bees hover close to the surface,
// then stretch their hind legs down first (Evangelista et al. 2010, doi 10.1242/jeb.037465), bumble bees about a fifth of a second before contact (de Vries et al. 2020, doi 10.1242/bio.046730);
// flies build up their stroke over about twelve beats and do not jump (Chen, Zhang & Sun 2013, doi 10.1098/rsif.2013.0808), which stands in here for the bee. The rest is an estimate from watching.
const flutter = { fast: 125, ease: 3.5, touch: 17, over: 13, flare: .42, reach: 1.9, legs: [150, 11], still: 3.6, warm: 0, crouch: [.15, 2.3], push: [118, .30], up: true };
const WAYS = {
  milkweed: flutter, swallowtail: { ...flutter, fast: 135, still: 2.2 }, brushfoot: { ...flutter, fast: 150, ease: 4, crouch: [.11, 1.6], push: [135, .35] }, satyr: { ...flutter, fast: 105, still: 5 },
  white: { ...flutter, fast: 145, ease: 4, still: 5 }, gossamer: { ...flutter, fast: 140, ease: 4.4, still: 6, crouch: [.09, 1.3], push: [130, .3] },
  skipper: { ...flutter, fast: 190, ease: 5.4, touch: 28, over: 7, flare: .3, legs: [260, 15], still: 14, crouch: [.07, 1.6], push: [150, .5] },
  silkmoth: { ...flutter, fast: 95, ease: 2.9, touch: 21, flare: .34, legs: [95, 8], still: 3, warm: .04, crouch: [.10, 1.7], push: [125, .2] },
  sphinx: { ...flutter, fast: 150, ease: 4, over: 9, hover: [8, .3], flare: .25, still: 8, warm: .32, crouch: [.12, 1.1], push: [105, .3], up: false },
  noctuid: { ...flutter, fast: 140, ease: 4.2, flare: .3, still: 8, warm: .05, crouch: [.09, 1.3], push: [140, .35], up: false },
  tiger: { ...flutter, fast: 110, ease: 3.6, flare: .3, still: 7, warm: .24, crouch: [.11, 1.3], push: [115, .3], up: false },
  geometer: { ...flutter, fast: 105, ease: 3.6, flare: .25, still: 6, crouch: [.09, 1.1], push: [105, .25], up: false },
  bumblebee: { ...flutter, fast: 135, ease: 4, touch: 26, over: 10, hover: [9, .45], flare: .2, reach: 1.7, legs: [130, 10], still: 11, warm: .18, crouch: [.12, .7], push: [62, .1], up: false },
  beetle: { ...flutter, fast: 95, ease: 3.2, touch: 28, over: 10, flare: .3, reach: 1.4, legs: [170, 12], still: 8, warm: .12, crouch: [.10, .8], push: [92, .25], up: false },
};
WAYS.tussock = WAYS.tiger;
const cut = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { const t = cut((x - a) / (b - a)); return t * t * (3 - 2 * t) }, chase = (a, b, r, dt) => b + (a - b) * Math.exp(-r * dt);

export function landing(fam) {
  const w = WAYS[fam.name] || WAYS[fam.kin] || (fam.plan === 'beetle' ? WAYS.beetle : flutter);
  const L = { w, state: 'air', feet: [0, 0, 0], v: [0, 0, 0], off: [0, 0, 0], offv: [0, 0, 0], at: [0, 0], atv: [0, 0], gap: 99, turn: 0, turnv: 0, pitch: 0, pitchv: 0, reach: 0, hung: 0, down: 0, go: -1, away: 9, shiver: 0, effort: 1, size: 0 };
  // Feet and body part company, or meet: exo.js calls this with where the feet are now, so the change of state cannot be seen.
  L.meet = (feet, vel) => { L.state = 'near'; L.feet = [...feet]; L.v = [...vel]; L.hung = 0; L.go = -1; L.fresh = true };
  L.part = () => { L.state = 'air'; L.go = -1; L.away = 0 };
  L.leave = () => { if (L.state === 'down') { if (L.go < 0) L.go = 0 } else if (L.state === 'near') { L.part(); L.away = 9 } };
  const spring = (i, to, k, c, dt) => { L.offv[i] += dt * (k * (to - L.off[i]) - c * L.offv[i]); L.off[i] += dt * L.offv[i] };
  // at: the fingertip, or null when it is gone; heading: which way the head points, for the push; rough: 0..1, how unsteady the air is
  L.step = (dt, at, heading, noise) => {
    L.away += dt; if (at) { const n = L.fresh ? L.atv : at.map((x, i) => (x - L.at[i]) / Math.max(dt, 1e-4)); L.atv = L.atv.map((x, i) => chase(x, L.fresh ? 0 : cut(n[i], -900, 900), 22, dt)); L.at = [...at]; L.fresh = false } else L.atv = L.atv.map(x => chase(x, 0, 14, dt));
    const hung = L.at0 && at && L.state === 'down' ? at.map((x, i) => x - L.at0[i]) : [0, 0]; L.at0 = at && [...at]; let turn = 0, pitch = 0, k = 40, c = 11.5, pk = 110, pc = 17;
    if (L.state === 'near') {
      const goal = [L.at[0], L.at[1] + w.reach, 0], d0 = Math.hypot(goal[0] - L.feet[0], goal[1] - L.feet[1]); L.gap = d0;
      let high = w.over * ease(3, 30, d0); if (w.hover && L.hung < w.hover[1]) { high = Math.max(high, w.hover[0]); if (Math.hypot(goal[0] - L.feet[0], goal[1] + high - L.feet[1]) < 3) L.hung += dt }
      const g = [goal[0] - L.feet[0], goal[1] + high - L.feet[1], -L.feet[2]], d = Math.hypot(...g) || 1, hang = high > 0 && w.hover && L.hung < w.hover[1], sp = Math.min(w.fast, Math.max(hang ? 0 : w.touch, w.ease * d)), rough = Math.min(1, d0 / 26);
      for (const i of [0, 1, 2]) { L.v[i] += dt * (10 * (g[i] / d * sp + (L.atv[i] || 0) - L.v[i]) + (noise[i] || 0) * 210 * rough); L.feet[i] += dt * L.v[i] }
      turn = ease(36, 5, d0); pitch = -w.flare * ease(26, 7, d0); L.reach = chase(L.reach, d0 < 11 || d0 / (Math.hypot(...L.v) + 1) < .32 ? 1 : 0, 9, dt); L.effort = chase(L.effort, 1 + .14 * ease(26, 8, d0), 8, dt);
      if (d0 < .7 || d0 < 2.2 && L.feet[1] < goal[1] + .3) { L.state = 'down'; L.down = 0; L.go = -1; L.off = [L.feet[0] - L.at[0], L.feet[1] - L.at[1], L.feet[2]]; L.offv = L.v.map((x, i) => x - (L.atv[i] || 0)); L.feet = [...L.at, 0] }
    } else if (L.state === 'down') {
      L.down += dt; L.gap = 0; L.reach = 1; turn = 1; L.v = [...L.atv, 0]; L.feet = [...L.at, 0]; for (const i of [0, 1]) L.off[i] -= .4 * hung[i]; /* the feet go with the finger, the body follows a moment later */ pk = 105; pc = 9.5; L.effort = chase(L.effort, 1, 5, dt);
      const [K, C] = w.legs; let up = 0, k2 = K, c2 = C;
      if (L.go >= 0) {
        L.go += dt; const t = L.go - w.warm; L.shiver = t < 0 ? ease(0, .12, L.go) : chase(L.shiver, 0, 16, dt);
        if (t > 0 && t < w.crouch[0]) { up = -w.crouch[1]; k2 = 700; c2 = 46 }
        if (t >= w.crouch[0]) {      // the push: an even shove along one line until the legs are straight, then the feet let go
          const to = [heading[0] * w.push[1], 1, heading[2] * w.push[1]], l = Math.hypot(...to), far = 3.4, a = w.push[0] ** 2 / 2 / (far + w.crouch[1]); pitch = -.22; L.effort = 1.12;
          for (const i of [0, 1, 2]) { L.offv[i] += dt * a * to[i] / l; L.off[i] += dt * L.offv[i] }
          if (Math.hypot(...L.off) > far && L.offv[1] > 0 || t > .6) { L.feet = L.feet.map((x, i) => x + L.off[i]); L.v = L.v.map((x, i) => x + L.offv[i]); L.part() }
        }
      }
      if (L.state === 'down' && !(L.go >= w.warm + w.crouch[0])) { spring(0, 0, k2, c2, dt); spring(1, up, k2, c2, dt); spring(2, 0, k2, c2, dt); for (const i of [0, 1]) L.off[i] = cut(L.off[i], -3.4, 3.4) }
      if (at && Math.hypot(...L.atv) > 330) { L.feet = L.feet.map((x, i) => x + L.off[i]); L.part() }      // shaken off
    } else { L.gap = 99; L.reach = chase(L.reach, 0, 6, dt); const s = 9 + 17 * ease(.3, 1.2, L.away); k = s; c = 2 * Math.sqrt(2.2 * s) / 1.55; L.shiver = 0; L.effort = chase(L.effort, L.away < .5 ? 1.12 : 1, 5, dt); pitch = L.away < .35 ? -.2 : 0 }
    L.turnv += dt * (k * 2.2 * (turn - L.turn) - c * 1.55 * L.turnv); L.turn += dt * L.turnv; L.pitchv += dt * (pk * (pitch - L.pitch) - pc * L.pitchv); L.pitch += dt * L.pitchv; L.size = chase(L.size, L.state === 'air' ? 0 : 1, 3.2, dt);
  };
  // What the wings should do: 1 beat, 0 stop, null as in open flight.
  L.beats = () => L.state === 'near' ? 1 : L.state === 'down' ? (L.go < 0 ? +(L.down < .10) : L.go > w.warm * .75 ? 1 : 0) : L.away < 1 ? 1 : null;
  // Before a butterfly's push the wings go up and wait there; the first downstroke starts as the legs are already straightening.
  L.waits = () => w.up && L.go >= 0 && L.go < w.warm + w.crouch[0] + .02;
  return L;
}
