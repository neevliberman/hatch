// Animals that are built of hard, jointed parts with clear wings: bees now, and with other sheets in bodies.js wasps or flies.
// exo.js fetches this file only when a species opens whose family says "plan": "jointed". Butterflies never load it.
//
//   dress(kit)   builds the animal for the graphics card. What it returns joins exo.js's `art`:
//     unit       how much smaller than a butterfly its world is, so that flying, landing and the page keep their proportions
//     fly, perch, foot   how it holds itself, and where its feet are
//     move(S, dt)        once per frame: wings and small motions
//     key()              numbers that change when the picture has to be drawn again
//     paint(view)        one picture
//
// Lengths are true mm. X out to the right, Y up (its back), Z toward the head, as for the butterflies. Every rigid part (a shin, a jaw,
// the head) is a "bone": its shape is made once, in its own frame, and a matrix puts it in place, so nothing is rebuilt while it moves.
import { KIT, HEAD, CAMERA, PAGE, CAST } from './shaders.js';
const sheets = fam => fam.sheet === 'flies' ? import('./flies.js') : import('./bodies.js');      // the shapes this file builds; build.py puts them in this line's place

const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) };
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit3 = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
// 4x4 matrices, column by column
const frame = (x, y, z, o) => [...x, 0, ...y, 0, ...z, 0, ...o, 1], turn = (m, v) => [0, 1, 2].map(i => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2]), put = (m, p) => turn(m, p).map((x, i) => x + m[12 + i]);
const times = (a, b) => frame(turn(a, b.slice(0, 3)), turn(a, b.slice(4, 7)), turn(a, b.slice(8, 11)), put(a, b.slice(12, 15)));
const along = (o, dir, face) => { const z = unit3(dir), y = unit3(add(face, z, -dot(face, z))); return frame(cross(y, z), y, z, o) };   // a part that runs along dir, its broad side looking toward `face`
const tilt = (a, o = [0, 0, 0]) => { const c = Math.cos(a), s = Math.sin(a); return frame([1, 0, 0], [0, c, s], [0, -s, c], o) };                                    // a nod about the x axis; positive: nose down
const table = (T, t) => { let k = 0; while (k < T.length - 2 && T[k + 1][0] < t) k++; const [a, b] = [T[k], T[k + 1]], u = clamp((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((x, i) => lerp(x, b[i + 1], u * u * (3 - 2 * u) * .5 + u * .5)) };
// smooth curve through a table whose first column runs downward (head to tail)
const rings = T => z => { let k = 0; while (k < T.length - 2 && T[k + 1][0] > z) k++; const P = [T[Math.max(0, k - 1)], T[k], T[k + 1], T[Math.min(T.length - 1, k + 2)]], t = clamp((P[1][0] - z) / (P[1][0] - P[2][0]));
  return [1, 2, 3].map(j => { const [a, b, c, d] = P.map(p => p[j]), v = .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); return j < 3 ? Math.max(.005, v) : v }) };

// The bones, in order. The abdomen is the one part that also bends.
const THORAX = 0, HEADB = 1, ABDOMEN = 2, TONGUE = 3, GLOSSA = 4, SCAPE = 5, LASH = 6, JAW = 7, LEG = 8, BONES = 23;
// What the surface is made of: see `skin` in the shader
const CUTICLE = 0, BASKET = 1, FEELER = 2, EYE = 3, OCELLUS = 4, MANDIBLE = 5, HOSE = 6, TERGITE = 7, FACE = 8, SCUTUM = 9;

// ---------------------------------------------------------------- shapes
class Mesh {
  constructor() { this.v = []; this.i = [] }
  // f(u, v) -> point; info(u, v, p) -> [uv across mm, uv along mm, warmth (0 black, 1 chestnut), one number the material may use]
  sheet(f, nu, nv, bone, kind, info) {
    const b = this.v.length / 12, e = .002;
    for (let r = 0; r <= nv; r++) for (let c = 0; c <= nu; c++) {
      const u = c / nu, v = r / nv, p = f(u, v), v1 = v > .5 ? v - e : v + e, s = v > .5 ? -1 : 1, A = add(f(u + e, v), p, -1), B = add(f(u, v1), p, -1); let n = cross(A, B).map(x => x * s);
      if (Math.hypot(...n) < 1e-12) n = cross(add(f(u + .25, lerp(v, .5, .02)), p, -1), add(f(u, lerp(v, .5, .02)), p, -1)).map(x => x);
      this.v.push(...p, bone, ...unit3(n), kind, ...info(u, v, p));
    }
    for (let r = 0; r < nv; r++) for (let c = 0; c < nu; c++) { const q = b + r * (nu + 1) + c; this.i.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1) }
  }
}
const TAU = 2 * Math.PI, pw = (x, p) => Math.sign(x) * Math.abs(x) ** p;

// Distance outside the clypeus, the shield between the feelers and the lip: narrow above, wide below, corners rounded. The shader has the same line.
const shieldEdge = (x, y) => { const a = (Math.abs(x) - .60 + .36 * (y + 1.05)) * .94, b = Math.abs(y + 1.06) - .52, k = .22, p = Math.max(a + k, 0), q = Math.max(b + k, 0); return Math.min(Math.max(a, b) + k, 0) + Math.hypot(p, q) - k };

// A wasp's is longer, with straight sides that run to a blunt point
const longShield = (x, y) => Math.max(Math.abs(x) - .80 + .80 * Math.max(0, -(y + .62)) + .30 * Math.max(0, y + .30), Math.abs(y + .62) - .74);

// Other wasps: [top, bottom, half width at the top, half width at the bottom]
const ownShield = q => (x, y) => { const t = clamp((q[0] - y) / (q[0] - q[1])); return Math.max(Math.abs(x) - lerp(q[2], q[3], ease(0, .8, t)) + .22 * (q[2] + q[3]) * t ** 6, Math.abs(y - (q[0] + q[1]) / 2) - (q[0] - q[1]) / 2) };

export function shapes(F) {
  const headRow = rings(F.head.rows.map(([y, ...q]) => [-y, ...q])), thoraxAt = rings(F.thorax), abdomenAt = rings(F.abdomen), H = F.head, T = F.tergites;
  const round = (at, z, a) => { const [w, h, y] = at(z); return [Math.sin(a) * w, y + Math.cos(a) * h, z] };                    // a: from the middle of the back, round to the right
  // creases: furrows between the plates of the back: [where, how deep, how wide, how much further back they run at the sides]
  const thorax = (z, a) => { const p = round(thoraxAt, z, a), up = ease(-.1, .5, Math.cos(a)); let k = 1; for (const [at, deep, wide, bow] of F.creases || []) k -= deep * up * Math.exp(-(((z - at + bow * Math.sin(a) ** 2) / wide) ** 2)); const y0 = thoraxAt(z)[2]; return [p[0] * k, y0 + (p[1] - y0) * k, z] }, G = F.grow || 1, edge = Array.isArray(H.long) ? ownShield(H.long) : H.long ? (x, y) => longShield(x / G, y / G) * G : shieldEdge, [px, py] = F.antenna.at;
  const plate = z => { let k = 0; while (k < T.length - 2 && z < T[k + 1]) k++; return [k, clamp((T[k] - z) / (T[k] - T[k + 1]))] };   // which abdominal plate, and how far along it
  const abdomen = (z, a) => { const [k, t] = plate(z), [w, h, y] = abdomenAt(z), s = 1 + .022 * t ** 3 - .02 * (1 - t) ** 6 * (k > 0); return [Math.sin(a) * w * s, y + Math.cos(a) * h * s, z] };   // each plate's hind edge overlaps the next
  // the head in its own frame: x across, y up toward the crown, z out of the face. Rows of H.rows: [y, half width, depth in front, depth behind]
  const headAt = (y, a) => { const [w, f, b] = headRow(-y), s = Math.sin(a), c = Math.cos(a), x = w * pw(s, .95); if (H.eye.dome) { if (c <= 0) { const q = Math.min(1, -c * 1.25), k = -c > .8 ? Math.abs(s) / .6 : 1, m = b * q / (H.eye.r[2] * w / H.eye.r[0]); return [Math.sign(s) * w * Math.sqrt(clamp(1 - m * m)) * Math.min(k, 1), y, -b * q] } return [w * s, y, f * c + (H.bumps || []).reduce((q, [at, wide, tall, out]) => q + out * Math.exp(-((w * s / wide) ** 2) - ((y - at) / tall) ** 2), 0)] } if (c <= 0) return [x, y, b * pw(c, .85)];
    // front: the shield (clypeus) swells below the feelers, each feeler sits in a pit, and the brow is a shade hollow
    const shield = H.clypeus * ease(.10, -.30, edge(x, y)), pit = .10 * Math.exp(-(((Math.abs(x) - (H.long ? px : .46)) / .16) ** 2) - ((y - (H.long ? py : -.2)) / .17) ** 2), brow = .05 * Math.exp(-((x / .4) ** 2) - ((y - .55) / .4) ** 2); return [x, y, f * pw(c, .8) + shield * Math.min(1, c * 3) - pit - brow + (H.ridge || 0) * Math.exp(-((x / .09) ** 2)) * ease(-.35, -.15, y) * ease(.75, .3, y) + (H.bumps || []).reduce((s, [at, wide, tall, out]) => s + out * Math.exp(-((x / wide) ** 2) - ((y - at) / tall) ** 2), 0)] };
  // notch: a wasp's eye is a kidney, bitten into beside the feeler: [how far up, how wide, how deep]
  const egg = (o, r, tip, notch) => (t, a) => { const q = notch ? 1 - notch[2] * ease(.1, .8, Math.sin(t) * Math.sin(a)) * Math.exp(-(((Math.sin(t) * Math.cos(a) - notch[0]) / notch[1]) ** 2)) : 1, p = [Math.cos(t) * r[0], Math.sin(t) * Math.cos(a) * r[1], Math.sin(t) * Math.sin(a) * r[2] * q], c = Math.cos(tip), s = Math.sin(tip); return [o[0] + p[0] * c - p[1] * s, o[1] + p[0] * s + p[1] * c, o[2] + p[2]] };
  // A hover fly's eyes are two halves of one dome, flush with the strip between them: from the side of the head out to that strip (dome.gap: [height, half its width]) in front and to a straight edge (dome.back) behind
  const D = H.eye.dome, gapAt = D && rings(D.gap.map(([y, g]) => [-y, g, 0, 0]).reverse()), gap = y => gapAt(-y)[0];
  const half = D && ((t, a) => { const [ra, rb, rc] = H.eye.r, v = t / H.eye.reach, up = Math.cos(a), out = Math.sin(a); let lo = 0, hi = 1.57; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (ra * Math.cos(m) > gap(Math.sin(m) * up * rb)) lo = m; else hi = m }
    const rear = out < 0 ? Math.asin(clamp(D.back / (rc * out))) : 1.6, end = -Math.log(Math.exp(-40 * lo) + Math.exp(-40 * rear)) / 40, m = v * end, k = 1.01 - .06 * v ** 24; return [Math.cos(m) * ra * k, Math.sin(m) * up * rb * k + H.eye.at[1], Math.sin(m) * out * rc * k + H.eye.at[2]] });
  const eyeAt = half || egg(H.eye.at, H.eye.r, H.eye.tilt, H.eye.notch), onEye = p => { if (D) return Math.abs(p[0]) > gap(p[1] - H.eye.at[1]) - .03 && p[2] > D.back + H.eye.at[2]; const e = [Math.abs(p[0]) - H.eye.at[0], p[1] - H.eye.at[1], p[2] - H.eye.at[2]].map((x, i) => x / (H.eye.r[i] + .02)); return dot(e, e) < 1 };
  return { thorax, thoraxAt, abdomen, abdomenAt, plate, headAt, eyeAt, onEye, edge };
}

