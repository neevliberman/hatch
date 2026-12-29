// A butterfly as geometry. Wings come from a species' geo.json (traced from one real specimen, see README in this folder);
// the body, hairs, legs and antennae are built here from measurements off the same photographs. Units: mm.
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) };
const lerp = (a, b, t) => a + (b - a) * t;
const grid = (b64, unit) => Float32Array.from(new Int16Array(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer), x => x * unit);   // 2 bytes a number

// A pen stroke becomes a ribbon: two vertices per point, pushed apart on screen by the vertex shader.
export class Strokes {
  constructor() { this.v = []; this.i = [] }
  // pts: [[x,y,z],...]; width(t) in mm; part: 0 body, 1 forewing, 2 hindwing, 3 fixed
  add(pts, width, part, seed = Math.random(), shade = 0) {
    const n = pts.length, base = this.v.length / 12;
    for (let k = 0; k < n; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)], p = pts[k];
      let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t) || 1; t = t.map(x => x / l);
      const u = k / (n - 1), w = typeof width === 'function' ? width(u) : width;
      for (const s of [-1, 1]) this.v.push(...p, ...t, s, w, u, seed, part, shade);
      if (k) { const q = base + 2 * k; this.i.push(q - 2, q - 1, q, q - 1, q + 1, q) }
    }
    return this;
  }
}

export function wingMesh(g) {
  const { gw, gh, step, box } = g, phi = grid(g.phi, g.fine), psi = grid(g.psi, g.fine), v = [], i = [];
  const W = box[0] - box[2], H = box[1] - box[3];
  for (let r = 0; r < gh; r++) for (let c = 0; c < gw; c++) {
    const k = r * gw + c; v.push(box[0] - c * step, box[1] - r * step, phi[k], psi[k], c * step / W, r * step / H);
  }
  for (let r = 0; r < gh - 1; r++) for (let c = 0; c < gw - 1; c++) { const k = r * gw + c; i.push(k, k + 1, k + gw, k + 1, k + gw + 1, k + gw) }
  return { v: new Float32Array(v), i: new Uint16Array(i) };
}

const pairs = a => { const o = []; for (let k = 0; k < a.length; k += 2) o.push([a[k], 0, a[k + 1]]); return o };

// swell: [[x0, z0, x1, z1, width]] in body units: forewing veins that are blown up like a spindle at the base, as in satyrs. Drawn as the two sides of the bulge and a line of shade.
export function wingStrokes(geo, swell = []) {
  const S = new Strokes(); let sd = 1;
  for (const [x0, z0, x1, z1, w] of swell) {
    const k = geo.body || 1, l = Math.hypot(x1 - x0, z1 - z0), n = [(z1 - z0) / l, -(x1 - x0) / l];
    for (const [side, pen] of [[-.5, .16], [.5, .30], [.24, .10]]) S.add(Array.from({ length: 25 }, (_, i) => { const t = i / 24, b = w * side * Math.sin(Math.PI * t ** .7); return [(lerp(x0, x1, t) + n[0] * b) * k, 0, (lerp(z0, z1, t) + n[1] * b) * k] }), t => pen * Math.min(1, Math.min(t, 1 - t) * 6 + .2), 1, sd++);
  }
  for (const [key, part] of [['F', 1], ['H', 2]]) {
    const g = geo[key], ol = pairs(g.outline), n = ol.length;
    // The outline is drawn as a person would: a few long pulls that overlap and slightly miss each other.
    const cuts = part === 1 ? [0, .30, .47, .64, .80, 1] : [0, .22, .42, .60, .78, 1];
    for (let pass = 0; pass < 2; pass++) for (let c = 0; c < cuts.length - 1; c++) {
      const a = Math.max(0, Math.floor((cuts[c] - .012 * (pass + 1)) * n)), b = Math.min(n - 1, Math.ceil((cuts[c + 1] + .016) * n));
      const off = pass ? .17 : 0, pts = [];
      for (let k = a; k <= b; k += 1) { const p = ol[k], w = Math.sin(k * .11 + c * 2 + pass) * off; pts.push([p[0] + w, 0, p[2] + w * .7]) }
      const heavy = pass ? .10 : (part === 1 && (c === 0 || c === 4) ? .34 : .22);
      S.add(pts, t => heavy * (.35 + .65 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** .5), part, sd++);
    }
    for (const [name, v] of Object.entries(g.veins)) {
      const p = pairs(v); if (name[1] === 'w') { S.add(p, .07, part, sd++); continue }      // the rim of a clear window
      if (name[0] === 'v') { S.add(p, t => .17 * Math.min(1, Math.min(t, 1 - t) * 6 + .25), part, sd++); continue }   // veins found by script come in pieces: keep them light
      const thin = name === 'h' || name[0] === 'd';
      S.add(p, t => (thin ? .16 : lerp(.34, .13, t)) * Math.min(1, (1 - t) * 8 + .3), part, sd++);
      S.add(p.map(q => [q[0] + .22, 0, q[2] + .16]), t => .07 * (1 - t * .6), part, sd++);
    }
  }
  return S;
}

// White scale dots on head and thorax, read off the specimen. x is mirrored. [x, y, z, radius]
export const SPOTS = [[.78, 1.15, 5.35, .27], [1.0, .55, 4.95, .2], [1.15, 1.45, 3.95, .30], [0, 1.25, 6.35, .16], [0, 3.1, 2.5, .13], [0, 3.15, 1.9, .13], [0, 3.2, 1.3, .13], [0, 3.2, .7, .13], [0, 3.25, .1, .12], [0, 3.2, -.5, .12],
[1.9, -.9, 3.1, .34], [2.45, -1.1, 1.7, .32], [2.55, -.9, .1, .42], [2.35, -1.0, -1.5, .40], [1.6, -2.0, 2.3, .28], [1.7, -2.2, .6, .30], [1.5, -2.0, -1.2, .30], [.7, -1.0, 5.6, .22], [1.0, -1.5, 3.9, .26], [2.2, .6, 2.6, .24], [1.35, -1.0, -3.1, .34], [0, -9, 0, .1], [0, -9, 0, .1], [0, -9, 0, .1]];

