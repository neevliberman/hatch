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

export function wingStrokes(geo) {
  const S = new Strokes(); let sd = 1;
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
      const p = pairs(v); if (name[0] === 'v') { S.add(p, t => .17 * Math.min(1, Math.min(t, 1 - t) * 6 + .25), part, sd++); continue }   // veins found by script come in pieces: keep them light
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
export function creature(F) {
  const palpAt = (s, t) => { const { foot, tip, bulge, reach = 0 } = F.palp; return [s * lerp(foot[0], tip[0], t), lerp(foot[1], tip[1], t), foot[2] + bulge * Math.sin(t * 2.2) + reach * t] };
  function ring(z) {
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
    return { v: new Float32Array(v), i: new Uint16Array(ix) };
  }
  // Long pale hair along the inner edge of a hindwing. It rides on the wing (part 2), so it is drawn once per side.
  function fringe(geo) {
    const S = new Strokes(), { hairs: n, z: [z0, z1], length } = F.fringe, k = geo.body || 1, ol = pairs(geo.H.outline);
    for (let j = 0; j < n; j++) {
      const r = q => hash(j * 1.93 + q * 6.1), z = lerp(z0, z1, (j + r(1)) / n) * k; let p = null;
      for (const q of ol) if (Math.abs(q[2] - z) < .5 && (!p || q[0] < p[0])) p = q;
      if (!p) continue;
      const L = length * k * (.5 + .7 * r(2)) * Math.min(1, .3 + 6 * j / n), dx = -.55 - .35 * r(3), up = (r(4) - .5) * .9, pts = [];
      for (let i = 0; i <= 3; i++) { const t = i / 3; pts.push([p[0] + .5 + L * dx * t, up * t * L * .5, z - L * (.55 * t + .35 * t * t)]) }
      S.add(pts, t => .05 * (1 - t) + .012, 2, r(5), r(6) < .95 ? 1 : 0);
    }
    return S;
  }
  // paleAt(z, a): how likely a hair rooted there is pale; only for species whose body colours were read off photos
  function hairs(paleAt) {
    const S = new Strokes(); let id = 100;
    const tuft = (n, z0, z1, a0, a1, len, back, wide, pale = 0) => {
      for (let k = 0; k < n; k++) {
        const r = q => hash(id * 1.37 + q * 11.3); id++;
        const z = lerp(z0, z1, r(1)), a = lerp(a0, a1, r(2)) * (r(3) < .5 ? -1 : 1), p = surf(z, a), [, , cy] = ring(z);
        let n0 = [p[0], (p[1] - cy), 0]; const l = Math.hypot(...n0) || 1; n0 = n0.map(x => x / l);
        const L = len * (.55 + .8 * r(4)), dir = [n0[0] * .75 + (r(5) - .5) * .5, n0[1] * .75 + (r(6) - .5) * .4, -back + (r(7) - .5) * .5], droop = .35 * r(8), pts = [];
        for (let j = 0; j <= 5; j++) { const t = j / 5; pts.push([p[0] + dir[0] * L * t, p[1] + dir[1] * L * t * (1 - droop * t), p[2] + (dir[2] * t - back * .35 * t * t) * L]) }
        S.add(pts, t => wide * (1 - t) ** .7 + .012, 0, r(9), r(10) < (paleAt ? paleAt(z, a) : pale) ? 1 : 0);
      }
    };
    for (const t of F.tufts) tuft(...t);
for (const s of [-1, 1]) for (let k = 0; k < F.palp.hairs; k++) { // the furry palps, held up in front of the face
      const r = q => hash(id * 2.11 + q * 7.9); id++; const c = palpAt(s, r(1)), a = r(2) * 6.28, pts = [];
      const d = [Math.cos(a) * .5 + s * .25, .75, Math.sin(a) * .4 + .45], L = (.45 + .6 * r(3)) * F.palp.hair;
      for (let j = 0; j <= 3; j++) pts.push(c.map((x, i) => x + d[i] * L * j / 3)); S.add(pts, t => (.085 * (1 - t) + .02) * (.4 + .6 * F.palp.hair), 0, r(4), F.palp.pale ? 1 : 0);
    }
    return S;
  }

// ---------- the parts that move on their own: rebuilt every frame ----------
  const bez = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n, u = 1 - t; return a.map((_, i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]) });
  const LEGS = [ // hip, then knee / ankle / toe: tucked in flight, and standing. A monarch walks on four legs; the front pair is tiny and held up.
    { hip: [1.2, -2.3, .9], fly: [[2.4, -4.2, -1.6], [2.2, -3.5, -6.6], [1.9, -3.3, -9.4]], stand: [[4.6, -1.9, 4.2], [4.7, -6.3, 5.8], [4.1, -8.3, 6.3]] },
    { hip: [1.1, -2.2, -1.6], fly: [[2.0, -4.0, -5.2], [1.6, -2.9, -10.4], [1.4, -2.8, -13.4]], stand: [[4.4, -1.6, -5.0], [4.9, -6.2, -6.6], [4.3, -8.3, -7.6]] }];