function build(F, geo, under) {
  const g = shapes(F), body = new Mesh(), side = new Mesh(), H = F.head;
  const z = (T, v) => lerp(T[0][0], T[T.length - 1][0], v), slow = v => .5 - .5 * Math.cos(Math.PI * v);   // finer rows at the ends, where shapes round off
  for (const [T, f, at, bone, kind, n] of [[F.thorax, g.thorax, g.thoraxAt, THORAX, SCUTUM, 70], [F.abdomen, g.abdomen, g.abdomenAt, ABDOMEN, TERGITE, 190]])
    body.sheet((u, v) => f(z(T, slow(v)), u * TAU), 72, n, bone, kind, (u, v, p) => { const [w, h] = at(p[2]); return [(u - .5) * TAU * (w + h) / 2, p[2], under(bone, (T[0][0] - p[2]) / (T[0][0] - T[T.length - 1][0]), F.dye ? 1 - Math.abs(u - .5) * 2 : Math.abs(u - .5) * 2, p), kind === TERGITE ? g.plate(p[2])[0] + Math.min(.999, g.plate(p[2])[1]) : 0] });
  const top = H.rows[H.rows.length - 1][0], low = H.rows[0][0];
  body.sheet((u, v) => g.headAt(lerp(top, low, slow(v)), u * TAU), 112, 90, HEADB, FACE, (u, v, p) => [(u - .5) * TAU * 1.4, p[1], 0, 0]);
  // upper lip, hanging under the shield
  if (H.lip != null) body.sheet((u, v) => { const a = u * TAU, h = Math.sqrt(clamp(1 - (2 * v - 1) ** 8)); return [Math.sin(a) * .42 * h * (1 - .25 * v), lerp(-1.62, -2.0, v), H.lip + Math.cos(a) * .09 * h - .10 * v] }, 32, 16, HEADB, CUTICLE, (u, v) => [(u - .5) * 1.4, v * .4, .12, 0]);
  for (const s of [-1, 1]) {
    // A lens sheet: every point carries its walking distance from the middle of the eye, so the six-sided lenses keep one size on a long eye
    const f = g.eyeAt; const N = 40, end = H.eye.reach || 2;
    body.sheet((u, v) => { const p = f(v * end, u * TAU); return [p[0] * s, p[1], p[2]] }, 64, N, HEADB, EYE, (u, v) => { let d = 0, a = f(0, u * TAU); for (let k = 1; k <= 24; k++) { const b = f(v * end * k / 24, u * TAU); d += Math.hypot(...add(b, a, -1)); a = b } const q = [H.eye.r[2] * Math.sin(u * TAU), H.eye.r[1] * Math.cos(u * TAU)], l = Math.hypot(...q); return [d * q[0] / l, d * q[1] / l, 0, v] });
  }
  for (const [x, y, zz, r] of H.ocelli) body.sheet((u, v) => { const t = v * 1.9; return [x + r * Math.sin(t) * Math.sin(u * TAU), y + r * (Math.sin(t) * Math.cos(u * TAU) * .9 + Math.cos(t) * .62), zz + r * (Math.cos(t) * .78 - Math.sin(t) * Math.cos(u * TAU) * .5)] }, 24, 12, HEADB, OCELLUS, (u, v) => [v * r * 1.9, u, 0, v]);
  // a limb part along +z: rows [how far along 0..1, half width, half thickness]
  const rod = (rows, L, bone, kind, warm = 0, nu = 18, nv = 26, more) => side.sheet((u, v) => { const [w, t, bend = 0] = table(rows, v), a = u * TAU; const c = Math.cos(a); return [Math.sin(a) * w + bend, kind === BASKET && c > 0 ? t * c ** .35 * (.75 - .35 * c) : c * t, v * L] }, nu, nv, bone, kind, (u, v) => { const [w, t] = table(rows, v); return [kind === BASKET ? Math.sin(u * TAU) * w : (u - .5) * TAU * (w + t) / 2, v * L, typeof warm === 'function' ? warm(v, u) : warm, more ? more(v, u) : 0] });
  F.legs.forEach((leg, k) => leg.parts.forEach(([L, rows], j) => {
    const basket = leg.basket && j === 2;
    if (j < 4) { rod(rows, L, LEG + 5 * k + j, basket ? BASKET : CUTICLE, F.dye ? (!k && F.dye.fore || k > 1 && F.dye.hind || F.dye.leg)[j] : j === 3 ? .22 : .06, 20, 30, basket ? (v, u) => Math.cos(u * TAU) : 0); return }
    // the foot: four short segments, a pad, and two claws, each split in two
    let at = 0; F.foot.forEach((f, i) => { const a = at, b = at += f; side.sheet((u, v) => { const w = .085 * lerp(.55, 1, Math.sin(Math.PI * Math.min(1, v * .62 + .06))) * (i === 3 ? .85 * Math.sqrt(clamp((1 - v) / .12, .02)) : v > .97 ? .7 : 1), t = u * TAU; return [Math.sin(t) * w * 1.1 * (F.wide || 1), Math.cos(t) * w * .85 * (F.wide || 1), lerp(a, b, v) * L] }, 14, 12, LEG + 5 * k + 4, CUTICLE, (u, v) => [(u - .5) * .5, lerp(a, b, v) * L, F.dye ? (!k && F.dye.fore || k > 1 && F.dye.hind || F.dye.leg)[4] : .75, 0]) });
    for (const s of [-1, 1]) for (const [len, w, out] of [[.31, .046, .15], [.18, .036, .06]]) side.sheet((u, v) => { const r = w * (1 - v) ** .7 + .001, t = u * TAU, q = v * 1.45; return [s * (.03 + out * Math.sin(q)) + Math.sin(t) * r, -len * .55 * (1 - Math.cos(q)) + Math.cos(t) * r, L - .07 + len * .8 * Math.sin(q)] }, 8, 14, LEG + 5 * k + 4, CUTICLE, (u, v) => [u * .1, v * len, .55 - .5 * v, 2]);
    for (const q of F.pads ? [-1, 1] : [0]) { const k2 = F.pads || 1; side.sheet((u, v) => { const t = v * Math.PI, a = u * TAU; return [q * .075 * k2 + Math.sin(t) * Math.sin(a) * .06 * k2, .02 - .05 * Math.abs(q) + Math.sin(t) * Math.cos(a) * .035, L + .05 * k2 - Math.cos(t) * .09 * k2] }, 10, 8, LEG + 5 * k + 4, CUTICLE, () => [0, 0, q ? F.dye.pad : .4, 2]) }      // one pad between the claws; a fly has two
  }));
  F.legs.forEach((leg, k) => { for (const [x, y, len] of leg.spurs || []) side.sheet((u, v) => { const r = .032 * (F.wide || 1) * (1 - v) + .002, t = u * TAU, L = leg.parts[2][0]; return [x * (1 + v * (F.wide ? 1.4 : .5)) + Math.sin(t) * r, y * (1 + v) + Math.cos(t) * r, L - .06 + len * v] }, 8, 10, LEG + 5 * k + 2, CUTICLE, (u, v) => [u * .1, v * len, F.dye ? F.dye.leg[4] : .8, 0]) });
  // feeler: a long first joint, then the pedicel and the ten rings of a female's whip
  const A = F.antenna, joints = [0]; A.rings.forEach(x => joints.push(joints[joints.length - 1] + x)); const LL = joints[joints.length - 1];
  rod([[0, .075, .075], [.05, .10, .10], [.1, .062, .062], [.2, .075, .075], [.9, .088, .088], [.97, .08, .08], [1, .03, .03]].map(([v, ...r]) => [v, ...r.map(x => x * (A.stout || 1))]), A.scape, SCAPE, CUTICLE, F.dye ? F.dye.scape : .04, 16, 30);
  if (A.disc) {      // a hover fly's: a short cup, then one flat oval joint with a bristle on its upper edge
    const [w, t, l] = A.disc, c = F.dye.whip; side.sheet((u, v) => { const a = u * TAU, r = Math.sin(Math.PI * clamp(v, .01, .99)) ** .6; return [Math.sin(a) * w * .55 * r, Math.cos(a) * w * .55 * r, A.rings[0] * (v * 1.25 - .1)] }, 16, 10, LASH, CUTICLE, (u, v) => [u * w, v * .3, c(0), 0]);
    side.sheet((u, v) => { const a = u * TAU, r = Math.sin(Math.PI * clamp(v, .008, .992)) ** .55 * (1.08 - .16 * v); return [Math.sin(a) * t * r, Math.cos(a) * w * r - .25 * w, A.rings[0] * .8 + v * l] }, 24, 24, LASH, CUTICLE, (u, v) => [(u - .5) * TAU * w, v * l, c(.3 + .7 * v), 0]);
    side.sheet((u, v) => { const a = u * TAU, r = .022 * (1 - v) ** .8 + .004; return [Math.sin(a) * r + A.bristle * .55 * v, w * .5 + A.bristle * .42 * v ** .8 + Math.cos(a) * r, A.rings[0] * .8 + l * .32 + A.bristle * .75 * v] }, 8, 20, LASH, CUTICLE, (u, v) => [u * .1, v * A.bristle, F.dye.bristle ?? 5, 0]);
  } else side.sheet((u, v) => { const s = v * LL; let k = 0; while (k < joints.length - 2 && s > joints[k + 1]) k++; const q = (s - joints[k]) / (joints[k + 1] - joints[k]), end = LL - s, r = A.width / 2 * (1 - (A.taper || 0) * v) * (k === 0 ? .82 : lerp(.86, 1, Math.min(1, k / 4))) * (1 - .10 * Math.abs(2 * q - 1) ** 9) * Math.sqrt(clamp(1 - (1 - Math.min(1, end / .1)) ** 2, .0004, 1)), a = u * TAU; return [Math.sin(a) * r, Math.cos(a) * r - A.droop * v * v, s] }, 16, 132, LASH, FEELER, (u, v) => { const s = v * LL; let k = 0; while (k < joints.length - 2 && s > joints[k + 1]) k++; return [(u - .5) * TAU * A.width / 2, s, F.dye ? F.dye.whip(v) : .1 + (A.under || 0) * ease(.1, -.6, Math.cos(u * TAU)), k + Math.min(.999, (s - joints[k]) / (joints[k + 1] - joints[k]))] });
  // jaw: a curved shell that widens into a spoon
  const J = F.jaw; if (J) side.sheet((u, v) => { v *= 1 - (J.teeth || 0) * ease(.8, 1, v) * (J.comb ? Math.cos(Math.sin(u * TAU) * J.comb * Math.PI) ** 6 : Math.exp(-((Math.sin(u * TAU) / .42) ** 2))); const fat = J.fat || 1, c = [0, 1, 2].map(i => (1 - v) ** 2 * J.from[i] + 2 * v * (1 - v) * J.by[i] + v * v * J.to[i]), a = u * TAU, w = fat * lerp(.24, .30, ease(.3, .9, v)) * Math.sqrt(clamp((1 - v) / (J.blunt ? .04 : .1))), t = lerp(.17, .05, v) * Math.sqrt(clamp((1 - v) / .05)); return [c[0] + Math.sin(a) * w * .25, c[1] + Math.sin(a) * w * lerp(.6, .95, v), c[2] + Math.cos(a) * t + Math.sin(a) * w * lerp(.55, J.blunt || .1, v)] }, 24, 30, JAW, MANDIBLE, (u, v) => [(u - .5) * 1.3, v * 1.5, F.dye?.jaw ? lerp(F.dye.jaw, F.dye.jaw < 5 ? 2.1 : 5.05, ease(F.dye.jaw < 5 ? .72 : .3, .95, v)) : .04 + (J.warm ?? .42) * ease(.6, 1, v), v]);
  // tongue: two blades (galeae) that wrap a hairy, ringed glossa
  const G = F.tongue; if (G.beak) {      // a bee fly's: one long stiff beak
    side.sheet((u, v) => { const a = u * TAU, r = lerp(G.beak, G.beak * .42, v ** .8) * Math.sqrt(clamp((1 - v) / .012)) * (1 + .2 * Math.exp(-(((v - .965) / .02) ** 2))); return [Math.max(0, Math.sin(a) * r), Math.cos(a) * r * .8 - .12 * Math.sin(v * 2.6), v * G.sheath] }, 16, 60, TONGUE, HOSE, (u, v) => [(u - .5) * .6, v * G.sheath, 5, 0]);
  } else if (G.pad) {      // a wasp's: a short broad lip, split at the end, between two pairs of jointed palps
    const k = G.pad; side.sheet((u, v) => { const a = u * TAU, w = k * lerp(.09, .17, ease(0, .7, v)) * Math.sqrt(clamp((1 - v) / .2)), x = k * .10 * ease(.2, 1, v); return [Math.max(0, x + Math.sin(a) * w), Math.cos(a) * k * .045, v * G.glossa] }, 14, 16, GLOSSA, HOSE, (u, v) => [(u - .5) * .4, v * G.glossa, .85, 1]);
    for (const [x, y, len, n] of G.palps || [[.27, .05, .80, 6], [.15, -.05, .58, 4]]) side.sheet((u, v) => { const a = u * TAU, r = k * .030 * (.62 + .38 * Math.sin(Math.PI * ((v * n) % 1))) * Math.sqrt(clamp((1 - v) / .04, .02)); return [k * (x + .12 * Math.sin(v * 2.4)) + Math.sin(a) * r, k * (y - .10 * v * v) + Math.cos(a) * r, v * len * k] }, 8, 8 * n, TONGUE, HOSE, (u, v) => [u * .15, v * len, .8, 0]);
  } else { side.sheet((u, v) => { const a = u * TAU, w = lerp(.24, .035, v ** 1.3) * Math.min(1, .5 + v * 8), t = lerp(.12, .02, v); return [.035 + Math.max(0, w * (Math.sin(a) * .5 + .42)), Math.cos(a) * t + .05 * Math.sin(a), v * G.sheath] }, 16, 44, TONGUE, HOSE, (u, v) => [(u - .5) * .6, v * G.sheath, .8, 0]);
  body.sheet((u, v) => { const a = u * TAU, r = lerp(.095, .055, v) * Math.sqrt(clamp((1 - v) / .03)); return [Math.sin(a) * r, Math.cos(a) * r, v * G.glossa] }, 14, 60, GLOSSA, HOSE, (u, v) => [(u - .5) * .4, v * G.glossa, .95, 1]); }
  // tegula: the shiny lid over each wing root
  const E = F.tegula, e = E[3] || 1; side.sheet((u, v) => { const t = v * Math.PI / 1.7, a = u * TAU; return [E[0] + e * (.16 * Math.sin(t) * Math.sin(a) + .20 * Math.cos(t)), E[1] + e * (.20 * Math.cos(t) - .20 * Math.sin(t) * Math.sin(a)), E[2] + e * .42 * Math.sin(t) * Math.cos(a)] }, 28, 14, THORAX, BASKET, (u, v) => [u, v, F.dye ? F.dye.lid : .12, 1]);
  // the hind shield of a fly's back (scutellum), its balancers (halteres) and the pale scale behind each wing root
  const D = F.shield; if (D) body.sheet((u, v) => { const a = u * TAU, r = Math.sin(v * 1.75), up = Math.cos(v * 1.75), c = Math.cos(a); return [Math.sin(a) * D.r[0] * r, D.at[1] + D.r[1] * up - (c < 0 ? 0 : .12 * c * r), D.at[2] + (c > 0 ? .75 : 1) * c * D.r[2] * r] }, 56, 26, THORAX, CUTICLE, (u, v) => { const back = ease(.35, -.35, Math.cos(u * TAU)); return [(u - .5) * TAU * D.r[0] * .7, v * D.r[2] * 1.7, D.dye(v * back), 0] });
  const B = F.balancer; if (B) { const at = along(B.at, B.dir, [0, 1, 0]);
    side.sheet((u, v) => { const a = u * TAU, r = lerp(.09, .05, Math.min(1, v * 3)) * B.fat, k = ease(.66, .8, v), s = Math.sqrt(clamp(1 - ((v - .84) / .163) ** 2)), q = lerp(r, B.knob * s, k); return put(at, [Math.sin(a) * q, Math.cos(a) * lerp(r, B.knob * .72 * s, k), v * B.len]) }, 16, 44, THORAX, CUTICLE, (u, v) => [u * .4, v * B.len, B.dye, 0]);
    if (B.scale) { const [x, y, z, w, l] = B.scale; side.sheet((u, v) => { const a = u * TAU, r = v; return [x + w * (.45 + .55 * Math.sin(a) * r), y + .10 * Math.cos(r * 1.5) - .25 * w * Math.sin(a) * r, z + l * (.5 * Math.cos(a) * r - .5)] }, 32, 10, THORAX, CUTICLE, (u, v) => [Math.sin(u * TAU) * v * w, Math.cos(u * TAU) * v * l, B.pale, 0]) } }
  return { g, body, side, joints, LL };
}