const mix3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
// Everything that a whole family shares comes from families.json: body outline, eyes, hair, palps, antennae, legs.
const table = (T, t) => { let k = 0; while (k < T.length - 2 && T[k + 1][0] < t) k++; const [a, b] = [T[k], T[k + 1]]; return lerp(a[1], b[1], Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))) };
// A stroke's shade is 0 ink, 1 the pale hair colour, 2 and up a limb; below 0 it is a colour of its own, packed five bits a channel.
const own = c => { const q = c.map(x => Math.max(0, Math.min(31, Math.round(x * 31)))); return -1 - q[0] * 1024 - q[1] * 32 - q[2] };
// F.dome: { drop, near, push }: a furry moth's head sits low and small under the blunt front of its thorax. drop: how far down; near: how close the eyes stand; push: how far forward the thorax keeps its width
export const dome = F => {
  if (!F.dome) return F;
  const { drop = 0, near = 1 } = F.dome, low = (p, x = 1) => p && [p[0] * x, p[1] - drop, ...p.slice(2)], P = F.palp;
  return { ...F, eye: { ...F.eye, at: low(F.eye.at, near) }, face: [F.face[0] - drop, F.face[1]], antenna: { ...F.antenna, low: drop }, palp: { ...P, foot: low(P.foot, near), tip: low(P.tip, near) } };
};
export function creature(F, tones) {
  const palpAt = (s, t) => { const { foot, tip, bulge, reach = 0 } = F.palp; return [s * lerp(foot[0], tip[0], t), lerp(foot[1], tip[1], t), foot[2] + bulge * Math.sin(t * 2.2) + reach * t] };
  const DOME = F.dome, step = z => { const t = Math.min(1, Math.max(0, (z - 5) / .75)); return t * t * (3 - 2 * t) };
  const ring = z => { if (!DOME || z < 2.4) return ring_(z); const h = step(z), q = ring_(z), p = ring_(z - (DOME.push ?? 1) * Math.min(1, (z - 2.4) / 1.4)); return [0, 1, 2].map(i => lerp(p[i], q[i] * (i < 2 ? DOME.near ?? 1 : 1), h) - (i === 2 ? DOME.drop * h : 0)) };
  function ring_(z) {
    let k = 0; while (k < F.rings.length - 2 && F.rings[k + 1][0] > z) k++;
    const P = [F.rings[Math.max(0, k - 1)], F.rings[k], F.rings[k + 1], F.rings[Math.min(F.rings.length - 1, k + 2)]], t = Math.min(1, Math.max(0, (P[1][0] - z) / (P[1][0] - P[2][0])));
    return [1, 2, 3].map(j => { const [a, b, c, d] = P.map(p => p[j]); return Math.max(.01 * (j < 3), .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)) * (j < 3 ? 1 : 1) + (j === 3 ? 0 : 0) });
  }
  function surf(z, a) { // a: angle from the top, clockwise to the right side
    const [rx, ry, y] = ring(z), seg = z < -F.seg[0] - .4 ? 1 - .05 * Math.pow(Math.abs(((((z + F.seg[0]) / F.seg[1]) % 1) + 1) % 1 - .5) * 2, 6) : 1;
    return [Math.sin(a) * rx * seg, y + Math.cos(a) * ry * seg, z];
  }
  function bodyMesh() {
    const v = [], ix = []; const push = (p, n, c) => v.push(...p, ...n, ...c);
    const NZ = 320, NA = 96, ER = 48, EA = 72;
    for (let r = 0; r <= NZ; r++) for (let k = 0; k <= NA; k++) {
      const z = lerp(7.35, -23.5, r / NZ), a = k / NA * 2 * Math.PI, p = surf(z, a), q = surf(z, a + .03), s = surf(z - .05, a);
      const A = q.map((x, i) => x - p[i]), B = s.map((x, i) => x - p[i]); let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]];
      let l = Math.hypot(...n) || 1; n = n.map(x => x / l); if (n[0] * p[0] + n[1] * (p[1]) < 0 && Math.abs(z) < 23) n = n.map(x => -x);
      const [rx, ry] = ring(z); push(p, n, [a, z, (rx + ry) / 2]);
    }
    for (let r = 0; r < NZ; r++) for (let k = 0; k < NA; k++) { const q = r * (NA + 1) + k; ix.push(q, q + 1, q + NA + 1, q + 1, q + NA + 2, q + NA + 1) }
    for (const s of [-1, 1]) { // the two compound eyes
      const b = v.length / 9, c = [s * F.eye.at[0], F.eye.at[1], F.eye.at[2]], R = F.eye.r;
      for (let r = 0; r <= ER; r++) for (let k = 0; k <= EA; k++) {
        const t = r / ER * Math.PI, a = k / EA * 2 * Math.PI, n = [Math.cos(t) * s, Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a)];
        push(n.map((x, i) => c[i] + x * R[i]), n, [a, t * 1.1, -1]);
      }
      for (let r = 0; r < ER; r++) for (let k = 0; k < EA; k++) { const q = b + r * (EA + 1) + k; ix.push(q, q + 1, q + EA + 1, q + 1, q + EA + 2, q + EA + 1) }
    }
    if (F.palp.snout) for (const s of [-1, 1]) { // the two broad palps of a hawkmoth, pressed together
      const b = v.length / 9, { at, r: R, edge, slope = 0 } = F.palp.snout, N = 24, M = 48;
      for (let r = 0; r <= N; r++) for (let k = 0; k <= M; k++) {
        const t = r / N * Math.PI, a = k / M * 2 * Math.PI, u = [Math.sin(t) * Math.sin(a), Math.sin(t) * Math.cos(a), Math.cos(t)], n = u.map((x, i) => x / R[i]), l = Math.hypot(...n), p = u.map((x, i) => (i ? at[i] : s * at[0]) + x * R[i]);
        push(p, n.map(x => x / l), [Math.PI * s * Math.min(1, Math.max(0, .5 - (u[1] - edge + slope * u[2]) * 5)), p[2], .1 + Math.sin(t) * R[1]]);
      }
      for (let r = 0; r < N; r++) for (let k = 0; k < M; k++) { const q = b + r * (M + 1) + k; ix.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1) }
    }
    return { v: new Float32Array(v), i: new Uint16Array(ix) };
  }
  // Long pale hair along the inner edge of a hindwing. It rides on the wing (part 2), so it is drawn once per side.
  function fringe(geo) {
    const S = new Strokes(), { hairs: n, z: [z0, z1], length } = F.fringe, k = geo.body || 1, ol = pairs(geo.H.outline);
    for (let j = 0; j < n; j++) {
      const r = q => hash(j * 1.93 + q * 6.1), z = lerp(z0, z1, (j + r(1)) / n) * k; let p = null;
      for (const q of ol) if (Math.abs(q[2] - z) < .5 && (!p || q[0] < p[0])) p = q;
      if (!p) continue;
      const L = length * k * (.5 + .7 * r(2)) * (tones?.fur ? Math.min(1, .08 + 3.2 * j / n) * (.5 + .8 * r(7)) : Math.min(1, .3 + 6 * j / n)), dx = tones?.fur ? -.2 - .9 * r(3) : -.55 - .35 * r(3), up = (r(4) - .5) * .9, pts = [];
      for (let i = 0; i <= 3; i++) { const t = i / 3; pts.push([p[0] + .5 + L * dx * t, up * t * L * .5, z - L * (.55 * t + .35 * t * t)]) }
      S.add(pts, t => .05 * (1 - t) + .012, 2, r(5), tones?.fur || r(6) < .95 ? 1 : 0);
    }
    return S;
  }
  // A coloured fringe around the wings, for species whose edge is not black (tones.margin: { rgb, length in mm, every: spacing in mm }). The forewing's rear edge, which lies over the hindwing, has none; with outer, neither has a front edge or the hindwing's inner one.
  function margin(geo, { length, every = .09, outer, from = 0, to = 1 }) {
    const S = new Strokes(); let j = 0;
    for (const [key, part] of [['F', 1], ['H', 2]]) {
      const ol = pairs(geo[key].outline), n = ol.length, [hx, hz] = geo[key].hinge, top = f => ol.reduce((b, p, i) => f(p) > f(ol[b]) ? i : b, 0);
      const apex = top(p => p[0] + p[2]), back = top(p => p[0] - p[2]), rim = [top(p => p[0] + .55 * p[2]), top(p => -p[2] - .25 * p[0])], turn = Math.sign(ol.reduce((s, p, i) => { const q = ol[(i + 1) % n]; return s + p[0] * q[2] - q[0] * p[2] }, 0));
      for (let i = 0; i < n; i++) {
        const p = ol[i], q = ol[(i + 1) % n], d = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(...d) || 1, out = [d[1] / l * turn, -d[0] / l * turn];
        if (Math.hypot(p[0] - hx, p[2] - hz) < 5 * (geo.body || 1) || part === 1 && (back > apex ? i > back : i < back) || outer && (part === 1 ? back > apex ? i < apex : i > apex : (i - rim[0]) * (i - rim[1]) > 0)) continue;
        for (let k = 0; k < Math.max(1, Math.round(l / every)); k++) {
          const r = m => hash(j * 1.71 + m * 7.3), t = r(1), lean = (r(2) - .5) * .9, L = length * (.55 + .7 * r(3)), a = [p[0] + d[0] * t, p[2] + d[1] * t], v = [out[0] + d[0] / l * lean, out[1] + d[1] / l * lean]; j++;
          S.add([0, .5, 1].map(u => [a[0] + v[0] * L * (u - .25), (r(4) - .5) * .12 * u, a[1] + v[1] * L * (u - .25)]), u => .07 * (1 - u) + .015, part, r(5), 1);
        }
      }
    }
    return S;
  }
  // paleAt(z, a): how likely a hair rooted there is pale; only for species whose body colours were read off photos
  // dyeAt(z, a): with tones.fur, the photo's colour at a hair's root, which it then keeps along its length
  // crown: Strokes that take the hairs on top of the head, when those have a colour of their own (tones.crown)
  let coatAt = () => 0;      // the shade of the body's own hair at a place, kept for the hair over the legs' roots
  function hairs(paleAt, crown, dyeAt) {
    if (dyeAt) coatAt = (z, a) => own(dyeAt(z, a)); else coatAt = (z, a) => paleAt && paleAt(z, a) > .5 ? 1 : 0;
    const S = new Strokes(), round = a => .86 + .19 * Math.max(0, Math.cos(a * .85)) ** .8; let id = 100;      // round: fur is darker down the sides, or a coated body looks flat
    // F.coat: { long, out, many, thin } combs a coat down as on the living animal: shorter hairs, more of them, finer, lying back along the body instead of standing out
    const { long = 1, out = 1, many = 1, thin = 1 } = F.coat || 0, stray = F.coat ? .5 : 1;
    const tuft = (n, z0, z1, a0, a1, len, back, wide, pale = 0) => {
      len *= long; wide *= thin; n *= many;
      for (let k = 0; k < n; k++) {
        const r = q => hash(id * 1.37 + q * 11.3); id++;
        const z = lerp(z0, z1, r(1)), a = lerp(a0, a1, r(2)) * (r(3) < .5 ? -1 : 1), p = surf(z, a), [, , cy] = ring(z);
        let n0 = [p[0], (p[1] - cy), 0]; const l = Math.hypot(...n0) || 1; n0 = n0.map(x => x / l);
        const L = len * (.55 + .8 * r(4)), N = F.coat ? 3 : 5, dir = [n0[0] * .75 * out + (r(5) - .5) * .5 * stray, n0[1] * .75 * out + (r(6) - .5) * .4 * stray, -back + (r(7) - .5) * .5 * stray], droop = .35 * r(8), pts = [];
        for (let j = 0; j <= N; j++) { const t = j / N; pts.push([p[0] + dir[0] * L * t, p[1] + dir[1] * L * t * (1 - droop * t), p[2] + (dir[2] * t - back * .35 * t * t) * L]) }
        if (F.hug && pts.some(q => Math.hypot(...q.map((x, i) => ((i ? x : Math.abs(x)) - F.eye.at[i]) / (F.eye.r[i] * 1.15))) < 1)) continue;      // no hair across a moth's eyes
        (crown && z > 3.3 && Math.cos(a) > -.1 ? crown : S).add(pts, t => wide * (1 - t) ** .7 + .012, 0, r(9), dyeAt ? own(dyeAt(z, a).map(x => x * round(a) * (F.join ? 1 - .5 * Math.exp(-(((z - 4.4) / .4) ** 2)) : 1))) : r(10) < (paleAt ? paleAt(z, a) : pale) ? 1 : 0);
      }
    };
    for (const t of F.tufts) tuft(...t);
    for (const s of [-1, 1]) for (let k = 0; k < (F.fine?.eyeHairs ?? F.eye.hairs ?? 0); k++) {      // some eyes are furred: short hairs standing between the lenses
      const r = q => hash(id * 1.71 + q * 5.3); id++; const u = .05 + .9 * r(1), a = r(2) * 6.283, w = Math.sqrt(1 - u * u), n = [s * u, w * Math.cos(a), w * Math.sin(a)], L = .42 * (.6 + .7 * r(3));
      S.add([0, .5, 1].map(t => n.map((x, i) => (i ? 0 : s) * F.eye.at[0] + (i ? F.eye.at[i] : 0) + x * (F.eye.r[i] + L * t) - (i === 2 ? .12 * t * t : 0))), t => .034 * (1 - t) + .008, 0, r(4), 1);
    }
    // palp.snout: see README
    if (F.palp.snout) for (const s of [-1, 1]) for (let k = 0; k < F.palp.snout.scales; k++) {
      const { at, r: R, length, width, rgb, under, edge, slope = 0, brow } = F.palp.snout, r = q => hash(id * 1.57 + q * 9.1); id++;
      const c = 1 - 1.5 * r(1), a = r(2) * 6.283, w = Math.sqrt(1 - c * c), u = [w * Math.sin(a), w * Math.cos(a), c], p = u.map((x, i) => (i ? at[i] : s * at[0]) + x * R[i]), g = u.map((x, i) => x / R[i]), l = Math.hypot(...g), n = g.map(x => x / l);
      if (p[0] * s < -.03 || Math.hypot(...p.map((x, i) => ((i ? x : x * s) - F.eye.at[i]) / F.eye.r[i])) < 1.03) continue;
      const L = length * (.6 + .7 * r(3)), f = Math.max(0, n[2]) ** 2, h = .85 * n[2] - f * n[1], d = n.map((x, i) => [0, -f, .85][i] - x * h + x * .22 + (r(4 + i) - .5) * .3), low = u[1] < edge - slope * u[2] + (r(8) - .5) * .05, line = brow && !low && p[2] < brow[2] + (r(9) - .5) * .3 && u[0] * s > brow[1] + (p[2] - at[2]) * brow[3] && u[1] > brow[4], shade = (.9 + .2 * r(7)) * (line ? 1 : p[0] * s < (low ? .05 : .13) ? .8 : 1);
      S.add([0, .35, .7, 1].map(t => p.map((x, i) => x + n[i] * .015 + d[i] * L * t - n[i] * L * .12 * t * t)), t => width * (1 - t * t * .8), 0, r(10), own((low ? under : line ? brow[0] : rgb).map(x => x / 255 * shade)));
    }
for (const s of [-1, 1]) for (let k = 0; k < (F.palp.snout ? 0 : F.palp.hairs); k++) { // the furry palps, held up in front of the face
      const r = q => hash(id * 2.11 + q * 7.9); id++; const c = palpAt(s, r(1)), a = r(2) * 6.28, pts = [];
      const d = [Math.cos(a) * .5 + s * .25, .75, Math.sin(a) * .4 + .45], L = (.45 + .6 * r(3)) * F.palp.hair;
      for (let j = 0; j <= 3; j++) pts.push(c.map((x, i) => x + d[i] * L * j / 3)); S.add(pts, t => (.085 * (1 - t) + .02) * Math.min(1.3, .4 + .6 * F.palp.hair), 0, r(4), F.palp.pale ? 1 : 0);
    }
    return S;
  }