// Limbs are ribbons that the pen shader rounds into tubes. It needs the kind and the length: 2 antenna, 3 proboscis, 4 leg, 5 foot, 6 dark palp, 7 pale palp, 8 antenna without the milkweed butterflies' paired hollows.
  const tube = (kind, pts) => { let l = 0; for (let k = 1; k < pts.length; k++) l += Math.hypot(...pts[k].map((x, i) => x - pts[k - 1][i])); return kind + Math.min(.99, l / 100) };
  const FRONT = { hip: [1.0, -2.0, 2.9], fly: [[1.9, -3.7, 4.3], [1.7, -3.4, .6], [1.6, -3.3, -1.8]], stand: [[3.3, -2.0, 6.4], [3.5, -6.4, 8.8], [3.0, -8.3, 9.9]] };   // full-sized in most families
  function limbs(st) {
    const six = F.legs.walking === 6, A = F.antenna;
    const S = new Strokes(), flat = 1 - st.life, near = st.Z > 5, fine = near ? 4 : 1;
    const limb = (kind, pts, w, sd) => S.add(pts, w, 3, sd, tube(kind, pts));
    for (const s of [-1, 1]) {
      const m = p => [p[0] * s, p[1], p[2]];
      (six ? [...LEGS, FRONT] : LEGS).forEach((L0, k) => {
        const dz = F.legs.move?.[(k + 1) % 3] || 0, mv = (p, f = 1) => [p[0], p[1], p[2] + dz * f], L = { hip: mv(L0.hip), fly: L0.fly.map(p => mv(p)), stand: L0.stand.map((p, j) => mv(p, .6 - .3 * j)) };
        const g = st.stand, q = [0, 1, 2].map(j => mix3(L.fly[j], L.stand[j], g)); const tr = st.tremble * Math.sin(st.t * 31 + k * 2 + s) * .1; q[2][0] += tr;
        const hip = m(L.hip), kn = m(q[0]), an = m(q[1]), toe = m(q[2]), sd = .1 * k + .3 * (s + 1);
        limb(4, bez(hip, mix3(hip, kn, .3), mix3(hip, kn, .7).map((x, i) => i === 1 ? x + .25 : x), kn, 8 * fine), t => .50 * (.55 + .7 * Math.sin(Math.PI * (t * .75 + .15))), sd + .11);
        limb(4, bez(kn, mix3(kn, an, .33), mix3(kn, an, .66), an, 8 * fine), t => lerp(.36, .22, t), sd + .12);
        limb(5, bez(an, mix3(an, toe, .33), mix3(an, toe, .66), toe, 6 * fine), t => lerp(.24, .17, t) * Math.min(1, ((1 - t) * 14 + .15) ** .5), sd + .13);
        // spines: two rows down the shin, pairs under the foot, and a pair of hooked claws
        const spine = (a, b, t, l, w, i) => { const c = mix3(a, b, t), e = i % 2 ? 1 : -1, d = mix3(a, b, t + .001).map((x, j) => (x - c[j]) * 1000), n = Math.hypot(...d); S.add([0, .5, 1].map(u => [c[0] + (e * .8 * u) * l + d[0] / n * l * u * (.4 + .5 * u), c[1] - .45 * l * u + d[1] / n * l * u * (.4 + .5 * u), c[2] + d[2] / n * l * u * (.4 + .5 * u)]), u => w * (1 - u) + .01, 3, sd + i * .013) };
        for (let j = 0; j < (near ? 22 : 7); j++) spine(kn, an, near ? .06 + j * .042 : .15 + j * .12, .42, .055, j);
        if (k === 2 && F.legs.epiphysis) { const c = mix3(kn, an, .42), d = mix3(kn, an, .74); limb(4, [c, [(c[0] + d[0]) / 2 - s * .16, (c[1] + d[1]) / 2 - .10, (c[2] + d[2]) / 2 + .12], d], t => .20 * Math.sin(Math.PI * (t * .85 + .1)), sd + .15) }   // the flap a swallowtail combs its antennae with
        const sp = k === 1 ? F.legs.spurs : k === 0 ? F.legs.midspurs || 0 : 0;
        for (let e = 0; e < sp; e++) { const c = mix3(kn, an, e < 2 ? .97 : .62), x = (e % 2 ? 1 : -1); S.add([c, [c[0] + x * .22, c[1] - .28, c[2] - .30], [c[0] + x * .30, c[1] - .50, c[2] - .72]], u => .13 * (1 - u * .8), 3, sd + .16 + e * .01) }
        if (near) for (let j = 0; j < 22; j++) spine(an, toe, .04 + j * .043, .17, .032, j);
        const ax = toe.map((x, i) => x - an[i]), al = Math.hypot(...ax), f = ax.map(x => x / al);
        for (const e of [-1, 1]) S.add(Array.from({ length: near ? 13 : 5 }, (_, k, u = k / (near ? 12 : 4)) => [toe[0] + e * .20 * Math.sin(u * 2.2) + f[0] * .34 * u, toe[1] + f[1] * .34 * u - .30 * u * u, toe[2] + f[2] * .34 * u]), u => .13 * (1 - u * .9), 3, sd + .14);
        if (F.legs.split) for (const e of [-1, 1]) S.add([0, .5, 1].map(u => [toe[0] + e * (.16 * u + .04) + f[0] * .3 * u, toe[1] + f[1] * .3 * u - .16 * u * u, toe[2] + f[2] * .3 * u]), u => .10 * (1 - u * .9), 3, sd + .145);   // whites have claws split in two
      });
      if (!six) limb(4, bez(...[[.8, -1.6, 3.2], [1.3, -2.6, 4.2], [1.2, -2.4, 5.2], [.9, -1.6, 5.6]].map(p => m([p[0], p[1], p[2] + F.face[1] - 6.1])), 8 * fine), t => lerp(.34, .16, t) * Math.min(1, ((1 - t) * 12 + .1) ** .5), .77);
  limb(F.palp.kind, Array.from({ length: 5 * fine + 1 }, (_, k) => palpAt(s, k / (5 * fine))), t => F.palp.width * Math.sin(Math.PI * (t * .8 + .18)) ** .6, .78);
      // antennae: whip-thin, lagging behind every turn; about 40 segments, the last ones widening into a club that may curl up
      const b = m([A.base, 1.05, A.at ?? 6.6]), sw = st.ant, up = lerp(A.rise, 1.2, flat), sp = A.spread + st.antOpen;
      const tip = [s * sp + sw[0] * 5, up + sw[1] * 5 + 1.05, (A.at ?? 6.6) + A.reach + sw[2] * 3], c1 = [s * (.2 * sp + .1), 1.6 + up * .25, 11], c2 = [s * (sp * .62) + sw[0] * 1.6, up * .8 + sw[1] * 1.6 + 1, 16];
      const feeler = bez(b, c1, c2, tip, near ? 126 : 42).map((p, k, P) => { const t = Math.max(0, k / (P.length - 1) - .72); return [p[0], p[1] + A.curl * t * t * (1 - .7 * flat), p[2]] });
      if (A.hook) { const n = feeler.length - 1, k0 = Math.round(n * .86); for (let k = k0; k < n; k++) { const p = feeler[k], q = feeler[k + 1], h = A.hook / (n - k0) * s, d = k === k0 ? [q[0] - p[0], q[1] - p[1], q[2] - p[2]] : feeler.d, c = Math.cos(h), z = Math.sin(h); feeler.d = [d[0] * c + d[2] * z, d[1], d[2] * c - d[0] * z]; feeler[k + 1] = p.map((x, i) => x + feeler.d[i]) } }   // a skipper's tip bends outward and back
      limb(A.kind, feeler, t => table(A.width, t), .4 + s * .1);
    }
    // proboscis: a coil under the face that unrolls to drink. Tapers to the tip.
    const u = st.sip, P = [], n = near ? 276 : 92; let x = [0, ...F.face], a = lerp(-.5, -.95, u);
    for (let k = 0; k <= n; k++) { P.push([...x]); const t = k / n, L = 13 / n, curl = lerp(1.1 + 13 * t * t * 1.0, t < .45 ? 1.6 * .55 : .1, u); x = [0, x[1] + Math.sin(a) * L * lerp(.62, 1, u), x[2] + Math.cos(a) * L * lerp(.62, 1, u)]; a -= curl * L * lerp(.55, .17, u) }
    limb(3, P, t => lerp(.27, .12, t) * Math.min(1, (1 - t) * 30 + .25), .5);
    return S;
  }
  return { bodyMesh, hairs, fringe: F.fringe && fringe, limbs };
}

// Pencil construction lines left on the page around the flat drawing.
export function guides() {
  const S = new Strokes(), L = (a, b, w = .10) => S.add(Array.from({ length: 24 }, (_, k) => { const p = mix3(a, b, k / 23); return [p[0], p[1], p[2] + Math.sin(k * .5) * .06] }), t => w * (.6 + .4 * Math.sin(t * 3.1)), 3, Math.random());
  L([0, 0, 41], [0, 0, -39]); L([-58, 0, 2.6], [58, 0, 2.2]); L([-3, 0, 1], [-52, 0, 41]); L([3, 0, 1], [52, 0, 41]);
  for (const [r, a0, a1] of [[52.5, .15, 1.05], [52.9, 2.1, 3.0]]) S.add(Array.from({ length: 50 }, (_, k) => { const a = lerp(a0, a1, k / 49); return [Math.cos(a) * r, 0, Math.sin(a) * r] }), .09, 3, Math.random());
  for (const s of [-1, 1]) L([s * 51, 0, 36], [s * 51, 0, 30], .13);
  return S;
}