// ---------------------------------------------------------------- the coat
// Each hair is 16 numbers: root and bone; which way it leaves and how long; colour and thickness; which way it curls, and its kind + seed.
// Kinds: 0 plain, 1 short-branched (most of the abdomen), 2 feathery (head, thorax, first abdominal plate): doi 10.7717/peerj.14555.
function fur(F, g, tint, spare) {
  const groups = []; let id = 1; const R = q => hash(id * 1.731 + q * 9.17), T = tint;
  const colour = (part, t, r) => { const x = clamp(Math.floor(r * T.w), 0, T.w - 1), y = Math.min(part * 32 + 31, Math.floor((part + clamp(t)) * 32)), k = 4 * (y * T.w + x); return [T.d[k] / 255, T.d[k + 1] / 255, T.d[k + 2] / 255] };
  const patch = (limb, center, radius, n, one) => { const v = []; for (let k = 0; k < n; k++) { id++; const h = one(k); if (h) v.push(...h.root, h.bone, ...unit3(h.dir), h.len, ...h.rgb, h.w, ...h.curl, h.kind + .02 + .96 * R(40)) } groups.push({ limb, center, radius, n: v.length / 16, v: new Float32Array(v) }) };
  const lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2];
  // the way a surface looks, at (z, a)
  const face = (f, z, a) => { const p = f(z, a), A = add(f(z, a + .02), p, -1), B = add(f(z - .02, a), p, -1); let n = unit3(cross(A, B)); if (n[0] * p[0] + n[1] * Math.cos(a) < 0) n = n.map(x => -x); return [p, n] };
  const C = F.coat;
  for (const c of C.trunk) {
    const abd = c.on === 'abdomen', f = abd ? g.abdomen : g.thorax, at = abd ? g.abdomenAt : g.thoraxAt, span = abd ? F.abdomen : F.thorax, z0 = span[0][0], z1 = span[span.length - 1][0];
    patch(false, [0, -.4, (c.z[0] + c.z[1]) / 2], 4.2, c.n, () => {
      let z, a, w; for (let k = 0; k < 6; k++) { z = lerp(c.z[0], c.z[1], R(1 + k)); a = (R(11 + k) * 2 - 1) * Math.PI; w = at(z); if (R(21 + k) < (w[0] + w[1]) / 5.2) break }   // more roots where the body is wider
      const [p, n] = face(f, z, a), r = Math.abs(a) / Math.PI, t = (z0 - z) / (z0 - z1); if (r > (c.to ?? 1) || r < (c.from || 0) * (.8 + .4 * R(18))) return null;
      const q = abd ? g.plate(z) : [0, 0]; if (c.in && (q[1] < c.in[0] || q[1] > c.in[1] * (.8 + .3 * R(17)))) return null; const clump = [Math.sin(p[0] * 3.1 + p[2] * 2.3) + Math.sin(p[2] * 7.1 + a * 4), Math.sin(p[1] * 3.7 + p[2] * 3.3 + 1), Math.sin(a * 9 + p[2] * 4.7)].map(x => x * .10);   // neighbours lean together into tufts
      let len = c.len * (.72 + .42 * R(3)) * (abd ? .82 + .4 * q[1] : 1), bald = 0, rgb = c.rgb || colour(abd ? 2 : 1, t, clamp(r + (R(4) - .5) * .05)), lean = c.lean;
      if (!abd && spare) { const d = Math.hypot(p[0] / spare.r[0], (z - spare.z) / spare.r[1]); if (p[1] > 0) { bald = ease(1.25, .6, d + (R(5) - .5) * .5); if (R(6) < (d < .28 ? .93 : bald * spare.bare)) return null; if (R(7) < bald * 1.05) rgb = spare.rgb; len *= 1 - .35 * bald } }   // the dark spot in the middle of the back
      const dark = lum(rgb) < .3; if (dark && !abd && !bald) len *= .8;
      const dir = add(add(n, [0, 0, -lean]), clump), jitter = [R(8) - .5, R(9) - .5, R(10) - .5].map(x => x * .42);
      const v = (.86 + .22 * R(12)) * (abd && !c.even && q[0] > 0 ? .62 + 1.1 * Math.sin(Math.PI * clamp(q[1] * 1.05)) ** 2 : 1);   // each plate catches light along its middle, so the bands read even in black
      return { root: add(p, n, -.03), bone: abd ? ABDOMEN : THORAX, dir: add(dir, jitter), len, rgb: rgb.map(x => x * v), w: c.w * (.8 + .4 * R(13)), curl: add([0, -.10, -c.lean * .30 - .06], jitter, .5), kind: abd && !c.even && q[0] > 0 ? (R(14) < .2 ? 2 : 1) : 2 };
    });
  }
  // head: long on the crown and cheeks, shorter and thinner on the face, none on the eyes
  const rows = F.head.rows, eye = F.head.eye;
  for (const c of C.head) if (c.eyes) patch(true, F.head.at, 2.6, c.n, () => {      // a short hair between the lenses, here and there: honey bees
    const f = g.eyeAt, t = Math.acos(1 - 1.3 * R(1)), a = R(2) * TAU, p = f(t, a), n = unit3(p.map((x, i) => (x - eye.at[i]) / eye.r[i] ** 2));
    return { root: p, bone: HEADB, dir: add(n, [R(3) - .5, R(4) - .5, R(5) - .5], .3), len: c.len * (.7 + .5 * R(6)), rgb: [.62, .52, .38], w: c.w, curl: [0, .05, 0], kind: 0 };
  }); else patch(false, F.head.at, 2.6, c.n, () => {
    const y = clamp(lerp(c.y[0], c.y[1], R(1)) + (R(20) - .5) * (c.fade || 0), -1.8, 1.84), a = (R(2) < .5 ? -1 : 1) * lerp(c.a[0], c.a[1], R(3)), p = g.headAt(y, a); if (g.onEye(p)) return null;
    const q = g.headAt(y, a + .02), s = g.headAt(y - .02, a); let n = unit3(cross(add(q, p, -1), add(s, p, -1))); if (dot(n, [p[0], p[1] * .5, p[2]]) < 0) n = n.map(x => -x);
    const rgb = Math.abs(p[0]) < c.pale * (c.soft ? .15 + 1.25 * R(4) : .7 + .5 * R(4)) && y > .9 && !(c.soft && R(16) < .3) ? colour(0, 0, .1) : R(15) < (c.mix || 0) ? colour(0, 0, .1).map((x, i) => x * [.72, .66, .70][i]) : colour(0, .6, .9), j = [R(5) - .5, R(6) - .5, R(7) - .5].map(x => x * .6), v = .85 + .25 * R(9);
    return { root: p, bone: HEADB, dir: add(add(n, c.lean), j), len: c.len * (.65 + .55 * R(8)), rgb: rgb.map(x => x * v), w: c.w, curl: [j[0] * .4, .12, .10], kind: 2 };
  });
  // legs: rows of [leg, part, count, where along, angles round it, length, lean toward the foot, thickness, kind, warm]
  for (const [k, j, n, [s0, s1], [a0, a1], len, lean, w, kind, warm = 0, curl = 0] of C.legs) {
    const [L, shape] = F.legs[k].parts[j], root = F.legs[k].root;
    patch(true, root, 7, n, () => {
      const v = lerp(s0, s1, R(1)), a = lerp(a0, a1, R(2)) * Math.PI / 180, [wd, t] = table(shape.length ? shape : [[0, .09, .07], [1, .08, .06]], v), nrm = unit3([Math.sin(a) * t, Math.cos(a) * wd, 0]), jit = [R(3) - .5, R(4) - .5, R(5) - .5].map(x => x * .35), b = .8 + .4 * R(6);
      return { root: [Math.sin(a) * wd * .96, Math.cos(a) * t * .96, v * L], bone: LEG + 5 * k + j, dir: add(add(nrm, [0, 0, lean]), jit), len: len * (.65 + .5 * R(7)), rgb: mix3([.115, .10, .11], C.limb || [.42, .26, .14], warm).map(x => x * b), w, curl: [Math.sin(a) * -.1, curl, .22], kind };
    });
  }
  return groups;
}