// ---------- the parts that move on their own: rebuilt every frame ----------
  const bez = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n, u = 1 - t; return a.map((_, i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]) });
  const LEGS = [ // hip, then knee / ankle / toe: tucked in flight, and standing. A monarch walks on four legs; the front pair is tiny and held up.
    { hip: [1.2, -2.3, .9], fly: [[2.4, -4.2, -1.6], [2.2, -3.5, -6.6], [1.9, -3.3, -9.4]], stand: [[4.6, -1.9, 4.2], [4.7, -6.3, 5.8], [4.1, -8.3, 6.3]] },
    { hip: [1.1, -2.2, -1.6], fly: [[2.0, -4.0, -5.2], [1.6, -2.9, -10.4], [1.4, -2.8, -13.4]], stand: [[4.4, -1.6, -5.0], [4.9, -6.2, -6.6], [4.3, -8.3, -7.6]] }];
// Limbs are ribbons that the pen shader rounds into tubes. It needs the kind and the length: 2 and 8 antenna, 3 proboscis, 4 leg, 5 foot, 6 dark palp, 7 pale palp, 9 rim of the eye, 10 feathered branch.
  const tube = (kind, pts) => { let l = 0; for (let k = 1; k < pts.length; k++) l += Math.hypot(...pts[k].map((x, i) => x - pts[k - 1][i])); return kind + Math.min(.99, l / 100) };
  const FRONT = { hip: [1.0, -2.0, 2.9], fly: [[1.9, -3.7, 4.3], [1.7, -3.4, .6], [1.6, -3.3, -1.8]], stand: [[3.3, -2.0, 6.4], [3.5, -6.4, 8.8], [3.0, -8.3, 9.9]] };   // full-sized in most families
  // A moth's feathered antenna (antenna.plume: see README)
  function plume(S, limb, shaft, s, Z) {
    const { segments: N, pairs = 2, length, lean = .7, curve = .5, cup = .2, tilt = 0, width = .06, nap = 14 } = F.antenna.plume, K = shaft.length - 1, near = Z > 5, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (let j = 0; j < N * pairs; j++) {
      const t = (j + .6) / (N * pairs), L0 = table(length, t); if (L0 < .05) continue;
      const k = Math.min(K - 1, Math.floor(t * K)), c = mix3(shaft[k], shaft[k + 1], t * K - k), T = (d => d.map(x => x / Math.hypot(...d)))(shaft[k + 1].map((x, i) => x - shaft[k][i]));
      let U = [s * Math.sin(tilt), Math.cos(tilt), 0]; const h = dot(U, T); U = U.map((x, i) => x - h * T[i]); const l = Math.hypot(...U) || 1; U = U.map(x => x / l);
      const B = [U[1] * T[2] - U[2] * T[1], U[2] * T[0] - U[0] * T[2], U[0] * T[1] - U[1] * T[0]];
      for (const e of [-1, 1]) {
        const r = q => hash(j * 2.17 + e * 13 + q * 7.1), L = L0 * (.95 + .1 * r(1)), up = cup * (pairs > 1 && j % 2 ? 1.5 : .5) + (r(2) - .5) * .07, n = near ? 9 : 4, P = [[...c]]; let p = c;
        for (let i = 1; i <= n; i++) { const a = lean * (.55 + 1.1 * t) + curve * (i / n) ** 1.6 + (r(3) - .5) * .06, d = Math.cos(a), f = Math.sin(a); p = p.map((x, m) => x + L / n * (B[m] * e * d + T[m] * f + U[m] * up * (1 - .6 * i / n))); P.push(p) }
        limb(10, P, u => width * (near ? 1 : 2) * (1 - .55 * u), r(4));
        if (Z > 9 && nap) for (let i = 0; i < nap * 2; i++) { const u = (i + r(i + 5)) / (nap * 2) * n * .97, m = Math.floor(u), q = mix3(P[m], P[m + 1], u - m), w = i % 2 ? 1 : -1, H = width * 2.6 * (.7 + .6 * r(i + 9)); S.add([q, q.map((x, y) => x + H * (T[y] * .75 * w + U[y] * .35 + B[y] * e * .45))], v => .011 * (1 - v) + .003, 3, r(6), -1 - 1024 * 9 - 32 * 7 - 6) }      // the fine hairs that catch scent
      }
    }
  }
  const SPLAY = { 0: [[6.4, 4.9], [9.4, 5.9], [12, 5.6]], 2: [[3.4, 8.2], [5.4, 11.4], [6.5, 14]] };      // resting flat on a leaf or a trunk, a moth reaches out with its front and middle legs: across and along the body, for knee, ankle, toe
  const GRIP = [[.95, .85], [.8, .62], [.55, .48]];      // knee, ankle, toe: how far each is drawn in, across and along the body
  function limbs(st) {
    const six = F.legs.walking === 6, A = F.antenna;
    const S = new Strokes(), flat = 1 - st.life, near = st.Z > 5, fine = near ? 4 : 1;
    const big = F.legs.size || 1, slim = F.legs.slim, thick = F.legs.thick || 1, coat = F.legs.fur, [legRgb, legPale] = coat ? [1.05, 1.4].map(q => own((coat.rgb || tones.parts[6]).map(x => x / 255 * q))) : [];      // legs.size, legs.thick: beside the monarch's; legs.slim: long legs drawn in under a narrow body, knees low, thighs in full view; legs.fur: { hairs, length, rgb, wide: of a hair, on: [0 middle, 1 hind, 2 front] when not all, shin: true leaves the thighs bare }; legs.thighs: fine.thigh colours every thigh, not only the front pair
    // hug: a point of a leg that falls inside a stout or furry body is brought out to its surface, following the abdomen as it swings
    const B = st.bulk || 1, hug = !F.hug ? p => p : p => {
      const t = Math.max(-3.6 / B - p[2], 0), a = (st.wag || 0) * Math.min(t * B / 9, 1.6), [rx, ry, cy] = ring(Math.min(7, Math.max(-23, p[2]))), y = cy - t * Math.sin(a), e = Math.hypot(p[0] / (rx + F.hug), (p[1] - y) / (ry + F.hug));
      return e < 1 && p[1] < y ? [p[0] / e, y + (p[1] - y) / e, p[2]] : p };
    // root: a thigh starts inside the body, under the fur
    const limb = (kind, pts, w, sd, root) => { if (kind === 4 || kind === 5 || kind === 10 && F.fine?.thigh) pts = pts.map((p, k) => root ? mix3(p, hug(p), Math.min(1, k / pts.length * 2.6) ** 2) : hug(p)); return S.add(pts, w, 3, sd, tube(kind, pts)) };
    for (const s of [-1, 1]) {
      const m = p => [p[0] * s, p[1], p[2]];
      (six ? [...LEGS, FRONT] : LEGS).forEach((L0, k) => {
        const fused = k === 2 && F.legs.front === 'fused';   // a male gossamer-wing's front foot: one piece, no claws, still walked on
        const dz = F.legs.move?.[(k + 1) % 3] || 0, mv = (p, f = 1) => [p[0] * big, p[1] * big, (p[2] + dz * f) * big], L = { hip: mv(L0.hip).map(x => slim ? x / big : x), fly: L0.fly.map(p => mv(p).map((x, i) => slim && i < 2 ? x / big : x)), stand: L0.stand.map((p, j) => { const q = mv(p, slim ? 1 : .6 - .3 * j); return F.rest?.pose ? [q[0] * GRIP[j][0] * (slim || 1), q[1] - (!j && slim ? 2.6 : 0), -.4 + (q[2] + .4) * GRIP[j][1] * (k === 2 && F.hug ? [.32, .85, 1][j] : 1)] : q }) };      // six feet have to share one fingertip
        const W = SPLAY[k]; if (st.splay && W) L.stand = L.stand.map((p, j) => mix3(p, [W[j][0] * big * (1 + .07 * Math.sin(s * 5 + k * 3)), j ? p[1] * (j > 1 ? 1 : .86) : -2.4, W[j][1] * big + s * k * .25], st.splay));
        const D = F.legs.plant?.[k]; if (D) L.stand = L.stand.map((p, j) => p.map((x, i) => x + D[i] * [.35, .8, 1][j]));      // legs.plant: where a kind sets its middle, hind and front feet, beside the monarch's
        const g = st.stand, q = [0, 1, 2].map(j => mix3(L.fly[j], L.stand[j], g)); const tr = st.tremble * Math.sin(st.t * 31 + k * 2 + s) * .1; q[2][0] += tr;
        const J = [L.hip, ...q].map(m); if (st.tread) {      // a planted foot stays put while the body moves over it; the joints above follow, and no leg grows longer than it can stretch
          let to = st.tread(J[3]); const far = Math.hypot(...to.map((x, i) => x - J[0][i])), most = 1.22 * Math.hypot(...L.stand[2].map((x, i) => x - L.hip[i])); if (far > most) to = mix3(J[0], to, most / far);
          const d = to.map((x, i) => x - J[3][i]); [0, .38, .86, 1].forEach((g, j) => { J[j] = J[j].map((x, i) => x + d[i] * g) }) }
        const [, kn, an, toe] = J.map(hug), hip = J[0], sd = .1 * k + .3 * (s + 1);
        limb(F.fine?.thigh && (k === 2 || F.legs.thighs) ? 10 : 4, bez(hip, mix3(hip, kn, .3), mix3(hip, kn, .7).map((x, i) => i === 1 ? x + .25 : x), kn, 8 * fine), t => thick * .50 * (.55 + .7 * Math.sin(Math.PI * (t * .75 + .15))) * (slim ? Math.min(1, (1 - t) * 6 + .32) ** .5 : 1), sd + .11 + (F.hug && tones?.fur && !slim ? 100 : 0), true);
        limb(4, bez(kn, mix3(kn, an, .33), mix3(kn, an, .66), an, 8 * fine), t => thick * lerp(.36, .22, t) * Math.min(1, t * 14 + (slim ? .7 : .12)) ** .5, sd + .12);
        if (F.hug && tones?.fur) for (let j = 0, n = near ? 90 : 40; j < n; j++) {      // the body's hair falls over the root of the thigh
          const r = q => hash(j * 2.3 + k * 41 + s * 7 + q * 4.7), u = mix3(hip, kn, .1 + .22 * r(1)), z = Math.min(6.4, u[2] + .15 + 1.0 * r(2)), cy = ring(z)[2], a = Math.atan2(Math.abs(u[0]), u[1] - cy) + (r(3) - .5) * .8, p = surf(z, a), nx = p[0], ny = p[1] - cy, l = Math.hypot(nx, ny) || 1, L = 1.1 + 1.0 * r(4), up = .30 + .30 * r(5), pts = [0, .25, .5, .75, 1].map(t => [s * (p[0] + nx / l * L * up * t * (1.5 - t)), p[1] + ny / l * L * up * t * (1.5 - t) - .12 * L * t * t, p[2] - L * t * .95]);
          S.add(pts, t => (near ? .045 : .06) * (1 - t) ** .7 + .01, 3, sd + .2 + j * .003, coatAt(z, a));
        }
        limb(fused ? 4 : 5, bez(an, mix3(an, toe, .33), mix3(an, toe, .66), toe, 6 * fine), t => thick * lerp(.24, .17, t) * Math.min(1, ((1 - t) * 14 + .15) ** .5), sd + .13);
        // spines: two rows down the shin, pairs under the foot, and a pair of hooked claws
        const spine = (a, b, t, l, w, i) => { const c = mix3(a, b, t), e = i % 2 ? 1 : -1, d = mix3(a, b, t + .001).map((x, j) => (x - c[j]) * 1000), n = Math.hypot(...d); S.add([0, .5, 1].map(u => [c[0] + (e * .8 * u) * l + d[0] / n * l * u * (.4 + .5 * u), c[1] - .45 * l * u + d[1] / n * l * u * (.4 + .5 * u), c[2] + d[2] / n * l * u * (.4 + .5 * u)]), u => w * (1 - u) + .01, 3, sd + i * .013) };
        for (let j = 0; j < (near ? 22 : 7); j++) spine(kn, an, near ? .06 + j * .042 : .15 + j * .12, .42, .055, j);
        if (k === 2 && F.legs.epiphysis) { const c = mix3(kn, an, .42), d = mix3(kn, an, .74); limb(4, [c, [(c[0] + d[0]) / 2 - s * .16, (c[1] + d[1]) / 2 - .10, (c[2] + d[2]) / 2 + .12], d], t => .20 * Math.sin(Math.PI * (t * .85 + .1)), sd + .15) }   // the flap a swallowtail combs its antennae with
        const sp = k === 1 ? F.fine?.spurs?.[1] ?? F.legs.spurs : k === 0 ? F.fine?.spurs?.[0] ?? F.legs.midspurs ?? 0 : 0;
        for (let e = 0; e < sp; e++) { const c = mix3(kn, an, e < 2 ? .97 : .62), x = (e % 2 ? 1 : -1); S.add([c, [c[0] + x * .22, c[1] - .28, c[2] - .30], [c[0] + x * .30, c[1] - .50, c[2] - .72]], u => .13 * (1 - u * .8), 3, sd + .16 + e * .01, tones?.parts && own(tones.parts[6].map(x => x / 255 * .85)) || undefined) }
        if (near) for (let j = 0; j < 22; j++) spine(an, toe, .04 + j * .043, .17, .032, j);
        if (coat && (!coat.on || coat.on.includes(k))) for (let j = 0, N = coat.hairs * (near ? 1 : .5); j < N; j++) {      // shaggy thighs and shins
          const r = q => hash(j * 1.91 + k * 37 + q * 5.7), u = coat.shin ? .8 + r(1) * .85 : r(1) * 1.75, [a, b] = u < .8 ? [hip, kn] : [kn, an], c = hug(mix3(a, b, u < .8 ? .15 + u : (u - .8))), d = b.map((x, i) => x - a[i]), l = Math.hypot(...d) || 1, w = r(2) * 6.283, L = coat.length * (.5 + .8 * r(3)) * (u < .8 ? 1 : 1.15 - .5 * (u - .8)), o = [Math.cos(w) * .7, Math.sin(w) * .7, Math.sin(w * 2 + 1) * .4];
          S.add([0, .35, .7, 1].map(t => c.map((x, i) => x + L * (o[i] * t * (1 - .35 * t) + d[i] / l * t * .75) - (i === 1 ? L * .2 * t * t : 0))), t => (coat.wide || .06) * (1 - t) + .012, 3, r(5), r(6) < .5 ? legRgb : legPale);
        }
        const ax = toe.map((x, i) => x - an[i]), al = Math.hypot(...ax), f = ax.map(x => x / al);
        if (!fused) for (const e of [-1, 1]) S.add(Array.from({ length: near ? 13 : 5 }, (_, k, u = k / (near ? 12 : 4)) => [toe[0] + e * .20 * Math.sin(u * 2.2) + f[0] * .34 * u, toe[1] + f[1] * .34 * u - .30 * u * u, toe[2] + f[2] * .34 * u]), u => .13 * (1 - u * .9), 3, sd + .14);
        if (F.legs.split) for (const e of [-1, 1]) S.add([0, .5, 1].map(u => [toe[0] + e * (.16 * u + .04) + f[0] * .3 * u, toe[1] + f[1] * .3 * u - .16 * u * u, toe[2] + f[2] * .3 * u]), u => .10 * (1 - u * .9), 3, sd + .145);   // whites have claws split in two
      });
      if (!six) limb(4, bez(...[[.8, -1.6, 3.2], [1.3, -2.6, 4.2], [1.2, -2.4, 5.2], [.9, -1.6, 5.6]].map(p => m([p[0], p[1], p[2] + F.face[1] - 6.1])), 8 * fine), t => lerp(.34, .16, t) * Math.min(1, ((1 - t) * 12 + .1) ** .5), .77);
      if (!six && F.fine?.brush) { const P = [[.8, -1.6, 3.2], [1.3, -2.6, 4.2], [1.2, -2.4, 5.2], [.9, -1.6, 5.6]].map(p => m([p[0], p[1], p[2] + F.face[1] - 6.1])), C = bez(...P, 20);      // a male brush-foot's front leg: no claws, long hair all along it
        for (let j = 0; j < 90; j++) { const r = q => hash(j * 1.83 + q * 6.7), c = C[Math.floor(r(1) * 20)], w = r(2) * 6.283, L = F.fine.brush * (.6 + .7 * r(3)); S.add([0, .5, 1].map(t => [c[0] + Math.cos(w) * L * .45 * t, c[1] - L * (.25 + .4 * r(4)) * t, c[2] + (Math.sin(w) * .4 + .5) * L * t]), t => .045 * (1 - t) + .01, 3, r(5), own((tones?.parts?.[6] || [70, 62, 66]).map(x => x / 255 * (.85 + .4 * r(6))))) } }
  if (!F.palp.snout) limb(F.palp.kind, Array.from({ length: 5 * fine + 1 }, (_, k) => palpAt(s, k / (5 * fine))), t => F.palp.width * Math.sin(Math.PI * (t * .8 + .18)) ** .6 * (1 - (F.palp.taper || 0) * t) * Math.min(1, t * 9 + .02) ** .5, .78);
      if (F.eye.rim) { const { width, notch: [n0, nw, nd] } = F.eye.rim, N = 12 * fine; limb(9, Array.from({ length: N + 1 }, (_, k) => { const a = k / N * 2 * Math.PI, d = Math.atan2(Math.sin(a - n0), Math.cos(a - n0)) / nw, h = 1.82 - nd * Math.exp(-d * d); return [Math.cos(h), Math.sin(h) * Math.cos(a), Math.sin(h) * Math.sin(a)].map((x, i) => (i ? 1 : s) * (F.eye.at[i] + x * F.eye.r[i] * 1.03)) }), width, .79) }   // white scales around the eye, dipping into it beside the antenna
      // antennae: whip-thin, lagging behind every turn; about 40 segments, the last ones widening into a club that may curl up
      const b = m([A.base, 1.05 - (A.low || 0), A.at ?? 6.6]), sw = st.ant, up = lerp(A.rise, 1.2, flat), sp = A.spread + st.antOpen;
      const tip = [s * sp + sw[0] * 5, up + sw[1] * 5 + 1.05, (A.at ?? 6.6) + A.reach + sw[2] * 3], [v1, v2] = A.via || [11, 16], c1 = [s * (.2 * sp + .1), 1.6 + up * .25, v1], c2 = [s * (sp * .62) + sw[0] * 1.6, up * .8 + sw[1] * 1.6 + 1, v2];      // via: how far forward the curve's two inner handles sit; closer in for short antennae held out sideways
      const feeler = bez(b, c1, c2, tip, near ? 126 : 42).map((p, k, P) => { const t = Math.max(0, k / (P.length - 1) - .72); return [p[0], p[1] + A.curl * t * t * (1 - .7 * flat), p[2]] });
      if (A.hook) { const n = feeler.length - 1, k0 = Math.round(n * (A.hookAt || .86)); for (let k = k0; k < n; k++) { const p = feeler[k], q = feeler[k + 1], h = A.hook / (n - k0) * s, d = k === k0 ? [q[0] - p[0], q[1] - p[1], q[2] - p[2]] : feeler.d, c = Math.cos(h), z = Math.sin(h); feeler.d = [d[0] * c + d[2] * z, d[1], d[2] * c - d[0] * z]; feeler[k + 1] = p.map((x, i) => x + feeler.d[i]) } }   // a skipper's tip bends outward and back
      limb(A.kind, feeler, t => table(A.width, t), .4 + s * .1);
      if (A.above) for (let k = 1, N = feeler.length - 1, q = near ? 5 : 3; k < N - 2; k += 4) for (let j = 0; j < q; j++) {      // antenna.above: { rgb, wide: how far down the sides, 0..1 }: pale scales on the upper side of a shaft that is dark beneath
        const e = (j / (q - 1) * 2 - 1) * A.above.wide * 1.57;
        S.add(feeler.slice(k, k + 7).map((p, m) => { const i = Math.min(N - 1, k + m), x = feeler[i + 1][0] - feeler[i][0], z = feeler[i + 1][2] - feeler[i][2], h = Math.hypot(x, z) || 1, R = table(A.width, (k + m) / N) * .5; return [p[0] - z / h * Math.sin(e) * R, p[1] + Math.cos(e) * R + .012, p[2] + x / h * Math.sin(e) * R] }), t => table(A.width, (k + t * 6) / N) * .62 * A.above.wide * (1 - .3 * t), 3, hash(k * 1.7 + j * 5.3), own(A.above.rgb.map(x => x / 255 * (.92 + .12 * hash(k * 2.3 + j * 7.7)))));
      }
      if (A.plume) plume(S, limb, feeler, s, st.Z);
    }
    // proboscis: a coil under the face that unrolls to drink. Tapers to the tip.
    if (F.tongue === false) return S;      // no working mouth in the adult
    const u = st.sip, P = [], n = (near ? 276 : 92) * (F.tongue > 13 ? 2 : 1); let x = [0, F.face[0] + (1 - u) * .8 * !!F.join, F.face[1] - (1 - u) * .7 * !!F.join], a = lerp(-.5, -.95, u);
    for (let k = 0; k <= n; k++) { P.push([...x]); const t = k / n, L = 13 / n, curl = lerp(1.1 + 13 * t * t * 1.0, t < .45 ? 1.6 * .55 : .1, u); x = [0, x[1] + Math.sin(a) * L * lerp(.62, 1, u), x[2] + Math.cos(a) * L * lerp(.62, 1, u)]; a -= curl * L * lerp(.55, .17, u) }
    if (F.tongue > 0) { // its length, when known: wound flat like a watch spring, and a long one arches on its way down to the page (drawn at most 17 long: what is left over stays out of sight)
      const T = F.tongue, G = lerp(F.wound || (F.join ? .19 : .34), F.join ? .19 : .34, u), R = .09 + T * G / Math.PI; P.length = 0; x = [0, F.face[0] + (1 - u) * R * .95, F.face[1] - (1 - u) * R * .8]; const reach = lerp(T, Math.min(T, 17.3), u), arch = Math.sqrt(6 * Math.max(0, 1 - 13 / reach)); a = lerp(-.3, arch - .95, u);      // at rest it is tucked up between the palps
      for (let k = 0; k <= n; k++) { P.push([...x]); const t = k / n, L = reach / n, out = u; x = [0, x[1] + Math.sin(a) * L, x[2] + Math.cos(a) * L]; a -= L * lerp(1 / Math.sqrt(R - t * T * G / Math.PI), 2 * arch / reach + .02, out) }
    }
    if (F.join && u < 1) P.forEach((p, k) => { p[0] = (1 - u) * (F.tongue > 13 ? .012 : .11) * Math.sqrt(F.tongue || 9) * (k / n - .5) });      // turns lie side by side: a roll from the front
    limb(3, P, t => lerp(.27, .27 * (F.fine?.tongueTip || .45), t) * (F.join ? .72 : 1) * Math.min(1, (1 - t) * 30 + .25), .5);
    return S;
  }
  return { bodyMesh, margin, hairs, fringe: F.fringe && fringe, limbs };
}

// Pencil construction lines left on the page around the flat drawing.
export function guides() {
  const S = new Strokes(), L = (a, b, w = .10) => S.add(Array.from({ length: 24 }, (_, k) => { const p = mix3(a, b, k / 23); return [p[0], p[1], p[2] + Math.sin(k * .5) * .06] }), t => w * (.6 + .4 * Math.sin(t * 3.1)), 3, Math.random());
  L([0, 0, 41], [0, 0, -39]); L([-58, 0, 2.6], [58, 0, 2.2]); L([-3, 0, 1], [-52, 0, 41]); L([3, 0, 1], [52, 0, 41]);
  for (const [r, a0, a1] of [[52.5, .15, 1.05], [52.9, 2.1, 3.0]]) S.add(Array.from({ length: 50 }, (_, k) => { const a = lerp(a0, a1, k / 49); return [Math.cos(a) * r, 0, Math.sin(a) * r] }), .09, 3, Math.random());
  for (const s of [-1, 1]) L([s * 51, 0, 36], [s * 51, 0, 30], .13);
  return S;
}