// ---------------------------------------------------------------- wings
// A wing is flat in its own frame: x out along the span, z toward the leading edge. Membrane as a grid; veins as ribbons lying in the same plane.
function wingShape(w, fold) {
  const ol = []; for (let k = 0; k < w.outline.length; k += 2) ol.push([w.outline[k], w.outline[k + 1]]);
  const x0 = Math.min(...ol.map(p => p[0])), x1 = Math.max(...ol.map(p => p[0])), z0 = Math.min(...ol.map(p => p[1])), z1 = Math.max(...ol.map(p => p[1]));
  const v = [], ix = [], NX = 46, NZ = 16; for (let r = 0; r <= NZ; r++) for (let c = 0; c <= NX; c++) v.push(lerp(x0, x1, c / NX), lerp(z1, z0, r / NZ), c / NX, r / NZ);
  for (let r = 0; r < NZ; r++) for (let c = 0; c < NX; c++) { const q = r * (NX + 1) + c; ix.push(q, q + 1, q + NX + 1, q + 1, q + NX + 2, q + NX + 1) }
  // ribbons: point, the direction to widen in, side, half width, how far along, seed, darkness
  const L = [], li = []; let seed = 1;
  const line = (P, half, dark) => { const b = L.length / 9; seed++; P.forEach((p, k) => { const a = P[Math.max(0, k - 1)], c = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, n = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l], u = k / (P.length - 1), h = typeof half === 'function' ? half(u) : half; for (const s of [-1, 1]) L.push(p[0], p[1], n[0], n[1], s, h, u, seed, dark); if (k) { const q = b + 2 * k; li.push(q - 2, q - 1, q, q - 1, q + 1, q) } }) };
  const calm = P => { for (let n = 0; n < 16; n++) P = P.map((p, k) => k && k < P.length - 1 ? [(P[k - 1][0] + 2 * p[0] + P[k + 1][0]) / 4, (P[k - 1][1] + 2 * p[1] + P[k + 1][1]) / 4] : p); return P };   // traced a pixel at a time: smooth the staircase
  const pts = w.veins.map(q => ({ q, P: Array.from({ length: q.at.length / 2 }, (_, k) => [q.at[2 * k], q.at[2 * k + 1]]) }));
  const meet = (P, me) => { for (const end of [0, 1]) { const a = end ? P[P.length - 1] : P[0]; let b = null, d = .16; for (const o of pts) if (o.q !== me) for (const c of o.P) { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < d) { d = l; b = c } } if (b && d > .001) P = end ? [...P, b] : [b, ...P] } return P };   // veins were traced one by one: close the small gaps where they join
  line(ol.concat([ol[0]]), .018, .7);
  for (const q of w.veins) { const P = []; for (let k = 0; k < q.at.length; k += 2) P.push([q.at[k], q.at[k + 1]]); const spur = /spur|bulla/.test(q.name) || q.width < .03; line(meet(calm(P), q), u => q.width / 2 * (spur ? 1 - .75 * u : Math.min(1, .75 + 3 * Math.min(u, 1 - u))), spur ? .45 : 1) }
  if (fold) { const e = w.veins.find(q => q.name === 'hook edge'); for (let k = 0; k < fold.hooks; k++) { const i = 2 * Math.floor((.04 + .62 * k / fold.hooks) * (e.at.length / 2 - 1)), x = e.at[i], z = e.at[i + 1]; line([0, .2, .4, .6, .8, 1].map(t => [x + .02 * t + .055 * Math.sin(t * 2.6) * t, z + .13 * Math.sin(t * 2.3)]), u => .009 * (1 - .6 * u), 1) } }   // the hooks (hamuli) that catch the folded edge of the forewing
  for (let k = 0; k < 420; k++) { const i = Math.floor(hash(k * 3.3) * (ol.length - 1)), p = ol[i], q = ol[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; if (p[0] < x1 * .3) continue; let n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; if (n[0] * (p[0] - x1 * .6) + n[1] * (p[1] + .3) < 0) n = n.map(x => -x); const len = .05 + .04 * hash(k * 7.7); line([p, [p[0] + (n[0] + .35) * len, p[1] + n[1] * len]], u => .0035 * (1 - .7 * u), .6) }   // a fringe of tiny hairs
  return { v, ix, L, li, mid: [(x0 + x1) * .55, 0, (z0 + z1) / 2], size: [x1 - x0, z1 - z0] };
}

// ---------------------------------------------------------------- shaders
const POSE = `
uniform mat4 uBone[${BONES}]; uniform vec4 uBelly;   // uBelly: bend, sideways sway, stretch when it breathes, where it hinges (z)
vec3 skin(vec3 p,float b){ int i=int(b+.5);
  if(i==${ABDOMEN}){ float t=max(uBelly.w-p.z,0.),a=uBelly.x*min(t/6.,1.2),c=uBelly.y*min(t/6.,1.2); vec3 q=p-vec3(0.,-.9,uBelly.w); q.z*=1.+uBelly.z; q.xy*=1.+uBelly.z*.4*smoothstep(0.,2.,t); return vec3(q.x+q.z*sin(c),q.y*cos(a)+q.z*sin(a),q.z*cos(a)-q.y*sin(a))+vec3(0.,-.9,uBelly.w); }
  return (uBone[i]*vec4(p,1.)).xyz; }
`;
const bodyVS = HEAD + CAMERA + POSE + PAGE + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aU;
out vec3 vN,vW,vL; out vec4 vU; flat out int vK;
void main(){ vec3 a=skin(aP.xyz,aP.w),b=skin(aP.xyz+aN.xyz*.05,aP.w); vec4 w=world(a); vN=mat3(uM)*(normalize(b-a)*vec3(uSide,1.,1.)); if(uShadow>.5) w=drop(w); vW=w.xyz; vL=aP.xyz; vU=aU; vK=int(aN.w+.5); gl_Position=uVP*w; }`;
const bodyFS = HEAD + KIT + `uniform float uPx;` + CAST + `
in vec3 vN,vW,vL; in vec4 vU; flat in int vK; out vec4 o; uniform vec3 uEye,uSun,cPaper,cInk,cLead; uniform float uInk,uDraw,uShadow,uDark,uGlaze; uniform vec3 uShell,uFelt,uDyeA,uDyeB,uDyeC; uniform vec4 uSpan; uniform float uGrow; uniform vec3 uDyeE,uDyeT,uDyeS,uDyeN,uDyeF; uniform float uLens,uGold; uniform sampler2D uSkin;      // uSpan: a painted animal, and where its thorax and abdomen begin and end
// Small round cells scattered on a grid of size d: x how far from the middle, y a random number for the cell.
vec2 dots(vec2 p,float d){ p/=d; vec2 i=floor(p); float best=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y),q=c+.5+(vec2(h2(c),h2(c+7.3))-.5)*.75-p; float r=length(q); if(r<best){best=r;id=h2(c+3.1);} } return vec2(best*d,id); }
// Fine net of cell borders, the print of the cells that laid the cuticle down
float net(vec2 p,float d){ p/=d; vec2 i=floor(p); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y),q=c+.5+(vec2(h2(c+1.7),h2(c+5.9))-.5)*.8-p; float r=length(q); if(r<a){b=a;a=r;}else b=min(b,r); } return (b-a)*d; }
void main(){
  if(uShadow>.5){ o=vec4(shadow(uDark*.9),1.); return; }
  vec3 N=normalize(vN),V=normalize(uEye-vW); if(dot(N,V)<0.) N=-N; vec3 L=uSun,Hh=normalize(L+V);
  float ink=smoothstep(0.,.25,uInk),fur=vK==${SCUTUM}||vK==${TERGITE}?max(vU.z,0.):0.,warm=vK==${SCUTUM}||vK==${TERGITE}?0.:vU.z,amber=vK==${TERGITE}?max(-vU.z,0.):0.,face=max(dot(N,V),0.);
  bool dyed=uSpan.x!=0.; vec3 shell=uShell; float how=0.,seam=0.,white=0.; if(dyed){ fur=0.; amber=0.; if(vU.z>1.5&&vK!=${SCUTUM}&&vK!=${TERGITE}){ warm=0.; float q=vU.z-2.; shell=q<1.?mix(uDyeC,uDyeA,q):q<2.5?mix(uDyeA,uDyeB,min(q-1.,1.)):mix(uDyeC,uDyeB,clamp(q-3.,0.,1.)); how=1.; } }
  vec2 du=vec2(length(vec2(dFdx(vU.x),dFdy(vU.x))),length(vec2(dFdx(vU.y),dFdy(vU.y)))); if(du.x>.2) du.x=du.y;   // the seam
  float mm=1./max(length(vec3(length(dFdx(vL)),length(dFdy(vL)),0.))*.7071,1e-7)/uPx;                                // screen px per mm
  float rough=1.; vec3 base=mix(vec3(.085,.075,.088),vec3(.42,.215,.10),warm); float gloss=60.,shine=.9,lines=1.;
  float jet=step(.9,uGlaze); vec3 extra=vec3(0.); float line=0.; vec2 uv=vU.xy;
  if(vK==${EYE}){ base=vec3(.055,.045,.05); if(dyed){ shell=uDyeE; how=1.; } gloss=90.; shine=1.; lines=.55; }
  else if(vK==${SCUTUM}){ float g=dyed?smoothstep(.5,.75,uGlaze):0.; gloss=20.+40.*g; shine=.45+.45*g; }
  else if(vK==${OCELLUS}){ base=vec3(.10,.07,.06); gloss=160.; shine=1.3; lines=.3; line=smoothstep(.8,.93,vU.w); base*=1.-.6*jet; }
  else if(vK==${BASKET}){ gloss=22.; shine=.75; if(vU.w<.99){   // the pollen basket is hollow: tilt the light across it as a shallow trough would
      vec3 a=dFdx(vW),b=dFdy(vW); vec2 c=dFdx(uv),d=dFdy(uv); float k=c.x*d.y-c.y*d.x; vec3 T=(a*d.y-b*c.y)/(abs(k)<1e-12?1e-12:k); N=normalize(N-T*clamp(uv.x*2.1,-1.,1.)*.75*step(0.,vU.w)); } }
  else if(vK==${HOSE}){ gloss=40.; float w=vU.w>.5?.045:.16,k=uv.y/w,r=abs(fract(k)-.5)*2.; if(vU.w>.5||fract(uv.y*.7)<.0) line=smoothstep(.72,.98,r)*smoothstep(2.5,6.,w*mm)*.8; else base*=.8+.4*vn(uv*vec2(26.,3.)); }
  else if(vK==${FEELER}){ float k=fract(vU.w),n=floor(vU.w),j=min(k,1.-k); gloss=22.; shine=.5; base=mix(base,vec3(.17,.14,.13),step(1.5,n)*.6); line=smoothstep(.055,.02,j)*step(n,9.5); base=mix(base,vec3(.33,.26,.21),smoothstep(.12,.05,k)*step(1.5,n)*.5); }
  else if(vK==${MANDIBLE}){ gloss=40.; line=smoothstep(.45,.9,vn(vec2(uv.x*16.,uv.y*1.4)))*.8*smoothstep(1.4,.5,uv.y); }
  else if(vK==${FACE}){ vec2 q=vec2(abs(vL.x),vL.y); vec2 ed=vec2((q.x-.60+.36*(q.y+1.05))*.94,abs(q.y+1.06)-.52)+.22; float sh=min(max(ed.x,ed.y),0.)+length(max(ed,0.))-.22,front=step(0.,vL.z); shine=.65; gloss=mix(24.,55.,smoothstep(.02,-.05,sh)*front);
    line=max(smoothstep(.022,.006,abs(sh))*.85,max(smoothstep(.014,.004,q.x)*smoothstep(-.35,-.2,q.y)*smoothstep(1.2,1.1,q.y)*.7,smoothstep(.028,.008,abs(length(q-vec2(.46,-.2))-.125))*.9))*front; }   // the seam round the shield, the line down the brow, the rims of the feelers' sockets
  else if(vK==${TERGITE}){ float t=fract(vU.w); gloss=mix(20.,70.,uGlaze); shine=.34+uGlaze*.7; base=mix(base,uShell*.62,amber); line=smoothstep(.985,1.,t)*.7+smoothstep(.02,.0,t)*.6; base=mix(base,vec3(.20,.13,.10),smoothstep(.93,.985,t)*.6); }
  if(dyed&&(vK==${SCUTUM}||vK==${TERGITE}||vK==${FACE})){      // its markings: three tiles, head, thorax, abdomen. Red and green: how much of each colour; blue: the seams between plates
    vec2 q=vK==${FACE}?vec2(abs(vL.x)/4.8/uGrow+(vL.z<0.?.5:0.),(1.9-vL.y/uGrow)/3.8):vK==${SCUTUM}?vec2(vU.z,(uSpan.x-vL.z)/(uSpan.x-uSpan.y)):vec2(vU.z,(uSpan.z-vL.z)/(uSpan.z-uSpan.w)); float k=vK==${FACE}?0.:vK==${SCUTUM}?1.:2.,e=clamp(90./(mm*uPx),.04,2.);
    vec3 t=textureLod(uSkin,vec2((k+clamp(q.x,.002,.998))/3.,clamp(q.y,.002,.998)),clamp(log2(90./(mm*uPx)),0.,3.)).rgb; vec2 a=smoothstep(.5-.25*e,.5+.25*e,t.rg); shell=mix(mix(vK==${SCUTUM}?uDyeT:uDyeC,vK==${SCUTUM}?uDyeS:vK==${FACE}?(vL.z<0.?uDyeN:uDyeF):uDyeA,a.x),uDyeB,a.y); how=1.; line=vK==${TERGITE}?line*.6:0.; seam=t.b; line=max(line,seam*.9); shine=max(shine,.55); gloss=max(gloss,34.); }
  if(how>0.){ base=mix(base,shell*(.80+.18*smoothstep(.2,.5,dot(shell,vec3(.33)))+.16*smoothstep(.7,.95,dot(shell,vec3(.33)))),how); if(vK==${FEELER}) line*=.7; float light=dot(shell,vec3(.3,.59,.11)); white=how*smoothstep(.55,.8,shell.b); amber=vK==${EYE}?.6:how*smoothstep(.12,.45,light); if(uGold>0.){ if(vK==${SCUTUM}) amber=max(amber,.75*step(.01,length(uDyeT-uDyeC))); base*=mix(vec3(1.),vec3(1.12,.93,.66),uGold*amber*(1.-.8*max(dot(N,L),0.))); } }
  shine*=1.-fur;
  // up close: what the surface is made of
  float lens=0.;
  if(vK==${EYE}){                                        // six-sided lenses, 0.025 mm across
    float D=uLens; float fp=D*mm,on=smoothstep(3.6,8.,fp); lens=on;
    if(on>0.){
      vec2 g=uv/D,S=vec2(1.,1.7320508),a=mod(g,S)-S*.5,b=mod(g-S*.5,S)-S*.5,q=dot(a,a)<dot(b,b)?a:b,id=floor((g-q)*4.+.5),h=abs(q); float e=.5-max(h.x*.5+h.y*.8660254,h.x),rnd=h2(id*.37+3.);
      mat2 J=mat2(dFdx(uv),dFdy(uv)); vec2 s2=inverse(J)*q*D; vec3 t=vec3(s2,0.); t.z=-dot(N.xy,t.xy)/max(N.z,.15); t/=max(length(t),1e-6);
      vec3 M=normalize(N+t*length(q)*1.25); float hi=pow(max(dot(M,Hh),0.),110.),soft=max(dot(M,L),0.),sky=pow(1.-max(dot(M,V),0.),2.);
      vec3 c=mix(vec3(.05,.04,.05),dyed?uDyeE*1.7+.04:vec3(.27,.20,.19),soft*.8)*(.85+.3*rnd)+sky*vec3(.16,.19,.25)*.8; c+=hi*vec3(1.,.98,.94)*1.1+smoothstep(.17,.09,length(q-vec2(-.12,.17)))*soft*.10;
      float ow=max(.9/fp,.04); c=mix(c,vec3(.025,.02,.028),1.-smoothstep(ow*.5,ow*1.6,e)); float hat=rule(q.x*.7+q.y*.7,q.x,1./fp/uPx,clamp(.6-soft,0.,.6),uPx*2.4,rnd*9.)*smoothstep(14.,30.,fp); extra=mix(c,vec3(.02),hat*.8);
    }
  } else if(vK!=${OCELLUS}&&vK!=${HOSE}&&vK!=${MANDIBLE}){
    if(jet>.5&&vK==${FACE}){ vec2 q=dots(uv,.115); q.x+=.013*(1.-q.y); float k=smoothstep(10.,26.,mm)*smoothstep(-.9,.2,vL.y); base*=1.-.8*k*smoothstep(.030+.6/mm,.030-.6/mm,q.x); line=max(line,.9*k*smoothstep(.030+.7/mm,.030-.3/mm,q.x)); extra+=smoothstep(1.4/mm,.0,abs(q.x-.038))*.13*k; }      // a carpenter bee's head is pitted all over
    float on=smoothstep(30.,110.,mm); if(on>0.){
      float d=vK==${FEELER}?.030:vK==${BASKET}?.17:.075,r=vK==${FEELER}?.007:vK==${BASKET}?.010:mix(.013,.006,smoothstep(.3,.7,vU.z)); vec2 q=dots(uv,d); float pit=smoothstep(r+1./mm,r-.5/mm,q.x)*(vK==${CUTICLE}&&vU.w>1.5?0.:1.);                            // a socket for every hair; on the whip, sense plates
      if(vK==${FEELER}){ base=mix(base,vec3(.50,.40,.32),pit*.55*on); line=max(line,smoothstep(1.4/mm,.3/mm,abs(q.x-r))*.6*on); }
      else if(vU.w<1.5||vK!=${CUTICLE}){ base*=1.-.75*pit*on; extra+=smoothstep(1.6/mm,.0,abs(q.x-r*1.5))*.16*max(dot(N,L),0.)*on; }
      float fine=smoothstep(130.,420.,mm); if(fine>0.){ float n=net(uv*(vK==${TERGITE}?vec2(.45,1.):vec2(1.)),.0095); line=max(line,smoothstep(1.3/mm,.2/mm,n)*.42*fine); }
      N=normalize(N+(vn(uv*46.)-.5)*.10*on*vec3(1.,-1.,0.));
    }
  }
  float lit=dot(N,L),sp=pow(max(dot(N,Hh),0.),gloss)*shine,wide=pow(max(dot(N,Hh),0.),7.),rim=pow(1.-face,3.);
  // From afar: engraved. White paper is the shine, lines close up into black away from it.
  float tone=clamp(.95-1.05*sp-.26*wide-.16*max(lit,0.)-.25*rim*max(N.y,0.)+line*.6+(vK==${EYE}?.10:0.),0.,.985)*mix(1.,.72,warm)*mix(1.,.62-.3*white,amber);
  tone*=mix(.62,1.,ink); float wob=(vn(uv*vec2(1.6,5.))-.5)*.12;
  float A=rule(uv.y+wob,uv.x*3.,du.y,tone*lines+(1.-lines)*tone*.9,uPx*2.1,2.),B=rule(uv.x+wob*.5,uv.y*3.,du.x,clamp(.78-lit*.95,0.,.85)*ink,uPx*2.5,8.);
  float S=max(A,B)*step(h1(floor(uv.y*6.)+float(vK))*.4,uDraw),tooth=vn(gl_FragCoord.xy/uPx*1.3);
  vec3 grey=mix(vec3(.37,.34,.38),vec3(.72,.42,.22),warm*.9),col; grey=mix(grey,shell,amber); col=mix(cPaper,mix(grey,vec3(.93,.94,.98),clamp(sp*.9+rim*.18,0.,1.)),ink);
  col=mix(col,mix(cLead,mix(cInk*.72,base*.55*mix(vec3(1.),vec3(1.2,.92,.62),uGold),max(warm*.7,amber*.9)),ink),S*mix(.45+.4*tooth,.97,ink));
  col=mix(col,vec3(1.),smoothstep(.55,.8,sp)*ink);
  // Up close the lines give way to the real surface, still inked at its edges
  float near=vK==${EYE}?lens:smoothstep(34.,120.,mm);
  if(near>0.){
    vec3 c=vK==${EYE}?extra:base*(.45+.95*max(lit,0.))+wide*vec3(.13,.135,.16)+sp*vec3(.95,.96,1.)*.62+rim*vec3(.13,.14,.18)*.7+extra;
    if(vK!=${EYE}){ c=mix(c,vec3(.03,.024,.032),line); float R=rule(uv.y+.3*uv.x,uv.x,length(vec2(dFdx(uv.y+.3*uv.x),dFdy(uv.y+.3*uv.x))),clamp(.62-lit*1.3-wide*.4,0.,.72),uPx*2.8,4.); c=mix(c,vec3(.03,.025,.032),R*.75*(1.-.7*white)); }
    if(vK==${OCELLUS}){ c=mix(vec3(.06,.045,.045),vec3(.42,.27,.17),pow(face,4.)*.38*(1.-.8*jet))+sp*1.1+rim*vec3(.4,.42,.5)*.5; c=mix(c,vec3(.03),line); }
    float g=dot(c,vec3(.33)); c=mix(mix(cPaper,cLead,clamp(1.05-g*2.,0.,1.)*.75+.08),c,ink); col=mix(col,c,near);
  }
  if(fur>0.){ vec3 f=uFelt*(.50+.42*clamp(lit+.25,0.,1.))*(.80+.40*vn(uv*vec2(17.,23.))); float R=rule(uv.x*.6+uv.y+wob,uv.x,length(vec2(dFdx(uv.x*.6+uv.y),dFdy(uv.x*.6+uv.y))),.42-.2*lit,uPx*3.,6.); f=mix(f,vec3(.20,.15,.10),R*.7); col=mix(col,mix(mix(cPaper,cLead,R*.5),f,ink),fur*mix(.92,.55,near)); }
  o=vec4(col,1.);
}`;

const hairVS = HEAD + CAMERA + POSE + PAGE + `
layout(location=0) in vec4 aR; layout(location=1) in vec4 aD; layout(location=2) in vec4 aC; layout(location=3) in vec4 aB;
uniform vec2 uRes; uniform float uPx,uFine,uParts; /* how many straight pieces a hair is drawn in */ out vec4 vS; out vec3 vC; out vec3 vL; out float vA; flat out vec4 vI;   // vS: across (px), along 0..1, true radius (px), radius drawn (px)
uniform vec3 uSun;
void main(){
  vec2 aQ=vec2(float(gl_VertexID&1)*2.-1.,float(gl_VertexID>>1)/uParts); float u=aQ.y,L=aD.w; vec3 p0=aR.xyz+(aD.xyz*u+aB.xyz*u*u)*L,p1=aR.xyz+(aD.xyz*(u+.04)+aB.xyz*(u+.04)*(u+.04))*L;
  vec4 A=world(skin(p0,aR.w)),B=world(skin(p1,aR.w)); vec3 root=skin(aR.xyz,aR.w),out_=normalize(mat3(uM)*((skin(aR.xyz+aD.xyz*.05,aR.w)-root)*vec3(uSide,1.,1.)));
  if(aR.w<2.5&&out_.z<-.72&&uShadow<.5){ gl_Position=vec4(2.,2.,2.,1.); return; }   // behind the body, and too short to show past its edge
  if(uShadow>.5){ A=drop(A); B=drop(B); }
  vec4 ca=uVP*A,cb=uVP*B; vec2 t=(cb.xy/cb.w-ca.xy/ca.w)*uRes; float l=length(t); t=l>1e-5?t/l:vec2(0.,1.);
  float mm=uVP[1][1]*uRes.y*.5/ca.w,kind=floor(aB.w),seed=fract(aB.w),rad=aC.w*.5*mm*(1.-.72*u*u),thin=.52*uPx*(1.-.45*u);
  float barb=(kind>1.5?.050:kind>.5?.017:0.)*smoothstep(130.,260.,mm/uPx),r=max(rad,thin),pad=max(r,rad+barb*mm*1.05)+1.;   // branches only exist once you are near enough to see them
  ca.xy+=vec2(-t.y,t.x)*aQ.x*pad/(uRes*.5)*ca.w; vS=vec4(aQ.x*pad,u,rad,r); vC=aC.rgb; vA=mix(1.,sqrt(rad/r),uFine);
  vec3 T=normalize(B.xyz-A.xyz); vL=vec3(dot(out_,uSun),1.-pow(dot(T,normalize(uSun+vec3(0.,0.,1.))),2.),mm); vI=vec4(seed,kind,L,barb); gl_Position=ca;
}`;
const hairFS = HEAD + KIT + `uniform float uPx;` + CAST + `
in vec4 vS; in vec3 vC,vL; in float vA; flat in vec4 vI; out vec4 o; uniform vec3 cPaper,cInk,cLead; uniform float uInk,uDraw,uShadow,uDark;
void main(){
  float seed=vI.x,u=vS.y,x=abs(vS.x),a=clamp(vS.w-x+.5,0.,1.)*min(1.,vS.w*2.)*vA; if(uShadow>.5){ if(a<.4||seed>.9) discard; o=vec4(shadow(uDark*.75),1.); return; }
  float ink=smoothstep(seed*.45,seed*.45+.35,uInk),pale=smoothstep(.22,.45,dot(vC,vec3(.3,.59,.11))),mm=vL.z,px=vS.z/uPx,s=u*vI.z;
  float light=clamp(vL.x*.62+.46,0.,1.),gl=pow(clamp(vL.y,0.,1.),9.);
  float wing=0.; if(vI.w>0.){                              // side branches, leaving at a slant toward the tip
    float sg=vS.x>0.?.5:0.,xm=x/mm,sp=vI.y>1.5?.017:.012,k=(s-xm*1.35)/sp+sg,n=floor(k),len=vI.w*(.55+.45*h1(n+seed*91.+sg*7.))*smoothstep(0.,.10,1.-u)*smoothstep(.02,.12,u);
    float d=abs(fract(k)-.5)*sp*.595*mm,bw=max(.0011*mm*(1.-.6*xm/vI.w),.42*uPx); wing=clamp(bw-d+.5,0.,1.)*step(xm,len)*step(.0,k); }
  a=max(a,wing); a*=step(u,clamp(uDraw*1.8-seed*.7,0.,1.)+.001); if(a<.12) discard;
  // Pale hairs: straw where the light falls, dark at the root, and every third one an ink line that keeps its neighbours apart. Black hairs: ink, with a grey sheen.
  float deep=smoothstep(.0,.62,u+seed*.12);
  vec3 straw=vC*mix(vec3(.84,.78,.72),vec3(1.12,1.15,1.28),light)*mix(vec3(.63,.54,.40),vec3(1.),deep)+gl*.12*light, coal=mix(vC*.62,vec3(.44,.43,.49),clamp(gl*light*.85+.34*light*light,0.,1.)*deep*step(.30,seed));
  vec3 c=mix(coal,min(straw,vec3(.985,.97,.90)),pale); float stroke=pale*step(seed,mix(.32,.04,light))*(1.-smoothstep(1.4,3.,px)); c=mix(c,cInk*1.1,stroke*(1.-.35*u)*.85);
  // near: a rolled shaft, lit along one side and inked at its edges
  float big=smoothstep(1.3,3.2,px); if(big>0.){ float q=clamp(vS.x/vS.w,-1.,1.),on=step(x,vS.w); vec3 h=mix(vC*mix(.6,1.05,pale),vec3(1.,.985,.92),pale*.25)*(.50+.62*sqrt(max(1.-(q+.3)*(q+.3)*.75,0.)))*mix(vec3(.40,.31,.22),vec3(1.),deep*deep)+smoothstep(.34,.0,abs(q+.36))*mix(.34,.12,pale); h=mix(h,mix(cInk,vC*.32,pale*.5),smoothstep(.70,.95,abs(q)));
    h*=1.-.45*smoothstep(4.,9.,px)*rule(x*.9+s*mm*.22,s*mm,1./uPx,clamp(.55+q*.7,0.,.8),uPx*3.,seed);   // engraved round the shaded side
    vec3 b=mix(vC*1.25+.10,vC*mix(vec3(.45,.36,.27),vec3(.96,.95,.92),deep),pale); c=mix(c,mix(b,h,on),big); }
  vec3 lead=mix(cLead,mix(cPaper*.99,cLead*1.12,step(seed,.34)),pale); c=mix(lead,c,ink); o=vec4(c,a*mix(.9,1.,ink));
}`;

const WINGS = `
uniform mat4 uWingM; uniform vec3 uPleat; uniform vec4 uFlex; // uPleat: how far the hind half is folded under the front half, and the line of the fold: where it starts, how it slopes. uFlex: bend along the span, twist toward the tip, camber, length of the wing
vec3 wing(vec2 q){ float s=clamp(q.x/uFlex.w,0.,1.),a=uFlex.y*s*s,y=uFlex.x*s*s*uFlex.w+uFlex.z*sin(min(s*1.4,1.)*3.1416)*(1.+q.y*.4)+.035*sin(q.y*5.+s*3.)*smoothstep(.1,.5,s),z=q.y; float f=uPleat.y+uPleat.z*q.x-z; if(uPleat.x>.001&&f>0.){ float h=3.05*uPleat.x*(1.-smoothstep(.70,.97,s)); z+=f-f*cos(h); y-=f*sin(h)+.02*uPleat.x; } return (uWingM*vec4(q.x,y*cos(a)+z*sin(a),z*cos(a)-y*sin(a),1.)).xyz; }
`;
const wingVS = HEAD + CAMERA + WINGS + PAGE + `
layout(location=0) in vec2 aP; layout(location=1) in vec2 aUV; out vec2 vP,vUV; out vec3 vN,vW,vT;
void main(){ vec3 a=wing(aP),b=wing(aP+vec2(.1,0.)),c=wing(aP+vec2(0.,.1)); vec3 s=vec3(uSide,1.,1.); mat3 R=mat3(uM); vN=R*(normalize(cross(c-a,b-a))*s); vT=R*(normalize(b-a)*s); vec4 w=world(a); if(uShadow>.5) w=drop(w); vW=w.xyz; vP=aP; vUV=aUV; gl_Position=uVP*w; }`;
const wingFS = HEAD + KIT + `uniform float uPx;` + CAST + `
in vec2 vP,vUV; in vec3 vN,vW,vT; out vec4 o; uniform sampler2D uPat; uniform int uK; uniform vec3 uEye,uSun,cPaper,cInk,cLead; uniform float uInk,uDraw,uShadow,uDark,uSmoke,uBlue,uFilm; uniform vec3 uTone; uniform vec4 uDusk;
void main(){
  vec2 tx=vec2(textureSize(uPat,0))*vec2(.5,1.),gx=fwidth(vUV)*tx; vec3 m=textureLod(uPat,vec2((clamp(vUV.x,.004,.996)+float(uK))*.5,clamp(vUV.y,.003,.997)),clamp(log2(max(gx.x,gx.y)),0.,1.)).rgb;   /* never so coarse that one wing's tile bleeds into the other's */ float edge=m.g*.8; if(edge<.006) discard;
  if(uShadow>.5){ o=vec4(mix(vec3(1.),shadow(uDark*.62),.8),1.); return; }
  vec3 N=normalize(vN),V=normalize(uEye-vW); if(dot(N,V)<0.) N=-N; float ink=smoothstep(0.,.3,uInk*1.5-vP.x/22.);
  vec2 g=vec2(length(vec2(dFdx(vP.x),dFdy(vP.x))),length(vec2(dFdx(vP.y),dFdy(vP.y)))); float mm=1./max(max(g.x,g.y),1e-7)/uPx,out_=mix(m.b,smoothstep(4.,11.,vP.x),uBlue);
  // The sheet is not flat: it is pleated between the veins, and crinkled out past the last cell. Those facets are what flash.
  float ple=vn(vec2(vP.x*.55+vP.y*1.6,vP.y*3.4))-.5,cr=(vn(vec2(vP.x*2.1-vP.y*3.8,vP.y*8.5+vP.x*2.2))-.5)*out_; vec3 T=normalize(vT),B=cross(N,T); vec3 M=normalize(N+B*(ple*.55+cr*.45)+T*cr*.2);
  vec3 H=normalize(uSun+V); float hi=pow(max(dot(M,H),0.),46.),soft=pow(max(dot(M,H),0.),9.),graze=pow(1.-max(dot(N,V),0.),2.);
  float thick=.42+.5*vn(vP*vec2(.7,1.3))+.35*(1.-m.r)+.2*graze; vec3 film=.5+.5*cos(6.2832*(thick*vec3(1.55,1.9,2.35)+vec3(.0,.33,.62)));   // a clear skin half a micron thick splits light, as oil does
  vec3 smoke=mix(vec3(.55,.49,.43),vec3(.46,.40,.36),out_)*mix(1.,.42,smoothstep(.45,1.15,uSmoke)); float deep=smoothstep(.7,.95,uSmoke); smoke*=uTone; smoke*=mix(vec3(1.),vec3(1.10,.95,.90),deep); film=mix(film,vec3(.52,.46,.50),.6*deep); float a=uSmoke*(.55+.55*out_+.45*smoothstep(.35,.0,m.g)+.25*(1.-smoothstep(0.,.35,m.r)));
  vec3 c=mix(smoke,film*vec3(.75,.72,.80)+.12,.16*soft+.04); a=a+.10*soft*.5; if(uFilm>0.){ float s=uFilm*(.25+.75*soft)*smoothstep(.2,.7,vn(vP*vec2(.55,.9)+7.)); c=mix(c,.15+film*vec3(.80,.86,.84),s*.75); a=max(a,s*.42); }      // very thin wings throw colour, green and pink
  if(uDusk.a>0.){ float d=textureLod(uPat,vec2((clamp(vUV.x,.004,.996)+1.)*.5,clamp(vUV.y,.003,.997)),0.).r*uDusk.a; c=mix(c,uDusk.rgb*(.8+.4*vn(vec2(vP.x*.7,vP.y*4.)))+.10*soft,d); a=mix(a,.90,d); }      // a dark area, kept in the tile a hind wing would use
 
  float wob=(vn(vP*vec2(.7,2.))-.5)*.3,tone=.10+.20*out_*(.5+vn(vP*1.3))+.15*graze; float R=rule(vP.y+vP.x*.16+wob,vP.x,length(vec2(dFdx(vP.y+vP.x*.16),dFdy(vP.y+vP.x*.16))),tone*(1.-hi),uPx*3.3,float(uK)); float far=1.-smoothstep(60.,150.,mm);
  R*=smoothstep(0.,.06,uDraw*1.5-vP.x/11.-h1(floor(vP.y*3.))*.4); c=mix(c,mix(cLead,cInk,ink),R*far*.9); a=max(a*ink,R*far*mix(.5,.62,ink));
  if(uBlue>0.){ c*=1.-.25*uBlue; a=mix(a,max(a,.97*ink),uBlue*uBlue); float b=uBlue*ink*pow(max(dot(M,H),0.),4.)*(.55+.9*vn(vP*vec2(.5,1.7)+3.)); c=mix(c,mix(vec3(.05,.17,.50),vec3(.19,.09,.31),smoothstep(.45,1.,.45*vn(vP*vec2(.3,2.6))+.75*smoothstep(3.5,10.5,vP.x))),clamp(b*(1.-.35*smoothstep(6.,12.,vP.x)),0.,.8)); }   // dark wings that shine blue and violet
  float flash=smoothstep(.42,.75,hi)*ink*(1.-.55*out_); flash*=(1.-.85*step(.95,uDusk.a))*(1.-.7*deep)*(1.-.95*uBlue)*(1.-.75*step(1.05,uTone.r)); c=mix(c,mix(vec3(1.,.995,.985),vec3(.80,.74,.74),deep),flash); a=max(a,flash*.80);
  float on=smoothstep(26.,80.,mm); if(on>0.){                                  // up close: a bristle on every bump, fine hairs inboard
    float d=mix(.050,.080,out_); vec2 q=vP/d,i=floor(q),f=q-i-.5-(vec2(h2(i),h2(i+4.4))-.5)*.62; vec2 dir=normalize(vec2(1.,-.28+.3*(h2(i+2.)-.5))); float s=dot(f,dir)*d,x=abs(dot(f,vec2(-dir.y,dir.x)))*d,l=mix(.034,.024,out_); 
    float hair=clamp((max(.0021*(1.-s/l),0.)*mm*uPx-x*mm*uPx)+.5,0.,1.)*step(0.,s)*step(s,l),base=smoothstep(.0062+1./mm,.0062,length(f)*d)*out_,ring=smoothstep(1.2/mm,.2/mm,abs(length(f)*d-.0062))*out_; float k=max(max(hair,base*.55),ring*.9)*on*ink; c=mix(c,vec3(.17,.12,.10),k*.9); a=max(a,k*.85);
    float wr=smoothstep(.80,.97,vn(vec2(vP.x*9.-vP.y*30.,vP.y*52.+vP.x*14.)))*(.3+.7*out_)*soft; c=mix(c,vec3(1.),wr*on*.6); a=max(a,wr*on*.5); }
  a*=smoothstep(.004,.018,edge); o=vec4(c,a);
}`;
const veinVS = HEAD + CAMERA + WINGS + PAGE + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aS; layout(location=2) in float aK; uniform float uPx,uLift,uFine; uniform vec2 uRes; out vec4 vS; out float vK,vA; out vec3 vN;
void main(){ float mm=uVP[1][1]*uRes.y*.5,h=max(aS.y,.42*uPx/mm)+.8/mm; vec3 a=wing(aP.xy),q=wing(aP.xy+aP.zw*aS.x*h); vN=mat3(uM)*(normalize(q-a)*vec3(uSide,1.,1.))*aS.x; vec4 w=world(q); if(uShadow>.5) w=drop(w); vS=vec4(aS.x*h*mm,aS.z,aS.w,max(aS.y*mm,.42*uPx)); vK=aK; vA=aS.y<.004?mix(1.,min(aS.y*mm/(.42*uPx),1.),uFine):1.; gl_Position=uVP*w; gl_Position.z-=.00006*gl_Position.w; }`;
const veinFS = HEAD + KIT + `uniform float uPx;` + CAST + `
in vec4 vS; in float vK,vA; in vec3 vN; out vec4 o; uniform vec3 cInk,cLead,uSun,uVein; uniform float uInk,uDraw,uShadow,uDark;
void main(){ float x=vS.x/vS.w,a=clamp(vS.w-abs(vS.x)+.5,0.,1.)*vA; if(uShadow>.5){ if(a<.5) discard; o=vec4(shadow(uDark),1.); return; }
  float ink=smoothstep(0.,.35,uInk*1.35-vS.y*.4),tooth=vn(gl_FragCoord.xy/uPx*1.3),big=smoothstep(2.5,6.,vS.w/uPx),z=sqrt(max(1.-x*x,0.)); vec3 N=normalize(vN*x+vec3(0.,0.,z+.05)); float lit=max(dot(N,uSun),0.),sp=pow(max(dot(N,normalize(uSun+vec3(0.,0.,1.))),0.),24.);
  vec3 c=mix(mix(cInk,vec3(.30,.20,.14),.25+.45*(1.-vK)),uVein,step(.01,uVein.x)*.75),d=mix(vec3(.09,.06,.05),vec3(.42,.28,.19),lit*.8)+sp*.5; d=mix(d,uVein*(.45+.8*lit)+sp*.4,step(.01,uVein.x)*.8); d=mix(d,cInk*.8,smoothstep(.72,.96,abs(x))); d*=.88+.24*vn(vec2(vS.y*80.,x*2.+vS.z)); d=mix(d,vec3(.06,.04,.035),.7*rule(gl_FragCoord.x*.8+gl_FragCoord.y*.6+x*vS.w*.3,0.,1.,clamp(.8-lit,0.,.75),uPx*2.8,3.)); c=mix(c,d,big);
  a*=mix(.42+.5*tooth,mix(.72,.98,vK),ink)*step(vS.y,clamp(uDraw*1.7-h1(vS.z)*.7,0.,1.)+.001); if(a<.02) discard; o=vec4(mix(cLead,c,ink),a); }`;

// ---------------------------------------------------------------- putting it together
// What sets a species apart from its family's sheet (geo.own): face, how long it is below the eyes; tail, its abdomen's width and length; long, its hair; smoke, its wings; mix, pale hairs in the face
// flies only: gap, half the strip between the eyes at five heights; rim, where the pale edge of the scutellum starts and the colour inside it
// dye: a colour along a limb may be written as stops, [[where, colour], ...]
const run = q => Array.isArray(q) ? v => { let i = 1; while (i < q.length - 1 && v > q[i][0]) i++; const [a, b] = [q[i - 1], q[i]]; return lerp(a[1], b[1], ease(a[0], b[0], v)) } : q;
const particular = (F, o) => {
  if (!o) return F; const f = o.face || 1, [w, l] = o.tail || [1, 1], y = v => v < 0 ? v * f : v, z0 = F.abdomen[0][0], z = v => z0 + (v - z0) * l, hair = o.long || 1;
  return { ...F, abdomen: F.abdomen.map(r => [z(r[0]), r[1] * w, r[2] * w, r[3]]), tergites: F.tergites.map(z), wing: { ...F.wing, smoke: o.smoke ?? F.wing.smoke, tone: o.tone || F.wing.tone, vein: o.vein || F.wing.vein }, dye: F.dye && { ...F.dye, ...o.dye, leg: (o.dye?.leg || F.dye.leg).map(run), scape: run(o.dye?.scape ?? F.dye.scape), whip: run(o.dye?.whip ?? F.dye.whip), fore: (o.dye?.fore || F.dye.fore)?.map(run), hind: (o.dye?.hind || F.dye.hind)?.map(run) }, shield: o.rim ? { ...F.shield, dye: v => v < o.rim[0] ? o.rim[1] : 3 } : F.shield,
    head: { ...F.head, eye: o.gap ? { ...F.head.eye, dome: { ...F.head.eye.dome, gap: F.head.eye.dome.gap.map(([y], i) => [y, o.gap[i] * F.head.eye.r[0]]) } } : F.head.eye, rows: F.head.rows.map(r => [y(r[0]), ...r.slice(1)]) }, jaw: F.jaw && { ...F.jaw, from: [F.jaw.from[0], y(F.jaw.from[1]), F.jaw.from[2]], by: [F.jaw.by[0], F.jaw.by[1] * f, F.jaw.by[2]], to: [F.jaw.to[0], F.jaw.to[1] * f, F.jaw.to[2]] }, tongue: { ...F.tongue, at: [F.tongue.at[0], F.tongue.at[1] * f, F.tongue.at[2]] },
    coat: { ...F.coat, trunk: F.coat.trunk.map(c => ({ ...c, len: c.len * hair, z: c.on === 'abdomen' ? c.z.map(z) : c.z })), head: F.coat.head.map(c => c.eyes ? c : ({ ...c, y: c.y.map(y), len: c.len * (.5 + .5 * hair), soft: 1, mix: o.mix != null && c.mix ? c.mix * o.mix : c.mix })) } };
};
export async function dress({ gl, prog, vao, set, show, geo, fam, file }) {
  let skin = null;
  const F = particular((await sheets(fam))[geo.family], geo.own), Q = F.shell && { ...F.shell, ...geo.own?.shell };
  // hair colours are looked up here, not on the graphics card, so the map is read back as plain numbers
  const im = new Image(); im.src = file('tint.webp'); await im.decode(); const cv = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }), cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0);
  const tint = { w: im.width, d: cx.getImageData(0, 0, im.width, im.height).data };
  // Skin under pale fur is drawn as the shaded depth of the fur, not as bare black shell: seen end on, hairs are only dots and would leave it showing.
  const amber = (z, round_) => { const T = F.tergites; let k = 0; while (k < T.length - 2 && z < T[k + 1]) k++; const t = (T[k] - z) / (T[k] - T[k + 1]); let a = 0; for (const [n, from, to, how] of Q.bands) if (n === k) a = Math.max(a, how * ease(from - .001, from ? from + .05 : 0, t) * ease(to + .05, to, t + .03 * Math.sin(round_ * 9))); return Math.max(a, (Q.under || 0) * ease(.34, .2, round_)) };
  const under = (bone, along_, round_, p) => { if (F.dye) return round_; if (Q && bone === ABDOMEN) return -amber(p[2], round_); const k = 4 * (Math.min(tint.w - 1, Math.floor((1 - round_) * tint.w)) + tint.w * Math.min(bone === ABDOMEN ? 95 : 63, Math.floor((bone === ABDOMEN ? 64 : 32) + clamp(along_) * 32))), g = geo.spot, bald = g && bone === THORAX && p[1] > 0 ? ease(1.25, .8, Math.hypot(p[0] / g.r[0], (p[2] - g.z) / g.r[1])) : 0; return ease(.25, .55, tint.d[k + 1] / 255) * (1 - bald) };
  // painted animals (wasps): the markings are a picture wrapped round the body, made by bake/paint.mjs
  if (F.dye) { const pic = new Image(); pic.src = file('paint.webp'); await pic.decode(); skin = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, skin); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v) }
  const made = build(F, geo, under), solid = m => vao(new Float32Array(m.v), new Uint32Array(m.i), [4, 4, 4]);
  const P = { body: prog(bodyVS, bodyFS), hair: prog(hairVS, hairFS), wing: prog(wingVS, wingFS), vein: prog(veinVS, veinFS) };
  const hairs = fur(F, made.g, tint, geo.spot).map(h => {
    const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, h.v, gl.STATIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1) } gl.bindVertexArray(null); return { ...h, v: null, a, b };
  });
  const pair = F.wing.single ? [0] : [0, 1], wings = pair.map(k => 'FH'[k]).map((k, i) => { const w = wingShape(geo[k], i && F.wing), sheet = vao(new Float32Array(w.v), new Uint32Array(w.ix), [2, 2]), veins = vao(new Float32Array(w.L), new Uint32Array(w.li), [4, 4, 1]); return { ...w, sheet, veins } });
  const body = solid(made.body), side = solid(made.side), W = F.wing, unit = 1 / (geo.near || 1);

  // ---------- how it holds itself ----------
  // Legs are directions, not points, so a joint can turn but nothing ever stretches. The shin's slope is solved so that every standing foot meets the ground.
  // A fingertip is narrower than the bee is long, so on it the legs draw in and clasp: `grip` is where each ankle goes, and which way the foot
  // then lies along the skin. The joints between are found by reaching from both ends in turn, starting from how the leg stands on the flat.
  const clasp = (leg, st) => {
    const [ankle, foot] = leg.grip, L = leg.parts.map(p => p[0]), hip = add(leg.root, unit3(st[0]), L[0]), J = [hip]; for (let j = 1; j < 4; j++) J.push(add(J[j - 1], unit3(st[j]), L[j]));
    for (let n = 0; n < 60; n++) { J[3] = ankle; for (let j = 2; j >= 0; j--) J[j] = add(J[j + 1], unit3(add(J[j], J[j + 1], -1)), L[j + 1]); J[0] = hip; for (let j = 1; j < 4; j++) J[j] = add(J[j - 1], unit3(add(J[j], J[j - 1], -1)), L[j]) }
    return [unit3(st[0]), ...[1, 2, 3].map(j => unit3(add(J[j], J[j - 1], -1))), unit3(foot)];
  };
  // A planted foot stays where it is while the body sinks, rocks or pushes off: the ankle is moved there, and the joints between are found from both ends in turn.
  const follow = (leg, D, S, s) => {
    const L = leg.parts.map(p => p[0]), J = [add(leg.root, D[0], L[0])]; for (let j = 1; j < 4; j++) J.push(add(J[j - 1], D[j], L[j]));
    const q = S.tread([J[3][0] * s, J[3][1], J[3][2]]), hip = J[0]; let to = [q[0] * s, q[1], q[2]], end = 3;
    // On something narrower than its stance a wide-footed fly draws its feet in, and each whole foot hangs down the side: then only thigh and shin do the reaching.
    const t = leg.wrap ? ease(0, 2.5, Math.hypot(...add(to, J[3], -1))) : 0; if (t > 0) { const down = [0, -1, 0]; D[3] = unit3(mix3(D[3], down, .9 * t)); D[4] = unit3(mix3(D[4], down, .85 * t)); to = add(to, D[3], -L[3]); end = 2; if (leg.knee) { J[1] = add(hip, unit3(mix3(D[1], leg.knee, t)), L[1]); J[2] = add(J[1], unit3(mix3(D[2], down, t)), L[2]) } }
    const v = add(to, hip, -1), far = Math.hypot(...v), most = (L[1] + L[2] + (end > 2 ? L[3] : 0)) * .97; if (far > most) to = add(hip, v, most / far);
    for (let n = 0; n < 8; n++) { J[end] = to; for (let j = end - 1; j >= 1; j--) J[j] = add(J[j + 1], unit3(add(J[j], J[j + 1], -1)), L[j + 1]); J[0] = hip; for (let j = 1; j <= end; j++) J[j] = add(J[j - 1], unit3(add(J[j], J[j - 1], -1)), L[j]) }
    for (let j = 1; j <= end; j++) D[j] = unit3(add(J[j], J[j - 1], -1));
  };
  const poses = F.legs.map(leg => { const ends = d => leg.parts.reduce((o, [L], j) => add(o, unit3(d[j]), L), leg.root), st = leg.stand.map(d => [...d]); let a = -4, b = 3; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; st[2][1] = m; ends(st)[1] < F.ground ? a = m : b = m } return { plate: leg.plate.map(unit3), fly: leg.fly.map(unit3), stand: leg.grip ? clasp(leg, st) : st.map(unit3) } });
  const V = { ph: 0, open: 0, breath: 0, t: 0, fold: 0, flex: [0, 0, 0, 0], feather: 0, idle: 0 }, bones = [new Float32Array(16 * BONES), new Float32Array(16 * BONES)], wm = [0, 1, 2, 3].map(() => new Float32Array(16));
  const blend = (a, b, t) => { const x = unit3(mix3(a.slice(0, 3), b.slice(0, 3), t)), z0 = mix3(a.slice(8, 11), b.slice(8, 11), t), z = unit3(add(z0, x, -dot(x, z0))); return frame(x, cross(z, x), z, mix3(a.slice(12, 15), b.slice(12, 15), t)) };
  const wingFrame = (span, lead, o) => { const x = unit3(span), z = unit3(add(lead, x, -dot(x, lead))); return frame(x, cross(z, x), z, o) };
  // The hooks tie the hindwing to the forewing's hind edge, so in the air the pair is one sheet: the hindwing is placed in the forewing's frame.
  const hooked = W.hooked && (() => { const [x, z, a] = W.hooked, c = Math.cos(a), s = Math.sin(a); return frame([c, 0, s], [0, 1, 0], [-s, 0, c], [x, -.03, z]) })();

  const RAISED = [[.7, -.2, .1], [.75, .62, .1], [.42, .90, .05], [.62, .75, .1], [.8, .55, .1]];      // a middle leg held up at something that comes too close
  const WASH = [[.4, -.6, .6], [.55, -.3, .8], [-.25, .35, .9], [-.3, .6, .6], [-.2, .3, .8]];
  function move(S, dt) {
    const life = ease(0, 1, S.life), sit = ease(0, 1, S.perch), t = V.t = S.t, calm = ease(1.06, 1.45, S.Z);
    V.breath = lerp(.018, .045, sit) * Math.max(0, Math.sin(t * 3.4)) ** 2 * life * lerp(.35, 1, sit) * (1 - calm);                    // bees pump air by telescoping the abdomen
    V.fold += (ease(.45, .95, S.perch) - V.fold) * (1 - Math.exp(-10 * dt)); const wash = sit * (1 - calm) * (1 - S.sip) * ease(.62, .8, Math.sin(S.held * 1.05 - 1.2));      // every few seconds the forelegs draw the antennae down and through their combs
    const up = [0, Math.cos(W.plane), Math.sin(W.plane)], fwd = [0, -Math.sin(W.plane), Math.cos(W.plane)];
    for (const i of [0, 1]) {
      // One beat: the wing sweeps fore and aft in a tilted plane, and flips over at each end so that its front edge always leads (Dudley & Ellington 1990).
      const p = S.ph + i * .04, sw = W.middle + W.sweep / 2 * Math.cos(p), lift = W.lift + .07 * Math.cos(2 * p + .4), flip = Math.tanh(2.4 * Math.sin(p + W.early)) / Math.tanh(2.4), at = Math.PI / 2 + W.pitch * flip;
      const flat = add(add([Math.cos(sw), 0, 0], fwd, Math.sin(sw)), up, lift), go = add([-Math.sin(sw), 0, 0], fwd, Math.cos(sw)), beat = wingFrame(flat, add(go.map(x => x * Math.cos(at)), up, Math.sin(at)), W.hinge);
      const held = wingFrame(mix3(W.plate[0], W.held[0], life), mix3(W.plate[1], W.held[1], life), W.hinge), breathe = .03 * Math.sin(t * 1.3 + i) * sit * (1 - calm);
      const fold = wingFrame(add(W.folded[0], [breathe + (i ? .012 : 0), 0, 0]), W.folded[1], add(W.hinge, [0, i ? .05 : -.02, 0])), k = ease(0, 1, S.beat); let fore = blend(held, beat, k); fore = blend(fore, fold, V.fold);
      wm[2 * i].set(fore); V.flex[2 * i] = -.055 * Math.sin(p) * k; V.flex[2 * i + 1] = .42 * Math.sin(p + 1.25) * k; if (!hooked) continue;   // the tip lags behind the root, and twists
      const hindFold = wingFrame(add(W.foldedHind[0], [breathe * .6, 0, 0]), W.foldedHind[1], add(W.hinge, W.hindRoot)), hind = blend(times(fore, hooked), hindFold, V.fold);
      wm[2 * i + 1].set(hind);
    }
    const nod = F.head.nod, headM = tilt(lerp(nod.plate, lerp(nod.fly, nod.stand, sit), life) + S.ant[1] * .12 + .02 * Math.sin(t * .9) * life * (1 - calm) - .12 * S.sip, F.head.at);
    [1, -1].forEach((s, i) => {
      const B = bones[i], at = (k, m) => B.set(m, 16 * k), A = F.antenna; at(THORAX, frame([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0])); at(ABDOMEN, frame([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0])); at(HEADB, headM);
      const feel = (.10 * Math.sin(t * 2.1 + i * 1.7) + .06 * Math.sin(t * 4.7 + i * 3)) * life * (1 - calm) * (1 + 1.4 * sit), sc = along(put(headM, A.at), turn(headM, add(A.scapeDir, [S.antOpen * .05 + feel * .5, feel - .7 * wash, -S.ant[1] * .4])), [0, 0, 1]), elbow = put(sc, [0, 0, A.scape - .02]); at(SCAPE, sc);
      at(LASH, along(elbow, add(mix3(A.plate, A.whip, life), [feel - s * S.ant[0] * .5, S.ant[1] * .6 + feel - (.75 + .2 * Math.sin(t * 8 + i)) * wash, 0]), [0, 1, .2]));
      at(JAW, times(headM, (a => frame([Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [0, 0, 0]))(.05 * S.sip)));
      const G = F.tongue, td = mix3(G.rest, G.sip, S.sip), tm = along(put(headM, G.at), turn(headM, td), turn(headM, G.beak ? [0, 1, 0] : [0, 0, 1])), slide = lerp(G.pad ? 0 : .1, G.out * (.8 + .2 * Math.sin(t * 9)), S.sip); at(TONGUE, tm); at(GLOSSA, times(tm, frame([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, slide])));
      F.legs.forEach((leg, k) => { let o = leg.root; const q = poses[k], D = []; leg.parts.forEach(([L], j) => {
        let d = mix3(q.plate[j], q.fly[j], life); d = mix3(d, q.stand[j], S.stand); if (k === 0 && wash > 0) d = mix3(d, add(WASH[j], [0, 1, .5], j ? .22 * Math.sin(t * 8 + i) : 0), wash); const w = (1 - S.stand) * life * (1 - calm) * .05 * j; d = unit3(add(d, [Math.sin(t * 1.3 + k * 2 + i) * w, Math.sin(t * 1.7 + k + i * 2) * w, Math.sin(t * 1.1 + k * 3) * w - S.ant[1] * .15 * (1 - S.stand)]));
        D.push(d) });
        if (S.tread) follow(leg, D, S, s); if (S.salute && k === 1 && !i) D.forEach((d, j) => { D[j] = unit3(mix3(d, RAISED[j], S.salute)) }); leg.parts.forEach(([L], j) => { const m = along(o, D[j], leg.face[j] || leg.face[0]); at(LEG + 5 * k + j, m); o = put(m, [0, 0, L]) }) });
    });
    V.belly = [lerp(0, lerp(-.10, -.05, sit), life) + S.wag * .35, clamp(S.ant[0] * .3, -.2, .2), V.breath, F.abdomen[0][0] + .3];
  }

  function paint({ all, use, S, px, zoom, size: [w, h], dark, spot, over }) {
    const sides = [[1, 0], [-1, 1]], common = { uBelly: V.belly, uPat: 0, uSmoke: W.smoke, uFine: F.fine || 0, uGlaze: Q?.glaze || 0, uShell: Q?.hue || [0, 0, 0], uFelt: F.felt || [.72, .62, .37], uTone: W.tone || [1, 1, 1], uBlue: W.blue || 0, uFilm: W.film || 0, uDusk: W.dusk || [0, 0, 0, 0], uDyeT: F.dye?.back || F.dye?.c || [0, 0, 0], uLens: F.lens || .025, uGold: F.gold || 0, uDyeF: F.dye?.face || F.dye?.a || [0, 0, 0], uDyeN: F.dye?.nape || F.dye?.a || [0, 0, 0], uDyeS: F.dye?.stripe || F.dye?.a || [0, 0, 0], uVein: W.vein || [0, 0, 0], uSkin: 2, uGrow: F.grow || 1, uDyeE: F.dye?.eye || [0, 0, 0], uSpan: F.dye ? [F.thorax[0][0], F.thorax[F.thorax.length - 1][0], F.abdomen[0][0], F.abdomen[F.abdomen.length - 1][0]] : [0, 0, 0, 0], uDyeA: F.dye?.a || [0, 0, 0], uDyeB: F.dye?.b || [0, 0, 0], uDyeC: F.dye?.c || [0, 0, 0] };
    const limbs = p => sides.forEach(([m, i]) => { set(p, { uSide: m, uBone: bones[i] }); show(side) });
    // Hair: as many strands as the picture can hold. Far off fewer are drawn, close up all of them, but only the parts of the coat in view.
    const share = clamp(.40 + zoom / px / 60), pieces = zoom / px < 40 ? 4 : 8, seen = (g, m) => { const c = spot([g.center[0] * m, g.center[1], g.center[2]]), r = g.radius * zoom / px; return c[0] > -r && c[1] > -r && c[0] < w / px + r && c[1] < h / px + r };
    const coat = (p, k, parts) => { set(p, { uParts: parts }); for (const g of hairs) for (const [m, i] of g.limb ? sides : sides.slice(0, 1)) if (seen(g, m)) { set(p, { uSide: m, uBone: bones[i] }); gl.bindVertexArray(g.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * parts + 2, Math.ceil(g.n * k)) } };
    const wing = (p, i, k, what) => { set(p, { uSide: i ? -1 : 1, uWingM: wm[2 * i + k], uFlex: [V.flex[2 * i], V.flex[2 * i + 1], .10, geo[k ? 'H' : 'F'].outline.reduce((a, x, j) => j % 2 ? a : Math.max(a, x), 0)], uK: k, uPleat: W.pleat ? [k ? 0 : V.fold, ...W.pleat] : [0, 0, 0] }); show(wings[k][what]) };
    if (dark > .01) {
      gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.blendEquation(gl.MIN); gl.blendFunc(gl.ONE, gl.ONE); const sh = { ...common, uShadow: 1, uDark: dark };
      use(P.wing, sh); for (const i of [0, 1]) for (const k of pair) wing(P.wing, i, k, 'sheet'); use(P.vein, sh); for (const i of [0, 1]) for (const k of pair) wing(P.vein, i, k, 'veins');
      use(P.body, { ...sh, uSide: 1, uBone: bones[0] }); show(body); limbs(P.body); use(P.hair, sh); coat(P.hair, .25, 2); gl.blendEquation(gl.FUNC_ADD);
    }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    use(P.body, { ...common, uSide: 1, uBone: bones[0] }); show(body); limbs(P.body);
    // Strands hide each other properly because they write depth; the screen's own multisampling softens their edges.
    if (over) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA) }      // over a page, a strand's share of a pixel must count towards the picture's own see-through
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); use(P.hair, common); coat(P.hair, share, pieces); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const M = all.uM, order = [[0, 0], [0, 1], [1, 0], [1, 1]].filter(q => pair[q[1]] != null).map(([i, k]) => { const c = put(wm[2 * i + k], wings[k].mid); return [M[2] * c[0] * (i ? -1 : 1) + M[6] * c[1] + M[10] * c[2] + (k ? 0 : .02), i, k] }).sort((a, b) => a[0] - b[0]);   // clear things are laid down back to front
    for (const [, i, k] of order) { use(P.wing, common); wing(P.wing, i, k, 'sheet'); use(P.vein, common); wing(P.vein, i, k, 'veins') }
    gl.depthMask(true); gl.bindVertexArray(null);
  }
  const key = () => [...wm[0], ...wm[2]].map(x => x * 9).concat(V.breath * 6, V.t * 0, ...bones[0].slice(16 * LASH + 8, 16 * LASH + 11), ...bones[1].slice(16 * LASH + 8, 16 * LASH + 11));
  const pose = F.pose, whereIs = (side, bone, p) => { const q = put([...bones[side].slice(16 * bone, 16 * bone + 16)], p); return [side ? -q[0] : q[0], q[1], q[2]] };   // a point on a bone, in body mm: for aiming the camera in tests
  return { ...(skin && { skin }), whereIs, unit, pose, foot: [0, F.ground, pose.footZ], move, paint, key, extra: [body, side, ...wings.flatMap(w => [w.sheet, w.veins]), ...hairs.map(h => ({ a: h.a, b: h.b, e: null }))], free: () => { for (const p of Object.values(P)) gl.deleteProgram(p.p) }, hairs: hairs.reduce((s, h) => s + h.n * (h.limb ? 2 : 1), 0) };
}
